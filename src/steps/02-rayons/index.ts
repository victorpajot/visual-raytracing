/** Étape 2 — Rayons et caméra (chapitre 4). */
import type { StepModule } from '../types';

export const step: StepModule = {
  id: 'rayons',
  order: 102,
  book: { volume: 1, chapter: 4, version: '4.0.2', anchor: 'rays,asimplecamera,andbackground' },
  params: [
    { id: 'focal', kind: 'range', min: 0.3, max: 3, step: 0.05, default: 1, primary: true },
    { id: 'viewportHeight', kind: 'range', min: 0.5, max: 4, step: 0.1, default: 2 },
    { id: 'width', kind: 'range', min: 16, max: 400, step: 1, default: 400 },
    { id: 'rays', kind: 'range', min: 0, max: 24, step: 1, default: 8 },
  ],
  resolution: 'scene',
  scene: (v) => {
    const focal = Number(v.focal);
    const vh = Number(v.viewportHeight);
    return {
      camera: {
        aspectRatio: 16 / 9,
        imageWidth: Number(v.width),
        // Le livre décrit la caméra par une focale et une hauteur de viewport ; c'est la même chose qu'un champ vertical.
        vfov: (2 * Math.atan(vh / 2 / focal) * 180) / Math.PI,
        lookfrom: [0, 0, 0],
        lookat: [0, 0, -1],
        vup: [0, 1, 0],
        defocusAngle: 0,
        focusDist: focal,
      },
      render: { samplesPerPixel: 1, maxDepth: 1, seed: 0, tMin: 0, integrator: 'background', jitter: false, gamma: false },
      materials: {},
      prims: [],
    };
  },
  backstage: '3d',
  backstageOptions: (v) => ({ primaryRays: Number(v.rays) }),
  requires: [],
  texts: {
    fr: {
      title: 'Rayons et caméra',
      summary:
        "Un rayon part de l'œil et traverse le centre de chaque pixel, posé sur un rectangle devant la caméra : le viewport. Le fond n'est pas une texture : sa couleur dépend seulement de la direction du rayon, du blanc vers le bleu quand il monte. Change la focale et regarde le viewport s'éloigner : l'image zoome, alors que rien n'a bougé dans la scène.",
      formula: 'P(t) = A + t·b\na = 0,5 · (ŷ + 1)\ncouleur = (1 − a)·blanc + a·bleu',
      bridge: 'Focale, film back (hauteur du viewport), ratio d’image.',
      params: { focal: 'Focale', viewportHeight: 'Hauteur du viewport', width: 'Largeur (pixels)', rays: 'Rayons affichés par ligne' },
    },
    en: {
      title: 'Rays and camera',
      summary:
        'A ray leaves the eye and goes through the centre of each pixel, laid out on a rectangle in front of the camera: the viewport. The background is not a texture: its colour only depends on the ray direction, from white to blue as it goes up. Change the focal length and watch the viewport move away: the image zooms in, yet nothing moved in the scene.',
      formula: 'P(t) = A + t·b\na = 0.5 · (ŷ + 1)\ncolor = (1 − a)·white + a·blue',
      bridge: 'Focal length, film back (viewport height), aspect ratio.',
      params: { focal: 'Focal length', viewportHeight: 'Viewport height', width: 'Width (pixels)', rays: 'Rays shown per row' },
    },
  },
};
