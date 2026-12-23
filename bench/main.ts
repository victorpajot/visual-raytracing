import { finalScene } from '../src/scenes/final';
import { withMatteMetal, withOslTiles } from '../src/scenes/mixed';
import { CpuRenderer } from '../src/engine/cpu/pool';
import { GpuRenderer, requestDevice } from '../src/engine/gpu/renderer';
import { accumToRgba } from '../src/engine/output';
import { compareImages, type ParityReport } from './parity';
import { oslCodegenCheck } from './osl';
import { findStep } from '../src/steps/registry';
import { defaultValues } from '../src/steps/types';
import type { Scene, Strategy } from '../src/engine/scene';
import { BALL, LAMP, cornell3, type Book3Options } from '../src/scenes/book3';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const logEl = $('log');
const log = (s: string) => {
  logEl.textContent += s + '\n';
  console.log(s);
};

const params = new URLSearchParams(location.search);
for (const k of ['width', 'spp', 'depth', 'seed']) {
  const v = params.get(k);
  if (v !== null) $<HTMLInputElement>(k).value = v;
}

function readScene(): Scene {
  const num = (id: string) => Number($<HTMLInputElement>(id).value);
  // ?step=mouvement : la scène d'une leçon, à la taille demandée (&values=clé:valeur,… pour ses réglages).
  const lesson = params.get('step');
  if (lesson) {
    const step = findStep(lesson)!;
    const extra = Object.fromEntries((params.get('values') ?? '').split(',').filter(Boolean).map((kv) => { const [k, v] = kv.split(':'); return [k, Number.isNaN(Number(v)) ? v : Number(v)]; }));
    return step.scene({ ...defaultValues(step), width: num('width'), spp: num('spp'), depth: num('depth'), ...extra });
  }
  // ?book3=mixture&content=glass&targets=2 : la Cornell box du tome 3, avec la stratégie demandée pour les rebonds.
  const strategy = params.get('book3');
  if (strategy) {
    const sampling = { strategy: strategy as Strategy, targets: params.get('targets') === '2' ? [LAMP, BALL] : [LAMP] };
    return cornell3({ width: num('width'), spp: num('spp'), depth: num('depth') }, { sampling, stratify: params.has('stratify'), content: (params.get('content') ?? 'blocks') as Book3Options['content'] });
  }
  const s = finalScene({ imageWidth: num('width'), samplesPerPixel: num('spp'), maxDepth: num('depth'), seed: num('seed') });
  // ?integrator=normals|flat|background|gradient pour tester les intégrateurs des premiers chapitres.
  const integrator = params.get('integrator');
  if (integrator) s.render.integrator = integrator as Scene['render']['integrator'];
  if (params.get('jitter') === '0') s.render.jitter = false;
  if (params.get('tmin') === '-inf') s.render.tMin = -Infinity;
  // ?shader=matte_metal : les surfaces mates deviennent un mélange diffus + reflet (plusieurs lobes).
  if (params.get('shader') === 'matte_metal') return withMatteMetal(s);
  // ?shader=osl : un motif OSL qui lit P et I, exécuté en WGSL généré sur le GPU.
  if (params.get('shader') === 'osl') return withOslTiles(s);
  return s;
}

function draw(canvasId: string, rgba: Uint8ClampedArray, w: number, h: number) {
  const c = $<HTMLCanvasElement>(canvasId);
  c.width = w;
  c.height = h;
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(rgba), w, h), 0, 0);
}

let devicePromise: Promise<GPUDevice | null> | null = null;
const device = () => (devicePromise ??= requestDevice());

/**
 * Taille des passes GPU : adaptative, pour viser ~40 ms par passe. Assez court pour ne pas
 * déclencher le chien de garde du GPU (mobile surtout) ni figer la page, assez long pour
 * ne pas perdre de temps en allers-retours.
 */
const GPU_TARGET_MS = 40;
const CPU_BATCH = 4;

export interface RenderResult {
  accum: Float32Array;
  width: number;
  height: number;
  ms: number;
}

async function renderGpu(scene: Scene): Promise<RenderResult | null> {
  const dev = await device();
  if (!dev) {
    log('WebGPU indisponible sur ce navigateur.');
    return null;
  }
  const r = new GpuRenderer(dev, scene);
  const { imageWidth: w, imageHeight: h } = r.camera;
  const spp = scene.render.samplesPerPixel;
  // Compilation du pipeline et premier dispatch hors chrono.
  const t0 = performance.now();
  let batch = 1;
  let lastDraw = t0;
  while (r.samplesDone < spp) {
    const tb = performance.now();
    await r.addSamples(Math.min(batch, spp - r.samplesDone));
    const dt = performance.now() - tb;
    if (dt < GPU_TARGET_MS / 2) batch = Math.min(batch * 2, 64);
    else if (dt > GPU_TARGET_MS * 2 && batch > 1) batch = Math.max(1, batch >> 1);
    if (performance.now() - lastDraw > 250) {
      draw('gpu', accumToRgba(await r.readAccum(), w * h, r.samplesDone), w, h);
      lastDraw = performance.now();
    }
  }
  const accum = await r.readAccum();
  const ms = performance.now() - t0;
  r.destroy();
  draw('gpu', accumToRgba(accum, w * h, spp), w, h);
  const sps = (w * h * spp) / (ms / 1000);
  $('gpu-cap').textContent = `GPU (WebGPU) — ${w}×${h}, ${spp} spp, ${(ms / 1000).toFixed(2)} s, ${(sps / 1e6).toFixed(2)} M samples/s`;
  log(`GPU : ${w}×${h} ${spp} spp en ${(ms / 1000).toFixed(2)} s (${(sps / 1e6).toFixed(2)} M samples/s)`);
  return { accum, width: w, height: h, ms };
}

async function renderCpu(scene: Scene): Promise<RenderResult> {
  const r = new CpuRenderer(scene);
  const w = r.width,
    h = r.height;
  const spp = scene.render.samplesPerPixel;
  const t0 = performance.now();
  while (r.samplesDone < spp) {
    await r.addSamples(Math.min(CPU_BATCH, spp - r.samplesDone));
    draw('cpu', accumToRgba(r.accum, w * h, r.samplesDone), w, h);
  }
  const ms = performance.now() - t0;
  r.destroy();
  const sps = (w * h * spp) / (ms / 1000);
  $('cpu-cap').textContent = `CPU (${r.threads} workers) — ${w}×${h}, ${spp} spp, ${(ms / 1000).toFixed(2)} s, ${(sps / 1e3).toFixed(0)} k samples/s`;
  log(`CPU (${r.threads} workers) : ${w}×${h} ${spp} spp en ${(ms / 1000).toFixed(2)} s (${(sps / 1e3).toFixed(0)} k samples/s)`);
  return { accum: r.accum, width: w, height: h, ms };
}

async function parity(scene: Scene): Promise<ParityReport | null> {
  const gpu = await renderGpu(scene);
  if (!gpu) return null;
  const cpu = await renderCpu(scene);
  const report = compareImages(cpu.accum, gpu.accum, cpu.width, cpu.height, scene.render.samplesPerPixel);
  draw('diff', report.diffRgba, cpu.width, cpu.height);
  log('Parité : ' + JSON.stringify({ ...report, diffRgba: undefined }, null, 2));
  return report;
}

const buttons = ['run-gpu', 'run-cpu', 'run-parity'].map((id) => $<HTMLButtonElement>(id));
async function guard<T>(fn: () => Promise<T>): Promise<T> {
  buttons.forEach((b) => (b.disabled = true));
  try {
    return await fn();
  } finally {
    buttons.forEach((b) => (b.disabled = false));
  }
}
buttons[0].onclick = () => guard(() => renderGpu(readScene()));
buttons[1].onclick = () => guard(() => renderCpu(readScene()));
buttons[2].onclick = () => guard(() => parity(readScene()));

// Mode automatique pour la CI : ?auto=parity (ou osl : le WGSL généré par le lecteur OSL, voir osl.ts)
declare global {
  interface Window {
    __benchResult?: unknown;
  }
}
const auto = params.get('auto');
if (auto) {
  const run = async (): Promise<unknown> => {
    const scene = readScene();
    if (auto === 'osl') {
      const dev = await device();
      return dev ? oslCodegenCheck(dev) : { error: 'no-webgpu' };
    }
    if (auto === 'parity') {
      const rep = await parity(scene);
      return rep ? { ...rep, diffRgba: undefined } : { error: 'no-webgpu' };
    }
    const res = auto === 'gpu' ? await renderGpu(scene) : await renderCpu(scene);
    return res ? { ms: res.ms, width: res.width, height: res.height } : { error: 'no-webgpu' };
  };
  guard(run)
    .then((res) => {
      window.__benchResult = res;
    })
    .catch((e) => {
      window.__benchResult = { error: String(e) };
    });
}
