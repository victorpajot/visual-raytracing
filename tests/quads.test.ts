import { describe, expect, it } from 'vitest';
import { compileQuad, compileScene, hitWorld, isInterior, primBox, quadCoords, traceSample } from '../src/engine/cpu/tracer';
import { quad } from '../src/engine/scene';
import { Vec3 } from '../src/engine/vec3';
import { step } from '../src/steps/17-quads/index';
import { defaultValues } from '../src/steps/types';

describe('quads (tome 2, chapitre 6)', () => {
  const v = { ...defaultValues(step), width: 24, spp: 2 };
  const cs = compileScene(step.scene(v));

  it('l’exemple de la leçon : t = 1, alpha = 0.75, beta = 0.5 sur le quad vert', () => {
    const hit = hitWorld(cs, { origin: new Vec3(0, 0, 9), direction: new Vec3(1, 0, -9) }, 0.001, Infinity)!;
    expect(hit.primIndex).toBe(1);
    expect(hit.t).toBeCloseTo(1, 12);
    const [a, b] = quadCoords(cs.objects[1].quad!, hit.p);
    expect(a).toBeCloseTo(0.75, 12);
    expect(b).toBeCloseTo(0.5, 12);
  });

  it('retrouve alpha et beta dans un quad dont les côtés ne sont pas perpendiculaires', () => {
    const q = compileQuad(quad('/q', [1, 2, 3], [2, 1, 0], [-1, 1, 4], '/m'));
    const [a, b] = quadCoords(q, q.Q.add(q.u.scale(0.3)).add(q.v.scale(1.7)));
    expect(a).toBeCloseTo(0.3, 12);
    expect(b).toBeCloseTo(1.7, 12);
  });

  it('un triangle est la moitié du côté du coin, un disque touche les quatre bords', () => {
    expect([isInterior('triangle', 0.4, 0.5), isInterior('triangle', 0.6, 0.5)]).toEqual([true, false]);
    expect([isInterior('disk', 0.5, 1), isInterior('disk', 0.05, 0.05)]).toEqual([true, false]);
  });

  it('la boîte d’un quad plat garde une épaisseur, et le BVH rend la même image que la liste', () => {
    const box = primBox(cs.scene.prims[1]);
    expect(box.max.z - box.min.z).toBeCloseTo(0.0001, 12);
    const tree = compileScene({ ...cs.scene, render: { ...cs.scene.render, accel: 'bvh' } });
    for (let k = 0; k < 576; k += 5) expect(traceSample(tree, k % 24, Math.floor(k / 24), 0).color).toEqual(traceSample(cs, k % 24, Math.floor(k / 24), 0).color);
  });
});
