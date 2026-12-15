/**
 * Étape 5, cas pratiques : les N rayons du pixel choisi, tirés au hasard dans le carré du pixel,
 * ce que chacun voit, et leur moyenne. Mêmes tirages que le moteur (Rng + sampleSeed : une graine
 * par pixel et par sample) et que python/etapes/05_antialiasing.py, donc mêmes nombres partout.
 */
import type { ParamValues } from '../../steps/types';
import type { Scene } from '../../engine/scene';
import { step } from '../../steps/05-antialiasing/index';
import { Rng, sampleSeed } from '../../engine/rng';
import { add, backgroundColor, mul, rayPixel, sub, type RayPixelCalc, type V } from './rayPixel';
import { hitRay, type HitCalc } from './normals';

/** La graine globale de la scène (render.seed) : 0 à toutes les étapes. */
export const SEED = 0;

/**
 * Couleur « à plat » pour les schémas de L'idée : la sphère en rouge, le sol en vert, le fond tel quel.
 * La normale peinte (bleu-vert sur le bord haut) se confond avec le ciel : le bord ne se voyait pas (Victor).
 */
export const FLAT_SPHERE: V = [1, 0.23, 0.23];
export const FLAT_GROUND: V = [0.35, 0.83, 0.54];
export function flatColor(hit: HitCalc): V {
  return hit.winner === 0 ? FLAT_SPHERE : hit.winner === 1 ? FLAT_GROUND : hit.color;
}

export interface SampleCalc {
  /** L'indice du rayon, de 0 à N − 1. */
  s: number;
  /** Les deux tirages random() de ce rayon, dans [0, 1). */
  r1: number;
  r2: number;
  /** Le décalage dans le carré du pixel, en pas de pixel : random() − ½, entre −½ et ½. */
  ox: number;
  oy: number;
  /** Le point visé : pixel_center + ox·pixel_delta_u + oy·pixel_delta_v. */
  pixelSample: V;
  /** La direction du rayon : pixel_sample − eye. */
  dir: V;
  /** Ce que voit le rayon (sphère, sol ou fond) et sa couleur. */
  hit: HitCalc;
  color: V;
}

export interface AntialiasCalc {
  ray: RayPixelCalc;
  /** N, samples_per_pixel. */
  spp: number;
  samples: SampleCalc[];
  /** La somme des N couleurs, composante par composante. */
  sum: V;
  /** pixel_samples_scale = 1 / N. */
  scale: number;
  /** La moyenne : sum × scale. */
  mean: V;
  /** Chaque composante ramenée dans 0..1 (sans effet ici). */
  clamped: V;
  /** Les trois octets du PPM : int(255.999 × c). */
  bytes: [number, number, number];
}

/** Le rayon numéro s du pixel décrit par `ray` : les mêmes tirages que le moteur pour ce pixel et ce sample. */
export function sampleAt(values: ParamValues, ray: RayPixelCalc, s: number): SampleCalc {
  const rng = new Rng(sampleSeed(SEED, ray.j * ray.width + ray.i, s));
  const r1 = rng.random();
  const r2 = rng.random();
  const ox = r1 - 0.5;
  const oy = r2 - 0.5;
  const pixelSample = add(add(ray.center, mul(ray.du, ox)), mul(ray.dv, oy));
  const dir = sub(pixelSample, ray.eye);
  const hit = hitRay(values, ray.eye, dir, backgroundColor(dir));
  return { s, r1, r2, ox, oy, pixelSample, dir, hit, color: hit.color };
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Les N rayons du pixel choisi et leur moyenne. */
export function pixelSamples(values: ParamValues, pick: { i: number; j: number }): AntialiasCalc {
  const ray = rayPixel(values, pick);
  const spp = Math.max(1, Math.round(Number(values.spp ?? 1)));
  const samples: SampleCalc[] = [];
  let sum: V = [0, 0, 0];
  for (let s = 0; s < spp; s++) {
    const smp = sampleAt(values, ray, s);
    samples.push(smp);
    sum = add(sum, smp.color);
  }
  const scale = 1 / spp;
  const mean = mul(sum, scale);
  const clamped: V = [clamp01(mean[0]), clamp01(mean[1]), clamp01(mean[2])];
  const bytes = clamped.map((c) => Math.trunc(255.999 * c)) as [number, number, number];
  return { ray, spp, samples, sum, scale, mean, clamped, bytes };
}

/**
 * La couleur moyenne du pixel (i, j) avec N rayons : pour les schémas qui peignent plusieurs pixels.
 * `first` décale les numéros de sample (first..first + N − 1) : d'autres tirages, pour « relancer les dés ».
 * `flat` : la sphère et le sol peints à plat (schémas de L'idée).
 */
export function meanColor(values: ParamValues, i: number, j: number, spp: number, first = 0, flat = false): V {
  const ray = rayPixel(values, { i, j });
  let sum: V = [0, 0, 0];
  for (let s = 0; s < spp; s++) {
    const smp = sampleAt(values, ray, first + s);
    sum = add(sum, flat ? flatColor(smp.hit) : smp.color);
  }
  return mul(sum, 1 / spp);
}

/** Ce que voit le rayon qui passe par le point (ox, oy) du carré du pixel, sans tirage : pour dessiner le contenu du pixel. */
export function seenAt(values: ParamValues, ray: RayPixelCalc, ox: number, oy: number): HitCalc {
  const pixelSample = add(add(ray.center, mul(ray.du, ox)), mul(ray.dv, oy));
  const dir = sub(pixelSample, ray.eye);
  return hitRay(values, ray.eye, dir, backgroundColor(dir));
}

/** La scène du moteur pour ces réglages : la scène de l'étape 5 (jitter, moyenne des samples), celle que rend l'onglet Rendu. */
export function sceneOf(values: ParamValues): Scene {
  return step.scene(values);
}
