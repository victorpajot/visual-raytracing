import { describe, expect, it } from 'vitest';
import { dielectric, diffuse } from '../src/engine/closures';
import { compileScene, traceSample } from '../src/engine/cpu/tracer';
import { Rng, sampleSeed } from '../src/engine/rng';
import {
  add,
  bindShader,
  closure,
  defaultGlobals,
  evalLobes,
  flatten,
  glass,
  matte,
  matteMetal,
  mul,
  sampleLobes,
  SHADERS,
} from '../src/engine/shaders';
import { packScene, LOBE_STRIDE_WORDS, SPHERE_STRIDE_WORDS } from '../src/engine/gpu/pack';
import { Vec3, dot, unitVector } from '../src/engine/vec3';
import { finalScene } from '../src/scenes/final';
import { withMatteMetal } from '../src/scenes/mixed';

const opts = { diffuse: 'lambert' as const };
const n = new Vec3(0, 1, 0);
const dirIn = new Vec3(0.6, -0.8, 0);

describe('arbre Ci', () => {
  it('les produits multiplient les poids, les sommes juxtaposent les lobes', () => {
    const ci = add(mul(0.7, mul(new Vec3(1, 0.5, 0), closure('diffuse', { variant: 'lambert' }))), mul(0.3, closure('reflection', { fuzz: 0 })));
    const lobes = flatten(ci);
    expect(lobes.map((l) => l.id)).toEqual(['diffuse', 'reflection']);
    expect(lobes[0].weight.toArray()).toEqual([0.7, 0.35, 0]);
    expect(lobes[1].weight.toArray()).toEqual([0.3, 0.3, 0.3]);
  });

  it('matte : Ci = Kd · Cs · diffuse(N), un seul lobe', () => {
    const { shader, params } = bindShader({ type: 'shader', shader: 'matte', params: { Kd: 0.5, Cs: [0.8, 0.4, 0.2] } });
    expect(shader).toBe(matte);
    const lobes = flatten(shader.surface(defaultGlobals(), params, opts));
    expect(lobes).toHaveLength(1);
    expect(lobes[0].weight.toArray()).toEqual([0.4, 0.2, 0.1]);
  });

  it('les matériaux du livre passent par matte, metal et glass, défauts compris', () => {
    expect(bindShader({ type: 'lambertian', albedo: [0.1, 0.2, 0.3] }).shader.name).toBe('matte');
    expect(bindShader({ type: 'metal', albedo: [0.1, 0.2, 0.3], fuzz: 0.4 }).params.fuzz).toBe(0.4);
    const g = bindShader({ type: 'dielectric', refractionIndex: 1.33 });
    expect(g.shader).toBe(glass);
    expect(g.params.ior).toBe(1.33);
    expect((g.params.Cs as Vec3).toArray()).toEqual([1, 1, 1]);
  });

  it('refuse un shader ou un paramètre inconnu', () => {
    expect(() => bindShader({ type: 'shader', shader: 'plastic', params: {} })).toThrow(/Shader inconnu/);
    expect(() => bindShader({ type: 'shader', shader: 'matte', params: { roughness: 1 } })).toThrow(/Paramètre inconnu/);
  });

  it('glass lit backfacing : eta = 1/ior en entrant, ior en sortant', () => {
    const { params } = bindShader({ type: 'dielectric', refractionIndex: 1.5 });
    const front = flatten(glass.surface(defaultGlobals(), params, opts));
    const back = flatten(glass.surface({ ...defaultGlobals(), backfacing: true }, params, opts));
    expect((front[0].params as { eta: number }).eta).toBe(1 / 1.5);
    expect((back[0].params as { eta: number }).eta).toBe(1.5);
  });

  it('chaque shader garde une source OSL de référence qui porte son nom', () => {
    for (const [name, s] of Object.entries(SHADERS)) expect(s.osl).toMatch(new RegExp(`(surface|volume) ${name}\\b`));
  });
});

describe('adaptateur', () => {
  it('un seul lobe : aucun tirage pour le choisir (la suite de tirages du livre est gardée)', () => {
    const lobes = flatten(mul(new Vec3(0.5, 0.5, 0.5), closure('diffuse', { variant: 'lambert' })));
    const a = new Rng(5);
    const b = new Rng(5);
    const s = sampleLobes(lobes, dirIn, n, a)!;
    const ref = diffuse.sample(dirIn, n, b, { variant: 'lambert' })!;
    expect(a.count).toBe(b.count);
    expect(s.direction.toArray()).toEqual(ref.direction.toArray());
    expect(s.weight.toArray()).toEqual([0.5, 0.5, 0.5]);
  });

  it('70 % mat + 30 % métal : le lobe est choisi au prorata, et la moyenne des poids reste sans biais', () => {
    const { params } = bindShader({ type: 'shader', shader: 'matte_metal', params: { Cs: [0.5, 0.5, 0.5], Cm: [0.8, 0.8, 0.8] } });
    const lobes = flatten(matteMetal.surface(defaultGlobals(), params, opts));
    // Poids : 0.7 × 0.5 = 0.35 (diffus) et 0.3 × 0.8 = 0.24 (reflet) → probabilités 0.35/0.59 et 0.24/0.59.
    const N = 20000;
    let metalCount = 0;
    let sum = 0;
    for (let k = 0; k < N; k++) {
      const s = sampleLobes(lobes, dirIn, n, new Rng(sampleSeed(1, k, 0)))!;
      if (s.lobe === 1) metalCount++;
      sum += s.weight.x;
    }
    expect(metalCount / N).toBeCloseTo(0.24 / 0.59, 2);
    // Espérance du poids = somme des poids des lobes (0.59) : chaque lobe est pondéré par 1 / sa probabilité.
    expect(sum / N).toBeCloseTo(0.59, 10);
  });

  it('eval et pdf : Lambert vaut cos/π, et la pdf du mélange somme celles des lobes non singuliers', () => {
    const up = unitVector(new Vec3(0.3, 1, 0));
    const lobes = flatten(mul(0.5, closure('diffuse', { variant: 'lambert' })));
    const e = evalLobes(lobes, dirIn, n, up);
    expect(e.pdf).toBeCloseTo(dot(up, n) / Math.PI, 12);
    expect(e.value.x).toBeCloseTo((0.5 * dot(up, n)) / Math.PI, 12);
    // Un miroir n'a pas de pdf : seul le diffus (70 %) compte.
    const mixed = flatten(add(mul(0.7, closure('diffuse', { variant: 'lambert' })), mul(0.3, closure('reflection', { fuzz: 0 }))));
    expect(evalLobes(mixed, dirIn, n, up).pdf).toBeCloseTo((0.7 * dot(up, n)) / Math.PI, 12);
  });

  it('la pdf de Lambert intègre à 1 sur l’hémisphère', () => {
    const rng = new Rng(9);
    let sum = 0;
    const N = 40000;
    for (let k = 0; k < N; k++) {
      // Directions uniformes sur la sphère : ∫ pdf dω ≈ 4π · moyenne(pdf).
      let d: Vec3;
      do d = new Vec3(rng.range(-1, 1), rng.range(-1, 1), rng.range(-1, 1));
      while (d.lengthSquared() > 1 || d.lengthSquared() < 1e-6);
      sum += diffuse.pdf(dirIn, n, unitVector(d), { variant: 'lambert' });
    }
    expect((4 * Math.PI * sum) / N).toBeCloseTo(1, 1);
  });

  it('dielectric : réflexion totale au-delà de l’angle critique, sans tirage', () => {
    const grazing = new Vec3(0.99, -0.141, 0);
    const rng = new Rng(3);
    const s = dielectric.sample(grazing, n, rng, { eta: 1.5 })!;
    expect(rng.count).toBe(0);
    expect(s.direction.y).toBeGreaterThan(0);
  });
});

describe('scène et GPU', () => {
  it('le shader matte_metal change le rendu, et le CPU le rejoue à l’identique', () => {
    const a = compileScene(finalScene({ imageWidth: 48, maxDepth: 10 }));
    const b = compileScene(withMatteMetal(finalScene({ imageWidth: 48, maxDepth: 10 })));
    const ca = traceSample(a, 24, 20, 0).color.toArray();
    const cb = traceSample(b, 24, 20, 0).color.toArray();
    expect(cb).not.toEqual(ca);
    expect(traceSample(b, 24, 20, 0).color.toArray()).toEqual(cb);
  });

  it('la table de lobes du GPU : un jeu de face et un de dos pour le verre, partagé par matériau', () => {
    const scene = withMatteMetal(finalScene({ imageWidth: 48 }));
    const { spheres, lobes } = packScene(scene);
    const u = new Uint32Array(spheres);
    const f = new Float32Array(lobes);
    const lu = new Uint32Array(lobes);
    const idx = scene.prims.findIndex((p) => p.path === '/World/big_glass');
    const o = idx * SPHERE_STRIDE_WORDS;
    const [front, frontCount, back, backCount] = [u[o + 7], u[o + 8], u[o + 9], u[o + 10]];
    expect([frontCount, backCount]).toEqual([1, 1]);
    expect(lu[front * LOBE_STRIDE_WORDS + 4]).toBe(2); // dielectric
    expect(f[front * LOBE_STRIDE_WORDS + 3]).toBeCloseTo(1 / 1.5, 6);
    expect(f[back * LOBE_STRIDE_WORDS + 3]).toBeCloseTo(1.5, 6);
    // Le sol (matte_metal) : deux lobes, face et dos confondus.
    const g = scene.prims.findIndex((p) => p.path === '/World/ground') * SPHERE_STRIDE_WORDS;
    expect(u[g + 8]).toBe(2);
    expect(u[g + 9]).toBe(u[g + 7]);
  });
});
