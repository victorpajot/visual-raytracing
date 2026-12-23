/**
 * Étape 18 — Lampes (tome 2, chapitre 7). Un matériau qui émet, un fond noir, et la Cornell box vide. Les deux
 * autres scènes du chapitre (une lampe rectangulaire, puis une sphère en plus) sont dans le réglage `scene`.
 */
import { quad, sphere, type Scene, type Texture } from '../../engine/scene';
import { ballOnGround, bookCamera, cornellBox } from '../../scenes/book2';
import type { ParamValues, StepModule } from '../types';
import python from '../../../python/etapes/18_lampes.py?raw';

const SCENES = ['cornell', 'lamp', 'two'];

function scene(v: ParamValues): Scene {
  if (v.scene === 'cornell') return cornellBox(v, { lampSize: Number(v.lampSize) });
  const marble: Texture = { type: 'noise', kind: 'marble', scale: 4 };
  const s = ballOnGround(v, marble, marble), light = '/World/Looks/light';
  return {
    ...s,
    camera: bookCamera(v, { lookfrom: [26, 3, 6], lookat: [0, 2, 0], vfov: 20 }),
    render: { ...s.render, background: [0, 0, 0] },
    materials: { ...s.materials, [light]: { type: 'light', emit: [4, 4, 4] } },
    prims: [...s.prims, quad('/World/lamp', [3, 1, -2], [2, 0, 0], [0, 2, 0], light), ...(v.scene === 'two' ? [sphere('/World/lamp_ball', [0, 7, 0], 2, light)] : [])],
  };
}

export const step: StepModule = {
  id: 'lampes',
  order: 206,
  book: { volume: 2, chapter: 7, version: '4.0.2', anchor: 'lights' },
  params: [
    { id: 'scene', kind: 'choice', options: SCENES, default: 'cornell', primary: true },
    { id: 'lampSize', kind: 'range', min: 0.5, max: 4, step: 0.5, default: 1 },
    { id: 'spp', kind: 'range', min: 1, max: 2000, step: 1, default: 200, scale: 'log' },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 50 },
    { id: 'width', kind: 'range', min: 16, max: 1200, step: 1, default: 400, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 0.5, step: 0.01, default: 0.02, tabs: ['backstage'] },
  ],
  scene,
  resolution: 'scene',
  mobileValues: { spp: 100, width: 240 },
  pythonValues: { width: 32, spp: 16, depth: 10 },
  bookValues: { scene: 'cornell', lampSize: 1, width: 600, spp: 200, depth: 50 },
  presets: [
    { label: 'Cornell box', values: { scene: 'cornell' } },
    { label: { fr: 'une lampe', en: 'one lamp' }, values: { scene: 'lamp' } },
    { label: { fr: 'deux lampes', en: 'two lamps' }, values: { scene: 'two' } },
    { label: { fr: 'éclairage direct', en: 'direct lighting' }, values: { scene: 'cornell', depth: 2 } },
    { label: { fr: 'grande lampe', en: 'large lamp' }, values: { scene: 'cornell', lampSize: 3, depth: 50 } },
    { label: '1000 samples', values: { spp: 1000 } },
  ],
  backstage: '3d',
  backstageLayers: { bounces: true, sky: true },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), frameLookat: true, frameScene: v.scene === 'cornell' }),
  requires: ['diffuse', 'positionableCamera', 'textures', 'noise', 'quads', 'lights'],
  python: { file: 'python/etapes/18_lampes.py', source: python },
  ideaFigures: { 0: 'lampEmit', 1: 'lampWalk', 2: 'lampSize', 3: 'lampDepth' },
  texts: {
    fr: {
      title: 'Lampes et Cornell box',
      ideas: [
        "**Une {{terme:lampe}} est une surface qui émet de la lumière.** La matière d'un filament ou d'une LED produit de la lumière au lieu de renvoyer celle qu'elle reçoit. Dans le moteur, c'est un matériau : le {{rouge:rayon}} qui le touche prend sa couleur et s'arrête là.",
        "**Un chemin n'apporte de la lumière que s'il touche une lampe.** Le fond est maintenant noir : un {{rouge:rayon}} qui sort de la pièce ne rapporte plus rien. Les rebonds partent au hasard, donc certains chemins trouvent la lampe et les autres non.",
        "**Le {{terme:bruit}} de l'image vient de cette chance.** Un pixel est la moyenne de quelques chemins très lumineux et de beaucoup de chemins noirs, et cette moyenne varie d'un pixel à l'autre. Plus la lampe est petite, moins on la touche, et plus l'image est bruitée.",
        "**La {{terme:Cornell box}} montre la lumière qui passe d'une surface à l'autre.** C'est une pièce fermée, avec une lampe au plafond, un mur rouge et un mur vert. Le plafond ne voit pas la lampe : toute sa lumière vient des rebonds, comme les teintes près des murs.",
      ],
      cases: [
        { title: "Un chemin jusqu'à la lampe", text: "Quelle lumière rapporte un chemin qui passe par plusieurs murs avant de toucher la lampe ?", worked: 'lampPath' },
        { title: "D'où vient le bruit", text: "Que valent tous les chemins d'un même pixel, un par un ?", worked: 'lampMean' },
      ],
      code: "Chaque matériau dit maintenant ce qu'il est : `matte` renvoie, `light` émet. Dans `color_seen`, deux lignes changent : un {{rouge:rayon}} qui ne touche rien rapporte du noir, et un {{rouge:rayon}} qui touche la lampe rapporte sa lumière sans rebondir. Avec si peu de samples, l'image est très bruitée.",
      render:
        "Le bruit est normal : environ quatre chemins sur cent trouvent la lampe. Monte les samples pour le voir baisser, ou agrandis la lampe, qui émet alors d'autant moins en chaque point.{{livre:Images 17, 18 et 19 du chapitre 7. La Cornell box date de 1984 ; le livre la rend à 600 pixels, avec 200 samples. La taille de la lampe est un ajout.}}",
      backstage:
        "Les faces tournées vers l'extérieur sont dessinées en transparence, pour voir dans la pièce. Clique un pixel : en bleu, le dernier segment des chemins qui atteignent la lampe.",
      bridge:
        "En production, un moteur ne laisse pas la lampe au hasard. À chaque rebond, il lance en plus un {{rouge:rayon}} droit vers un point de la lampe, le shadow ray : c'est l'échantillonnage direct. La leçon {{lecon:viser-lampe:Viser la lampe}} s'en approche, en envoyant le rebond lui-même vers la lampe. Les samples de lumière d'Arnold ou de RenderMan règlent combien on en lance. Sans lui, un mesh émissif tout petit donne exactement le bruit d'ici.\n\nTu sépares déjà ces chemins avec les LPE : la lampe vue directement, `C<L.>` ; un rebond diffus avant la lampe, l'éclairage direct ; plusieurs, l'indirect. Les profondeurs 1, 2 et 3 de la dernière figure s'ajoutent dans cet ordre.\n\nEn USD, cette lampe est une `RectLight`. Dans l'API Python : `lamp = UsdLux.RectLight.Define(stage, '/World/lamp')` crée la prim ; `lamp.CreateWidthAttr(130)` et `lamp.CreateHeightAttr(105)` donnent sa taille ; `lamp.CreateIntensityAttr(15)` sa lumière. `lamp.CreateNormalizeAttr(True)` divise la lumière par la surface : la lampe peut alors changer de taille sans changer l'exposition, comme le réglage de cette leçon. Deux différences : une `RectLight` n'éclaire que d'un côté, et on l'oriente avec un `xformOp`.",
      formulaSection: {
        expr: 'couleur = emitted + albedo · couleur du rebond   color_0 = albedo_1 · albedo_2 · … · emitted   color_0 = 0 si aucune lampe n’est touchée',
        read: "La première ligne vaut à chaque point touché. En la suivant jusqu'à la lampe, on obtient la deuxième : la lumière de la lampe, réduite par chaque surface du chemin.",
        terms: [
          { sym: 'emitted', name: 'la lumière émise', text: 'Une couleur, qui peut dépasser 1. Elle vaut 0 pour toutes les surfaces qui ne sont pas des lampes.' },
          { sym: 'albedo_1, albedo_2', name: 'ce que renvoient les surfaces', text: 'Dans l’ordre du chemin, à partir de la caméra. Le produit se fait canal par canal.' },
          { sym: 'color_0', name: 'la couleur du sample', text: 'Une valeur parmi les N dont le pixel est la moyenne.' },
        ],
        ops: [{ op: 'mul_color' }, { op: 'average' }],
        derivation: [
          { text: "On part de la règle, à chaque point touché : ce qu'il émet, plus ce qu'il renvoie.", math: 'couleur = emitted + albedo · couleur du rebond' },
          { text: "Le premier point est un mur : il n'émet rien.", math: 'color_0 = albedo_1 · couleur du rebond 1' },
          { text: 'Le deuxième est un mur aussi : on remplace la couleur du rebond.', math: 'color_0 = albedo_1 · albedo_2 · couleur du rebond 2' },
          { text: 'Le troisième est la lampe : elle émet, et ne renvoie rien.', math: 'color_0 = albedo_1 · albedo_2 · emitted' },
        ],
        example:
          'mur du fond : albedo_1 = [0.73, 0.73, 0.73]\n\nmur rouge : albedo_2 = [0.65, 0.05, 0.05]\n\nlampe : emitted = [15, 15, 15]\n\nalbedo_1 · albedo_2 = [0.4745, 0.0365, 0.0365]\n\ncolor_0 = [7.1175, 0.5475, 0.5475]\n\nsi 4 chemins sur 100 rapportent cela, et les 96 autres rien :\n\npixel_color = 0.04 · color_0 = [0.2847, 0.0219, 0.0219]',
      },
      params: {
        scene: 'Scène', 'scene.cornell': 'Cornell box', 'scene.lamp': 'Une lampe', 'scene.two': 'Deux lampes',
        lampSize: 'Taille de la lampe (Cornell box)',
        spp: 'Rayons par pixel (samples)',
        depth: 'Profondeur max (rebonds)',
        width: 'Largeur de l’image (pixels)',
        rays: 'Rayons affichés (% des pixels)',
      },
    },
    en: {
      title: 'Lights and the Cornell box',
      ideas: [
        '**A {{terme:light}} is a surface that emits light.** The matter of a filament or an LED produces light instead of sending back the light it receives. In the renderer, it is a material: the {{rouge:ray}} that hits it takes its colour and stops there.',
        '**A path only brings light if it hits a lamp.** The background is now black: a {{rouge:ray}} that leaves the room no longer brings anything. Bounces leave at random, so some paths find the lamp and the others do not.',
        '**The {{terme:noise}} of the image comes from this chance.** A pixel is the mean of a few very bright paths and many black ones, and that mean varies from one pixel to the next. The smaller the lamp, the less often it is hit, and the noisier the image.',
        '**The {{terme:Cornell box}} shows light passing from one surface to another.** It is a closed room, with a lamp on the ceiling, a red wall and a green wall. The ceiling does not see the lamp: all its light comes from bounces, like the tints near the walls.',
      ],
      cases: [
        { title: 'A path to the lamp', text: 'What light does a path bring when it goes through several walls before hitting the lamp?', worked: 'lampPath' },
        { title: 'Where the noise comes from', text: 'What are all the paths of a single pixel worth, one by one?', worked: 'lampMean' },
      ],
      code: 'Each material now says what it is: `matte` sends light back, `light` emits it. In `color_seen`, two lines change: a {{rouge:ray}} that hits nothing brings black, and a {{rouge:ray}} that hits the lamp brings its light without bouncing. With so few samples, the image is very noisy.',
      render:
        'The noise is normal: about four paths in a hundred find the lamp. Raise the samples to see it go down, or enlarge the lamp, which then emits proportionally less at each point.{{livre:Images 17, 18 and 19 of chapter 7. The Cornell box dates from 1984; the book renders it at 600 pixels, with 200 samples. The size of the lamp is an addition.}}',
      backstage:
        'The faces turned outwards are drawn transparent, to see into the room. Click a pixel: in blue, the last segment of the paths that reach the lamp.',
      bridge:
        "In production, a renderer does not leave the lamp to chance. At each bounce, it also sends a {{rouge:ray}} straight to a point on the lamp, the shadow ray: this is direct light sampling. The {{lecon:viser-lampe:Aiming at the lamp}} lesson comes close to it, by sending the bounce itself to the lamp. The light samples of Arnold or RenderMan set how many are sent. Without it, a tiny emissive mesh gives exactly the noise seen here.\n\nYou already separate these paths with LPEs: the lamp seen directly, `C<L.>`; one diffuse bounce before the lamp, direct lighting; several, indirect. Depths 1, 2 and 3 of the last figure add up in that order.\n\nIn USD, this lamp is a `RectLight`. In the Python API: `lamp = UsdLux.RectLight.Define(stage, '/World/lamp')` creates the prim; `lamp.CreateWidthAttr(130)` and `lamp.CreateHeightAttr(105)` give its size; `lamp.CreateIntensityAttr(15)` its light. `lamp.CreateNormalizeAttr(True)` divides the light by the area: the lamp can then change size without changing the exposure, like the control of this lesson. Two differences: a `RectLight` only lights on one side, and it is oriented with an `xformOp`.",
      formulaSection: {
        expr: 'colour = emitted + albedo · colour of the bounce   color_0 = albedo_1 · albedo_2 · … · emitted   color_0 = 0 if no lamp is hit',
        read: 'The first line holds at each hit point. Following it all the way to the lamp gives the second: the light of the lamp, reduced by each surface on the path.',
        terms: [
          { sym: 'emitted', name: 'the emitted light', text: 'A colour, which can exceed 1. It is 0 for all the surfaces that are not lamps.' },
          { sym: 'albedo_1, albedo_2', name: 'what the surfaces send back', text: 'In the order of the path, starting from the camera. The product is done channel by channel.' },
          { sym: 'color_0', name: 'the colour of the sample', text: 'One value among the N of which the pixel is the mean.' },
        ],
        ops: [{ op: 'mul_color' }, { op: 'average' }],
        derivation: [
          { text: 'We start from the rule, at each hit point: what it emits, plus what it sends back.', math: 'colour = emitted + albedo · colour of the bounce' },
          { text: 'The first point is a wall: it emits nothing.', math: 'color_0 = albedo_1 · colour of bounce 1' },
          { text: 'The second is a wall too: we replace the colour of the bounce.', math: 'color_0 = albedo_1 · albedo_2 · colour of bounce 2' },
          { text: 'The third is the lamp: it emits, and sends nothing back.', math: 'color_0 = albedo_1 · albedo_2 · emitted' },
        ],
        example:
          'back wall: albedo_1 = [0.73, 0.73, 0.73]\n\nred wall: albedo_2 = [0.65, 0.05, 0.05]\n\nlamp: emitted = [15, 15, 15]\n\nalbedo_1 · albedo_2 = [0.4745, 0.0365, 0.0365]\n\ncolor_0 = [7.1175, 0.5475, 0.5475]\n\nif 4 paths in 100 bring that, and the 96 others nothing:\n\npixel_color = 0.04 · color_0 = [0.2847, 0.0219, 0.0219]',
      },
      params: {
        scene: 'Scene', 'scene.cornell': 'Cornell box', 'scene.lamp': 'One lamp', 'scene.two': 'Two lamps',
        lampSize: 'Size of the lamp (Cornell box)',
        spp: 'Rays per pixel (samples)',
        depth: 'Max depth (bounces)',
        width: 'Image width (pixels)',
        rays: 'Rays shown (% of pixels)',
      },
    },
  },
};
