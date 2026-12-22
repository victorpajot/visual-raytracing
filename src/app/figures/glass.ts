/**
 * Étape 9, cas pratiques : le rayon qui entre dans la sphère de verre puis en ressort, et le tirage
 * entre reflet et réfraction. Les directions et les tirages sont ceux du rendu (walk.ts) ; les
 * intermédiaires refont, dans le même ordre, les opérations de la closure `dielectric`.
 */
import { step } from '../../steps/09-verre/index';
import type { ParamValues } from '../../steps/types';
import { compileScene, type CompiledScene } from '../../engine/cpu/tracer';
import { reflectance } from '../../engine/closures';
import { Vec3, dot, reflect, refract, unitVector } from '../../engine/vec3';
import type { V } from './rayPixel';
import { angleBetween, tup, walkOf, type Bounce, type Walk } from './walk';

export function compiled(values: ParamValues): CompiledScene {
  return compileScene(step.scene(values));
}

export interface GlassHit {
  b: Bounce;
  /** indice du milieu que le rayon quitte / indice du milieu où il entre. */
  ratio: number;
  unit: V;
  cos: number;
  sin: number;
  /** Le sinus de l'angle de sortie, s'il est ≤ 1. */
  sinOut: number;
  total: boolean;
  /** Les deux morceaux de la direction réfractée (sans objet en réflexion totale). */
  perp: V;
  parallel: V;
  refracted: V;
  reflected: V;
  /** La part reflétée, 1 en réflexion totale. */
  share: number;
  r0: number;
  /** Ce que le sample a fait. */
  took: 'reflect' | 'refract';
  degIn: number;
  degOut: number;
}

/** L'indice relatif d'une sphère de verre : celui de sa matière, divisé par celui du milieu autour. */
export function indexOf(cs: CompiledScene, prim: number): number {
  const m = cs.objects[prim].material;
  return m.type === 'dielectric' ? m.refractionIndex : 1;
}

export function glassHit(cs: CompiledScene, b: Bounce): GlassHit {
  const index = indexOf(cs, b.prim);
  const ratio = b.frontFace ? 1 / index : index;
  const nrm = Vec3.fromArray(b.normal);
  const unit = unitVector(Vec3.fromArray(b.dir));
  const cos = Math.min(dot(unit.neg(), nrm), 1);
  const sin = Math.sqrt(1 - cos * cos);
  const total = ratio * sin > 1;
  const perp = unit.add(nrm.scale(cos)).scale(ratio);
  const parallel = nrm.scale(-Math.sqrt(Math.abs(1 - perp.lengthSquared())));
  const r = (1 - ratio) / (1 + ratio);
  const share = total ? 1 : reflectance(cos, ratio);
  return {
    b, ratio, unit: tup(unit), cos, sin, sinOut: ratio * sin, total,
    perp: tup(perp), parallel: tup(parallel),
    refracted: tup(refract(unit, nrm, ratio)), reflected: tup(reflect(unit, nrm)),
    r0: r * r, share,
    took: total || share > b.nextRandom ? 'reflect' : 'refract',
    degIn: angleBetween(tup(unit.neg()), b.normal),
    degOut: total ? NaN : (Math.asin(Math.min(1, ratio * sin)) * 180) / Math.PI,
  };
}

/** Le premier impact sur du verre du sample, et le suivant s'il est encore sur du verre. */
export function glassHits(cs: CompiledScene, w: Walk): { first: GlassHit | null; next: GlassHit | null } {
  const k = w.bounces.findIndex((b) => b.kind === 'glass');
  if (k < 0) return { first: null, next: null };
  const b2 = w.bounces[k + 1];
  return { first: glassHit(cs, w.bounces[k]), next: b2?.kind === 'glass' ? glassHit(cs, b2) : null };
}

/**
 * Le pixel que l'étape ouvre : près du bord de la sphère de verre, où le reflet compte (entre 12 et 25 %
 * de la lumière), avec un sample 0 qui entre, ressort, touche autre chose, puis atteint le fond.
 */
export function pickGlassPixel(cs: CompiledScene): { i: number; j: number } {
  const { imageWidth: w, imageHeight: h } = cs.camera;
  const glass = cs.objects.findIndex((s) => s.material.type === 'dielectric');
  for (let j = Math.round(h * 0.28); j < Math.round(h * 0.7); j++) {
    for (let i = 0; i < Math.round(w * 0.5); i++) {
      const walk = walkOf(cs, i, j, 0);
      const [a, b, c] = walk.bounces;
      if (a?.prim !== glass || b?.prim !== glass || !c || c.kind === 'glass' || walk.end !== 'background') continue;
      const g = glassHit(cs, a);
      if (g.took === 'refract' && g.share > 0.12 && g.share < 0.25 && glassHit(cs, b).took === 'refract') return { i, j };
    }
  }
  return { i: Math.round(w * 0.2), j: Math.round(h * 0.4) };
}
