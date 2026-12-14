/** Compactage de la scène en buffers pour le shader (voir les structs de pathtracer.wgsl). */
import type { CameraGeometry } from '../camera';
import { INTEGRATORS, type Scene } from '../scene';

const MAT_TYPE = { lambertian: 0, metal: 1, dielectric: 2 } as const;

/** 12 mots de 4 octets par sphère (48 octets, alignement WGSL de vec3f = 16). */
export const SPHERE_STRIDE_WORDS = 12;
export const PARAMS_BYTES = 112;

export function packSpheres(scene: Scene): ArrayBuffer {
  const buf = new ArrayBuffer(Math.max(1, scene.prims.length) * SPHERE_STRIDE_WORDS * 4);
  const f = new Float32Array(buf);
  const u = new Uint32Array(buf);
  scene.prims.forEach((prim, n) => {
    const o = n * SPHERE_STRIDE_WORDS;
    const m = scene.materials[prim['material:binding']];
    const [x, y, z] = prim['xformOp:translate'];
    f[o] = x;
    f[o + 1] = y;
    f[o + 2] = z;
    f[o + 3] = prim.radius;
    if (m.type !== 'dielectric') f.set(m.albedo, o + 4);
    f[o + 7] = m.type === 'metal' ? m.fuzz : m.type === 'dielectric' ? m.refractionIndex : 0;
    u[o + 8] = MAT_TYPE[m.type];
  });
  return buf;
}

export function packParams(
  cam: CameraGeometry,
  scene: Scene,
  sampleStart: number,
  sampleCount: number,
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
  return buf;
}
