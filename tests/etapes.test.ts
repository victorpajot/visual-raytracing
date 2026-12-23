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
import { Vec3 } from '../src/engine/vec3';
import { steps } from '../src/steps/registry';
import { defaultValues, pythonFor } from '../src/steps/types';

const FILE = new URL('../fixtures/etapes-pixels.json', import.meta.url);

/** Les extraits qui rendent des nombres, et pas une image. */
const numbers = () => Object.fromEntries(steps.filter((s) => s.pythonNumbers).map((s) => [s.id, { script: pythonFor(s, defaultValues(s))!.file, results: s.pythonNumbers!() }]));

function compute() {
  const out: Record<string, { script: string; width: number; height: number; pixels: { i: number; j: number; color: number[] }[] }> = {};
  for (const step of steps) {
    // Les valeurs écrites dans l'extrait : celles de l'étape, sauf ce que `pythonValues` rectifie.
    const values = { ...defaultValues(step), ...(step.pythonValues ?? {}) };
    const py = pythonFor(step, values);
    if (!py || step.pythonNumbers) continue;
    const sc = step.scene(values);
    const cs = compileScene(sc);
    // À partir de l'antialiasing, la couleur d'un pixel est la moyenne de ses N samples (même ordre d'addition que le Python).
    const spp = sc.render.samplesPerPixel ?? 1;
    const { imageWidth: w, imageHeight: h } = cs.camera;
    const pixels = [];
    // Les quatre coins, puis une grille régulière de 8 × 6 pixels.
    const coords: [number, number][] = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]];
    for (let gy = 0; gy < 6; gy++)
      for (let gx = 0; gx < 8; gx++) coords.push([Math.floor(((gx + 0.5) * w) / 8), Math.floor(((gy + 0.5) * h) / 6)]);
    for (const [i, j] of coords) {
      // Les extraits ramènent leur image entre 0 et 1 ; avec une lampe (étapes 18 et suivantes), un pixel peut dépasser 1.
      let sum = new Vec3(0, 0, 0);
      for (let s = 0; s < spp; s++) sum = sum.add(traceSample(cs, i, j, s).color);
      pixels.push({ i, j, color: sum.scale(1 / spp).toArray().map((c) => Math.min(1, c)) });
    }
    out[step.id] = { script: py.file, width: w, height: h, pixels };
  }
  return { generatedBy: 'tests/etapes.test.ts', steps: out, numbers: numbers() };
}

describe('extraits Python des étapes', () => {
  it('le moteur TS reproduit fixtures/etapes-pixels.json', () => {
    const current = compute();
    if (process.env.UPDATE_REFERENCE || !existsSync(FILE)) writeFileSync(FILE, JSON.stringify(current, null, 1) + '\n');
    const ref = JSON.parse(readFileSync(FILE, 'utf8'));
    expect(Object.keys(current.numbers)).toEqual(Object.keys(ref.numbers));
    for (const [id, { results }] of Object.entries(current.numbers)) for (const [k, v] of Object.entries(results)) expect(v, `${id} ${k}`).toBeCloseTo(ref.numbers[id].results[k], 12);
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
