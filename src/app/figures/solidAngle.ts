/** L'angle solide, dessiné : une surface projetée sur la sphère de rayon 1 centrée sur le point qui la regarde. */
import { add, dot, mul, sub, type V } from './rayPixel';
import { crossV } from './vecScene';

export const unitV = (a: V): V => mul(a, 1 / Math.hypot(...a));

/** L'angle solide d'un triangle vu de P, en stéradians (Van Oosterom et Strackee, 1983). */
function triangle(a: V, b: V, c: V): number {
  return 2 * Math.atan2(Math.abs(dot(a, crossV(b, c))), 1 + dot(a, b) + dot(b, c) + dot(c, a));
}
/** L'angle solide exact d'un quad vu de P : deux triangles. */
export function quadSolidAngle(P: V, q: V[]): number {
  const [a, b, c, d] = q.map((x) => unitV(sub(x, P)));
  return triangle(a, b, c) + triangle(a, c, d);
}
/** Le contour du quad ramené sur une sphère de rayon R autour de P. */
export function projected(P: V, q: V[], R: number, cut = 8): V[] {
  return q.flatMap((a, k) => Array.from({ length: cut }, (_, s) => add(P, mul(unitV(sub(add(a, mul(sub(q[(k + 1) % 4], a), s / cut)), P)), R))));
}
/** Les coins de la lampe de la Cornell box (cornellBox, scenes/book2.ts), pour un facteur de taille. */
export function lampCorners(size = 1): V[] {
  const w = 65 * size, d = 52.5 * size;
  return [[278 - w, 554, 279.5 - d], [278 + w, 554, 279.5 - d], [278 + w, 554, 279.5 + d], [278 - w, 554, 279.5 + d]];
}
