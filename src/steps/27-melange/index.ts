/**
 * Étape 27 — Mélanger les densités (tome 3, chapitres 10 et 11). Une part des rebonds vise la lampe, l'autre suit la
 * surface ; la densité du mélange compte les deux. Les gains cités sont mesurés avec le moteur, à samples égaux.
 */
import { LAMP, cornell3 } from '../../scenes/book3';
import type { ParamValues, StepModule } from '../types';
import type { Sampling } from '../../engine/scene';
import python from '../../../python/etapes/27_melange.py?raw';

function sampling(v: ParamValues): Sampling {
  if (v.draw === 'cosine') return { strategy: 'cosine' };
  return v.draw === 'lights' ? { strategy: 'lights', targets: [LAMP] } : { strategy: 'mixture', targets: [LAMP], share: Number(v.share) };
}

export const step: StepModule = {
  id: 'melange',
  order: 306,
  book: { volume: 3, chapter: 10, chapterTo: 11, version: '4.0.2', anchor: 'mixturedensities' },
  params: [
    { id: 'draw', kind: 'choice', options: ['cosine', 'lights', 'mixture'], default: 'mixture', primary: true },
    { id: 'share', kind: 'range', min: 0, max: 1, step: 0.05, default: 0.5 },
    { id: 'spp', kind: 'range', min: 1, max: 2000, step: 1, default: 200, scale: 'log' },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 50 },
    { id: 'width', kind: 'range', min: 16, max: 1200, step: 1, default: 400, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 0.5, step: 0.01, default: 0.02, tabs: ['backstage'] },
  ],
  scene: (v) => cornell3(v, { sampling: sampling(v) }),
  resolution: 'scene',
  mobileValues: { spp: 100, width: 240 },
  pythonValues: { width: 32, spp: 16, depth: 10 },
  bookValues: { draw: 'mixture', share: 0.5, width: 600, spp: 1000, depth: 50 },
  presets: [
    { label: { fr: 'cosinus', en: 'cosine' }, values: { draw: 'cosine' } },
    { label: { fr: 'vers la lampe', en: 'to the lamp' }, values: { draw: 'lights' } },
    { label: { fr: 'mélange', en: 'mixture' }, values: { draw: 'mixture', share: 0.5 } },
    { label: '10 samples', values: { spp: 10 } },
    { label: '1000 samples', values: { spp: 1000 } },
  ],
  backstage: '3d',
  backstageLayers: { bounces: true, sky: true },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), frameLookat: true, frameScene: true }),
  requires: ['diffuse', 'positionableCamera', 'quads', 'lights', 'instances', 'sampling'],
  python: { file: 'python/etapes/27_melange.py', source: python },
  ideaFigures: { 0: 'mixSplit', 1: 'mixSum', 2: 'mixThree', 3: 'mixShare' },
  texts: {
    fr: {
      title: 'Mélanger les densités',
      ideas: [
        "**À chaque rebond, un tirage choisit entre viser la {{or:lampe}} et suivre la surface.** Les premiers {{rouge:rayons}} apportent la lumière directe, les seconds celle que les murs se renvoient. Un seul chemin suffit : il ne se divise pas.",
        "**La {{terme:densité du mélange}} est la moyenne des deux densités.** Une même {{rouge:direction}} peut venir des deux tirages, donc on compte toujours les deux, d'où qu'elle vienne. N'en compter qu'une rendrait l'image trop claire près de la {{or:lampe}}.",
        "**Toute la lumière est là, et le bruit baisse nettement.** Chaque tirage couvre ce que l'autre voit mal : la {{or:lampe}}, petite et très lumineuse, et les murs, larges et peu lumineux. Aucun rebond ne peut plus recevoir un poids énorme.",
        "**La part envoyée vers la {{or:lampe}} change le bruit, pas l'image.** Trop faible, la lumière directe garde du grain ; trop forte, c'est l'indirecte. À parts égales, on n'est jamais très loin du meilleur choix.",
      ],
      cases: [
        { title: 'Une direction, deux densités', text: 'Comment compter une direction que deux tirages différents pouvaient donner ?', worked: 'mixBounce' },
        { title: 'Combien de samples économisés', text: 'Le mélange retrouve-t-il toute la lumière du pixel, et avec combien de samples en moins ?', worked: 'mixNoise' },
      ],
      code: "`random_mixture` choisit d'où vient la direction, `mixture_pdf` rend sa densité dans les deux tirages. `color_seen` garde la même forme : tirer, calculer la densité, diviser. Change `share` pour voir le grain se déplacer.{{livre:Le livre range ces fonctions dans des classes : cosine_pdf, hittable_pdf et mixture_pdf.}}",
      render:
        "Compare « cosinus » et « mélange » avec les mêmes samples. Mesuré avec ce moteur, hors de la zone de la lampe, l'écart type moyen est divisé par 4 à 5 : il faudrait environ vingt fois plus de samples au cosinus pour la même image.{{livre:Image 11 du tome 3, à 600 pixels et 1000 samples. Mesure faite à 40 pixels de large, sur 400 samples par pixel.}}",
      backstage: 'Clique un pixel du sol : un rebond sur deux part vers la lampe, les autres se répartissent autour de la normale.',
      bridge:
        "C'est le principe du MIS (multiple importance sampling), en version à un seul rayon. Un moteur de production lance les deux à chaque point : un shadow ray vers la lampe, et un rayon selon le matériau. Si les deux trouvent la lampe, il pondère chacun par sa densité divisée par la somme des deux, pour ne pas compter la lumière deux fois. C'est la même formule que la densité du mélange, à parts égales.\n\nDans RenderMan, `numLightSamples` et `numBxdfSamples` du PxrPathTracer règlent le nombre de chaque sorte. Dans Arnold, les samples d'une lumière règlent les shadow rays, et les samples diffuse ou specular les rebonds. D'où la méthode habituelle : regarder si le grain est dans l'AOV direct ou indirect, puis monter le bon réglage. Ici, `share` déplace le grain entre ces deux AOV.",
      formulaSection: {
        expr: '{{orange:pdf_value}} = (1 − share) · cosine_pdf + share · {{or:lamp_pdf}}   weight = scattering_pdf / {{orange:pdf_value}}',
        read: 'Une moyenne des deux densités, pondérée par la part de rebonds de chaque sorte.',
        terms: [
          { sym: 'share', name: 'la part vers la lampe', text: '0,5 : un rebond sur deux vise la {{or:lampe}}. À 0, on retrouve le cosinus ; à 1, la lampe seule.' },
          { sym: 'cosine_pdf', name: 'la densité selon la surface', text: 'cos_theta / π, comme à la leçon {{lecon:directions:Tirer une direction}}.' },
          { sym: '{{or:lamp_pdf}}', name: 'la densité vers la lampe', text: 'distance² / (cos_lamp · area), et 0 si la {{rouge:direction}} passe à côté de la {{or:lampe}}.' },
          { sym: '{{orange:pdf_value}}', name: 'la densité du mélange', text: 'La fréquence réelle de cette {{rouge:direction}}, les deux tirages réunis.' },
        ],
        ops: [{ op: 'random' }, { op: 'pdf' }, { op: 'weighted_sum', text: 'La somme pondérée des deux densités. Les deux parts font 1, donc le résultat est encore une densité.' }, { op: 'dot' }],
        derivation: [
          { text: "On cherche à quelle fréquence une direction sort, d'où qu'elle vienne. On regarde un petit groupe de directions voisines : on peut y tomber par la lampe ou par la surface.", math: 'chance = chance par la lampe + chance par la surface' },
          { text: "Par la lampe : il faut que le premier tirage choisisse la lampe, puis que le second tombe dans ce groupe.", math: 'chance par la lampe = share · lamp_pdf · taille du groupe' },
          { text: 'Par la surface, de la même façon.', math: 'chance par la surface = (1 − share) · cosine_pdf · taille du groupe' },
          { text: 'On remplace, puis on divise par la taille du groupe pour revenir à une densité.', math: 'pdf_value = share · lamp_pdf + (1 − share) · cosine_pdf' },
          { text: "On cherche le plus grand poids possible : il est atteint quand la direction manque la lampe, donc quand lamp_pdf vaut 0.", math: 'weight = scattering_pdf / ((1 − share) · cosine_pdf)' },
          { text: 'Pour une surface mate, scattering_pdf et cosine_pdf sont égales : elles se simplifient.', math: 'weight ≤ 1 / (1 − share)' },
        ],
        example:
          'share = 0.5, P au sol, juste sous la lampe\n\nvers le centre de la lampe :\n\ncosine_pdf = 1 / π = 0.3183\n\nlamp_pdf = 22.48\n\npdf_value = 0.5 · 0.3183 + 0.5 · 22.48 = 11.4\n\nweight = 0.3183 / 11.4 = 0.02792\n\nvers un mur, à 60° de la normale :\n\ncosine_pdf = 0.5 / π = 0.1592\n\nlamp_pdf = 0\n\npdf_value = 0.5 · 0.1592 = 0.0796\n\nweight = 0.1592 / 0.0796 = 2',
      },
      params: {
        draw: 'Rebonds', 'draw.cosine': 'selon le cosinus', 'draw.lights': 'vers la lampe', 'draw.mixture': 'mélange', share: 'Part vers la lampe (mélange)',
        spp: 'Rayons par pixel (samples)', depth: 'Profondeur max (rebonds)', width: 'Largeur de l’image (pixels)', rays: 'Rayons affichés (% des pixels)',
      },
    },
    en: {
      title: 'Mixing densities',
      ideas: [
        '**At each bounce, one draw chooses between aiming at the {{or:lamp}} and following the surface.** The first {{rouge:rays}} bring the direct light, the others the light that the walls send to each other. A single path is enough: it does not split.',
        '**The {{terme:mixture density}} is the average of the two densities.** The same {{rouge:direction}} can come from both draws, so we always count both, wherever it comes from. Counting only one would make the image too bright near the {{or:lamp}}.',
        '**All the light is there, and the noise clearly drops.** Each draw covers what the other sees poorly: the {{or:lamp}}, small and very bright, and the walls, wide and dim. No bounce can get a huge weight any more.',
        '**The share sent to the {{or:lamp}} changes the noise, not the image.** Too low, direct light keeps some grain; too high, indirect light does. With equal shares, we are never very far from the best choice.',
      ],
      cases: [
        { title: 'One direction, two densities', text: 'How should we count a direction that two different draws could have given?', worked: 'mixBounce' },
        { title: 'How many samples saved', text: 'Does the mixture find all the light of the pixel, and with how many fewer samples?', worked: 'mixNoise' },
      ],
      code: '`random_mixture` chooses where the direction comes from, `mixture_pdf` returns its density in both draws. `color_seen` keeps the same shape: draw, compute the density, divide. Change `share` to see the grain move.{{livre:The book puts these functions into classes: cosine_pdf, hittable_pdf and mixture_pdf.}}',
      render:
        'Compare “cosine” and “mixture” with the same samples. Measured with this renderer, outside the area of the lamp, the mean standard deviation is divided by 4 to 5: the cosine would need about twenty times more samples for the same image.{{livre:Image 11 of book 3, at 600 pixels and 1000 samples. Measured at 40 pixels wide, over 400 samples per pixel.}}',
      backstage: 'Click a pixel of the floor: one bounce in two goes to the lamp, the others spread around the normal.',
      bridge:
        'This is the principle of MIS (multiple importance sampling), in a single-ray version. A production renderer sends both at each point: a shadow ray to the lamp, and a ray following the material. If both find the lamp, it weights each one by its density divided by the sum of the two, so as not to count the light twice. It is the same formula as the mixture density, with equal shares.\n\nIn RenderMan, `numLightSamples` and `numBxdfSamples` of PxrPathTracer set how many of each kind. In Arnold, the samples of a light set the shadow rays, and the diffuse or specular samples the bounces. Hence the usual method: check whether the grain is in the direct or indirect AOV, then raise the right setting. Here, `share` moves the grain between these two AOVs.',
      formulaSection: {
        expr: '{{orange:pdf_value}} = (1 − share) · cosine_pdf + share · {{or:lamp_pdf}}   weight = scattering_pdf / {{orange:pdf_value}}',
        read: 'An average of the two densities, weighted by the share of bounces of each kind.',
        terms: [
          { sym: 'share', name: 'the share to the lamp', text: '0.5: one bounce in two aims at the {{or:lamp}}. At 0, we are back to the cosine; at 1, to the lamp alone.' },
          { sym: 'cosine_pdf', name: 'the density for the surface', text: 'cos_theta / π, as in the {{lecon:directions:Drawing a direction}} lesson.' },
          { sym: '{{or:lamp_pdf}}', name: 'the density towards the lamp', text: 'distance² / (cos_lamp · area), and 0 if the {{rouge:direction}} misses the {{or:lamp}}.' },
          { sym: '{{orange:pdf_value}}', name: 'the mixture density', text: 'How often this {{rouge:direction}} really comes up, both draws together.' },
        ],
        ops: [{ op: 'random' }, { op: 'pdf' }, { op: 'weighted_sum', text: 'The weighted sum of the two densities. The two shares add up to 1, so the result is still a density.' }, { op: 'dot' }],
        derivation: [
          { text: 'We look for how often a direction comes up, wherever it comes from. Take a small group of neighbouring directions: we can land there through the lamp or through the surface.', math: 'chance = chance through the lamp + chance through the surface' },
          { text: 'Through the lamp: the first draw must choose the lamp, then the second must land in this group.', math: 'chance through the lamp = share · lamp_pdf · size of the group' },
          { text: 'Through the surface, in the same way.', math: 'chance through the surface = (1 − share) · cosine_pdf · size of the group' },
          { text: 'We substitute, then divide by the size of the group to get back to a density.', math: 'pdf_value = share · lamp_pdf + (1 − share) · cosine_pdf' },
          { text: 'We look for the largest possible weight: it is reached when the direction misses the lamp, so when lamp_pdf is 0.', math: 'weight = scattering_pdf / ((1 − share) · cosine_pdf)' },
          { text: 'For a matte surface, scattering_pdf and cosine_pdf are equal: they cancel out.', math: 'weight ≤ 1 / (1 − share)' },
        ],
        example:
          'share = 0.5, P on the floor, right under the lamp\n\nto the centre of the lamp:\n\ncosine_pdf = 1 / π = 0.3183\n\nlamp_pdf = 22.48\n\npdf_value = 0.5 · 0.3183 + 0.5 · 22.48 = 11.4\n\nweight = 0.3183 / 11.4 = 0.02792\n\nto a wall, at 60° from the normal:\n\ncosine_pdf = 0.5 / π = 0.1592\n\nlamp_pdf = 0\n\npdf_value = 0.5 · 0.1592 = 0.0796\n\nweight = 0.1592 / 0.0796 = 2',
      },
      params: {
        draw: 'Bounces', 'draw.cosine': 'following the cosine', 'draw.lights': 'to the lamp', 'draw.mixture': 'mixture', share: 'Share to the lamp (mixture)',
        spp: 'Rays per pixel (samples)', depth: 'Max depth (bounces)', width: 'Image width (pixels)', rays: 'Rays shown (% of pixels)',
      },
    },
  },
};
