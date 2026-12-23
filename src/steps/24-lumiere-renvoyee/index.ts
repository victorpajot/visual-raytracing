/**
 * Étape 24 — La lumière renvoyée (tome 3, chapitres 4 à 6). La Cornell box, avec trois façons de faire rebondir : selon
 * le cosinus (l'étape 7), uniforme et corrigée par la densité, ou une surface qui renvoie vraiment autant partout.
 */
import type { Scene } from '../../engine/scene';
import { cornell3 } from '../../scenes/book3';
import type { ParamValues, StepModule } from '../types';
import python from '../../../python/etapes/24_lumiere_renvoyee.py?raw';

function scene(v: ParamValues): Scene {
  const s = cornell3(v, { oneSided: false, sampling: v.draw === 'uniform' ? { strategy: 'uniform' } : undefined });
  return v.draw === 'material' ? { ...s, render: { ...s.render, diffuse: 'hemisphere' } } : s;
}

export const step: StepModule = {
  id: 'lumiere-renvoyee',
  order: 303,
  book: { volume: 3, chapter: 4, chapterTo: 6, version: '4.0.2', anchor: 'montecarlointegrationonthesphereofdirections' },
  params: [
    { id: 'draw', kind: 'choice', options: ['cosine', 'uniform', 'material'], default: 'uniform', primary: true },
    { id: 'spp', kind: 'range', min: 1, max: 2000, step: 1, default: 200, scale: 'log' },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 50 },
    { id: 'width', kind: 'range', min: 16, max: 1200, step: 1, default: 400, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 0.5, step: 0.01, default: 0.02, tabs: ['backstage'] },
  ],
  scene,
  resolution: 'scene',
  mobileValues: { spp: 100, width: 240 },
  pythonValues: { width: 32, spp: 16, depth: 10 },
  bookValues: { draw: 'uniform', width: 600, spp: 1000, depth: 50 },
  presets: [
    { label: { fr: 'cosinus', en: 'cosine' }, values: { draw: 'cosine' } },
    { label: { fr: 'uniforme, corrigé', en: 'uniform, corrected' }, values: { draw: 'uniform' } },
    { label: { fr: 'surface uniforme', en: 'uniform surface' }, values: { draw: 'material' } },
    { label: '1000 samples', values: { spp: 1000 } },
  ],
  backstage: '3d',
  backstageLayers: { bounces: true, sky: true },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), frameLookat: true, frameScene: true }),
  requires: ['diffuse', 'positionableCamera', 'quads', 'lights', 'instances', 'sampling'],
  python: { file: 'python/etapes/24_lumiere_renvoyee.py', source: python },
  ideaFigures: { 0: 'scAngle', 1: 'scLobe', 2: 'scDraw', 3: 'scMaterial' },
  texts: {
    fr: {
      title: 'La lumière renvoyée',
      ideas: [
        "**Un ensemble de directions se mesure en {{terme:angle solide}}.** C'est la place qu'un objet occupe dans le champ de vision d'un point : sa surface, une fois ramenée sur une sphère de rayon 1. Une {{or:lampe}} petite ou lointaine n'occupe presque rien, et un {{rouge:rayon}} au hasard la manque presque toujours.",
        "**Une surface mate répond à deux questions : combien de lumière repart, et vers où.** Combien, c'est l'albedo ; le reste est absorbé dans la matière. Vers où, c'est une densité : plus forte près de la {{turquoise:normale}}, nulle à ras de la surface.",
        "**La façon de tirer les directions ne change pas l'image, seulement son bruit.** Le moteur peut tirer autrement que la surface ne renvoie, à condition de corriger. Le poids est le rapport des deux densités : celle de la surface, divisée par celle du tirage.",
        "**Changer la densité de la surface change le matériau, donc l'image.** Une surface qui renvoie autant dans toutes les directions n'est plus une surface de Lambert. Confondre les deux donne une image plausible et fausse, l'un des bugs les plus difficiles à voir.",
      ],
      cases: [
        { title: "Le poids d'un rebond", text: 'La direction est tirée sans préférence. Combien doit-elle compter ?', worked: 'scBounce' },
        { title: 'Même image, autre bruit', text: 'Les trois tirages donnent-ils la même lumière à ce pixel, et avec quel bruit ?', worked: 'scNoise' },
      ],
      code: "Deux fonctions portent la leçon : `random_on_hemisphere`, qui tire, et `scattering_pdf`, qui dit ce que la surface renvoie. `color_seen` les relie par `weight`. En tirant selon le cosinus, les deux densités sont égales et le poids vaut 1 : les leçons précédentes faisaient déjà ce calcul, sans l'écrire.",
      render:
        "Compare « cosinus » et « uniforme, corrigé » : la même image, avec plus de grain pour la seconde. Passe ensuite à « surface uniforme », avec beaucoup de samples : la face avant du grand bloc devient plus unie, et ce n'est plus du bruit.{{livre:Images 3, 4 et 5 du tome 3, à 600 pixels et 1000 samples.}}",
      backstage: 'Clique un pixel du sol, puis change le tirage : avec le cosinus, les rebonds se serrent autour de la normale ; avec les deux autres, ils partent partout.',
      bridge:
        "La littérature et les moteurs écrivent la BRDF, la part de lumière renvoyée d'une direction vers une autre. Pour une surface mate, elle vaut `albedo / π`. Le cosinus n'en fait pas partie : il vient de l'inclinaison de la surface, qui reçoit moins de lumière quand elle est rasante. BRDF × cosinus redonne exactement `albedo · scattering_pdf`.\n\nEn OSL, `diffuse(N)` et `oren_nayar_diffuse_bsdf` désignent ces densités ; le shader ne tire rien, c'est le moteur qui choisit comment les échantillonner.",
      formulaSection: {
        expr: 'color_out ≈ average( albedo · weight · color_in )   weight = scattering_pdf({{rouge:direction}}) / {{orange:pdf_value}}   scattering_pdf({{rouge:direction}}) = cos_theta / π',
        read: "La lumière renvoyée est la moyenne de celle qui arrive, filtrée par la surface, avec un poids qui corrige la façon de tirer.",
        terms: [
          { sym: 'albedo', name: 'combien de lumière repart', text: 'La part renvoyée, canal par canal. Le reste est absorbé.' },
          { sym: 'scattering_pdf', name: 'vers où elle repart', text: 'La densité de la surface autour de cette {{rouge:direction}}, par stéradian.' },
          { sym: '{{orange:pdf_value}}', name: 'la densité du tirage', text: "À quel point le moteur tire souvent cette {{rouge:direction}}. Il la choisit librement ; elle doit seulement être positive partout où la surface renvoie de la lumière." },
          { sym: 'cos_theta', name: "le cosinus de l'angle à la normale", text: 'Le produit scalaire de la {{turquoise:normale}} et de la {{rouge:direction}} : 1 à la verticale de la surface, 0 à ras.' },
          { sym: 'color_in', name: 'la lumière qui arrive', text: 'Ce que rapporte la suite du chemin dans cette {{rouge:direction}}.' },
        ],
        ops: [{ op: 'dot' }, { op: 'solid_angle' }, { op: 'pdf' }, { op: 'mul_color' }, { op: 'average' }],
        derivation: [
          { text: "On cherche la constante C qui fait de C · cos_theta une densité : sa somme sur toutes les directions de l'hémisphère doit valoir 1.", math: 'somme( C · cos_theta · morceau ) = 1' },
          { text: "On découpe l'hémisphère de rayon 1 en petits morceaux. Vu de dessus, chacun paraît plus petit, réduit par le cosinus de son inclinaison.", math: 'surface vue de dessus = cos_theta · morceau' },
          { text: "Tous ensemble, vus de dessus, ces morceaux remplissent le disque de rayon 1. On connaît sa surface.", math: 'somme( cos_theta · morceau ) = π' },
          { text: 'On remplace dans la première ligne.', math: 'C · π = 1' },
          { text: "D'où la densité d'une surface mate.", math: 'scattering_pdf = cos_theta / π' },
          { text: "Pour un tirage uniforme, tous les morceaux comptent autant, et la surface de l'hémisphère est 2π.", math: 'pdf_value = 1 / 2π' },
        ],
        example: 'albedo = 0.73, tirage uniforme, direction à 60° de la normale\n\ncos_theta = 0.5\n\nscattering_pdf = 0.5 / π = 0.1592\n\npdf_value = 1 / 2π = 0.1592\n\nweight = 0.1592 / 0.1592 = 1\n\ncolor_in = 4 : color_out = 0.73 · 1 · 4 = 2.92\n\ndirection à la verticale : cos_theta = 1, weight = 2, color_out = 5.84\n\ndirection à 80° : cos_theta = 0.1736, weight = 0.3473, color_out = 1.014',
      },
      params: {
        draw: 'Tirage du rebond', 'draw.cosine': 'cosinus', 'draw.uniform': 'uniforme, corrigé', 'draw.material': 'surface uniforme',
        spp: 'Rayons par pixel (samples)', depth: 'Profondeur max (rebonds)', width: 'Largeur de l’image (pixels)', rays: 'Rayons affichés (% des pixels)',
      },
    },
    en: {
      title: 'Scattered light',
      ideas: [
        '**A set of directions is measured by its {{terme:solid angle}}.** It is the room an object takes in the field of view of a point: its area, once brought onto a sphere of radius 1. A small or distant {{or:lamp}} takes almost nothing, and a random {{rouge:ray}} almost always misses it.',
        '**A matte surface answers two questions: how much light leaves, and where to.** How much is the albedo; the rest is absorbed in the matter. Where to is a density: stronger near the {{turquoise:normal}}, zero along the surface.',
        '**The way of drawing directions does not change the image, only its noise.** The renderer may draw differently from what the surface sends back, as long as it corrects. The weight is the ratio of the two densities: that of the surface, divided by that of the draw.',
        '**Changing the density of the surface changes the material, so the image.** A surface that sends back as much in all directions is no longer a Lambert surface. Mixing up the two gives a plausible and wrong image, one of the hardest bugs to see.',
      ],
      cases: [
        { title: 'The weight of a bounce', text: 'The direction is drawn with no preference. How much should it count?', worked: 'scBounce' },
        { title: 'Same image, other noise', text: 'Do the three draws give the same light to this pixel, and with how much noise?', worked: 'scNoise' },
      ],
      code: 'Two functions carry the lesson: `random_on_hemisphere`, which draws, and `scattering_pdf`, which says what the surface sends back. `color_seen` links them with `weight`. When drawing along the cosine, the two densities are equal and the weight is 1: the previous lessons already did this computation, without writing it.',
      render:
        'Compare “cosine” and “uniform, corrected”: the same image, with more grain for the second. Then switch to “uniform surface”, with many samples: the front face of the tall block becomes more even, and this is not noise any more.{{livre:Images 3, 4 and 5 of book 3, at 600 pixels and 1000 samples.}}',
      backstage: 'Click a pixel of the floor, then change the draw: with the cosine, the bounces gather around the normal; with the other two, they leave everywhere.',
      bridge:
        'Papers and renderers write the BRDF, the share of light sent from one direction to another. For a matte surface, it is `albedo / π`. The cosine is not part of it: it comes from the tilt of the surface, which receives less light at a grazing angle. BRDF × cosine gives back exactly `albedo · scattering_pdf`.\n\nIn OSL, `diffuse(N)` and `oren_nayar_diffuse_bsdf` name these densities; the shader draws nothing, it is the renderer that chooses how to sample them.',
      formulaSection: {
        expr: 'color_out ≈ average( albedo · weight · color_in )   weight = scattering_pdf({{rouge:direction}}) / {{orange:pdf_value}}   scattering_pdf({{rouge:direction}}) = cos_theta / π',
        read: 'The light sent back is the mean of the light that arrives, filtered by the surface, with a weight that corrects the way of drawing.',
        terms: [
          { sym: 'albedo', name: 'how much light leaves', text: 'The share sent back, channel by channel. The rest is absorbed.' },
          { sym: 'scattering_pdf', name: 'where it leaves to', text: 'The density of the surface around this {{rouge:direction}}, per steradian.' },
          { sym: '{{orange:pdf_value}}', name: 'the density of the draw', text: 'How often the renderer draws this {{rouge:direction}}. It chooses it freely; it only has to be positive wherever the surface sends light back.' },
          { sym: 'cos_theta', name: 'the cosine of the angle to the normal', text: 'The dot product of the {{turquoise:normal}} and the {{rouge:direction}}: 1 straight above the surface, 0 along it.' },
          { sym: 'color_in', name: 'the light that arrives', text: 'What the rest of the path brings in this {{rouge:direction}}.' },
        ],
        ops: [{ op: 'dot' }, { op: 'solid_angle' }, { op: 'pdf' }, { op: 'mul_color' }, { op: 'average' }],
        derivation: [
          { text: 'We look for the constant C that makes C · cos_theta a density: its sum over all the directions of the hemisphere must be 1.', math: 'sum( C · cos_theta · patch ) = 1' },
          { text: 'We cut the hemisphere of radius 1 into small patches. Seen from above, each one looks smaller, reduced by the cosine of its tilt.', math: 'area seen from above = cos_theta · patch' },
          { text: 'All together, seen from above, these patches fill the disk of radius 1. We know its area.', math: 'sum( cos_theta · patch ) = π' },
          { text: 'We substitute in the first line.', math: 'C · π = 1' },
          { text: 'Hence the density of a matte surface.', math: 'scattering_pdf = cos_theta / π' },
          { text: 'For a uniform draw, all the patches count the same, and the area of the hemisphere is 2π.', math: 'pdf_value = 1 / 2π' },
        ],
        example: 'albedo = 0.73, uniform draw, direction at 60° from the normal\n\ncos_theta = 0.5\n\nscattering_pdf = 0.5 / π = 0.1592\n\npdf_value = 1 / 2π = 0.1592\n\nweight = 0.1592 / 0.1592 = 1\n\ncolor_in = 4: color_out = 0.73 · 1 · 4 = 2.92\n\ndirection straight up: cos_theta = 1, weight = 2, color_out = 5.84\n\ndirection at 80°: cos_theta = 0.1736, weight = 0.3473, color_out = 1.014',
      },
      params: {
        draw: 'Draw of the bounce', 'draw.cosine': 'cosine', 'draw.uniform': 'uniform, corrected', 'draw.material': 'uniform surface',
        spp: 'Rays per pixel (samples)', depth: 'Max depth (bounces)', width: 'Image width (pixels)', rays: 'Rays shown (% of pixels)',
      },
    },
  },
};
