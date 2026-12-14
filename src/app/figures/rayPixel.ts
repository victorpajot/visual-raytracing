/**
 * Étape 2, cas pratique : le calcul du rayon d'un pixel, avec les mêmes noms que dans
 * python/etapes/02_rayons.py. Partagé par le schéma principal (RayPixel00) et les petits
 * schémas de chaque ligne du calcul (RayStepFigure).
 */
import type { ParamValues } from '../../steps/types';

export type V = [number, number, number];
export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
// 4 chiffres significatifs : assez pour voir un pas de pixel (0.008889) sans noyer la lecture.
export const n = (x: number) => (Math.abs(x) < 1e-9 ? '0' : String(Number(x.toPrecision(4))));
export const v3 = (a: V) => `[${a.map(n).join(', ')}]`;

export interface RayPixelCalc {
  width: number;
  height: number;
  focal: number;
  vh: number;
  vw: number;
  eye: V;
  u: V;
  v: V;
  du: V;
  dv: V;
  ul: V;
  p00: V;
  i: number;
  j: number;
  center: V;
  dir: V;
  len: number;
  unit: V;
  a: number;
  color: V;
}

/** Capteur par défaut, en unités de scène (1 unité = 1 mm ici) : 16 × 8. Le livre : viewport 2 de haut au format 16/9, à la focale 1 ; même champ de vision avec la focale 4. */
export const SENSOR_WIDTH = 16;
export const SENSOR_HEIGHT = 8;
/** Focale par défaut (même unité) : avec le capteur 16 × 8, un pixel de l'image 8 × 4 mesure 2 et le champ de vision est celui du livre (90°). */
export const FOCAL_LENGTH = 4;

/** Le calcul complet pour le pixel (i, j) demandé, ramené dans l'image. */
export function rayPixel(values: ParamValues, pick: { i: number; j: number }): RayPixelCalc {
  const width = Number(values.width);
  const vw = Number(values.sensorWidth ?? SENSOR_WIDTH);
  const vh = Number(values.sensorHeight ?? SENSOR_HEIGHT);
  // Le format de l'image vient du capteur (même calcul que le moteur : aspect = largeur / hauteur du capteur).
  const height = Math.max(1, Math.trunc(width / (vw / vh)));
  const focal = Number(values.focal ?? FOCAL_LENGTH);
  const eye: V = [0, 0, 0];
  const u: V = [vw, 0, 0];
  const v: V = [0, -vh, 0];
  const du = mul(u, 1 / width);
  const dv = mul(v, 1 / height);
  const ul = sub(sub(sub(eye, [0, 0, focal]), mul(u, 0.5)), mul(v, 0.5));
  const p00 = add(ul, mul(add(du, dv), 0.5));
  const i = Math.min(Math.max(0, Math.round(pick.i) || 0), width - 1);
  const j = Math.min(Math.max(0, Math.round(pick.j) || 0), height - 1);
  const center = add(add(p00, mul(du, i)), mul(dv, j));
  const dir = sub(center, eye);
  const len = Math.hypot(...dir);
  const unit = mul(dir, 1 / len);
  const a = (unit[1] + 1) / 2;
  const color = add(mul([1, 1, 1], 1 - a), mul([0.5, 0.7, 1], a));
  return { width, height, focal, vh, vw, eye, u, v, du, dv, ul, p00, i, j, center, dir, len, unit, a, color };
}

/** La couleur du fond (étape 2) pour une direction quelconque : le dégradé selon la hauteur de la direction ramenée à la longueur 1. */
export function backgroundColor(dir: V): V {
  const unit = mul(dir, 1 / Math.hypot(...dir));
  const a = (unit[1] + 1) / 2;
  return add(mul([1, 1, 1], 1 - a), mul([0.5, 0.7, 1], a));
}

export const cssColor = (c: V) => `rgb(${c.map((x) => Math.round(255 * Math.min(1, Math.max(0, x)))).join(',')})`;
