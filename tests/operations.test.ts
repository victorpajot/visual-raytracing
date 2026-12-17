import { describe, expect, it } from 'vitest';
import { lessons as steps } from '../src/steps/registry';
import { LOCALES } from '../src/steps/types';
import { operations as declared, findOperation, type Operation } from '../src/steps/operations';

/** La liste typée en `Operation` : `usedIn` est optionnel, les littéraux `as const` ne le portent pas tous. */
const operations: readonly Operation[] = declared;

/** Les opérations citées par une étape dans « Les opérations », toutes langues confondues. */
function refsOf(stepId: string): string[] {
  const step = steps.find((s) => s.id === stepId)!;
  return LOCALES.flatMap((l) => step.texts[l].formulaSection?.ops?.map((r) => r.op) ?? []);
}

describe('page des opérations', () => {
  it('chaque opération a un id unique et ses textes dans toutes les langues', () => {
    const ids = new Set<string>();
    for (const op of operations) {
      expect(ids.has(op.id), op.id).toBe(false);
      ids.add(op.id);
      for (const l of LOCALES) {
        const tx = op.texts[l];
        for (const k of ['sym', 'name', 'what', 'rule', 'example', 'prod'] as const) expect(tx[k], `${op.id}.${l}.${k}`).toBeTruthy();
      }
    }
  });

  it('aucune étape ne s’appelle « operations » (page réservée du routeur)', () => {
    expect(steps.some((s) => s.id === 'operations')).toBe(false);
  });

  it('chaque opération citée par une leçon existe, et `usedIn` ne cite que des étapes réelles', () => {
    for (const step of steps) for (const id of refsOf(step.id)) expect(() => findOperation(id)).not.toThrow();
    for (const op of operations) for (const id of op.usedIn ?? []) expect(steps.some((s) => s.id === id), `${op.id} → ${id}`).toBe(true);
  });

  it('les deux langues d’une leçon citent les mêmes opérations, dans le même ordre', () => {
    for (const step of steps) {
      const [fr, en] = LOCALES.map((l) => step.texts[l].formulaSection?.ops?.map((r) => r.op) ?? []);
      expect(en, step.id).toEqual(fr);
    }
  });

  it('chaque opération est employée par au moins une leçon', () => {
    for (const op of operations) {
      const used = steps.some((s) => refsOf(s.id).includes(op.id)) || (op.usedIn?.length ?? 0) > 0;
      expect(used, op.id).toBe(true);
    }
  });
});
