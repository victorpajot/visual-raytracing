/**
 * Des estimations par tirages au hasard, sans scène (tome 3, chapitres 2 et 3) : les mêmes suites de nombres que dans
 * python/etapes/22_monte_carlo.py et 23_densites.py. Les schémas et les cas pratiques les rejouent.
 */
import { Rng, sampleSeed } from './rng';

export interface Dart {
  x: number;
  y: number;
  inside: boolean;
}

/** N points au hasard dans le carré de −1 à 1. `side` : un point par case d'une grille side × side (chapitre 2.3). */
export function darts(count: number, run = 0, side = 0): Dart[] {
  const rng = new Rng(sampleSeed(0, 0, run));
  return Array.from({ length: count }, (_, k) => {
    const x = side ? (2 * ((k % side) + rng.random())) / side - 1 : 2 * rng.random() - 1;
    const y = side ? (2 * (Math.floor(k / side) + rng.random())) / side - 1 : 2 * rng.random() - 1;
    return { x, y, inside: x * x + y * y < 1 };
  });
}

/** π, estimé par la part des points qui tombent dans le cercle. */
export const piOf = (points: Dart[]): number => (4 * points.filter((p) => p.inside).length) / points.length;

/** L'erreur typique (racine de la moyenne des carrés) sur plusieurs essais. */
export function piError(side: number, stratified: boolean, runs: number): number {
  let sum = 0;
  for (let run = 0; run < runs; run++) sum += (piOf(darts(side * side, run, stratified ? side : 0)) - Math.PI) ** 2;
  return Math.sqrt(sum / runs);
}

/** Ce que doit rendre l'extrait Python de l'étape 22. */
export function piResults(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const side of [4, 16, 64]) {
    out[`plain ${side * side}`] = piOf(darts(side * side));
    out[`stratified ${side * side}`] = piOf(darts(side * side, 0, side));
  }
  const f = darts(4096).map((p) => (p.inside ? 4 : 0)), mean = f.reduce((a: number, b) => a + b, 0) / f.length;
  out.spread = Math.sqrt(f.reduce((a: number, b) => a + (b - mean) ** 2, 0) / f.length);
  return out;
}
