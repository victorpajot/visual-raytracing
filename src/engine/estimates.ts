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

/** Les trois densités du chapitre 3, sur l'intervalle de 0 à 2 : `icd` place un tirage, `pdf` dit à quel point l'endroit est fréquent. */
export const DENSITIES = {
  uniform: { icd: (d: number) => 2 * d, pdf: () => 0.5, cdf: (x: number) => x / 2 },
  linear: { icd: (d: number) => Math.sqrt(4 * d), pdf: (x: number) => x / 2, cdf: (x: number) => (x * x) / 4 },
  // Le livre écrit 8 · d^(1/3) : l'inverse de x³ / 8 est 2 · d^(1/3).
  quadratic: { icd: (d: number) => 2 * Math.pow(d, 1 / 3), pdf: (x: number) => (3 / 8) * x * x, cdf: (x: number) => (x * x * x) / 8 },
} as const;
export type Density = keyof typeof DENSITIES;
export const DENSITY_IDS = Object.keys(DENSITIES) as Density[];

/** La surface sous x² entre 0 et 2. */
export const EXACT = 8 / 3;
export interface Draw1D {
  d: number;
  x: number;
  f: number;
  pdf: number;
  /** f(x) / pdf(x) : ce que rapporte le tirage. */
  value: number;
}
export function draws1D(density: Density, count: number, run = 0): Draw1D[] {
  const rng = new Rng(sampleSeed(0, 0, run)), { icd, pdf } = DENSITIES[density];
  return Array.from({ length: count }, () => {
    const d = rng.random(), x = icd(d), f = x * x, p = pdf(x);
    return { d, x, f, pdf: p, value: f / p };
  });
}
export function meanAndSpread(values: number[]): { mean: number; spread: number } {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return { mean, spread: Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length) };
}

/** Ce que doit rendre l'extrait Python de l'étape 23. */
export function densityResults(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const density of DENSITY_IDS) {
    const { mean, spread } = meanAndSpread(draws1D(density, 1000).map((d) => d.value));
    out[`${density} estimate`] = mean;
    out[`${density} spread`] = spread;
  }
  return out;
}
