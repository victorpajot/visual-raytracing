/**
 * Valeurs de référence des extraits Python affichés dans les étapes (python/etapes/).
 * fixtures/etapes-pixels.json est versionné : ce test vérifie que le moteur TS donne toujours
 * ces couleurs avec les réglages par défaut de chaque étape, et python/tests/test_etapes.py
 * vérifie que chaque extrait Python produit les mêmes pixels.
 * Après un changement volontaire : UPDATE_REFERENCE=1 npm test, puis relancer pytest.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compileScene, traceSample } from '../src/engine/cpu/tracer';
import { steps } from '../src/steps/registry';
import { defaultValues, pythonFor } from '../src/steps/types';

const FILE = new URL('../fixtures/etapes-pixels.json', import.meta.url);

function compute() {
  const out: Record<string, { script: string; width: number; height: number; pixels: { i: number; j: number; color: number[] }[] }> = {};
  for (const step of steps) {
    const py = pythonFor(step, defaultValues(step));
    if (!py) continue;
    const cs = compileScene(step.scene(defaultValues(step)));
    const { imageWidth: w, imageHeight: h } = cs.camera;
    const pixels = [];
    // Les quatre coins, puis une grille régulière de 8 × 6 pixels.
    const coords: [number, number][] = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]];
    for (let gy = 0; gy < 6; gy++)
      for (let gx = 0; gx < 8; gx++) coords.push([Math.floor(((gx + 0.5) * w) / 8), Math.floor(((gy + 0.5) * h) / 6)]);
    for (const [i, j] of coords) pixels.push({ i, j, color: traceSample(cs, i, j, 0).color.toArray() });
    out[step.id] = { script: py.file, width: w, height: h, pixels };
  }
  return { generatedBy: 'tests/etapes.test.ts', steps: out };
}

describe('extraits Python des étapes', () => {
  it('le moteur TS reproduit fixtures/etapes-pixels.json', () => {
    const current = compute();
    if (process.env.UPDATE_REFERENCE || !existsSync(FILE)) writeFileSync(FILE, JSON.stringify(current, null, 1) + '\n');
    const ref = JSON.parse(readFileSync(FILE, 'utf8'));
    expect(Object.keys(current.steps)).toEqual(Object.keys(ref.steps));
    for (const [id, s] of Object.entries(current.steps)) {
      const r = ref.steps[id];
      expect([s.script, s.width, s.height]).toEqual([r.script, r.width, r.height]);
      s.pixels.forEach((p, n) => {
        expect([p.i, p.j]).toEqual([r.pixels[n].i, r.pixels[n].j]);
        p.color.forEach((c, ch) => expect(c).toBeCloseTo(r.pixels[n].color[ch], 12));
      });
    }
  });
});
