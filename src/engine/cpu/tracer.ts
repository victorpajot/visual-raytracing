/**
 * Moteur de référence : le raytracer du livre, porté ligne à ligne en TypeScript.
 *
 * Seule différence de structure avec le C++ : ray_color est écrit en boucle plutôt qu'en
 * récursion, pour être strictement identique au shader WGSL (qui ne peut pas récurser).
 * Les deux formes donnent le même résultat : on multiplie l'atténuation au fil des rebonds
 * au lieu de la multiplier en remontant la pile.
 *
 * Chaque sample (pixel i, j, sample s) a son propre PRNG, dont la graine ne dépend que de
 * (graine globale, pixel, sample). On peut donc rejouer n'importe quel sample isolément :
 * c'est ce que fait l'inspecteur de pixel.
 */
import { Rng, sampleSeed } from '../rng';
import {
  dot,
  randomInUnitDisk,
  randomUnitVector,
  reflect,
  refract,
  unitVector,
  Vec3,
  type Color,
  type Point3,
} from '../vec3';
import { diffuse, type DiffuseVariant } from '../closures';
import { cameraGeometry, type CameraGeometry } from '../camera';
import type { Material, Scene } from '../scene';

export interface Ray {
  origin: Point3;
  direction: Vec3;
}

export function rayAt(r: Ray, t: number): Point3 {
  return r.origin.add(r.direction.scale(t));
}

export interface HitRecord {
  p: Point3;
  normal: Vec3;
  t: number;
  frontFace: boolean;
  primIndex: number;
}

/** Sphère compilée pour le rendu : centre en Vec3 et matériau résolu. */
interface CompiledSphere {
  center: Point3;
  radius: number;
  material: Material;
}

export interface CompiledScene {
  scene: Scene;
  camera: CameraGeometry;
  spheres: CompiledSphere[];
}

export function compileScene(scene: Scene): CompiledScene {
  return {
    scene,
    camera: cameraGeometry(scene.camera),
    spheres: scene.prims.map((p) => {
      const material = scene.materials[p['material:binding']];
      if (!material) throw new Error(`Matériau introuvable : ${p['material:binding']} (${p.path})`);
      return { center: Vec3.fromArray(p['xformOp:translate']), radius: p.radius, material };
    }),
  };
}

/** sphere::hit (chapitre 6), forme simplifiée avec h = b/-2. */
function hitSphere(s: CompiledSphere, r: Ray, tMin: number, tMax: number): { t: number } | null {
  const oc = s.center.sub(r.origin);
  const a = r.direction.lengthSquared();
  const h = dot(r.direction, oc);
  const c = oc.lengthSquared() - s.radius * s.radius;
  const discriminant = h * h - a * c;
  if (discriminant < 0) return null;
  const sqrtd = Math.sqrt(discriminant);

  // La racine la plus proche dans l'intervalle ouvert (tMin, tMax).
  let root = (h - sqrtd) / a;
  if (root <= tMin || tMax <= root) {
    root = (h + sqrtd) / a;
    if (root <= tMin || tMax <= root) return null;
  }
  return { t: root };
}

/** hittable_list::hit : le hit le plus proche gagne. */
export function hitWorld(cs: CompiledScene, r: Ray, tMin: number, tMax: number): HitRecord | null {
  let closest = tMax;
  let best = -1;
  for (let i = 0; i < cs.spheres.length; i++) {
    const h = hitSphere(cs.spheres[i], r, tMin, closest);
    if (h) {
      closest = h.t;
      best = i;
    }
  }
  if (best < 0) return null;
  const s = cs.spheres[best];
  const p = rayAt(r, closest);
  const outwardNormal = p.sub(s.center).div(s.radius);
  const frontFace = dot(r.direction, outwardNormal) < 0;
  return { p, normal: frontFace ? outwardNormal : outwardNormal.neg(), t: closest, frontFace, primIndex: best };
}

/** Approximation de Schlick pour la réflectance (chapitre 11.4). */
export function reflectance(cosine: number, refractionIndex: number): number {
  let r0 = (1 - refractionIndex) / (1 + refractionIndex);
  r0 = r0 * r0;
  return r0 + (1 - r0) * Math.pow(1 - cosine, 5);
}

export interface Scatter {
  attenuation: Color;
  scattered: Ray;
}

/**
 * material::scatter pour les trois matériaux du tome 1. null = rayon absorbé.
 * Le diffus passe par la closure `diffuse` (closures.ts), avec la variante de la scène :
 * hémisphère (chapitre 9.1) ou Lambert (chapitre 9.4, le défaut).
 */
export function scatter(m: Material, rIn: Ray, rec: HitRecord, rng: Rng, diffuseVariant: DiffuseVariant = 'lambert'): Scatter | null {
  switch (m.type) {
    case 'lambertian': {
      const s = diffuse.sample(rIn.direction, rec.normal, rng, { reflectance: Vec3.fromArray(m.albedo), variant: diffuseVariant });
      return s && { attenuation: s.weight, scattered: { origin: rec.p, direction: s.direction } };
    }
    case 'metal': {
      let reflected = reflect(rIn.direction, rec.normal);
      reflected = unitVector(reflected).add(randomUnitVector(rng).scale(m.fuzz));
      const scattered = { origin: rec.p, direction: reflected };
      if (dot(scattered.direction, rec.normal) <= 0) return null;
      return { attenuation: Vec3.fromArray(m.albedo), scattered };
    }
    case 'dielectric': {
      const ri = rec.frontFace ? 1 / m.refractionIndex : m.refractionIndex;
      const unitDirection = unitVector(rIn.direction);
      const cosTheta = Math.min(dot(unitDirection.neg(), rec.normal), 1);
      const sinTheta = Math.sqrt(1 - cosTheta * cosTheta);
      const cannotRefract = ri * sinTheta > 1;
      const direction =
        cannotRefract || reflectance(cosTheta, ri) > rng.random()
          ? reflect(unitDirection, rec.normal)
          : refract(unitDirection, rec.normal, ri);
      return { attenuation: new Vec3(1, 1, 1), scattered: { origin: rec.p, direction } };
    }
  }
}

/** Couleur du fond : dégradé blanc → bleu ciel selon la composante y (chapitre 4). */
export function background(r: Ray): Color {
  const unitDirection = unitVector(r.direction);
  const a = 0.5 * (unitDirection.y + 1);
  return new Vec3(1, 1, 1).scale(1 - a).add(new Vec3(0.5, 0.7, 1).scale(a));
}

/** Un segment de chemin, enregistré pour l'inspecteur de pixel et la vue coulisses. */
export interface PathVertex {
  origin: Point3;
  direction: Vec3;
  /** Hit éventuel ; null = le rayon part dans le fond. */
  hit: { t: number; p: Point3; normal: Vec3; frontFace: boolean; primIndex: number } | null;
  /** Atténuation cumulée avant ce segment. */
  throughput: Color;
  /** Issue : rebond, fond atteint, absorbé par le matériau, ou profondeur max atteinte. */
  event: 'scatter' | 'background' | 'absorbed' | 'maxDepth';
}

export interface SampleResult {
  color: Color;
  path?: PathVertex[];
  randomCalls: number;
}

/** Couleur « à plat » d'un matériau (chapitre 5 : la sphère est simplement rouge). */
function flatColor(m: Material): Color {
  return m.type === 'dielectric' ? new Vec3(1, 1, 1) : Vec3.fromArray(m.albedo);
}

/** Intégrateurs des premiers chapitres : un seul rayon, pas de rebond. */
function directColor(cs: CompiledScene, r: Ray, path?: PathVertex[]): Color {
  const integrator = cs.scene.render.integrator;
  const rec = integrator === 'background' ? null : hitWorld(cs, r, cs.scene.render.tMin, Infinity);
  const one = new Vec3(1, 1, 1);
  if (!rec) {
    path?.push({ origin: r.origin, direction: r.direction, hit: null, throughput: one, event: 'background' });
    return background(r);
  }
  path?.push({
    origin: r.origin,
    direction: r.direction,
    hit: { t: rec.t, p: rec.p, normal: rec.normal, frontFace: rec.frontFace, primIndex: rec.primIndex },
    throughput: one,
    event: 'absorbed',
  });
  if (integrator === 'normals') return rec.normal.add(one).scale(0.5);
  return flatColor(cs.spheres[rec.primIndex].material);
}

/** ray_color en boucle. */
export function rayColor(cs: CompiledScene, r0: Ray, maxDepth: number, rng: Rng, path?: PathVertex[]): Color {
  const integrator = cs.scene.render.integrator ?? 'path';
  if (integrator !== 'path') return directColor(cs, r0, path);
  const tMin = cs.scene.render.tMin;
  let r = r0;
  let throughput = new Vec3(1, 1, 1);
  for (let depth = maxDepth; depth > 0; depth--) {
    const rec = hitWorld(cs, r, tMin, Infinity);
    if (!rec) {
      path?.push({ origin: r.origin, direction: r.direction, hit: null, throughput, event: 'background' });
      return throughput.mul(background(r));
    }
    const s = scatter(cs.spheres[rec.primIndex].material, r, rec, rng, cs.scene.render.diffuse ?? 'lambert');
    path?.push({
      origin: r.origin,
      direction: r.direction,
      hit: { t: rec.t, p: rec.p, normal: rec.normal, frontFace: rec.frontFace, primIndex: rec.primIndex },
      throughput,
      event: s ? (depth === 1 ? 'maxDepth' : 'scatter') : 'absorbed',
    });
    if (!s) return Vec3.zero;
    throughput = throughput.mul(s.attenuation);
    r = s.scattered;
  }
  return Vec3.zero;
}

/** camera::get_ray : un rayon jitteré dans le pixel, origine sur le disque de défocus. */
export function getRay(cam: CameraGeometry, i: number, j: number, rng: Rng, jitter = true): Ray {
  // Avant le chapitre 8 (antialiasing), le rayon passe par le centre du pixel, sans tirage.
  const ox = jitter ? rng.random() - 0.5 : 0;
  const oy = jitter ? rng.random() - 0.5 : 0;
  const pixelSample = cam.pixel00.add(cam.pixelDeltaU.scale(i + ox)).add(cam.pixelDeltaV.scale(j + oy));
  let origin = cam.center;
  if (cam.defocusAngle > 0) {
    const p = randomInUnitDisk(rng);
    origin = cam.center.add(cam.defocusDiskU.scale(p.x)).add(cam.defocusDiskV.scale(p.y));
  }
  return { origin, direction: pixelSample.sub(origin) };
}

/** Un sample complet du pixel (i, j). Rejouable : ne dépend que de (graine, pixel, sample). */
export function traceSample(cs: CompiledScene, i: number, j: number, sample: number, recordPath = false): SampleResult {
  const { render } = cs.scene;
  const rng = new Rng(sampleSeed(render.seed, j * cs.camera.imageWidth + i, sample));
  if (render.integrator === 'gradient') {
    // Chapitre 2 : pas encore de rayon, la couleur dépend seulement de la position du pixel.
    const { imageWidth: w, imageHeight: h } = cs.camera;
    return { color: new Vec3(i / Math.max(1, w - 1), j / Math.max(1, h - 1), 0), path: recordPath ? [] : undefined, randomCalls: 0 };
  }
  if (render.integrator === 'random') {
    // Variation de l'étape 1 : trois nombres au hasard, tirés avec le générateur du sample.
    const c = new Vec3(rng.random(), rng.random(), rng.random());
    return { color: c, path: recordPath ? [] : undefined, randomCalls: rng.count };
  }
  const path = recordPath ? [] : undefined;
  const r = getRay(cs.camera, i, j, rng, render.jitter ?? true);
  const color = rayColor(cs, r, render.maxDepth, rng, path);
  return { color, path, randomCalls: rng.count };
}

/**
 * Accumule les samples [sampleStart, sampleEnd) sur un rectangle de pixels.
 * `accum` est un buffer RGB float linéaire de la taille de l'image entière (somme, pas moyenne).
 */
export function renderRect(
  cs: CompiledScene,
  accum: Float32Array | Float64Array,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  sampleStart: number,
  sampleEnd: number,
): void {
  const width = cs.camera.imageWidth;
  for (let j = y0; j < y1; j++) {
    for (let i = x0; i < x1; i++) {
      let r = 0,
        g = 0,
        b = 0;
      for (let s = sampleStart; s < sampleEnd; s++) {
        const c = traceSample(cs, i, j, s).color;
        r += c.x;
        g += c.y;
        b += c.z;
      }
      const k = 3 * (j * width + i);
      accum[k] += r;
      accum[k + 1] += g;
      accum[k + 2] += b;
    }
  }
}
