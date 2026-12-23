/**
 * Choisir une direction, et dire avec quelle densité on l'a choisie (tome 3, chapitres 6 à 12).
 *
 * Un moteur a le droit d'envoyer ses rebonds où il veut, à une condition : diviser ce que chacun rapporte par la
 * densité de probabilité (la pdf) de la direction tirée. Ici, les outils, sans la scène : une direction en cosinus
 * à partir de deux nombres, le repère qui l'oriente, et la densité d'une direction tirée vers un quad ou une
 * sphère. L'intégrateur s'en sert dans cpu/tracer.ts (`steer`) ; le même code, en WGSL, est dans pathtracer.wgsl.
 */
import type { Rng } from './rng';
import { Vec3, cross, dot, randomUnitVector, unitVector, type Point3 } from './vec3';

/** Trois axes de longueur 1, perpendiculaires entre eux ; `w` suit la direction donnée (la classe onb du livre, chapitre 8). */
export interface Onb {
  u: Vec3;
  v: Vec3;
  w: Vec3;
}

export function onb(n: Vec3): Onb {
  const w = unitVector(n);
  // N'importe quel axe qui n'est pas aligné sur w fait l'affaire.
  const a = Math.abs(w.x) > 0.9 ? new Vec3(0, 1, 0) : new Vec3(1, 0, 0);
  const v = unitVector(cross(w, a));
  return { u: cross(w, v), v, w };
}

/** onb::transform : des coordonnées dans ce repère vers un vecteur de la scène. */
export const fromOnb = (b: Onb, p: Vec3): Vec3 => b.u.scale(p.x).add(b.v.scale(p.y)).add(b.w.scale(p.z));

/** random_cosine_direction (chapitre 7) : deux nombres au hasard, une direction autour de z, en cosinus. */
export function cosineDirection(r1: number, r2: number): Vec3 {
  const phi = 2 * Math.PI * r1;
  const radius = Math.sqrt(r2);
  return new Vec3(Math.cos(phi) * radius, Math.sin(phi) * radius, Math.sqrt(1 - r2));
}

/** Uniforme dans l'hémisphère autour de z (chapitre 7) : même écriture, la hauteur est tirée directement. */
export function hemisphereDirection(r1: number, r2: number): Vec3 {
  const phi = 2 * Math.PI * r1;
  const radius = 2 * Math.sqrt(r2 * (1 - r2));
  return new Vec3(Math.cos(phi) * radius, Math.sin(phi) * radius, 1 - r2);
}

/** L'hémisphère uniforme par rejet (tome 1, chapitre 9.1), que le chapitre 6 reprend. */
export function randomHemisphere(rng: Rng, n: Vec3): Vec3 {
  const v = randomUnitVector(rng);
  return dot(v, n) > 0 ? v : v.neg();
}

/** Le cosinus de l'angle au bord d'une sphère, vue d'un point à cette distance (chapitre 12). */
export const cosThetaMax = (radius: number, distanceSquared: number): number => Math.sqrt(Math.max(0, 1 - (radius * radius) / distanceSquared));

/** random_to_sphere (chapitre 12) : une direction dans le cône autour de z qui contient toute la sphère. */
export function coneDirection(r1: number, r2: number, cosMax: number): Vec3 {
  const phi = 2 * Math.PI * r1;
  const z = 1 + r2 * (cosMax - 1);
  const radius = Math.sqrt(Math.max(0, 1 - z * z));
  return new Vec3(Math.cos(phi) * radius, Math.sin(phi) * radius, z);
}

/** L'angle solide d'une sphère, en stéradians. */
export const sphereSolidAngle = (cosMax: number): number => 2 * Math.PI * (1 - cosMax);

/** Vers quoi l'on tire : un quad (une lampe) ou une sphère. */
export type Target =
  | { index: number; kind: 'quad'; Q: Point3; u: Vec3; v: Vec3; normal: Vec3; area: number }
  | { index: number; kind: 'sphere'; center: Point3; radius: number };

/** Un point au hasard sur le quad, ou une direction au hasard dans le cône de la sphère, vus depuis `p` (hittable::random). */
export function towards(target: Target, p: Point3, rng: Rng): Vec3 {
  const r1 = rng.random(), r2 = rng.random();
  if (target.kind === 'quad') return target.Q.add(target.u.scale(r1)).add(target.v.scale(r2)).sub(p);
  const axis = target.center.sub(p);
  return fromOnb(onb(axis), coneDirection(r1, r2, cosThetaMax(target.radius, axis.lengthSquared())));
}

/**
 * hittable::pdf_value : la densité, par stéradian, avec laquelle `towards` tire cette direction. `t` est l'endroit où
 * elle touche la cible (null = elle passe à côté, et la densité vaut 0).
 */
export function targetPdf(target: Target, p: Point3, direction: Vec3, t: number | null): number {
  if (t === null) return 0;
  if (target.kind === 'sphere') return 1 / sphereSolidAngle(cosThetaMax(target.radius, target.center.sub(p).lengthSquared()));
  const lengthSquared = direction.lengthSquared();
  const distanceSquared = t * t * lengthSquared;
  const cosine = Math.abs(dot(direction, target.normal)) / Math.sqrt(lengthSquared);
  return distanceSquared / (cosine * target.area);
}

/** Les cellules d'un tirage stratifié : √N par côté (chapitre 2). */
export const strataOf = (samples: number): number => Math.max(1, Math.floor(Math.sqrt(samples)));

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}
/**
 * L'ordre de visite des cellules. Le livre les prend ligne par ligne ; le rendu progressif de l'app les disperse (un
 * pas fixe, premier avec le nombre de cellules), pour qu'une image arrêtée en route ne soit pas décalée vers le haut.
 */
export function strataStride(n: number): number {
  const cells = n * n;
  let k = Math.max(1, Math.floor(cells * 0.618));
  while (gcd(k, cells) !== 1) k++;
  return k;
}
