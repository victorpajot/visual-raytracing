/** Ce que compare le cas « bruit » de chaque leçon du tome 3 (DrawNoiseCase) : ses façons de tirer, et le pixel de départ. */
import type { Locale, ParamValues, StepModule } from '../../steps/types';
import { step as scattered } from '../../steps/24-lumiere-renvoyee/index';
import { step as aimed } from '../../steps/26-viser-lampe/index';
import { step as mixed } from '../../steps/27-melange/index';
import { step as final } from '../../steps/28-scene-finale/index';
import { aimVisit, final3Visit, mixVisit, scatterVisit } from './pick.svelte';

export interface DrawCase {
  step: StepModule;
  visit: { done: boolean };
  /** Le pixel de départ, en part de la largeur et de la hauteur. */
  at: [number, number];
  options: { name: Record<Locale, string>; values: ParamValues }[];
  /** Le titre de la ligne des moyennes, quand les options ne calculent pas la même lumière. */
  title?: Record<Locale, string>;
  /** Ce qu'il faut voir dans les moyennes. */
  mean: Record<Locale, string>;
  cost?: Record<Locale, string>;
}

export const DRAW_CASES: Record<string, DrawCase> = {
  scattered: {
    step: scattered,
    visit: scatterVisit,
    at: [0.3, 0.9],
    options: [
      { name: { fr: 'cosinus', en: 'cosine' }, values: { draw: 'cosine' } },
      { name: { fr: 'uniforme, corrigé', en: 'uniform, corrected' }, values: { draw: 'uniform' } },
      { name: { fr: 'surface uniforme', en: 'uniform surface' }, values: { draw: 'material' } },
    ],
    mean: {
      fr: "Les deux premières lignes sont la même surface : leurs moyennes s'accordent, aux erreurs près. La troisième est une autre surface.",
      en: 'The first two lines are the same surface: their means agree, within the errors. The third one is another surface.',
    },
  },
  aimed: {
    step: aimed,
    visit: aimVisit,
    at: [0.3, 0.92],
    options: [
      { name: { fr: 'selon le cosinus', en: 'following the cosine' }, values: { draw: 'cosine' } },
      { name: { fr: 'vers la lampe', en: 'to the lamp' }, values: { draw: 'lights' } },
    ],
    title: { fr: 'La lumière du pixel', en: 'The light of the pixel' },
    mean: {
      fr: "La seconde moyenne est plus basse : il lui manque la lumière renvoyée par les murs, que le poids ne peut pas rendre.",
      en: 'The second mean is lower: it lacks the light sent back by the walls, which the weight cannot restore.',
    },
    cost: {
      fr: "Les deux lignes ne calculent donc pas tout à fait la même image : le gain est celui de la lumière directe.",
      en: 'So the two lines do not compute quite the same image: the gain is that of direct light.',
    },
  },
  mixed: {
    step: mixed,
    visit: mixVisit,
    at: [0.3, 0.92],
    options: [
      { name: { fr: 'selon le cosinus', en: 'following the cosine' }, values: { draw: 'cosine' } },
      { name: { fr: 'vers la lampe', en: 'to the lamp' }, values: { draw: 'lights' } },
      { name: { fr: 'mélange', en: 'mixture' }, values: { draw: 'mixture' } },
    ],
    title: { fr: 'La lumière du pixel', en: 'The light of the pixel' },
    mean: {
      fr: "Le cosinus et le mélange s'accordent, aux erreurs près. Vers la lampe seule, la lumière des murs manque.",
      en: 'The cosine and the mixture agree, within the errors. To the lamp alone, the light of the walls is missing.',
    },
    cost: {
      fr: "Viser la lampe seule en demande encore moins, mais pour une image incomplète.",
      en: 'Aiming at the lamp alone takes even fewer, but for an incomplete image.',
    },
  },
  final: {
    step: final,
    visit: final3Visit,
    at: [0.655, 0.9],
    options: [
      { name: { fr: 'la lampe', en: 'the lamp' }, values: { aim: 'lamp' } },
      { name: { fr: 'lampe et sphère', en: 'lamp and sphere' }, values: { aim: 'both' } },
      { name: { fr: 'la sphère', en: 'the sphere' }, values: { aim: 'ball' } },
      { name: { fr: 'aucune', en: 'none' }, values: { aim: 'none' } },
    ],
    mean: {
      fr: 'Les quatre moyennes s’accordent, aux erreurs près : la cible ne change pas la lumière.',
      en: 'The four means agree, within the errors: the target does not change the light.',
    },
    cost: {
      fr: 'Dans la caustique, la sphère est si proche que même un rebond sans cible la trouve souvent. Clique un pixel du sol loin d’elle : viser la lampe redevient indispensable, et les deux cibles ensemble restent le meilleur choix.',
      en: 'In the caustic, the sphere is so close that even a bounce with no target often finds it. Click a pixel of the floor away from it: aiming at the lamp becomes essential again, and both targets together remain the best choice.',
    },
  },
};
