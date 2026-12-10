/**
 * Valeurs de référence du moteur TypeScript, partagées avec le paquet Python (python/tests).
 * Le fichier fixtures/reference-pixels.json est versionné :
 *  - ce test vérifie que le moteur TS donne toujours ces valeurs ;
 *  - pytest vérifie que le Python donne les mêmes.
 * Après un changement volontaire du moteur : UPDATE_REFERENCE=1 npm test, puis relancer pytest.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compileScene, traceSample } from '../src/engine/cpu/tracer';
import { finalScene } from '../src/scenes/final';

const FILE = new URL('../fixtures/reference-pixels.json', import.meta.url);

function compute() {
  const scene = finalScene({ imageWidth: 64, samplesPerPixel: 4, maxDepth: 20, seed: 0 });
  const cs = compileScene(scene);
  const pixels: { i: number; j: number; samples: { color: number[]; segments: number; randomCalls: number }[] }[] = [];
  // Une grille régulière de 6 × 4 pixels, couvrant ciel, sol, verre, métal et diffus.
  for (let gy = 0; gy < 4; gy++) {
    for (let gx = 0; gx < 6; gx++) {
      const i = Math.floor(((gx + 0.5) * cs.camera.imageWidth) / 6);
      const j = Math.floor(((gy + 0.5) * cs.camera.imageHeight) / 4);
      const samples = [];
      for (let s = 0; s < scene.render.samplesPerPixel; s++) {
        const r = traceSample(cs, i, j, s, true);
        samples.push({ color: r.color.toArray(), segments: r.path!.length, randomCalls: r.randomCalls });
      }
      pixels.push({ i, j, samples });
    }
  }
  return { generatedBy: 'tests/reference.test.ts', scene, pixels };
}

describe('valeurs de référence partagées avec Python', () => {
  it('le moteur TS reproduit fixtures/reference-pixels.json', () => {
    const current = compute();
    if (process.env.UPDATE_REFERENCE || !existsSync(FILE)) {
      writeFileSync(FILE, JSON.stringify(current, null, 1) + '\n');
    }
    const ref = JSON.parse(readFileSync(FILE, 'utf8'));
    expect(current.scene).toEqual(ref.scene);
    current.pixels.forEach((p, n) => {
      const q = ref.pixels[n];
      expect([p.i, p.j]).toEqual([q.i, q.j]);
      p.samples.forEach((s, k) => {
        expect(s.segments).toBe(q.samples[k].segments);
        expect(s.randomCalls).toBe(q.samples[k].randomCalls);
        s.color.forEach((c, ch) => expect(c).toBeCloseTo(q.samples[k].color[ch], 12));
      });
    });
  });
});
