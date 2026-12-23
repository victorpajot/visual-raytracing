import { describe, expect, it } from 'vitest';
import { plan, planByVolume, planEntries } from '../src/steps/plan';
import { steps } from '../src/steps/registry';
import { LOCALES } from '../src/steps/types';

describe('plan du parcours (sommaire)', () => {
  it('prévoit 12 étapes pour le tome 1 puis 9 pour le tome 2 et 7 pour le tome 3, dans l’ordre', () => {
    expect(plan.map((p) => p.order)).toEqual([...Array.from({ length: 12 }, (_, i) => 101 + i), ...Array.from({ length: 9 }, (_, i) => 201 + i), ...Array.from({ length: 7 }, (_, i) => 301 + i)]);
    expect(planByVolume.map((g) => [g.volume, g.entries.length])).toEqual([[1, 12], [2, 9], [3, 7]]);
    expect(planEntries.map((e) => e.n)).toEqual(planEntries.map((_, i) => i + 1));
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

  it('a une leçon pour chaque étape du tome 1', () => {
    expect(planByVolume[0].entries.map((e) => e.status)).toEqual(Array(12).fill('ready'));
    expect(planEntries[11].step?.id).toBe('final');
  });
});
