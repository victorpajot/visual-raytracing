/**
 * Étape 20 — Volumes (tome 2, chapitre 9). Les deux blocs de la Cornell box remplis d'un milieu homogène : une
 * suie qui absorbe tout, un brouillard qui renvoie tout.
 */
import type { Scene } from '../../engine/scene';
import { cornellSmoke } from '../../scenes/book2';
import type { ParamValues, StepModule } from '../types';
import python from '../../../python/etapes/20_volumes.py?raw';

const scene = (v: ParamValues): Scene => cornellSmoke(v, { density: Number(v.density) });

export const step: StepModule = {
  id: 'volumes',
  order: 208,
  book: { volume: 2, chapter: 9, version: '4.0.2', anchor: 'volumes' },
  params: [
    { id: 'density', kind: 'range', min: 0.001, max: 0.1, step: 0.001, default: 0.01, scale: 'log', primary: true },
    { id: 'spp', kind: 'range', min: 1, max: 2000, step: 1, default: 200, scale: 'log' },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 50 },
    { id: 'width', kind: 'range', min: 16, max: 1200, step: 1, default: 400, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 0.5, step: 0.01, default: 0.02, tabs: ['backstage'] },
  ],
  scene,
  resolution: 'scene',
  mobileValues: { spp: 100, width: 240 },
  pythonValues: { width: 32, spp: 16, depth: 10 },
  bookValues: { density: 0.01, width: 600, spp: 200, depth: 50 },
  presets: [
    { label: { fr: 'brume', en: 'haze' }, values: { density: 0.002 } },
    { label: { fr: 'fumée', en: 'smoke' }, values: { density: 0.01 } },
    { label: { fr: 'presque solide', en: 'almost solid' }, values: { density: 0.1 } },
    { label: '1000 samples', values: { spp: 1000 } },
  ],
  backstage: '3d',
  backstageLayers: { bounces: true, sky: true },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), frameLookat: true, frameScene: true }),
  requires: ['diffuse', 'positionableCamera', 'quads', 'lights', 'instances', 'volumes'],
  python: { file: 'python/etapes/20_volumes.py', source: python },
  ideaFigures: { 0: 'volCross', 1: 'volDistance', 2: 'volAlbedo', 3: 'volDensity' },
  texts: {
    fr: {
      title: 'Volumes',
      ideas: [
        "**Un {{terme:volume}} est rempli de particules en suspension.** Des gouttelettes pour le brouillard, de la suie pour la fumée. Entre deux particules, la lumière va tout droit ; quand elle en rencontre une, elle est absorbée ou change de direction.",
        "**Le moteur ne stocke pas les particules : il tire une distance au hasard.** Un seul nombre, la {{terme:densité}}, dit à quelle fréquence le {{rouge:rayon}} en rencontre une. Si la distance tirée dépasse la sortie du volume, le {{rouge:rayon}} l'a traversé sans rien toucher.",
        "**Après une collision, la lumière repart dans n'importe quelle direction.** Une particule n'a pas de face, donc pas de {{turquoise:normale}} : toutes les directions sont possibles, y compris tout droit. Son albedo dit quelle part elle renvoie : la suie absorbe presque tout, une goutte d'eau presque rien.",
        "**La densité fait passer de la brume au presque solide.** Dans un milieu très dense, la lumière rencontre une particule dès l'entrée : on ne voit plus que le bord, comme une surface. Le contour du volume, lui, ne change pas.",
      ],
      cases: [
        { title: 'Un rayon dans la fumée', text: "Ce {{rouge:rayon}} entre dans un bloc : rencontre-t-il une particule, et où ?", worked: 'volHit' },
        { title: 'Quelle part traverse', text: 'Sur tous les samples du pixel, combien ressortent du bloc sans avoir rien touché ?', worked: 'volShare' },
      ],
      code: "`hit_volume` remplace `hit_instance` : on garde l'entrée et la sortie de la boîte, on tire une distance, et on la compare à l'épaisseur traversée. Dans `color_seen`, une seule ligne change : pour une particule, le rebond est `random_unit_vector`, sans {{turquoise:normale}}.",
      render:
        "Le grand bloc est une suie qui absorbe toute la lumière, le petit un brouillard qui la renvoie toute. Les deux ont la même densité ; change-la pour voir apparaître les murs derrière, ou deux blocs presque solides.{{livre:Image 22 du chapitre 9, à 600 pixels et 200 samples. La lampe est plus grande que dans les deux chapitres précédents, pour réduire le bruit.}}",
      backstage:
        "Clique un pixel du brouillard : les chemins changent de direction à l'intérieur du bloc, à chaque particule rencontrée. Dans la suie, ils s'y arrêtent.",
      bridge:
        "Un `standard_volume` d'Arnold ou un `PxrVolume` de RenderMan a ces mêmes réglages : une densité, une couleur de scattering, et une anisotropie. Une anisotropie de 0 est le cas de cette leçon ; positive, la lumière continue surtout vers l'avant, comme dans un vrai nuage. Le subsurface en « random walk » est ce même calcul à l'intérieur d'un mesh, avec une densité forte.\n\nLa densité d'un VDB change d'un voxel à l'autre. Le moteur tire alors ses distances avec la densité la plus forte de la zone, puis accepte chaque collision avec la probabilité `densité locale / densité max` : c'est le delta tracking. Le bruit d'un volume vient de tous ces tirages, et les rebonds permis s'y règlent à part, avec le volume depth.\n\nEn USD, un volume est un prim qui pointe vers des champs. Dans l'API Python : `smoke = UsdVol.Volume.Define(stage, '/World/smoke')` crée le volume ; `field = UsdVol.OpenVDBAsset.Define(stage, '/World/smoke/density')` crée un champ ; `field.CreateFilePathAttr('smoke.vdb')` donne le fichier, et `field.CreateFieldNameAttr('density')` la grille à y lire. `smoke.CreateFieldRelationship('density', field.GetPath())` relie les deux : le shader de volume lit alors ce champ sous le nom `density`. Un milieu homogène comme ici n'a besoin d'aucun champ, un mesh fermé et un shader de volume suffisent.",
      formulaSection: {
        expr: 'distance = −log(random) / density   collision si distance < distance_inside   {{lime:t}} = t_enter + distance / length({{rouge:direction}})',
        read: "La première égalité donne la distance parcourue avant une particule. On la compare à l'épaisseur du volume le long du {{rouge:rayon}}, puis on la convertit en {{lime:t}}.",
        terms: [
          { sym: 'density', name: 'la densité', text: 'Le nombre moyen de collisions par unité de longueur. À 0.01, une collision toutes les 100 unités en moyenne.' },
          { sym: 'random', name: 'un nombre au hasard', text: 'Entre 0 et 1. Un tirage proche de 1 donne une distance courte, proche de 0 une distance longue.' },
          { sym: 't_enter, t_exit', name: "l'entrée et la sortie", text: 'Les deux {{lime:t}} où le {{rouge:rayon}} passe le contour du volume. Si l’origine est déjà dedans, l’entrée est l’origine.' },
          { sym: 'distance_inside', name: "l'épaisseur traversée", text: '(t_exit − t_enter) · length({{rouge:direction}}) : la longueur du {{rouge:rayon}} à l’intérieur.' },
        ],
        ops: [{ op: 'log' }, { op: 'exp', text: "Dans la démonstration : la part des {{rouge:rayons}} encore en chemin baisse en suivant cette courbe." }, { op: 'random' }, { op: 'length' }],
        derivation: [
          { text: 'On découpe un trajet de longueur L en n petits pas. Sur un pas, la probabilité de rencontrer une particule est proportionnelle à sa longueur.', math: 'collision sur un pas = density · L / n' },
          { text: "Pour aller jusqu'au bout, il faut n'en rencontrer aucune, à chacun des n pas.", math: 'part qui arrive en L = (1 − density · L / n)ⁿ' },
          { text: "Avec des pas de plus en plus petits, ce produit devient une exponentielle.", math: 'part qui arrive en L = exp(−density · L)' },
          { text: "On cherche une distance au hasard qui respecte ces parts. On tire donc la part, entre 0 et 1, et on cherche la distance où elle est atteinte.", math: 'random = exp(−density · distance)' },
          { text: 'Le logarithme défait l’exponentielle.', math: 'log(random) = −density · distance' },
          { text: 'On isole la distance.', math: 'distance = −log(random) / density' },
        ],
        example:
          'density = 0.01, un rayon qui traverse 165 unités du bloc\n\npremier tirage : random = 0.5\n\n−log(0.5) = 0.6931\n\ndistance = 0.6931 / 0.01 = 69.31\n\n69.31 < 165 : collision\n\ndeuxième tirage : random = 0.1\n\n−log(0.1) = 2.303\n\ndistance = 2.303 / 0.01 = 230.3\n\n230.3 > 165 : le rayon traverse\n\npart qui traverse : exp(−0.01 · 165) = 0.192',
      },
      params: {
        density: 'Densité des volumes',
        spp: 'Rayons par pixel (samples)',
        depth: 'Profondeur max (rebonds)',
        width: 'Largeur de l’image (pixels)',
        rays: 'Rayons affichés (% des pixels)',
      },
    },
    en: {
      title: 'Volumes',
      ideas: [
        '**A {{terme:volume}} is filled with suspended particles.** Droplets for fog, soot for smoke. Between two particles, light goes straight; when it meets one, it is absorbed or changes direction.',
        '**The renderer does not store the particles: it draws a random distance.** A single number, the {{terme:density}}, says how often the {{rouge:ray}} meets one. If the distance drawn goes past the exit of the volume, the {{rouge:ray}} went through without hitting anything.',
        '**After a collision, light leaves in any direction.** A particle has no face, so no {{turquoise:normal}}: all directions are possible, including straight ahead. Its albedo says what share it sends back: soot absorbs almost everything, a water droplet almost nothing.',
        '**Density goes from haze to almost solid.** In a very dense medium, light meets a particle as soon as it enters: we only see the edge, like a surface. The outline of the volume does not change.',
      ],
      cases: [
        { title: 'A ray in the smoke', text: 'This {{rouge:ray}} enters a block: does it meet a particle, and where?', worked: 'volHit' },
        { title: 'What share goes through', text: 'Over all the samples of the pixel, how many leave the block without hitting anything?', worked: 'volShare' },
      ],
      code: '`hit_volume` replaces `hit_instance`: we keep the entry and the exit of the box, draw a distance, and compare it with the thickness crossed. In `color_seen`, a single line changes: for a particle, the bounce is `random_unit_vector`, without a {{turquoise:normal}}.',
      render:
        'The tall block is a soot that absorbs all the light, the small one a fog that sends all of it back. Both have the same density; change it to see the walls appear behind, or two almost solid blocks.{{livre:Image 22 of chapter 9, at 600 pixels and 200 samples. The lamp is larger than in the two previous chapters, to reduce the noise.}}',
      backstage: 'Click a pixel of the fog: the paths change direction inside the block, at each particle they meet. In the soot, they stop there.',
      bridge:
        "An Arnold `standard_volume` or a RenderMan `PxrVolume` has these same settings: a density, a scattering colour, and an anisotropy. An anisotropy of 0 is the case of this lesson; when positive, light mostly carries on forward, as in a real cloud. “Random walk” subsurface is this same computation inside a mesh, with a high density.\n\nThe density of a VDB changes from one voxel to the next. The renderer then draws its distances with the highest density of the region, and accepts each collision with the probability `local density / max density`: this is delta tracking. The noise of a volume comes from all these draws, and the bounces allowed in it have their own setting, the volume depth.\n\nIn USD, a volume is a prim that points to fields. In the Python API: `smoke = UsdVol.Volume.Define(stage, '/World/smoke')` creates the volume; `field = UsdVol.OpenVDBAsset.Define(stage, '/World/smoke/density')` creates a field; `field.CreateFilePathAttr('smoke.vdb')` gives the file, and `field.CreateFieldNameAttr('density')` the grid to read in it. `smoke.CreateFieldRelationship('density', field.GetPath())` links the two: the volume shader then reads this field under the name `density`. A homogeneous medium like this one needs no field, a closed mesh and a volume shader are enough.",
      formulaSection: {
        expr: 'distance = −log(random) / density   collision if distance < distance_inside   {{lime:t}} = t_enter + distance / length({{rouge:direction}})',
        read: 'The first equality gives the distance travelled before a particle. We compare it with the thickness of the volume along the {{rouge:ray}}, then convert it to {{lime:t}}.',
        terms: [
          { sym: 'density', name: 'the density', text: 'The average number of collisions per unit of length. At 0.01, one collision every 100 units on average.' },
          { sym: 'random', name: 'a random number', text: 'Between 0 and 1. A draw close to 1 gives a short distance, close to 0 a long one.' },
          { sym: 't_enter, t_exit', name: 'the entry and the exit', text: 'The two {{lime:t}} at which the {{rouge:ray}} crosses the outline of the volume. If the origin is already inside, the entry is the origin.' },
          { sym: 'distance_inside', name: 'the thickness crossed', text: '(t_exit − t_enter) · length({{rouge:direction}}): the length of the {{rouge:ray}} inside.' },
        ],
        ops: [{ op: 'log' }, { op: 'exp', text: 'In the derivation: the share of {{rouge:rays}} still on their way goes down along this curve.' }, { op: 'random' }, { op: 'length' }],
        derivation: [
          { text: 'We cut a path of length L into n small steps. Over one step, the probability of meeting a particle is proportional to its length.', math: 'collision over one step = density · L / n' },
          { text: 'To get to the end, none must be met, at each of the n steps.', math: 'share that reaches L = (1 − density · L / n)ⁿ' },
          { text: 'With smaller and smaller steps, this product becomes an exponential.', math: 'share that reaches L = exp(−density · L)' },
          { text: 'We look for a random distance that follows these shares. So we draw the share, between 0 and 1, and look for the distance at which it is reached.', math: 'random = exp(−density · distance)' },
          { text: 'The logarithm undoes the exponential.', math: 'log(random) = −density · distance' },
          { text: 'We isolate the distance.', math: 'distance = −log(random) / density' },
        ],
        example:
          'density = 0.01, a ray that crosses 165 units of the block\n\nfirst draw: random = 0.5\n\n−log(0.5) = 0.6931\n\ndistance = 0.6931 / 0.01 = 69.31\n\n69.31 < 165: collision\n\nsecond draw: random = 0.1\n\n−log(0.1) = 2.303\n\ndistance = 2.303 / 0.01 = 230.3\n\n230.3 > 165: the ray goes through\n\nshare that goes through: exp(−0.01 · 165) = 0.192',
      },
      params: {
        density: 'Density of the volumes',
        spp: 'Rays per pixel (samples)',
        depth: 'Max depth (bounces)',
        width: 'Image width (pixels)',
        rays: 'Rays shown (% of pixels)',
      },
    },
  },
};
