/** Étape 1 — L'image est une grille (chapitres 2 et 3). */
import type { StepModule } from '../types';
import python from '../../../python/etapes/01_grille.py?raw';
import pythonRandom from '../../../python/etapes/01_grille_aleatoire.py?raw';

export const step: StepModule = {
  id: 'grille',
  order: 101,
  book: { volume: 1, chapter: 2, sections: ['2.1', '2.2', '3'], version: '4.0.2', anchor: 'outputanimage' },
  params: [
    { id: 'width', kind: 'range', min: 4, max: 256, step: 1, default: 8, primary: true },
    { id: 'height', kind: 'range', min: 4, max: 256, step: 1, default: 8 },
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
  figure: 'pixelGrid',
  // Petites grilles pour bien voir les pixels ; 6 × 4 est celle du schéma du concept.
  // On commence petit pour voir chaque pixel ; le livre utilise 256 × 256.
  bookValues: { width: 256, height: 256 },
  presets: [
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
        "**Une grille de pixels.** Une image peut être vue comme une grille : des lignes empilées de haut en bas, des pixels alignés de gauche à droite. Chaque pixel a une adresse : sa colonne i et sa ligne j, comptées depuis 0 en haut à gauche.",
        "**Des données dans chaque pixel.** Le plus souvent une couleur (rouge, vert, bleu), mais aussi un alpha, une profondeur Z, un vecteur de mouvement… autant de canaux, comme les AOV d'un EXR. Le travail d'un raytracer : trouver ces données pour chaque case.",
      ],
      practice:
        "Ici, chaque pixel ne porte qu'une couleur : trois canaux (rouge, vert, bleu), chacun entre 0 et 1. Pour la remplir, il faut une règle qui donne ces trois nombres à partir de l'adresse (i, j). Aucun rayon pour l'instant. Deux règles possibles :",
      cases: [
        {
          title: 'Un dégradé (le livre)',
          text: "Le rouge augmente vers la droite, le vert vers le bas, le bleu reste à 0. En haut à gauche le pixel est noir, en bas à droite il est jaune.",
          formula: 'r = i / (largeur − 1)\ng = j / (hauteur − 1)\nb = 0',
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
        "La même image écrite comme à la fin du code : un fichier texte PPM, un en-tête, puis un pixel par ligne. Le pixel cliqué y est surligné.",
      bridge:
        "Cette grille, c'est la résolution que tu règles dans tes render settings (largeur × hauteur), et chaque case une valeur de pixel, comme celles qu'on lit dans Nuke.\n\nPour l'enregistrer, le livre utilise le format d'image le plus simple qui existe : le [PPM](https://fr.wikipedia.org/wiki/Portable_pixmap). C'est un fichier texte : une ligne d'en-tête (largeur, hauteur), puis les trois valeurs de chaque pixel, un pixel par ligne. On peut l'ouvrir dans un éditeur de texte et lire l'image chiffre par chiffre (c'est ce que montre l'onglet Coulisses). Un EXR range les mêmes informations, mais en binaire, en nombres flottants et avec autant de canaux qu'on veut (alpha, Z, motion, AOV).",
      params: { width: 'Largeur (pixels)', height: 'Hauteur (pixels)', random: 'Cas pratique 2 : couleur au hasard' },
    },
    en: {
      title: 'An image is a grid',
      ideas: [
        "**A grid of pixels.** An image can be seen as a grid: rows stacked from top to bottom, pixels lined up from left to right. Each pixel has an address: its column i and its row j, counted from 0 at the top left.",
        "**Data in every pixel.** Most often a colour (red, green, blue), but also an alpha, a depth Z, a motion vector… as many channels, like the AOVs of an EXR. The job of a ray tracer: finding that data for every cell.",
      ],
      practice:
        "Here, each pixel only carries a colour: three channels (red, green, blue), each between 0 and 1. To fill it, we need a rule that gives these three numbers from the address (i, j). No ray yet. Two possible rules:",
      cases: [
        {
          title: 'A gradient (the book)',
          text: "Red increases to the right, green downwards, blue stays at 0. The top-left pixel is black, the bottom-right one is yellow.",
          formula: 'r = i / (width − 1)\ng = j / (height − 1)\nb = 0',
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
        "The same image written as at the end of the code: a PPM text file, a header, then one pixel per line. The clicked pixel is highlighted.",
      bridge:
        "This grid is the resolution you set in your render settings (width × height), and each cell is a pixel value, like the ones you read in Nuke.\n\nTo save it, the book uses the simplest image format there is: [PPM](https://en.wikipedia.org/wiki/Netpbm). It is a text file: a header line (width, height), then the three values of each pixel, one pixel per line. You can open it in a text editor and read the image number by number (that is what the Backstage tab shows). An EXR stores the same information, but in binary, as floating-point numbers and with as many channels as you like (alpha, Z, motion, AOVs).",
      params: { width: 'Width (pixels)', height: 'Height (pixels)', random: 'Case 2: random colour' },
    },
  },
};
