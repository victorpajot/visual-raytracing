/**
 * Étape 8, cas pratiques : le rebond sur une surface de métal, rejoué avec les fonctions du moteur.
 *  - « Le rebond miroir » : la direction de sortie calculée, ligne par ligne (produit scalaire, part le
 *    long de la normale, soustraction, longueur 1, fuzz) ;
 *  - « Le fuzz » : les N samples du pixel, leurs directions tirées autour du reflet, et ceux qui
 *    repartent sous la surface (absorbés).
 * Le même chemin, au bit près, que le rendu et que l'inspecteur, et les mêmes nombres que
 * python/etapes/08_metal.py.
 */
import type { ParamValues } from '../../steps/types';
import { step } from '../../steps/08-metal/index';
import { compileScene, hitWorld, getRay, background, type CompiledScene } from '../../engine/cpu/tracer';
import { diffuse, reflection } from '../../engine/closures';
import { Rng, sampleSeed } from '../../engine/rng';
import { Vec3, dot, reflect, unitVector } from '../../engine/vec3';
import type { V } from './rayPixel';

const tup = (v: Vec3): V => [v.x, v.y, v.z];

export function compiled(values: ParamValues): CompiledScene {
  return compileScene(step.scene(values));
}

/** Un rebond de la marche : ce que le rayon touche, et comment il repart. */
export interface MetalBounce {
  /** Numéro du rebond, à partir de 1. */
  k: number;
  origin: V;
  dir: V;
  /** L'index de la sphère touchée (0 la mate, 1 le sol, 2 le miroir, 3 le métal doré). */
  prim: number;
  kind: 'matte' | 'metal';
  t: number;
  p: V;
  center: V;
  radius: number;
  normal: V;
  albedo: V;
  /** Métal : les intermédiaires du calcul de la direction de sortie. */
  dotDN: number;
  along: V;
  reflected: V;
  unit: V;
  fuzz: number;
  /** Le vecteur unitaire tiré pour le fuzz (toujours tiré, même quand fuzz vaut 0). */
  u: V;
  /** La direction du rebond ; null = le rayon repart sous la surface, il est absorbé. */
  out: V | null;
  dotOutN: number;
  absorbed: boolean;
}

export interface MetalWalk {
  i: number;
  j: number;
  s: number;
  /** La direction du rayon de caméra (jitterée dans le pixel). */
  dir0: V;
  bounces: MetalBounce[];
  /** Comment la marche finit. */
  end: 'background' | 'absorbed' | 'maxDepth';
  /** La couleur du fond atteint, s'il y en a un. */
  bg: V | null;
  /** La couleur rapportée par ce sample. */
  color: V;
}

/** La marche du sample s du pixel (i, j), rebond par rebond, exactement comme rayColor. */
export function metalWalk(cs: CompiledScene, i: number, j: number, s: number): MetalWalk {
  const { render } = cs.scene;
  const rng = new Rng(sampleSeed(render.seed, j * cs.camera.imageWidth + i, s));
  let r = getRay(cs.camera, i, j, rng, render.jitter !== false);
  const dir0 = tup(r.direction);
  const bounces: MetalBounce[] = [];
  let throughput = new Vec3(1, 1, 1);
  let end: MetalWalk['end'] = 'maxDepth';
  let bg: V | null = null;
  let color = Vec3.zero;
  for (let depth = render.maxDepth; depth > 0; depth--) {
    const rec = hitWorld(cs, r, render.tMin, Infinity);
    if (!rec) {
      end = 'background';
      const b = background(r);
      bg = tup(b);
      color = throughput.mul(b);
      break;
    }
    const sph = cs.spheres[rec.primIndex];
    // Le shader du matériau (matte ou metal à cette étape) : sa couleur est le poids de son unique lobe.
    const metal = sph.shading.shader.name === 'metal';
    const albedo = sph.shading.flat;
    const fuzz = metal ? (sph.shading.params.fuzz as number) : 0;
    const dirIn = r.direction;
    // Les mêmes opérations, dans le même ordre que la closure : les nombres affichés sont ceux du rendu.
    const dn = dot(dirIn, rec.normal);
    const along = rec.normal.scale(2 * dn);
    const reflected = reflect(dirIn, rec.normal);
    const unit = metal ? unitVector(reflected) : reflected;
    const before = rng.count;
    const sample = metal
      ? reflection.sample(dirIn, rec.normal, rng, { fuzz })
      : diffuse.sample(dirIn, rec.normal, rng, { variant: render.diffuse ?? 'lambert' });
    void before;
    // Le vecteur tiré pour le fuzz, retrouvé par différence : out = unit + fuzz · u.
    const u = metal && sample && fuzz > 0 ? sample.direction.sub(unit).scale(1 / fuzz) : Vec3.zero;
    const out = sample ? tup(sample.direction) : null;
    bounces.push({
      k: bounces.length + 1,
      origin: tup(r.origin),
      dir: tup(dirIn),
      prim: rec.primIndex,
      kind: metal ? 'metal' : 'matte',
      t: rec.t,
      p: tup(rec.p),
      center: tup(sph.center),
      radius: sph.radius,
      normal: tup(rec.normal),
      albedo: tup(albedo),
      dotDN: dn,
      along: tup(along),
      reflected: tup(reflected),
      unit: tup(unit),
      fuzz,
      u: tup(u),
      out,
      dotOutN: sample ? dot(sample.direction, rec.normal) : 0,
      absorbed: !sample,
    });
    if (!sample) {
      end = 'absorbed';
      color = Vec3.zero;
      break;
    }
    // Comme le shader : Ci = albedo × closure, le poids du rebond est albedo × le poids propre du lobe (1).
    throughput = throughput.mul(albedo.mul(sample.weight));
    r = { origin: rec.p, direction: sample.direction };
  }
  return { i, j, s, dir0, bounces, end, bg, color: tup(color) };
}

export interface PixelMetal {
  width: number;
  height: number;
  /** Le pixel étudié, ramené dans l'image. */
  i: number;
  j: number;
  spp: number;
  depth: number;
  samples: MetalWalk[];
  /** La moyenne des samples : la couleur linéaire du pixel. */
  mean: V;
}

/** Les N samples du pixel choisi, et leur moyenne. */
export function pixelMetal(cs: CompiledScene, pick: { i: number; j: number }, maxSamples = 16): PixelMetal {
  const { imageWidth: width, imageHeight: height } = cs.camera;
  const spp = cs.scene.render.samplesPerPixel;
  const i = Math.min(width - 1, Math.max(0, pick.i));
  const j = Math.min(height - 1, Math.max(0, pick.j));
  const samples: MetalWalk[] = [];
  let sum = Vec3.zero;
  for (let s = 0; s < spp; s++) {
    const w = metalWalk(cs, i, j, s);
    sum = sum.add(Vec3.fromArray(w.color));
    if (samples.length < maxSamples) samples.push(w);
  }
  return { width, height, i, j, spp, depth: cs.scene.render.maxDepth, samples, mean: tup(sum.scale(1 / spp)) };
}

/** Le premier rebond sur du métal d'une marche (celui que les deux cas pratiques détaillent). */
export function firstMetal(w: MetalWalk): MetalBounce | null {
  return w.bounces.find((b) => b.kind === 'metal') ?? null;
}

/**
 * Le pixel que l'étape ouvre : sur la sphère de métal doré, avec une chaîne qui rebondit au moins une
 * fois après le métal (on voit alors ce que le métal reflète, et non seulement le ciel).
 */
export function pickMetalPixel(cs: CompiledScene): { i: number; j: number } {
  const { imageWidth: w, imageHeight: h } = cs.camera;
  const gold = cs.spheres.length - 1;
  let best: { i: number; j: number } | null = null;
  for (let j = Math.round(h * 0.3); j < Math.round(h * 0.7); j++) {
    for (let i = Math.round(w * 0.55); i < w; i++) {
      const walk = metalWalk(cs, i, j, 0);
      const b = walk.bounces[0];
      if (!b || b.prim !== gold || b.absorbed) continue;
      if (walk.end !== 'background' || walk.bounces.length < 2) continue;
      best = { i, j };
      break;
    }
    if (best) break;
  }
  return best ?? { i: Math.round(w * 0.7), j: Math.round(h * 0.4) };
}
