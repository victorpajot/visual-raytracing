/**
 * Le libellé du bouton « ← Retour » des pages et leçons hors parcours : la leçon d'où l'on vient (« Retour : 7. Métal »,
 * ou « Retour : OSL dans ce moteur » pour une leçon bonus), sinon l'accueil.
 */
import type { Locale } from '../steps/types';
import { planEntries } from '../steps/plan';
import { bonusLessons } from '../steps/registry';
import { uiText } from './i18n.svelte';

export function backLabel(from: string | null, locale: Locale): string {
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);
  const e = planEntries.find((p) => p.step && p.step.id === from);
  if (e?.step) return `${t('backTo')}${t('colon')} ${e.n}. ${e.step.texts[locale].title}`;
  const b = bonusLessons.find((s) => s.id === from);
  if (b) return `${t('backTo')}${t('colon')} ${b.texts[locale].title}`;
  return t('home');
}
