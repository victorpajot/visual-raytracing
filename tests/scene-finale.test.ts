import { describe, expect, it } from 'vitest';
import { compileScene, hitWorld, sceneBvh, traceSample } from '../src/engine/cpu/tracer';
import { Vec3 } from '../src/engine/vec3';
import { step } from '../src/steps/21-scene-finale/index';
import { defaultValues } from '../src/steps/types';

const scene = step.scene({ ...defaultValues(step), width: 24, depth: 8 });

describe('scène finale du tome 2 (chapitre 10)', () => {
  it('contient tout ce que le livre y met', () => {
    const count = (f: (p: (typeof scene.prims)[number]) => boolean) => scene.prims.filter(f).length;
    expect([count((p) => p.type === 'Box'), count((p) => p.type === 'Quad'), count((p) => p.path.startsWith('/World/cluster/')), count((p) => p.type !== 'Quad' && !!p.density)]).toEqual([400, 1, 1000, 2]);
  });

  it('l’arbre laisse les volumes dehors, chacun sur un nœud à lui, après les surfaces', () => {
    const nodes = sceneBvh(scene), n = scene.prims.length;
    expect(nodes.slice(-2).map((k) => k.objects)).toEqual([[n - 2], [n - 1]]);
    expect(nodes[0].skip).toBe(nodes.length - 2);
    expect(nodes.at(-1)!.skip).toBe(nodes.length);
    // Sans la brume, la racine tient dans la scène.
    expect(nodes[0].box.min.x).toBeGreaterThan(-1001);
  });

  it('avec l’arbre ou avec la liste, les mêmes couleurs au bit près', () => {
    const tree = compileScene(scene), list = compileScene({ ...scene, render: { ...scene.render, accel: 'list' } });
    for (let k = 0; k < 576; k += 7) expect(traceSample(tree, k % 24, Math.floor(k / 24), 0).color).toEqual(traceSample(list, k % 24, Math.floor(k / 24), 0).color);
  });

  it('sans générateur, la brume est transparente', () => {
    expect(hitWorld(compileScene(scene), { origin: new Vec3(0, 600, -900), direction: new Vec3(0, 1, 0) }, 0.001, Infinity)).toBeNull();
  });
});
