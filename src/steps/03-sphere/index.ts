/** Étape 3 — Une sphère (chapitre 5). */
import { sphere, type Scene } from '../../engine/scene';
import type { StepModule } from '../types';

export const step: StepModule = {
  id: 'sphere',
  order: 103,
  book: { volume: 1, chapter: 5, version: '4.0.2', anchor: 'addingasphere' },
  params: [
    { id: 'sphereZ', kind: 'range', min: -3, max: 2, step: 0.05, default: -1, primary: true },
    { id: 'sphereY', kind: 'range', min: -1, max: 1, step: 0.05, default: 0 },
    { id: 'negativeT', kind: 'toggle', default: true },
    { id: 'rayAngle', kind: 'range', min: -45, max: 45, step: 0.5, default: 10 },
  ],
  scene: (v): Scene => ({
    camera: {
      aspectRatio: 16 / 9,
      imageWidth: 400,
      vfov: 90,
      lookfrom: [0, 0, 0],
      lookat: [0, 0, -1],
      vup: [0, 1, 0],
      defocusAngle: 0,
      focusDist: 1,
    },
    render: {
      samplesPerPixel: 1,
      maxDepth: 1,
      seed: 0,
      // Chapitre 5 : on teste seulement « le rayon coupe-t-il la sphère ? », même derrière la caméra.
      tMin: v.negativeT ? -Infinity : 0,
      integrator: 'flat',
      jitter: false,
      gamma: false,
    },
    materials: { '/World/Looks/red': { type: 'lambertian', albedo: [1, 0, 0] } },
    prims: [sphere('/World/sphere', [0, Number(v.sphereY), Number(v.sphereZ)], 0.5, '/World/Looks/red')],
  }),
  backstage: 'section2d',
  backstageOptions: (v) => ({ sectionRayAngle: Number(v.rayAngle) }),
  requires: [],
  texts: {
    fr: {
      title: 'Une sphère',
      summary:
        "Pour savoir si un rayon touche une sphère, on résout une équation du second degré en t. Le discriminant dit tout : négatif, le rayon rate ; nul, il frôle ; positif, il entre et ressort. À ce stade le livre ne regarde que le signe du discriminant. Pousse la sphère derrière la caméra : elle apparaît quand même, car le rayon prolongé vers l'arrière la coupe aussi. Le correctif (ne garder que t > 0) arrive au chapitre suivant.",
      formula: '(b·b)·t² − 2·b·(C − Q)·t + (C − Q)·(C − Q) − r² = 0\ndiscriminant = h² − a·c',
      bridge: 'Test d’intersection, coût par objet (chaque rayon teste chaque sphère).',
      params: {
        sphereZ: 'Position de la sphère (z)',
        sphereY: 'Position de la sphère (y)',
        negativeT: 'Accepter t négatif (comme le chap. 5)',
        rayAngle: 'Angle du rayon en coupe (°)',
      },
    },
    en: {
      title: 'A sphere',
      summary:
        'To know whether a ray hits a sphere, we solve a quadratic equation in t. The discriminant says it all: negative, the ray misses; zero, it grazes; positive, it goes in and out. At this stage the book only looks at the sign of the discriminant. Push the sphere behind the camera: it still shows up, because the ray extended backwards hits it too. The fix (keep only t > 0) comes in the next chapter.',
      formula: '(b·b)·t² − 2·b·(C − Q)·t + (C − Q)·(C − Q) − r² = 0\ndiscriminant = h² − a·c',
      bridge: 'Intersection test, per-object cost (every ray tests every sphere).',
      params: {
        sphereZ: 'Sphere position (z)',
        sphereY: 'Sphere position (y)',
        negativeT: 'Accept negative t (as in ch. 5)',
        rayAngle: 'Section ray angle (°)',
      },
    },
  },
};
