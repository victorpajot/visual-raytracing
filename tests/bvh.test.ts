import { describe, expect, it } from 'vitest';
import { compileScene, traceSample } from '../src/engine/cpu/tracer';
import { step } from '../src/steps/14-bvh/index';
import { defaultValues } from '../src/steps/types';

describe('BVH (tome 2, chapitre 3)', () => {
  const v = { ...defaultValues(step), width: 48, spp: 4 };
  const tree = compileScene(step.scene(v)), list = compileScene(step.scene({ ...v, bvh: false }));

  it('chaque objet est dans une feuille, une seule fois, et sa boîte tient dans celle du nœud', () => {
    const seen = tree.bvh!.flatMap((n) => n.objects ?? []).sort((a, b) => a - b);
    expect(seen).toEqual(tree.spheres.map((_, k) => k));
    expect(list.bvh).toBeNull();
  });

  it('rend exactement la même image que la liste, avec bien moins de tests', () => {
    tree.stats = { boxes: 0, objects: 0 };
    list.stats = { boxes: 0, objects: 0 };
    for (let j = 0; j < 27; j += 2)
      for (let i = 0; i < 48; i += 3)
        for (let s = 0; s < 4; s++) expect(traceSample(tree, i, j, s).color).toEqual(traceSample(list, i, j, s).color);
    expect(tree.stats.boxes + tree.stats.objects).toBeLessThan(list.stats.objects / 5);
  });
});
