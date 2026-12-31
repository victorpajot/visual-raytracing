/**
 * Le libellé du bouton « ← Retour » des pages et leçons hors parcours : la leçon d'où l'on vient (« Retour : 7. Métal »,
 * ou « Retour : OSL dans ce moteur » pour une leçon bonus), sinon l'accueil.
 */
import type { Locale } from '../steps/types';
import { planEntries } from '../steps/plan';
import { bonusLessons } from '../steps/registry';
import { APPENDIX, METHOD, volumeOf } from './router.svelte';
import { uiText } from './i18n.svelte';

/** La page d'où l'on vient : son nom (« 7. Métal », « Livre 1 », « Accueil »), et si c'est une leçon. */
export function backTarget(from: string | null, locale: Locale): { lesson: boolean; name: string; home: boolean } {
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);
  const page = (name: string, lesson = false) => ({ lesson, name, home: false });
  const e = planEntries.find((p) => p.step && p.step.id === from);
  if (e?.step) return page(`${e.n}. ${e.step.texts[locale].title}`, true);
  const b = bonusLessons.find((s) => s.id === from);
  if (b) return page(b.texts[locale].title, true);
  const volume = volumeOf(from ?? '');
  if (volume) return page(`${t('bookLabel')} ${volume}`);
  if (from === APPENDIX) return page(t('appendix'));
  if (from === METHOD) return page(t('method'));
  return { lesson: false, name: t('home'), home: true };
}

export function backLabel(from: string | null, locale: Locale): string {
  const target = backTarget(from, locale);
  return target.home ? target.name : `${uiText(locale, 'backTo')}${uiText(locale, 'colon')} ${target.name}`;
}
