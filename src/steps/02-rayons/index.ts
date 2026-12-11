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
    { id: 'width', kind: 'range', min: 1, max: 400, step: 1, default: 8 },
    { id: 'rays', kind: 'range', min: 0, max: 24, step: 1, default: 8 },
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
      },
      render: { samplesPerPixel: 1, maxDepth: 1, seed: 0, tMin: 0, integrator: 'background', jitter: false, gamma: false },
      materials: {},
      prims: [],
    };
  },
  backstage: '3d',
  backstageOptions: (v) => ({ primaryRays: Number(v.rays) }),
  requires: [],
  figure: ['rayThroughPixel', 'focal'],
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
        "**Une caméra et son {{ciel:capteur}}.** Devant l'{{or:œil}}, on pose un rectangle : le {{ciel:capteur}} (le livre l'appelle viewport), posé dans la scène et mesuré en unités de scène. Pour simplifier, ici 1 unité = 1 mm : capteur de 16 × 8 mm, focale de 4 mm. Les pixels disent seulement en combien de cases on le découpe.",
        "**La focale, comme sur un vrai appareil.** La distance entre l'{{or:œil}} et le {{ciel:capteur}}. Dans un appareil, le capteur est derrière le trou et l'image s'y forme à l'envers ; un moteur de rendu 3D le pose devant, à la même distance : mêmes rayons, même angle de vue, image à l'endroit.",
        "**Un {{rouge:rayon}} par pixel.** Une demi-droite qui part de l'{{or:œil}} et passe par le centre de la case. Elle se décrit par un point de départ et une direction : deux triplets de nombres, comme un pixel.",
        "**La couleur du pixel, c'est ce que voit son {{rouge:rayon}}.**",
      ],
      cases: [
        {
          title: "Le rayon d'un pixel, pas à pas",
          worked: 'rayPixel00',
        },
        {
          title: 'La couleur du fond',
          text: "La scène est encore vide : les rayons ne touchent rien. Pour leur donner quand même une couleur, le livre choisit un fond en dégradé : plus le rayon pointe vers le haut, plus il est bleu ; plus il pointe vers le bas, plus il est blanc. C'est un choix arbitraire, l'équivalent d'un dôme d'environnement minimal, qui sert de test : si le dégradé était à l'envers, la caméra le serait aussi.",
          formula: 'a = 0,5 × (y + 1)\ny : hauteur de la direction, entre −1 et 1\ncouleur = (1 − a) × blanc + a × bleu\n\na = 0 : blanc (rayon vers le bas), a = 1 : bleu (rayon vers le haut)',
        },
      ],
      formulaSection: {
        expr: '{{rouge:P(t)}} = {{or:œil}} + t · {{rouge:direction}}',
        read: "Un point du {{rouge:rayon}} : on part de l'{{or:œil}} et on avance de t fois la {{rouge:direction}}.",
        terms: [
          { sym: '{{rouge:P(t)}}', name: 'un point du rayon', text: 'Le point où l’on arrive pour une valeur de t. Un triplet [x, y, z], comme toutes les positions.' },
          { sym: '{{or:œil}}', name: 'le point de départ', text: 'La position de la caméra, [0, 0, 0] ici. Un triplet.' },
          { sym: 't', name: 'le nombre de pas', text: 'Un simple nombre. t = 0 : on est sur l’œil. t = 1 : sur le centre du pixel, quelle que soit la focale, car la direction n’est pas ramenée à 1 : elle va exactement de l’œil au pixel. t = 2 : deux fois plus loin. t négatif : derrière l’œil, on l’ignore.' },
          { sym: '{{rouge:direction}}', name: 'la flèche', text: 'Le vecteur qui va de l’œil au centre du pixel : pixel_center − œil. Un triplet aussi, mais qui décrit un déplacement, pas une position.' },
        ],
        ops: [
          { sym: 't · {{rouge:direction}}', name: 'multiplier une flèche par un nombre', text: 'Chaque composante est multipliée par t : t · [x, y, z] = [t·x, t·y, t·z]. La flèche garde sa direction, sa longueur est multipliée par t. Ce n’est pas le produit scalaire (deux flèches → un nombre), qui arrive à l’étape 3.' },
          { sym: '{{or:œil}} + …', name: 'ajouter deux triplets', text: 'Composante par composante : [a, b, c] + [x, y, z] = [a + x, b + y, c + z]. Un point plus un déplacement : on se déplace.' },
          { sym: 'pixel_center − {{or:œil}}', name: 'soustraire deux points', text: 'Même chose avec des moins : la flèche qui va du premier point au second.' },
        ],
        example: "Réglages par défaut, pixel (0, 0) : œil = [0, 0, 0], direction = [−7, 3, −4].\n\nP(2) = [0, 0, 0] + 2 · [−7, 3, −4] = [−14, 6, −8]",
      },
      code:
        "La caméra devient quelques triplets : la position de l'œil, les deux bords du viewport et le pas d'un pixel au suivant. La boucle est celle de l'étape 1 ; seule change la façon de trouver les trois nombres : on construit la direction du rayon, puis `ray_color` en donne la couleur.",
      render:
        "Le ciel vu par la caméra. Change la focale : le capteur s'éloigne, les rayons se resserrent et l'image zoome, alors que rien n'a bougé dans la scène.",
      backstage:
        "La caméra, le capteur et une partie des rayons, en 3D. Clique sur un pixel du rendu pour afficher son rayon.",
      bridge: 'Focale et film back en mm ; le ratio d’image vient du capteur.',
      params: { focal: 'Focale (mm)', sensorWidth: 'Largeur du capteur (mm)', sensorHeight: 'Hauteur du capteur (mm)', width: 'Largeur de l’image (pixels)', rays: 'Rayons affichés par ligne' },
    },
    en: {
      title: 'Rays and camera',
      ideas: [
        "**A camera and its {{ciel:sensor}}.** In front of the {{or:eye}}, we place a rectangle: the {{ciel:sensor}} (the book calls it the viewport), placed in the scene and measured in scene units. To keep it simple, here 1 unit = 1 mm: a 16 × 8 mm sensor, a 4 mm focal length. The pixels only say how many cells we cut it into.",
        "**The focal length, as on a real camera.** The distance between the {{or:eye}} and the {{ciel:sensor}}. In a camera the sensor sits behind the pinhole and the image forms upside down; a 3D render engine places it in front, at the same distance: same rays, same angle of view, upright image.",
        "**One {{rouge:ray}} per pixel.** A half-line that leaves the {{or:eye}} and goes through the centre of the cell. It is described by a starting point and a direction: two triplets of numbers, like a pixel.",
        "**The colour of the pixel is what its {{rouge:ray}} sees.**",
      ],
      cases: [
        {
          title: 'The ray of one pixel, step by step',
          worked: 'rayPixel00',
        },
        {
          title: 'The background colour',
          text: 'The scene is still empty: the rays hit nothing. To give them a colour anyway, the book picks a gradient background: the more the ray points up, the bluer; the more it points down, the whiter. It is an arbitrary choice, the equivalent of a minimal environment dome, and it works as a test: if the gradient were upside down, so would the camera.',
          formula: 'a = 0.5 × (y + 1)\ny: height of the direction, between −1 and 1\ncolor = (1 − a) × white + a × blue\n\na = 0: white (ray pointing down), a = 1: blue (ray pointing up)',
        },
      ],
      formulaSection: {
        expr: '{{rouge:P(t)}} = {{or:eye}} + t · {{rouge:direction}}',
        read: 'A point of the {{rouge:ray}}: start from the {{or:eye}} and move t times the {{rouge:direction}}.',
        terms: [
          { sym: '{{rouge:P(t)}}', name: 'a point of the ray', text: 'The point we reach for a value of t. A triplet [x, y, z], like every position.' },
          { sym: '{{or:eye}}', name: 'the starting point', text: 'The position of the camera, [0, 0, 0] here. A triplet.' },
          { sym: 't', name: 'the number of steps', text: 'A plain number. t = 0: we are on the eye. t = 1: on the centre of the pixel, whatever the focal length, because the direction is not scaled to 1: it goes exactly from the eye to the pixel. t = 2: twice as far. Negative t: behind the eye, we ignore it.' },
          { sym: '{{rouge:direction}}', name: 'the arrow', text: 'The vector from the eye to the centre of the pixel: pixel_center − eye. A triplet too, but one that describes a move, not a position.' },
        ],
        ops: [
          { sym: 't · {{rouge:direction}}', name: 'multiply an arrow by a number', text: 'Each component is multiplied by t: t · [x, y, z] = [t·x, t·y, t·z]. The arrow keeps its direction, its length is multiplied by t. This is not the dot product (two arrows → one number), which comes in step 3.' },
          { sym: '{{or:eye}} + …', name: 'add two triplets', text: 'Component by component: [a, b, c] + [x, y, z] = [a + x, b + y, c + z]. A point plus a move: we move.' },
          { sym: 'pixel_center − {{or:eye}}', name: 'subtract two points', text: 'Same thing with minuses: the arrow from the first point to the second.' },
        ],
        example: 'Default settings, pixel (0, 0): eye = [0, 0, 0], direction = [−7, 3, −4].\n\nP(2) = [0, 0, 0] + 2 · [−7, 3, −4] = [−14, 6, −8]',
      },
      code:
        "The camera becomes a few triplets: the position of the eye, the two edges of the viewport and the step from one pixel to the next. The loop is the one from step 1; only the way of finding the three numbers changes: we build the ray direction, then `ray_color` gives its colour.",
      render:
        "The sky as seen by the camera. Change the focal length: the sensor moves away, the rays get closer together and the image zooms in, yet nothing moved in the scene.",
      backstage:
        "The camera, the sensor and some of the rays, in 3D. Click a pixel in the render to show its ray.",
      bridge: 'Focal length and film back in mm; the aspect ratio comes from the sensor.',
      params: { focal: 'Focal length (mm)', sensorWidth: 'Sensor width (mm)', sensorHeight: 'Sensor height (mm)', width: 'Image width (pixels)', rays: 'Rays shown per row' },
    },
  },
};
