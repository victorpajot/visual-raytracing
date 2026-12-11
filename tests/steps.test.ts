import { describe, expect, it } from 'vitest';
import { steps } from '../src/steps/registry';
import { defaultValues, LOCALES } from '../src/steps/types';

describe('modules d’étape', () => {
  it('au moins une étape est enregistrée', () => {
    expect(steps.length).toBeGreaterThan(0);
  });

  for (const step of steps) {
    describe(step.id, () => {
      it('a ses textes dans toutes les langues, avec un libellé par paramètre', () => {
        for (const l of LOCALES) {
          const tx = step.texts[l];
          expect(tx.title, l).toBeTruthy();
          expect(tx.concept || tx.ideas?.length, l).toBeTruthy();
          for (const p of step.params) expect(tx.params[p.id], `${l}.${p.id}`).toBeTruthy();
        }
      });

      it('a au plus un contrôle principal et des valeurs par défaut dans leurs bornes', () => {
        expect(step.params.filter((p) => p.primary).length).toBeLessThanOrEqual(1);
        for (const p of step.params) {
          if (p.kind === 'range') {
            expect(p.default).toBeGreaterThanOrEqual(p.min);
            expect(p.default).toBeLessThanOrEqual(p.max);
          }
        }
      });

      it('produit une scène valide avec les valeurs par défaut', () => {
        const scene = step.scene(defaultValues(step));
        for (const prim of scene.prims) expect(scene.materials[prim['material:binding']]).toBeDefined();
      });
    });
  }
});
