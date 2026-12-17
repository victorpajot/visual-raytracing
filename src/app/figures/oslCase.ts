/**
 * Leçon bonus OSL, cas pratiques : la marche d'un sample, rebond par rebond, avec ce que voit l'adaptateur à
 * chaque impact — les ShaderGlobals, les lobes que rend le shader, le nombre tiré pour choisir le lobe, la
 * probabilité du choix et l'atténuation. Mêmes fonctions et mêmes tirages que le rendu (tracer.ts, shaders.ts) :
 * le nombre de choix est lu sur une copie du générateur juste avant `sampleLobes`, qui le tire à son tour.
 */
import type { ParamValues } from '../../steps/types';
import { step, PRIM } from '../../steps/osl/index';
import { compileScene, hitWorld, getRay, background, type CompiledScene } from '../../engine/cpu/tracer';
import { flatten, sampleLobes, type Lobe } from '../../engine/shaders';
import { Rng, sampleSeed } from '../../engine/rng';
import { Vec3, dot } from '../../engine/vec3';
import type { V } from './rayPixel';

const tup = (v: Vec3): V => [v.x, v.y, v.z];
export const meanOf = (c: V) => (c[0] + c[1] + c[2]) / 3;

export function compiled(values: ParamValues): CompiledScene {
  return compileScene(step.scene(values));
}

export interface OslLobe {
  id: Lobe['id'];
  /** Le paramètre de la closure, lisible : « fuzz = 0.1 », « eta = 0.6667 », ou rien pour le diffus. */
  param: string;
  /** La valeur du paramètre (fuzz, eta), s'il y en a un. */
  value: number | null;
  weight: V;
  mean: number;
  /** La probabilité de suivre ce lobe (1 s'il est seul). */
  p: number;
}

export interface OslBounce {
  k: number;
  prim: number;
  origin: V;
  dir: V;
  t: number;
  p: V;
  /** La normale tournée vers le rayon (N des ShaderGlobals). */
  normal: V;
  backfacing: boolean;
  lobes: OslLobe[];
  total: number;
  /** Le nombre tiré pour choisir le lobe ; null avec un seul lobe (aucun tirage). */
  u: number | null;
  chosen: number;
  /** L'atténuation rendue à l'intégrateur (wₖ / pₖ × poids propre) ; null = absorbé. */
  attenuation: V | null;
  out: V | null;
  /** Le rayon repart à l'intérieur de la sphère (réfraction) ou à l'extérieur. */
  inside: boolean;
}

export interface OslWalk {
  i: number;
  j: number;
  bounces: OslBounce[];
  end: 'background' | 'absorbed' | 'maxDepth';
  color: V;
}

function describe(l: Lobe): { param: string; value: number | null } {
  const p = l.params as { fuzz?: number; eta?: number };
  if (l.id === 'reflection') return { param: 'fuzz', value: p.fuzz ?? 0 };
  if (l.id === 'dielectric') return { param: 'eta', value: p.eta ?? 1 };
  return { param: '', value: null };
}

/** La marche du sample s du pixel (i, j), exactement comme rayColor. */
export function oslWalk(cs: CompiledScene, i: number, j: number, s: number): OslWalk {
  const { render } = cs.scene;
  const rng = new Rng(sampleSeed(render.seed, j * cs.camera.imageWidth + i, s));
  let r = getRay(cs.camera, i, j, rng, render.jitter !== false);
  const opts = { diffuse: render.diffuse ?? 'lambert' } as const;
  const bounces: OslBounce[] = [];
  let throughput = new Vec3(1, 1, 1);
  for (let depth = render.maxDepth; depth > 0; depth--) {
    const rec = hitWorld(cs, r, render.tMin, Infinity);
    if (!rec) return { i, j, bounces, end: 'background', color: tup(throughput.mul(background(r))) };
    const m = cs.spheres[rec.primIndex].shading;
    const sg = { P: rec.p, I: r.direction, N: rec.normal, Ng: rec.normal, backfacing: !rec.frontFace };
    const lobes = m.lobes ?? flatten(m.shader.surface(sg, m.params, opts));
    const means = lobes.map((l) => Math.max(0, (l.weight.x + l.weight.y + l.weight.z) / 3));
    const total = means.reduce((a, b) => a + b, 0);
    const u = lobes.length > 1 ? new Rng(rng.state).random() : null;
    const smp = sampleLobes(lobes, r.direction, rec.normal, rng);
    const center = cs.spheres[rec.primIndex].center;
    const outward = rec.p.sub(center);
    bounces.push({
      k: bounces.length + 1,
      prim: rec.primIndex,
      origin: tup(r.origin),
      dir: tup(r.direction),
      t: rec.t,
      p: tup(rec.p),
      normal: tup(rec.normal),
      backfacing: !rec.frontFace,
      lobes: lobes.map((l, n) => ({ id: l.id, ...describe(l), weight: tup(l.weight), mean: means[n], p: lobes.length > 1 ? (total > 0 ? means[n] / total : 0) : 1 })),
      total,
      u,
      chosen: smp ? smp.lobe : u !== null ? chosenAt(means, u * total) : 0,
      attenuation: smp ? tup(smp.weight) : null,
      out: smp ? tup(smp.direction) : null,
      inside: !!smp && dot(smp.direction, outward) < 0,
    });
    if (!smp) return { i, j, bounces, end: 'absorbed', color: [0, 0, 0] };
    throughput = throughput.mul(smp.weight);
    r = { origin: rec.p, direction: smp.direction };
  }
  return { i, j, bounces, end: 'maxDepth', color: [0, 0, 0] };
}

/** Le lobe où tombe le point, comme dans sampleLobes (premier cumul qui le dépasse). */
export function chosenAt(means: number[], point: number): number {
  let cumulative = 0;
  for (let k = 0; k < means.length; k++) {
    cumulative += means[k];
    if (point < cumulative) return k;
  }
  return means.length - 1;
}

export type OslPart = 'mix' | 'glass' | 'tiles';
export const PART_PRIM: Record<OslPart, number> = { mix: PRIM.mix, glass: PRIM.glass, tiles: PRIM.tiles };

/** Le pixel du sample 0 que le cas suit à son ouverture : sur la bonne sphère, et qui montre ce que le cas explique. */
function good(part: OslPart, w: OslWalk): boolean {
  const b = w.bounces[0];
  if (!b || b.prim !== PART_PRIM[part]) return false;
  if (part === 'mix') return b.lobes.length > 1 && b.chosen === 1 && !!b.attenuation;
  if (part === 'glass') return b.inside && w.bounces[1]?.prim === PRIM.glass && w.bounces[1].backfacing;
  return b.lobes.length > 1 && !!b.attenuation;
}

/** Cherche le pixel le plus proche d'un point de départ (un peu au-dessus du centre de la sphère) qui convient. */
export function pickOslPixel(cs: CompiledScene, part: OslPart): { i: number; j: number } {
  const { imageWidth: w, imageHeight: h } = cs.camera;
  const fx = { mix: 0.5, glass: 0.25, tiles: 0.75 }[part];
  const ci = Math.floor(fx * w);
  const cj = Math.floor(0.4 * h);
  const R = Math.max(2, Math.ceil(w / 8));
  const cand: [number, number, number][] = [];
  for (let dj = -R; dj <= R; dj++)
    for (let di = -R; di <= R; di++) {
      const i = ci + di, j = cj + dj;
      if (i >= 0 && j >= 0 && i < w && j < h) cand.push([di * di + dj * dj, i, j]);
    }
  cand.sort((a, b) => a[0] - b[0]);
  for (const [, i, j] of cand) if (good(part, oslWalk(cs, i, j, 0))) return { i, j };
  return { i: Math.min(w - 1, ci), j: Math.min(h - 1, cj) };
}
