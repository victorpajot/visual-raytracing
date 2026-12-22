/** Ce que partagent les scènes du tome 2 : la caméra du livre, décrite avec un capteur comme dans les leçons. */
import { sphere, type CameraParams, type RenderSettings, type Scene, type Texture, type Vec3Tuple } from '../engine/scene';
import type { ParamValues } from '../steps/types';

export interface BookCamera {
  lookfrom: Vec3Tuple;
  lookat: Vec3Tuple;
  vfov: number;
  /** Le format du capteur, en mm : 16 × 9, ou 9 × 9 pour les images carrées. */
  sensorWidth?: number;
}
const SENSOR_HEIGHT = 9;

export function bookCamera(v: ParamValues, { lookfrom, lookat, vfov, sensorWidth = 16 }: BookCamera): CameraParams {
  return {
    aspectRatio: sensorWidth / SENSOR_HEIGHT,
    imageWidth: Number(v.width),
    vfov,
    focalLength: SENSOR_HEIGHT / 2 / Math.tan((vfov * Math.PI) / 180 / 2),
    verticalAperture: SENSOR_HEIGHT,
    lookfrom,
    lookat,
    vup: [0, 1, 0],
    defocusAngle: 0,
    focusDist: 10,
  };
}

export function bookRender(v: ParamValues): RenderSettings {
  return { samplesPerPixel: Number(v.spp), maxDepth: Number(v.depth), seed: 0, tMin: 0.001 };
}

/** La mise en place des chapitres 4 et 5 : une sphère posée sur un sol, chacun avec sa texture (null = gris uni). */
export function ballOnGround(v: ParamValues, ground: Texture | null, ball: Texture | null): Scene {
  const matte = (texture: Texture | null) =>
    texture ? { type: 'lambertian' as const, albedo: [1, 1, 1] as Vec3Tuple, texture } : { type: 'lambertian' as const, albedo: [0.5, 0.5, 0.5] as Vec3Tuple };
  return {
    camera: bookCamera(v, { lookfrom: [13, 2, 3], lookat: [0, 2, 0], vfov: 24 }),
    render: bookRender(v),
    materials: { '/World/Looks/ground': matte(ground), '/World/Looks/ball': matte(ball) },
    prims: [sphere('/World/ground', [0, -1000, 0], 1000, '/World/Looks/ground'), sphere('/World/ball', [0, 2, 0], 2, '/World/Looks/ball')],
  };
}

/** Les cinq quads du chapitre 6, chacun de sa couleur, tournés vers un centre vide. */
export const FIVE_QUADS: { name: string; corner: Vec3Tuple; u: Vec3Tuple; v: Vec3Tuple; color: Vec3Tuple }[] = [
  { name: 'left_red', corner: [-3, -2, 5], u: [0, 0, -4], v: [0, 4, 0], color: [1, 0.2, 0.2] },
  { name: 'back_green', corner: [-2, -2, 0], u: [4, 0, 0], v: [0, 4, 0], color: [0.2, 1, 0.2] },
  { name: 'right_blue', corner: [3, -2, 1], u: [0, 0, 4], v: [0, 4, 0], color: [0.2, 0.2, 1] },
  { name: 'upper_orange', corner: [-2, 3, 1], u: [4, 0, 0], v: [0, 0, 4], color: [1, 0.5, 0] },
  { name: 'lower_teal', corner: [-2, -3, 5], u: [4, 0, 0], v: [0, 0, -4], color: [0.2, 0.8, 0.8] },
];
