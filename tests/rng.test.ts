import { describe, expect, it } from 'vitest';
import { pcgHash, Rng, sampleSeed } from '../src/engine/rng';

describe('PRNG PCG partagé', () => {
  it('est déterministe et reste en u32', () => {
    expect(pcgHash(0)).toBe(pcgHash(0));
    for (const x of [0, 1, 42, 0xffffffff]) {
      const h = pcgHash(x);
      expect(Number.isInteger(h)).toBe(true);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThan(2 ** 32);
    }
  });

  it('valeurs de référence (figées : le shader WGSL et le Python doivent donner les mêmes)', () => {
    // Si ces valeurs changent, le test de parité GPU et le paquet Python cassent aussi.
    expect([pcgHash(0), pcgHash(1), pcgHash(42)]).toMatchSnapshot();
    expect(sampleSeed(0, 0, 0)).toMatchSnapshot();
    const r = new Rng(sampleSeed(0, 123, 4));
    expect([r.nextU32(), r.nextU32(), r.random()]).toMatchSnapshot();
  });

  it('random() est dans [0, 1) et à peu près uniforme', () => {
    const r = new Rng(7);
    let sum = 0;
    const n = 100_000;
    for (let k = 0; k < n; k++) {
      const v = r.random();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      sum += v;
    }
    expect(sum / n).toBeCloseTo(0.5, 2);
    expect(r.count).toBe(n);
  });

  it('des samples voisins ont des graines différentes', () => {
    const seeds = new Set<number>();
    for (let p = 0; p < 100; p++) for (let s = 0; s < 100; s++) seeds.add(sampleSeed(0, p, s));
    expect(seeds.size).toBe(10_000);
  });
});
