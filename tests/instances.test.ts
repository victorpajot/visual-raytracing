import { describe, expect, it } from 'vitest';
import { boxNormal, compileBox, compileScene, hitWorld, rotateToWorld, toObject, toWorld, traceSample } from '../src/engine/cpu/tracer';
import { box, quad, type Prim, type Scene, type Vec3Tuple } from '../src/engine/scene';
import { Rng } from '../src/engine/rng';
import { Vec3, dot } from '../src/engine/vec3';
import { step } from '../src/steps/19-instances/index';
import { defaultValues } from '../src/steps/types';

const base = step.scene({ ...defaultValues(step), width: 24, depth: 6 });
const only = (prims: Prim[]) => compileScene({ ...base, prims } as Scene);
/** box() du livre : six quads, dont on transforme les coins et les côtés. */
function sixQuads(min: Vec3Tuple, max: Vec3Tuple, rotateY: number, translate: Vec3Tuple): Prim[] {
  const b = compileBox(box('/b', min, max, '', { rotateY, translate })), look = Object.keys(base.materials)[1];
  const [x, y, z] = [0, 1, 2].map((k) => max[k] - min[k]);
  const side = (k: number, Q: Vec3Tuple, u: Vec3Tuple, v: Vec3Tuple) =>
    quad(`/side_${k}`, toWorld(b, Vec3.fromArray(Q)).toArray() as Vec3Tuple, rotateToWorld(b, Vec3.fromArray(u)).toArray() as Vec3Tuple, rotateToWorld(b, Vec3.fromArray(v)).toArray() as Vec3Tuple, look);
  const dx: Vec3Tuple = [x, 0, 0], dy: Vec3Tuple = [0, y, 0], dz: Vec3Tuple = [0, 0, z];
  return [side(0, min, dx, dy), side(1, min, dz, dy), side(2, min, dx, dz), side(3, [min[0], min[1], max[2]], dx, dy), side(4, [max[0], min[1], min[2]], dz, dy), side(5, [min[0], max[1], min[2]], dx, dz)];
}

describe('instances (tome 2, chapitre 8)', () => {
  it('donne l’exemple chiffré de la leçon', () => {
    const b = compileBox(box('/b', [0, 0, 0], [2, 2, 2], '', { rotateY: 90, translate: [10, 0, 0] }));
    const r = { origin: new Vec3(11, 1, 5), direction: new Vec3(0, 0, -1) };
    toObject(b, r.origin).toArray().forEach((x, k) => expect(x).toBeCloseTo([-5, 1, 1][k]));
    boxNormal(b, r, 5).toArray().forEach((x, k) => expect(x).toBeCloseTo([0, 0, 1][k]));
  });

  it('une boîte transformée se touche comme six quads transformés, de dehors et de dedans', () => {
    const args = [[-1, 0, -2], [2, 3, 1], 37, [4, -1, 2]] as [Vec3Tuple, Vec3Tuple, number, Vec3Tuple];
    const one = only([box('/b', args[0], args[1], Object.keys(base.materials)[1], { rotateY: args[2], translate: args[3] })]), six = only(sixQuads(...args));
    const rng = new Rng(3), rand = (m: number) => (rng.random() - 0.5) * m;
    let hits = 0;
    for (let k = 0; k < 2000; k++) {
      const origin = new Vec3(4 + rand(k % 2 ? 1 : 16), 0.5 + rand(k % 2 ? 1 : 16), 2 + rand(k % 2 ? 1 : 16)), r = { origin, direction: new Vec3(rand(2), rand(2), rand(2)) };
      const a = hitWorld(one, r, 0.001, Infinity), b = hitWorld(six, r, 0.001, Infinity);
      expect(!!a).toBe(!!b);
      if (!a || !b) continue;
      hits++;
      expect(a.t).toBeCloseTo(b.t, 9);
      expect(dot(a.normal, b.normal)).toBeCloseTo(1, 9);
      expect(dot(a.normal, r.direction)).toBeLessThanOrEqual(1e-9);
    }
    expect(hits).toBeGreaterThan(1000);
  });

  it('le BVH ne change pas l’image', () => {
    const a = compileScene(base), b = compileScene({ ...base, render: { ...base.render, accel: 'bvh' } });
    for (let j = 0; j < 24; j++) for (let i = 0; i < 24; i++) expect(traceSample(b, i, j, 0).color).toEqual(traceSample(a, i, j, 0).color);
  });
});
