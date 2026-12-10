/** Langue de l'interface. Les textes d'étape vivent dans chaque module ; ici, ceux du shell. */
import type { Locale } from '../steps/types';

const ui = {
  fr: {
    appTitle: 'Ray tracing, visuellement',
    tagline: 'Ray Tracing in One Weekend, étape par étape',
    prev: 'Précédent',
    next: 'Suivant',
    contents: 'Sommaire',
    render: 'Rendu',
    backstage: 'Coulisses',
    explain: 'Explication',
    controls: 'Réglages',
    formula: 'La formule',
    code: 'Le code',
    bridge: 'En production',
    book: 'Dans le livre',
    chapter: 'chapitre',
    engineGpu: 'WebGPU',
    engineCpu: 'CPU (mode dégradé, sans WebGPU)',
    samples: 'samples',
    draft: 'provisoire',
    reset: 'Valeurs du livre',
    colon: ' :',
    pixel: 'Pixel',
    replayedMean: 'Moyenne rejouée',
    displayed: 'Affiché',
    segment: 'segment',
    segments: 'segments',
    event_scatter: 'rebond',
    event_background: 'fond atteint',
    event_absorbed: 'absorbé',
    event_maxDepth: 'profondeur max',
    precisionNote: "Léger écart : le GPU calcule en float32, le rejeu en float64. Environ 1 % des samples prennent un chemin différent.",
    pickHint: 'Clique sur un pixel du rendu pour voir le trajet de ses rayons.',
  },
  en: {
    appTitle: 'Ray tracing, visually',
    tagline: 'Ray Tracing in One Weekend, step by step',
    prev: 'Previous',
    next: 'Next',
    contents: 'Contents',
    render: 'Render',
    backstage: 'Backstage',
    explain: 'Explanation',
    controls: 'Controls',
    formula: 'The formula',
    code: 'The code',
    bridge: 'In production',
    book: 'In the book',
    chapter: 'chapter',
    engineGpu: 'WebGPU',
    engineCpu: 'CPU (degraded mode, no WebGPU)',
    samples: 'samples',
    draft: 'draft',
    reset: 'Book defaults',
    colon: ':',
    pixel: 'Pixel',
    replayedMean: 'Replayed mean',
    displayed: 'Displayed',
    segment: 'segment',
    segments: 'segments',
    event_scatter: 'bounce',
    event_background: 'reached background',
    event_absorbed: 'absorbed',
    event_maxDepth: 'max depth',
    precisionNote: 'Small mismatch: the GPU computes in float32, the replay in float64. About 1% of samples take a different path.',
    pickHint: 'Click a pixel in the render to see the path of its rays.',
  },
} satisfies Record<Locale, Record<string, string>>;

export type UiKey = keyof (typeof ui)['fr'];

export function uiText(locale: Locale, key: UiKey): string {
  return ui[locale][key];
}

export function detectLocale(): Locale {
  return navigator.language?.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}
