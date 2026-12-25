/**
 * Images de la page d'accueil (public/home/*.webp) : la bannière et les quatre tuiles, rendues par le moteur de
 * référence de l'app (src/engine/cpu), avec les scènes des leçons. À relancer si une scène finale change.
 *
 *   node scripts/home-images.mjs                 (toutes les images)
 *   node scripts/home-images.mjs livre-2         (une seule)
 *   QUALITY=0.1 OUT=/tmp/essai node scripts/home-images.mjs   (essai rapide, moins de samples)
 *   CHROME_PATH=/chemin/chrome …                 (Chrome sert à encoder en WebP)
 */
import { availableParallelism } from 'node:os';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { createServer } from 'vite';

/** Chaque image : la scène d'une leçon, recadrée au format voulu. */
const IMAGES = {
  // Au ras du sol, derrière les petites sphères : les trois grandes à droite, la place du titre à gauche.
  banniere: async (load) => {
    const s = (await load('/src/scenes/final.ts')).finalScene({ samplesPerPixel: 100 });
    return frame(s, { imageWidth: 1920, aspectRatio: 2.4, vfov: 17, lookfrom: [13, 1.5, 4.2], lookat: [0, 0.75, 1.9], defocusAngle: 0.5, focusDist: 9.6 });
  },
  'livre-1': async (load) => frame((await load('/src/scenes/final.ts')).finalScene({ samplesPerPixel: 150 }), { ...TILE }),
  'livre-2': async (load) =>
    frame((await load('/src/scenes/final2.ts')).finalScene2({ width: 640, spp: 500, depth: 40 }), { ...TILE, vfov: 34 }),
  'livre-3': async (load) => {
    const { cornell3, LAMP, BALL } = await load('/src/scenes/book3.ts');
    const s = cornell3({ width: 640, spp: 500, depth: 50 }, { content: 'glass', sampling: { strategy: 'mixture', targets: [LAMP, BALL] }, stratify: true });
    return frame(s, { ...TILE, vfov: 24, lookat: [278, 190, 0], lookfrom: [278, 278, -800] });
  },
  // La passe de normales de la scène finale : ce qu'il y a sous l'image.
  annexes: async (load) => {
    const s = (await load('/src/scenes/final.ts')).finalScene({ samplesPerPixel: 32 });
    return { ...frame(s, { ...TILE }), render: { ...s.render, accel: 'bvh', integrator: 'normals' } };
  },
};
const TILE = { imageWidth: 640, aspectRatio: 1.6 };

function frame(scene, camera) {
  const cam = { ...scene.camera, ...camera };
  // Champ vertical changé : la focale et l'ouverture du capteur ne décrivent plus la même caméra.
  if (camera.vfov) { delete cam.focalLength; delete cam.verticalAperture; }
  return { ...scene, camera: cam, render: { ...scene.render, accel: 'bvh' } };
}

const loader = async () => {
  const server = await createServer({ configFile: false, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  return { load: (p) => server.ssrLoadModule(p), close: () => server.close() };
};
const samplesOf = (scene, quality) => Math.max(1, Math.round(scene.render.samplesPerPixel * quality));

if (isMainThread) await main();
else await work();

/** Un fil : une ligne de l'image sur `threads`. */
async function work() {
  const { name, index, threads, quality } = workerData;
  const { load, close } = await loader();
  const scene = await IMAGES[name](load);
  const { compileScene, traceSample } = await load('/src/engine/cpu/tracer.ts');
  const { cameraGeometry } = await load('/src/engine/camera.ts');
  const { imageWidth: w, imageHeight: h } = cameraGeometry(scene.camera);
  const spp = samplesOf(scene, quality);
  scene.render.samplesPerPixel = spp;
  const cs = compileScene(scene);
  for (let j = index; j < h; j += threads) {
    const row = new Float32Array(3 * w);
    for (let i = 0; i < w; i++)
      for (let s = 0; s < spp; s++) {
        const c = traceSample(cs, i, j, s).color;
        row[3 * i] += c.x;
        row[3 * i + 1] += c.y;
        row[3 * i + 2] += c.z;
      }
    parentPort.postMessage({ j, row });
  }
  await close();
}

async function main() {
  const only = process.argv.slice(2);
  const quality = Number(process.env.QUALITY ?? 1);
  const out = resolve(process.env.OUT ?? 'public/home');
  mkdirSync(out, { recursive: true });
  const { chromium } = await import('playwright-core');
  const { load, close } = await loader();
  const { cameraGeometry } = await load('/src/engine/camera.ts');
  const { accumToRgba } = await load('/src/engine/output.ts');
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, channel: process.env.CHROME_PATH ? undefined : 'chrome', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  const threads = availableParallelism();
  for (const name of only.length ? only : Object.keys(IMAGES)) {
    const t0 = Date.now();
    const scene = await IMAGES[name](load);
    const { imageWidth: w, imageHeight: h } = cameraGeometry(scene.camera);
    const accum = new Float32Array(3 * w * h);
    await Promise.all(
      Array.from({ length: threads }, (_, index) => new Promise((done, fail) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: { name, index, threads, quality } });
        worker.on('message', ({ j, row }) => accum.set(row, 3 * w * j));
        worker.on('error', fail);
        worker.on('exit', done);
      })),
    );
    const rgba = accumToRgba(accum, w * h, samplesOf(scene, quality), undefined, scene.render.gamma ?? scene.render.integrator !== 'normals');
    const data = await page.evaluate(([b64, w, h]) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
      canvas.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(b64), (c) => c.charCodeAt(0)), w, h), 0, 0);
      return canvas.toDataURL('image/webp', 0.82).split(',')[1];
    }, [Buffer.from(rgba.buffer).toString('base64'), w, h]);
    const file = resolve(out, `${name}.webp`);
    writeFileSync(file, Buffer.from(data, 'base64'));
    console.log(`${file} : ${w} × ${h}, ${samplesOf(scene, quality)} samples, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  await browser.close();
  await close();
}
