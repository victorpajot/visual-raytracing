/**
 * La scène finale du tome 2 (chapitre 10) : tout ce que le tome ajoute, dans une seule image. Les hauteurs du sol
 * et les petites sphères sont tirées avec le PRNG partagé et une graine fixe, comme dans le Python de la leçon.
 */
import { rotateToWorld } from '../engine/cpu/tracer';
import { Rng } from '../engine/rng';
import { box, quad, sphere, type Material, type Prim, type Scene, type Vec3Tuple } from '../engine/scene';
import { Vec3 } from '../engine/vec3';
import type { ParamValues } from '../steps/types';
import { bookCamera, bookRender } from './book2';

/** La mise en place, partagée avec les schémas. */
export const FINAL2 = {
  lamp: { corner: [123, 554, 147] as Vec3Tuple, u: [300, 0, 0] as Vec3Tuple, v: [0, 0, 265] as Vec3Tuple },
  moving: { center: [400, 400, 200] as Vec3Tuple, end: [430, 400, 200] as Vec3Tuple, radius: 50 },
  glass: { center: [260, 150, 45] as Vec3Tuple, radius: 50 },
  metal: { center: [0, 150, 145] as Vec3Tuple, radius: 50 },
  blue: { center: [360, 150, 145] as Vec3Tuple, radius: 70 },
  earth: { center: [400, 200, 400] as Vec3Tuple, radius: 100 },
  marble: { center: [220, 280, 300] as Vec3Tuple, radius: 80 },
  /** Un cube de côté 165 rempli de sphères, tourné de 15° puis déplacé. */
  cluster: { size: 165, count: 1000, radius: 10, rotateY: 15, translate: [-100, 270, 395] as Vec3Tuple },
};
const GROUND = { side: 20, width: 100, start: -1000 };

export interface Final2Options {
  /** Densité de la brume qui remplit la scène ; 0 = aucune. */
  mist?: number;
  /** Densité du volume enfermé dans la boule de verre bleue ; 0 = du verre seul. */
  blue?: number;
}

const LOOK = '/World/Looks/';
const matte = (albedo: Vec3Tuple): Material => ({ type: 'lambertian', albedo });

export function finalScene2(v: ParamValues, { mist = 0.0001, blue = 0.2 }: Final2Options = {}): Scene {
  const rng = new Rng(Number(v.layout ?? 1));
  const { lamp, moving, glass, metal, blue: ball, earth, marble, cluster } = FINAL2;
  const prims: Prim[] = [];
  for (let i = 0; i < GROUND.side; i++)
    for (let j = 0; j < GROUND.side; j++) {
      const x = GROUND.start + i * GROUND.width, z = GROUND.start + j * GROUND.width;
      prims.push(box(`/World/ground/box_${i}_${j}`, [x, 0, z], [x + GROUND.width, rng.range(1, 101), z + GROUND.width], LOOK + 'ground'));
    }
  prims.push(
    quad('/World/lamp', lamp.corner, lamp.u, lamp.v, LOOK + 'light'),
    sphere('/World/moving', moving.center, moving.radius, LOOK + 'moving', moving.end),
    sphere('/World/glass', glass.center, glass.radius, LOOK + 'glass'),
    sphere('/World/metal', metal.center, metal.radius, LOOK + 'metal'),
    sphere('/World/blue_ball', ball.center, ball.radius, LOOK + 'glass'),
    sphere('/World/earth', earth.center, earth.radius, LOOK + 'earth'),
    sphere('/World/marble', marble.center, marble.radius, LOOK + 'marble'),
  );
  // L'instance de l'amas, appliquée au centre de chaque sphère : tourner une sphère autour de son centre ne la change pas.
  const angle = (cluster.rotateY * Math.PI) / 180, turn = { cos: Math.cos(angle), sin: Math.sin(angle) }, move = Vec3.fromArray(cluster.translate);
  for (let k = 0; k < cluster.count; k++) {
    const local = Vec3.random(rng, 0, cluster.size);
    prims.push(sphere(`/World/cluster/s_${k}`, rotateToWorld(turn, local).add(move).toArray(), cluster.radius, LOOK + 'white'));
  }
  if (blue > 0) prims.push({ ...sphere('/World/blue_volume', ball.center, ball.radius, LOOK + 'blue'), density: blue });
  if (mist > 0) prims.push({ ...sphere('/World/mist', [0, 0, 0], 5000, LOOK + 'mist'), density: mist });
  return {
    camera: { ...bookCamera(v, { lookfrom: [478, 278, -600], lookat: [278, 278, 0], vfov: 40, sensorWidth: 9, focusDist: 600 }), shutterOpen: 0, shutterClose: 1 },
    render: { ...bookRender(v), background: [0, 0, 0], accel: 'bvh' },
    materials: {
      [LOOK + 'ground']: matte([0.48, 0.83, 0.53]),
      [LOOK + 'light']: { type: 'light', emit: [7, 7, 7] },
      [LOOK + 'moving']: matte([0.7, 0.3, 0.1]),
      [LOOK + 'glass']: { type: 'dielectric', refractionIndex: 1.5 },
      [LOOK + 'metal']: { type: 'metal', albedo: [0.8, 0.8, 0.9], fuzz: 1 },
      [LOOK + 'earth']: { type: 'lambertian', albedo: [1, 1, 1], texture: { type: 'image', image: 'earth' } },
      [LOOK + 'marble']: { type: 'lambertian', albedo: [1, 1, 1], texture: { type: 'noise', kind: 'marble', scale: 0.2 } },
      [LOOK + 'white']: matte([0.73, 0.73, 0.73]),
      [LOOK + 'blue']: { type: 'isotropic', albedo: [0.2, 0.4, 0.9] },
      [LOOK + 'mist']: { type: 'isotropic', albedo: [1, 1, 1] },
    },
    prims,
  };
}
