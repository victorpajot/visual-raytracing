/**
 * Étape 9 : la part de lumière reflétée selon l'angle, exacte (Fresnel, lumière non polarisée) et
 * approchée par le livre (Schlick, engine/closures.ts), pour comparer les deux dans les schémas.
 */
import { reflectance } from '../../engine/closures';

/** Le livre : réflexion totale au-delà de l'angle critique, sinon Schlick sur le cosinus d'arrivée. */
export function bookReflectance(cos: number, ratio: number): number {
  const sin = Math.sqrt(Math.max(0, 1 - cos * cos));
  return ratio * sin > 1 ? 1 : reflectance(cos, ratio);
}

/** Les équations de Fresnel ; `ratio` = indice d'arrivée / indice de sortie. */
export function exactReflectance(cos: number, ratio: number): number {
  const sinT = ratio * Math.sqrt(Math.max(0, 1 - cos * cos));
  if (sinT >= 1) return 1;
  const cosT = Math.sqrt(1 - sinT * sinT);
  const rs = (ratio * cos - cosT) / (ratio * cos + cosT);
  const rp = (cos - ratio * cosT) / (cos + ratio * cosT);
  return (rs * rs + rp * rp) / 2;
}
