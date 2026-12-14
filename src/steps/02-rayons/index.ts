/** Étape 2 — Rayons et caméra (chapitre 4). */
import type { StepModule } from '../types';
import python from '../../../python/etapes/02_rayons.py?raw';
import { SENSOR_HEIGHT, SENSOR_WIDTH } from '../../app/figures/rayPixel';

export const step: StepModule = {
  id: 'rayons',
  order: 102,
  book: { volume: 1, chapter: 4, version: '4.0.2', anchor: 'rays,asimplecamera,andbackground' },
  params: [
    { id: 'focal', kind: 'range', min: 1, max: 12, step: 0.5, default: 4, primary: true },
    { id: 'sensorWidth', kind: 'range', min: 2, max: 32, step: 1, default: SENSOR_WIDTH },
    { id: 'sensorHeight', kind: 'range', min: 2, max: 32, step: 1, default: SENSOR_HEIGHT },
    { id: 'width', kind: 'range', min: 1, max: 400, step: 1, default: 8, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 100, step: 1, default: 100, tabs: ['backstage'] },
  ],
  resolution: 'scene',
  scene: (v) => {
    const focal = Number(v.focal);
    const sw = Number(v.sensorWidth);
    const sh = Number(v.sensorHeight);
    return {
      camera: {
        // Le capteur (le viewport du livre) donne le format de l'image et, avec la focale, l'angle de vue.
        aspectRatio: sw / sh,
        imageWidth: Number(v.width),
        vfov: (2 * Math.atan(sh / 2 / focal) * 180) / Math.PI,
        lookfrom: [0, 0, 0],
        lookat: [0, 0, -1],
        vup: [0, 1, 0],
        defocusAngle: 0,
        focusDist: focal,
        focalLength: focal,
        verticalAperture: sh,
      },
      render: { samplesPerPixel: 1, maxDepth: 1, seed: 0, tMin: 0, integrator: 'background', jitter: false, gamma: false },
      materials: {},
      prims: [],
    };
  },
  backstage: '3d',
  backstageOptions: (v) => ({ raysPercent: Number(v.rays) }),
  requires: [],
  ideaFigures: { 1: 'rayThroughPixel', 2: 'focal' },
  // Petites images (format 16/9) pour bien voir chaque pixel et son rayon.
  // 8 × 4 par défaut : capteur 16 × 8 (1 unité de scène = 1 mm, pour simplifier) à une focale de 4,
  // un pixel mesure 2 et tous les nombres du cas pratique sont entiers. Même champ de vision que le
  // livre (focale 1, viewport 2 de haut au format 16/9), image identique. Le capteur est libre en
  // largeur et en hauteur : le format de l'image en découle.
  bookValues: { width: 400, focal: 1, sensorWidth: (2 * 16) / 9, sensorHeight: 2 },
  presets: [
    { label: '1 px', values: { width: 1 } },
    { label: '2 px', values: { width: 2 } },
    { label: '4 px', values: { width: 4 } },
    { label: '8 px', values: { width: 8 } },
    { label: '16 px', values: { width: 16 } },
    { label: '32 px', values: { width: 32 } },
    { label: '64 px', values: { width: 64 } },
  ],
  python: { file: 'python/etapes/02_rayons.py', source: python },
  texts: {
    fr: {
      title: 'Rayons et caméra',
      ideas: [
        "**Un {{rouge:rayon}} par pixel, pour commencer, et la couleur du pixel, c'est ce que voit son {{rouge:rayon}}.** Tout le ray tracing tient là. Plus tard, on enverra plusieurs {{rouge:rayons}} par pixel et on fera la moyenne (les samples, à l'étape Antialiasing) ; d'abord, d'où part chaque {{rouge:rayon}} ?",
        "**L'{{or:œil}} et le {{ciel:capteur}}.** Les {{rouge:rayons}} partent d'un point, l'{{or:œil}}. Devant lui, un rectangle découpé en pixels : le {{ciel:capteur}}{{livre:Le livre l'appelle viewport.}}. Le {{rouge:rayon}} d'un pixel part de l'{{or:œil}} et passe par le centre de sa case : un point de départ et une {{rouge:direction}}, deux triplets, comme un pixel.",
        "**La focale.** La distance entre l'{{or:œil}} et le {{ciel:capteur}}. Sur un vrai appareil, l'{{or:œil}} est le centre optique de l'objectif et le {{ciel:capteur}} est derrière lui, image à l'envers ; un moteur de rendu 3D le pose devant, à la même distance : même image, à l'endroit.",
      ],
      cases: [
        {
          title: 'Lancer un rayon',
          worked: 'rayPixel00',
        },
        {
          title: 'La couleur du fond',
          text: "Le {{rouge:rayon}} ne touche rien, et il faut quand même une couleur pour le pixel : celle du fond. Règle choisie : un dégradé selon la hauteur du {{rouge:rayon}}, bleu en haut, blanc en bas.{{livre:Choix du livre, chapitre 4 : n'importe quelle règle ferait l'affaire.}}",
          worked: 'background',
        },
      ],
      formulaSection: {
        expr: '{{rose:P(t)}} = {{or:œil}} + {{lime:t}} · {{rouge:direction}}',
        read: "Un point du {{rouge:rayon}} : on part de l'{{or:œil}} et on avance de {{lime:t}} fois la {{rouge:direction}}.",
        terms: [
          { sym: '{{rose:P(t)}}', name: 'un point du {{rouge:rayon}}', text: 'Le point où l’on arrive pour une valeur de {{lime:t}}. Un triplet [x, y, z], comme toutes les positions.' },
          { sym: '{{or:œil}}', name: 'le point de départ', text: 'La position de la caméra, [0, 0, 0] ici. Un triplet.' },
          { sym: '{{lime:t}}', name: 'le nombre de pas', text: 'Un simple nombre. {{lime:t}} = 0 : l’{{or:œil}}. {{lime:t}} = 1 : le centre du pixel, quelle que soit la focale, puisque la {{rouge:direction}} va exactement de l’{{or:œil}} au pixel. {{lime:t}} = 2 : deux fois plus loin. {{lime:t}} négatif : derrière l’{{or:œil}}.{{livre:Le livre l’écarte au chapitre 6.}}' },
          { sym: '{{rouge:direction}}', name: 'le vecteur', text: 'Le vecteur (une flèche) qui va de l’{{or:œil}} au centre du pixel : pixel_center − {{or:œil}}, composante par composante. Un triplet aussi, mais qui décrit un déplacement, pas une position.' },
        ],
        ops: [
          { op: 'scale', sym: '{{lime:t}} · {{rouge:direction}}', text: 'Un nombre fois un vecteur : chaque composante de la {{rouge:direction}} est multipliée par {{lime:t}}, même direction, {{lime:t}} fois plus loin (pas le produit scalaire de l’étape 3, qui prend deux vecteurs).' },
          { op: 'add', sym: '{{or:œil}} + …', text: 'Composante par composante : un point plus un déplacement, on se déplace.' },
          { op: 'fit', sym: '(y + 1) / 2', text: 'Au cas pratique 2 : la hauteur y du {{rouge:rayon}}, entre −1 et 1, ramenée entre 0 et 1 pour doser le mélange du fond (un fit range).' },
        ],
        example: "Réglages par défaut, pixel (2, 1) : {{or:œil}} = [0, 0, 0], {{rouge:direction}} = [−3, 1, −4].\n\n{{rose:P(2)}} = [0, 0, 0] + 2 · [−3, 1, −4] = [−6, 2, −8]",
      },
      code:
        "La caméra devient quelques triplets : la position de l'{{or:œil}}, les deux bords du {{ciel:capteur}} et le pas d'un pixel au suivant. La boucle est celle de l'étape 1 ; seule change la façon de trouver les trois nombres : on construit la {{rouge:direction}} du {{rouge:rayon}}, puis `ray_color` en donne la couleur.",
      render:
        "Le ciel vu par la caméra. Change la focale : le {{ciel:capteur}} s'éloigne, les {{rouge:rayons}} se resserrent et l'image zoome, alors que rien n'a bougé dans la scène.",
      backstage:
        "La caméra, le {{ciel:capteur}} et une partie des {{rouge:rayons}}, en 3D. Clique sur un pixel du rendu pour afficher son {{rouge:rayon}}.",
      params: { focal: 'Focale (mm)', sensorWidth: 'Largeur du capteur (mm)', sensorHeight: 'Hauteur du capteur (mm)', width: 'Largeur de l’image (pixels)', rays: 'Rayons affichés (% des pixels)' },
    },
    en: {
      title: 'Rays and camera',
      ideas: [
        "**One {{rouge:ray}} per pixel, to begin with, and the colour of the pixel is what its {{rouge:ray}} sees.** That is all of ray tracing. Later we will send several {{rouge:rays}} per pixel and average them (the samples, in the Antialiasing step); first, where does each {{rouge:ray}} start?",
        "**The {{or:eye}} and the {{ciel:sensor}}.** Rays start from one point, the {{or:eye}}. In front of it, a rectangle cut into pixels: the {{ciel:sensor}}{{livre:The book calls it the viewport.}}. The {{rouge:ray}} of a pixel leaves the {{or:eye}} and goes through the centre of its cell: a starting point and a {{rouge:direction}}, two triplets, like a pixel.",
        "**The focal length.** The distance between the {{or:eye}} and the {{ciel:sensor}}. On a real camera the {{or:eye}} is the optical centre of the lens and the {{ciel:sensor}} sits behind it, image upside down; a 3D render engine places it in front, at the same distance: same image, upright.",
      ],
      cases: [
        {
          title: 'Casting a ray',
          worked: 'rayPixel00',
        },
        {
          title: 'The background colour',
          text: 'The {{rouge:ray}} hits nothing, and the pixel still needs a colour: the background. Chosen rule: a gradient based on the height of the {{rouge:ray}}, blue at the top, white at the bottom.{{livre:The book’s choice, chapter 4: any rule would do.}}',
          worked: 'background',
        },
      ],
      formulaSection: {
        expr: '{{rose:P(t)}} = {{or:eye}} + {{lime:t}} · {{rouge:direction}}',
        read: 'A point of the {{rouge:ray}}: start from the {{or:eye}} and move {{lime:t}} times the {{rouge:direction}}.',
        terms: [
          { sym: '{{rose:P(t)}}', name: 'a point of the {{rouge:ray}}', text: 'The point we reach for a value of {{lime:t}}. A triplet [x, y, z], like every position.' },
          { sym: '{{or:eye}}', name: 'the starting point', text: 'The position of the camera, [0, 0, 0] here. A triplet.' },
          { sym: '{{lime:t}}', name: 'the number of steps', text: 'A plain number. {{lime:t}} = 0: the {{or:eye}}. {{lime:t}} = 1: the centre of the pixel, whatever the focal length, since the {{rouge:direction}} goes exactly from the {{or:eye}} to the pixel. {{lime:t}} = 2: twice as far. Negative {{lime:t}}: behind the {{or:eye}}.{{livre:The book rules it out in chapter 6.}}' },
          { sym: '{{rouge:direction}}', name: 'the vector', text: 'The vector (an arrow) from the {{or:eye}} to the centre of the pixel: pixel_center − {{or:eye}}, component by component. A triplet too, but one that describes a move, not a position.' },
        ],
        ops: [
          { op: 'scale', sym: '{{lime:t}} · {{rouge:direction}}', text: 'A number times a vector: each component of the {{rouge:direction}} is multiplied by {{lime:t}}, same direction, {{lime:t}} times as far (not the dot product of step 3, which takes two vectors).' },
          { op: 'add', sym: '{{or:eye}} + …', text: 'Component by component: a point plus a move, we move.' },
          { op: 'fit', sym: '(y + 1) / 2', text: 'In worked example 2: the height y of the {{rouge:ray}}, between −1 and 1, brought between 0 and 1 to set the mix of the background (a fit range).' },
        ],
        example: 'Default settings, pixel (2, 1): {{or:eye}} = [0, 0, 0], {{rouge:direction}} = [−3, 1, −4].\n\n{{rose:P(2)}} = [0, 0, 0] + 2 · [−3, 1, −4] = [−6, 2, −8]',
      },
      code:
        "The camera becomes a few triplets: the position of the {{or:eye}}, the two edges of the {{ciel:sensor}} and the step from one pixel to the next. The loop is the one from step 1; only the way of finding the three numbers changes: we build the {{rouge:ray}} {{rouge:direction}}, then `ray_color` gives its colour.",
      render:
        "The sky as seen by the camera. Change the focal length: the {{ciel:sensor}} moves away, the {{rouge:rays}} get closer together and the image zooms in, yet nothing moved in the scene.",
      backstage:
        "The camera, the {{ciel:sensor}} and some of the {{rouge:rays}}, in 3D. Click a pixel in the render to show its {{rouge:ray}}.",
      params: { focal: 'Focal length (mm)', sensorWidth: 'Sensor width (mm)', sensorHeight: 'Sensor height (mm)', width: 'Image width (pixels)', rays: 'Rays shown (% of pixels)' },
    },
  },
};
