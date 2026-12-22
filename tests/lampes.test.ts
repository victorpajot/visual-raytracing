import { describe, expect, it } from 'vitest';
import { compileScene, traceSample } from '../src/engine/cpu/tracer';
import { Vec3 } from '../src/engine/vec3';
import { step } from '../src/steps/18-lampes/index';
import { defaultValues } from '../src/steps/types';

const at = (v: object) => compileScene(step.scene({ ...defaultValues(step), width: 20, depth: 8, ...v }));
const mean = (cs: ReturnType<typeof at>, spp: number) => {
  let sum = Vec3.zero;
  const { imageWidth: W, imageHeight: H } = cs.camera;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) for (let s = 0; s < spp; s++) sum = sum.add(traceSample(cs, i, j, s).color);
  return sum.scale(1 / (W * H * spp));
};

describe('lampes (tome 2, chapitre 7)', () => {
  it('un chemin rapporte la lumière de la lampe s’il finit dessus, du noir sinon', () => {
    const cs = at({});
    let lit = 0;
    for (let k = 0; k < 4000; k++) {
      const { color, path } = traceSample(cs, k % 20, Math.floor(k / 20) % 20, Math.floor(k / 400), true);
      const found = path!.at(-1)!.event === 'light';
      if (found) lit++;
      expect(color.x > 0).toBe(found);
    }
    expect(lit).toBeGreaterThan(60);
  });

  it('avec un segment par chemin, on ne voit que la lampe ; sans lampe touchable, une image noire', () => {
    const cs = at({ depth: 1 });
    for (let j = 0; j < 20; j++) for (let i = 0; i < 20; i++) expect([0, 15]).toContain(traceSample(cs, i, j, 0).color.x);
  });

  it('agrandir la lampe ne change pas la quantité de lumière dans la pièce', () => {
    // Les pixels du bas, où la lampe n'est jamais vue directement.
    const room = (lampSize: number) => {
      const cs = at({ lampSize, depth: 4 });
      let sum = 0;
      for (let j = 12; j < 20; j++) for (let i = 0; i < 20; i++) for (let s = 0; s < 400; s++) sum += traceSample(cs, i, j, s).color.y;
      return sum / (160 * 400);
    };
    const small = room(1), large = room(2);
    expect(Math.abs(large / small - 1)).toBeLessThan(0.1);
  });

  it('les deux lampes éclairent plus que la première seule', () => {
    expect(mean(at({ scene: 'two' }), 20).x).toBeGreaterThan(mean(at({ scene: 'lamp' }), 20).x);
  });
});
