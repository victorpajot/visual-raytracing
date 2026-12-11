/**
 * Le repère 3D des petits schémas « un dessin par ligne de calcul » (RayStepFigure, SphereStepFigure) :
 * projection orthographique qu'on fait tourner (lacet, tangage), cadrage automatique sur les points
 * à montrer, axes x, y, z gradués en unités de scène. Pas de WebGL : du SVG, léger sur téléphone.
 */
import { add, mul, type V } from './rayPixel';

export type Rot = { yaw: number; pitch: number };
/** Vue de départ : depuis la gauche de la caméra, un peu au-dessus ; −z (devant) part vers la droite. */
export const HOME: Rot = { yaw: -0.95, pitch: 0.3 };

/** Rotation : lacet autour de y, puis tangage autour de x. Retourne (X à droite, Y en haut, profondeur). */
export function rotator(rot: Rot): (p: V) => V {
  const cy = Math.cos(rot.yaw), sy = Math.sin(rot.yaw), cp = Math.cos(rot.pitch), sp = Math.sin(rot.pitch);
  return (p: V): V => {
    const x = p[0] * cy + p[2] * sy;
    const z = -p[0] * sy + p[2] * cy;
    return [x, p[1] * cp - z * sp, p[1] * sp + z * cp];
  };
}

export type Area = { x0: number; x1: number; y0: number; y1: number };
export type Proj = { s: number; cx: number; cy: number };
export type P2 = { x: number; y: number };

/** Échelle et centrage pour que tous les points `fit` tiennent dans `area`. */
export function fitProjection(fit: V[], R: (p: V) => V, area: Area): Proj {
  const ps = fit.map(R);
  const xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const s = Math.min((area.x1 - area.x0) / Math.max(maxX - minX, 1e-6), (area.y1 - area.y0) / Math.max(maxY - minY, 1e-6));
  const cx = (area.x0 + area.x1) / 2 - ((minX + maxX) / 2) * s;
  const cy = (area.y0 + area.y1) / 2 + ((minY + maxY) / 2) * s;
  return { s, cx, cy };
}

export const projector = (R: (p: V) => V, proj: Proj) => (p: V): P2 => {
  const q = R(p);
  return { x: proj.cx + q[0] * proj.s, y: proj.cy - q[1] * proj.s };
};

export const pointsOf = (P: (p: V) => P2) => (ps: V[]) =>
  ps.map((p) => { const q = P(p); return `${q.x.toFixed(1)},${q.y.toFixed(1)}`; }).join(' ');
export const mid = (a: P2, b: P2): P2 => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** Pas des graduations : 1 unité dès que ça reste lisible (≥ 16 px), sinon plus large, sinon plus fin. */
export function tickFor(scale: number): number {
  for (const s of [0.1, 0.2, 0.5, 1, 2, 5, 10, 20]) if (s * scale >= 16) return s;
  return 50;
}

export interface Axis {
  a: number;
  from: number;
  to: number;
  ticks: number[];
  at: (v: number) => V;
  name: string;
  /** Décalage écran (10 px) des nombres, perpendiculaire à l'axe. */
  perp: P2;
  /** Un nombre toutes les `every` graduations. */
  every: number;
}

/** Les trois axes passant par l'origine, assez longs pour couvrir `fit`, gradués tous les `tick`. */
export function axesFor(fit: V[], tick: number, scale: number, P: (p: V) => P2): Axis[] {
  const lo: V = [Infinity, Infinity, Infinity], hi: V = [-Infinity, -Infinity, -Infinity];
  for (const p of [...fit, [0, 0, 0] as V]) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a]); hi[a] = Math.max(hi[a], p[a]); }
  return [0, 1, 2].map((a) => {
    const from = Math.floor(lo[a] / tick) * tick - tick, to = Math.ceil(hi[a] / tick) * tick + tick;
    const ticks: number[] = [];
    for (let v = from; v <= to + 1e-9; v += tick) ticks.push(Number(v.toFixed(6)));
    const at = (v: number): V => [a === 0 ? v : 0, a === 1 ? v : 0, a === 2 ? v : 0];
    const a0 = P(at(from)), a1 = P(at(to));
    const len = Math.hypot(a1.x - a0.x, a1.y - a0.y) || 1;
    const perp = { x: ((a1.y - a0.y) / len) * 10, y: (-(a1.x - a0.x) / len) * 10 };
    if (perp.y > 0) { perp.x = -perp.x; perp.y = -perp.y; }
    return { a, from, to, ticks, at, name: 'xyz'[a], perp, every: tick * scale >= 28 ? 1 : 2 };
  });
}

/** Direction du petit trait de chaque graduation (perpendiculaire à l'axe). */
export const tickDir = (a: number): V => (a === 2 ? [1, 0, 0] : [0, 0, 1]);
/** Extrémité du trait d'une graduation. */
export const tickEnd = (ax: Axis, v: number, tick: number): V => add(ax.at(v), mul(tickDir(ax.a), tick * 0.18));
