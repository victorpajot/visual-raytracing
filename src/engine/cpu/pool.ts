/** Pool de Web Workers pour le moteur de référence, rendu par tuiles. */
import type { Scene } from '../scene';
import { cameraGeometry } from '../camera';
import type { TileResult, WorkerRequest } from './worker';

export class CpuRenderer {
  private workers: Worker[];
  readonly width: number;
  readonly height: number;
  readonly accum: Float32Array;
  samplesDone = 0;

  constructor(
    scene: Scene,
    threads = Math.max(1, (navigator.hardwareConcurrency || 4) - 1),
    private tileSize = 32,
  ) {
    const cam = cameraGeometry(scene.camera);
    this.width = cam.imageWidth;
    this.height = cam.imageHeight;
    this.accum = new Float32Array(3 * this.width * this.height);
    this.workers = Array.from({ length: threads }, () => {
      const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
      w.postMessage({ type: 'scene', scene } satisfies WorkerRequest);
      return w;
    });
  }

  get threads(): number {
    return this.workers.length;
  }

  /** Ajoute `count` samples par pixel sur toute l'image. */
  async addSamples(count: number, onTile?: () => void): Promise<void> {
    const s0 = this.samplesDone;
    const s1 = s0 + count;
    const tiles: WorkerRequest[] = [];
    let id = 0;
    for (let y = 0; y < this.height; y += this.tileSize) {
      for (let x = 0; x < this.width; x += this.tileSize) {
        tiles.push({
          type: 'tile',
          id: id++,
          x0: x,
          y0: y,
          x1: Math.min(x + this.tileSize, this.width),
          y1: Math.min(y + this.tileSize, this.height),
          s0,
          s1,
        });
      }
    }
    let next = 0;
    await Promise.all(
      this.workers.map(
        (worker) =>
          new Promise<void>((resolve, reject) => {
            const pump = () => {
              if (next >= tiles.length) {
                worker.onmessage = null;
                resolve();
                return;
              }
              worker.postMessage(tiles[next++]);
            };
            worker.onerror = (e) => reject(e);
            worker.onmessage = (e: MessageEvent<TileResult>) => {
              this.addTile(e.data);
              onTile?.();
              pump();
            };
            pump();
          }),
      ),
    );
    this.samplesDone = s1;
  }

  private addTile(t: TileResult): void {
    const tw = t.x1 - t.x0;
    for (let j = t.y0; j < t.y1; j++) {
      for (let i = t.x0; i < t.x1; i++) {
        const src = 3 * ((j - t.y0) * tw + (i - t.x0));
        const dst = 3 * (j * this.width + i);
        this.accum[dst] += t.data[src];
        this.accum[dst + 1] += t.data[src + 1];
        this.accum[dst + 2] += t.data[src + 2];
      }
    }
  }

  destroy(): void {
    this.workers.forEach((w) => w.terminate());
  }
}
