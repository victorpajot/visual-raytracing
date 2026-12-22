/**
 * Étape 12 — Scène finale (chapitre 14) : la couverture du livre, à son échelle. Aucun calcul nouveau :
 * la leçon relie chaque élément de l'image à celle qui l'explique, et compte ce que l'image coûte.
 */
import type { Scene } from '../../engine/scene';
import { finalScene } from '../../scenes/final';
import type { ParamValues, StepModule } from '../types';
import python from '../../../python/etapes/12_final.py?raw';

/** Le capteur au format du livre, 16/9 (les leçons précédentes : 16 × 8). */
const SENSOR_HEIGHT = 9;

function scene(v: ParamValues): Scene {
  const s = finalScene({ imageWidth: Number(v.width), samplesPerPixel: Number(v.spp), maxDepth: Number(v.depth), layoutSeed: Number(v.layout) });
  const vfov = Number(v.vfov);
  // Focale et capteur explicites, comme aux étapes 10 et 11 : le Python de la leçon fait les mêmes calculs.
  const focalLength = SENSOR_HEIGHT / 2 / Math.tan((vfov * Math.PI) / 180 / 2);
  return { ...s, camera: { ...s.camera, vfov, focalLength, verticalAperture: SENSOR_HEIGHT, defocusAngle: Number(v.defocus), focusDist: Number(v.focus) } };
}

export const step: StepModule = {
  id: 'final',
  order: 112,
  book: { volume: 1, chapter: 14, version: '4.0.2', anchor: 'wherenext?/afinalrender' },
  params: [
    { id: 'spp', kind: 'range', min: 1, max: 500, step: 1, default: 100, scale: 'log', primary: true },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 50 },
    { id: 'width', kind: 'range', min: 16, max: 1200, step: 1, default: 800, scale: 'log' },
    { id: 'layout', kind: 'range', min: 1, max: 20, step: 1, default: 1 },
    { id: 'vfov', kind: 'range', min: 5, max: 90, step: 1, default: 20 },
    { id: 'defocus', kind: 'range', min: 0, max: 3, step: 0.1, default: 0.6 },
    { id: 'focus', kind: 'range', min: 4, max: 20, step: 0.1, default: 10 },
    { id: 'rays', kind: 'range', min: 0, max: 0.5, step: 0.01, default: 0.02, tabs: ['backstage'] },
  ],
  scene,
  resolution: 'scene',
  // Quelques secondes sur un téléphone, au lieu d'une vingtaine.
  mobileValues: { width: 400, spp: 32 },
  pythonValues: { width: 32, spp: 16, depth: 10 },
  bookValues: { width: 1200, spp: 500, depth: 50, layout: 1, vfov: 20, defocus: 0.6, focus: 10 },
  presets: [
    { label: '1 sample', values: { spp: 1 } },
    { label: '16 samples', values: { spp: 16 } },
    { label: { fr: '2 rebonds', en: '2 bounces' }, values: { depth: 2 } },
    { label: { fr: 'sans flou', en: 'no blur' }, values: { defocus: 0 } },
    { label: { fr: 'très ouvert', en: 'wide open' }, values: { defocus: 3 } },
    { label: { fr: 'autre scène', en: 'another scene' }, values: { layout: 7 } },
    { label: '32 × 18', values: { width: 32 } },
  ],
  backstage: '3d',
  backstageLayers: { bounces: true, sky: true },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), frameLookat: true }),
  requires: ['diffuse', 'metal', 'dielectric', 'defocus', 'positionableCamera'],
  python: { file: 'python/etapes/12_final.py', source: python },
  ideaFigures: { 0: 'finalTour', 1: 'finalMap', 2: 'finalDepth' },
  texts: {
    fr: {
      title: 'Scène finale',
      ideas: [
        "**Chaque élément de cette image vient d'une leçon.** C'est la couverture du livre, rendue par le moteur que tu as construit au fil des chapitres. Choisis un élément pour retrouver ce qui le produit.",
        "**La scène est tirée au hasard, avec des règles.** Une grille place les petites sphères, un tirage les décale, un autre choisit leur matériau : surtout du mat, un peu de métal, rarement du verre. Trois grosses sphères montrent un matériau chacune.",
        "**Un sample multiplie, un pixel moyenne.** La lumière vient du ciel, et chaque surface sur le chemin en renvoie une part et absorbe le reste. Le pixel est la moyenne de ces chemins, et plus on autorise de rebonds, plus la lumière atteint les recoins.",
        "**Le temps de calcul suit le nombre de sphères.** À chaque rebond, le {{rouge:rayon}} est comparé à toutes les sphères de la scène. C'est la première chose que corrige le tome suivant, avec un arbre qui permet d'en ignorer la plupart : le {{terme:BVH}}.",
      ],
      cases: [
        { title: "Le chemin d'un sample", text: "On suit un {{rouge:rayon}} de la caméra jusqu'au ciel, et on note la part de lumière que chaque surface renvoie.", worked: 'finalPath' },
        { title: "Le coût de l'image", text: "Combien de fois le moteur résout-il l'équation {{rouge:rayon}}-sphère pour cette image ?", worked: 'finalCost' },
      ],
      code: "Deux choses changent : la scène, construite par une boucle, et la recherche de la sphère la plus proche, faite par numpy sur toutes les sphères d'un coup. Le reste est le code des onze étapes précédentes.",
      render:
        "Baisse les samples pour voir le bruit, ouvre le défocus, change de scène avec le tirage. Les sphères de verre semblent flotter, car elles n'ont presque pas d'ombre. Ce n'est pas une erreur : la lumière du ciel les traverse au lieu d'être arrêtée, et elle éclaire le sol dessous.{{livre:Image 23 du chapitre 14, en 1200 pixels de large et 500 samples. Le livre ne fixe pas la graine de son tirage : la disposition des petites sphères n'est donc pas la sienne.}}",
      backstage:
        "La même scène, vue de l'extérieur. Clique un pixel dans une sphère de verre ou de métal pour voir ses chemins traverser le décor avant de trouver le ciel.",
      bridge:
        "Ce moteur est un vrai path tracer : le principe est celui d'Arnold ou de RenderMan. Il lui manque des lampes, des textures, d'autres formes que la sphère, des volumes, et de quoi aller vite. Sans lampe, il attend que le hasard envoie un {{rouge:rayon}} vers la lumière. Un moteur de production vise aussi les lampes à chaque rebond, et c'est le sujet du tome 3. Le tome 2 apporte le BVH, les textures, les lampes, le flou de mouvement et les volumes.",
      formulaSection: {
        expr: 'color_s = albedo_1 · albedo_2 · … · albedo_k · sky   pixel = (color_1 + … + color_N) / N',
        read: "La première ligne suit un sample : le ciel, multiplié par la part que renvoie chacune des k surfaces touchées. La seconde fait la moyenne des N samples. Tout le tome 1 tient dans ces deux lignes.",
        terms: [
          { sym: 'albedo_1 … albedo_k', name: 'la part que renvoie chaque surface', text: "Canal par canal. Vaut 1 pour le verre, qui n'absorbe rien." },
          { sym: 'k', name: 'le nombre de surfaces touchées', text: "Il change d'un sample à l'autre. Au-delà de max_depth, le sample est noir." },
          { sym: 'sky', name: 'la couleur du fond', text: "Celle que voit le dernier {{rouge:rayon}} du chemin. C'est la seule source de lumière." },
          { sym: 'N', name: 'le nombre de samples', text: "Quatre fois plus de samples divisent le bruit par deux." },
        ],
        ops: [{ op: 'mul_color' }, { op: 'average' }, { op: 'mix', sym: 'sky' }],
        derivation: [
          { text: "On cherche la couleur d'un chemin. Au premier point touché, c'est l'albedo de la surface, multiplié par la couleur que voit le {{rouge:rayon}} qui en repart.", math: 'color = albedo_1 · color_seen_1' },
          { text: "Ce deuxième {{rouge:rayon}} touche une surface à son tour : même règle.", math: 'color = albedo_1 · (albedo_2 · color_seen_2)' },
          { text: "On remplace ainsi jusqu'au {{rouge:rayon}} qui ne touche plus rien, et qui voit le ciel.", math: 'color = albedo_1 · albedo_2 · … · albedo_k · sky' },
        ],
        example:
          'sol, albedo_1 = [0.5, 0.5, 0.5]\n\nverre, albedo_2 = [1, 1, 1], et albedo_3 = [1, 1, 1] à la sortie\n\nsky = [0.7, 0.82, 1]\n\ncolor = [0.5 · 1 · 1 · 0.7, 0.5 · 1 · 1 · 0.82, 0.5 · 1 · 1 · 1]\n\ncolor = [0.35, 0.41, 0.5]',
      },
      params: {
        spp: 'Rayons par pixel (samples)',
        depth: 'Profondeur max (rebonds)',
        width: 'Largeur de l’image (pixels)',
        layout: 'Tirage de la scène',
        vfov: 'Champ de vision vertical (°)',
        defocus: 'Angle de défocus (°)',
        focus: 'Distance de mise au point',
        rays: 'Rayons affichés (% des pixels)',
      },
    },
    en: {
      title: 'Final scene',
      ideas: [
        '**Every element of this image comes from a lesson.** This is the cover of the book, rendered by the engine you built chapter after chapter. Pick an element to find what produces it.',
        '**The scene is drawn at random, with rules.** A grid places the small spheres, one draw shifts them, another picks their material: mostly matte, some metal, rarely glass. Three large spheres show one material each.',
        '**A sample multiplies, a pixel averages.** Light comes from the sky, and each surface on the way sends back a share of it and absorbs the rest. The pixel is the mean of these paths, and the more bounces we allow, the further light reaches into the corners.',
        '**Render time follows the number of spheres.** At each bounce, the {{rouge:ray}} is compared with every sphere in the scene. That is the first thing the next book fixes, with a tree that lets us skip most of them: the {{terme:BVH}}.',
      ],
      cases: [
        { title: 'The path of a sample', text: 'We follow a {{rouge:ray}} from the camera to the sky, and note the share of light each surface sends back.', worked: 'finalPath' },
        { title: 'The cost of the image', text: 'How many times does the renderer solve the {{rouge:ray}}-sphere equation for this image?', worked: 'finalCost' },
      ],
      code: 'Two things change: the scene, built by a loop, and the search for the closest sphere, done by numpy on all the spheres at once. The rest is the code of the eleven previous steps.',
      render:
        'Lower the samples to see the noise, open the defocus, change the scene with the draw. The glass spheres seem to float, because they have almost no shadow. This is not a mistake: the light of the sky goes through them instead of being stopped, and lights the ground underneath.{{livre:Image 23 of chapter 14, 1200 pixels wide with 500 samples. The book does not fix the seed of its draw, so the layout of the small spheres is not the same.}}',
      backstage:
        'The same scene, seen from outside. Click a pixel in a glass or metal sphere to see its paths cross the scene before they find the sky.',
      bridge:
        'This renderer is a true path tracer: the principle is that of Arnold or RenderMan. It lacks lights, textures, shapes other than spheres, volumes, and what it takes to be fast. Without lights, it waits for chance to send a {{rouge:ray}} towards the light. A production renderer also aims at the lights at each bounce, and that is the subject of book 3. Book 2 brings the BVH, textures, lights, motion blur and volumes.',
      formulaSection: {
        expr: 'color_s = albedo_1 · albedo_2 · … · albedo_k · sky   pixel = (color_1 + … + color_N) / N',
        read: 'The first line follows one sample: the sky, multiplied by the share sent back by each of the k surfaces hit. The second takes the mean of the N samples. The whole of book 1 fits in these two lines.',
        terms: [
          { sym: 'albedo_1 … albedo_k', name: 'the share each surface sends back', text: 'Channel by channel. Equal to 1 for glass, which absorbs nothing.' },
          { sym: 'k', name: 'the number of surfaces hit', text: 'It changes from one sample to the next. Beyond max_depth, the sample is black.' },
          { sym: 'sky', name: 'the background colour', text: 'The one seen by the last {{rouge:ray}} of the path. It is the only source of light.' },
          { sym: 'N', name: 'the number of samples', text: 'Four times more samples cut the noise in half.' },
        ],
        ops: [{ op: 'mul_color' }, { op: 'average' }, { op: 'mix', sym: 'sky' }],
        derivation: [
          { text: 'We look for the colour of a path. At the first point hit, it is the albedo of the surface, multiplied by the colour seen by the {{rouge:ray}} that leaves it.', math: 'color = albedo_1 · color_seen_1' },
          { text: 'That second {{rouge:ray}} hits a surface in turn: same rule.', math: 'color = albedo_1 · (albedo_2 · color_seen_2)' },
          { text: 'We keep replacing until the {{rouge:ray}} that no longer hits anything, and sees the sky.', math: 'color = albedo_1 · albedo_2 · … · albedo_k · sky' },
        ],
        example:
          'ground, albedo_1 = [0.5, 0.5, 0.5]\n\nglass, albedo_2 = [1, 1, 1], and albedo_3 = [1, 1, 1] on the way out\n\nsky = [0.7, 0.82, 1]\n\ncolor = [0.5 · 1 · 1 · 0.7, 0.5 · 1 · 1 · 0.82, 0.5 · 1 · 1 · 1]\n\ncolor = [0.35, 0.41, 0.5]',
      },
      params: {
        spp: 'Rays per pixel (samples)',
        depth: 'Max depth (bounces)',
        width: 'Image width (pixels)',
        layout: 'Draw of the scene',
        vfov: 'Vertical field of view (°)',
        defocus: 'Defocus angle (°)',
        focus: 'Focus distance',
        rays: 'Rays shown (% of pixels)',
      },
    },
  },
};
