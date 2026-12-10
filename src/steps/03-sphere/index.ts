/** Étape 3 — Une sphère (chapitre 5). */
import { sphere, type Scene } from '../../engine/scene';
import type { StepModule } from '../types';
import python from '../../../python/etapes/03_sphere.py?raw';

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
  python: { file: 'python/etapes/03_sphere.py', source: python },
  texts: {
    fr: {
      title: 'Une sphère',
      concept:
        "Ajoutons un objet : une sphère, définie par un centre et une taille, son rayon (au sens du cercle, rien à voir avec les rayons lancés depuis la caméra).\n\nÀ chaque rayon, le raytracer pose une seule question : est-ce que tu la touches ? Un point avance le long du rayon à mesure qu'un nombre t augmente. Il est sur la sphère quand sa distance au centre vaut exactement ce rayon.\n\nÉcrite en maths, cette condition devient une équation du second degré en t, celle du lycée. Son discriminant suffit pour répondre : négatif, pas de solution, le rayon rate ; positif ou nul, il touche. Si oui, le pixel est rouge ; sinon, on garde le ciel.",
      code:
        "`hit_sphere` traduit la question mot pour mot : trois produits scalaires pour a, b et c, puis le signe du discriminant. La boucle de l'étape 2 gagne un seul `if`. Les lignes reprises des étapes précédentes sont repliées.",
      render:
        "Le disque rouge, c'est l'ensemble des rayons qui touchent. Déplace la sphère, puis pousse-la derrière la caméra : elle apparaît quand même, car ce test ne regarde pas de quel côté de l'œil se trouve la sphère. Le correctif (ne garder que t > 0) arrive au chapitre suivant.",
      backstage:
        "Une coupe de la scène dans le plan vertical de la caméra. Change l'angle du rayon étudié et regarde le discriminant changer de signe quand le rayon quitte la sphère.",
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
      concept:
        "Let's add an object: a sphere, defined by a centre and a size, its radius.\n\nFor each ray, the ray tracer asks a single question: do you hit it? A point moves along the ray as a number t grows. It is on the sphere when its distance to the centre equals the sphere's radius.\n\nWritten as maths, this condition becomes a quadratic equation in t, the one from high school. Its discriminant is enough to answer: negative, no solution, the ray misses; positive or zero, it hits. If it hits, the pixel is red; otherwise, we keep the sky.",
      code:
        "`hit_sphere` translates the question word for word: three dot products for a, b and c, then the sign of the discriminant. The loop from step 2 gains a single `if`. Lines reused from previous steps are folded.",
      render:
        "The red disc is the set of rays that hit. Move the sphere, then push it behind the camera: it still shows up, because this test does not check on which side of the eye the sphere is. The fix (keep only t > 0) comes in the next chapter.",
      backstage:
        "A section of the scene in the camera's vertical plane. Change the angle of the studied ray and watch the discriminant change sign when the ray leaves the sphere.",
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
