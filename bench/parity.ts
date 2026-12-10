/**
 * Comparaison de deux images accumulées (même scène, même graine).
 *
 * Le CPU calcule en float64 et le GPU en float32 : quelques chemins divergent (un tirage
 * de rejet accepté d'un côté et refusé de l'autre, un rayon rasant qui touche ou non),
 * et ces chemins changent un peu la couleur du pixel. On mesure donc des statistiques,
 * pas une égalité bit à bit.
 */
import { toByte } from '../src/engine/output';

export interface ParityReport {
  pixels: number;
  /** Écart moyen absolu en niveaux 8 bits (après gamma), sur les 3 canaux. */
  meanAbsDiff8: number;
  /** Écart maximal en niveaux 8 bits. */
  maxAbsDiff8: number;
  /** Part des pixels identiques au niveau 8 bits près (écart ≤ 1). */
  within1: number;
  /** Part des pixels avec un écart > 8 niveaux sur au moins un canal. */
  over8: number;
  /** Écart des moyennes linéaires sur toute l'image (biais global), par canal. */
  meanBias: [number, number, number];
  /** PSNR en dB sur l'image 8 bits. */
  psnr: number;
  diffRgba: Uint8ClampedArray;
}

export function compareImages(a: Float32Array, b: Float32Array, w: number, h: number, spp: number): ParityReport {
  const n = w * h;
  const inv = 1 / spp;
  let sumAbs = 0,
    maxAbs = 0,
    within1 = 0,
    over8 = 0,
    se = 0;
  const bias: [number, number, number] = [0, 0, 0];
  const diffRgba = new Uint8ClampedArray(n * 4);
  for (let p = 0; p < n; p++) {
    let pixMax = 0;
    for (let c = 0; c < 3; c++) {
      const la = a[3 * p + c] * inv;
      const lb = b[3 * p + c] * inv;
      bias[c] += lb - la;
      const d = Math.abs(toByte(la) - toByte(lb));
      sumAbs += d;
      se += d * d;
      pixMax = Math.max(pixMax, d);
      diffRgba[4 * p + c] = d * 10;
    }
    diffRgba[4 * p + 3] = 255;
    maxAbs = Math.max(maxAbs, pixMax);
    if (pixMax <= 1) within1++;
    if (pixMax > 8) over8++;
  }
  const mse = se / (3 * n);
  return {
    pixels: n,
    meanAbsDiff8: sumAbs / (3 * n),
    maxAbsDiff8: maxAbs,
    within1: within1 / n,
    over8: over8 / n,
    meanBias: bias.map((x) => x / n) as [number, number, number],
    psnr: mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse),
    diffRgba,
  };
}
