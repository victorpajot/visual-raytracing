/**
 * Contrat d'un module d'étape. Une étape ne contient que du contenu : sa scène, ses
 * paramètres, ses vues et ses textes. Le cœur (src/app, src/engine) ne connaît aucune étape :
 * il découvre les modules via le registre (src/steps/registry.ts).
 *
 * Ajouter une étape = ajouter un dossier src/steps/<id>/index.ts qui exporte `step`.
 */
import type { Scene } from '../engine/scene';
import type { OpRef } from './operations';

export type Locale = 'fr' | 'en';
export const LOCALES: Locale[] = ['fr', 'en'];

export interface BookRef {
  /** 1 = In One Weekend, 2 = The Next Week, 3 = The Rest of Your Life. */
  volume: 1 | 2 | 3;
  chapter: number;
  /** Dernier chapitre couvert quand l'étape en réunit plusieurs (« chapitres 2 et 3 »). */
  chapterTo?: number;
  /** Sections couvertes, ex. ["9.3", "9.4"]. */
  sections?: string[];
  /** Version du livre de référence. */
  version: string;
  /** Ancre de la section dans le livre en ligne. */
  anchor?: string;
}

/** Les onglets d'une leçon : Idée (id 'concept'), Formule (étapes qui en ont une), Cas pratiques, Python, Rendu, Coulisses. */
export type Tab = 'concept' | 'formula' | 'practice' | 'code' | 'render' | 'backstage';

interface ParamBase {
  id: string;
  /** Contrôle principal mis en avant (un seul par étape). */
  primary?: boolean;
  /** Onglets où le réglage est proposé (par défaut, tous). Ex. ['backstage'] pour un réglage des coulisses. */
  tabs?: Tab[];
}

export interface RangeParam extends ParamBase {
  kind: 'range';
  min: number;
  max: number;
  step: number;
  /** Valeur par défaut du livre. */
  default: number;
  /** Échelle du curseur (log utile pour les samples). */
  scale?: 'linear' | 'log';
}

export interface ToggleParam extends ParamBase {
  kind: 'toggle';
  default: boolean;
}

export interface ChoiceParam extends ParamBase {
  kind: 'choice';
  options: string[];
  default: string;
}

export type ParamDef = RangeParam | ToggleParam | ChoiceParam;
export type ParamValues = Record<string, number | boolean | string>;

/**
 * Vues « coulisses » qu'une étape peut demander :
 *  - 3d : scène, caméra, viewport, grille de pixels, rayons, chemins de l'inspecteur ;
 *  - section2d : coupe 2D dans le plan (y, z) de la caméra, pour les concepts plans ;
 *  - ppm : l'image sous forme de fichier texte PPM (chapitre 2).
 */
export type BackstageView = '3d' | 'section2d' | 'ppm' | 'none';

/** Réglages de la vue coulisses dérivés des paramètres de l'étape. */
export interface BackstageOptions {
  /** Part des pixels dont le rayon primaire est dessiné, en % (100 = un rayon par pixel, 0 = aucun). */
  raysPercent?: number;
  /** Vue 3D centrée près du point visé et reculée, pour une scène qui s'étend loin autour (étape 12). */
  frameLookat?: boolean;
  /** Vue 3D des coulisses centrée entre la caméra et le milieu des objets (une pièce). */
  frameScene?: boolean;
  /** Vue 3D : les boîtes des premiers étages du BVH (étape 14). */
  boxes?: boolean;
  /** Coupe 2D : angle vertical (degrés) du rayon étudié. */
  sectionRayAngle?: number;
}

/** Fonctionnalités moteur requises (verrouille les réglages des étapes suivantes). */
export type EngineFeature = 'diffuse' | 'metal' | 'dielectric' | 'defocus' | 'positionableCamera' | 'motionBlur' | 'bvh' | 'textures' | 'noise' | 'quads' | 'lights' | 'instances' | 'volumes' | 'sampling';

/** Schémas disponibles (composants de src/app/figures). */
export type Figure = 'pixelGrid' | 'rayThroughPixel' | 'focal' | 'sphereBasics' | 'rayT' | 'sphereHit' | 'normalBasics' | 'normalPaint' | 'closestHit' | 'aliasEdge' | 'sampleSquare' | 'convergence' | 'lobe' | 'randomWalk' | 'maxDepth' | 'acneBall' | 'lobeCosine' | 'gammaBar' | 'metalLight' | 'mirrorBounce' | 'reflectVector' | 'lobeMetal' | 'glassLight' | 'refractEnter' | 'refractExit' | 'fresnel' | 'cameraAim' | 'cameraUp' | 'cameraAxes' | 'fov' | 'dofLens' | 'dofDisk' | 'dofImage' | 'finalTour' | 'finalMap' | 'finalDepth' | 'lobeChoice' | 'oslShaderCall' | 'oslBsdf' | 'oslClosure' | 'oslNetwork' | 'oslLinks' | 'oslRenderers' | 'oslMaterialX' | Tome2Figure | Tome3Figure;
/** Tome 2 : voir src/app/figures/extra.ts. */
type Tome2Figure = 'motionExpose' | 'motionInstant' | 'motionImage' | 'bvhBox' | 'bvhTree' | 'bvhHeat' | 'bvhSlab' | 'texChoice' | 'texSolid' | 'texUv' | 'noiseField' | 'noiseCell' | 'noiseOctaves' | 'noiseMarble' | 'quadSides' | 'quadPlane' | 'quadCoords' | 'lampEmit' | 'lampWalk' | 'lampSize' | 'lampDepth' | 'instPlace' | 'instRay' | 'instNormal' | 'instMany' | 'volCross' | 'volDistance' | 'volAlbedo' | 'volDensity' | 'final2Tour' | 'final2Blue' | 'final2Mist' | 'final2Noise';
/** Tome 3 : au même endroit. */
type Tome3Figure = 'mcPi' | 'mcError' | 'mcStrata' | 'mcImage' | 'pdfCurve' | 'pdfInverse' | 'pdfBias' | 'pdfMatch' | 'pdfPlot' | 'scAngle' | 'scLobe' | 'scDraw' | 'scMaterial' | 'dirTwo' | 'dirDisk' | 'dirFrame' | 'dirCount' | 'aimRays' | 'aimDensity' | 'aimNoise' | 'aimMissing' | 'mixSplit' | 'mixSum' | 'mixThree' | 'mixShare' | 'final3Targets' | 'final3Cone' | 'final3Metal' | 'final3Nan';

export interface FormulaSection {
  /** La formule telle qu'affichée, en police mono. */
  expr: string;
  /** Sa lecture en une phrase. */
  read?: string;
  /** Les termes : symbole, nom court, explication. */
  terms: { sym: string; name: string; text: string }[];
  /**
   * Les opérations mathématiques, citées par id depuis src/steps/operations.ts : une ligne par opération
   * (symbole de la leçon, nom, une phrase) et un lien vers son entrée de la page Opérations.
   */
  ops?: OpRef[];
  /** Un exemple chiffré. */
  example?: string;
  /** « D'où vient l'équation » : une ligne par étape du raisonnement (phrase, puis ligne de calcul en mono), affichée en première sous-section. */
  derivation?: { text: string; math?: string }[];
}

/** Les cas pratiques chiffrés (composants de src/app/figures ; ceux du tome 2 sont dans figures/extra.ts). */
export type WorkedCase = 'rayPixel00' | 'background' | 'sphereHit' | 'normalAt' | 'normalPaint' | 'closest' | 'samples' | 'mean' | 'bounce' | 'walk' | 'acne' | 'cosine' | 'gamma' | 'mirror' | 'fuzz' | 'glassCross' | 'glassShare' | 'cameraBuild' | 'cameraRay' | 'defocusRays' | 'defocusBlur' | 'finalPath' | 'finalCost' | 'oslMix' | 'oslGlass' | 'oslTiles' | 'motionInstant' | 'motionLength' | 'bvhSlabs' | 'bvhCount' | 'texUv' | 'texChecker' | 'noiseCorners' | 'noiseMarble' | 'quadPlane' | 'quadInside' | 'lampPath' | 'lampMean' | 'instHit' | 'instOrder' | 'volHit' | 'volShare' | 'final2Path' | 'final2Noise' | 'final2Cost' | Tome3Case;
type Tome3Case = 'mcPi' | 'mcPixel' | 'pdfDraw' | 'pdfNoise' | 'scBounce' | 'scNoise' | 'dirDraw' | 'dirCompare' | 'aimBounce' | 'aimNoiseCase' | 'mixBounce' | 'mixNoise' | 'final3Ball' | 'final3Noise' | 'final3Nan';

export interface PracticeCase {
  /** Titre court (ex. « Un dégradé »). */
  title: string;
  /** Texte du cas (pas de description de ce qui va suivre : le titre suffit). */
  text?: string;
  /** La formule, affichée telle quelle sous le texte. */
  formula?: string;
  /** Calcul détaillé, pas à pas, avec les réglages courants (composant de src/app/figures). */
  worked?: WorkedCase;
}

export interface StepTexts {
  title: string;
  /**
   * 1. Le concept, en mots simples, avant tout code. Paragraphes séparés par une ligne vide ;
   * `code` entre accents graves.
   * Remplacé par `ideas` + `practice` quand l'étape suit le gabarit « L'idée / Cas pratique ».
   */
  concept?: string;
  /** L'idée : une info par puce, à survoler (**gras** pour le titre de la puce). */
  ideas?: string[];
  /** Cas pratique : ce qu'on range concrètement dans les pixels à cette étape. */
  practice?: string;
  /**
   * Plusieurs cas pratiques à la suite (remplace `practice`), chacun avec sa formule.
   * Le n-ième s'applique avec les réglages `StepModule.cases[n]`.
   */
  cases?: PracticeCase[];
  /**
   * « La formule » : la formule clé de l'étape, en grand, puis chaque terme et chaque opération
   * expliqués (jetons de couleur {{or:…}} {{ciel:…}} {{rouge:…}} autorisés partout).
   */
  formulaSection?: FormulaSection;
  /** 2. Comment le code Python traduit le concept (affiché au-dessus de l'extrait). */
  code?: string;
  /** 3. Ce que montre le rendu et quoi manipuler. */
  render?: string;
  /** 4. Ce que montrent les coulisses. */
  backstage?: string;
  /** Niveau 2 : la formule (TeX). */
  formula?: string;
  /** Pont avec le vocabulaire de production. */
  bridge?: string;
  /** Libellés des paramètres, par id. */
  params: Record<string, string>;
}

export interface StepModule {
  /** Identifiant stable, utilisé dans l'URL (slug). */
  id: string;
  /** Position dans le parcours (tome * 100 + rang). */
  order: number;
  /** Le chapitre du livre ; absent pour une leçon bonus, qui ne vient pas du livre. */
  book?: BookRef;
  /**
   * Leçon bonus, hors parcours (Victor, 2026-12-17) : même gabarit qu'une étape, mais pas de numéro, pas de
   * leçon précédente ni suivante, et absente du sommaire. Elle est listée avec les pages hors parcours.
   */
  bonus?: boolean;
  /** Remplace le rendu de l'onglet Rendu par un schéma (l'éditeur OSL, qui rend lui-même son image ; un graphique qui suit les réglages). */
  renderFigure?: 'oslEditor' | Figure;
  /** Ajoute à l'onglet Coulisses un schéma ou un tableau ; avec `backstage: 'none'`, l'onglet n'a que lui. */
  backstageFigure?: 'oslNotes';
  params: ParamDef[];
  /** La scène, fonction pure des paramètres. */
  scene: (values: ParamValues) => Scene;
  backstage: BackstageView;
  /** Vue coulisses secondaire, affichée sous la principale (ex. la coupe 2D en plus de la 3D). */
  backstageExtra?: BackstageView;
  /**
   * Calques cochés à l'ouverture des coulisses. Par défaut, seuls les rayons caméra ;
   * une leçon sur les rebonds coche aussi « Rebonds (GI) » et « Vers le ciel ».
   */
  backstageLayers?: Partial<Record<'camera' | 'bounces' | 'sky' | 'normals', boolean>>;
  backstageOptions?: (values: ParamValues) => BackstageOptions;
  /**
   * La scène montrée par la coupe 2D, si le plan x = 0 ne passe pas par l'objet étudié (étape 9 : la
   * scène tournée autour de l'œil pour que la coupe traverse la sphère de verre). Par défaut, `scene`.
   */
  sectionScene?: (values: ParamValues) => Scene;
  /**
   * 'fit' (défaut) : la résolution suit la taille de l'écran.
   * 'scene' : la résolution est celle de la scène (camera.imageWidth), affichée en gros pixels.
   */
  resolution?: 'fit' | 'scene';
  requires: EngineFeature[];
  texts: Record<Locale, StepTexts>;
  /**
   * 2. L'extrait Python affiché (python/etapes/*.py, exécuté en CI et comparé au moteur).
   * `source` vient d'un import `?raw` du fichier.
   */
  python?: PythonSource | ((values: ParamValues) => PythonSource);
  /** Réglages de chaque cas pratique (même ordre que `texts.*.cases`). */
  cases?: ParamValues[];
  /**
   * Réglages auxquels correspond l'extrait Python, quand ses constantes ne sont pas les valeurs
   * par défaut de l'étape (étape 7 : la leçon s'ouvre à 400 pixels de large, l'extrait en garde 32
   * pour rester lisible et rapide à exécuter). La parité TS / Python est vérifiée à CES valeurs.
   */
  pythonValues?: ParamValues;
  /** Un extrait qui calcule des nombres et pas une image (tome 3, chapitres 2 et 3) : ceux que le moteur trouve, comparés à `results`. */
  pythonNumbers?: () => Record<string, number>;
  /** Réglages du livre quand les valeurs par défaut de l'app sont plus petites (bouton « Valeurs du livre »). */
  bookValues?: ParamValues;
  /** Valeurs par défaut sur un téléphone, quand celles de l'étape y seraient trop longues à rendre (étape 12). */
  mobileValues?: ParamValues;
  /** Réglages prédéfinis affichés à côté de « Valeurs du livre » (libellé neutre, ex. « 8 × 8 »). */
  presets?: { label: string | Record<Locale, string>; values: ParamValues }[];
  /** Schéma placé dans « La formule », sous sa lecture (leçon OSL : le choix du lobe). */
  formulaFigure?: Figure;
  /** Schémas de « L'idée », par index de puce : chacun s'affiche sous la puce qu'il illustre. */
  ideaFigures?: Record<number, Figure>;
  /** Étape provisoire, absente du parcours final. */
  draft?: boolean;
}

export interface PythonSource {
  file: string;
  source: string;
}

/** L'extrait Python qui correspond aux réglages courants (une variation peut changer de fichier). */
export function pythonFor(step: StepModule, values: ParamValues): PythonSource | undefined {
  return typeof step.python === 'function' ? step.python(values) : step.python;
}

export function defaultValues(step: StepModule): ParamValues {
  return Object.fromEntries(step.params.map((p) => [p.id, p.default]));
}

/** Les valeurs à l'ouverture d'une leçon : celles de l'étape, allégées sur un petit écran. */
export function startValues(step: StepModule): ParamValues {
  const small = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 800px)').matches;
  return { ...defaultValues(step), ...(small ? step.mobileValues : {}) };
}
