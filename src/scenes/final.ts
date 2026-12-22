/**
 * Scène finale du livre (chapitre 14, « Where Next? »), la couverture.
 * Le livre la génère avec random_double() ; ici on utilise le PRNG partagé avec une graine fixe,
 * pour que la scène soit identique sur toutes les machines et dans le paquet Python.
 */
import { Rng } from '../engine/rng';
import { Vec3 } from '../engine/vec3';
import { sphere, type Material, type Scene, type SpherePrim, type Vec3Tuple } from '../engine/scene';

export interface FinalSceneOptions {
  imageWidth?: number;
  samplesPerPixel?: number;
  maxDepth?: number;
  seed?: number;
  /** Graine de placement des petites sphères (distincte de la graine de rendu). */
  layoutSeed?: number;
  /** Tome 2, chapitre 2 : les petites sphères mates montent pendant la prise de vue, d'une hauteur tirée entre 0 et 0.5. */
  bouncing?: boolean;
}

export function finalScene(opts: FinalSceneOptions = {}): Scene {
  const rng = new Rng(opts.layoutSeed ?? 1);
  const materials: Record<string, Material> = {};
  const prims: SpherePrim[] = [];

  materials['/World/Looks/ground'] = { type: 'lambertian', albedo: [0.5, 0.5, 0.5] };
  prims.push(sphere('/World/ground', [0, -1000, 0], 1000, '/World/Looks/ground'));

  const avoid = new Vec3(4, 0.2, 0);
  for (let a = -11; a < 11; a++) {
    for (let b = -11; b < 11; b++) {
      const chooseMat = rng.random();
      const center = new Vec3(a + 0.9 * rng.random(), 0.2, b + 0.9 * rng.random());
      if (center.sub(avoid).length() <= 0.9) continue;

      const name = `s_${a + 11}_${b + 11}`;
      const look = `/World/Looks/${name}`;
      let end: Vec3Tuple | undefined;
      if (chooseMat < 0.8) {
        // diffus : albedo = color::random() * color::random()
        const albedo = Vec3.random(rng).mul(Vec3.random(rng));
        materials[look] = { type: 'lambertian', albedo: albedo.toArray() };
        if (opts.bouncing) end = center.add(new Vec3(0, rng.range(0, 0.5), 0)).toArray();
      } else if (chooseMat < 0.95) {
        const albedo = Vec3.random(rng, 0.5, 1);
        const fuzz = rng.range(0, 0.5);
        materials[look] = { type: 'metal', albedo: albedo.toArray(), fuzz };
      } else {
        materials[look] = { type: 'dielectric', refractionIndex: 1.5 };
      }
      prims.push(sphere(`/World/${name}`, center.toArray(), 0.2, look, end));
    }
  }

  materials['/World/Looks/glass'] = { type: 'dielectric', refractionIndex: 1.5 };
  prims.push(sphere('/World/big_glass', [0, 1, 0], 1, '/World/Looks/glass'));
  materials['/World/Looks/brown'] = { type: 'lambertian', albedo: [0.4, 0.2, 0.1] };
  prims.push(sphere('/World/big_diffuse', [-4, 1, 0], 1, '/World/Looks/brown'));
  materials['/World/Looks/mirror'] = { type: 'metal', albedo: [0.7, 0.6, 0.5], fuzz: 0 };
  prims.push(sphere('/World/big_metal', [4, 1, 0], 1, '/World/Looks/mirror'));

  return {
    camera: {
      aspectRatio: 16 / 9,
      imageWidth: opts.imageWidth ?? 1200,
      vfov: 20,
      lookfrom: [13, 2, 3],
      lookat: [0, 0, 0],
      vup: [0, 1, 0],
      defocusAngle: 0.6,
      focusDist: 10,
    },
    render: {
      samplesPerPixel: opts.samplesPerPixel ?? 500,
      maxDepth: opts.maxDepth ?? 50,
      seed: opts.seed ?? 0,
      tMin: 0.001,
    },
    materials,
    prims,
  };
}
