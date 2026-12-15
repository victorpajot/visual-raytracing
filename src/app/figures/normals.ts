/**
 * Étape 4, cas pratiques : pour le pixel choisi, le point touché, sa normale et sa couleur,
 * puis « la plus proche gagne » entre la sphère et le sol. Mêmes noms que dans
 * python/etapes/04_normales.py (hit_sphere, normal_at, normal_color). Partagé par le pas à pas
 * (NormalCase) et les petits schémas de chaque ligne (NormalStepFigure, PaintStepFigure).
 */
import type { ParamValues } from '../../steps/types';
import type { Scene } from '../../engine/scene';
import { step } from '../../steps/04-normales/index';
import { add, dot, mul, rayPixel, sub, type RayPixelCalc, type V } from './rayPixel';
import { SPHERE_RADIUS, SPHERE_Z } from './sphereHit';

/** Le sol du livre, à l'échelle de l'étape 3 (× 10) : une sphère énorme posée juste sous la première. */
export const GROUND_CENTER: V = [0, -1005, SPHERE_Z];
export const GROUND_RADIUS = 1000;

/** Le test d'une sphère, écrit avec h = d·oc (le −b/2 du chapitre 6). */
export interface SphereTest {
  center: V;
  radius: number;
  oc: V;
  a: number;
  h: number;
  c: number;
  /** h² − a·c : le discriminant divisé par 4, même signe. */
  disc: number;
  sqrtd: number;
  /** Les deux solutions (entrée, sortie), s'il y en a. */
  roots: number[];
  /** Le plus petit t dans (tMin, tMax), ou null si le rayon rate. */
  t: number | null;
}

export function testSphere(center: V, radius: number, eye: V, dir: V, tMin: number, tMax: number): SphereTest {
  const oc = sub(center, eye);
  const a = dot(dir, dir);
  const h = dot(dir, oc);
  const c = dot(oc, oc) - radius * radius;
  const disc = h * h - a * c;
  const sqrtd = disc >= 0 ? Math.sqrt(disc) : NaN;
  const roots = disc >= 0 ? [(h - sqrtd) / a, (h + sqrtd) / a] : [];
  let t: number | null = null;
  for (const r of roots) {
    if (r > tMin && r < tMax) {
      t = r;
      break;
    }
  }
  return { center, radius, oc, a, h, c, disc, sqrtd, roots, t };
}

/** Le résultat d'un rayon (œil, direction) dans la scène de l'étape 4 : la sphère, le sol, le plus proche gagne. */
export interface HitCalc {
  sphere: SphereTest;
  ground: SphereTest;
  /** 0 = la sphère, 1 = le sol, −1 = rien (le fond). */
  winner: -1 | 0 | 1;
  /** Le plus petit t positif parmi les objets touchés. */
  t: number | null;
  /** Le point touché P = eye + t·direction. */
  p: V | null;
  /** P − center, de longueur radius. */
  pc: V | null;
  /** La normale, de longueur 1 (vers l'extérieur ; retournée si le rayon arrive de l'intérieur). */
  normal: V | null;
  frontFace: boolean;
  /** (normal + 1) / 2, ou la couleur du fond si rien n'est touché. */
  color: V;
}

export interface NormalCalc extends HitCalc {
  ray: RayPixelCalc;
}

/** Un rayon quelconque (œil, direction) contre la sphère et le sol ; `background` = la couleur du fond pour ce rayon. */
export function hitRay(values: ParamValues, eye: V, dir: V, background: V): HitCalc {
  const center: V = [0, Number(values.sphereY ?? 0), Number(values.sphereZ ?? SPHERE_Z)];
  const sphere = testSphere(center, SPHERE_RADIUS, eye, dir, 0, Infinity);
  const ground = testSphere(GROUND_CENTER, GROUND_RADIUS, eye, dir, 0, Infinity);
  // Le plus proche gagne : le plus petit t positif (le livre resserre tMax à chaque objet touché, même résultat).
  const winner: -1 | 0 | 1 =
    sphere.t !== null && (ground.t === null || sphere.t <= ground.t) ? 0 : ground.t !== null ? 1 : -1;
  const hit = winner === 1 ? ground : winner === 0 ? sphere : null;
  if (!hit || hit.t === null) {
    return { sphere, ground, winner, t: null, p: null, pc: null, normal: null, frontFace: true, color: background };
  }
  const t = hit.t;
  const p = add(eye, mul(dir, t));
  const pc = sub(p, hit.center);
  const outward = mul(pc, 1 / hit.radius);
  const frontFace = dot(dir, outward) < 0;
  const normal = frontFace ? outward : mul(outward, -1);
  const color: V = [(normal[0] + 1) / 2, (normal[1] + 1) / 2, (normal[2] + 1) / 2];
  return { sphere, ground, winner, t, p, pc, normal, frontFace, color };
}

/** Le calcul complet pour le pixel (i, j) : la sphère seule (cas 1 et 2), puis avec le sol (cas 3). */
export function normalHit(values: ParamValues, pick: { i: number; j: number }): NormalCalc {
  const ray = rayPixel(values, pick);
  return { ray, ...hitRay(values, ray.eye, ray.dir, ray.color) };
}

/** La couleur d'une normale, (n + 1) / 2 : la passe de normales. */
export const normalColor = (nrm: V): V => [(nrm[0] + 1) / 2, (nrm[1] + 1) / 2, (nrm[2] + 1) / 2];

/** La scène du moteur pour ces réglages : la scène de l'étape 4 (normales peintes), celle que rend l'onglet Rendu. */
export function sceneOf(values: ParamValues): Scene {
  return step.scene(values);
}
