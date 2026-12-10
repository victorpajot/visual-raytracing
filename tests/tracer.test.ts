import { describe, expect, it } from 'vitest';
import { compileScene, hitWorld, reflectance, traceSample } from '../src/engine/cpu/tracer';
import { sphere, type Scene } from '../src/engine/scene';
import { Vec3 } from '../src/engine/vec3';
import { finalScene } from '../src/scenes/final';

function oneSphere(): Scene {
  return {
    camera: {
      aspectRatio: 16 / 9,
      imageWidth: 32,
      vfov: 90,
      lookfrom: [0, 0, 0],
      lookat: [0, 0, -1],
      vup: [0, 1, 0],
      defocusAngle: 0,
      focusDist: 1,
    },
    render: { samplesPerPixel: 4, maxDepth: 10, seed: 3, tMin: 0.001 },
    materials: { '/World/Looks/red': { type: 'lambertian', albedo: [0.5, 0.5, 0.5] } },
    prims: [sphere('/World/s', [0, 0, -1], 0.5, '/World/Looks/red')],
  };
}

describe('intersection rayon / sphère', () => {
  const cs = compileScene(oneSphere());

  it('touche la sphère de face à t = 0.5', () => {
    const h = hitWorld(cs, { origin: Vec3.zero, direction: new Vec3(0, 0, -1) }, 0.001, Infinity);
    expect(h?.t).toBeCloseTo(0.5);
    expect(h?.frontFace).toBe(true);
    expect(h?.normal.z).toBeCloseTo(1);
  });

  it('rate la sphère quand le rayon passe à côté', () => {
    expect(hitWorld(cs, { origin: Vec3.zero, direction: new Vec3(1, 0, -1) }, 0.001, Infinity)).toBeNull();
  });

  it('touche la face arrière depuis l’intérieur', () => {
    const h = hitWorld(cs, { origin: new Vec3(0, 0, -1), direction: new Vec3(0, 0, -1) }, 0.001, Infinity);
    expect(h?.t).toBeCloseTo(0.5);
    expect(h?.frontFace).toBe(false);
  });
});

describe('Schlick', () => {
  it('donne r0 = 4 % en incidence normale pour IOR 1.5', () => {
    expect(reflectance(1, 1.5)).toBeCloseTo(0.04);
    expect(reflectance(0, 1.5)).toBeCloseTo(1);
  });
});

describe('rejouabilité des samples', () => {
  it('un sample rejoué donne exactement la même couleur et le même chemin', () => {
    const cs = compileScene(finalScene({ imageWidth: 64, maxDepth: 20 }));
    const a = traceSample(cs, 30, 20, 7, true);
    const b = traceSample(cs, 30, 20, 7, true);
    expect(b.color).toEqual(a.color);
    expect(b.path).toEqual(a.path);
    expect(a.path!.length).toBeGreaterThan(0);
  });
});

describe('scène finale', () => {
  it('ressemble à celle du livre', () => {
    const s = finalScene();
    // 22 × 22 = 484 candidates, quelques-unes écartées près de (4, 0.2, 0), + sol + 3 grosses sphères
    expect(s.prims.length).toBeGreaterThan(470);
    expect(s.prims.length).toBeLessThanOrEqual(488);
    for (const p of s.prims) expect(s.materials[p['material:binding']]).toBeDefined();
    expect(s.camera.vfov).toBe(20);
  });
});

describe('chapitre 5 : sphère derrière la caméra', () => {
  it('reste visible tant que t négatif est accepté, disparaît avec t > 0', async () => {
    const { step } = await import('../src/steps/03-sphere/index');
    const center = (negativeT: boolean) => {
      const cs = compileScene(step.scene({ sphereZ: 1, sphereY: 0, negativeT, rayAngle: 0, width: 400, rays: 0 }));
      const { imageWidth: w, imageHeight: h } = cs.camera;
      return traceSample(cs, w / 2, Math.floor(h / 2), 0).color;
    };
    expect(center(true).toArray()).toEqual([1, 0, 0]);
    expect(center(false).x).toBeLessThan(1);
  });
});
