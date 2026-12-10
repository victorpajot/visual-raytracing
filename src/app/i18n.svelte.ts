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
    backstageSoon: 'Vue coulisses 3D : prochaine étape du socle.',
    draft: 'provisoire',
    reset: 'Valeurs du livre',
    colon: ' :',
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
    backstageSoon: '3D backstage view: next foundation step.',
    draft: 'draft',
    reset: 'Book defaults',
    colon: ':',
  },
} satisfies Record<Locale, Record<string, string>>;

export type UiKey = keyof (typeof ui)['fr'];

export function uiText(locale: Locale, key: UiKey): string {
  return ui[locale][key];
}

export function detectLocale(): Locale {
  return navigator.language?.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}
