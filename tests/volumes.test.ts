import { describe, expect, it } from 'vitest';
import { compileScene, hitVolume, hitWorld, volumeSpan, type Ray } from '../src/engine/cpu/tracer';
import { box, type Scene } from '../src/engine/scene';
import { Rng } from '../src/engine/rng';
import { Vec3 } from '../src/engine/vec3';
import { step } from '../src/steps/20-volumes/index';
import { defaultValues } from '../src/steps/types';

const base = step.scene({ ...defaultValues(step), width: 24 }), look = '/World/Looks/small_smoke';
const medium = (sphere: boolean, density = 0.5) =>
  compileScene({ ...base, prims: [sphere ? { path: '/b', type: 'Sphere', radius: 1, 'xformOp:translate': [0, 0, 0], density, 'material:binding': look } : box('/b', [-1, -1, -1], [1, 1, 1], look, {}, density)] } as Scene);
/** Deux unités à traverser, avec une direction de longueur 4 : t et distance ne se confondent pas. */
const ray: Ray = { origin: new Vec3(0, 0, 5), direction: new Vec3(0, 0, -4) };

describe('volumes (tome 2, chapitre 9)', () => {
  it.each([true, false])('la part qui traverse suit exp(−density · épaisseur), quelle que soit la longueur de la direction (sphère : %s)', (sphere) => {
    const cs = medium(sphere), rng = new Rng(1), N = 40000;
    let through = 0, sum = 0;
    for (let k = 0; k < N; k++) {
      const h = hitVolume(cs.objects[0], ray, 0.001, Infinity, rng);
      if (!h) through++;
      else {
        expect(h.t).toBeGreaterThanOrEqual(1);
        expect(h.t).toBeLessThanOrEqual(1.5);
        sum += (h.t - 1) * 4;
      }
    }
    expect(Math.abs(through / N - Math.exp(-1))).toBeLessThan(0.01);
    // La distance moyenne des collisions qui ont lieu avant la sortie : 1/d − L·e^(−dL) / (1 − e^(−dL)).
    expect(Math.abs(sum / (N - through) - (2 - (2 * Math.exp(-1)) / (1 - Math.exp(-1))))).toBeLessThan(0.02);
  });

  it('un rayon qui part de l’intérieur entre à son origine, et un objet devant raccourcit le trajet', () => {
    const o = medium(false).objects[0], inside: Ray = { origin: Vec3.zero, direction: new Vec3(0, 0, 1) };
    expect(volumeSpan(o, inside, 0.001, Infinity)).toEqual({ enter: 0.001, exit: 1 });
    expect(volumeSpan(o, ray, 0.001, 1.2)).toEqual({ enter: 1, exit: 1.2 });
    expect(volumeSpan(o, ray, 0.001, 0.9)).toBeNull();
  });

  it('sans générateur, un volume est transparent : les rayons des coulisses le traversent', () => {
    expect(hitWorld(medium(true, 100), ray, 0.001, Infinity)).toBeNull();
    expect(hitWorld(medium(true, 100), ray, 0.001, Infinity, new Rng(1))).not.toBeNull();
  });
});
