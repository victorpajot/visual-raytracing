import { describe, expect, it } from 'vitest';
import { compileScene, traceSample } from '../src/engine/cpu/tracer';
import { Rng } from '../src/engine/rng';
import { Vec3, dot } from '../src/engine/vec3';
import { diffuse, randomOnHemisphere } from '../src/engine/closures';
import { step } from '../src/steps/06-diffus/index';
import { defaultValues } from '../src/steps/types';
import { compiled, pixelWalks, walkSample } from '../src/app/figures/diffuse';

describe('closure diffuse', () => {
  it('hémisphère : toutes les directions tirées sont du côté de la normale, de longueur 1', () => {
    const rng = new Rng(7);
    const n = new Vec3(0.6, 0.8, 0);
    for (let k = 0; k < 500; k++) {
      const d = randomOnHemisphere(rng, n);
      expect(dot(d, n)).toBeGreaterThan(0);
      expect(d.length()).toBeCloseTo(1, 12);
    }
  });
  it('le lobe : constant sur l’hémisphère, cosinus pour Lambert, nul sous la surface', () => {
    const n = new Vec3(0, 1, 0);
    const up = new Vec3(0, 1, 0), slant = new Vec3(0.8, 0.6, 0), down = new Vec3(0, -1, 0);
    const p = (variant: 'hemisphere' | 'lambert') => ({ reflectance: new Vec3(0.5, 0.5, 0.5), variant });
    expect(diffuse.lobe(down, n, up, p('hemisphere'))).toBe(1);
    expect(diffuse.lobe(down, n, slant, p('hemisphere'))).toBe(1);
    expect(diffuse.lobe(down, n, down, p('hemisphere'))).toBe(0);
    expect(diffuse.lobe(down, n, slant, p('lambert'))).toBeCloseTo(0.6, 12);
  });
  it('la variante hémisphère de la scène change le rendu, Lambert reste le défaut', () => {
    const scene = step.scene(defaultValues(step));
    const a = traceSample(compileScene(scene), 16, 11, 0).color;
    const b = traceSample(compileScene({ ...scene, render: { ...scene.render, diffuse: 'lambert' } }), 16, 11, 0).color;
    const c = traceSample(compileScene({ ...scene, render: { ...scene.render, diffuse: undefined } }), 16, 11, 0).color;
    expect(b.toArray()).toEqual(c.toArray());
    expect(a.toArray()).not.toEqual(b.toArray());
  });
});

describe('étape 6, cas pratiques', () => {
  it('la marche rejouée donne la couleur et le chemin du moteur, sample par sample', () => {
    const values = defaultValues(step);
    const cs = compiled(values);
    for (const [i, j] of [[16, 11], [0, 15], [16, 3], [8, 8], [31, 15]] as const) {
      for (let s = 0; s < 16; s++) {
        const ref = traceSample(cs, i, j, s, true);
        const w = walkSample(cs, i, j, s);
        expect(w.color).toEqual(ref.color.toArray());
        // Un segment par rebond, plus le dernier (fond) ; à la profondeur max, autant de segments que de rebonds.
        expect(w.bounces.length + (w.end === 'background' ? 1 : 0)).toBe(ref.path!.length);
        expect(w.end === 'maxDepth').toBe(ref.path![ref.path!.length - 1].event === 'maxDepth');
      }
    }
  });
  it('la moyenne des N samples est la couleur du pixel du rendu', () => {
    const values = defaultValues(step);
    const cs = compiled(values);
    const c = pixelWalks(compiled(values), { i: 16, j: 11 });
    let sum = new Vec3(0, 0, 0);
    for (let s = 0; s < c.spp; s++) sum = sum.add(traceSample(cs, 16, 11, s).color);
    expect(c.mean).toEqual(sum.scale(1 / c.spp).toArray());
  });
});
