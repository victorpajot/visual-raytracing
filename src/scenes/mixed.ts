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

/**
 * Un motif OSL qui lit P et I : des carreaux (mod, floor, mix), un sur deux plus sombre, les autres avec un reflet.
 * Le shader change d'un point à l'autre : le GPU l'exécute en WGSL généré (osl/wgsl.ts) au lieu de lire
 * une table de lobes. Sert à la parité CPU / GPU du lecteur OSL (bench ?shader=osl).
 */
export const TILES_OSL = `surface tiles
    [[ string help = "Tiles from P: every other tile darker, the others with a reflection" ]]
(
    color Cs = 0.5,
    float scale = 6 [[ float min = 1, float max = 40 ]]
)
{
    float s = mod(floor(scale * P[0]) + floor(scale * P[2]), 2);
    color c = mix(Cs, 0.5 * Cs, s);
    if (s > 0.5)
        Ci = c * diffuse(N);
    else
        Ci = 0.7 * c * diffuse(N) + 0.3 * reflection(N, 0.1 + 0.1 * abs(dot(normalize(I), N)));
}`;

export function withOslTiles(scene: Scene): Scene {
  const materials = Object.fromEntries(
    Object.entries(scene.materials).map(([path, m]) => [
      path,
      m.type === 'lambertian' ? { type: 'shader' as const, shader: 'tiles', osl: TILES_OSL, params: { Cs: m.albedo } } : m,
    ]),
  );
  return { ...scene, materials };
}
