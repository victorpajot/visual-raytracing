import { describe, expect, it } from 'vitest';
import { steps } from '../src/steps/registry';
import { hasWorkedCases, tabsOf } from '../src/app/tabs';

describe('onglets des leçons', () => {
  it("une étape à cas chiffrés a l'onglet « Cas pratiques », entre Concept et Python", () => {
    for (const step of steps) {
      const tabs = tabsOf(step);
      expect(tabs[0]).toBe('concept');
      expect(tabs.includes('practice'), step.id).toBe(hasWorkedCases(step));
      if (hasWorkedCases(step)) expect(tabs[1]).toBe('practice');
    }
  });
  it("l'étape 1 (grille) garde ses onglets sans cas pratiques, les étapes 2 à 4 en ont un", () => {
    const byId = (id: string) => tabsOf(steps.find((s) => s.id === id)!);
    expect(byId('grille')).not.toContain('practice');
    for (const id of ['rayons', 'sphere', 'normales']) expect(byId(id), id).toContain('practice');
  });
});
