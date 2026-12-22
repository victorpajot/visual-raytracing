/**
 * Les textures du tome 2 (chapitre 4) : une couleur qui dépend de l'endroit touché. Une texture multiplie le
 * poids des lobes du matériau, comme une texture branchée sur la couleur d'un shader.
 *
 * Le WGSL (gpu/pathtracer.wgsl, bloc HAS_TEXTURE) garde un code miroir, tenu par les tests de parité.
 */
import { EARTH_HEIGHT, EARTH_PALETTE, EARTH_RUNS, EARTH_WIDTH } from './earth';
import { noiseValue } from './perlin';
import { Vec3, type Color, type Point3 } from './vec3';
import type { Texture } from './scene';

/** texture::value : la couleur au point p, de coordonnées (u, v) sur l'objet. */
export type TextureFn = (u: number, v: number, p: Point3) => Color;

export interface TextureImage {
  width: number;
  height: number;
  /** Les octets du fichier, ligne par ligne depuis le haut : 0xBBGGRR. */
  pixels: Uint32Array;
}

let earth: TextureImage | null = null;
/** La carte de la Terre, dépliée au premier usage. */
export function earthImage(): TextureImage {
  if (earth) return earth;
  const palette = EARTH_PALETTE.map(([r, g, b]) => r | (g << 8) | (b << 16));
  const pixels = new Uint32Array(EARTH_WIDTH * EARTH_HEIGHT);
  let at = 0;
  for (const [, letter, length] of EARTH_RUNS.matchAll(/([a-f])([0-9A-F]*)/g)) {
    const n = length ? parseInt(length, 16) : 1;
    pixels.fill(palette[letter.charCodeAt(0) - 97], at, (at += n));
  }
  return (earth = { width: EARTH_WIDTH, height: EARTH_HEIGHT, pixels });
}

/** Un canal du fichier, ramené en linéaire : le fichier est encodé avec le gamma 2 des leçons. */
export function toLinear(byte: number): number {
  const c = byte / 255;
  return c * c;
}

/** Le pixel de l'image sous (u, v) : u va de gauche à droite, v de bas en haut. */
export function texel(img: { width: number; height: number }, u: number, v: number): { i: number; j: number } {
  return {
    i: Math.min(img.width - 1, Math.floor(u * img.width)),
    j: Math.min(img.height - 1, Math.floor((1 - v) * img.height)),
  };
}

/** sphere::get_sphere_uv : n est la normale vers l'extérieur, donc le point sur une sphère de rayon 1. */
export function sphereUv(n: Vec3): { u: number; v: number } {
  const theta = Math.acos(Math.min(1, Math.max(-1, -n.y)));
  const phi = Math.atan2(-n.z, n.x) + Math.PI;
  return { u: phi / (2 * Math.PI), v: theta / Math.PI };
}

export function compileTexture(t: Texture): TextureFn {
  switch (t.type) {
    case 'checker': {
      const even = Vec3.fromArray(t.even), odd = Vec3.fromArray(t.odd), inv = 1 / t.scale;
      return (_u, _v, p) => ((Math.floor(inv * p.x) + Math.floor(inv * p.y) + Math.floor(inv * p.z)) % 2 === 0 ? even : odd);
    }
    case 'noise':
      return (_u, _v, p) => {
        const g = noiseValue(t.kind, t.scale, p);
        return new Vec3(g, g, g);
      };
    case 'image': {
      const img = earthImage();
      return (u, v) => {
        const { i, j } = texel(img, u, v);
        const c = img.pixels[j * img.width + i];
        return new Vec3(toLinear(c & 255), toLinear((c >> 8) & 255), toLinear((c >> 16) & 255));
      };
    }
  }
}
