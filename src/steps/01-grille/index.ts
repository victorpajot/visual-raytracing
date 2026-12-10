/** Étape 1 — L'image est une grille (chapitres 2 et 3). */
import type { StepModule } from '../types';

export const step: StepModule = {
  id: 'grille',
  order: 101,
  book: { volume: 1, chapter: 2, sections: ['2.1', '2.2', '3'], version: '4.0.2', anchor: 'outputanimage' },
  params: [
    { id: 'width', kind: 'range', min: 4, max: 256, step: 1, default: 256, primary: true },
    { id: 'height', kind: 'range', min: 4, max: 256, step: 1, default: 256 },
  ],
  resolution: 'scene',
  scene: (v) => ({
    camera: {
      aspectRatio: Number(v.width) / Number(v.height),
      imageWidth: Number(v.width),
      vfov: 90,
      lookfrom: [0, 0, 0],
      lookat: [0, 0, -1],
      vup: [0, 1, 0],
      defocusAngle: 0,
      focusDist: 1,
    },
    render: { samplesPerPixel: 1, maxDepth: 1, seed: 0, tMin: 0, integrator: 'gradient', jitter: false, gamma: false },
    materials: {},
    prims: [],
  }),
  backstage: 'ppm',
  requires: [],
  texts: {
    fr: {
      title: "L'image est une grille",
      summary:
        "Avant le moindre rayon : une image n'est qu'une grille de pixels, et un pixel n'est qu'un triplet de nombres (rouge, vert, bleu). Le livre remplit la grille avec deux boucles imbriquées : le rouge augmente de gauche à droite, le vert de haut en bas. Clique sur un pixel pour lire ses coordonnées et sa valeur ; à droite, le même contenu écrit dans un fichier texte PPM.",
      formula: 'r = i / (largeur − 1)\ng = j / (hauteur − 1)\nb = 0',
      bridge: 'Résolution, valeur de pixel, formats image (le PPM est un cousin texte de l’EXR).',
      params: { width: 'Largeur (pixels)', height: 'Hauteur (pixels)' },
    },
    en: {
      title: 'An image is a grid',
      summary:
        'Before any ray: an image is just a grid of pixels, and a pixel is just three numbers (red, green, blue). The book fills the grid with two nested loops: red grows from left to right, green from top to bottom. Click a pixel to read its coordinates and value; on the right, the same content written as a PPM text file.',
      formula: 'r = i / (width − 1)\ng = j / (height − 1)\nb = 0',
      bridge: 'Resolution, pixel values, image formats (PPM is a plain-text cousin of EXR).',
      params: { width: 'Width (pixels)', height: 'Height (pixels)' },
    },
  },
};
