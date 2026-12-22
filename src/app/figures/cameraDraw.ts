/** Étapes 10 à 12 : la caméra dessinée dans un VecScene (œil, visée, capteur, axes). */
import type { CompiledScene } from '../../engine/cpu/tracer';
import type { Rot } from './frame3d';
import { add, mul, type V } from './rayPixel';
import { ballFit, type Cls, type VecItem } from './vecScene';
import { tup } from './walk';

/** La vue de départ des schémas de caméra : l'œil du livre en haut à gauche, la rangée de sphères à plat. */
export const CAMERA_VIEW: Rot = { yaw: 0.2, pitch: 0.35 };

/** Les sphères de la scène, sans le sol. */
export function ballsOf(cs: CompiledScene): { items: VecItem[]; fit: V[] } {
  const small = cs.spheres.filter((s) => s.radius < 100);
  return {
    items: small.map((s) => ({ kind: 'ball', c: tup(s.center), r: s.radius, cls: (s.material.type === 'dielectric' ? 'ciel' : 'texte') as Cls })),
    fit: small.flatMap((s) => ballFit(tup(s.center), s.radius)),
  };
}

export interface CamFrame {
  eye: V;
  at: V;
  u: V;
  v: V;
  w: V;
  focal: number;
  /** Haut gauche, haut droite, bas droite, bas gauche. */
  corners: V[];
  center: V;
}

/** La caméra calculée par le moteur. Sans défocus, le capteur est à la focale de l'œil. */
export function camFrame(cs: CompiledScene): CamFrame {
  const g = cs.camera, p = cs.scene.camera;
  const eye = tup(g.center), u = tup(g.u), v = tup(g.v), w = tup(g.w);
  const focal = p.focalLength ?? p.focusDist;
  const height = p.verticalAperture ?? (g.viewportHeight * focal) / p.focusDist;
  const width = (height * g.imageWidth) / g.imageHeight;
  const center = add(eye, mul(w, -focal));
  const at = (a: number, b: number): V => add(center, add(mul(u, (a * width) / 2), mul(v, (b * height) / 2)));
  return { eye, at: p.lookat as V, u, v, w, focal, corners: [at(-1, 1), at(1, 1), at(1, -1), at(-1, -1)], center };
}

/** Le capteur et la pyramide de vision. */
export function sensorItems(f: CamFrame): VecItem[] {
  return [
    ...f.corners.map((c): VecItem => ({ kind: 'vec', a: f.eye, b: c, cls: 'pale', tip: false, dashed: true })),
    { kind: 'poly', pts: f.corners, cls: 'ciel' },
  ];
}
