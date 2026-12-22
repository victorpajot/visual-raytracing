/**
 * Étape 19 — Instances (tome 2, chapitre 8). Les deux blocs de la Cornell box : une boîte droite, posée à
 * l'origine, qu'une rotation et une translation placent dans la pièce. Les deux angles à 0 donnent la première
 * image du chapitre.
 */
import type { Scene } from '../../engine/scene';
import { blocks, cornellBox } from '../../scenes/book2';
import type { ParamValues, StepModule } from '../types';
import python from '../../../python/etapes/19_instances.py?raw';

const scene = (v: ParamValues): Scene => cornellBox(v, { prims: blocks({ tall: Number(v.tall), small: Number(v.small) }) });

export const step: StepModule = {
  id: 'instances',
  order: 207,
  book: { volume: 2, chapter: 8, version: '4.0.2', anchor: 'instances' },
  params: [
    { id: 'tall', kind: 'range', min: -45, max: 45, step: 1, default: 15, primary: true },
    { id: 'small', kind: 'range', min: -45, max: 45, step: 1, default: -18 },
    { id: 'spp', kind: 'range', min: 1, max: 2000, step: 1, default: 200, scale: 'log' },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 50 },
    { id: 'width', kind: 'range', min: 16, max: 1200, step: 1, default: 400, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 0.5, step: 0.01, default: 0.02, tabs: ['backstage'] },
  ],
  scene,
  resolution: 'scene',
  mobileValues: { spp: 100, width: 240 },
  pythonValues: { width: 32, spp: 16, depth: 10 },
  bookValues: { tall: 15, small: -18, width: 600, spp: 200, depth: 50 },
  presets: [
    { label: { fr: 'blocs droits', en: 'straight blocks' }, values: { tall: 0, small: 0 } },
    { label: { fr: 'blocs tournés', en: 'rotated blocks' }, values: { tall: 15, small: -18 } },
    { label: { fr: 'éclairage direct', en: 'direct lighting' }, values: { depth: 2 } },
    { label: '1000 samples', values: { spp: 1000 } },
  ],
  backstage: '3d',
  backstageLayers: { bounces: true, sky: true },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), frameLookat: true, frameScene: true }),
  requires: ['diffuse', 'positionableCamera', 'quads', 'lights', 'instances'],
  python: { file: 'python/etapes/19_instances.py', source: python },
  ideaFigures: { 0: 'instPlace', 1: 'instRay', 2: 'instNormal', 3: 'instMany' },
  texts: {
    fr: {
      title: 'Instances',
      ideas: [
        "**Une {{terme:instance}}, c'est un objet et la transformation qui le place.** La boîte est décrite une seule fois, droite et posée à l'origine. Une rotation puis une translation l'amènent dans la scène, sans modifier un seul de ses points.",
        "**Le moteur transforme le {{rouge:rayon}}, pas l'objet.** Il lui applique la transformation inverse, et le teste contre la boîte restée droite. La position de l'un par rapport à l'autre est la même, donc le {{rouge:rayon}} touche au même {{lime:t}}.",
        "**Le {{rose:point touché}} et la {{turquoise:normale}} font ensuite le chemin inverse.** Le {{rose:point}} tourne et se déplace. La {{turquoise:normale}} tourne seulement : c'est une direction, elle n'a pas de position.",
        "**Mille instances ne gardent qu'une géométrie en mémoire.** Chacune ajoute une transformation, quelques nombres. C'est ce qui rend possibles les forêts et les foules : le mesh, même très lourd, n'est stocké qu'une fois.",
      ],
      cases: [
        { title: 'Toucher un bloc tourné', text: "Où ce {{rouge:rayon}} touche-t-il un bloc qui n'est pas aligné sur les axes ?", worked: 'instHit' },
        { title: "L'ordre des transformations", text: 'Tourner puis déplacer, ou déplacer puis tourner : le grand bloc arrive-t-il au même endroit ?', worked: 'instOrder' },
      ],
      code: "`hit_instance` tient en trois temps : le {{rouge:rayon}} passe dans le repère de la boîte, `hit_box` le teste contre une boîte droite, puis la {{turquoise:normale}} revient dans la scène. `hit_box` est le test de la leçon {{lecon:bvh:BVH}}, qui rend en plus la face touchée. Le {{rose:point touché}} n'a pas besoin de revenir : {{lime:t}} est le même des deux côtés.{{livre:Le livre construit la boîte avec six quads, et sépare translate et rotate_y en deux classes. Le résultat est le même.}}",
      render:
        "Règle l'angle des deux blocs : la pièce, la lampe et les boîtes elles-mêmes ne changent pas. À 0 degré, les blocs sont alignés sur les murs.{{livre:Images 20 et 21 du chapitre 8, à 600 pixels et 200 samples.}}",
      backstage: "Chaque bloc est dessiné là où son instance le place. Clique un pixel d'un bloc pour suivre les rebonds de ses chemins vers les murs.",
      bridge:
        "Un xform de Maya ou de Houdini est exactement cela : la géométrie reste dans son repère, et le moteur garde la matrice et son inverse. Le `ginstance` d'Arnold et les object instances de RenderMan partagent en plus une seule géométrie, avec un seul BVH : le {{rouge:rayon}} traverse d'abord un BVH d'instances, change de repère, puis traverse celui de l'objet. Avec un scale non uniforme, la {{turquoise:normale}} demande un calcul de plus, l'inverse transposée de la matrice.\n\nEn USD, la transformation est une liste d'opérations. Dans l'API Python : `block = UsdGeom.Xform.Define(stage, '/World/tall_block')` crée la prim ; `block.AddTranslateOp().Set(Gf.Vec3d(265, 0, 295))` ajoute la translation ; `block.AddRotateYOp().Set(15)` ajoute la rotation. `block.GetXformOpOrderAttr().Get()` rend alors la liste `['xformOp:translate', 'xformOp:rotateY']`. Elle se lit de l'extérieur vers la géométrie : la dernière opération, la rotation, s'applique en premier, comme ici.\n\nCes trois lignes placent un objet, elles ne partagent rien. Pour partager la géométrie, deux moyens. Une référence marquée instanciable : `prim = block.GetPrim()`, puis `prim.GetReferences().AddReference('block.usd')` et `prim.SetInstanceable(True)`. Ou un seul prim pour toutes les copies : `UsdGeom.PointInstancer.Define(stage, '/World/trees')`, qui lit des tableaux, `positions`, `orientations`, `scales`, et `protoIndices` pour choisir le prototype de chaque copie.",
      formulaSection: {
        expr: "{{rose:P}} = rotate_y({{rose:P_object}}, angle) + translate   origin_object = rotate_y(origin − translate, −angle)   direction_object = rotate_y({{rouge:direction}}, −angle)",
        read: "La première égalité place un point de la boîte dans la scène. Les deux suivantes la défont, pour amener le {{rouge:rayon}} dans le repère de la boîte.",
        terms: [
          { sym: 'angle, translate', name: "l'instance", text: "L'angle autour de l'axe vertical, puis le déplacement. Avec la boîte, c'est tout ce que le moteur garde." },
          { sym: '{{rose:P_object}}', name: "un point, dans le repère de l'objet", text: "Ses coordonnées dans la boîte droite, posée à l'origine." },
          { sym: '{{rose:P}}', name: 'le même point, dans la scène', text: 'Ses coordonnées dans la pièce, une fois la boîte tournée et déplacée.' },
        ],
        ops: [{ op: 'rotate_y' }, { op: 'add' }, { op: 'sub' }],
        derivation: [
          { text: "On cherche les coordonnées du {{rose:point}} dans le repère de la boîte. On part de ce qui l'a placé.", math: '{{rose:P}} = rotate_y({{rose:P_object}}, angle) + translate' },
          { text: 'La translation a été faite en dernier : on la retire en premier.', math: '{{rose:P}} − translate = rotate_y({{rose:P_object}}, angle)' },
          { text: "On tourne de l'angle opposé, qui défait la rotation.", math: '{{rose:P_object}} = rotate_y({{rose:P}} − translate, −angle)' },
          { text: 'Ce {{rose:point}} est sur le {{rouge:rayon}} : on remplace {{rose:P}}.', math: '{{rose:P_object}} = rotate_y(origin + {{lime:t}} · {{rouge:direction}} − translate, −angle)' },
          { text: 'Tourner une somme revient à tourner chaque morceau.', math: '{{rose:P_object}} = rotate_y(origin − translate, −angle) + {{lime:t}} · rotate_y({{rouge:direction}}, −angle)' },
          { text: "C'est encore un {{rouge:rayon}}, avec le même {{lime:t}}. La translation n'agit que sur son origine.", math: '{{rose:P_object}} = origin_object + {{lime:t}} · direction_object' },
        ],
        example:
          'une boîte de [0, 0, 0] à [2, 2, 2], angle = 90°, translate = [10, 0, 0]\n\norigin = [11, 1, 5], direction = [0, 0, −1]\n\norigin − translate = [1, 1, 5]\n\norigin_object = rotate_y([1, 1, 5], −90°) = [−5, 1, 1]\n\ndirection_object = rotate_y([0, 0, −1], −90°) = [1, 0, 0]\n\nle rayon touche la face x = 0 : t = 5\n\nP_object = [0, 1, 1], n_object = [−1, 0, 0]\n\nP = rotate_y([0, 1, 1], 90°) + [10, 0, 0] = [11, 1, 0]\n\nn = rotate_y([−1, 0, 0], 90°) = [0, 0, 1]\n\nvérification : origin + 5 · direction = [11, 1, 0]',
      },
      params: {
        tall: 'Angle du grand bloc (degrés)',
        small: 'Angle du petit bloc (degrés)',
        spp: 'Rayons par pixel (samples)',
        depth: 'Profondeur max (rebonds)',
        width: 'Largeur de l’image (pixels)',
        rays: 'Rayons affichés (% des pixels)',
      },
    },
    en: {
      title: 'Instances',
      ideas: [
        '**An {{terme:instance}} is an object and the transform that places it.** The box is described only once, straight and sitting at the origin. A rotation then a translation bring it into the scene, without changing a single one of its points.',
        '**The renderer transforms the {{rouge:ray}}, not the object.** It applies the inverse transform to it, and tests it against the box, which stays straight. The position of one relative to the other is the same, so the {{rouge:ray}} hits at the same {{lime:t}}.',
        '**The {{rose:hit point}} and the {{turquoise:normal}} then go back the other way.** The {{rose:point}} turns and moves. The {{turquoise:normal}} only turns: it is a direction, it has no position.',
        '**A thousand instances keep only one geometry in memory.** Each one adds a transform, a few numbers. This is what makes forests and crowds possible: the mesh, however heavy, is stored only once.',
      ],
      cases: [
        { title: 'Hitting a rotated block', text: 'Where does this {{rouge:ray}} hit a block that is not aligned with the axes?', worked: 'instHit' },
        { title: 'The order of transforms', text: 'Turn then move, or move then turn: does the tall block end up in the same place?', worked: 'instOrder' },
      ],
      code: '`hit_instance` works in three stages: the {{rouge:ray}} goes into the space of the box, `hit_box` tests it against a straight box, then the {{turquoise:normal}} comes back to the scene. `hit_box` is the test of the {{lecon:bvh:BVH}} lesson, which also returns the face that was hit. The {{rose:hit point}} does not need to come back: {{lime:t}} is the same on both sides.{{livre:The book builds the box from six quads, and splits translate and rotate_y into two classes. The result is the same.}}',
      render:
        'Set the angle of the two blocks: the room, the lamp and the boxes themselves do not change. At 0 degrees, the blocks are aligned with the walls.{{livre:Images 20 and 21 of chapter 8, at 600 pixels and 200 samples.}}',
      backstage: 'Each block is drawn where its instance places it. Click a pixel of a block to follow the bounces of its paths to the walls.',
      bridge:
        "A Maya or Houdini xform is exactly this: the geometry stays in its own space, and the renderer keeps the matrix and its inverse. Arnold's `ginstance` and RenderMan's object instances also share a single geometry, with a single BVH: the {{rouge:ray}} first goes through a BVH of instances, changes space, then goes through the one of the object. With a non-uniform scale, the {{turquoise:normal}} needs one more computation, the inverse transpose of the matrix.\n\nIn USD, the transform is a list of operations. In the Python API: `block = UsdGeom.Xform.Define(stage, '/World/tall_block')` creates the prim; `block.AddTranslateOp().Set(Gf.Vec3d(265, 0, 295))` adds the translation; `block.AddRotateYOp().Set(15)` adds the rotation. `block.GetXformOpOrderAttr().Get()` then returns the list `['xformOp:translate', 'xformOp:rotateY']`. It reads from the outside towards the geometry: the last operation, the rotation, applies first, as it does here.\n\nThese three lines place an object, they share nothing. To share the geometry, there are two ways. A reference marked as instanceable: `prim = block.GetPrim()`, then `prim.GetReferences().AddReference('block.usd')` and `prim.SetInstanceable(True)`. Or a single prim for all the copies: `UsdGeom.PointInstancer.Define(stage, '/World/trees')`, which reads arrays, `positions`, `orientations`, `scales`, and `protoIndices` to choose the prototype of each copy.",
      formulaSection: {
        expr: '{{rose:P}} = rotate_y({{rose:P_object}}, angle) + translate   origin_object = rotate_y(origin − translate, −angle)   direction_object = rotate_y({{rouge:direction}}, −angle)',
        read: 'The first equality places a point of the box in the scene. The next two undo it, to bring the {{rouge:ray}} into the space of the box.',
        terms: [
          { sym: 'angle, translate', name: 'the instance', text: 'The angle around the vertical axis, then the move. With the box, this is all the renderer keeps.' },
          { sym: '{{rose:P_object}}', name: 'a point, in object space', text: 'Its coordinates in the straight box, sitting at the origin.' },
          { sym: '{{rose:P}}', name: 'the same point, in the scene', text: 'Its coordinates in the room, once the box is turned and moved.' },
        ],
        ops: [{ op: 'rotate_y' }, { op: 'add' }, { op: 'sub' }],
        derivation: [
          { text: 'We look for the coordinates of the {{rose:point}} in the space of the box. We start from what placed it.', math: '{{rose:P}} = rotate_y({{rose:P_object}}, angle) + translate' },
          { text: 'The translation was done last: we remove it first.', math: '{{rose:P}} − translate = rotate_y({{rose:P_object}}, angle)' },
          { text: 'We turn by the opposite angle, which undoes the rotation.', math: '{{rose:P_object}} = rotate_y({{rose:P}} − translate, −angle)' },
          { text: 'This {{rose:point}} is on the {{rouge:ray}}: we replace {{rose:P}}.', math: '{{rose:P_object}} = rotate_y(origin + {{lime:t}} · {{rouge:direction}} − translate, −angle)' },
          { text: 'Turning a sum is the same as turning each part.', math: '{{rose:P_object}} = rotate_y(origin − translate, −angle) + {{lime:t}} · rotate_y({{rouge:direction}}, −angle)' },
          { text: 'It is still a {{rouge:ray}}, with the same {{lime:t}}. The translation only acts on its origin.', math: '{{rose:P_object}} = origin_object + {{lime:t}} · direction_object' },
        ],
        example:
          'a box from [0, 0, 0] to [2, 2, 2], angle = 90°, translate = [10, 0, 0]\n\norigin = [11, 1, 5], direction = [0, 0, −1]\n\norigin − translate = [1, 1, 5]\n\norigin_object = rotate_y([1, 1, 5], −90°) = [−5, 1, 1]\n\ndirection_object = rotate_y([0, 0, −1], −90°) = [1, 0, 0]\n\nthe ray hits the face x = 0: t = 5\n\nP_object = [0, 1, 1], n_object = [−1, 0, 0]\n\nP = rotate_y([0, 1, 1], 90°) + [10, 0, 0] = [11, 1, 0]\n\nn = rotate_y([−1, 0, 0], 90°) = [0, 0, 1]\n\ncheck: origin + 5 · direction = [11, 1, 0]',
      },
      params: {
        tall: 'Angle of the tall block (degrees)',
        small: 'Angle of the small block (degrees)',
        spp: 'Rays per pixel (samples)',
        depth: 'Max depth (bounces)',
        width: 'Image width (pixels)',
        rays: 'Rays shown (% of pixels)',
      },
    },
  },
};
