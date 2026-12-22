/** La Cornell box en traits, pour les schémas 3D des étapes 18 à 20 : la pièce, sa lampe, et la vue de sa caméra. */
import type { V } from './rayPixel';
import { boxItems, type VecItem } from './vecScene';

const S = 555;
const wall = (pts: V[], cls: 'red' | 'vert' | 'or'): VecItem => ({ kind: 'poly', pts, cls });

/** `lampSize` = le même facteur que dans la scène (cornellBox). */
export function roomItems(lampSize = 1): VecItem[] {
  const w = 65 * lampSize, d = 52.5 * lampSize, y = 554;
  return [
    ...boxItems([0, 0, 0], [S, S, S], 'pale'),
    wall([[S, 0, 0], [S, S, 0], [S, S, S], [S, 0, S]], 'vert'),
    wall([[0, 0, 0], [0, S, 0], [0, S, S], [0, 0, S]], 'red'),
    wall([[278 - w, y, 279.5 - d], [278 + w, y, 279.5 - d], [278 + w, y, 279.5 + d], [278 - w, y, 279.5 + d]], 'or'),
  ];
}
export const ROOM_FIT: V[] = [0, S].flatMap((x) => [0, S].flatMap((y) => [0, S].map((z): V => [x, y, z])));
/** La caméra du livre regarde vers +z : la vue de départ fait un demi-tour, un peu de côté. */
export const ROOM_HOME = { yaw: Math.PI - 0.45, pitch: 0.22 };

/** Le nom des murs, par chemin de prim. */
export const ROOM_NAMES: Record<'fr' | 'en', Record<string, string>> = {
  fr: { green_wall: 'le mur vert', red_wall: 'le mur rouge', lamp: 'la lampe', floor: 'le sol', ceiling: 'le plafond', back_wall: 'le mur du fond' },
  en: { green_wall: 'the green wall', red_wall: 'the red wall', lamp: 'the lamp', floor: 'the floor', ceiling: 'the ceiling', back_wall: 'the back wall' },
};
