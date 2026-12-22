import { describe, expect, it } from 'vitest';
import { noiseCorners, noiseTables, perlin, turbulence } from '../src/engine/perlin';
import { Vec3 } from '../src/engine/vec3';

describe('bruit de Perlin (tome 2, chapitre 5)', () => {
  it('chaque mélange contient une fois chaque nombre, chaque vecteur est de longueur 1', () => {
    const { perm, vectors } = noiseTables();
    for (const p of perm) expect([...p].sort((a, b) => a - b)).toEqual(Array.from({ length: 256 }, (_, k) => k));
    for (const v of vectors) expect(v.length()).toBeCloseTo(1, 12);
  });

  it('est nul sur les points entiers, continu au passage d’une case, et égal à la somme de ses coins', () => {
    expect(perlin(new Vec3(3, -2, 7))).toBe(0);
    expect(perlin(new Vec3(-1 - 1e-9, 0.3, 0.7))).toBeCloseTo(perlin(new Vec3(-1 + 1e-9, 0.3, 0.7)), 7);
    for (const p of [new Vec3(0.2, 1.7, -3.4), new Vec3(-300.1, 12.9, 0.5)]) {
      const corners = noiseCorners(p, true, true);
      expect(corners.reduce((s, c) => s + c.weight, 0)).toBeCloseTo(1, 12);
      expect(corners.reduce((s, c) => s + c.weight * c.value, 0)).toBeCloseTo(perlin(p), 14);
      expect(turbulence(p)).toBeGreaterThanOrEqual(0);
    }
  });
});
