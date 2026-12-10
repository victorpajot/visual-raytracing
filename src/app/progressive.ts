/**
 * Rendu progressif pour l'app : choisit WebGPU si disponible, sinon le moteur CPU en mode
 * dégradé ; relance proprement à chaque changement de scène ; s'arrête une fois convergé
 * et se met en pause quand l'onglet est caché (batterie, mobile).
 */
import type { Scene } from '../engine/scene';
import { GpuRenderer, requestDevice } from '../engine/gpu/renderer';
import { CpuRenderer } from '../engine/cpu/pool';
import { accumToRgba } from '../engine/output';

export type EngineKind = 'gpu' | 'cpu';

export interface Progress {
  engine: EngineKind;
  samples: number;
  target: number;
  width: number;
  height: number;
  ms: number;
}

const GPU_TARGET_MS = 30;
/** Mode dégradé CPU : résolution et samples plafonnés. */
const CPU_MAX_WIDTH = 320;
const CPU_MAX_SPP = 16;

let devicePromise: Promise<GPUDevice | null> | null = null;

export class ProgressiveRender {
  private generation = 0;
  private cpu: CpuRenderer | null = null;

  constructor(
    private canvas: HTMLCanvasElement,
    private onProgress: (p: Progress) => void,
  ) {}

  async engine(): Promise<EngineKind> {
    devicePromise ??= requestDevice().catch(() => null);
    return (await devicePromise) ? 'gpu' : 'cpu';
  }

  /** Lance le rendu de `scene` à la largeur `width` ; annule le rendu en cours. */
  async render(scene: Scene, width: number): Promise<void> {
    const gen = ++this.generation;
    this.gamma = scene.render.gamma ?? true;
    this.cpu?.destroy();
    this.cpu = null;
    const device = await (devicePromise ??= requestDevice().catch(() => null));
    if (gen !== this.generation) return;
    if (device) await this.renderGpu(device, scene, width, gen);
    else await this.renderCpu(scene, width, gen);
  }

  cancel(): void {
    this.generation++;
    this.cpu?.destroy();
    this.cpu = null;
  }

  private gamma = true;

  private draw(accum: Float32Array, w: number, h: number, samples: number) {
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    const rgba = accumToRgba(accum, w * h, samples, undefined, this.gamma);
    this.canvas.getContext('2d')!.putImageData(new ImageData(rgba as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0);
  }

  private async whileHidden(gen: number) {
    while (document.hidden && gen === this.generation) {
      await new Promise((r) => setTimeout(r, 300));
    }
  }

  private async renderGpu(device: GPUDevice, scene: Scene, width: number, gen: number) {
    // Aperçu immédiat : 1 sample à basse résolution, puis la vraie résolution.
    for (const w of [Math.min(width, 160), width]) {
      const s = { ...scene, camera: { ...scene.camera, imageWidth: w } };
      const r = new GpuRenderer(device, s);
      const { imageWidth, imageHeight } = r.camera;
      const target = w === width ? scene.render.samplesPerPixel : 1;
      const t0 = performance.now();
      let batch = 1;
      try {
        while (r.samplesDone < target) {
          await this.whileHidden(gen);
          if (gen !== this.generation) return;
          const tb = performance.now();
          await r.addSamples(Math.min(batch, target - r.samplesDone));
          const dt = performance.now() - tb;
          if (dt < GPU_TARGET_MS / 2) batch = Math.min(batch * 2, 32);
          else if (dt > GPU_TARGET_MS * 2 && batch > 1) batch >>= 1;
          if (gen !== this.generation) return;
          this.draw(await r.readAccum(), imageWidth, imageHeight, r.samplesDone);
          this.onProgress({ engine: 'gpu', samples: r.samplesDone, target, width: imageWidth, height: imageHeight, ms: performance.now() - t0 });
        }
      } finally {
        r.destroy();
      }
    }
  }

  private async renderCpu(scene: Scene, width: number, gen: number) {
    const w = Math.min(width, CPU_MAX_WIDTH);
    const target = Math.min(scene.render.samplesPerPixel, CPU_MAX_SPP);
    const r = new CpuRenderer({ ...scene, camera: { ...scene.camera, imageWidth: w } });
    this.cpu = r;
    const t0 = performance.now();
    while (r.samplesDone < target) {
      await this.whileHidden(gen);
      if (gen !== this.generation) return;
      await r.addSamples(1);
      if (gen !== this.generation) return;
      this.draw(r.accum, r.width, r.height, r.samplesDone);
      this.onProgress({ engine: 'cpu', samples: r.samplesDone, target, width: r.width, height: r.height, ms: performance.now() - t0 });
    }
    r.destroy();
    if (this.cpu === r) this.cpu = null;
  }
}
