/**
 * Les closures : la brique « matériau » du moteur, nommée comme OSL le fait. Un shader (shaders.ts)
 * renvoie une combinaison pondérée de closures (l'arbre `Ci`) ; chaque closure sait :
 *  - tirer une direction de sortie (`sample`, ce que fait le rendu) ;
 *  - évaluer la BSDF × cos pour une direction donnée (`eval`) et dire avec quelle densité `sample`
 *    l'aurait tirée (`pdf`). Le tome 1 n'en a pas besoin (pas de lampe) ; les tomes 2 et 3 (lampes,
 *    échantillonnage préférentiel) si. Les lobes « à pic » (miroir, verre) rendent 0 : on ne peut pas
 *    tomber par hasard sur leur direction ;
 *  - dire la forme de son lobe (`lobe`, ce que dessinent les schémas). Le schéma et le rendu
 *    partagent ce code : pas de dérive entre les deux.
 *
 * Comme en OSL, la couleur n'est PAS un paramètre de la closure : c'est le poids que le shader met
 * devant (`Ci = Cs * diffuse(N)`). `sample` rend donc le poids propre du lobe (1, 1, 1 pour les trois
 * closures du tome 1, qui tirent exactement selon leur BSDF).
 *
 *  - étape 6 : diffuse, variante « hémisphère » (chapitre 9.1 : une direction uniforme du côté de la normale) ;
 *  - étape 7 : diffuse, variante « lambert » (chapitre 9.4 : normale + vecteur unitaire au hasard, lobe en cosinus) ;
 *  - étape 8 : reflection, le miroir du chapitre 10, brouillé par le fuzz (chapitre 10.5) ;
 *  - étape 9 : dielectric, le verre du chapitre 11 (réflexion ou réfraction, au hasard selon Schlick) ;
 *  - étape 18 : emission, la surface d'une lampe (tome 2, chapitre 7) : elle ne renvoie rien, le chemin s'arrête ;
 *  - étape 20 : isotropic, les particules d'un volume (tome 2, chapitre 9) : toutes les directions, sans normale.
 *
 * Le WGSL (gpu/pathtracer.wgsl) et le Python (rtweekend/shading.py) gardent leur code miroir, tenus
 * par les tests de parité. Correspondance avec OSL et MaterialX : docs/materials.md.
 */
import type { Rng } from './rng';
import { Vec3, dot, randomUnitVector, reflect, refract, unitVector, type Color } from './vec3';

/** Comment une surface diffuse tire sa direction de rebond. */
export type DiffuseVariant = 'hemisphere' | 'lambert';

/** Le nom de chaque closure, comme dans un shader OSL. L'ordre fixe le code passé au GPU : ajouter à la fin. */
export const CLOSURE_IDS = ['diffuse', 'reflection', 'dielectric', 'emission', 'isotropic'] as const;
export type ClosureId = (typeof CLOSURE_IDS)[number];

/** Un paramètre de closure, au format des réglages de l'app (id, bornes, défaut). */
export interface ClosureParam {
  id: string;
  min: number;
  max: number;
  step: number;
  default: number;
}

/** Ce que rend un tirage : la direction de sortie et le poids propre du lobe pour ce tirage (f·cos / pdf). */
export interface ClosureSample {
  direction: Vec3;
  weight: Color;
}

export interface Closure<P> {
  /** Le nom OSL de la closure. */
  id: ClosureId;
  params: ClosureParam[];
  /** true = lobe à pic (miroir, verre) : `eval` et `pdf` valent 0, seul `sample` a un sens. */
  singular: boolean;
  /**
   * Tire une direction de sortie au point touché. `dirIn` est la direction du rayon incident (longueur
   * quelconque), `n` la normale (longueur 1, tournée vers le rayon). null = rayon absorbé.
   */
  sample(dirIn: Vec3, n: Vec3, rng: Rng, p: P): ClosureSample | null;
  /** BSDF × cos(angle à la normale) pour la direction de sortie `dirOut` (longueur 1). */
  eval(dirIn: Vec3, n: Vec3, dirOut: Vec3, p: P): Color;
  /** La densité de probabilité (par stéradian) avec laquelle `sample` tire `dirOut` (longueur 1). */
  pdf(dirIn: Vec3, n: Vec3, dirOut: Vec3, p: P): number;
  /**
   * La forme du lobe : la densité relative (0..1) des directions de sortie autour de `dirOut`
   * (longueur 1), pour dessiner le contour du lobe dans les schémas. 1 = la direction la plus probable.
   */
  lobe(dirIn: Vec3, n: Vec3, dirOut: Vec3, p: P): number;
}

const ONE = new Vec3(1, 1, 1);
const BLACK = new Vec3(0, 0, 0);

/** random_on_hemisphere du livre (chapitre 9.1) : un vecteur unitaire au hasard, retourné s'il part sous la surface. */
export function randomOnHemisphere(rng: Rng, normal: Vec3): Vec3 {
  const onUnitSphere = randomUnitVector(rng);
  return dot(onUnitSphere, normal) > 0 ? onUnitSphere : onUnitSphere.neg();
}

export interface DiffuseParams {
  variant: DiffuseVariant;
}

/** diffuse(N) : une surface mate. Le rayon repart du côté de la normale, sans se souvenir d'où il venait. */
export const diffuse: Closure<DiffuseParams> = {
  id: 'diffuse',
  params: [],
  singular: false,
  sample(_dirIn, n, rng, p) {
    if (p.variant === 'hemisphere') return { direction: randomOnHemisphere(rng, n), weight: ONE };
    // Chapitre 9.4 : normale + vecteur unitaire au hasard ; si la somme s'annule, on garde la normale.
    let direction = n.add(randomUnitVector(rng));
    if (direction.nearZero()) direction = n;
    return { direction, weight: ONE };
  },
  eval(_dirIn, n, dirOut, p) {
    const c = dot(dirOut, n);
    if (c <= 0) return BLACK;
    // Lambert : f = 1/π, donc f·cos = cos/π. Hémisphère (9.1) : le livre pondère chaque tirage par 1,
    // ce qui revient à f·cos = 1/(2π) (pas une BSDF de production, voir docs/materials.md).
    const v = p.variant === 'hemisphere' ? 1 / (2 * Math.PI) : c / Math.PI;
    return new Vec3(v, v, v);
  },
  pdf(_dirIn, n, dirOut, p) {
    const c = dot(dirOut, n);
    if (c <= 0) return 0;
    return p.variant === 'hemisphere' ? 1 / (2 * Math.PI) : c / Math.PI;
  },
  lobe(_dirIn, n, dirOut, p) {
    const c = dot(dirOut, n);
    if (c <= 0) return 0;
    // Hémisphère : toutes les directions aussi probables. Lambert : en cosinus de l'angle à la normale.
    return p.variant === 'hemisphere' ? 1 : c;
  },
};

export interface ReflectionParams {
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
  params: [{ id: 'fuzz', min: 0, max: 1, step: 0.05, default: 0 }],
  // Avec fuzz, le lobe a bien une densité, mais sans forme simple : on le traite comme un pic
  // (eval et pdf à 0), comme Path-Tracer. Le passage à microfacet("ggx") la donnera.
  singular: true,
  sample(dirIn, n, rng, p) {
    let reflected = reflect(dirIn, n);
    reflected = unitVector(reflected).add(randomUnitVector(rng).scale(p.fuzz));
    if (dot(reflected, n) <= 0) return null;
    return { direction: reflected, weight: ONE };
  },
  eval: () => BLACK,
  pdf: () => 0,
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

/** Approximation de Schlick pour la réflectance (chapitre 11.4). */
export function reflectance(cosine: number, refractionIndex: number): number {
  let r0 = (1 - refractionIndex) / (1 + refractionIndex);
  r0 = r0 * r0;
  return r0 + (1 - r0) * Math.pow(1 - cosine, 5);
}

export interface DielectricParams {
  /**
   * Rapport des indices, milieu d'arrivée sur milieu de sortie (etai / etat). Le shader `glass` le
   * calcule : 1/ior quand le rayon entre (face avant), ior quand il sort (face arrière).
   */
  eta: number;
}

/**
 * dielectric : le verre du chapitre 11. Un seul tirage choisit entre réflexion et réfraction, avec la
 * probabilité de Schlick ; au-delà de l'angle critique, réflexion totale. C'est le `rtiow_dielectric`
 * de Path-Tracer ; en production, `dielectric_bsdf` de MaterialX (qui calcule Fresnel exactement).
 */
export const dielectric: Closure<DielectricParams> = {
  id: 'dielectric',
  params: [{ id: 'eta', min: 0.3, max: 3, step: 0.05, default: 1 / 1.5 }],
  singular: true,
  sample(dirIn, n, rng, p) {
    const ri = p.eta;
    const unitDirection = unitVector(dirIn);
    const cosTheta = Math.min(dot(unitDirection.neg(), n), 1);
    const sinTheta = Math.sqrt(1 - cosTheta * cosTheta);
    const cannotRefract = ri * sinTheta > 1;
    // Le tirage n'a lieu que si la réfraction est possible (évaluation court-circuitée, comme le livre).
    const direction =
      cannotRefract || reflectance(cosTheta, ri) > rng.random()
        ? reflect(unitDirection, n)
        : refract(unitDirection, n, ri);
    return { direction, weight: ONE };
  },
  eval: () => BLACK,
  pdf: () => 0,
  lobe(dirIn, n, dirOut, p) {
    // Deux pics : le reflet et le rayon réfracté (s'il existe), pondérés par Schlick.
    const u = unitVector(dirIn);
    const cosTheta = Math.min(dot(u.neg(), n), 1);
    const sinTheta = Math.sqrt(1 - cosTheta * cosTheta);
    const kr = p.eta * sinTheta > 1 ? 1 : reflectance(cosTheta, p.eta);
    if (dot(dirOut, unitVector(reflect(u, n))) > 0.9999) return kr;
    if (kr < 1 && dot(dirOut, unitVector(refract(u, n, p.eta))) > 0.9999) return 1 - kr;
    return 0;
  },
};

/**
 * emission() : la matière produit de la lumière au lieu d'en renvoyer. Le poids que le shader met devant est
 * la lumière émise, et l'intégrateur arrête le chemin (scatter() dans cpu/tracer.ts). Aucun tirage.
 */
export const emission: Closure<object> = {
  id: 'emission',
  params: [],
  singular: true,
  sample: (_dirIn, n) => ({ direction: n, weight: ONE }),
  eval: () => BLACK,
  pdf: () => 0,
  lobe: (_dirIn, n, dirOut) => (dot(dirOut, n) > 0 ? 1 : 0),
};

/**
 * isotropic() : la fonction de phase la plus simple. Une particule en suspension n'a pas de côté : la lumière qui la
 * rencontre repart dans n'importe quelle direction de la sphère, toutes aussi probables. Il n'y a donc pas de
 * cosinus, et `eval` rend la fonction de phase seule, 1 / (4π).
 */
export const isotropic: Closure<object> = {
  id: 'isotropic',
  params: [],
  singular: false,
  sample: (_dirIn, _n, rng) => ({ direction: randomUnitVector(rng), weight: ONE }),
  eval: () => ONE.scale(1 / (4 * Math.PI)),
  pdf: () => 1 / (4 * Math.PI),
  lobe: () => 1,
};

/** Les closures par nom, pour l'adaptateur (shaders.ts) et la table de lobes du GPU. */
export const CLOSURES = { diffuse, reflection, dielectric, emission, isotropic } as const;
