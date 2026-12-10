/**
 * Routage minimal : /<langue>/<étape>, ex. /fr/apercu. Une URL par étape pour partager un lien direct.
 * Cloudflare Pages renvoie toutes les routes vers index.html (public/_redirects).
 */
import { LOCALES, type Locale } from '../steps/types';
import { steps } from '../steps/registry';
import { detectLocale } from './i18n.svelte';

export interface Route {
  locale: Locale;
  stepId: string;
}

function parse(pathname: string): Route {
  const [, lang, id] = pathname.split('/');
  const locale = (LOCALES as string[]).includes(lang) ? (lang as Locale) : detectLocale();
  const stepId = steps.some((s) => s.id === id) ? id : steps[0].id;
  return { locale, stepId };
}

export const route = $state<Route>(parse(location.pathname));

function sync() {
  const url = `/${route.locale}/${route.stepId}`;
  if (location.pathname !== url) history.replaceState(null, '', url);
  document.documentElement.lang = route.locale;
}
sync();

export function navigate(next: Partial<Route>) {
  Object.assign(route, next);
  const url = `/${route.locale}/${route.stepId}`;
  if (location.pathname !== url) history.pushState(null, '', url);
  document.documentElement.lang = route.locale;
}

addEventListener('popstate', () => Object.assign(route, parse(location.pathname)));
