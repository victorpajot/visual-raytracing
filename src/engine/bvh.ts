/**
 * L'arbre de boîtes du tome 2, chapitre 3 (Bounding Volume Hierarchy), construit comme le livre : la boîte
 * qui contient tous les objets, l'axe le plus long, un tri par le bord bas des boîtes, une moitié de chaque côté.
 *
 * Le livre le parcourt en récursion. Ici l'arbre est rangé à plat, dans l'ordre du parcours (un nœud, sa
 * moitié gauche, sa moitié droite), et chaque nœud connaît celui où reprendre quand son sous-arbre est
 * ignoré. Le parcours devient une boucle, la même en TypeScript et en WGSL (qui ne peut pas récurser), et
 * visite les mêmes boîtes dans le même ordre que le livre.
 */
import { Vec3 } from './vec3';

export interface Aabb {
  min: Vec3;
  max: Vec3;
}

export interface BvhNode {
  box: Aabb;
  /** Où reprendre si le rayon rate la boîte (ou une fois les objets d'une feuille testés). */
  skip: number;
  /** Les objets d'une feuille (un ou deux) ; null pour un nœud qui a deux moitiés, placées juste après lui. */
  objects: number[] | null;
  /** La profondeur dans l'arbre, 0 pour la racine. Ne sert qu'aux schémas. */
  depth: number;
}

export function unionBox(a: Aabb, b: Aabb): Aabb {
  return {
    min: new Vec3(Math.min(a.min.x, b.min.x), Math.min(a.min.y, b.min.y), Math.min(a.min.z, b.min.z)),
    max: new Vec3(Math.max(a.max.x, b.max.x), Math.max(a.max.y, b.max.y), Math.max(a.max.z, b.max.z)),
  };
}

export type Axis = 'x' | 'y' | 'z';

/** aabb::longest_axis. */
export function longestAxis(b: Aabb): Axis {
  const s = b.max.sub(b.min);
  if (s.x > s.y) return s.x > s.z ? 'x' : 'z';
  return s.y > s.z ? 'y' : 'z';
}

/** bvh_node : `boxes[k]` est la boîte de l'objet k. */
export function buildBvh(boxes: Aabb[]): BvhNode[] {
  const nodes: BvhNode[] = [];
  const build = (span: number[], depth: number) => {
    const box = span.map((k) => boxes[k]).reduce(unionBox);
    const node: BvhNode = { box, skip: 0, objects: null, depth };
    nodes.push(node);
    if (span.length <= 2) node.objects = span;
    else {
      const axis = longestAxis(box);
      const sorted = [...span].sort((a, b) => boxes[a].min[axis] - boxes[b].min[axis]);
      const mid = sorted.length >> 1;
      build(sorted.slice(0, mid), depth + 1);
      build(sorted.slice(mid), depth + 1);
    }
    node.skip = nodes.length;
  };
  if (boxes.length) build(boxes.map((_, k) => k), 0);
  return nodes;
}

/** aabb::hit, la méthode des « slabs » : sur chaque axe, l'intervalle de t passé entre les deux plans de la boîte. */
export function hitBox(b: Aabb, o: Vec3, d: Vec3, tMin: number, tMax: number): boolean {
  let lo = tMin, hi = tMax;
  // Un axe après l'autre, sans tableau ni objet : c'est la boucle la plus appelée du moteur.
  let inv = 1 / d.x, t0 = (b.min.x - o.x) * inv, t1 = (b.max.x - o.x) * inv;
  if (t0 < t1) { if (t0 > lo) lo = t0; if (t1 < hi) hi = t1; } else { if (t1 > lo) lo = t1; if (t0 < hi) hi = t0; }
  if (hi <= lo) return false;
  inv = 1 / d.y; t0 = (b.min.y - o.y) * inv; t1 = (b.max.y - o.y) * inv;
  if (t0 < t1) { if (t0 > lo) lo = t0; if (t1 < hi) hi = t1; } else { if (t1 > lo) lo = t1; if (t0 < hi) hi = t0; }
  if (hi <= lo) return false;
  inv = 1 / d.z; t0 = (b.min.z - o.z) * inv; t1 = (b.max.z - o.z) * inv;
  if (t0 < t1) { if (t0 > lo) lo = t0; if (t1 < hi) hi = t1; } else { if (t1 > lo) lo = t1; if (t0 < hi) hi = t0; }
  return hi > lo;
}
