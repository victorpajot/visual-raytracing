/**
 * Routage minimal : /<langue>/<étape>, ex. /fr/final ; /<langue> seul = page d'accueil ; /<langue>/operations = la page
 * des opérations (ancres #op-<id>) et /fr/flottants, /en/floats celle des nombres à virgule flottante (ancres #fl-<id>).
 * /fr/livre-1 (/en/book-1), /fr/annexes et /fr/methode : le sommaire d'un livre, les annexes, la méthode.
 * Une URL par étape pour partager un lien direct.
 * Cloudflare Pages renvoie toutes les routes vers index.html (public/_redirects).
 */
import { LOCALES, type Locale } from '../steps/types';
import { lessons, bonusLessons } from '../steps/registry';
import type { Volume } from '../steps/book';
import { detectLocale } from './i18n.svelte';

export interface Route {
  locale: Locale;
  /** Identifiant de l'étape ; chaîne vide = page d'accueil. */
  stepId: string;
}

export const HOME = '';
/** Page des opérations (src/steps/operations.ts) : un « stepId » réservé, qui n'est pas une étape. */
export const OPERATIONS = 'operations';
/** Page des flottants (src/steps/floats.ts) : un « stepId » réservé lui aussi, avec une adresse par langue. */
export const FLOATS = 'flottants';
/** La leçon bonus « Les shaders OSL » (src/steps/osl/) : une leçon, avec la même adresse dans les deux langues. */
export const OSL = 'osl';
/** Les pages de rangement ouvertes depuis l'accueil (Victor, 2026-12-25) : une par livre, les annexes, et la méthode. */
export const BOOK_PAGES: Record<Volume, string> = { 1: 'livre-1', 2: 'livre-2', 3: 'livre-3' };
export const APPENDIX = 'annexes';
export const METHOD = 'methode';
/** Les pages hors parcours. Leur barre « ← Retour » ramène à la page d'où l'on vient. */
export const EXTRA_PAGES: string[] = [OPERATIONS, FLOATS];
const isBonus = (id: string) => bonusLessons.some((s) => s.id === id);
/** Adresse d'une page hors parcours, par langue (le « stepId » reste le même des deux côtés). */
const SLUGS: Record<string, Record<Locale, string>> = {
  [FLOATS]: { fr: 'flottants', en: 'floats' },
  [BOOK_PAGES[1]]: { fr: 'livre-1', en: 'book-1' },
  [BOOK_PAGES[2]]: { fr: 'livre-2', en: 'book-2' },
  [BOOK_PAGES[3]]: { fr: 'livre-3', en: 'book-3' },
  [APPENDIX]: { fr: 'annexes', en: 'appendices' },
  [METHOD]: { fr: 'methode', en: 'method' },
};

export function routeUrl(locale: Locale, stepId: string): string {
  const slug = SLUGS[stepId]?.[locale] ?? stepId;
  return slug ? `/${locale}/${slug}` : `/${locale}`;
}

/** Le tome d'une page de livre, sinon undefined. */
export function volumeOf(stepId: string): Volume | undefined {
  return ([1, 2, 3] as const).find((v) => BOOK_PAGES[v] === stepId);
}

/** Le « stepId » d'une adresse de page hors parcours, quelle que soit la langue de l'adresse. */
function pageOf(slug: string): string | undefined {
  if (slug === OPERATIONS) return OPERATIONS;
  return Object.keys(SLUGS).find((id) => Object.values(SLUGS[id]).includes(slug));
}

function parse(pathname: string): Route {
  const [, lang, id] = pathname.split('/');
  const locale = (LOCALES as string[]).includes(lang) ? (lang as Locale) : detectLocale();
  // /fr/apercu était l'étape provisoire de la scène finale : les liens partagés mènent à la leçon.
  const slug = id === 'apercu' ? 'final' : id;
  const stepId = pageOf(slug) ?? (lessons.some((s) => s.id === slug) ? slug : HOME);
  return { locale, stepId };
}

export const route = $state<Route>(parse(location.pathname));
/** D'où l'on est venu sur une page hors parcours (id d'étape, ou HOME) : son bouton « ← Retour » y ramène (Victor, 2026-12-14). */
export const cameFrom = $state<{ stepId: string | null; bonusFrom: string | null }>({ stepId: null, bonusFrom: null });

function sync() {
  const url = routeUrl(route.locale, route.stepId);
  if (location.pathname !== url) history.replaceState(null, '', url);
  document.documentElement.lang = route.locale;
}
sync();

/** Change de page ; `hash` (sans le #) cible une ancre de la page, ex. une entrée de la page des opérations. */
export function navigate(next: Partial<Route>, hash = '') {
  // Une page hors parcours (opérations, flottants) retient la page d'où l'on vient, leçon bonus comprise ;
  // une leçon bonus retient la leçon du parcours (ou l'accueil) d'où l'on vient. Les deux mémoires sont distinctes :
  // OSL → Opérations → ← Retour ramène à OSL, puis ← Retour ramène à la leçon d'avant OSL.
  const to = next.stepId;
  if (to !== undefined && to !== route.stepId) {
    if (EXTRA_PAGES.includes(to) && !EXTRA_PAGES.includes(route.stepId)) cameFrom.stepId = route.stepId;
    if (isBonus(to) && !isBonus(route.stepId) && !EXTRA_PAGES.includes(route.stepId)) cameFrom.bonusFrom = route.stepId;
  }
  Object.assign(route, next);
  const url = routeUrl(route.locale, route.stepId) + (hash ? `#${hash}` : '');
  if (location.pathname + location.hash !== url) history.pushState(null, '', url);
  document.documentElement.lang = route.locale;
}

addEventListener('popstate', () => Object.assign(route, parse(location.pathname)));
