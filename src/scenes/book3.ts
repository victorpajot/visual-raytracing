/** La Cornell box du tome 3 : celle du chapitre 8 du tome 2, avec une façon de choisir les rebonds, et une lampe à un seul côté. */
import { box, sphere, type Material, type Prim, type Sampling, type Scene, type Vec3Tuple } from '../engine/scene';
import type { ParamValues } from '../steps/types';
import { BLOCKS, blocks, cornellBox } from './book2';

export const LAMP = '/World/lamp';
export const BALL = '/World/glass_ball';
const LOOK = { light: '/World/Looks/light', metal: '/World/Looks/aluminum', glass: '/World/Looks/glass', white: '/World/Looks/white' };
/** La sphère de verre du chapitre 12. */
export const GLASS_BALL = { center: [190, 90, 190] as Vec3Tuple, radius: 90 };

export interface Book3Options {
  sampling?: Sampling;
  stratify?: boolean;
  /** La lampe n'éclaire que vers le bas (chapitre 9). Vrai par défaut, comme dans toute la suite du livre. */
  oneSided?: boolean;
  /** Ce qu'il y a dans la pièce : rien, les deux blocs, le grand bloc en métal, ou la sphère de verre du chapitre 12. */
  content?: 'empty' | 'blocks' | 'metal' | 'glass';
}

export function cornell3(v: ParamValues, { sampling, stratify, oneSided = true, content = 'blocks' }: Book3Options = {}): Scene {
  const [tall, small] = blocks({ tall: BLOCKS.tall.rotateY, small: BLOCKS.small.rotateY });
  const metal = box(tall.path, BLOCKS.tall.min, BLOCKS.tall.max, LOOK.metal, BLOCKS.tall);
  const prims: Prim[] = content === 'empty' ? [] : content === 'blocks' ? [tall, small] : content === 'metal' ? [metal, small] : [tall, sphere(BALL, GLASS_BALL.center, GLASS_BALL.radius, LOOK.glass)];
  const extra: Record<string, Material> = content === 'metal' ? { [LOOK.metal]: { type: 'metal', albedo: [0.8, 0.85, 0.88], fuzz: 0 } } : content === 'glass' ? { [LOOK.glass]: { type: 'dielectric', refractionIndex: 1.5 } } : {};
  const s = cornellBox(v, { prims, materials: extra });
  const light = s.materials[LOOK.light];
  return {
    ...s,
    materials: { ...s.materials, [LOOK.light]: oneSided && light.type === 'light' ? { ...light, oneSided } : light },
    render: { ...s.render, ...(sampling ? { sampling } : {}), ...(stratify ? { stratify } : {}) },
  };
}
