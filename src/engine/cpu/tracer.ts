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
import { cross, dot, randomInUnitDisk, unitVector, Vec3, type Color, type Point3 } from '../vec3';
import {
  bindShader,
  defaultGlobals,
  flatten,
  sampleLobes,
  type Lobe,
  type ParamValues,
  type Shader,
  type ShadingOptions,
} from '../shaders';
import { cameraGeometry, type CameraGeometry } from '../camera';
import { buildBvh, hitBox, unionBox, type Aabb, type BvhNode } from '../bvh';
import { compileTexture, sphereUv, type TextureFn } from '../textures';
import { cosineDirection, fromOnb, onb, randomHemisphere, strataOf, strataStride, targetPdf, towards, type Target } from '../sampling';
import type { BoxPrim, Material, Prim, QuadPrim, QuadShape, Scene, Strategy } from '../scene';

export interface Ray {
  origin: Point3;
  direction: Vec3;
  /** L'instant du rayon (tome 2, chapitre 2) ; tous les rebonds d'un sample gardent celui du rayon de caméra. */
  time?: number;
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
  /** Les coordonnées de texture, calculées seulement quand le matériau en a une. */
  u?: number;
  v?: number;
}

/** Le matériau prêt à ombrer : son shader, les valeurs de ses paramètres, et l'arbre déjà aplati s'il ne dépend pas de l'impact. */
export interface CompiledMaterial {
  shader: Shader;
  params: ParamValues;
  /** Les lobes, aplatis une fois pour toutes quand le shader est uniforme ; null = exécuter le shader à chaque impact. */
  lobes: Lobe[] | null;
  /** La couleur « à plat » (chapitre 5) : la somme des poids des lobes, vus de face. */
  flat: Color;
  /** La texture qui multiplie le poids des lobes ; null = une couleur constante. */
  texture: TextureFn | null;
}

/** Ce que le quad garde en mémoire pour ne pas le recalculer à chaque rayon (quad::quad, chapitre 6). */
export interface CompiledQuad {
  Q: Point3;
  u: Vec3;
  v: Vec3;
  /** La normale du plan, et sa constante : les points P du plan vérifient n · P = D. */
  normal: Vec3;
  D: number;
  /** n / (n · n), avec n = u × v non normalisé : ce qui donne alpha et beta. */
  w: Vec3;
  shape: QuadShape;
}

/** Une boîte et sa transformation, prêtes à servir (rotate_y et translate, chapitre 8). */
export interface CompiledBox {
  min: Point3;
  max: Point3;
  cos: number;
  sin: number;
  translate: Vec3;
}

/** Un objet compilé pour le rendu : sa forme en Vec3 et son matériau résolu. */
export interface CompiledObject {
  /** Pour une sphère, son centre et son rayon ; pour une autre forme, ceux de la boule qui la contient (schémas). */
  center: Point3;
  /** Le déplacement entre l'instant 0 et l'instant 1 ; null = la sphère ne bouge pas. */
  motion: Vec3 | null;
  radius: number;
  /** Les données d'un quad ou d'une boîte ; les deux à null = une sphère. */
  quad: CompiledQuad | null;
  box: CompiledBox | null;
  /** La densité du milieu qui remplit l'objet ; 0 = une surface. */
  density: number;
  material: Material;
  shading: CompiledMaterial;
}

export function compileMaterial(m: Material, opts: ShadingOptions): CompiledMaterial {
  const { shader, params } = bindShader(m);
  const front = flatten(shader.surface(defaultGlobals(), params, opts));
  const flat = front.reduce((sum, l) => sum.add(l.weight), Vec3.zero);
  return { shader, params, lobes: shader.uniform ? front : null, flat, texture: 'texture' in m && m.texture ? compileTexture(m.texture) : null };
}

export interface CompiledScene {
  scene: Scene;
  camera: CameraGeometry;
  objects: CompiledObject[];
  /** L'arbre de boîtes, si la scène en demande un (render.accel). */
  bvh: BvhNode[] | null;
  /** Comment les surfaces mates choisissent leur rebond ; null = le tirage des tomes 1 et 2. */
  sampler: Sampler | null;
  /** Compteur de tests, posé par les schémas qui les comptent ; absent pendant un rendu. */
  stats?: { boxes: number; objects: number };
}

/** render.sampling, prêt à servir : les cibles sont résolues. */
export interface Sampler {
  strategy: Strategy;
  targets: Target[];
  /** La part des rayons envoyés vers les cibles. */
  share: number;
}

/** Une boîte sans épaisseur est élargie d'un rien (aabb::pad_to_minimums) : un quad parallèle aux axes en donne une. */
const MIN_THICKNESS = 0.0001;
function padded(b: Aabb): Aabb {
  const size = b.max.sub(b.min);
  const pad = new Vec3(...(size.toArray().map((s) => (s < MIN_THICKNESS ? MIN_THICKNESS / 2 : 0)) as [number, number, number]));
  return { min: b.min.sub(pad), max: b.max.add(pad) };
}

/** hittable::bounding_box. Un quad : ses quatre coins. Une sphère qui bouge : la boîte de tout son trajet entre les instants 0 et 1. */
export function primBox(p: Prim): Aabb {
  if (p.type === 'Quad') {
    const Q = Vec3.fromArray(p.corner), u = Vec3.fromArray(p.u), v = Vec3.fromArray(p.v);
    const at = (c: Point3): Aabb => ({ min: c, max: c });
    return padded([Q.add(u), Q.add(v), Q.add(u).add(v)].reduce((b, c) => unionBox(b, at(c)), at(Q)));
  }
  if (p.type === 'Box') {
    const b = compileBox(p);
    const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => toWorld(b, new Vec3((k & 1 ? b.max : b.min).x, (k & 2 ? b.max : b.min).y, (k & 4 ? b.max : b.min).z)));
    return padded(corners.map((c): Aabb => ({ min: c, max: c })).reduce(unionBox));
  }
  const r = new Vec3(p.radius, p.radius, p.radius);
  const at = (c: readonly number[]): Aabb => ({ min: Vec3.fromArray(c).sub(r), max: Vec3.fromArray(c).add(r) });
  const box = at(p['xformOp:translate']);
  const end = p['xformOp:translate:end'];
  return end ? unionBox(box, at(end)) : box;
}

export function compileQuad(p: QuadPrim): CompiledQuad {
  const u = Vec3.fromArray(p.u), v = Vec3.fromArray(p.v), Q = Vec3.fromArray(p.corner);
  const n = cross(u, v);
  const normal = unitVector(n);
  return { Q, u, v, normal, D: dot(normal, Q), w: n.div(dot(n, n)), shape: p.shape ?? 'quad' };
}

export function compileBox(p: BoxPrim): CompiledBox {
  const radians = ((p['xformOp:rotateY'] ?? 0) * Math.PI) / 180;
  return { min: Vec3.fromArray(p.min), max: Vec3.fromArray(p.max), cos: Math.cos(radians), sin: Math.sin(radians), translate: Vec3.fromArray(p['xformOp:translate'] ?? [0, 0, 0]) };
}

/** Tourner un vecteur autour de y, du repère de l'objet vers celui du monde ; et dans l'autre sens, avec l'angle opposé. */
export const rotateToWorld = (b: Pick<CompiledBox, 'cos' | 'sin'>, v: Vec3): Vec3 => new Vec3(b.cos * v.x + b.sin * v.z, v.y, -b.sin * v.x + b.cos * v.z);
export const rotateToObject = (b: CompiledBox, v: Vec3): Vec3 => new Vec3(b.cos * v.x - b.sin * v.z, v.y, b.sin * v.x + b.cos * v.z);
/** Un point : la translation compte aussi. */
export const toWorld = (b: CompiledBox, p: Point3): Point3 => rotateToWorld(b, p).add(b.translate);
export const toObject = (b: CompiledBox, p: Point3): Point3 => rotateToObject(b, p.sub(b.translate));

/**
 * L'arbre d'une scène. Les volumes n'y entrent pas : une brume qui contient toute la scène agrandirait les boîtes
 * de tout un côté de l'arbre pour rien. Chacun suit l'arbre, comme une feuille de plus, avec sa boîte. La distance
 * tirée dans un volume est alors toujours comparée à la surface la plus proche.
 */
export function sceneBvh(scene: Scene): BvhNode[] {
  const isVolume = (p: Prim) => p.type !== 'Quad' && !!p.density;
  const ids = scene.prims.map((_, k) => k), boxes = scene.prims.map(primBox);
  const solids = ids.filter((k) => !isVolume(scene.prims[k]));
  const nodes = buildBvh(solids.map((k) => boxes[k]));
  for (const node of nodes) if (node.objects) node.objects = node.objects.map((k) => solids[k]);
  for (const k of ids) if (isVolume(scene.prims[k])) nodes.push({ box: boxes[k], skip: nodes.length + 1, objects: [k], depth: 0 });
  return nodes;
}

/** Les cibles d'une scène, dans l'ordre où elle les donne. */
export function compileTargets(scene: Scene): Target[] {
  return (scene.render.sampling?.targets ?? []).map((path): Target => {
    const index = scene.prims.findIndex((p) => p.path === path), p = scene.prims[index];
    if (p?.type === 'Quad') {
      const q = compileQuad(p);
      return { index, kind: 'quad', Q: q.Q, u: q.u, v: q.v, normal: q.normal, area: cross(q.u, q.v).length() };
    }
    if (p?.type === 'Sphere') return { index, kind: 'sphere', center: Vec3.fromArray(p['xformOp:translate']), radius: p.radius };
    throw new Error(`Cible introuvable, ou d'une forme qu'on ne sait pas viser : ${path}`);
  });
}

function compileSampler(scene: Scene): Sampler | null {
  const s = scene.render.sampling;
  if (!s) return null;
  const targets = compileTargets(scene), aims = s.strategy === 'lights' || s.strategy === 'mixture';
  if (aims && !targets.length) throw new Error(`La stratégie ${s.strategy} demande au moins une cible`);
  return { strategy: s.strategy, targets, share: s.strategy === 'lights' ? 1 : s.strategy === 'mixture' ? (s.share ?? 0.5) : 0 };
}

export function compileScene(scene: Scene): CompiledScene {
  const opts: ShadingOptions = { diffuse: scene.render.diffuse ?? 'lambert' };
  const compiled = new Map<string, CompiledMaterial>();
  return {
    scene,
    camera: cameraGeometry(scene.camera),
    bvh: scene.render.accel === 'bvh' ? sceneBvh(scene) : null,
    sampler: compileSampler(scene),
    objects: scene.prims.map((p): CompiledObject => {
      const path = p['material:binding'];
      const material = scene.materials[path];
      if (!material) throw new Error(`Matériau introuvable : ${path} (${p.path})`);
      let shading = compiled.get(path);
      if (!shading) compiled.set(path, (shading = compileMaterial(material, opts)));
      if (p.type === 'Quad') {
        const q = compileQuad(p), half = q.u.add(q.v).scale(0.5);
        const radius = Math.max(half.length(), q.u.sub(q.v).length() / 2);
        return { center: q.Q.add(half), motion: null, radius, quad: q, box: null, density: 0, material, shading };
      }
      if (p.type === 'Box') {
        const b = compileBox(p);
        return { center: toWorld(b, b.min.add(b.max).scale(0.5)), motion: null, radius: b.max.sub(b.min).length() / 2, quad: null, box: b, density: p.density ?? 0, material, shading };
      }
      const center = Vec3.fromArray(p['xformOp:translate']);
      const end = p['xformOp:translate:end'];
      return { center, motion: end ? Vec3.fromArray(end).sub(center) : null, radius: p.radius, quad: null, box: null, density: p.density ?? 0, material, shading };
    }),
  };
}

/** Le centre d'une sphère à un instant donné : center1 + time × (center2 − center1). */
export function centerAt(s: { center: Point3; motion: Vec3 | null }, time = 0): Point3 {
  return s.motion ? s.center.add(s.motion.scale(time)) : s.center;
}

/** sphere::hit (chapitre 6), forme simplifiée avec h = b/-2. */
function hitSphere(s: CompiledObject, r: Ray, tMin: number, tMax: number): { t: number } | null {
  const oc = centerAt(s, r.time).sub(r.origin);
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

/** quad::hit (tome 2, chapitre 6) : le plan, puis les coordonnées alpha et beta du point dans le quad. */
function hitQuad(q: CompiledQuad, r: Ray, tMin: number, tMax: number): { t: number } | null {
  const denom = dot(q.normal, r.direction);
  // Un rayon parallèle au plan ne le touche pas.
  if (Math.abs(denom) < 1e-8) return null;
  const t = (q.D - dot(q.normal, r.origin)) / denom;
  if (t <= tMin || tMax <= t) return null;
  const [alpha, beta] = quadCoords(q, rayAt(r, t));
  return isInterior(q.shape, alpha, beta) ? { t } : null;
}

/** quad::is_interior : la seule ligne qui change d'une forme plate à l'autre. */
export function isInterior(shape: QuadShape, alpha: number, beta: number): boolean {
  if (shape === 'triangle') return alpha >= 0 && beta >= 0 && alpha + beta <= 1;
  if (shape === 'disk') return (alpha - 0.5) ** 2 + (beta - 0.5) ** 2 <= 0.25;
  return 0 <= alpha && alpha <= 1 && 0 <= beta && beta <= 1;
}

/** La place d'un point du plan, comptée en côtés du quad : P = Q + alpha·u + beta·v. */
export function quadCoords(q: CompiledQuad, P: Point3): [number, number] {
  const p = P.sub(q.Q);
  return [dot(q.w, cross(p, q.v)), dot(q.w, cross(q.u, p))];
}

/**
 * Entre quels t un rayon, déjà dans le repère de la boîte, se trouve entre ses faces : le test de l'étape 14, qui
 * retient en plus l'axe de la face d'entrée et celui de la face de sortie. null = il passe à côté.
 */
export function boxSpan(b: CompiledBox, origin: Point3, direction: Vec3): { enter: number; exit: number; axisIn: number; axisOut: number } | null {
  let enter = -Infinity, exit = Infinity, axisIn = 0, axisOut = 0;
  const o = origin.toArray(), d = direction.toArray(), lo = b.min.toArray(), hi = b.max.toArray();
  for (let k = 0; k < 3; k++) {
    const t0 = (lo[k] - o[k]) / d[k], t1 = (hi[k] - o[k]) / d[k];
    if (Math.min(t0, t1) > enter) [enter, axisIn] = [Math.min(t0, t1), k];
    if (Math.max(t0, t1) < exit) [exit, axisOut] = [Math.max(t0, t1), k];
  }
  return enter < exit ? { enter, exit, axisIn, axisOut } : null;
}

/** Une instance (chapitre 8) : on amène le rayon dans le repère de l'objet, où la boîte est droite. Le t ne change pas. */
function hitBoxPrim(b: CompiledBox, r: Ray, tMin: number, tMax: number): { t: number } | null {
  const s = boxSpan(b, toObject(b, r.origin), rotateToObject(b, r.direction));
  if (!s) return null;
  if (tMin < s.enter && s.enter < tMax) return { t: s.enter };
  return tMin < s.exit && s.exit < tMax ? { t: s.exit } : null;
}

/** La normale sortante au t touché, ramenée dans le monde. */
export function boxNormal(b: CompiledBox, r: Ray, t: number): Vec3 {
  const d = rotateToObject(b, r.direction), s = boxSpan(b, toObject(b, r.origin), d)!;
  const entering = t === s.enter, axis = entering ? s.axisIn : s.axisOut;
  const n: [number, number, number] = [0, 0, 0];
  n[axis] = d.toArray()[axis] > 0 === entering ? -1 : 1;
  return rotateToWorld(b, Vec3.fromArray(n));
}

/** Entre quels t le rayon est dans un volume (son contour est convexe), dans l'intervalle [tMin, tMax]. null = jamais. */
export function volumeSpan(s: CompiledObject, r: Ray, tMin: number, tMax: number): { enter: number; exit: number } | null {
  let enter: number, exit: number;
  if (s.box) {
    const span = boxSpan(s.box, toObject(s.box, r.origin), rotateToObject(s.box, r.direction));
    if (!span) return null;
    ({ enter, exit } = span);
  } else {
    const oc = centerAt(s, r.time).sub(r.origin), a = r.direction.lengthSquared(), h = dot(r.direction, oc);
    const discriminant = h * h - a * (oc.lengthSquared() - s.radius * s.radius);
    if (discriminant < 0) return null;
    const root = Math.sqrt(discriminant);
    [enter, exit] = [(h - root) / a, (h + root) / a];
  }
  enter = Math.max(enter, tMin);
  exit = Math.min(exit, tMax);
  return enter < exit ? { enter, exit } : null;
}

/** constant_medium::hit (chapitre 9) : la distance avant une particule est tirée au hasard ; au-delà de la sortie, le rayon traverse. */
export function hitVolume(s: CompiledObject, r: Ray, tMin: number, tMax: number, rng: Rng): { t: number } | null {
  const span = volumeSpan(s, r, tMin, tMax);
  if (!span) return null;
  const rayLength = r.direction.length();
  const distanceInside = (span.exit - span.enter) * rayLength;
  const hitDistance = (-1 / s.density) * Math.log(Math.max(1e-30, rng.random()));
  return hitDistance > distanceInside ? null : { t: span.enter + hitDistance / rayLength };
}

export function hitObject(s: CompiledObject, r: Ray, tMin: number, tMax: number, rng?: Rng): { t: number } | null {
  if (s.density) return rng ? hitVolume(s, r, tMin, tMax, rng) : null;
  if (s.box) return hitBoxPrim(s.box, r, tMin, tMax);
  return s.quad ? hitQuad(s.quad, r, tMin, tMax) : hitSphere(s, r, tMin, tMax);
}

/** hittable_list::hit : le hit le plus proche gagne. Un volume a besoin de `rng` pour sa distance ; sans lui, il est transparent. */
export function hitWorld(cs: CompiledScene, r: Ray, tMin: number, tMax: number, rng?: Rng): HitRecord | null {
  let closest = tMax;
  let best = -1;
  if (cs.bvh) {
    // bvh_node::hit : une boîte ratée, et tout ce qu'elle contient est sauté. L'intervalle se referme sur
    // le hit le plus proche, donc une boîte plus lointaine que lui est ratée aussi.
    const nodes = cs.bvh;
    for (let k = 0; k < nodes.length; ) {
      const node = nodes[k];
      if (cs.stats) cs.stats.boxes++;
      if (!hitBox(node.box, r.origin, r.direction, tMin, closest)) k = node.skip;
      else {
        if (node.objects) {
          if (cs.stats) cs.stats.objects += node.objects.length;
          for (const i of node.objects) {
            const h = hitObject(cs.objects[i], r, tMin, closest, rng);
            if (h) {
              closest = h.t;
              best = i;
            }
          }
        }
        k++;
      }
    }
  } else {
    if (cs.stats) cs.stats.objects += cs.objects.length;
    for (let i = 0; i < cs.objects.length; i++) {
      const h = hitObject(cs.objects[i], r, tMin, closest, rng);
      if (h) {
        closest = h.t;
        best = i;
      }
    }
  }
  if (best < 0) return null;
  const s = cs.objects[best];
  const p = rayAt(r, closest);
  // Une particule n'a pas de normale : le livre en met une au hasard, que rien ne lit.
  if (s.density) return { p, normal: new Vec3(1, 0, 0), t: closest, frontFace: true, primIndex: best };
  const outwardNormal = s.quad ? s.quad.normal : s.box ? boxNormal(s.box, r, closest) : p.sub(centerAt(s, r.time)).div(s.radius);
  const frontFace = dot(r.direction, outwardNormal) < 0;
  const rec: HitRecord = { p, normal: frontFace ? outwardNormal : outwardNormal.neg(), t: closest, frontFace, primIndex: best };
  if (s.shading.texture) {
    if (s.quad) [rec.u, rec.v] = quadCoords(s.quad, p);
    else Object.assign(rec, sphereUv(outwardNormal));
  }
  return rec;
}

export { reflectance } from '../closures';

export interface Scatter {
  attenuation: Color;
  scattered: Ray;
  /** Le lobe tiré est une émission : l'atténuation est la lumière de la lampe, et le chemin s'arrête là. */
  emits?: boolean;
  /** Le tirage du tome 3, pour les schémas ; absent quand la direction vient de la closure elle-même. */
  draw?: Draw;
}

/** Une direction choisie par `steer`, et les deux nombres qui la pondèrent. */
export interface Draw {
  direction: Vec3;
  /** La densité de la surface dans cette direction : cos / π (scattering_pdf du livre). */
  scattering: number;
  /** La densité avec laquelle on l'a tirée (pdf_value du livre). */
  pdf: number;
  /** D'où elle vient : la cible visée (son rang), ou la surface (null). */
  aimed: number | null;
}

/** La densité des cibles : la moyenne de leurs densités, puisqu'on en choisit une au hasard (hittable_list::pdf_value). */
export function lightsPdf(cs: CompiledScene, targets: Target[], p: Point3, direction: Vec3): number {
  let sum = 0;
  for (const target of targets) sum += targetPdf(target, p, direction, hitObject(cs.objects[target.index], { origin: p, direction }, 0.001, Infinity)?.t ?? null);
  return sum / targets.length;
}

/** Choisit la direction d'un rebond mat, et calcule sa densité quelle que soit la façon dont elle a été tirée (mixture_pdf). */
export function steer(cs: CompiledScene, sampler: Sampler, p: Point3, n: Vec3, rng: Rng): Draw {
  const { strategy, targets, share } = sampler;
  let direction: Vec3, aimed: number | null = null;
  if (strategy === 'uniform') direction = randomHemisphere(rng, n);
  else if (strategy === 'lights' || (strategy === 'mixture' && rng.random() < share)) {
    aimed = targets.length > 1 ? Math.min(targets.length - 1, Math.floor(rng.random() * targets.length)) : 0;
    direction = towards(targets[aimed], p, rng);
  } else {
    const r1 = rng.random(), r2 = rng.random();
    direction = fromOnb(onb(n), cosineDirection(r1, r2));
  }
  const cosine = dot(n, unitVector(direction));
  const scattering = cosine < 0 ? 0 : cosine / Math.PI;
  let pdf = strategy === 'uniform' ? 1 / (2 * Math.PI) : (1 - share) * scattering;
  if (share > 0) pdf += share * lightsPdf(cs, targets, p, direction);
  return { direction, scattering, pdf, aimed };
}

/**
 * material::scatter, version shader : remplit les ShaderGlobals, exécute le shader (ou reprend ses lobes
 * déjà aplatis), et laisse l'adaptateur choisir et tirer un lobe. null = rayon absorbé.
 * L'intégrateur ne voit que le couple (atténuation, rayon diffusé), comme avec les matériaux du livre.
 */
export function scatter(m: CompiledMaterial, rIn: Ray, rec: HitRecord, rng: Rng, opts: ShadingOptions, cs?: CompiledScene): Scatter | null {
  let lobes = m.lobes;
  if (!lobes) {
    const sg = { P: rec.p, I: rIn.direction, N: rec.normal, Ng: rec.normal, backfacing: !rec.frontFace };
    lobes = flatten(m.shader.surface(sg, m.params, opts));
  }
  let draw: Draw | undefined;
  const sampler = cs?.sampler;
  const s = sampleLobes(lobes, rIn.direction, rec.normal, rng, sampler ? () => {
    draw = steer(cs, sampler, rec.p, rec.normal, rng);
    // Une direction sous la surface ne rapporte rien. S'arrêter ici évite aussi de diviser 0 par 0.
    if (!(draw.scattering > 0 && draw.pdf > 0)) return null;
    const w = draw.scattering / draw.pdf;
    return { direction: draw.direction, weight: new Vec3(w, w, w) };
  } : undefined);
  if (!s) return null;
  const attenuation = m.texture ? s.weight.mul(m.texture(rec.u!, rec.v!, rec.p)) : s.weight;
  if (lobes[s.lobe].id === 'emission') return { attenuation, scattered: rIn, emits: true };
  return { attenuation, scattered: { origin: rec.p, direction: s.direction, time: rIn.time }, draw };
}

/** Couleur du fond : dégradé blanc → bleu ciel selon la composante y (chapitre 4). */
export function background(r: Ray): Color {
  const unitDirection = unitVector(r.direction);
  const a = 0.5 * (unitDirection.y + 1);
  return new Vec3(1, 1, 1).scale(1 - a).add(new Vec3(0.5, 0.7, 1).scale(a));
}

/** Le fond d'une scène : sa couleur unie si elle en a une, sinon le ciel. */
export function backgroundOf(scene: Scene, r: Ray): Color {
  const uniform = scene.render.background;
  return uniform ? Vec3.fromArray(uniform) : background(r);
}

/** Un segment de chemin, enregistré pour l'inspecteur de pixel et la vue coulisses. */
export interface PathVertex {
  origin: Point3;
  direction: Vec3;
  /** Hit éventuel ; null = le rayon part dans le fond. */
  hit: { t: number; p: Point3; normal: Vec3; frontFace: boolean; primIndex: number } | null;
  /** Atténuation cumulée avant ce segment. */
  throughput: Color;
  /** Issue : rebond, lampe touchée, fond atteint, absorbé par le matériau, ou profondeur max atteinte. */
  event: 'scatter' | 'light' | 'background' | 'absorbed' | 'maxDepth';
}

export interface SampleResult {
  color: Color;
  path?: PathVertex[];
  randomCalls: number;
}

/** Intégrateurs des premiers chapitres : un seul rayon, pas de rebond. */
function directColor(cs: CompiledScene, r: Ray, path?: PathVertex[]): Color {
  const integrator = cs.scene.render.integrator;
  const rec = integrator === 'background' ? null : hitWorld(cs, r, cs.scene.render.tMin, Infinity);
  const one = new Vec3(1, 1, 1);
  if (!rec) {
    path?.push({ origin: r.origin, direction: r.direction, hit: null, throughput: one, event: 'background' });
    return backgroundOf(cs.scene, r);
  }
  path?.push({
    origin: r.origin,
    direction: r.direction,
    hit: { t: rec.t, p: rec.p, normal: rec.normal, frontFace: rec.frontFace, primIndex: rec.primIndex },
    throughput: one,
    event: 'absorbed',
  });
  if (integrator === 'normals') return rec.normal.add(one).scale(0.5);
  // Chapitre 5 : la sphère est simplement rouge. La couleur à plat est la somme des poids de ses lobes.
  return cs.objects[rec.primIndex].shading.flat;
}

/** ray_color en boucle. */
export function rayColor(cs: CompiledScene, r0: Ray, maxDepth: number, rng: Rng, path?: PathVertex[]): Color {
  const integrator = cs.scene.render.integrator ?? 'path';
  if (integrator !== 'path') return directColor(cs, r0, path);
  const tMin = cs.scene.render.tMin;
  const opts: ShadingOptions = { diffuse: cs.scene.render.diffuse ?? 'lambert' };
  let r = r0;
  let throughput = new Vec3(1, 1, 1);
  for (let depth = maxDepth; depth > 0; depth--) {
    const rec = hitWorld(cs, r, tMin, Infinity, rng);
    if (!rec) {
      path?.push({ origin: r.origin, direction: r.direction, hit: null, throughput, event: 'background' });
      return throughput.mul(backgroundOf(cs.scene, r));
    }
    const s = scatter(cs.objects[rec.primIndex].shading, r, rec, rng, opts, cs);
    path?.push({
      origin: r.origin,
      direction: r.direction,
      hit: { t: rec.t, p: rec.p, normal: rec.normal, frontFace: rec.frontFace, primIndex: rec.primIndex },
      throughput,
      event: s?.emits ? 'light' : s ? (depth === 1 ? 'maxDepth' : 'scatter') : 'absorbed',
    });
    if (!s) return Vec3.zero;
    throughput = throughput.mul(s.attenuation);
    // color_from_emission : la lampe termine le chemin, et lui donne sa lumière.
    if (s.emits) return throughput;
    r = s.scattered;
  }
  return Vec3.zero;
}

/** La case d'un sample dans la grille n × n du pixel (tome 3, chapitre 2). */
export interface Stratum {
  i: number;
  j: number;
  n: number;
}
/** La case du sample s ; undefined = pas de grille, le rayon part de n'importe où dans le pixel. */
export function stratumOf(scene: Scene, s: number): Stratum | undefined {
  if (!scene.render.stratify) return undefined;
  const n = strataOf(scene.render.samplesPerPixel), k = (s * strataStride(n)) % (n * n);
  return { i: k % n, j: Math.floor(k / n), n };
}

/** camera::get_ray : un rayon jitteré dans le pixel, origine sur le disque de défocus. */
export function getRay(cam: CameraGeometry, i: number, j: number, rng: Rng, jitter = true, cell?: Stratum): Ray {
  // Avant le chapitre 8 (antialiasing), le rayon passe par le centre du pixel, sans tirage.
  const ox = jitter ? (cell ? (cell.i + rng.random()) / cell.n : rng.random()) - 0.5 : 0;
  const oy = jitter ? (cell ? (cell.j + rng.random()) / cell.n : rng.random()) - 0.5 : 0;
  const pixelSample = cam.pixel00.add(cam.pixelDeltaU.scale(i + ox)).add(cam.pixelDeltaV.scale(j + oy));
  let origin = cam.center;
  if (cam.defocusAngle > 0) {
    const p = randomInUnitDisk(rng);
    origin = cam.center.add(cam.defocusDiskU.scale(p.x)).add(cam.defocusDiskV.scale(p.y));
  }
  if (!cam.shutter) return { origin, direction: pixelSample.sub(origin) };
  // Tome 2, chapitre 2 : l'instant est tiré en dernier, une fois l'origine et la direction connues.
  const [open, close] = cam.shutter;
  return { origin, direction: pixelSample.sub(origin), time: open + (close - open) * rng.random() };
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
  const r = getRay(cs.camera, i, j, rng, render.jitter ?? true, stratumOf(cs.scene, sample));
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
