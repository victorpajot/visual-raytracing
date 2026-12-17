/** La leçon bonus OSL (src/steps/osl/) : hors parcours, et ses cas pratiques rejouent exactement le rendu. */
import { describe, expect, it } from 'vitest';
import { bonusLessons, findStep, steps } from '../src/steps/registry';
import { defaultValues, LOCALES } from '../src/steps/types';
import { tabsOf } from '../src/app/tabs';
import { compiled, oslWalk, pickOslPixel, PART_PRIM, type OslPart } from '../src/app/figures/oslCase';
import { traceSample } from '../src/engine/cpu/tracer';
import { PRIM } from '../src/steps/osl/index';
import { compileOsl } from '../src/engine/osl/compile';
import { CHECKER_OSL } from '../src/app/figures/oslIdea';

const step = findStep('osl')!;

describe('leçon bonus OSL', () => {
  it('est une leçon bonus, hors du parcours, avec tous les onglets', () => {
    expect(step.bonus).toBe(true);
    expect(bonusLessons).toContain(step);
    expect(steps).not.toContain(step);
    expect(tabsOf(step)).toEqual(['concept', 'formula', 'practice', 'code', 'render', 'backstage']);
  });

  it('a ses textes dans les deux langues, un libellé par réglage et une scène valide', () => {
    for (const l of LOCALES) {
      const tx = step.texts[l];
      expect(tx.ideas).toHaveLength(7);
      expect(tx.ideas!.join(' ').replace(/3Delight/g, '').replace(/\{\{lecon:[^}]*\}\}/g, ''), l).not.toMatch(/\d/);
      expect(tx.cases).toHaveLength(3);
      for (const p of step.params) expect(tx.params[p.id], `${l}.${p.id}`).toBeTruthy();
    }
    const scene = step.scene(defaultValues(step));
    for (const prim of scene.prims) expect(scene.materials[prim['material:binding']]).toBeDefined();
  });

  for (const width of [32, 400]) {
    it(`à ${width} px, chaque cas trouve un pixel de sa sphère, et la marche rend la couleur du rendu`, () => {
      const cs = compiled({ ...defaultValues(step), width });
      for (const part of ['mix', 'glass', 'tiles'] as OslPart[]) {
        const { i, j } = pickOslPixel(cs, part);
        const w = oslWalk(cs, i, j, 0);
        expect(w.bounces[0].prim, part).toBe(PART_PRIM[part]);
        if (part === 'glass') expect(w.bounces[1]?.backfacing).toBe(true);
        else expect(w.bounces[0].lobes.length).toBe(2);
        for (let s = 0; s < 4; s++) expect(oslWalk(cs, i, j, s).color).toEqual(traceSample(cs, i, j, s).color.toArray());
      }
    });
  }

  it('le damier du schéma « patterns, puis surface » est lu par le moteur', () => {
    expect(compileOsl(CHECKER_OSL).params.map((p) => p.id)).toEqual(['A', 'B', 'scale']);
  });

  it('le verre rend eta = 1 / ior en entrant et ior en sortant', () => {
    const cs = compiled(defaultValues(step));
    const { i, j } = pickOslPixel(cs, 'glass');
    const [a, b] = oslWalk(cs, i, j, 0).bounces;
    expect(a.prim).toBe(PRIM.glass);
    expect(a.lobes[0].value).toBeCloseTo(1 / 1.5, 12);
    expect(b.lobes[0].value).toBe(1.5);
  });
});
