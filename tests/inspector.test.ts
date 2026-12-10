import { describe, expect, it } from 'vitest';
import { inspectPixel } from '../src/app/inspector';
import { compileScene, renderRect } from '../src/engine/cpu/tracer';
import { finalScene } from '../src/scenes/final';

describe('inspecteur de pixel', () => {
  it('la moyenne des samples rejoués est exactement la couleur rendue par le moteur de référence', () => {
    const scene = finalScene({ imageWidth: 48, maxDepth: 20 });
    const cs = compileScene(scene);
    const spp = 12;
    const accum = new Float64Array(3 * cs.camera.imageWidth * cs.camera.imageHeight);
    const [i, j] = [20, 11];
    renderRect(cs, accum, i, j, i + 1, j + 1, 0, spp);
    const k = 3 * (j * cs.camera.imageWidth + i);
    const insp = inspectPixel(scene, { i, j, width: 48 }, spp);
    expect(insp.samples).toHaveLength(spp);
    insp.mean.forEach((c, n) => expect(c).toBeCloseTo(accum[k + n] / spp, 12));
    for (const s of insp.samples) expect(s.path.length).toBeGreaterThan(0);
  });
});
