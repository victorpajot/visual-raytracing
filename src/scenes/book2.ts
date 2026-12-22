/** Ce que partagent les scènes du tome 2 : la caméra du livre, décrite avec un capteur comme dans les leçons. */
import { box, quad, sphere, type CameraParams, type Material, type Prim, type RenderSettings, type Scene, type Texture, type Vec3Tuple } from '../engine/scene';
import type { ParamValues } from '../steps/types';

export interface BookCamera {
  lookfrom: Vec3Tuple;
  lookat: Vec3Tuple;
  vfov: number;
  /** Le format du capteur, en mm : 16 × 9, ou 9 × 9 pour les images carrées. */
  sensorWidth?: number;
  /** Où l'image est posée : sans défocus, elle ne change pas le rendu, seulement la vue des coulisses. */
  focusDist?: number;
}
const SENSOR_HEIGHT = 9;

export function bookCamera(v: ParamValues, { lookfrom, lookat, vfov, sensorWidth = 16, focusDist = 10 }: BookCamera): CameraParams {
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
    focusDist,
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

const LOOK = { red: '/World/Looks/red', white: '/World/Looks/white', green: '/World/Looks/green', light: '/World/Looks/light' };
const matte = (albedo: Vec3Tuple): Material => ({ type: 'lambertian', albedo });

/**
 * La Cornell box des chapitres 7 à 9 : cinq murs, une lampe au plafond, un fond noir. `lampSize` agrandit la lampe
 * autour de son centre et divise sa lumière d'autant : la pièce reçoit la même quantité de lumière.
 */
export function cornellBox(v: ParamValues, { lampSize = 1, lamp, prims = [], materials = {} }: { lampSize?: number; /** Une autre lampe, centrée au même endroit. */ lamp?: { w: number; d: number; emit: number }; prims?: Prim[]; materials?: Record<string, Material> } = {}): Scene {
  const { emit: e, w, d } = lamp ?? { emit: 15 / (lampSize * lampSize), w: 130 * lampSize, d: 105 * lampSize };
  return {
    camera: bookCamera(v, { lookfrom: [278, 278, -800], lookat: [278, 278, 0], vfov: 40, sensorWidth: 9, focusDist: 800 }),
    render: { ...bookRender(v), background: [0, 0, 0] },
    materials: { [LOOK.red]: matte([0.65, 0.05, 0.05]), [LOOK.white]: matte([0.73, 0.73, 0.73]), [LOOK.green]: matte([0.12, 0.45, 0.15]), [LOOK.light]: { type: 'light', emit: [e, e, e] }, ...materials },
    prims: [
      quad('/World/green_wall', [555, 0, 0], [0, 555, 0], [0, 0, 555], LOOK.green),
      quad('/World/red_wall', [0, 0, 0], [0, 555, 0], [0, 0, 555], LOOK.red),
      quad('/World/lamp', [278 + w / 2, 554, 279.5 + d / 2], [-w, 0, 0], [0, 0, -d], LOOK.light),
      quad('/World/floor', [0, 0, 0], [555, 0, 0], [0, 0, 555], LOOK.white),
      quad('/World/ceiling', [555, 555, 555], [-555, 0, 0], [0, 0, -555], LOOK.white),
      quad('/World/back_wall', [0, 0, 555], [555, 0, 0], [0, 555, 0], LOOK.white),
      ...prims,
    ],
  };
}

/** Les deux blocs du chapitre 8 : la même boîte au départ, droite et posée à l'origine, puis tournée et déplacée. */
export const BLOCKS = {
  tall: { min: [0, 0, 0] as Vec3Tuple, max: [165, 330, 165] as Vec3Tuple, rotateY: 15, translate: [265, 0, 295] as Vec3Tuple },
  small: { min: [0, 0, 0] as Vec3Tuple, max: [165, 165, 165] as Vec3Tuple, rotateY: -18, translate: [130, 0, 65] as Vec3Tuple },
};
export function blocks(angles: { tall: number; small: number }): Prim[] {
  return (['tall', 'small'] as const).map((k) => box(`/World/${k}_block`, BLOCKS[k].min, BLOCKS[k].max, LOOK.white, { rotateY: angles[k], translate: BLOCKS[k].translate }));
}

/** La lampe du chapitre 9, plus grande et moins forte : l'image converge plus vite. */
export const SMOKE_LAMP = { w: 330, d: 305, emit: 7 };
/**
 * La Cornell box du chapitre 9 : les deux mêmes blocs, remplis de fumée. `tall` et `small` = ce que renvoient les
 * particules de chacun (la suie du livre : 0, son brouillard : 1).
 */
export function cornellSmoke(v: ParamValues, { density, tall = 0, small = 1 }: { density: number; tall?: number; small?: number }): Scene {
  const smoke = (name: keyof typeof BLOCKS): Prim => box(`/World/${name}_block`, BLOCKS[name].min, BLOCKS[name].max, `/World/Looks/${name}_smoke`, BLOCKS[name], density);
  return cornellBox(v, {
    lamp: SMOKE_LAMP,
    prims: [smoke('tall'), smoke('small')],
    materials: { '/World/Looks/tall_smoke': { type: 'isotropic', albedo: [tall, tall, tall] }, '/World/Looks/small_smoke': { type: 'isotropic', albedo: [small, small, small] } },
  });
}
