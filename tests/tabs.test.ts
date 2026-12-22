import { describe, expect, it } from 'vitest';
import { steps } from '../src/steps/registry';
import { hasCases, hasFormula, tabsOf } from '../src/app/tabs';

describe('onglets des leçons', () => {
  it("une étape à cas pratiques a l'onglet « Cas pratiques », entre Concept et Python", () => {
    for (const step of steps) {
      const tabs = tabsOf(step);
      expect(tabs[0]).toBe('concept');
      expect(tabs.includes('practice'), step.id).toBe(hasCases(step));
      if (hasCases(step)) expect(tabs[hasFormula(step) ? 2 : 1]).toBe('practice');
    }
  });
  it("les étapes 1 à 5 ont toutes l'onglet (l'étape 1 y met ses deux variations)", () => {
    const byId = (id: string) => tabsOf(steps.find((s) => s.id === id)!);
    for (const id of ['grille', 'rayons', 'sphere', 'normales', 'antialiasing', 'diffus']) expect(byId(id), id).toContain('practice');
  });
  it("une étape à formule a l'onglet « Formule » juste après l'idée ; l'étape 1 n'en a pas (Victor, 2026-12-16)", () => {
    const byId = (id: string) => tabsOf(steps.find((s) => s.id === id)!);
    expect(byId('grille')).not.toContain('formula');
    for (const id of ['rayons', 'sphere', 'normales', 'antialiasing', 'diffus', 'lambert', 'metal', 'verre', 'camera', 'defocus', 'final']) expect(byId(id).slice(0, 3), id).toEqual(['concept', 'formula', 'practice']);
  });
});
