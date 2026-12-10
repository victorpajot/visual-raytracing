/**
 * Plan du parcours : les 12 étapes prévues pour le tome 1 (PRD), prêtes ou non.
 * Sert au sommaire (page d'accueil et menu latéral). Une étape devient « prête » dès qu'un
 * module de src/steps/ porte son `order` (tome * 100 + rang) et n'est pas provisoire.
 * Un module provisoire qui couvre le même chapitre que l'étape sert d'« aperçu ».
 */
import type { Locale, StepModule } from './types';
import { steps } from './registry';

export interface PlannedStep {
  /** Tome * 100 + rang, comme StepModule.order. */
  order: number;
  /** Chapitres du livre couverts. */
  chapters: string;
  title: Record<Locale, string>;
  /** Le « moment clé » de l'étape, en une phrase. */
  teaser: Record<Locale, string>;
}

export const plan: PlannedStep[] = [
  {
    order: 101,
    chapters: '2, 3',
    title: { fr: "L'image est une grille", en: 'An image is a grid' },
    teaser: {
      fr: 'Une image peut être vue comme une grille de pixels, chacun porteur de données : sa couleur, et bien plus.',
      en: 'An image can be seen as a grid of pixels, each one carrying data: its colour, and much more.',
    },
  },
  {
    order: 102,
    chapters: '4',
    title: { fr: 'Rayons et caméra', en: 'Rays and camera' },
    teaser: {
      fr: 'Un rayon par pixel : le fond change de couleur parce que la direction du rayon change.',
      en: 'One ray per pixel: the background changes colour because the ray direction changes.',
    },
  },
  {
    order: 103,
    chapters: '5',
    title: { fr: 'Une sphère', en: 'A sphere' },
    teaser: {
      fr: "Le premier objet : un rayon touche, frôle ou rate la sphère, selon le signe d'un seul nombre.",
      en: 'The first object: a ray hits, grazes or misses the sphere, depending on the sign of a single number.',
    },
  },
  {
    order: 104,
    chapters: '6, 7',
    title: { fr: 'Normales et plusieurs objets', en: 'Normals and multiple objects' },
    teaser: {
      fr: "La passe de normales qu'on connaît en AOV, calculée à la main, et le hit le plus proche qui gagne.",
      en: 'The normal pass we know as an AOV, computed by hand, and the closest hit that wins.',
    },
  },
  {
    order: 105,
    chapters: '8',
    title: { fr: 'Antialiasing', en: 'Antialiasing' },
    teaser: {
      fr: "Plusieurs samples par pixel : l'escalier d'un bord devient une ligne propre.",
      en: 'Several samples per pixel: the staircase on an edge becomes a clean line.',
    },
  },
  {
    order: 106,
    chapters: '9.1, 9.2',
    title: { fr: 'Matériau diffus', en: 'Diffuse material' },
    teaser: {
      fr: "Des rayons qui rebondissent au hasard : l'occlusion naît des rebonds.",
      en: 'Rays bouncing at random: occlusion emerges from the bounces.',
    },
  },
  {
    order: 107,
    chapters: '9.3–9.5',
    title: { fr: 'Acné, Lambert, gamma', en: 'Acne, Lambert, gamma' },
    teaser: {
      fr: 'Trois défauts classiques corrigés en trois clics : ray bias, lobe en cosinus, workflow linéaire.',
      en: 'Three classic defects fixed in three clicks: ray bias, cosine lobe, linear workflow.',
    },
  },
  {
    order: 108,
    chapters: '10',
    title: { fr: 'Métal', en: 'Metal' },
    teaser: {
      fr: 'La réflexion miroir, et le fuzz qui se comporte comme une rugosité.',
      en: 'Mirror reflection, and fuzz that behaves like roughness.',
    },
  },
  {
    order: 109,
    chapters: '11',
    title: { fr: 'Verre', en: 'Glass' },
    teaser: {
      fr: "Snell, réflexion totale interne et Fresnel : le reflet sur les bords vient de la physique, pas d'un réglage.",
      en: 'Snell, total internal reflection and Fresnel: the rim reflection comes from physics, not from a setting.',
    },
  },
  {
    order: 110,
    chapters: '12',
    title: { fr: 'Caméra positionnable', en: 'Positionable camera' },
    teaser: {
      fr: 'lookfrom, lookat, vup : vfov et focale décrivent la même chose vue autrement.',
      en: 'lookfrom, lookat, vup: vfov and focal length describe the same thing from two angles.',
    },
  },
  {
    order: 111,
    chapters: '13',
    title: { fr: 'Profondeur de champ', en: 'Depth of field' },
    teaser: {
      fr: "Le flou naît d'origines de rayons différentes, pas d'un post-process.",
      en: 'Blur comes from different ray origins, not from a post-process.',
    },
  },
  {
    order: 112,
    chapters: '14',
    title: { fr: 'Scène finale', en: 'Final scene' },
    teaser: {
      fr: "La couverture du livre : tous les concepts réunis dans une seule image.",
      en: "The book cover: every concept brought together in a single image.",
    },
  },
];

export type PlanStatus = 'ready' | 'preview' | 'soon';

export interface PlanEntry extends PlannedStep {
  /** Numéro affiché (1 à 12). */
  n: number;
  status: PlanStatus;
  /** Module à ouvrir (étape prête ou aperçu). */
  step?: StepModule;
}

function firstChapter(p: PlannedStep): number {
  return parseInt(p.chapters, 10);
}

export function resolvePlan(modules: StepModule[] = steps): PlanEntry[] {
  return plan.map((p, i) => {
    const ready = modules.find((s) => s.order === p.order && !s.draft);
    if (ready) return { ...p, n: i + 1, status: 'ready', step: ready };
    const vol = Math.floor(p.order / 100);
    const preview = modules.find((s) => s.draft && s.book.volume === vol && s.book.chapter === firstChapter(p));
    if (preview) return { ...p, n: i + 1, status: 'preview', step: preview };
    return { ...p, n: i + 1, status: 'soon' };
  });
}

export const planEntries = resolvePlan();
