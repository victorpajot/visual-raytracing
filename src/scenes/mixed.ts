/**
 * Variante de test : chaque surface mate devient le shader `matte_metal` (70 % de diffus, 30 % de
 * reflet). Sert à vérifier que les trois moteurs choisissent un lobe parmi plusieurs de la même façon
 * (tests/shaders.test.ts, fixtures/reference-shaders.json pour le Python, bench ?shader=matte_metal).
 */
import type { Scene } from '../engine/scene';

export function withMatteMetal(scene: Scene, metalWeight = 0.3, fuzz = 0.1): Scene {
  const materials = Object.fromEntries(
    Object.entries(scene.materials).map(([path, m]) => [
      path,
      m.type === 'lambertian'
        ? { type: 'shader' as const, shader: 'matte_metal', params: { Cs: m.albedo, Cm: [0.8, 0.8, 0.8] as [number, number, number], fuzz, metal_weight: metalWeight } }
        : m,
    ]),
  );
  return { ...scene, materials };
}
