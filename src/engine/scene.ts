/**
 * Description de scène unique, partagée par les deux moteurs, la vue coulisses et (plus tard)
 * le lecteur USD. Le vocabulaire suit USD dès maintenant :
 *   - un objet est une « prim » avec un chemin (/World/...), un type (Sphere) et des attributs ;
 *   - une sphère porte `radius` et un `xformOp:translate`, comme UsdGeomSphere ;
 *   - les matériaux du livre gardent leurs paramètres d'origine. La correspondance vers
 *     UsdPreviewSurface sera documentée dans docs/usd-mapping.md
 *     (approchée pour metal/dielectric, voir le PRD).
 *
 * La scène est une donnée pure (JSON sérialisable) : elle passe telle quelle aux Web Workers
 * et se compacte en buffers pour le GPU (voir gpu/pack.ts).
 */

export type Vec3Tuple = [number, number, number];

/** Une couleur qui dépend de l'endroit touché (tome 2, chapitre 4 ; voir textures.ts). */
export type Texture =
  /** Un damier dans l'espace : des cubes de côté `scale`, d'une couleur puis de l'autre. */
  | { type: 'checker'; scale: number; even: Vec3Tuple; odd: Vec3Tuple }
  /** Une image plaquée par les coordonnées (u, v). La seule image fournie est la carte de la Terre. */
  | { type: 'image'; image: 'earth' }
  /** Un gris tiré d'un bruit (chapitre 5 ; voir perlin.ts). `scale` = la fréquence du bruit, ou celle des veines du marbre. */
  | { type: 'noise'; kind: NoiseKind; scale: number };

/**
 * Les étapes du chapitre 5, dans l'ordre : une valeur par case ; mélangées entre voisines ; mélange adouci ;
 * des vecteurs à la place des valeurs (le bruit de Perlin) ; sept échelles additionnées ; un sinus déformé.
 * L'ordre fixe le code passé au GPU : ajouter à la fin.
 */
export const NOISE_KINDS = ['cells', 'linear', 'smooth', 'gradient', 'turbulence', 'marble'] as const;
export type NoiseKind = (typeof NOISE_KINDS)[number];

export type Material =
  /** `texture`, si elle est donnée, multiplie l'albedo au point touché. */
  | { type: 'lambertian'; albedo: Vec3Tuple; texture?: Texture }
  | { type: 'metal'; albedo: Vec3Tuple; fuzz: number }
  | { type: 'dielectric'; refractionIndex: number }
  /** Une lampe (tome 2, chapitre 7) : une surface qui émet cette lumière, et ne renvoie rien. Elle peut dépasser 1. */
  | { type: 'light'; emit: Vec3Tuple; /** Elle n'éclaire que du côté de sa normale (tome 3, chapitre 9). */ oneSided?: boolean }
  /** Les particules d'un volume (tome 2, chapitre 9) : la lumière repart dans toutes les directions, sans normale. */
  | { type: 'isotropic'; albedo: Vec3Tuple }
  /**
   * Un shader nommé (shaders.ts) et ses paramètres, les absents prenant leur valeur par défaut ; ou, si `osl` est donné, la source OSL elle-même, lue par osl/compile.ts
   * (le nom est alors celui du `surface` de la source). La source voyage avec la scène jusqu'aux workers.
   */
  | { type: 'shader'; shader: string; params: Record<string, number | Vec3Tuple>; osl?: string };

export interface SpherePrim {
  path: string;
  type: 'Sphere';
  radius: number;
  'xformOp:translate': Vec3Tuple;
  /**
   * La position à l'instant 1, quand la sphère bouge ; `xformOp:translate` est alors celle de l'instant 0.
   * En USD, ce sont deux time samples du même attribut. Entre les deux, le mouvement est droit et régulier.
   */
  'xformOp:translate:end'?: Vec3Tuple;
  /** Rempli d'un milieu homogène au lieu d'être une surface : voir BoxPrim. */
  density?: number;
  /** Chemin du matériau lié, comme une relation material:binding. */
  'material:binding': string;
}

/**
 * Les formes plates qui ne diffèrent que par le test intérieur (fin du chapitre 6) : le parallélogramme entier,
 * la moitié du côté de Q, le disque inscrit. L'ordre fixe le code passé au GPU : ajouter à la fin.
 */
export const QUAD_SHAPES = ['quad', 'triangle', 'disk'] as const;
export type QuadShape = (typeof QUAD_SHAPES)[number];

/**
 * Un parallélogramme (tome 2, chapitre 6) : un coin et les deux côtés qui en partent. USD n'a pas de prim
 * équivalente : ce serait un UsdGeomMesh d'une seule face.
 */
export interface QuadPrim {
  path: string;
  type: 'Quad';
  /** Le coin Q du livre. */
  corner: Vec3Tuple;
  u: Vec3Tuple;
  v: Vec3Tuple;
  /** Ce que l'on garde du parallélogramme. Par défaut, tout. */
  shape?: QuadShape;
  'material:binding': string;
}

/**
 * Une boîte (tome 2, chapitre 8), donnée par deux coins opposés dans son propre repère, puis placée dans la scène
 * par une rotation et une translation : l'instance du livre. Comme en USD, la rotation s'applique d'abord.
 */
export interface BoxPrim {
  path: string;
  type: 'Box';
  min: Vec3Tuple;
  max: Vec3Tuple;
  /** L'angle autour de l'axe y, en degrés. */
  'xformOp:rotateY'?: number;
  'xformOp:translate'?: Vec3Tuple;
  /**
   * Avec une densité, l'objet n'est plus une surface mais le contour d'un milieu homogène (tome 2, chapitre 9) : la
   * lumière y parcourt en moyenne 1 / density avant de rencontrer une particule. Absente = une surface.
   */
  density?: number;
  'material:binding': string;
}

export type Prim = SpherePrim | QuadPrim | BoxPrim;

export const isSphere = (p: Prim): p is SpherePrim => p.type === 'Sphere';

/** Paramètres de caméra tels que le livre les expose (chapitre 12 et 13). */
export interface CameraParams {
  aspectRatio: number;
  imageWidth: number;
  /** Champ vertical en degrés. */
  vfov: number;
  /**
   * Le capteur des leçons, comme UsdGeomCamera : focale et ouverture verticale, en unités de scène
   * (1 unité = 1 mm par convention). Quand les deux sont donnés, ils remplacent vfov : la hauteur du
   * viewport vaut exactement verticalAperture × focusDist / focalLength, sans passer par tan(atan(…)),
   * et le Python des leçons retrouve les mêmes nombres au bit près.
   */
  focalLength?: number;
  verticalAperture?: number;
  lookfrom: Vec3Tuple;
  lookat: Vec3Tuple;
  vup: Vec3Tuple;
  /** Angle du cône de défocus en degrés (0 = pas de flou). */
  defocusAngle: number;
  focusDist: number;
  /**
   * L'obturateur, comme `shutter:open` et `shutter:close` d'UsdGeomCamera : chaque rayon part à un instant tiré
   * entre les deux. Absents = une image prise à l'instant 0, et aucun tirage de plus (tome 1).
   */
  shutterOpen?: number;
  shutterClose?: number;
}

/**
 * Ce que calcule chaque sample. Le livre construit le raytracer par étapes ; les premières
 * étapes n'ont pas encore de path tracing :
 *  - gradient : chapitre 2, couleur = position du pixel (pas de rayon) ;
 *  - background : chapitre 4, couleur du fond selon la direction du rayon ;
 *  - flat : chapitre 5, couleur unie de l'objet touché ;
 *  - normals : chapitre 6, couleur = normale au point touché ;
 *  - path : chapitres 9 et suivants, path tracing complet ;
 *  - random : variation de l'étape 1, trois nombres tirés au hasard par pixel (pas de rayon).
 */
export type Integrator = 'gradient' | 'background' | 'flat' | 'normals' | 'path' | 'random';
// L'ordre fixe le code passé au GPU (3 bits) : ne pas réordonner, ajouter à la fin.
export const INTEGRATORS: Integrator[] = ['gradient', 'background', 'flat', 'normals', 'path', 'random'];

/**
 * Vers où repartent les rebonds des surfaces mates (tome 3), quand on choisit soi-même : 'uniform' = tout l'hémisphère,
 * 'cosine' = selon la surface, 'lights' = vers les cibles, 'mixture' = un tirage au sort entre les deux derniers.
 * L'ordre fixe le code passé au GPU : ajouter à la fin.
 */
export const STRATEGIES = ['uniform', 'cosine', 'lights', 'mixture'] as const;
export type Strategy = (typeof STRATEGIES)[number];
export interface Sampling {
  strategy: Strategy;
  /** Les chemins des prims visées, quads ou sphères : les lampes, ou tout objet qui concentre la lumière. */
  targets?: string[];
  /** 'mixture' : la part des rayons envoyés vers les cibles. Par défaut la moitié, comme le livre. */
  share?: number;
}

export interface RenderSettings {
  samplesPerPixel: number;
  maxDepth: number;
  /** Graine globale du PRNG : même graine = mêmes images, CPU comme GPU. */
  seed: number;
  /** Borne basse de t, 0.001 dans le livre pour éviter l'acné (chapitre 9.3). -Infinity = aucune borne (chapitre 5). */
  tMin: number;
  /** Par défaut 'path'. */
  integrator?: Integrator;
  /** Rayon tiré au hasard dans le pixel (chapitre 8). false = centre du pixel, sans tirage. Par défaut true. */
  jitter?: boolean;
  /** Correction gamma 2 à l'affichage (chapitre 9.5). Par défaut true. */
  gamma?: boolean;
  /**
   * Rebond des surfaces diffuses : 'hemisphere' = direction uniforme du côté de la normale (chapitre 9.1),
   * 'lambert' = normale + vecteur unitaire au hasard (chapitre 9.4). Par défaut 'lambert'.
   */
  diffuse?: 'hemisphere' | 'lambert';
  /**
   * Comment chercher l'objet le plus proche : 'list' = les tester tous (tome 1), 'bvh' = descendre dans un arbre
   * de boîtes (tome 2, chapitre 3). L'image est la même. Par défaut 'list'.
   */
  accel?: 'list' | 'bvh';
  /** Tome 3 : choisir la direction des rebonds, et corriger par sa densité. Absent = le rebond des tomes 1 et 2. */
  sampling?: Sampling;
  /** Les rayons d'un pixel sont tirés chacun dans sa case d'une grille (tome 3, chapitre 2). Par défaut false. */
  stratify?: boolean;
  /** Une couleur de fond unie (tome 2, chapitre 7) ; absente = le dégradé du ciel du tome 1. */
  background?: Vec3Tuple;
}

export interface Scene {
  camera: CameraParams;
  render: RenderSettings;
  materials: Record<string, Material>;
  prims: Prim[];
}

export function sphere(path: string, center: Vec3Tuple, radius: number, material: string, end?: Vec3Tuple): SpherePrim {
  return { path, type: 'Sphere', radius, 'xformOp:translate': center, ...(end ? { 'xformOp:translate:end': end } : {}), 'material:binding': material };
}

export function quad(path: string, corner: Vec3Tuple, u: Vec3Tuple, v: Vec3Tuple, material: string, shape?: QuadShape): QuadPrim {
  return { path, type: 'Quad', corner, u, v, ...(shape && shape !== 'quad' ? { shape } : {}), 'material:binding': material };
}

/** box() du livre, avec sa transformation : `rotateY` en degrés, puis `translate`. */
export function box(path: string, min: Vec3Tuple, max: Vec3Tuple, material: string, xform: { rotateY?: number; translate?: Vec3Tuple } = {}, density?: number): BoxPrim {
  return { path, type: 'Box', min, max, 'xformOp:rotateY': xform.rotateY ?? 0, 'xformOp:translate': xform.translate ?? [0, 0, 0], ...(density ? { density } : {}), 'material:binding': material };
}
