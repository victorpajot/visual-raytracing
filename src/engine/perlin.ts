/**
 * Le bruit du tome 2, chapitre 5 : un nombre au hasard en chaque point de l'espace, toujours le même au même
 * endroit, et proche de celui des points voisins. Les tables sont tirées une fois avec le PRNG partagé et une
 * graine fixe : le bruit est le même dans l'app, sur le GPU et dans l'extrait Python.
 */
import { Rng } from './rng';
import { Vec3, dot, unitVector } from './vec3';
import type { NoiseKind } from './scene';

const POINTS = 256;
const SEED = 1;

interface Tables {
  vectors: Vec3[];
  values: number[];
  perm: [number[], number[], number[]];
}
let tables: Tables | null = null;

/** Le constructeur de la classe perlin : des vecteurs de longueur 1, trois mélanges de 0..255, puis des valeurs. */
export function noiseTables(): Tables {
  if (tables) return tables;
  const rng = new Rng(SEED);
  const vectors = Array.from({ length: POINTS }, () => unitVector(Vec3.random(rng, -1, 1)));
  const shuffled = () => {
    const p = Array.from({ length: POINTS }, (_, k) => k);
    for (let i = POINTS - 1; i > 0; i--) {
      const target = Math.floor(rng.range(0, i + 1));
      [p[i], p[target]] = [p[target], p[i]];
    }
    return p;
  };
  const perm: Tables['perm'] = [shuffled(), shuffled(), shuffled()];
  const values = Array.from({ length: POINTS }, () => rng.random());
  return (tables = { vectors, values, perm });
}

/** Le numéro tiré pour la case (i, j, k) : trois tables de mélange, combinées par un ou exclusif. */
export function noiseCell(i: number, j: number, k: number): number {
  const { perm } = noiseTables();
  return perm[0][i & 255] ^ perm[1][j & 255] ^ perm[2][k & 255];
}

export interface Corner {
  /** 0 ou 1 sur chaque axe : quel coin de la case. */
  d: [number, number, number];
  index: number;
  /** Du coin au point. */
  offset: Vec3;
  /** Ce que vaut le coin : sa valeur, ou le produit scalaire de son vecteur avec `offset`. */
  value: number;
  weight: number;
}

/** Les huit coins de la case de p, avec leur valeur et leur poids (dans l'ordre des boucles du livre). */
export function noiseCorners(p: Vec3, soft: boolean, vectors: boolean): Corner[] {
  const t = noiseTables();
  const i = Math.floor(p.x), j = Math.floor(p.y), k = Math.floor(p.z);
  const u = p.x - i, v = p.y - j, w = p.z - k;
  const s = (x: number) => (soft ? x * x * (3 - 2 * x) : x);
  const uu = s(u), vv = s(v), ww = s(w);
  const out: Corner[] = [];
  for (let a = 0; a < 2; a++)
    for (let b = 0; b < 2; b++)
      for (let c = 0; c < 2; c++) {
        const index = noiseCell(i + a, j + b, k + c), offset = new Vec3(u - a, v - b, w - c);
        const weight = (a * uu + (1 - a) * (1 - uu)) * (b * vv + (1 - b) * (1 - vv)) * (c * ww + (1 - c) * (1 - ww));
        out.push({ d: [a, b, c], index, offset, value: vectors ? dot(t.vectors[index], offset) : t.values[index], weight });
      }
  return out;
}

/** La somme des huit coins, dans le même ordre que `noiseCorners` mais sans rien allouer : c'est la boucle du rendu. */
function blend(p: Vec3, soft: boolean, vectors: boolean): number {
  const t = noiseTables();
  const i = Math.floor(p.x), j = Math.floor(p.y), k = Math.floor(p.z);
  const u = p.x - i, v = p.y - j, w = p.z - k;
  const uu = soft ? u * u * (3 - 2 * u) : u, vv = soft ? v * v * (3 - 2 * v) : v, ww = soft ? w * w * (3 - 2 * w) : w;
  let sum = 0;
  for (let a = 0; a < 2; a++)
    for (let b = 0; b < 2; b++)
      for (let c = 0; c < 2; c++) {
        const n = noiseCell(i + a, j + b, k + c), g = t.vectors[n];
        const value = vectors ? g.x * (u - a) + g.y * (v - b) + g.z * (w - c) : t.values[n];
        sum += (a * uu + (1 - a) * (1 - uu)) * (b * vv + (1 - b) * (1 - vv)) * (c * ww + (1 - c) * (1 - ww)) * value;
      }
  return sum;
}

/** perlin::noise : entre −1 et 1, nul sur les points entiers. */
export const perlin = (p: Vec3): number => blend(p, true, true);

export const OCTAVES = 7;
/** perlin::turb : des bruits de plus en plus fins et de plus en plus faibles, additionnés. */
export function turbulence(p: Vec3, octaves = OCTAVES): number {
  let sum = 0, weight = 1, q = p;
  for (let k = 0; k < octaves; k++) {
    sum += weight * perlin(q);
    weight *= 0.5;
    q = q.scale(2);
  }
  return Math.abs(sum);
}

/** noise_texture::value, une branche par étape du chapitre. */
export function noiseValue(kind: NoiseKind, scale: number, p: Vec3): number {
  switch (kind) {
    case 'cells': {
      const q = p.scale(scale);
      return noiseTables().values[noiseCell(Math.floor(q.x), Math.floor(q.y), Math.floor(q.z))];
    }
    case 'linear':
      return blend(p.scale(scale), false, false);
    case 'smooth':
      return blend(p.scale(scale), true, false);
    case 'gradient':
      return 0.5 * (1 + perlin(p.scale(scale)));
    case 'turbulence':
      return turbulence(p);
    case 'marble':
      return 0.5 * (1 + Math.sin(scale * p.z + 10 * turbulence(p)));
  }
}

/** Les tables pour le GPU : 256 vec4u (vecteur, puis les trois mélanges dans un mot), et les valeurs quatre par quatre. */
export const NOISE_VECS = POINTS + POINTS / 4;
export function packNoise(u: Uint32Array, f: Float32Array, at: number): void {
  const t = noiseTables();
  t.vectors.forEach((v, k) => {
    f.set(v.toArray(), at + 4 * k);
    u[at + 4 * k + 3] = t.perm[0][k] | (t.perm[1][k] << 8) | (t.perm[2][k] << 16);
  });
  f.set(t.values, at + 4 * POINTS);
}
