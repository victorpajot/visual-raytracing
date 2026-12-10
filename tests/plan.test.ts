import { describe, expect, it } from 'vitest';
import { plan, planEntries } from '../src/steps/plan';
import { steps } from '../src/steps/registry';
import { LOCALES } from '../src/steps/types';

describe('plan du parcours (sommaire)', () => {
  it('prévoit 12 étapes pour le tome 1, dans l’ordre', () => {
    expect(plan).toHaveLength(12);
    plan.forEach((p, i) => expect(p.order).toBe(101 + i));
  });

  it('a un titre et une phrase dans chaque langue, sans « n’est que »', () => {
    for (const p of plan)
      for (const l of LOCALES) {
        expect(p.title[l]).toBeTruthy();
        expect(p.teaser[l]).toBeTruthy();
        expect(p.teaser[l]).not.toMatch(/n['’]est qu/);
      }
  });

  it('relie chaque module non provisoire à une entrée du plan', () => {
    for (const s of steps.filter((s) => !s.draft)) {
      const e = planEntries.find((e) => e.step === s);
      expect(e?.status, s.id).toBe('ready');
    }
  });

  it('montre l’aperçu de la scène finale en étape 12', () => {
    const last = planEntries[11];
    if (steps.some((s) => s.id === 'apercu')) {
      expect(last.status).toBe('preview');
      expect(last.step?.id).toBe('apercu');
    }
  });
});
