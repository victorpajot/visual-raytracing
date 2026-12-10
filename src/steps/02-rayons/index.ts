/** Étape 2 — Rayons et caméra (chapitre 4). */
import type { StepModule } from '../types';
import python from '../../../python/etapes/02_rayons.py?raw';

export const step: StepModule = {
  id: 'rayons',
  order: 102,
  book: { volume: 1, chapter: 4, version: '4.0.2', anchor: 'rays,asimplecamera,andbackground' },
  params: [
    { id: 'focal', kind: 'range', min: 0.3, max: 3, step: 0.05, default: 1, primary: true },
    { id: 'viewportHeight', kind: 'range', min: 0.5, max: 4, step: 0.1, default: 2 },
    { id: 'width', kind: 'range', min: 8, max: 400, step: 1, default: 400 },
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
      concept:
        "Pour remplir la grille avec une vraie scène, on se met à la place de la caméra. Devant elle, on pose un rectangle, le viewport, découpé comme la grille de l'image : une case par pixel.\n\nPour chaque pixel, on lance un rayon : une demi-droite qui part de l'œil et passe par le centre de la case. Un rayon se décrit par un point de départ et une direction, deux triplets de nombres, comme un pixel.\n\nLa couleur du pixel, c'est ce que voit son rayon. Mais la scène est encore vide : le rayon ne touche rien. Il faut pourtant lui donner une couleur, celle du fond.\n\nPour simplifier, le livre choisit un fond en dégradé : plus le rayon pointe vers le haut, plus il est bleu ; plus il pointe vers le bas, plus il est blanc. C'est un choix arbitraire, l'équivalent d'un dôme d'environnement très simple, pas un phénomène physique. Les rayons du haut de l'image pointent vers le haut, donc le haut de l'image est bleu ; ceux du bas pointent vers le bas, donc le bas est blanc.\n\nCe dégradé sert de test : il montre d'un coup d'œil que chaque rayon part dans la bonne direction. S'il était à l'envers, la caméra le serait aussi.",
      code:
        "La caméra devient quelques triplets : la position de l'œil, les deux bords du viewport et le pas d'un pixel au suivant. La boucle est celle de l'étape 1 ; seule change la façon de trouver les trois nombres : on construit la direction du rayon, puis `ray_color` en donne la couleur.",
      render:
        "Le ciel vu par la caméra. Change la focale : le viewport s'éloigne, les rayons se resserrent et l'image zoome, alors que rien n'a bougé dans la scène.",
      backstage:
        "La caméra, le viewport et une partie des rayons, en 3D. Clique sur un pixel du rendu pour afficher son rayon.",
      formula: 'P(t) = A + t·b\na = 0,5 · (ŷ + 1)\ncouleur = (1 − a)·blanc + a·bleu',
      bridge: 'Focale, film back (hauteur du viewport), ratio d’image.',
      params: { focal: 'Focale', viewportHeight: 'Hauteur du viewport', width: 'Largeur (pixels)', rays: 'Rayons affichés par ligne' },
    },
    en: {
      title: 'Rays and camera',
      concept:
        "To fill the grid with a real scene, we stand where the camera is. In front of it, we place a rectangle, the viewport, divided like the image grid: one cell per pixel.\n\nFor each pixel, we cast a ray: a half-line that leaves the eye and goes through the centre of the cell. A ray is described by a starting point and a direction, two triplets of numbers, like a pixel.\n\nThe colour of the pixel is what its ray sees. But the scene is still empty: the ray hits nothing. We still have to give it a colour, the background colour.\n\nTo keep things simple, the book picks a gradient background: the more the ray points up, the bluer it is; the more it points down, the whiter it is. It is an arbitrary choice, the equivalent of a very simple environment dome, not a physical phenomenon. Rays at the top of the image point up, so the top of the image is blue; rays at the bottom point down, so the bottom is white.\n\nThis gradient is a test: it shows at a glance that every ray leaves in the right direction. If it were upside down, so would the camera.",
      code:
        "The camera becomes a few triplets: the position of the eye, the two edges of the viewport and the step from one pixel to the next. The loop is the one from step 1; only the way of finding the three numbers changes: we build the ray direction, then `ray_color` gives its colour.",
      render:
        "The sky as seen by the camera. Change the focal length: the viewport moves away, the rays get closer together and the image zooms in, yet nothing moved in the scene.",
      backstage:
        "The camera, the viewport and some of the rays, in 3D. Click a pixel in the render to show its ray.",
      formula: 'P(t) = A + t·b\na = 0.5 · (ŷ + 1)\ncolor = (1 − a)·white + a·blue',
      bridge: 'Focal length, film back (viewport height), aspect ratio.',
      params: { focal: 'Focal length', viewportHeight: 'Viewport height', width: 'Width (pixels)', rays: 'Rays shown per row' },
    },
  },
};
