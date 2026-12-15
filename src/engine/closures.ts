/**
 * Les closures : la brique « matériau » du moteur, nommée comme OSL le fait. Un matériau du livre est
 * une combinaison de closures ; chacune sait tirer une direction de sortie (`sample`, ce que fait le
 * rendu) et dire la forme de son lobe (`lobe`, ce que dessinent les schémas). Le schéma et le rendu
 * partagent ce code : pas de dérive entre les deux.
 *
 *  - étape 6 : diffuse, variante « hémisphère » (chapitre 9.1 : une direction uniforme du côté de la normale) ;
 *  - étape 7 : diffuse, variante « lambert » (chapitre 9.4 : normale + vecteur unitaire au hasard, lobe en cosinus) ;
 *  - étape 8 : reflection, le miroir du chapitre 10, brouillé par le fuzz (chapitre 10.5) ;
 *  - étape 9 (à venir) : refraction + reflection pondérées par Fresnel (verre).
 *
 * Le WGSL (gpu/pathtracer.wgsl) et le Python (rtweekend/material.py) gardent leur code miroir, tenus
 * par les tests de parité. Correspondance avec OSL et MaterialX : docs/materials.md.
 */
import type { Rng } from './rng';
import { Vec3, dot, randomUnitVector, reflect, unitVector, type Color } from './vec3';

/** Comment une surface diffuse tire sa direction de rebond. */
export type DiffuseVariant = 'hemisphere' | 'lambert';

/** Un paramètre de closure, au format des réglages de l'app (id, bornes, défaut). */
export interface ClosureParam {
  id: string;
  min: number;
  max: number;
  step: number;
  default: number;
}

/** Ce que rend un tirage : la direction de sortie et le poids (l'atténuation) de ce rebond. */
export interface ClosureSample {
  direction: Vec3;
  weight: Color;
}

export interface Closure<P> {
  /** Le nom OSL de la closure. */
  id: string;
  params: ClosureParam[];
  /**
   * Tire une direction de sortie au point touché. `dirIn` est la direction du rayon incident (longueur
   * quelconque), `n` la normale (longueur 1, tournée vers le rayon). null = rayon absorbé.
   */
  sample(dirIn: Vec3, n: Vec3, rng: Rng, p: P): ClosureSample | null;
  /**
   * La forme du lobe : la densité relative (0..1) des directions de sortie autour de `dirOut`
   * (longueur 1), pour dessiner le contour du lobe dans les schémas. 1 = la direction la plus probable.
   */
  lobe(dirIn: Vec3, n: Vec3, dirOut: Vec3, p: P): number;
}

/** random_on_hemisphere du livre (chapitre 9.1) : un vecteur unitaire au hasard, retourné s'il part sous la surface. */
export function randomOnHemisphere(rng: Rng, normal: Vec3): Vec3 {
  const onUnitSphere = randomUnitVector(rng);
  return dot(onUnitSphere, normal) > 0 ? onUnitSphere : onUnitSphere.neg();
}

export interface DiffuseParams {
  /** La part de lumière renvoyée, par composante (l'albedo du livre). */
  reflectance: Color;
  variant: DiffuseVariant;
}

/** diffuse(N) : une surface mate. Le rayon repart du côté de la normale, sans se souvenir d'où il venait. */
export const diffuse: Closure<DiffuseParams> = {
  id: 'diffuse',
  params: [{ id: 'reflectance', min: 0, max: 1, step: 0.05, default: 0.5 }],
  sample(_dirIn, n, rng, p) {
    if (p.variant === 'hemisphere') return { direction: randomOnHemisphere(rng, n), weight: p.reflectance };
    // Chapitre 9.4 : normale + vecteur unitaire au hasard ; si la somme s'annule, on garde la normale.
    let direction = n.add(randomUnitVector(rng));
    if (direction.nearZero()) direction = n;
    return { direction, weight: p.reflectance };
  },
  lobe(_dirIn, n, dirOut, p) {
    const c = dot(dirOut, n);
    if (c <= 0) return 0;
    // Hémisphère : toutes les directions aussi probables. Lambert : en cosinus de l'angle à la normale.
    return p.variant === 'hemisphere' ? 1 : c;
  },
};

export interface ReflectionParams {
  /** La part de lumière renvoyée, par composante (l'albedo du métal). */
  reflectance: Color;
  /** Le flou du reflet (chapitre 10.5) : rayon de la petite sphère où l'on tire la direction de sortie. */
  fuzz: number;
}

/**
 * reflection(N) : un miroir. Contrairement au diffus, la direction de sortie est CALCULÉE à partir de
 * celle d'arrivée (chapitre 10.4), puis brouillée par le fuzz (chapitre 10.5). Trop brouillée, elle
 * repart sous la surface : le rayon est absorbé.
 *
 * Les opérations sont écrites dans le même ordre que le livre et que les trois moteurs (TS, WGSL,
 * Python) : la parité des rendus en dépend.
 */
export const reflection: Closure<ReflectionParams> = {
  id: 'reflection',
  params: [
    { id: 'reflectance', min: 0, max: 1, step: 0.05, default: 0.8 },
    { id: 'fuzz', min: 0, max: 1, step: 0.05, default: 0 },
  ],
  sample(dirIn, n, rng, p) {
    let reflected = reflect(dirIn, n);
    reflected = unitVector(reflected).add(randomUnitVector(rng).scale(p.fuzz));
    if (dot(reflected, n) <= 0) return null;
    return { direction: reflected, weight: p.reflectance };
  },
  lobe(dirIn, n, dirOut, p) {
    if (dot(dirOut, n) <= 0) return 0;
    const mirror = unitVector(reflect(dirIn, n));
    // Sans fuzz, une seule direction est possible : le lobe est un pic, que les schémas dessinent
    // comme une flèche plutôt que comme un contour.
    if (p.fuzz <= 0) return dot(dirOut, mirror) > 0.9999 ? 1 : 0;
    // Avec fuzz : les directions tirées sont à distance ≤ fuzz du bout de la direction miroir.
    // La densité relative décroît du centre au bord de cette petite sphère.
    const d = dirOut.sub(mirror).length();
    return d >= p.fuzz ? 0 : 1 - d / p.fuzz;
  },
};
