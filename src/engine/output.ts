/** write_color du livre (chapitre 9.5) : moyenne, gamma 2, clamp [0, 0.999], ×256. */
export function linearToGamma(x: number): number {
  return x > 0 ? Math.sqrt(x) : 0;
}

export function toByte(x: number, gamma = true): number {
  const c = Math.min(Math.max(gamma ? linearToGamma(x) : x, 0), 0.999);
  return Math.trunc(256 * c);
}

/** Convertit un buffer d'accumulation (somme de `samples` samples) en RGBA 8 bits. */
export function accumToRgba(
  accum: ArrayLike<number>,
  pixels: number,
  samples: number,
  out?: Uint8ClampedArray,
  gamma = true,
): Uint8ClampedArray {
  const rgba = out ?? new Uint8ClampedArray(pixels * 4);
  const inv = 1 / Math.max(1, samples);
  for (let p = 0; p < pixels; p++) {
    rgba[4 * p] = toByte(accum[3 * p] * inv, gamma);
    rgba[4 * p + 1] = toByte(accum[3 * p + 1] * inv, gamma);
    rgba[4 * p + 2] = toByte(accum[3 * p + 2] * inv, gamma);
    rgba[4 * p + 3] = 255;
  }
  return rgba;
}
