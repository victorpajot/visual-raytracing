/// <reference lib="webworker" />
/** Worker du moteur de référence : reçoit la scène une fois, puis rend des tuiles. */
import { compileScene, traceSample, type CompiledScene } from './tracer';
import type { Scene } from '../scene';

export type WorkerRequest =
  | { type: 'scene'; scene: Scene }
  | { type: 'tile'; id: number; x0: number; y0: number; x1: number; y1: number; s0: number; s1: number };

export interface TileResult {
  id: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  data: Float32Array;
}

let cs: CompiledScene | null = null;

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data;
  if (msg.type === 'scene') {
    cs = compileScene(msg.scene);
    return;
  }
  if (!cs) throw new Error('scène absente');
  const tw = msg.x1 - msg.x0;
  const data = new Float32Array(3 * tw * (msg.y1 - msg.y0));
  for (let j = msg.y0; j < msg.y1; j++) {
    for (let i = msg.x0; i < msg.x1; i++) {
      const k = 3 * ((j - msg.y0) * tw + (i - msg.x0));
      for (let s = msg.s0; s < msg.s1; s++) {
        const c = traceSample(cs, i, j, s).color;
        data[k] += c.x;
        data[k + 1] += c.y;
        data[k + 2] += c.z;
      }
    }
  }
  const res: TileResult = { id: msg.id, x0: msg.x0, y0: msg.y0, x1: msg.x1, y1: msg.y1, data };
  (self as unknown as DedicatedWorkerGlobalScope).postMessage(res, [data.buffer]);
};
