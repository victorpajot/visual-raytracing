/** Étape 1 — L'image est une grille (chapitres 2 et 3). */
import type { StepModule } from '../types';
import python from '../../../python/etapes/01_grille.py?raw';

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
  figure: 'pixelGrid',
  // Petites grilles pour bien voir les pixels ; 6 × 4 est celle du schéma du concept.
  presets: [
    { label: '4 × 4', values: { width: 4, height: 4 } },
    { label: '6 × 4', values: { width: 6, height: 4 } },
    { label: '8 × 8', values: { width: 8, height: 8 } },
    { label: '16 × 16', values: { width: 16, height: 16 } },
  ],
  python: { file: 'python/etapes/01_grille.py', source: python },
  texts: {
    fr: {
      title: "L'image est une grille",
      concept:
        "Avant le moindre rayon, regardons ce qu'est une image. Une image peut être vue comme une grille de pixels : des lignes empilées de haut en bas, chaque ligne faite de pixels alignés de gauche à droite. Chaque pixel a donc une adresse : sa colonne i et sa ligne j, comptées à partir de 0 en haut à gauche.\n\nChaque pixel est décrit par des données. La plus courante est une couleur : combien de rouge, combien de vert, combien de bleu. Mais un pixel peut aussi porter un alpha, une profondeur (Z), un vecteur de mouvement, etc. : autant de canaux, comme les AOV d'un EXR.\n\nTout le travail d'un raytracer se résume à ça : trouver les données de chaque case de la grille.\n\nIci, on se contente de la couleur, chaque canal allant de 0 (rien) à 1 (à fond), et on y applique une règle simple, sans aucun rayon : le rouge augmente vers la droite et le vert augmente vers le bas.",
      code:
        "La grille devient une liste de listes : une liste de lignes (l'axe vertical), chaque ligne étant une liste de pixels (l'axe horizontal). Le pixel devient une liste de 3 nombres. On lit donc un pixel avec `image[j][i]` : la ligne d'abord, puis la colonne.",
      render:
        "L'image produite par ce code. Change la largeur et la hauteur : la grille grossit ou rétrécit, la règle reste la même. Clique sur un pixel pour lire ses coordonnées et ses trois nombres.",
      backstage:
        "La même image écrite comme à la fin du code : un fichier texte PPM, un en-tête, puis un pixel par ligne. Le pixel cliqué y est surligné.",
      formula: 'r = i / (largeur − 1)\ng = j / (hauteur − 1)\nb = 0',
      bridge:
        "Cette grille, c'est la résolution que tu règles dans tes render settings (largeur × hauteur), et chaque case une valeur de pixel, comme celles qu'on lit dans Nuke.\n\nPour l'enregistrer, le livre utilise le format d'image le plus simple qui existe : le [PPM](https://fr.wikipedia.org/wiki/Portable_pixmap). C'est un fichier texte : une ligne d'en-tête (largeur, hauteur), puis les trois valeurs de chaque pixel, un pixel par ligne. On peut l'ouvrir dans un éditeur de texte et lire l'image chiffre par chiffre (c'est ce que montre l'onglet Coulisses). Un EXR range les mêmes informations, mais en binaire, en nombres flottants et avec autant de canaux qu'on veut (alpha, Z, motion, AOV).",
      params: { width: 'Largeur (pixels)', height: 'Hauteur (pixels)' },
    },
    en: {
      title: 'An image is a grid',
      concept:
        "Before any ray, let's look at what an image is. An image can be seen as a grid of pixels: rows stacked from top to bottom, each row made of pixels lined up from left to right. So every pixel has an address: its column i and its row j, counted from 0 at the top left.\n\nEach pixel is described by data. The most common is a colour: how much red, how much green, how much blue. But a pixel can also carry an alpha, a depth (Z), a motion vector, and so on: as many channels, like the AOVs of an EXR.\n\nAll the work of a ray tracer comes down to this: finding the data of every cell in the grid.\n\nHere, we stick to colour, each channel going from 0 (nothing) to 1 (full), and we apply a simple rule to it, without any ray: red increases to the right and green increases downwards.",
      code:
        "The grid becomes a list of lists: a list of rows (the vertical axis), each row being a list of pixels (the horizontal axis). The pixel becomes a list of 3 numbers. So we read a pixel with `image[j][i]`: the row first, then the column.",
      render:
        "The image produced by this code. Change the width and height: the grid grows or shrinks, the rule stays the same. Click a pixel to read its coordinates and its three numbers.",
      backstage:
        "The same image written as at the end of the code: a PPM text file, a header, then one pixel per line. The clicked pixel is highlighted.",
      formula: 'r = i / (width − 1)\ng = j / (height − 1)\nb = 0',
      bridge:
        "This grid is the resolution you set in your render settings (width × height), and each cell is a pixel value, like the ones you read in Nuke.\n\nTo save it, the book uses the simplest image format there is: [PPM](https://en.wikipedia.org/wiki/Netpbm). It is a text file: a header line (width, height), then the three values of each pixel, one pixel per line. You can open it in a text editor and read the image number by number (that is what the Backstage tab shows). An EXR stores the same information, but in binary, as floating-point numbers and with as many channels as you like (alpha, Z, motion, AOVs).",
      params: { width: 'Width (pixels)', height: 'Height (pixels)' },
    },
  },
};
