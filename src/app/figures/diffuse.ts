/**
 * Étapes 6 et 7, cas pratiques : la marche au hasard du sample s du pixel choisi, rebond après rebond, avec
 * tous les intermédiaires (point touché, normale, tirages du vecteur unitaire, test du côté, direction).
 * Rejouée avec les fonctions du moteur (caméra, hitWorld, Rng) : le même chemin, au bit près, que le rendu
 * et que l'inspecteur, et les mêmes nombres que python/etapes/06_diffus.py et 07_lambert.py.
 *
 * Le tirage suit la variante de rebond de la scène (`render.diffuse`) : hémisphère au chapitre 9.1
 * (u retourné s'il part sous la surface), Lambert au chapitre 9.4 (direction = n + u).
 */
import type { ParamValues } from '../../steps/types';
import { step } from '../../steps/06-diffus/index';
import { compileScene, hitWorld, getRay, background, traceSample, type CompiledScene } from '../../engine/cpu/tracer';
import { cameraGeometry } from '../../engine/camera';
import { Rng, sampleSeed } from '../../engine/rng';
import { Vec3, dot } from '../../engine/vec3';
import type { V } from './rayPixel';

/** La graine globale de la scène (render.seed) : 0 à toutes les étapes. */
export const SEED = 0;
/** La réflectance des surfaces grises : la moitié de la lumière renvoyée. */
export const REFLECTANCE = 0.5;

const tup = (v: Vec3): V => [v.x, v.y, v.z];

/** Un essai de random_unit_vector : le point tiré dans le cube, sa longueur au carré, gardé ou rejeté. */
export interface TryCalc {
  p: V;
  lensq: number;
  ok: boolean;
}

export interface BounceCalc {
  /** Numéro du rebond, à partir de 1. */
  k: number;
  /** Le rayon qui arrive : origine et direction. */
  origin: V;
  dir: V;
  /** 0 = la sphère, 1 = le sol. */
  winner: 0 | 1;
  t: number;
  /** Le point touché P = origine + t · direction. */
  p: V;
  /** P − center, puis la normale (longueur 1, tournée vers le rayon). */
  center: V;
  radius: number;
  outward: V;
  frontFace: boolean;
  normal: V;
  /** Les essais de random_unit_vector (le dernier est gardé) et le vecteur unitaire u obtenu. */
  tries: TryCalc[];
  u: V;
  /** u · n, et la direction gardée en hémisphère : u si positif, −u sinon. */
  dotUN: number;
  flipped: boolean;
  /** Lambert (chapitre 9.4) : la somme n + u, la direction gardée telle quelle. */
  sum: V;
  /** La direction du rebond, selon la variante de la scène. */
  out: V;
  /** Touche d'acné : le rebond retouche la surface qu'il vient de quitter (t sous le millième). */
  acne: boolean;
}

export interface WalkCalc {
  s: number;
  /** Les deux tirages du jitter et la direction du rayon caméra. */
  r1: number;
  r2: number;
  dir0: V;
  bounces: BounceCalc[];
  /** Comment le chemin finit : le fond, ou la profondeur max. */
  end: 'background' | 'maxDepth';
  /** La direction du dernier rayon et la couleur du fond qu'il voit (null si profondeur max). */
  lastDir: V;
  sky: V | null;
  /** reflectance^k, k = nombre de rebonds. */
  factor: number;
  /** La couleur du sample : factor × fond, ou noir. */
  color: V;
}

export interface DiffuseCalc {
  i: number;
  j: number;
  width: number;
  height: number;
  spp: number;
  depth: number;
  samples: WalkCalc[];
  sum: V;
  mean: V;
  clamped: V;
  bytes: [number, number, number];
}

export function compiled(values: ParamValues): CompiledScene {
  return compileScene(step.scene(values));
}

/** random_unit_vector, essai par essai (le même code que vec3.ts, pour voir les rejets). */
function unitVectorTries(rng: Rng): { tries: TryCalc[]; u: Vec3 } {
  const tries: TryCalc[] = [];
  for (;;) {
    const p = Vec3.random(rng, -1, 1);
    const lensq = p.lengthSquared();
    const ok = 1e-160 < lensq && lensq <= 1;
    tries.push({ p: tup(p), lensq, ok });
    if (ok) return { tries, u: p.div(Math.sqrt(lensq)) };
  }
}

/** Un rebond est de l'acné quand le rayon retouche sa propre surface, à un t minuscule. */
export const ACNE_T = 1e-3;

/**
 * Le sample s du pixel (i, j) : la marche complète. `tMin` remplace le seuil de la scène quand il est
 * donné (le cas pratique de l'acné rejoue la même marche avec et sans seuil).
 */
export function walkSample(cs: CompiledScene, i: number, j: number, s: number, tMinOverride?: number): WalkCalc {
  const { render } = cs.scene;
  const rng = new Rng(sampleSeed(render.seed, j * cs.camera.imageWidth + i, s));
  // getRay consomme deux tirages (jitter) ; on les relit pour les afficher, puis on rejoue getRay à l'identique.
  const peek = new Rng(sampleSeed(render.seed, j * cs.camera.imageWidth + i, s));
  const r1 = peek.random();
  const r2 = peek.random();
  let ray = getRay(cs.camera, i, j, rng, render.jitter ?? true);
  const dir0 = tup(ray.direction);
  const bounces: BounceCalc[] = [];
  const tMin = tMinOverride ?? render.tMin;
  const variant = render.diffuse ?? 'lambert';
  for (let depth = render.maxDepth; depth > 0; depth--) {
    const rec = hitWorld(cs, ray, tMin, Infinity);
    if (!rec) {
      const sky = tup(background(ray));
      const factor = Math.pow(REFLECTANCE, bounces.length);
      return { s, r1, r2, dir0, bounces, end: 'background', lastDir: tup(ray.direction), sky, factor, color: [sky[0] * factor, sky[1] * factor, sky[2] * factor] };
    }
    const sp = cs.objects[rec.primIndex];
    const outward = rec.p.sub(sp.center).div(sp.radius);
    const { tries, u } = unitVectorTries(rng);
    const dotUN = dot(u, rec.normal);
    const sum = rec.normal.add(u);
    // Hémisphère : le vecteur tiré, retourné s'il part sous la surface. Lambert : la normale + le vecteur.
    const out = variant === 'hemisphere' ? (dotUN > 0 ? u : u.neg()) : sum.nearZero() ? rec.normal : sum;
    bounces.push({
      k: bounces.length + 1,
      origin: tup(ray.origin),
      dir: tup(ray.direction),
      winner: sp.radius > 100 ? 1 : 0,
      t: rec.t,
      p: tup(rec.p),
      center: tup(sp.center),
      radius: sp.radius,
      outward: tup(outward),
      frontFace: rec.frontFace,
      normal: tup(rec.normal),
      tries,
      u: tup(u),
      dotUN,
      flipped: dotUN <= 0,
      sum: tup(sum),
      out: tup(out),
      acne: rec.t < ACNE_T,
    });
    ray = { origin: rec.p, direction: out };
  }
  return { s, r1, r2, dir0, bounces, end: 'maxDepth', lastDir: tup(ray.direction), sky: null, factor: Math.pow(REFLECTANCE, bounces.length), color: [0, 0, 0] };
}

/** La couleur moyenne d'un pixel (ses N samples, par le moteur) : pour peindre la grille du choix du pixel. */
export function meanColor(cs: CompiledScene, i: number, j: number, maxSamples = Infinity): V {
  // `maxSamples` : la vignette d'un cas pratique peint des centaines de pixels, elle se contente
  // des premiers samples ; le rendu et les tableaux, eux, gardent tous les samples.
  const spp = Math.min(cs.scene.render.samplesPerPixel, maxSamples);
  let r = 0, g = 0, b = 0;
  for (let s = 0; s < spp; s++) {
    const c = traceSample(cs, i, j, s).color;
    r += c.x; g += c.y; b += c.z;
  }
  return [r / spp, g / spp, b / spp];
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Les N samples du pixel choisi et leur moyenne (la couleur linéaire du pixel, avant tout gamma). */
export function pixelWalks(cs: CompiledScene, pick: { i: number; j: number }): DiffuseCalc {
  const cam = cameraGeometry(cs.scene.camera);
  const i = Math.min(pick.i, cam.imageWidth - 1);
  const j = Math.min(pick.j, cam.imageHeight - 1);
  const spp = cs.scene.render.samplesPerPixel;
  const samples: WalkCalc[] = [];
  let sum: V = [0, 0, 0];
  for (let s = 0; s < spp; s++) {
    const w = walkSample(cs, i, j, s);
    samples.push(w);
    sum = [sum[0] + w.color[0], sum[1] + w.color[1], sum[2] + w.color[2]];
  }
  const mean: V = [sum[0] / spp, sum[1] / spp, sum[2] / spp];
  const clamped: V = [clamp01(mean[0]), clamp01(mean[1]), clamp01(mean[2])];
  const bytes = clamped.map((c) => Math.trunc(255.999 * c)) as [number, number, number];
  return { i, j, width: cam.imageWidth, height: cam.imageHeight, spp, depth: cs.scene.render.maxDepth, samples, sum, mean, clamped, bytes };
}
