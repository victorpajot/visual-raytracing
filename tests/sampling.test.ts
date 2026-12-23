import { describe, expect, it } from 'vitest';
import { compileScene, lightsPdf, renderRect, steer, stratumOf, type CompiledScene } from '../src/engine/cpu/tracer';
import { Rng, sampleSeed } from '../src/engine/rng';
import { coneDirection, cosineDirection, cosThetaMax, hemisphereDirection, onb, strataStride } from '../src/engine/sampling';
import { STRATEGIES, type Sampling } from '../src/engine/scene';
import { Vec3, dot, randomUnitVector, unitVector } from '../src/engine/vec3';
import { BALL, LAMP, cornell3, type Book3Options } from '../src/scenes/book3';

const W = 8;
const at = (o: Book3Options, spp = 1, depth = 6) => compileScene(cornell3({ width: W, spp, depth }, o));
/** La moyenne des pixels sous la lampe (la moitié basse de l'image), et son écart type d'un sample à l'autre. */
function measure(cs: CompiledScene, spp: number) {
  let sum = 0, sq = 0, n = 0;
  const one = new Float64Array(W * W * 3);
  for (let s = 0; s < spp; s++) {
    one.fill(0);
    renderRect(cs, one, 0, W / 2, W, W, s, s + 1);
    for (let k = (W * W * 3) / 2 + 1; k < one.length; k += 3) { sum += one[k]; sq += one[k] ** 2; n++; }
  }
  const mean = sum / n, spread = Math.sqrt(sq / n - mean * mean);
  return { mean, spread, error: spread / Math.sqrt(n) };
}
const targets = [LAMP];
const agree = (a: ReturnType<typeof measure>, b: ReturnType<typeof measure>) => Math.abs(a.mean - b.mean) / Math.hypot(a.error, b.error);

describe('tirage choisi (tome 3)', () => {
  it('le repère est orthonormé, et son axe w suit la normale', () => {
    const rng = new Rng(3);
    for (let k = 0; k < 200; k++) {
      const n = randomUnitVector(rng), b = onb(n);
      for (const [a, c, want] of [[b.u, b.v, 0], [b.u, b.w, 0], [b.v, b.w, 0], [b.u, b.u, 1], [b.v, b.v, 1], [b.w, n, 1]] as const) expect(dot(a, c)).toBeCloseTo(want, 12);
    }
  });

  it('les trois tirages à deux nombres ont la bonne moyenne', () => {
    const rng = new Rng(4), N = 60000, max = cosThetaMax(1, 4);
    let cos = 0, hemi = 0, cone = 0;
    for (let k = 0; k < N; k++) {
      cos += cosineDirection(rng.random(), rng.random()).z ** 3 / N;
      hemi += hemisphereDirection(rng.random(), rng.random()).z ** 3 / N;
      const c = coneDirection(rng.random(), rng.random(), max);
      expect(c.z).toBeGreaterThanOrEqual(max);
      expect(c.length()).toBeCloseTo(1, 12);
      cone += c.z / N;
    }
    // Le livre (chapitre 7) : cos³ moyen = 2/5 en cosinus (∫ cos³ = π/2, divisée par la densité cos/π), 1/4 en uniforme.
    expect(cos).toBeCloseTo(0.4, 2);
    expect(hemi).toBeCloseTo(0.25, 2);
    expect(cone).toBeCloseTo((1 + max) / 2, 3);
  });

  it('la densité des cibles intègre à 1 sur toutes les directions', () => {
    const cs = at({ content: 'glass', sampling: { strategy: 'mixture', targets: [LAMP, BALL] } }), rng = new Rng(8), N = 200000;
    for (const p of [new Vec3(100, 0, 300), new Vec3(400, 100, 555)]) {
      let sum = 0;
      for (let k = 0; k < N; k++) sum += (4 * Math.PI * lightsPdf(cs, cs.sampler!.targets, p, randomUnitVector(rng))) / N;
      expect(sum).toBeGreaterThan(0.93);
      expect(sum).toBeLessThan(1.07);
    }
  });

  it('la densité rendue est bien celle du tirage : la moyenne de 1 / pdf est la mesure des directions possibles', () => {
    const p = new Vec3(278, 0, 279.5), n = new Vec3(0, 1, 0);
    for (const strategy of ['uniform', 'cosine', 'mixture'] as const) {
      const cs = at({ content: 'empty', sampling: { strategy, targets } }), rng = new Rng(2), N = 40000;
      let sum = 0;
      // ∫ cos dω sur l'hémisphère = π.
      for (let k = 0; k < N; k++) { const d = steer(cs, cs.sampler!, p, n, rng); sum += (Math.max(0, dot(unitVector(d.direction), n)) / d.pdf) / N; }
      expect(Math.abs(sum / Math.PI - 1), strategy).toBeLessThan(0.02);
    }
  });

  it('toutes les stratégies qui couvrent l’hémisphère donnent la même image, avec de moins en moins de bruit', () => {
    const ref = measure(at({}), 900);
    const got = Object.fromEntries((['uniform', 'cosine', 'mixture'] as const).map((strategy) => [strategy, measure(at({ sampling: { strategy, targets } }), 900)]));
    for (const [k, m] of Object.entries(got)) expect(agree(ref, m), k).toBeLessThan(4);
    expect(got.uniform.spread).toBeGreaterThan(got.cosine.spread);
    expect(got.mixture.spread).toBeLessThan(got.cosine.spread / 2);
  }, 60_000);

  it('viser aussi la sphère de verre ne change pas l’image', () => {
    const a = measure(at({ content: 'glass', sampling: { strategy: 'mixture', targets } }), 1500);
    const b = measure(at({ content: 'glass', sampling: { strategy: 'mixture', targets: [LAMP, BALL] } }), 1500);
    expect(agree(a, b)).toBeLessThan(4);
  }, 60_000);

  it('viser seulement la lampe, dans une pièce vide, donne l’éclairage direct', () => {
    const direct = measure(at({ content: 'empty' }, 1, 2), 1500), aimed = measure(at({ content: 'empty', sampling: { strategy: 'lights', targets } }), 100);
    expect(agree(direct, aimed)).toBeLessThan(4);
    expect(aimed.spread).toBeLessThan(direct.spread / 3);
  }, 60_000);

  it('la grille d’un pixel visite chaque case une seule fois', () => {
    for (const spp of [1, 4, 16, 64, 100, 625]) {
      const scene = cornell3({ width: W, spp, depth: 2 }, { stratify: true });
      expect(new Set(Array.from({ length: spp }, (_, s) => JSON.stringify(stratumOf(scene, s)))).size).toBe(spp);
    }
    expect(strataStride(1)).toBe(1);
  });

  it('chaque sample reste rejouable, et l’ordre des stratégies est celui du GPU', () => {
    expect(STRATEGIES).toEqual(['uniform', 'cosine', 'lights', 'mixture']);
    expect(() => at({ sampling: { strategy: 'lights' } as Sampling })).toThrow(/cible/);
    expect(sampleSeed(0, 1, 2)).toBe(sampleSeed(0, 1, 2));
  });
});
