/** Ce que compare le cas « bruit » de chaque leçon du tome 3 (DrawNoiseCase) : ses façons de tirer, et le pixel de départ. */
import type { Locale, ParamValues, StepModule } from '../../steps/types';
import { step as scattered } from '../../steps/24-lumiere-renvoyee/index';
import { scatterVisit } from './pick.svelte';

export interface DrawCase {
  step: StepModule;
  visit: { done: boolean };
  /** Le pixel de départ, en part de la largeur et de la hauteur. */
  at: [number, number];
  options: { name: Record<Locale, string>; values: ParamValues }[];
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
};
