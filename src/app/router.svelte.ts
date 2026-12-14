/**
 * Routage minimal : /<langue>/<étape>, ex. /fr/apercu ; /<langue> seul = page d'accueil ; /<langue>/operations = la page
 * des opérations (ancres #op-<id>). Une URL par étape pour partager un lien direct.
 * Cloudflare Pages renvoie toutes les routes vers index.html (public/_redirects).
 */
import { LOCALES, type Locale } from '../steps/types';
import { steps } from '../steps/registry';
import { detectLocale } from './i18n.svelte';

export interface Route {
  locale: Locale;
  /** Identifiant de l'étape ; chaîne vide = page d'accueil. */
  stepId: string;
}

export const HOME = '';
/** Page des opérations (src/steps/operations.ts) : un « stepId » réservé, qui n'est pas une étape. */
export const OPERATIONS = 'operations';

export function routeUrl(locale: Locale, stepId: string): string {
  return stepId ? `/${locale}/${stepId}` : `/${locale}`;
}

function parse(pathname: string): Route {
  const [, lang, id] = pathname.split('/');
  const locale = (LOCALES as string[]).includes(lang) ? (lang as Locale) : detectLocale();
  const stepId = id === OPERATIONS || steps.some((s) => s.id === id) ? id : HOME;
  return { locale, stepId };
}

export const route = $state<Route>(parse(location.pathname));
/** D'où l'on est venu sur la page des opérations (id d'étape, ou HOME) : son bouton « ← Retour » y ramène (Victor, 2026-12-14). */
export const cameFrom = $state<{ stepId: string | null }>({ stepId: null });

function sync() {
  const url = routeUrl(route.locale, route.stepId);
  if (location.pathname !== url) history.replaceState(null, '', url);
  document.documentElement.lang = route.locale;
}
sync();

/** Change de page ; `hash` (sans le #) cible une ancre de la page, ex. une entrée de la page des opérations. */
export function navigate(next: Partial<Route>, hash = '') {
  if (next.stepId === OPERATIONS && route.stepId !== OPERATIONS) cameFrom.stepId = route.stepId;
  Object.assign(route, next);
  const url = routeUrl(route.locale, route.stepId) + (hash ? `#${hash}` : '');
  if (location.pathname + location.hash !== url) history.pushState(null, '', url);
  document.documentElement.lang = route.locale;
}

addEventListener('popstate', () => Object.assign(route, parse(location.pathname)));
