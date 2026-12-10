/**
 * vec3 du livre (chapitre 3). Classe immuable volontairement proche du C++ :
 * le moteur de référence doit se lire comme le livre, pas comme du code optimisé.
 */
import type { Rng } from './rng';

export class Vec3 {
  constructor(
    readonly x: number,
    readonly y: number,
    readonly z: number,
  ) {}

  static readonly zero = new Vec3(0, 0, 0);

  neg(): Vec3 {
    return new Vec3(-this.x, -this.y, -this.z);
  }
  add(v: Vec3): Vec3 {
    return new Vec3(this.x + v.x, this.y + v.y, this.z + v.z);
  }
  sub(v: Vec3): Vec3 {
    return new Vec3(this.x - v.x, this.y - v.y, this.z - v.z);
  }
  /** Produit composante par composante (couleur × atténuation). */
  mul(v: Vec3): Vec3 {
    return new Vec3(this.x * v.x, this.y * v.y, this.z * v.z);
  }
  scale(t: number): Vec3 {
    return new Vec3(this.x * t, this.y * t, this.z * t);
  }
  div(t: number): Vec3 {
    return this.scale(1 / t);
  }
  lengthSquared(): number {
    return this.x * this.x + this.y * this.y + this.z * this.z;
  }
  length(): number {
    return Math.sqrt(this.lengthSquared());
  }
  /** Vrai si le vecteur est proche de zéro dans toutes les directions. */
  nearZero(): boolean {
    const s = 1e-8;
    return Math.abs(this.x) < s && Math.abs(this.y) < s && Math.abs(this.z) < s;
  }
  toArray(): [number, number, number] {
    return [this.x, this.y, this.z];
  }

  static fromArray(a: readonly number[]): Vec3 {
    return new Vec3(a[0], a[1], a[2]);
  }
  static random(rng: Rng, min = 0, max = 1): Vec3 {
    return new Vec3(rng.range(min, max), rng.range(min, max), rng.range(min, max));
  }
}

export type Color = Vec3;
export type Point3 = Vec3;

export function dot(u: Vec3, v: Vec3): number {
  return u.x * v.x + u.y * v.y + u.z * v.z;
}

export function cross(u: Vec3, v: Vec3): Vec3 {
  return new Vec3(u.y * v.z - u.z * v.y, u.z * v.x - u.x * v.z, u.x * v.y - u.y * v.x);
}

export function unitVector(v: Vec3): Vec3 {
  return v.div(v.length());
}

/** Point uniforme dans le disque unité (rejet), pour le défocus. */
export function randomInUnitDisk(rng: Rng): Vec3 {
  for (;;) {
    const p = new Vec3(rng.range(-1, 1), rng.range(-1, 1), 0);
    if (p.lengthSquared() < 1) return p;
  }
}

/** Direction uniforme sur la sphère unité (rejet), version 4.0.2 du livre. */
export function randomUnitVector(rng: Rng): Vec3 {
  for (;;) {
    const p = Vec3.random(rng, -1, 1);
    const lensq = p.lengthSquared();
    if (1e-160 < lensq && lensq <= 1) return p.div(Math.sqrt(lensq));
  }
}

export function reflect(v: Vec3, n: Vec3): Vec3 {
  return v.sub(n.scale(2 * dot(v, n)));
}

export function refract(uv: Vec3, n: Vec3, etaiOverEtat: number): Vec3 {
  const cosTheta = Math.min(dot(uv.neg(), n), 1);
  const rOutPerp = uv.add(n.scale(cosTheta)).scale(etaiOverEtat);
  const rOutParallel = n.scale(-Math.sqrt(Math.abs(1 - rOutPerp.lengthSquared())));
  return rOutPerp.add(rOutParallel);
}
