/**
 * Générateur pseudo-aléatoire partagé par le moteur CPU (TypeScript) et le moteur GPU (WGSL).
 *
 * Pourquoi pas Math.random() : on doit pouvoir rejouer exactement les tirages d'un sample
 * (inspecteur de pixel) et obtenir la même suite sur CPU et GPU. Chaque sample d'un pixel
 * a donc sa propre graine, dérivée de (graine globale, index du pixel, index du sample).
 *
 * Algorithme : PCG-RXS-M-XS 32 bits (O'Neill 2014), dans la forme « pcg_hash » de
 * Jarzynski & Olano, « Hash Functions for GPU Rendering », JCGT 2020.
 * Tout est en entiers 32 bits non signés : Math.imul et >>> 0 en TS, u32 en WGSL.
 * La traduction WGSL vit dans gpu/pathtracer.wgsl et doit rester identique.
 */

const PCG_MULT = 747796405;
const PCG_INC = 2891336453;

/** Une étape PCG : renvoie le nouvel état. */
export function pcgStep(state: number): number {
  return (Math.imul(state, PCG_MULT) + PCG_INC) >>> 0;
}

/** Permutation de sortie RXS-M-XS appliquée à un état. */
export function pcgOutput(state: number): number {
  const word = Math.imul(((state >>> ((state >>> 28) + 4)) ^ state) >>> 0, 277803737) >>> 0;
  return ((word >>> 22) ^ word) >>> 0;
}

/** Hachage 32 bits → 32 bits (une étape puis la sortie). */
export function pcgHash(x: number): number {
  return pcgOutput(pcgStep(x >>> 0));
}

/** Graine d'un sample donné d'un pixel donné. */
export function sampleSeed(globalSeed: number, pixelIndex: number, sampleIndex: number): number {
  return pcgHash((pixelIndex + pcgHash((sampleIndex + pcgHash(globalSeed)) >>> 0)) >>> 0);
}

/** 2^-24 : on garde 24 bits, valeur exactement représentable en float32 comme en float64. */
const INV_2_24 = 1 / 16777216;

export class Rng {
  state: number;
  /** Nombre de tirages effectués, utile à l'inspecteur et aux tests. */
  count = 0;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  /** u32 suivant. */
  nextU32(): number {
    this.state = pcgStep(this.state);
    this.count++;
    return pcgOutput(this.state);
  }

  /** random_double() du livre : réel uniforme dans [0, 1). */
  random(): number {
    return (this.nextU32() >>> 8) * INV_2_24;
  }

  /** random_double(min, max) du livre. */
  range(min: number, max: number): number {
    return min + (max - min) * this.random();
  }
}
