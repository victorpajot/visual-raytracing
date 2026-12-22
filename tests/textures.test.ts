import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compileTexture, earthImage, sphereUv, texel } from '../src/engine/textures';
import { Vec3 } from '../src/engine/vec3';

describe('textures (tome 2, chapitre 4)', () => {
  it('la carte de l’app et celle de l’extrait Python sont la même image', () => {
    const img = earthImage();
    const file = readFileSync(new URL('../python/etapes/earth.ppm', import.meta.url));
    const bytes = file.subarray(file.length - img.width * img.height * 3);
    expect(file.subarray(0, 15).toString()).toBe('P6\n1024 512\n255\n'.slice(0, 15));
    let different = 0;
    img.pixels.forEach((c, k) => {
      if (c !== (bytes[3 * k] | (bytes[3 * k + 1] << 8) | (bytes[3 * k + 2] << 16))) different++;
    });
    expect(different).toBe(0);
  });

  it('place les points de la sphère comme le livre (tableau de get_sphere_uv)', () => {
    const uv = (x: number, y: number, z: number) => sphereUv(new Vec3(x, y, z));
    expect(uv(1, 0, 0)).toEqual({ u: 0.5, v: 0.5 });
    expect(uv(0, 1, 0).v).toBeCloseTo(1, 12);
    expect(uv(0, 0, 1)).toEqual({ u: 0.25, v: 0.5 });
    expect(uv(0, 0, -1)).toEqual({ u: 0.75, v: 0.5 });
    expect(uv(0, -1, 0).v).toBeCloseTo(0, 12);
    // (1, 1) reste dans l'image.
    expect(texel(earthImage(), 1, 0)).toEqual({ i: 1023, j: 511 });
  });

  it('le damier alterne aussi de part et d’autre de zéro', () => {
    const f = compileTexture({ type: 'checker', scale: 0.5, even: [1, 1, 1], odd: [0, 0, 0] });
    const at = (x: number) => f(0, 0, new Vec3(x, 0.1, 0.1)).x;
    expect([-0.7, -0.2, 0.2, 0.7, 1.2].map(at)).toEqual([1, 0, 1, 0, 1]);
  });
});
