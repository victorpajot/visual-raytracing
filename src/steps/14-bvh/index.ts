/**
 * Étape 14 — BVH (tome 2, chapitre 3). La scène de l'étape 13, rendue avec l'arbre de boîtes ou avec la
 * liste : la même image au bit près, un nombre de tests très différent.
 */
import type { Scene } from '../../engine/scene';
import type { ParamValues, StepModule } from '../types';
import python from '../../../python/etapes/14_bvh.py?raw';
import { bouncingScene } from '../13-mouvement/index';

function scene(v: ParamValues): Scene {
  const s = bouncingScene(v);
  return { ...s, render: { ...s.render, accel: v.bvh === false ? 'list' : 'bvh' } };
}

export const step: StepModule = {
  id: 'bvh',
  order: 202,
  book: { volume: 2, chapter: 3, version: '4.0.2', anchor: 'boundingvolumehierarchies' },
  params: [
    { id: 'bvh', kind: 'toggle', default: true, primary: true },
    { id: 'spp', kind: 'range', min: 1, max: 500, step: 1, default: 100, scale: 'log' },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 50 },
    { id: 'width', kind: 'range', min: 16, max: 1200, step: 1, default: 400, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 0.5, step: 0.01, default: 0.05, tabs: ['backstage'] },
  ],
  scene,
  resolution: 'scene',
  mobileValues: { spp: 32 },
  pythonValues: { width: 32, spp: 16, depth: 10 },
  bookValues: { bvh: true, width: 400, spp: 100, depth: 50 },
  presets: [
    { label: { fr: 'sans arbre', en: 'without the tree' }, values: { bvh: false } },
    { label: { fr: 'avec arbre', en: 'with the tree' }, values: { bvh: true } },
    { label: '16 samples', values: { spp: 16 } },
    { label: '500 samples', values: { spp: 500 } },
    { label: '32 × 18', values: { width: 32 } },
  ],
  backstage: '3d',
  backstageLayers: { bounces: false, sky: false },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), frameLookat: true, boxes: v.bvh !== false }),
  requires: ['diffuse', 'metal', 'dielectric', 'defocus', 'positionableCamera', 'motionBlur', 'bvh'],
  python: { file: 'python/etapes/14_bvh.py', source: python },
  ideaFigures: { 0: 'bvhBox', 1: 'bvhTree', 2: 'bvhHeat' },
  formulaFigure: 'bvhSlab',
  texts: {
    fr: {
      title: 'BVH',
      ideas: [
        "**Un {{rouge:rayon}} qui rate une boîte rate tout ce qu'elle contient.** On range donc un groupe d'objets dans une {{terme:boîte englobante}}, la plus petite qui les contienne tous. Un seul test remplace tous les autres quand le {{rouge:rayon}} passe à côté.",
        "**Des boîtes dans des boîtes forment un arbre : le {{terme:BVH}}.** On coupe le groupe en deux moitiés, chacune reçoit sa boîte, et on recommence jusqu'à n'avoir plus qu'un objet ou deux. Le {{rouge:rayon}} descend dans les boîtes qu'il traverse et ignore les autres branches.",
        "**L'image est la même, seul le nombre de tests change.** Avec une liste, chaque {{rouge:rayon}} paie pour toute la scène. Avec l'arbre, il paie pour ce qui se trouve près de son trajet, et doubler le nombre d'objets n'ajoute à peu près qu'un étage.",
      ],
      cases: [
        { title: 'Le rayon et une boîte', text: "Le {{rouge:rayon}} traverse-t-il la boîte de la sphère qu'il finit par toucher ? On cherche entre quels {{lime:t}} il est entre les deux plans de chaque axe.", worked: 'bvhSlabs' },
        { title: 'La descente dans l’arbre', text: "Combien de boîtes et de sphères ce {{rouge:rayon}} teste-t-il avant de trouver la plus proche ?", worked: 'bvhCount' },
      ],
      code: "`hit_closest` garde son nom et son résultat, mais ne parcourt plus toutes les sphères : `build_bvh` construit l'arbre une fois, avant le rendu, et `hit_node` y descend pour chaque {{rouge:rayon}}.{{livre:Le livre propose d'abord un axe au hasard, puis l'axe le plus long. C'est cette seconde version qui est écrite ici.}}",
      render:
        "Compare le temps affiché avec et sans arbre : les pixels ne bougent pas. L'écart est bien plus grand sur le processeur que sur la carte graphique, qui teste beaucoup de sphères à la fois.{{livre:Le livre mesure un rendu environ six fois et demie plus rapide, puis encore 18 % en coupant selon l'axe le plus long.}}",
      backstage:
        "Les boîtes des premiers étages de l'arbre, de la plus grande à la plus petite. Celle du sol déborde de la vue : une seule très grande sphère oblige toutes les boîtes qui la contiennent à être aussi grandes qu'elle.",
      bridge:
        "Arnold, RenderMan, Karma et les cartes RTX passent tous par un BVH : c'est le « building acceleration structures » du début de rendu. Les moteurs choisissent mieux où couper que cette leçon, en estimant le coût de chaque découpe (la {{terme:SAH}}, surface area heuristic), mais le principe est le même.\n\nTrois conséquences au quotidien. Une grande boîte vide coûte cher : un objet éclaté en morceaux éloignés gagne à être séparé. Un objet très flou a une grande boîte, puisqu'elle couvre tout son trajet. Et un objet instancié mille fois ne construit son arbre qu'une fois.\n\nEn USD, la boîte d'un objet est l'attribut `extent`, que les moteurs lisent sans charger la géométrie. Dans l'API Python, `UsdGeom.BBoxCache` calcule celle de n'importe quelle prim : on le crée avec `cache = UsdGeom.BBoxCache(Usd.TimeCode(1), ['default'])`, puis `cache.ComputeWorldBound(prim)` rend la boîte en coordonnées monde, à la frame 1.",
      formulaSection: {
        expr: '{{lime:t0}} = (box_min − {{or:origin}}) / {{rouge:direction}}   {{lime:t1}} = (box_max − {{or:origin}}) / {{rouge:direction}}   t_enter = max(min({{lime:t0}}, {{lime:t1}}))   t_exit = min(max({{lime:t0}}, {{lime:t1}}))   touché si t_enter < t_exit',
        read: "Les deux premières lignes se calculent axe par axe : à quel {{lime:t}} le {{rouge:rayon}} passe chacun des deux plans. On entre dans la boîte avec le dernier axe qui y entre, on en sort avec le premier qui en sort.",
        terms: [
          { sym: 'box_min, box_max', name: 'les deux coins de la boîte', text: 'Le plus petit x, y, z du contenu, et le plus grand. Les faces sont parallèles aux axes, ce qui rend le calcul si court.' },
          { sym: '{{lime:t0}}, {{lime:t1}}', name: 'les deux passages', text: "Trois valeurs chacun, une par axe. Si le {{rouge:rayon}} recule sur un axe, {{lime:t1}} vient avant {{lime:t0}} : d'où le min et le max." },
          { sym: 't_enter', name: "l'entrée dans la boîte", text: "La plus grande des trois entrées. Elle part de t_min, pour ignorer ce qui est derrière l'origine." },
          { sym: 't_exit', name: 'la sortie de la boîte', text: "La plus petite des trois sorties. Elle part du {{lime:t}} de l'objet le plus proche déjà trouvé : une boîte plus lointaine est ratée d'office." },
        ],
        ops: [{ op: 'sub' }, { op: 'min_max' }],
        derivation: [
          { text: "On cherche le {{lime:t}} où le {{rouge:rayon}} passe un plan vertical, celui des points dont le x vaut box_min.x. On part du x d'un point du {{rouge:rayon}}.", math: '{{rose:P}}.x = {{or:origin}}.x + {{lime:t}} · {{rouge:direction}}.x' },
          { text: 'Ce x doit être celui du plan.', math: '{{or:origin}}.x + {{lime:t}} · {{rouge:direction}}.x = box_min.x' },
          { text: "On retire l'origine des deux côtés.", math: '{{lime:t}} · {{rouge:direction}}.x = box_min.x − {{or:origin}}.x' },
          { text: 'On divise par la direction.', math: '{{lime:t}} = (box_min.x − {{or:origin}}.x) / {{rouge:direction}}.x' },
        ],
        example:
          '{{or:origin}} = [0, 0, 0], {{rouge:direction}} = [4, 2, 1]\n\nbox_min = [4, 1, 0], box_max = [8, 6, 3]\n\nx : 4 / 4 = 1 et 8 / 4 = 2\n\ny : 1 / 2 = 0.5 et 6 / 2 = 3\n\nz : 0 / 1 = 0 et 3 / 1 = 3\n\nt_enter = max(1, 0.5, 0) = 1\n\nt_exit = min(2, 3, 3) = 2\n\n1 < 2 : la boîte est touchée',
      },
      params: {
        bvh: "Chercher avec l'arbre",
        spp: 'Rayons par pixel (samples)',
        depth: 'Profondeur max (rebonds)',
        width: 'Largeur de l’image (pixels)',
        rays: 'Rayons affichés (% des pixels)',
      },
    },
    en: {
      title: 'BVH',
      ideas: [
        '**A {{rouge:ray}} that misses a box misses everything inside it.** So we put a group of objects in a {{terme:bounding box}}, the smallest one that contains them all. A single test replaces all the others when the {{rouge:ray}} passes beside it.',
        '**Boxes inside boxes make a tree: the {{terme:BVH}}.** We split the group into two halves, each gets its own box, and we start again until only one or two objects are left. The {{rouge:ray}} goes down into the boxes it crosses and skips the other branches.',
        '**The image is the same, only the number of tests changes.** With a list, each {{rouge:ray}} pays for the whole scene. With the tree, it pays for what lies near its path, and doubling the number of objects adds roughly one level.',
      ],
      cases: [
        { title: 'The ray and a box', text: 'Does the {{rouge:ray}} go through the box of the sphere it ends up hitting? We look for the values of {{lime:t}} between which it lies between the two planes of each axis.', worked: 'bvhSlabs' },
        { title: 'Going down the tree', text: 'How many boxes and spheres does this {{rouge:ray}} test before it finds the closest one?', worked: 'bvhCount' },
      ],
      code: '`hit_closest` keeps its name and its result, but no longer goes through every sphere: `build_bvh` builds the tree once, before the render, and `hit_node` goes down it for each {{rouge:ray}}.{{livre:The book first suggests a random axis, then the longest axis. That second version is the one written here.}}',
      render:
        'Compare the time shown with and without the tree: the pixels do not move. The gap is much larger on the processor than on the graphics card, which tests many spheres at once.{{livre:The book measures a render about six and a half times faster, then another 18% when splitting along the longest axis.}}',
      backstage:
        'The boxes of the first levels of the tree, from the largest to the smallest. That of the ground goes beyond the view: a single very large sphere forces every box that contains it to be as large as itself.',
      bridge:
        'Arnold, RenderMan, Karma and RTX cards all go through a BVH: it is the “building acceleration structures” at the start of a render. Renderers choose where to split better than this lesson does, by estimating the cost of each split (the {{terme:SAH}}, surface area heuristic), but the principle is the same.\n\nThree everyday consequences. A large empty box is expensive: an object made of distant pieces is better split. A very blurred object has a large box, since the box covers its whole path. And an object instanced a thousand times builds its tree only once.\n\nIn USD, the box of an object is the `extent` attribute, which renderers read without loading the geometry. In the Python API, `UsdGeom.BBoxCache` computes the one of any prim: you create it with `cache = UsdGeom.BBoxCache(Usd.TimeCode(1), [\'default\'])`, then `cache.ComputeWorldBound(prim)` returns the box in world coordinates, at frame 1.',
      formulaSection: {
        expr: '{{lime:t0}} = (box_min − {{or:origin}}) / {{rouge:direction}}   {{lime:t1}} = (box_max − {{or:origin}}) / {{rouge:direction}}   t_enter = max(min({{lime:t0}}, {{lime:t1}}))   t_exit = min(max({{lime:t0}}, {{lime:t1}}))   hit if t_enter < t_exit',
        read: 'The first two lines are computed axis by axis: at which {{lime:t}} the {{rouge:ray}} crosses each of the two planes. We enter the box with the last axis that enters it, and leave it with the first that leaves.',
        terms: [
          { sym: 'box_min, box_max', name: 'the two corners of the box', text: 'The smallest x, y, z of the contents, and the largest. The faces are parallel to the axes, which is what makes the computation so short.' },
          { sym: '{{lime:t0}}, {{lime:t1}}', name: 'the two crossings', text: 'Three values each, one per axis. If the {{rouge:ray}} goes backwards along an axis, {{lime:t1}} comes before {{lime:t0}}: hence the min and the max.' },
          { sym: 't_enter', name: 'the entry into the box', text: 'The largest of the three entries. It starts from t_min, to ignore what lies behind the origin.' },
          { sym: 't_exit', name: 'the exit from the box', text: 'The smallest of the three exits. It starts from the {{lime:t}} of the closest object found so far: a box further away is missed at once.' },
        ],
        ops: [{ op: 'sub' }, { op: 'min_max' }],
        derivation: [
          { text: 'We look for the {{lime:t}} at which the {{rouge:ray}} crosses a vertical plane, that of the points whose x is box_min.x. We start from the x of a point on the {{rouge:ray}}.', math: '{{rose:P}}.x = {{or:origin}}.x + {{lime:t}} · {{rouge:direction}}.x' },
          { text: 'That x must be the one of the plane.', math: '{{or:origin}}.x + {{lime:t}} · {{rouge:direction}}.x = box_min.x' },
          { text: 'We subtract the origin on both sides.', math: '{{lime:t}} · {{rouge:direction}}.x = box_min.x − {{or:origin}}.x' },
          { text: 'We divide by the direction.', math: '{{lime:t}} = (box_min.x − {{or:origin}}.x) / {{rouge:direction}}.x' },
        ],
        example:
          '{{or:origin}} = [0, 0, 0], {{rouge:direction}} = [4, 2, 1]\n\nbox_min = [4, 1, 0], box_max = [8, 6, 3]\n\nx: 4 / 4 = 1 and 8 / 4 = 2\n\ny: 1 / 2 = 0.5 and 6 / 2 = 3\n\nz: 0 / 1 = 0 and 3 / 1 = 3\n\nt_enter = max(1, 0.5, 0) = 1\n\nt_exit = min(2, 3, 3) = 2\n\n1 < 2: the box is hit',
      },
      params: {
        bvh: 'Search with the tree',
        spp: 'Rays per pixel (samples)',
        depth: 'Max depth (bounces)',
        width: 'Image width (pixels)',
        rays: 'Rays shown (% of pixels)',
      },
    },
  },
};
