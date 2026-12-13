/** Étape 1 — L'image est une grille (chapitres 2 et 3). */
import type { StepModule } from '../types';
import python from '../../../python/etapes/01_grille.py?raw';
import pythonRandom from '../../../python/etapes/01_grille_aleatoire.py?raw';

export const step: StepModule = {
  id: 'grille',
  order: 101,
  book: { volume: 1, chapter: 2, chapterTo: 3, sections: ['2.1', '2.2', '3'], version: '4.0.2', anchor: 'outputanimage' },
  params: [
    { id: 'width', kind: 'range', min: 1, max: 256, step: 1, default: 8, primary: true },
    { id: 'height', kind: 'range', min: 1, max: 256, step: 1, default: 8 },
    { id: 'random', kind: 'toggle', default: false },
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
    render: { samplesPerPixel: 1, maxDepth: 1, seed: 0, tMin: 0, integrator: v.random ? 'random' : 'gradient', jitter: false, gamma: false },
    materials: {},
    prims: [],
  }),
  backstage: 'ppm',
  requires: [],
  ideaFigures: { 0: 'pixelGrid' },
  // Petites grilles pour bien voir les pixels ; 6 × 4 est celle du schéma du concept.
  // On commence petit pour voir chaque pixel ; le livre utilise 256 × 256.
  bookValues: { width: 256, height: 256 },
  presets: [
    { label: '1 px', values: { width: 1, height: 1 } },
    { label: '2 × 2', values: { width: 2, height: 2 } },
    { label: '4 × 4', values: { width: 4, height: 4 } },
    { label: '6 × 4', values: { width: 6, height: 4 } },
    { label: '8 × 8', values: { width: 8, height: 8 } },
    { label: '16 × 16', values: { width: 16, height: 16 } },
  ],
  python: (v) =>
    v.random
      ? { file: 'python/etapes/01_grille_aleatoire.py', source: pythonRandom }
      : { file: 'python/etapes/01_grille.py', source: python },
  cases: [{ random: false }, { random: true }],
  texts: {
    fr: {
      title: "L'image est une grille",
      ideas: [
        "**Une grille de pixels.** Une image peut être vue comme une grille : chaque pixel a une adresse, sa colonne i et sa ligne j, comptées depuis 0 en haut à gauche.",
        "**Un raytracer remplit chaque case.** Dans un pixel, des données : ici une couleur [r, g, b] ; en production aussi un alpha, un Z, un vecteur de mouvement, les AOV d'un EXR. Tout le travail d'un raytracer : trouver ces nombres, case par case.",
      ],
      cases: [
        {
          title: 'Un dégradé',
          text: "Le rouge augmente vers la droite, le vert vers le bas, le bleu reste à 0. En haut à gauche le pixel est noir, en bas à droite il est jaune.{{livre:C'est la première image du livre, chapitre 2, en 256 × 256.}}",
          formula: 'r = i / (image_width − 1)\ng = j / (image_height − 1)\nb = 0',
        },
        {
          title: 'Une couleur au hasard',
          text: "On remplace la règle par trois nombres tirés au hasard. La grille et les adresses ne changent pas, seules les données changent : chaque pixel est indépendant de ses voisins.",
          formula: 'r = hasard()\ng = hasard()\nb = hasard()\n\nhasard() : un nombre au hasard entre 0 et 1',
        },
      ],
      code:
        "La grille devient une liste de listes : une liste de lignes (l'axe vertical), chaque ligne étant une liste de pixels (l'axe horizontal). Le pixel devient une liste de 3 nombres. On lit donc un pixel avec `image[j][i]` : la ligne d'abord, puis la colonne.",
      render:
        "L'image produite par ce code. Change la largeur et la hauteur : la grille grossit ou rétrécit, la règle reste la même. Clique sur un pixel pour lire ses coordonnées et ses trois nombres.",
      backstage:
        "La même image écrite comme à la fin du code, dans le format le plus simple qui existe : le [PPM](https://fr.wikipedia.org/wiki/Portable_pixmap), un fichier texte avec une ligne d'en-tête (largeur, hauteur), puis les trois valeurs de chaque pixel, un pixel par ligne. Le pixel cliqué y est surligné.\n\nUn EXR range les mêmes informations, mais en binaire, en nombres flottants et avec autant de canaux qu'on veut (alpha, Z, motion, AOV).",
      params: { width: 'Largeur (pixels)', height: 'Hauteur (pixels)', random: 'Cas pratique 2 : couleur au hasard' },
    },
    en: {
      title: 'An image is a grid',
      ideas: [
        "**A grid of pixels.** An image can be seen as a grid: each pixel has an address, its column i and its row j, counted from 0 at the top left.",
        "**A ray tracer fills every cell.** In a pixel, data: here a colour [r, g, b]; in production also an alpha, a Z, a motion vector, the AOVs of an EXR. The whole job of a ray tracer: finding those numbers, cell by cell.",
      ],
      cases: [
        {
          title: 'A gradient',
          text: "Red increases to the right, green downwards, blue stays at 0. The top-left pixel is black, the bottom-right one is yellow.{{livre:The book's first image, chapter 2, at 256 × 256.}}",
          formula: 'r = i / (image_width − 1)\ng = j / (image_height − 1)\nb = 0',
        },
        {
          title: 'A random colour',
          text: "We replace the rule with three random numbers. The grid and the addresses don't change, only the data does: each pixel is independent of its neighbours.",
          formula: 'r = random()\ng = random()\nb = random()\n\nrandom(): a random number between 0 and 1',
        },
      ],
      code:
        "The grid becomes a list of lists: a list of rows (the vertical axis), each row being a list of pixels (the horizontal axis). The pixel becomes a list of 3 numbers. So we read a pixel with `image[j][i]`: the row first, then the column.",
      render:
        "The image produced by this code. Change the width and height: the grid grows or shrinks, the rule stays the same. Click a pixel to read its coordinates and its three numbers.",
      backstage:
        "The same image written as at the end of the code, in the simplest format there is: [PPM](https://en.wikipedia.org/wiki/Netpbm), a text file with a header line (width, height), then the three values of each pixel, one pixel per line. The clicked pixel is highlighted.\n\nAn EXR stores the same information, but in binary, as floating-point numbers and with as many channels as you like (alpha, Z, motion, AOVs).",
      params: { width: 'Width (pixels)', height: 'Height (pixels)', random: 'Case 2: random colour' },
    },
  },
};
