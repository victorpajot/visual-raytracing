/**
 * Description de scène unique, partagée par les deux moteurs, la vue coulisses et (plus tard)
 * le lecteur USD. Le vocabulaire suit USD dès maintenant :
 *   - un objet est une « prim » avec un chemin (/World/...), un type (Sphere) et des attributs ;
 *   - une sphère porte `radius` et un `xformOp:translate`, comme UsdGeomSphere ;
 *   - les matériaux du livre gardent leurs paramètres d'origine. La correspondance vers
 *     UsdPreviewSurface sera documentée dans docs/usd-mapping.md
 *     (approchée pour metal/dielectric, voir le PRD).
 *
 * La scène est une donnée pure (JSON sérialisable) : elle passe telle quelle aux Web Workers
 * et se compacte en buffers pour le GPU (voir gpu/pack.ts).
 */

export type Vec3Tuple = [number, number, number];

export type Material =
  | { type: 'lambertian'; albedo: Vec3Tuple }
  | { type: 'metal'; albedo: Vec3Tuple; fuzz: number }
  | { type: 'dielectric'; refractionIndex: number };

export interface SpherePrim {
  path: string;
  type: 'Sphere';
  radius: number;
  'xformOp:translate': Vec3Tuple;
  /** Chemin du matériau lié, comme une relation material:binding. */
  'material:binding': string;
}

/** Paramètres de caméra tels que le livre les expose (chapitre 12 et 13). */
export interface CameraParams {
  aspectRatio: number;
  imageWidth: number;
  /** Champ vertical en degrés. */
  vfov: number;
  lookfrom: Vec3Tuple;
  lookat: Vec3Tuple;
  vup: Vec3Tuple;
  /** Angle du cône de défocus en degrés (0 = pas de flou). */
  defocusAngle: number;
  focusDist: number;
}

export interface RenderSettings {
  samplesPerPixel: number;
  maxDepth: number;
  /** Graine globale du PRNG : même graine = mêmes images, CPU comme GPU. */
  seed: number;
  /** Borne basse de t, 0.001 dans le livre pour éviter l'acné (chapitre 9.3). */
  tMin: number;
}

export interface Scene {
  camera: CameraParams;
  render: RenderSettings;
  materials: Record<string, Material>;
  prims: SpherePrim[];
}

export function sphere(path: string, center: Vec3Tuple, radius: number, material: string): SpherePrim {
  return { path, type: 'Sphere', radius, 'xformOp:translate': center, 'material:binding': material };
}
