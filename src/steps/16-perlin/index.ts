/**
 * Étape 16 — Bruit de Perlin (tome 2, chapitre 5). La mise en place de l'étape 15, avec une seule texture
 * calculée : le réglage `noise` rejoue les étapes du chapitre, de la valeur par case jusqu'au marbre.
 */
import { NOISE_KINDS, type NoiseKind, type Scene, type Texture } from '../../engine/scene';
import { ballOnGround } from '../../scenes/book2';
import type { ParamValues, StepModule } from '../types';
import python from '../../../python/etapes/16_perlin.py?raw';

function scene(v: ParamValues): Scene {
  const noise: Texture = { type: 'noise', kind: v.noise as NoiseKind, scale: Number(v.scale) };
  return ballOnGround(v, noise, noise);
}

export const step: StepModule = {
  id: 'perlin',
  order: 204,
  book: { volume: 2, chapter: 5, version: '4.0.2', anchor: 'perlinnoise' },
  params: [
    { id: 'noise', kind: 'choice', options: [...NOISE_KINDS], default: 'marble', primary: true },
    { id: 'scale', kind: 'range', min: 0.5, max: 10, step: 0.5, default: 4 },
    { id: 'spp', kind: 'range', min: 1, max: 500, step: 1, default: 100, scale: 'log' },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 50 },
    { id: 'width', kind: 'range', min: 16, max: 1200, step: 1, default: 400, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 0.5, step: 0.01, default: 0.05, tabs: ['backstage'] },
  ],
  scene,
  resolution: 'scene',
  mobileValues: { spp: 32 },
  pythonValues: { width: 32, spp: 16, depth: 10 },
  bookValues: { noise: 'marble', scale: 4, width: 400, spp: 100, depth: 50 },
  presets: NOISE_KINDS.map((k, n) => ({
    label: { fr: ['cases', 'mélange', 'mélange adouci', 'Perlin', 'turbulence', 'marbre'][n], en: ['cells', 'blend', 'soft blend', 'Perlin', 'turbulence', 'marble'][n] },
    values: { noise: k },
  })),
  backstage: '3d',
  backstageLayers: { bounces: true, sky: false },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), frameLookat: true }),
  requires: ['diffuse', 'positionableCamera', 'textures', 'noise'],
  python: { file: 'python/etapes/16_perlin.py', source: python },
  ideaFigures: { 0: 'noiseField', 1: 'noiseCell', 2: 'noiseOctaves', 3: 'noiseMarble' },
  texts: {
    fr: {
      title: 'Bruit de Perlin',
      ideas: [
        "**Un {{terme:bruit}} est un hasard régulier.** Il donne un nombre en chaque point de l'espace, toujours le même au même endroit, et presque le même juste à côté. Un tirage neuf à chaque point ne donnerait que du grain.",
        "**Le {{terme:bruit de Perlin}} pose un {{turquoise:vecteur}} au hasard à chaque coin d'une grille.** Chaque coin donne un nombre selon la place du {{rose:point}} par rapport à son vecteur, et on mélange ceux de la case. Le grain ne suit plus la grille.",
        "**La {{terme:turbulence}} additionne plusieurs échelles du même bruit.** Une matière réelle a de grandes formes et de petits détails : on ajoute des bruits de plus en plus fins, chacun plus faible que le précédent.",
        "**Le marbre est un motif régulier que la turbulence déforme.** Le bruit sert rarement de couleur tel quel. Ici, il décale des bandes, comme les veines d'une roche qui a été plissée.",
      ],
      cases: [
        { title: 'Le bruit en un point', text: "Quelle valeur a le bruit à l'endroit que touche le {{rouge:rayon}} ?", worked: 'noiseCorners' },
        { title: 'La couleur du marbre', text: "Au même endroit, on additionne sept échelles, puis on décale les bandes.", worked: 'noiseMarble' },
      ],
      code: "`noise` fait le mélange des huit coins, `turb` additionne sept échelles, `marble` en tire un gris. Les tables sont tirées une seule fois, avec une graine fixe : le motif est le même à chaque rendu.{{livre:Le livre ne fixe pas sa graine, son marbre a donc d'autres veines.}}",
      render:
        "Parcours les presets dans l'ordre : ce sont les étapes du calcul, de la valeur par case jusqu'au marbre. La boule est coupée dans le même bloc que le sol, leurs veines se suivent.{{livre:Images 9 à 15 du chapitre 5. La fréquence ne change pas la turbulence seule, comme dans le livre.}}",
      backstage:
        "Clique un pixel de la boule : seule la position du point touché compte pour sa couleur. Le sol est la même texture, dessinée ici d'une seule couleur.",
      bridge:
        "Ce sont les nœuds noise et fractal des moteurs de production. Leurs réglages sont ceux de cette leçon : `octaves` est le nombre d'échelles, `lacunarity` ce qui multiplie la fréquence d'une échelle à l'autre (2 ici), `gain` ou `persistence` ce qui multiplie l'amplitude (0.5 ici).\n\nLe point compte autant que le bruit. Calculé dans l'espace du monde, le motif glisse sur un objet animé ; on utilise donc l'espace de l'objet, ou une position de repos : l'attribut `rest` dans Houdini, le primvar `__Pref` dans RenderMan, que le nœud PxrManifold3D lit pour poser un motif sur un objet qui se déforme.\n\nDans l'API Python d'USD, cette position se range dans un primvar, une valeur par point : `UsdGeom.PrimvarsAPI(mesh).CreatePrimvar('Pref', Sdf.ValueTypeNames.Point3fArray, UsdGeom.Tokens.vertex)`, puis `.Set(mesh.GetPointsAttr().Get())` y copie les points de la pose de repos.",
      formulaSection: {
        expr: 'noise({{rose:P}}) = Σ weight · ({{turquoise:vector}} · offset)   turb({{rose:P}}) = |noise({{rose:P}}) + noise(2 · {{rose:P}}) / 2 + noise(4 · {{rose:P}}) / 4 + …|   gray = 0.5 · (1 + sin(scale · {{rose:P}}[2] + 10 · turb({{rose:P}})))',
        read: "La première somme porte sur les huit coins de la case où se trouve le {{rose:point}}, la deuxième sur sept échelles. La dernière ligne donne le gris du marbre.",
        terms: [
          { sym: '{{turquoise:vector}}', name: 'le vecteur du coin', text: 'De longueur 1, tiré au hasard une fois pour toutes. Le numéro de la case choisit lequel.' },
          { sym: 'offset', name: 'du coin au point', text: 'Trois nombres entre −1 et 1.' },
          { sym: 'weight', name: 'le poids du coin', text: "1 quand le {{rose:point}} est sur ce coin, 0 dès qu'il atteint une face opposée. Les huit poids font 1 au total." },
          { sym: 'turb', name: 'la turbulence', text: 'Un nombre positif, rarement plus grand que 1.' },
          { sym: 'scale', name: 'la fréquence des bandes', text: 'Deux bandes claires se suivent tous les 2π / scale, le long de z.' },
        ],
        ops: [{ op: 'floor' }, { op: 'dot' }, { op: 'smoothstep' }, { op: 'weighted_sum' }, { op: 'sin' }],
        example:
          "à une dimension, entre deux coins : {{rose:P}} = 0.25\n\nvecteurs des coins : 1 à gauche, −1 à droite\n\noffset : 0.25 depuis la gauche, −0.75 depuis la droite\n\nvaleurs : 1 · 0.25 = 0.25 et −1 · −0.75 = 0.75\n\npoids de droite : 0.25² · (3 − 2 · 0.25) = 0.156\n\npoids de gauche : 1 − 0.156 = 0.844\n\nnoise = 0.844 · 0.25 + 0.156 · 0.75 = 0.328",
      },
      params: {
        noise: 'Étape du calcul', 'noise.cells': 'Une valeur par case', 'noise.linear': 'Mélange des coins', 'noise.smooth': 'Mélange adouci', 'noise.gradient': 'Vecteurs (Perlin)', 'noise.turbulence': 'Turbulence', 'noise.marble': 'Marbre',
        scale: 'Fréquence',
        spp: 'Rayons par pixel (samples)',
        depth: 'Profondeur max (rebonds)',
        width: 'Largeur de l’image (pixels)',
        rays: 'Rayons affichés (% des pixels)',
      },
    },
    en: {
      title: 'Perlin noise',
      ideas: [
        '**A {{terme:noise}} is a regular kind of chance.** It gives a number at every point in space, always the same at the same place, and almost the same right beside it. A new draw at each point would only give grain.',
        '**{{terme:Perlin noise}} puts a random {{turquoise:vector}} at each corner of a grid.** Each corner gives a number depending on where the {{rose:point}} lies relative to its vector, and we blend those of the cell. The grain no longer follows the grid.',
        '**{{terme:Turbulence}} adds up several scales of the same noise.** A real material has large shapes and small details: we add finer and finer noises, each weaker than the one before.',
        '**Marble is a regular pattern that turbulence distorts.** Noise is rarely used as a colour directly. Here it shifts stripes, like the veins of a rock that has been folded.',
      ],
      cases: [
        { title: 'The noise at a point', text: 'What value does the noise have at the place the {{rouge:ray}} hits?', worked: 'noiseCorners' },
        { title: 'The colour of the marble', text: 'At the same place, we add up seven scales, then shift the stripes.', worked: 'noiseMarble' },
      ],
      code: '`noise` blends the eight corners, `turb` adds up seven scales, `marble` makes a grey out of it. The tables are drawn only once, with a fixed seed: the pattern is the same at every render.{{livre:The book does not fix its seed, so its marble has other veins.}}',
      render:
        'Go through the presets in order: they are the stages of the computation, from one value per cell to marble. The ball is cut from the same block as the ground, so their veins line up.{{livre:Images 9 to 15 of chapter 5. The frequency does not change the turbulence alone, as in the book.}}',
      backstage:
        'Click a pixel of the ball: only the position of the hit point matters for its colour. The ground is the same texture, drawn here in a single colour.',
      bridge:
        'These are the noise and fractal nodes of production renderers. Their controls are those of this lesson: `octaves` is the number of scales, `lacunarity` what multiplies the frequency from one scale to the next (2 here), `gain` or `persistence` what multiplies the amplitude (0.5 here).\n\nThe point matters as much as the noise. Computed in world space, the pattern slides over an animated object; so we use object space, or a rest position: the `rest` attribute in Houdini, the `__Pref` primvar in RenderMan, which the PxrManifold3D node reads to place a pattern on a deforming object.\n\nIn the USD Python API, this position is stored in a primvar, one value per point: `UsdGeom.PrimvarsAPI(mesh).CreatePrimvar(\'Pref\', Sdf.ValueTypeNames.Point3fArray, UsdGeom.Tokens.vertex)`, then `.Set(mesh.GetPointsAttr().Get())` copies the points of the rest pose into it.',
      formulaSection: {
        expr: 'noise({{rose:P}}) = Σ weight · ({{turquoise:vector}} · offset)   turb({{rose:P}}) = |noise({{rose:P}}) + noise(2 · {{rose:P}}) / 2 + noise(4 · {{rose:P}}) / 4 + …|   gray = 0.5 · (1 + sin(scale · {{rose:P}}[2] + 10 · turb({{rose:P}})))',
        read: 'The first sum runs over the eight corners of the cell the {{rose:point}} is in, the second over seven scales. The last line gives the grey of the marble.',
        terms: [
          { sym: '{{turquoise:vector}}', name: 'the vector of the corner', text: 'Of length 1, drawn at random once and for all. The number of the cell picks which one.' },
          { sym: 'offset', name: 'from the corner to the point', text: 'Three numbers between −1 and 1.' },
          { sym: 'weight', name: 'the weight of the corner', text: '1 when the {{rose:point}} is on that corner, 0 as soon as it reaches an opposite face. The eight weights add up to 1.' },
          { sym: 'turb', name: 'the turbulence', text: 'A positive number, rarely larger than 1.' },
          { sym: 'scale', name: 'the frequency of the stripes', text: 'Two light stripes follow each other every 2π / scale, along z.' },
        ],
        ops: [{ op: 'floor' }, { op: 'dot' }, { op: 'smoothstep' }, { op: 'weighted_sum' }, { op: 'sin' }],
        example:
          'in one dimension, between two corners: {{rose:P}} = 0.25\n\nvectors of the corners: 1 on the left, −1 on the right\n\noffset: 0.25 from the left, −0.75 from the right\n\nvalues: 1 · 0.25 = 0.25 and −1 · −0.75 = 0.75\n\nweight of the right: 0.25² · (3 − 2 · 0.25) = 0.156\n\nweight of the left: 1 − 0.156 = 0.844\n\nnoise = 0.844 · 0.25 + 0.156 · 0.75 = 0.328',
      },
      params: {
        noise: 'Stage of the computation', 'noise.cells': 'One value per cell', 'noise.linear': 'Blend of the corners', 'noise.smooth': 'Soft blend', 'noise.gradient': 'Vectors (Perlin)', 'noise.turbulence': 'Turbulence', 'noise.marble': 'Marble',
        scale: 'Frequency',
        spp: 'Rays per pixel (samples)',
        depth: 'Max depth (bounces)',
        width: 'Image width (pixels)',
        rays: 'Rays shown (% of pixels)',
      },
    },
  },
};
