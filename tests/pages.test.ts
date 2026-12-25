import { existsSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { homeText } from '../src/app/homeText';
import { planByVolume } from '../src/steps/plan';
import { lessons } from '../src/steps/registry';
import { LOCALES } from '../src/steps/types';

// Le routeur lit l'adresse au chargement : un navigateur minimal suffit.
let router: typeof import('../src/app/router.svelte');
async function at(pathname: string) {
  vi.resetModules();
  vi.stubGlobal('location', { pathname, hash: '' });
  vi.stubGlobal('history', { replaceState: vi.fn(), pushState: vi.fn() });
  vi.stubGlobal('document', { documentElement: {} });
  vi.stubGlobal('addEventListener', vi.fn());
  return import('../src/app/router.svelte');
}
beforeAll(async () => {
  router = await at('/fr');
});

describe('pages ouvertes depuis l’accueil', () => {
  it('ont une adresse par langue, qui ramène à la même page', async () => {
    const { BOOK_PAGES, APPENDIX, METHOD, routeUrl } = router;
    expect(routeUrl('fr', BOOK_PAGES[1])).toBe('/fr/livre-1');
    expect(routeUrl('en', BOOK_PAGES[1])).toBe('/en/book-1');
    for (const id of [...Object.values(BOOK_PAGES), APPENDIX, METHOD]) {
      expect(lessons.some((s) => s.id === id)).toBe(false);
      for (const l of LOCALES) expect((await at(routeUrl(l, id))).route).toEqual({ locale: l, stepId: id });
    }
  });

  it('ont une image par tuile, et la bannière', () => {
    for (const id of ['banniere', ...planByVolume.map((g) => router.BOOK_PAGES[g.volume]), router.APPENDIX])
      expect(existsSync(`public/home/${id}.webp`), id).toBe(true);
  });

  it('décrivent les six onglets, dans les deux langues', () => {
    for (const l of LOCALES) expect(homeText[l].method.tabs.map(([t]) => t)).toEqual(['concept', 'formula', 'practice', 'code', 'render', 'backstage']);
  });
});
