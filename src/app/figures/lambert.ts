/**
 * Étape 7, cas pratiques : les trois corrections du chapitre 9, avec les nombres du moteur.
 *  - l'acné : la même marche rejouée sans seuil puis avec le seuil du livre ;
 *  - Lambert : le premier rebond, direction = n + u (la marche vient de diffuse.ts) ;
 *  - le gamma : la couleur linéaire du pixel, encodée, puis écrite en octets.
 * Les mêmes nombres que python/etapes/07_lambert.py.
 */
import type { ParamValues } from '../../steps/types';
import { step, T_MIN } from '../../steps/07-lambert/index';
import { compileScene, type CompiledScene } from '../../engine/cpu/tracer';
import { linearToGamma, toByte } from '../../engine/output';
import { walkSample, type WalkCalc } from './diffuse';
import type { V } from './rayPixel';

export { T_MIN };

export function compiled(values: ParamValues): CompiledScene {
  return compileScene(step.scene(values));
}

/** La même marche, sans seuil et avec le seuil : les deux chaînes et les deux couleurs. */
export interface AcnePair {
  s: number;
  /** t_min = 0 : les touches parasites comptent (l'étape 6). */
  raw: WalkCalc;
  /** t_min = 0.001 : elles sont ignorées. */
  fixed: WalkCalc;
  /** Nombre de touches sous le seuil dans la marche sans seuil. */
  acne: number;
}

export function acnePair(cs: CompiledScene, i: number, j: number, s: number): AcnePair {
  const raw = walkSample(cs, i, j, s, 0);
  const fixed = walkSample(cs, i, j, s, T_MIN);
  return { s, raw, fixed, acne: raw.bounces.filter((b) => b.acne).length };
}

/** Le premier sample du pixel (i, j) qui montre l'acné : au moins une touche sous le seuil. */
export function firstAcneSample(cs: CompiledScene, i: number, j: number): number {
  const spp = cs.scene.render.samplesPerPixel;
  for (let s = 0; s < spp; s++) if (acnePair(cs, i, j, s).acne > 0) return s;
  return 0;
}

export interface GammaCalc {
  /** La couleur linéaire du pixel (la moyenne des samples), ramenée dans [0, 1]. */
  linear: V;
  /** Chaque composante encodée : √x. */
  encoded: V;
  /** Les octets écrits, avec et sans l'encodage. */
  bytes: [number, number, number];
  raw: [number, number, number];
}

export function gammaOf(linear: V): GammaCalc {
  const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
  const lin = linear.map(clamp01) as V;
  return {
    linear: lin,
    encoded: lin.map(linearToGamma) as V,
    bytes: lin.map((x) => toByte(x, true)) as [number, number, number],
    raw: lin.map((x) => toByte(x, false)) as [number, number, number],
  };
}
