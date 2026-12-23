/**
 * Plan du parcours : les 12 étapes du tome 1, les 9 du tome 2 et les 7 du tome 3 (PRD), prêtes ou non.
 * Sert au sommaire (page d'accueil et menu latéral). Une étape devient « prête » dès qu'un
 * module de src/steps/ porte son `order` (tome * 100 + rang) et n'est pas provisoire.
 * Un module provisoire qui couvre le même chapitre que l'étape sert d'« aperçu ».
 */
import type { Locale, StepModule } from './types';
import { steps } from './registry';
import type { Volume } from './book';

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
      fr: "Le premier objet : un rayon touche, frôle ou rate la sphère, et c'est le discriminant qui le dit.",
      en: 'The first object: a ray hits, grazes or misses the sphere, and the discriminant tells which.',
    },
  },
  {
    order: 104,
    chapters: '6, 7',
    title: { fr: 'Normales et deux sphères', en: 'Normals and two spheres' },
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
  {
    order: 201,
    chapters: '2',
    title: { fr: 'Flou de mouvement', en: 'Motion blur' },
    teaser: {
      fr: "Chaque rayon part à un instant de la pose : l'angle d'obturateur, vu de l'intérieur.",
      en: 'Each ray leaves at an instant of the exposure: the shutter angle, seen from the inside.',
    },
  },
  {
    order: 202,
    chapters: '3',
    title: { fr: 'BVH', en: 'BVH' },
    teaser: {
      fr: 'Des boîtes dans des boîtes : le rayon ignore presque toute la scène, et le temps de rendu fond.',
      en: 'Boxes inside boxes: the ray skips almost the whole scene, and render time melts away.',
    },
  },
  {
    order: 203,
    chapters: '4',
    title: { fr: 'Textures', en: 'Textures' },
    teaser: {
      fr: "Un damier dans l'espace, puis une image enroulée sur une sphère par ses UV.",
      en: 'A checker in space, then an image wrapped around a sphere through its UVs.',
    },
  },
  {
    order: 204,
    chapters: '5',
    title: { fr: 'Bruit de Perlin', en: 'Perlin noise' },
    teaser: {
      fr: "Le noise de tous les shaders, construit pas à pas jusqu'au marbre.",
      en: 'The noise of every shader, built step by step up to marble.',
    },
  },
  {
    order: 205,
    chapters: '6',
    title: { fr: 'Quads', en: 'Quads' },
    teaser: {
      fr: 'Une deuxième forme : toucher un plan, puis savoir si le point tombe dans le rectangle.',
      en: 'A second shape: hit a plane, then tell whether the point falls inside the rectangle.',
    },
  },
  {
    order: 206,
    chapters: '7',
    title: { fr: 'Lampes', en: 'Lights' },
    teaser: {
      fr: 'Une surface qui émet, un fond noir, la boîte de Cornell, et la vraie cause du bruit.',
      en: 'A surface that emits, a black background, the Cornell box, and the true cause of noise.',
    },
  },
  {
    order: 207,
    chapters: '8',
    title: { fr: 'Instances', en: 'Instances' },
    teaser: {
      fr: "Déplacer le rayon plutôt que l'objet : ce que fait un xform, et tout instancer.",
      en: 'Move the ray rather than the object: what an xform does, and any instancer.',
    },
  },
  {
    order: 208,
    chapters: '9',
    title: { fr: 'Volumes', en: 'Volumes' },
    teaser: {
      fr: 'Fumée et brouillard : la densité décide de la distance parcourue avant une collision.',
      en: 'Smoke and fog: density decides how far light goes before a collision.',
    },
  },
  {
    order: 209,
    chapters: '10',
    title: { fr: 'Scène finale du tome 2', en: 'Final scene of book 2' },
    teaser: {
      fr: "Tout le tome dans une image, et ce que coûte un bruit plus faible.",
      en: 'The whole book in one image, and what less noise costs.',
    },
  },
  {
    order: 301,
    chapters: '2',
    title: { fr: 'Monte-Carlo', en: 'Monte Carlo' },
    teaser: {
      fr: 'Estimer une valeur avec des tirages au hasard, et savoir de combien on se trompe.',
      en: 'Estimate a value with random draws, and know how far off it is.',
    },
  },
  {
    order: 302,
    chapters: '3',
    title: { fr: 'Densités de probabilité', en: 'Probability densities' },
    teaser: {
      fr: 'Tirer plus souvent là où ça compte, et diviser par la densité pour rester juste.',
      en: 'Draw more often where it matters, and divide by the density to stay correct.',
    },
  },
  {
    order: 303,
    chapters: '4-6',
    title: { fr: 'La lumière renvoyée', en: 'Scattered light' },
    teaser: {
      fr: 'Angle solide, albedo et BRDF : deux tirages différents, la même image.',
      en: 'Solid angle, albedo and BRDF: two different draws, the same image.',
    },
  },
  {
    order: 304,
    chapters: '7-8',
    title: { fr: 'Tirer une direction', en: 'Drawing a direction' },
    teaser: {
      fr: "Deux nombres au hasard deviennent une direction, orientée par la normale.",
      en: 'Two random numbers become a direction, oriented by the normal.',
    },
  },
  {
    order: 305,
    chapters: '9',
    title: { fr: 'Viser la lampe', en: 'Aiming at the lamp' },
    teaser: {
      fr: 'Envoyer le rebond vers un point de la lampe, et tenir compte de sa taille apparente.',
      en: 'Send the bounce to a point of the lamp, and account for its apparent size.',
    },
  },
  {
    order: 306,
    chapters: '10-11',
    title: { fr: 'Mélanger les densités', en: 'Mixing densities' },
    teaser: {
      fr: 'La moitié des rayons vers la lampe, la moitié selon la surface, dans une seule densité.',
      en: 'Half of the rays to the lamp, half following the surface, in a single density.',
    },
  },
  {
    order: 307,
    chapters: '12-13',
    title: { fr: 'Scène finale du tome 3', en: 'Final scene of book 3' },
    teaser: {
      fr: 'Métal, verre, et une caustique que le moteur va chercher lui-même.',
      en: 'Metal, glass, and a caustic the renderer goes looking for.',
    },
  },
];

export type PlanStatus = 'ready' | 'preview' | 'soon';

export interface PlanEntry extends PlannedStep {
  /** Numéro affiché, continu d'un tome à l'autre. */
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
    const preview = modules.find((s) => s.draft && s.book?.volume === vol && s.book?.chapter === firstChapter(p));
    if (preview) return { ...p, n: i + 1, status: 'preview', step: preview };
    return { ...p, n: i + 1, status: 'soon' };
  });
}

export const planEntries = resolvePlan();

/** Le sommaire, un groupe par tome du livre. */
export const planByVolume: { volume: Volume; entries: PlanEntry[] }[] = ([1, 2, 3] as const)
  .map((volume) => ({ volume, entries: planEntries.filter((e) => Math.floor(e.order / 100) === volume) }))
  .filter((g) => g.entries.length > 0);
