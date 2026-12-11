/** Étape 2 — Rayons et caméra (chapitre 4). */
import type { StepModule } from '../types';
import python from '../../../python/etapes/02_rayons.py?raw';
import { VIEWPORT_HEIGHT } from '../../app/figures/rayPixel';

export const step: StepModule = {
  id: 'rayons',
  order: 102,
  book: { volume: 1, chapter: 4, version: '4.0.2', anchor: 'rays,asimplecamera,andbackground' },
  params: [
    { id: 'focal', kind: 'range', min: 1, max: 12, step: 0.5, default: 4, primary: true },
    { id: 'viewportHeight', kind: 'range', min: 2, max: 16, step: 1, default: VIEWPORT_HEIGHT },
    { id: 'width', kind: 'range', min: 8, max: 400, step: 1, default: 8 },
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
  figure: 'rayThroughPixel',
  // Petites images (format 16/9) pour bien voir chaque pixel et son rayon.
  // 8 × 4 par défaut, viewport 16 × 8 à une focale de 4 : un pixel mesure 2, et tous les nombres
  // du cas pratique (coin, pas, centre du pixel, direction) sont entiers. Même champ de vision que
  // le livre (focale 1, viewport de hauteur 2), image identique. Les trois réglages de la caméra
  // (focale, hauteur du viewport, largeur en pixels) restent accessibles : ce sont les trois rôles.
  bookValues: { width: 400, focal: 1, viewportHeight: 2 },
  presets: [
    { label: '8 × 4', values: { width: 8 } },
    { label: '16 × 9', values: { width: 16 } },
    { label: '32 × 18', values: { width: 32 } },
    { label: '64 × 36', values: { width: 64 } },
  ],
  python: { file: 'python/etapes/02_rayons.py', source: python },
  texts: {
    fr: {
      title: 'Rayons et caméra',
      ideas: [
        "**Une caméra et son viewport.** Devant l'œil, on pose un rectangle : le viewport. Il joue le rôle du capteur, mais posé dans la scène, devant l'œil : il se mesure en unités de scène (16 × 8 par défaut), pas en millimètres ni en pixels. Les pixels disent seulement en combien de cases on le découpe.",
        "**Un rayon par pixel.** Une demi-droite qui part de l'œil et passe par le centre de la case. Elle se décrit par un point de départ et une direction : deux triplets de nombres, comme un pixel.",
        "**La couleur du pixel, c'est ce que voit son rayon.**",
      ],
      cases: [
        {
          title: "Le rayon d'un pixel, pas à pas",
          text: "Le calcul complet d'un rayon, ligne par ligne, avec les valeurs réelles. Elles suivent les réglages de l'onglet Rendu : change la focale ou passe aux valeurs du livre (400 × 225), et reviens ici.",
          worked: 'rayPixel00',
        },
        {
          title: 'La couleur du fond',
          text: "La scène est encore vide : les rayons ne touchent rien. Pour leur donner quand même une couleur, le livre choisit un fond en dégradé : plus le rayon pointe vers le haut, plus il est bleu ; plus il pointe vers le bas, plus il est blanc. C'est un choix arbitraire, l'équivalent d'un dôme d'environnement minimal, qui sert de test : si le dégradé était à l'envers, la caméra le serait aussi.",
          formula: 'a = 0,5 × (y + 1)\ny : hauteur de la direction, entre −1 et 1\ncouleur = (1 − a) × blanc + a × bleu\n\na = 0 : blanc (rayon vers le bas), a = 1 : bleu (rayon vers le haut)',
        },
      ],
      code:
        "La caméra devient quelques triplets : la position de l'œil, les deux bords du viewport et le pas d'un pixel au suivant. La boucle est celle de l'étape 1 ; seule change la façon de trouver les trois nombres : on construit la direction du rayon, puis `ray_color` en donne la couleur.",
      render:
        "Le ciel vu par la caméra. Change la focale : le viewport s'éloigne, les rayons se resserrent et l'image zoome, alors que rien n'a bougé dans la scène.",
      backstage:
        "La caméra, le viewport et une partie des rayons, en 3D. Clique sur un pixel du rendu pour afficher son rayon.",
      bridge: 'Focale et film back : seul leur rapport compte (8 / 4 = 24 mm / 12 mm) ; ratio d’image.',
      params: { focal: 'Focale', viewportHeight: 'Hauteur du viewport (unités de scène)', width: 'Largeur (pixels)', rays: 'Rayons affichés par ligne' },
    },
    en: {
      title: 'Rays and camera',
      ideas: [
        "**A camera and its viewport.** In front of the eye, we place a rectangle: the viewport. It plays the role of the sensor, but placed in the scene, in front of the eye: it is measured in scene units (16 × 8 by default), not in millimetres nor in pixels. The pixels only say how many cells we cut it into.",
        "**One ray per pixel.** A half-line that leaves the eye and goes through the centre of the cell. It is described by a starting point and a direction: two triplets of numbers, like a pixel.",
        "**The colour of the pixel is what its ray sees.**",
      ],
      cases: [
        {
          title: 'The ray of one pixel, step by step',
          text: 'The full computation of one ray, line by line, with the actual values. They follow the settings of the Render tab: change the focal length or switch to the book values (400 × 225), and come back here.',
          worked: 'rayPixel00',
        },
        {
          title: 'The background colour',
          text: 'The scene is still empty: the rays hit nothing. To give them a colour anyway, the book picks a gradient background: the more the ray points up, the bluer; the more it points down, the whiter. It is an arbitrary choice, the equivalent of a minimal environment dome, and it works as a test: if the gradient were upside down, so would the camera.',
          formula: 'a = 0.5 × (y + 1)\ny: height of the direction, between −1 and 1\ncolor = (1 − a) × white + a × blue\n\na = 0: white (ray pointing down), a = 1: blue (ray pointing up)',
        },
      ],
      code:
        "The camera becomes a few triplets: the position of the eye, the two edges of the viewport and the step from one pixel to the next. The loop is the one from step 1; only the way of finding the three numbers changes: we build the ray direction, then `ray_color` gives its colour.",
      render:
        "The sky as seen by the camera. Change the focal length: the viewport moves away, the rays get closer together and the image zooms in, yet nothing moved in the scene.",
      backstage:
        "The camera, the viewport and some of the rays, in 3D. Click a pixel in the render to show its ray.",
      bridge: 'Focal length and film back: only their ratio matters (8 / 4 = 24 mm / 12 mm); aspect ratio.',
      params: { focal: 'Focal length', viewportHeight: 'Viewport height (scene units)', width: 'Width (pixels)', rays: 'Rays shown per row' },
    },
  },
};
