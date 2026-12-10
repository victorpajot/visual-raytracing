/**
 * Contrat d'un module d'étape. Une étape ne contient que du contenu : sa scène, ses
 * paramètres, ses vues et ses textes. Le cœur (src/app, src/engine) ne connaît aucune étape :
 * il découvre les modules via le registre (src/steps/registry.ts).
 *
 * Ajouter une étape = ajouter un dossier src/steps/<id>/index.ts qui exporte `step`.
 */
import type { Scene } from '../engine/scene';

export type Locale = 'fr' | 'en';
export const LOCALES: Locale[] = ['fr', 'en'];

export interface BookRef {
  /** 1 = In One Weekend, 2 = The Next Week, 3 = The Rest of Your Life. */
  volume: 1 | 2 | 3;
  chapter: number;
  /** Sections couvertes, ex. ["9.3", "9.4"]. */
  sections?: string[];
  /** Version du livre de référence. */
  version: string;
  /** Ancre de la section dans le livre en ligne. */
  anchor?: string;
}

interface ParamBase {
  id: string;
  /** Contrôle principal mis en avant (un seul par étape). */
  primary?: boolean;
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
  /** Nombre de rayons primaires dessinés par ligne de pixels (0 = aucun). */
  primaryRays?: number;
  /** Coupe 2D : angle vertical (degrés) du rayon étudié. */
  sectionRayAngle?: number;
}

/** Fonctionnalités moteur requises (verrouille les réglages des étapes suivantes). */
export type EngineFeature = 'diffuse' | 'metal' | 'dielectric' | 'defocus' | 'positionableCamera';

export interface StepTexts {
  title: string;
  /** Résumé court (5 à 10 lignes max), en Markdown léger. */
  summary: string;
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
  book: BookRef;
  params: ParamDef[];
  /** La scène, fonction pure des paramètres. */
  scene: (values: ParamValues) => Scene;
  backstage: BackstageView;
  backstageOptions?: (values: ParamValues) => BackstageOptions;
  /**
   * 'fit' (défaut) : la résolution suit la taille de l'écran.
   * 'scene' : la résolution est celle de la scène (camera.imageWidth), affichée en gros pixels.
   */
  resolution?: 'fit' | 'scene';
  requires: EngineFeature[];
  texts: Record<Locale, StepTexts>;
  /** Niveau 3 : chemin du fichier Python affiché (paquet python/, vérifié en CI). */
  pythonSource?: string;
  /** Étape provisoire, absente du parcours final. */
  draft?: boolean;
}

export function defaultValues(step: StepModule): ParamValues {
  return Object.fromEntries(step.params.map((p) => [p.id, p.default]));
}
