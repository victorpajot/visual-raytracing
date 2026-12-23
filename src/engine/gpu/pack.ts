/** Compactage de la scène en buffers pour le shader (voir les structs de pathtracer.wgsl). */
import type { CameraGeometry } from '../camera';
import { INTEGRATORS, NOISE_KINDS, QUAD_SHAPES, STRATEGIES, type Scene } from '../scene';
import { compileBox, compileQuad, compileScene, sceneBvh } from '../cpu/tracer';
import { strataOf, strataStride } from '../sampling';
import { cross } from '../vec3';
import { CLOSURE_IDS } from '../closures';
import { bindShader, defaultGlobals, flatten, type Lobe, type ShadingOptions } from '../shaders';
import { NOISE_VECS, packNoise } from '../perlin';
import { earthImage } from '../textures';
import type { OslShader } from '../osl/compile';
import { packParamValues, shaderWgsl, varyingWgsl } from '../osl/wgsl';

/** 12 mots de 4 octets par sphère (48 octets, alignement WGSL de vec3f = 16). */
export const SPHERE_STRIDE_WORDS = 12;
/** 8 mots par lobe (32 octets) : poids RVB, paramètre, closure. */
export const LOBE_STRIDE_WORDS = 8;
export const PARAMS_BYTES = 176;
/** Quatre mots par objet au début du buffer `ext` : le déplacement d'une sphère en mouvement (xyz), puis où est sa texture. */
export const EXT_STRIDE_WORDS = 4;
/** Trois vec4u par texture : type, paramètre, début et largeur de l'image (ou début des tables et type du bruit) ; couleur 1 et hauteur de l'image ; couleur 2. */
const TEXTURE_VECS = 3;
/** L'ordre fixe le code lu par textureValue() dans pathtracer.wgsl. */
const TEXTURE_TYPES = ['checker', 'image', 'noise'];
/** Quatre vec4u par quad : normale et D ; coin ; les deux vecteurs qui donnent alpha et beta. */
const QUAD_VECS = 4;
/** Trois vec4u par boîte : min et cosinus ; max et sinus ; translation. */
const BOX_VECS = 3;
/** Quatre vec4u par cible du tome 3 : sa forme et son objet ; coin et aire, ou centre et rayon ; les deux côtés du quad. */
const TARGET_VECS = 4;
/** Trois vec4u par nœud de l'arbre : min + skip, max + premier objet, second objet. */
const BVH_NODE_VECS = 3;

/** Le paramètre unique que le WGSL lit pour chaque closure. */
function lobeParam(l: Lobe): number {
  const p = l.params as { fuzz?: number; eta?: number };
  return l.id === 'reflection' ? p.fuzz! : l.id === 'dielectric' ? p.eta! : 0;
}

/**
 * Compacte les sphères et la table des lobes. Le GPU n'exécute pas les shaders qui ne dépendent que de
 * leurs paramètres : il reçoit leur arbre Ci déjà aplati, une fois vu de face et une fois vu de dos (le
 * verre lit backfacing pour choisir son eta). Un shader OSL qui lit P, I ou N est, lui, traduit en WGSL
 * (osl/wgsl.ts) : `wgsl` contient alors le code à insérer dans pathtracer.wgsl, sinon null.
 */
export interface PackedScene {
  spheres: ArrayBuffer;
  lobes: ArrayBuffer;
  /**
   * Ce que les leçons du tome 2 ajoutent, en mots de 32 bits : les objets, puis l'arbre de boîtes.
   * Quatre mots inutilisés pour une scène du tome 1.
   */
  ext: Uint32Array;
  /** Où commence l'arbre (en vec4u) et son nombre de nœuds. */
  bvh: { start: number; count: number };
  /** Le tirage des rebonds (tome 3) ; null = celui des tomes 1 et 2. */
  sampling: { strategy: number; share: number; start: number; count: number } | null;
  /** Les blocs du shader dont la scène a besoin (constantes HAS_… de pathtracer.wgsl). */
  features: Feature[];
  wgsl: string | null;
  oslParams: Float32Array | null;
}

/** Les constantes HAS_… de pathtracer.wgsl. Une scène qui n'en demande aucune garde le shader du tome 1, sans test de plus. */
export type Feature = 'MOTION' | 'BVH' | 'TEXTURE' | 'SHAPE' | 'LIGHT' | 'BACKGROUND' | 'VOLUME' | 'STRATA' | 'SAMPLING';

function textureOf(scene: Scene, path: string) {
  const m = scene.materials[path];
  return 'texture' in m ? m.texture : undefined;
}

/** Une feuille sans second objet, et un nœud qui n'est pas une feuille. */
const NO_OBJECT = 0xffffffff;

export function packScene(scene: Scene): PackedScene {
  const opts: ShadingOptions = { diffuse: scene.render.diffuse ?? 'lambert' };
  const lobeList: Lobe[] = [];
  const fns: string[] = [];
  const fnOf = new Map<OslShader, number>();
  const oslParams: number[] = [];
  const sets = new Map<string, { front: number; frontCount: number; back: number; backCount: number; flat: number[]; fn: number }>();
  const setFor = (path: string) => {
    let set = sets.get(path);
    if (set) return set;
    const { shader, params } = bindShader(scene.materials[path]);
    const sg = defaultGlobals();
    const front = flatten(shader.surface(sg, params, opts));
    const flat = front.reduce((sum, l) => [sum[0] + l.weight.x, sum[1] + l.weight.y, sum[2] + l.weight.z], [0, 0, 0]);
    if ((shader as OslShader).varying) {
      // Une fonction WGSL par shader, et les valeurs de chaque matériau dans oslParams (frontStart = où elles commencent).
      const osl = shader as OslShader;
      let fn = fnOf.get(osl);
      if (!fn) {
        fns.push(shaderWgsl(osl, `osl_${fns.length + 1}`));
        fn = fns.length;
        fnOf.set(osl, fn);
      }
      set = { front: oslParams.length, frontCount: 0, back: 0, backCount: 0, flat, fn };
      packParamValues(osl, params, oslParams);
    } else {
      const back = shader.uniform ? front : flatten(shader.surface({ ...sg, backfacing: true }, params, opts));
      set = { front: lobeList.length, frontCount: front.length, back: 0, backCount: back.length, flat, fn: 0 };
      lobeList.push(...front);
      set.back = shader.uniform ? set.front : lobeList.length;
      if (!shader.uniform) lobeList.push(...back);
    }
    sets.set(path, set);
    return set;
  };

  const spheres = new ArrayBuffer(Math.max(1, scene.prims.length) * SPHERE_STRIDE_WORDS * 4);
  const f = new Float32Array(spheres);
  const u = new Uint32Array(spheres);
  scene.prims.forEach((prim, n) => {
    const o = n * SPHERE_STRIDE_WORDS;
    const set = setFor(prim['material:binding']);
    if (prim.type === 'Sphere') {
      f.set(prim['xformOp:translate'], o);
      f[o + 3] = prim.radius;
    }
    f.set(set.flat, o + 4);
    u[o + 7] = set.front;
    u[o + 8] = set.frontCount;
    u[o + 9] = set.back;
    u[o + 10] = set.backCount;
    u[o + 11] = set.fn;
  });

  const moving = scene.camera.shutterClose !== undefined;
  const nodes = scene.render.accel === 'bvh' ? sceneBvh(scene) : [];
  // Un matériau à texture : sa place dans la table, puis les pixels de l'image, une seule fois.
  const textured = [...new Set(scene.prims.map((p) => p['material:binding']))].filter((path) => textureOf(scene, path));
  // Les formes autres que des sphères : un second vec4u par objet (sa forme, où sont ses données), puis ces données.
  const volumes = scene.prims.some((p) => p.type !== 'Quad' && p.density);
  const shaped = volumes || scene.prims.some((p) => p.type !== 'Sphere');
  const objects = scene.prims.length;
  const objectVecs = shaped ? 2 * objects : moving || textured.length ? objects : 0;
  const quadStart = objectVecs + nodes.length * BVH_NODE_VECS;
  const quads = scene.prims.flatMap((p, n) => (p.type === 'Quad' ? [{ n, q: compileQuad(p) }] : []));
  const boxStart = quadStart + quads.length * QUAD_VECS;
  const boxes = scene.prims.flatMap((p, n) => (p.type === 'Box' ? [{ n, b: compileBox(p) }] : []));
  const textureStart = boxStart + boxes.length * BOX_VECS;
  const noiseStart = textureStart + textured.length * TEXTURE_VECS;
  const noisy = textured.some((path) => textureOf(scene, path)!.type === 'noise');
  const imageStart = (noiseStart + (noisy ? NOISE_VECS : 0)) * 4;
  const image = textured.some((path) => textureOf(scene, path)!.type === 'image') ? earthImage() : null;
  // Les cibles du tome 3, en dernier. compileScene les résout ; sans tirage choisi, rien n'est ajouté.
  const sampler = scene.render.sampling ? compileScene(scene).sampler! : null;
  const targetStart = Math.ceil((imageStart + (image?.pixels.length ?? 0)) / 4);
  const targets = sampler?.targets ?? [];
  const ext = new Uint32Array(Math.max(4, targets.length ? (targetStart + targets.length * TARGET_VECS) * 4 : imageStart + (image?.pixels.length ?? 0)));
  const extF = new Float32Array(ext.buffer);
  nodes.forEach((node, k) => {
    const o = (objectVecs + k * BVH_NODE_VECS) * 4;
    extF.set(node.box.min.toArray(), o);
    ext[o + 3] = node.skip;
    extF.set(node.box.max.toArray(), o + 4);
    ext[o + 7] = node.objects?.[0] ?? NO_OBJECT;
    ext[o + 8] = node.objects?.[1] ?? NO_OBJECT;
  });
  quads.forEach(({ n, q }, k) => {
    const slot = quadStart + k * QUAD_VECS;
    ext[(objects + n) * 4] = 1;
    ext[(objects + n) * 4 + 1] = slot;
    ext[(objects + n) * 4 + 2] = QUAD_SHAPES.indexOf(q.shape);
    extF.set(q.normal.toArray(), slot * 4);
    extF[slot * 4 + 3] = q.D;
    extF.set(q.Q.toArray(), slot * 4 + 4);
    // alpha = w · (p × v) = p · (v × w), et beta = w · (u × p) = p · (w × u) : un seul produit scalaire par rayon.
    extF.set(cross(q.v, q.w).toArray(), slot * 4 + 8);
    extF.set(cross(q.w, q.u).toArray(), slot * 4 + 12);
  });
  boxes.forEach(({ n, b }, k) => {
    const slot = boxStart + k * BOX_VECS;
    ext[(objects + n) * 4] = 2;
    ext[(objects + n) * 4 + 1] = slot;
    extF.set([...b.min.toArray(), b.cos, ...b.max.toArray(), b.sin, ...b.translate.toArray()], slot * 4);
  });
  scene.prims.forEach((p, n) => {
    if (p.type !== 'Quad' && p.density) extF[(objects + n) * 4 + 3] = p.density;
  });
  textured.forEach((path, k) => {
    const t = textureOf(scene, path)!;
    const o = (textureStart + k * TEXTURE_VECS) * 4;
    ext[o] = TEXTURE_TYPES.indexOf(t.type);
    if (t.type === 'checker') {
      extF[o + 1] = 1 / t.scale;
      extF.set(t.even, o + 4);
      extF.set(t.odd, o + 8);
    } else if (t.type === 'noise') {
      extF[o + 1] = t.scale;
      ext[o + 2] = noiseStart;
      ext[o + 3] = NOISE_KINDS.indexOf(t.kind);
    } else {
      ext[o + 2] = imageStart;
      ext[o + 3] = image!.width;
      ext[o + 7] = image!.height;
    }
  });
  targets.forEach((t, k) => {
    const o = (targetStart + k * TARGET_VECS) * 4;
    ext[o] = t.kind === 'quad' ? 1 : 0;
    ext[o + 1] = t.index;
    if (t.kind === 'quad') {
      extF.set([...t.Q.toArray(), t.area], o + 4);
      extF.set(t.u.toArray(), o + 8);
      extF.set(t.v.toArray(), o + 12);
    } else extF.set([...t.center.toArray(), t.radius], o + 4);
  });
  if (noisy) packNoise(ext, extF, noiseStart * 4);
  if (image) ext.set(image.pixels, imageStart);
  if (textured.length)
    scene.prims.forEach((prim, n) => {
      const k = textured.indexOf(prim['material:binding']);
      ext[n * EXT_STRIDE_WORDS + 3] = k < 0 ? 0 : textureStart + k * TEXTURE_VECS;
    });
  if (moving)
    scene.prims.forEach((prim, n) => {
      if (prim.type !== 'Sphere') return;
      const a = prim['xformOp:translate'];
      const b = prim['xformOp:translate:end'] ?? a;
      extF.set([b[0] - a[0], b[1] - a[1], b[2] - a[2]], n * EXT_STRIDE_WORDS);
    });

  const lobes = new ArrayBuffer(Math.max(1, lobeList.length) * LOBE_STRIDE_WORDS * 4);
  const lf = new Float32Array(lobes);
  const lu = new Uint32Array(lobes);
  lobeList.forEach((l, k) => {
    const o = k * LOBE_STRIDE_WORDS;
    lf[o] = l.weight.x;
    lf[o + 1] = l.weight.y;
    lf[o + 2] = l.weight.z;
    lf[o + 3] = lobeParam(l);
    lu[o + 4] = CLOSURE_IDS.indexOf(l.id);
  });
  const varying = fns.length > 0;
  // Un shader OSL traduit en WGSL peut appeler emission() : dans le doute, le bloc reste.
  const lights = varying || lobeList.some((l) => l.id === 'emission');
  return {
    spheres,
    lobes,
    ext,
    bvh: { start: objectVecs, count: nodes.length },
    sampling: sampler && { strategy: STRATEGIES.indexOf(sampler.strategy), share: sampler.share, start: targetStart, count: targets.length },
    features: [...(moving ? (['MOTION'] as const) : []), ...(nodes.length ? (['BVH'] as const) : []), ...(textured.length ? (['TEXTURE'] as const) : []), ...(shaped ? (['SHAPE'] as const) : []), ...(lights ? (['LIGHT'] as const) : []), ...(scene.render.background ? (['BACKGROUND'] as const) : []), ...(volumes ? (['VOLUME'] as const) : []), ...(scene.render.stratify ? (['STRATA'] as const) : []), ...(sampler ? (['SAMPLING'] as const) : [])],
    wgsl: varying ? varyingWgsl(fns) : null,
    oslParams: varying ? new Float32Array(oslParams.length ? oslParams : [0]) : null,
  };
}

export function packParams(
  cam: CameraGeometry,
  scene: Scene,
  sampleStart: number,
  sampleCount: number,
  bvh: PackedScene['bvh'] = { start: 0, count: 0 },
  sampling: PackedScene['sampling'] = null,
): ArrayBuffer {
  const buf = new ArrayBuffer(PARAMS_BYTES);
  const f = new Float32Array(buf);
  const u = new Uint32Array(buf);
  const put = (word: number, v: { x: number; y: number; z: number }) => {
    f[word] = v.x;
    f[word + 1] = v.y;
    f[word + 2] = v.z;
  };
  put(0, cam.pixel00);
  u[3] = cam.imageWidth;
  put(4, cam.pixelDeltaU);
  u[7] = cam.imageHeight;
  put(8, cam.pixelDeltaV);
  u[11] = scene.render.seed >>> 0;
  put(12, cam.center);
  u[15] = sampleStart;
  put(16, cam.defocusDiskU);
  u[19] = sampleCount;
  put(20, cam.defocusDiskV);
  u[23] = scene.render.maxDepth;
  f[24] = cam.defocusAngle;
  f[25] = scene.render.tMin;
  u[26] = scene.prims.length;
  u[27] = INTEGRATORS.indexOf(scene.render.integrator ?? 'path') | (scene.render.jitter === false ? 8 : 0) | (scene.render.diffuse === 'hemisphere' ? 16 : 0);
  if (cam.shutter) f.set(cam.shutter, 28);
  u[30] = bvh.start;
  u[31] = bvh.count;
  f.set(scene.render.background ?? [0, 0, 0], 32);
  const n = strataOf(scene.render.samplesPerPixel);
  u[35] = n;
  if (sampling) {
    u[36] = sampling.strategy;
    f[37] = sampling.share;
    u[38] = sampling.start;
    u[39] = sampling.count;
  }
  u[40] = strataStride(n);
  return buf;
}
