/**
 * Étape 3, cas pratique : le test « le rayon du pixel touche-t-il la sphère ? », avec les mêmes
 * noms que dans python/etapes/03_sphere.py (hit_sphere). Partagé par le pas à pas (SphereHit)
 * et les petits schémas de chaque ligne (SphereStepFigure).
 */
import type { ParamValues } from '../../steps/types';
import type { Scene } from '../../engine/scene';
import { step } from '../../steps/03-sphere/index';
import { add, dot, mul, rayPixel, sub, type RayPixelCalc, type V } from './rayPixel';

export interface SphereHitCalc {
  ray: RayPixelCalc;
  center: V;
  radius: number;
  /** Du point de départ du rayon au centre de la sphère : center − eye. */
  oc: V;
  a: number;
  /** direction · oc, avant le × −2. */
  dOc: number;
  b: number;
  c: number;
  disc: number;
  /** Les deux solutions t (entrée, sortie) quand le discriminant est ≥ 0. */
  roots: number[];
  hit: boolean;
  /** Le point du rayon le plus proche du centre : eye + (dOc / a) · direction. */
  foot: V;
}

/** Le livre : rayon 0,5 à 1 devant l'œil ; ici 5 à 10 (plus loin que le capteur, à 4), mêmes proportions. */
export const SPHERE_RADIUS = 5;
export const SPHERE_Z = -10;

export function sphereHit(values: ParamValues, pick: { i: number; j: number }): SphereHitCalc {
  const ray = rayPixel(values, pick);
  const center: V = [0, Number(values.sphereY ?? 0), Number(values.sphereZ ?? SPHERE_Z)];
  const radius = SPHERE_RADIUS;
  const oc = sub(center, ray.eye);
  const a = dot(ray.dir, ray.dir);
  const dOc = dot(ray.dir, oc);
  const b = -2 * dOc;
  const c = dot(oc, oc) - radius * radius;
  const disc = b * b - 4 * a * c;
  const roots = disc >= 0 ? [(-b - Math.sqrt(disc)) / (2 * a), (-b + Math.sqrt(disc)) / (2 * a)] : [];
  const foot = add(ray.eye, mul(ray.dir, dOc / a));
  return { ray, center, radius, oc, a, dOc, b, c, disc, roots, hit: disc >= 0, foot };
}

/** Le point P(t) du rayon. */
export const at = (ray: RayPixelCalc, t: number): V => add(ray.eye, mul(ray.dir, t));

/** La scène du moteur pour ces réglages : la scène de l'étape 3 (sphère rouge sur le fond), celle que rend l'onglet Rendu. */
export function sceneOf(values: ParamValues): Scene {
  return step.scene(values);
}
