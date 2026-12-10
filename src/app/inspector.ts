/**
 * Inspecteur de pixel : rejoue sur le CPU les samples d'un pixel avec les mêmes graines que
 * le rendu, et enregistre leurs chemins. La moyenne des samples rejoués retombe sur la
 * couleur affichée (aux écarts float32 du GPU près, voir docs/spike-parite.md).
 */
import { compileScene, traceSample, type PathVertex } from '../engine/cpu/tracer';
import type { Scene } from '../engine/scene';
import type { Vec3Tuple } from '../engine/scene';

export interface PixelSelection {
  i: number;
  j: number;
  /** Largeur de l'image rendue : la graine d'un sample dépend de l'index j * largeur + i. */
  width: number;
}

export interface InspectedSample {
  index: number;
  color: Vec3Tuple;
  path: PathVertex[];
  randomCalls: number;
}

export interface Inspection {
  pixel: PixelSelection;
  samples: InspectedSample[];
  /** Moyenne linéaire des samples rejoués. */
  mean: Vec3Tuple;
  /** Nombre total de samples du rendu (on n'en rejoue qu'une partie si besoin). */
  totalSamples: number;
  /** Correction gamma appliquée à l'affichage. */
  gamma: boolean;
}

/** Nombre max de samples rejoués et dessinés : au-delà, la vue 3D devient illisible. */
export const MAX_INSPECTED = 64;

export function inspectPixel(scene: Scene, pixel: PixelSelection, samples: number): Inspection {
  const cs = compileScene({ ...scene, camera: { ...scene.camera, imageWidth: pixel.width } });
  const n = Math.min(samples, MAX_INSPECTED);
  const out: InspectedSample[] = [];
  const sum = [0, 0, 0];
  for (let s = 0; s < n; s++) {
    const r = traceSample(cs, pixel.i, pixel.j, s, true);
    out.push({ index: s, color: r.color.toArray(), path: r.path!, randomCalls: r.randomCalls });
    sum[0] += r.color.x;
    sum[1] += r.color.y;
    sum[2] += r.color.z;
  }
  return { pixel, samples: out, mean: [sum[0] / n, sum[1] / n, sum[2] / n], totalSamples: samples, gamma: scene.render.gamma ?? true };
}
