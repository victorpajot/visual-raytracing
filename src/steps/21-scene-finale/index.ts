/**
 * Étape 21 — Scène finale du tome 2 (chapitre 10). Aucun calcul nouveau : tout ce que le tome ajoute, dans une
 * seule image, la leçon qui explique chaque élément, et ce que coûte un bruit plus faible.
 */
import type { Scene } from '../../engine/scene';
import { finalScene2 } from '../../scenes/final2';
import type { ParamValues, StepModule } from '../types';
import python from '../../../python/etapes/21_scene_finale.py?raw';

const scene = (v: ParamValues): Scene => finalScene2(v, { mist: v.mist === false ? 0 : 0.0001 });

export const step: StepModule = {
  id: 'scene-finale',
  order: 209,
  book: { volume: 2, chapter: 10, version: '4.0.2', anchor: 'ascenetestingallnewfeatures' },
  params: [
    { id: 'spp', kind: 'range', min: 1, max: 10000, step: 1, default: 250, scale: 'log', primary: true },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 40 },
    { id: 'width', kind: 'range', min: 16, max: 1200, step: 1, default: 400, scale: 'log' },
    { id: 'mist', kind: 'toggle', default: true },
    { id: 'layout', kind: 'range', min: 1, max: 20, step: 1, default: 1 },
    { id: 'rays', kind: 'range', min: 0, max: 0.5, step: 0.01, default: 0.02, tabs: ['backstage'] },
  ],
  scene,
  resolution: 'scene',
  mobileValues: { width: 240, spp: 100 },
  pythonValues: { width: 32, spp: 16, depth: 10 },
  bookValues: { width: 800, spp: 10000, depth: 40, mist: true, layout: 1 },
  presets: [
    { label: '16 samples', values: { spp: 16 } },
    { label: '1000 samples', values: { spp: 1000 } },
    { label: { fr: '4 rebonds', en: '4 bounces' }, values: { depth: 4 } },
    { label: { fr: 'sans brume', en: 'no mist' }, values: { mist: false } },
    { label: { fr: 'autre scène', en: 'another scene' }, values: { layout: 7 } },
    { label: '32 × 32', values: { width: 32 } },
  ],
  backstage: '3d',
  backstageLayers: { bounces: true, sky: true },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), frameLookat: true }),
  requires: ['diffuse', 'metal', 'dielectric', 'positionableCamera', 'motionBlur', 'bvh', 'textures', 'noise', 'quads', 'lights', 'instances', 'volumes'],
  python: { file: 'python/etapes/21_scene_finale.py', source: python },
  ideaFigures: { 0: 'final2Tour', 1: 'final2Blue', 2: 'final2Mist', 3: 'final2Noise' },
  texts: {
    fr: {
      title: 'Scène finale du tome 2',
      ideas: [
        "**Tout le tome 2 tient dans cette image.** Une lampe, des boîtes, une sphère qui bouge, deux textures, deux volumes, et un arbre pour aller vite. Choisis un élément pour retrouver la leçon qui le produit.",
        "**La boule bleue est du verre rempli d'un volume.** Une partie de la lumière se reflète sur le verre, le reste entre, change de direction à chaque particule et ressort teinté. La peau, la cire et le marbre réel font la même chose sous leur surface : c'est le {{terme:subsurface scattering}}.",
        "**Une brume très légère remplit toute la scène.** Elle dévie quelques {{rouge:rayons}} entre les objets, éclaire un peu les ombres et voile ce qui est loin. En production, c'est le volume d'atmosphère d'un plan.",
        "**Le bruit vient des chemins qui ne trouvent pas la lampe.** Ils rapportent du noir, et le pixel fait la moyenne avec les rares chemins très lumineux. Ajouter des samples réduit le bruit, mais de moins en moins vite ; le tome suivant attaque la cause, en visant la lampe.",
      ],
      cases: [
        { title: "Le chemin d'un sample", text: "On suit un {{rouge:rayon}} de la caméra jusqu'à la lampe, et la part de lumière que chaque élément renvoie.", worked: 'final2Path' },
        { title: 'Pourquoi 10 000 samples', text: "De combien ce pixel peut-il encore se tromper, et que gagne-t-on à attendre ?", worked: 'final2Noise' },
        { title: "Le coût de l'image", text: "Combien de tests faut-il pour toute l'image, avec et sans arbre ?", worked: 'final2Cost' },
      ],
      code: "Le code des étapes précédentes, réuni. `color_seen` cherche la surface la plus proche parmi le sol, la lampe et les sphères, puis demande à chaque volume s'il arrête le {{rouge:rayon}} avant elle. Deux recherches passent à numpy, sur tous les objets d'un coup : en Python, c'est plus rapide que de descendre dans un arbre.",
      render:
        "Les réglages de départ laissent du bruit, et les valeurs du livre demandent cent soixante fois plus de samples au total. Monte les samples par étapes, ou enlève la brume pour voir ce qu'elle ajoute.{{livre:Image 23 du chapitre 10, à 800 pixels de large et 10 000 samples. Le livre conseille lui aussi une version rapide, à 400 pixels et 250 samples. Il ne fixe pas la graine : les hauteurs du sol et l'amas ne sont pas les siens.}}",
      backstage:
        "La brume n'est pas dessinée, car elle contient toute la vue. Clique un pixel de la boule bleue : ses chemins entrent dans le verre, y changent plusieurs fois de direction, puis ressortent vers la scène.",
      bridge:
        "Avec cette image, le moteur a les briques d'un moteur de production : lampes, textures, instances, volumes, flou de mouvement et arbre d'accélération. Ce qui l'en sépare encore est la façon de tirer les {{rouge:rayons}} : Arnold et RenderMan visent les lampes à chaque rebond, arrêtent plus tôt les pixels déjà propres, puis passent un denoiser. C'est la même loi en 1 / √N qui justifie les trois : sous un certain bruit, chaque gain coûte trop cher en samples.\n\nPour rendre une scène USD, un moteur commence par la lire. Dans l'API Python : `stage = Usd.Stage.Open('final.usda')` ouvre la scène composée, avec tous ses layers. `for prim in stage.Traverse():` parcourt les prims actifs, un par un. `prim.IsA(UsdGeom.Sphere)` dit si c'est une sphère, et `UsdGeom.Sphere(prim).GetRadiusAttr().Get()` donne son rayon. `api = UsdShade.MaterialBindingAPI(prim)` donne accès aux assignations de matériau, et `material, rel = api.ComputeBoundMaterial()` retrouve celui du prim, même s'il est assigné plus haut dans la hiérarchie. Nos scènes suivent déjà ce découpage : des prims avec un chemin, un type, des `xformOp` et un `material:binding`.",
      formulaSection: {
        expr: 'pixel = (color_1 + … + color_N) / N   noise = spread / √N',
        read: "La première égalité est la moyenne des samples. La seconde dit de combien cette moyenne s'éloigne, en général, de la vraie valeur du pixel.",
        terms: [
          { sym: 'N', name: 'le nombre de samples', text: 'samples_per_pixel dans le code.' },
          { sym: 'color_1 … color_N', name: 'la lumière de chaque chemin', text: "Zéro si le chemin n'a pas trouvé la lampe." },
          { sym: 'spread', name: "l'écart type des samples", text: "La distance typique entre un sample et la moyenne. Grand quand peu de chemins trouvent la lampe et rapportent beaucoup ; nul si tous rapportent la même chose." },
          { sym: 'noise', name: 'le bruit du pixel', text: "L'écart qui reste entre la moyenne et la vraie valeur. Deux pixels voisins ne se trompent pas du même côté : c'est le grain qu'on voit." },
        ],
        ops: [{ op: 'average' }, { op: 'spread' }, { op: 'sqrt' }],
        derivation: [
          { text: "On cherche de combien varie la moyenne de N samples. On part de l'écart au carré d'un seul sample, appelé la variance.", math: 'variance(color) = spread²' },
          { text: "Les samples sont tirés indépendamment. Leurs écarts se compensent en partie, et ce sont les variances qui s'ajoutent.", math: 'variance(color_1 + … + color_N) = N · spread²' },
          { text: 'Diviser une valeur par N divise son écart par N, donc sa variance par N².', math: 'variance(pixel) = N · spread² / N²' },
          { text: 'On simplifie par N.', math: 'variance(pixel) = spread² / N' },
          { text: "Le bruit est l'écart, pas son carré : on prend la racine.", math: 'noise = spread / √N' },
        ],
        example:
          "un sample sur dix trouve la lampe et rapporte 5, les autres 0\n\npixel = 0.1 · 5 = 0.5\n\nvariance = 0.1 · (5 − 0.5)² + 0.9 · (0 − 0.5)²\n\nvariance = 2.025 + 0.225 = 2.25\n\nspread = √2.25 = 1.5\n\nN = 100 : noise = 1.5 / 10 = 0.15\n\nN = 400 : noise = 1.5 / 20 = 0.075\n\nN = 10000 : noise = 1.5 / 100 = 0.015",
      },
      params: {
        spp: 'Rayons par pixel (samples)',
        depth: 'Profondeur max (rebonds)',
        width: 'Largeur de l’image (pixels)',
        mist: 'Brume dans toute la scène',
        layout: 'Tirage de la scène',
        rays: 'Rayons affichés (% des pixels)',
      },
    },
    en: {
      title: 'Final scene of book 2',
      ideas: [
        '**The whole of book 2 fits in this image.** A lamp, boxes, a sphere that moves, two textures, two volumes, and a tree to go fast. Pick an element to find the lesson that produces it.',
        '**The blue ball is glass filled with a volume.** Part of the light reflects on the glass, the rest goes in, changes direction at each particle and comes out tinted. Skin, wax and real marble do the same under their surface: this is {{terme:subsurface scattering}}.',
        '**A very light mist fills the whole scene.** It deflects a few {{rouge:rays}} between the objects, lights the shadows a little and veils what is far away. In production, it is the atmosphere volume of a shot.',
        '**The noise comes from the paths that do not find the lamp.** They bring back black, and the pixel averages them with the few very bright paths. Adding samples reduces the noise, but more and more slowly; the next book tackles the cause, by aiming at the lamp.',
      ],
      cases: [
        { title: 'The path of a sample', text: 'We follow a {{rouge:ray}} from the camera to the lamp, and the share of light each element sends back.', worked: 'final2Path' },
        { title: 'Why 10,000 samples', text: 'How wrong can this pixel still be, and what do we gain by waiting?', worked: 'final2Noise' },
        { title: 'The cost of the image', text: 'How many tests does the whole image take, with and without the tree?', worked: 'final2Cost' },
      ],
      code: 'The code of the previous steps, together. `color_seen` looks for the closest surface among the ground, the lamp and the spheres, then asks each volume whether it stops the {{rouge:ray}} before it. Two searches move to numpy, on all the objects at once: in Python, this is faster than going down a tree.',
      render:
        "The starting settings leave some noise, and the book's values take a hundred and sixty times more samples in total. Raise the samples step by step, or remove the mist to see what it adds.{{livre:Image 23 of chapter 10, 800 pixels wide with 10,000 samples. The book also suggests a quick version, at 400 pixels and 250 samples. It does not fix the seed: the heights of the ground and the cluster are not the same.}}",
      backstage:
        'The mist is not drawn, because it contains the whole view. Click a pixel of the blue ball: its paths go into the glass, change direction several times inside, then come back out to the scene.',
      bridge:
        "With this image, the renderer has the building blocks of a production renderer: lights, textures, instances, volumes, motion blur and an acceleration tree. What still separates them is the way {{rouge:rays}} are drawn: Arnold and RenderMan aim at the lights at each bounce, stop the pixels that are already clean earlier, then run a denoiser. The same 1 / √N law justifies all three: below a certain noise, each gain costs too many samples.\n\nTo render a USD scene, a renderer starts by reading it. In the Python API: `stage = Usd.Stage.Open('final.usda')` opens the composed scene, with all its layers. `for prim in stage.Traverse():` goes through the active prims, one by one. `prim.IsA(UsdGeom.Sphere)` says whether it is a sphere, and `UsdGeom.Sphere(prim).GetRadiusAttr().Get()` gives its radius. `api = UsdShade.MaterialBindingAPI(prim)` gives access to the material assignments, and `material, rel = api.ComputeBoundMaterial()` finds the one of the prim, even when it is assigned higher up in the hierarchy. Our scenes already follow this layout: prims with a path, a type, `xformOp` attributes and a `material:binding`.",
      formulaSection: {
        expr: 'pixel = (color_1 + … + color_N) / N   noise = spread / √N',
        read: 'The first equality is the mean of the samples. The second says how far this mean usually is from the true value of the pixel.',
        terms: [
          { sym: 'N', name: 'the number of samples', text: 'samples_per_pixel in the code.' },
          { sym: 'color_1 … color_N', name: 'the light of each path', text: 'Zero if the path did not find the lamp.' },
          { sym: 'spread', name: 'the standard deviation of the samples', text: 'The typical distance between a sample and the mean. Large when few paths find the lamp and bring a lot; zero if they all bring the same thing.' },
          { sym: 'noise', name: 'the noise of the pixel', text: 'The difference that remains between the mean and the true value. Two neighbouring pixels are not wrong on the same side: this is the grain we see.' },
        ],
        ops: [{ op: 'average' }, { op: 'spread' }, { op: 'sqrt' }],
        derivation: [
          { text: 'We look for how much the mean of N samples varies. We start from the squared deviation of a single sample, called the variance.', math: 'variance(color) = spread²' },
          { text: 'The samples are drawn independently. Their deviations partly cancel out, and it is the variances that add up.', math: 'variance(color_1 + … + color_N) = N · spread²' },
          { text: 'Dividing a value by N divides its deviation by N, so its variance by N².', math: 'variance(pixel) = N · spread² / N²' },
          { text: 'We simplify by N.', math: 'variance(pixel) = spread² / N' },
          { text: 'The noise is the deviation, not its square: we take the root.', math: 'noise = spread / √N' },
        ],
        example:
          'one sample in ten finds the lamp and brings 5, the others 0\n\npixel = 0.1 · 5 = 0.5\n\nvariance = 0.1 · (5 − 0.5)² + 0.9 · (0 − 0.5)²\n\nvariance = 2.025 + 0.225 = 2.25\n\nspread = √2.25 = 1.5\n\nN = 100: noise = 1.5 / 10 = 0.15\n\nN = 400: noise = 1.5 / 20 = 0.075\n\nN = 10000: noise = 1.5 / 100 = 0.015',
      },
      params: {
        spp: 'Rays per pixel (samples)',
        depth: 'Max depth (bounces)',
        width: 'Image width (pixels)',
        mist: 'Mist in the whole scene',
        layout: 'Draw of the scene',
        rays: 'Rays shown (% of pixels)',
      },
    },
  },
};
