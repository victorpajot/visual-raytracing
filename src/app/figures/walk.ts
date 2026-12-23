/**
 * La marche d'un sample, rebond par rebond, rejouée avec les fonctions du moteur de référence
 * (mêmes graines, mêmes tirages que le rendu) : la matière première des cas pratiques des étapes 9 à 12.
 */
import { backgroundOf, centerAt, getRay, hitWorld, scatter, stratumOf, traceSample, type CompiledScene, type Draw } from '../../engine/cpu/tracer';
import { linearToGamma } from '../../engine/output';
import { Rng, sampleSeed } from '../../engine/rng';
import { Vec3, dot } from '../../engine/vec3';
import { cssColor, type V } from './rayPixel';

export const tup = (v: Vec3): V => [v.x, v.y, v.z];

export interface Bounce {
  /** Numéro du rebond, à partir de 0 (le premier point touché). */
  k: number;
  origin: V;
  dir: V;
  /** L'index de la sphère touchée dans la scène. */
  prim: number;
  /** Le shader du matériau : matte, metal, glass. */
  kind: string;
  t: number;
  p: V;
  center: V;
  radius: number;
  /** La normale, tournée vers le rayon. */
  normal: V;
  frontFace: boolean;
  /** Le nombre que rend le prochain appel à random_double() (sert au tirage du verre). */
  nextRandom: number;
  /** Ce que garde la surface, canal par canal ; null = rayon absorbé. */
  attenuation: V | null;
  out: V | null;
  /** Le tirage du tome 3 : la direction choisie et ses densités. */
  draw?: Draw;
}

export interface Walk {
  i: number;
  j: number;
  s: number;
  /** Le rayon de caméra : son origine (l'œil, ou un point du disque de défocus) et sa direction. */
  origin: V;
  dir: V;
  /** L'instant du sample (tome 2, chapitre 2) ; 0 sans obturateur. */
  time: number;
  bounces: Bounce[];
  /** 'light' : le dernier rebond est la lampe, son atténuation est la lumière émise. */
  end: 'background' | 'light' | 'absorbed' | 'maxDepth';
  /** La couleur du fond atteint, s'il y en a un. */
  bg: V | null;
  color: V;
}

/** La marche du sample s du pixel (i, j), exactement comme rayColor. */
export function walkOf(cs: CompiledScene, i: number, j: number, s: number): Walk {
  const { render } = cs.scene;
  const rng = new Rng(sampleSeed(render.seed, j * cs.camera.imageWidth + i, s));
  const opts = { diffuse: render.diffuse ?? 'lambert' } as const;
  let r = getRay(cs.camera, i, j, rng, render.jitter !== false, stratumOf(cs.scene, s));
  const head = { i, j, s, origin: tup(r.origin), dir: tup(r.direction), time: r.time ?? 0 };
  const bounces: Bounce[] = [];
  let throughput = new Vec3(1, 1, 1);
  for (let depth = render.maxDepth; depth > 0; depth--) {
    const rec = hitWorld(cs, r, render.tMin, Infinity, rng);
    if (!rec) {
      const b = backgroundOf(cs.scene, r);
      return { ...head, bounces, end: 'background', bg: tup(b), color: tup(throughput.mul(b)) };
    }
    const sph = cs.objects[rec.primIndex];
    const nextRandom = new Rng(rng.state).random();
    const sc = scatter(sph.shading, r, rec, rng, opts, cs);
    bounces.push({
      k: bounces.length,
      origin: tup(r.origin),
      dir: tup(r.direction),
      prim: rec.primIndex,
      kind: sph.shading.shader.name,
      t: rec.t,
      p: tup(rec.p),
      center: tup(centerAt(sph, head.time)),
      radius: sph.radius,
      normal: tup(rec.normal),
      frontFace: rec.frontFace,
      nextRandom,
      attenuation: sc && tup(sc.attenuation),
      out: sc && !sc.emits ? tup(sc.scattered.direction) : null,
      draw: sc?.draw,
    });
    if (!sc) return { ...head, bounces, end: 'absorbed', bg: null, color: [0, 0, 0] };
    throughput = throughput.mul(sc.attenuation);
    if (sc.emits) return { ...head, bounces, end: 'light', bg: null, color: tup(throughput) };
    r = sc.scattered;
  }
  return { ...head, bounces, end: 'maxDepth', bg: null, color: [0, 0, 0] };
}

/** La couleur linéaire d'un pixel : la moyenne de ses samples (ou des `max` premiers). */
export function pixelMean(cs: CompiledScene, i: number, j: number, max = Infinity): V {
  const N = Math.min(max, cs.scene.render.samplesPerPixel);
  let sum = Vec3.zero;
  for (let s = 0; s < N; s++) sum = sum.add(traceSample(cs, i, j, s).color);
  return tup(sum.scale(1 / N));
}

/** Une couleur linéaire telle qu'elle s'affiche (gamma compris), pour les pastilles et les cases. */
export const shownColor = (cs: CompiledScene, c: V): string => cssColor((cs.scene.render.gamma ?? true) ? (c.map(linearToGamma) as V) : c);

/** L'angle entre deux directions, en degrés. */
export function angleBetween(a: V, b: V): number {
  const u = Vec3.fromArray(a), v = Vec3.fromArray(b);
  return (Math.acos(Math.min(1, Math.max(-1, dot(u, v) / (u.length() * v.length())))) * 180) / Math.PI;
}
