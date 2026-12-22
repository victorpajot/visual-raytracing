/**
 * Un petit schéma 3D décrit par des données : des vecteurs, des points, des boules, des plans, une
 * légende « nom = valeur ». VecFigure.svelte le dessine dans le repère tournant commun (frame3d.ts).
 * Les étapes 9 à 12 décrivent ainsi un dessin par ligne de calcul, sans un composant par leçon.
 */
import { HOME, type P2, type Rot } from './frame3d';
import type { V } from './rayPixel';

/** Le code couleur des leçons ; 'red' = le résultat de la ligne. */
export type Cls = 'red' | 'pale' | 'turq' | 'rose' | 'or' | 'vert' | 'violet' | 'orange' | 'lime' | 'ciel' | 'texte';

export interface ItemLabel {
  text: string;
  /** Décalage préféré, en pixels depuis le bout : `layoutLabels` s'en écarte si la place est prise. */
  dx?: number;
  dy?: number;
  anchor?: 'start' | 'middle' | 'end';
}

export type VecItem =
  /** Un vecteur de a vers b, avec sa pointe (tip: false = un simple trait). */
  | { kind: 'vec'; a: V; b: V; cls: Cls; label?: string | ItemLabel; at?: 'end' | 'mid'; thick?: boolean; dashed?: boolean; tip?: boolean }
  | { kind: 'dot'; p: V; cls: Cls; label?: string | ItemLabel; r?: number }
  /** Une sphère de la scène (son contour, en projection orthographique, est un cercle). */
  | { kind: 'ball'; c: V; r: number; cls?: Cls; dashed?: boolean }
  | { kind: 'poly'; pts: V[]; cls: Cls; dashed?: boolean };

export interface VecScene {
  items: VecItem[];
  /** Les points qui doivent tenir dans le cadre. */
  fit: V[];
  legend: [Cls, string][];
  /** Dessine les axes x, y, z gradués (vues d'ensemble ; une vue rapprochée s'en passe). */
  axes?: boolean;
  /** L'orientation de départ, si celle de frame3d écrase le dessin. */
  home?: Rot;
}

/** 26 points répartis sur une boule, pour la cadrer quelle que soit la rotation. */
export const ballFit = (c: V, r: number): V[] => {
  const out: V[] = [];
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
    const k = r / Math.hypot(x, y, z);
    if (x || y || z) out.push([c[0] + x * k, c[1] + y * k, c[2] + z * k]);
  }
  return out;
};

/** Un cadre autour de points, avec une marge égale dans les trois directions. */
export const around = (pts: V[], m: number): V[] =>
  pts.flatMap((q): V[] => [[q[0] + m, q[1] + m, q[2] + m], [q[0] - m, q[1] - m, q[2] - m]]);

/** Le produit vectoriel sur des listes de trois nombres. */
export const crossV = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/**
 * L'orientation qui regarde un plan de face, vu un peu du dessus : un schéma dont tous les vecteurs sont
 * dans ce plan montre alors les vrais angles. `axis` est la normale du plan.
 */
export function facing(axis: V): Rot {
  const len = Math.hypot(...axis);
  if (len < 1e-6) return HOME;
  const [x, y, z] = axis[1] < 0 ? [-axis[0], -axis[1], -axis[2]] : axis;
  return { yaw: Math.atan2(-x, z), pitch: Math.atan2(y, Math.hypot(x, z)) };
}

export interface Placed { x: number; y: number; text: string }
export interface LabelAsk { at: P2; label: ItemLabel }
export interface Obstacles { segs: [P2, P2][]; dots: P2[] }

/** La longueur d'un segment contenue dans un rectangle (découpage de Liang-Barsky). */
function inside(a: P2, b: P2, x0: number, y0: number, x1: number, y1: number): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  let lo = 0, hi = 1;
  for (const [p, q] of [[-dx, a.x - x0], [dx, x1 - a.x], [-dy, a.y - y0], [dy, y1 - a.y]]) {
    if (Math.abs(p) < 1e-9) { if (q < 0) return 0; } else if (p < 0) lo = Math.max(lo, q / p); else hi = Math.min(hi, q / p);
  }
  return hi > lo ? (hi - lo) * Math.hypot(dx, dy) : 0;
}

/**
 * Place les étiquettes l'une après l'autre, chacune à l'endroit le plus libre autour de son point : ni sur
 * une autre étiquette, ni sur un point, le moins possible sur un trait. Le lecteur tourne le schéma et
 * choisit son pixel : aucun décalage fixe ne tient dans tous les cas.
 */
export function layoutLabels(asks: LabelAsk[], obs: Obstacles, w: number, y0: number, y1: number, size: number): Placed[] {
  const cw = size * 0.6, h = size;
  const boxes: [number, number, number, number][] = [];
  return asks.map(({ at, label }) => {
    const tw = label.text.length * cw;
    const spots: { x: number; y: number; cost: number }[] = [];
    if (label.dx !== undefined || label.dy !== undefined) {
      const end = label.anchor ? label.anchor === 'end' : at.x > w * 0.6;
      const x = at.x + (label.dx ?? (end ? -8 : 8));
      spots.push({ x: label.anchor === 'middle' ? x - tw / 2 : end ? x - tw : x, y: at.y + (label.dy ?? -7), cost: 0 });
    }
    for (const d of [11, 18, 28, 40])
      for (let a = 0; a < 16; a++) {
        const cx = Math.cos((a * Math.PI) / 8), sy = Math.sin((a * Math.PI) / 8);
        // Le point du rectangle le plus proche du bout reste à la distance d.
        spots.push({ x: at.x + cx * d + (cx > 0.3 ? 0 : cx < -0.3 ? -tw : -tw / 2), y: at.y - sy * d + (sy > 0.3 ? 0 : sy < -0.3 ? h * 0.8 : h * 0.35), cost: 2 + d * 0.5 + (cx < 0 ? 1 : 0) + (sy < 0 ? 1 : 0) });
      }
    let best = spots[0], low = Infinity;
    for (const c of spots) {
      const bx0 = c.x - 2, bx1 = c.x + tw + 2, by0 = c.y - h * 0.85, by1 = c.y + h * 0.25;
      let cost = c.cost + 20 * (Math.max(0, 4 - bx0) + Math.max(0, bx1 - w + 4) + Math.max(0, y0 - by0) + Math.max(0, by1 - y1));
      for (const [x0, yy0, x1, yy1] of boxes) {
        const ox = Math.min(bx1, x1) - Math.max(bx0, x0), oy = Math.min(by1, yy1) - Math.max(by0, yy0);
        if (ox > 0 && oy > 0) cost += 60 + ox * oy;
      }
      for (const q of obs.dots) if (q.x > bx0 - 7 && q.x < bx1 + 7 && q.y > by0 - 7 && q.y < by1 + 7) cost += 50;
      for (const [a, b] of obs.segs) cost += 1.5 * inside(a, b, bx0, by0, bx1, by1);
      if (cost < low) { low = cost; best = c; }
    }
    boxes.push([best.x - 2, best.y - h * 0.85, best.x + tw + 2, best.y + h * 0.25]);
    return { x: best.x, y: best.y, text: label.text };
  });
}

/** Les douze arêtes d'une boîte alignée sur les axes. */
export function boxItems(lo: V, hi: V, cls: Cls, dashed = false): VecItem[] {
  const c = (k: number): V => [k & 1 ? hi[0] : lo[0], k & 2 ? hi[1] : lo[1], k & 4 ? hi[2] : lo[2]];
  const out: VecItem[] = [];
  for (let k = 0; k < 8; k++) for (const bit of [1, 2, 4]) if (!(k & bit)) out.push({ kind: 'vec', a: c(k), b: c(k | bit), cls, tip: false, dashed });
  return out;
}
