/**
 * Les données des schémas de la page OSL : la petite scène de démonstration d'un shader, et les tirages
 * du choix du lobe, faits avec le code du moteur (shaders.ts) pour que le schéma et le rendu disent la même chose.
 */
import { sphere, type Material, type Scene } from '../../engine/scene';
import { bindShader, defaultGlobals, flatten, sampleLobes, matteMetal, SHADERS } from '../../engine/shaders';
import { TILES_OSL } from '../../scenes/mixed';
import { Rng, sampleSeed } from '../../engine/rng';
import { Vec3 } from '../../engine/vec3';

/** Une sphère au shader étudié, posée sur un sol gris, une petite sphère rouge derrière (pour lire le reflet et la réfraction). */
export function previewScene(material: Material, width = 240, spp = 32): Scene {
  return {
    camera: {
      aspectRatio: 3 / 2,
      imageWidth: width,
      vfov: 50,
      lookfrom: [0, 0.35, 1.6],
      lookat: [0, 0, -1],
      vup: [0, 1, 0],
      defocusAngle: 0,
      focusDist: 1,
    },
    render: { samplesPerPixel: spp, maxDepth: 12, seed: 0, tMin: 0.001, integrator: 'path', jitter: true, gamma: true, diffuse: 'lambert' },
    materials: {
      '/World/Looks/shader': material,
      '/World/Looks/ground': { type: 'lambertian', albedo: [0.5, 0.5, 0.5] },
      '/World/Looks/red': { type: 'lambertian', albedo: [0.7, 0.1, 0.1] },
    },
    prims: [
      sphere('/World/subject', [0, 0, -1], 0.5, '/World/Looks/shader'),
      sphere('/World/red', [0.75, -0.25, -2], 0.25, '/World/Looks/red'),
      sphere('/World/ground', [0, -100.5, -1], 100, '/World/Looks/ground'),
    ],
  };
}

/** Les matériaux montrés dans la galerie : un par shader du livre. */
export const GALLERY: { shader: 'matte' | 'metal' | 'glass'; material: Material }[] = [
  { shader: 'matte', material: { type: 'shader', shader: 'matte', params: { Cs: [0.1, 0.2, 0.5] } } },
  { shader: 'metal', material: { type: 'shader', shader: 'metal', params: { Cs: [0.8, 0.6, 0.2], fuzz: 0.2 } } },
  { shader: 'glass', material: { type: 'shader', shader: 'glass', params: { ior: 1.5 } } },
];

/** Les sources de départ de l'éditeur : les trois shaders du livre, et un motif qui lit P. */
export const EDITOR_PRESETS: { name: string; source: string; params: Record<string, number | [number, number, number]> }[] = [
  { name: 'matte', source: SHADERS.matte.osl, params: { Cs: [0.1, 0.2, 0.5] } },
  { name: 'metal', source: SHADERS.metal.osl, params: { Cs: [0.8, 0.6, 0.2], fuzz: 0.2 } },
  { name: 'glass', source: SHADERS.glass.osl, params: { ior: 1.5 } },
  { name: 'tiles', source: TILES_OSL, params: { Cs: [0.1, 0.2, 0.5], scale: 8 } },
];

export const MIX_CS: [number, number, number] = [0.5, 0.5, 0.5];
export const MIX_CM: [number, number, number] = [0.8, 0.8, 0.8];

export function mixMaterial(metalWeight: number): Material {
  return { type: 'shader', shader: 'matte_metal', params: { Cs: MIX_CS, Cm: MIX_CM, fuzz: 0, metal_weight: metalWeight } };
}

export interface LobeRow {
  id: string;
  /** Poids du lobe (moyenne RVB : les couleurs sont grises ici). */
  weight: number;
  probability: number;
  /** Nombre de tirages tombés sur ce lobe. */
  draws: number;
  /** Ce que rapporte un tirage de ce lobe : poids ÷ probabilité. */
  perDraw: number;
}

/** N tirages du shader matte_metal, avec l'adaptateur du moteur : combien sur chaque lobe, et ce qu'ils rapportent. */
export function lobeDraws(metalWeight: number, n: number): { rows: LobeRow[]; mean: number } {
  const { params } = bindShader(mixMaterial(metalWeight));
  const lobes = flatten(matteMetal.surface(defaultGlobals(), params, { diffuse: 'lambert' }));
  const mean = (c: Vec3) => (c.x + c.y + c.z) / 3;
  const total = lobes.reduce((s, l) => s + Math.max(0, mean(l.weight)), 0);
  const rows: LobeRow[] = lobes.map((l) => {
    const w = Math.max(0, mean(l.weight));
    const p = total > 0 ? w / total : 0;
    return { id: l.id, weight: w, probability: p, draws: 0, perDraw: p > 0 ? w / p : 0 };
  });
  const normal = new Vec3(0, 1, 0);
  const dirIn = new Vec3(0.6, -0.8, 0);
  let sum = 0;
  let count = 0;
  for (let k = 0; k < n; k++) {
    const s = sampleLobes(lobes, dirIn, normal, new Rng(sampleSeed(11, k, 0)));
    if (!s) continue;
    rows[s.lobe].draws++;
    sum += mean(s.weight);
    count++;
  }
  return { rows, mean: count ? sum / count : 0 };
}
