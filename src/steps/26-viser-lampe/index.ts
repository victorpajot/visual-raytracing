/**
 * Étape 26 — Viser la lampe (tome 3, chapitre 9). Les rebonds partent tous vers un point de la lampe, avec leur densité.
 * La lampe n'éclaire plus que vers le bas, comme à la fin du chapitre.
 */
import { LAMP, cornell3 } from '../../scenes/book3';
import type { StepModule } from '../types';
import python from '../../../python/etapes/26_viser_lampe.py?raw';

export const step: StepModule = {
  id: 'viser-lampe',
  order: 305,
  book: { volume: 3, chapter: 9, version: '4.0.2', anchor: 'samplinglightsdirectly' },
  params: [
    { id: 'draw', kind: 'choice', options: ['cosine', 'lights'], default: 'lights', primary: true },
    { id: 'sides', kind: 'choice', options: ['one', 'two'], default: 'one' },
    { id: 'spp', kind: 'range', min: 1, max: 2000, step: 1, default: 10, scale: 'log' },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 50 },
    { id: 'width', kind: 'range', min: 16, max: 1200, step: 1, default: 400, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 0.5, step: 0.01, default: 0.02, tabs: ['backstage'] },
  ],
  scene: (v) => cornell3(v, { oneSided: v.sides === 'one', sampling: v.draw === 'lights' ? { strategy: 'lights', targets: [LAMP] } : { strategy: 'cosine' } }),
  resolution: 'scene',
  mobileValues: { width: 240 },
  pythonValues: { width: 32, spp: 16, depth: 10 },
  bookValues: { draw: 'lights', sides: 'one', width: 600, spp: 10, depth: 50 },
  presets: [
    { label: { fr: 'cosinus', en: 'cosine' }, values: { draw: 'cosine' } },
    { label: { fr: 'vers la lampe', en: 'to the lamp' }, values: { draw: 'lights' } },
    { label: { fr: 'lampe à deux faces', en: 'two-sided lamp' }, values: { draw: 'lights', sides: 'two' } },
    { label: '1000 samples', values: { spp: 1000 } },
  ],
  backstage: '3d',
  backstageLayers: { bounces: true, sky: true },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), frameLookat: true, frameScene: true }),
  requires: ['diffuse', 'positionableCamera', 'quads', 'lights', 'instances', 'sampling'],
  python: { file: 'python/etapes/26_viser_lampe.py', source: python },
  ideaFigures: { 0: 'aimRays', 1: 'aimDensity', 2: 'aimNoise', 3: 'aimMissing' },
  texts: {
    fr: {
      title: 'Viser la lampe',
      ideas: [
        "**Le moteur connaît la position de la {{or:lampe}}, il peut donc y envoyer ses {{rouge:rayons}}.** Il tire un point au hasard sur sa surface, et le rebond part vers lui. Presque plus aucun chemin ne se perd sur un mur sombre.",
        "**La {{terme:densité}} dépend de la place que la {{or:lampe}} occupe, vue du point touché.** Une {{or:lampe}} lointaine, petite ou vue de biais n'occupe que quelques directions, et tous les {{rouge:rayons}} s'y concentrent. Chacun doit alors compter d'autant moins.",
        "**Dans les zones que la {{or:lampe}} éclaire directement, le {{terme:bruit}} s'effondre.** Presque tous les samples rapportent de la lumière, au lieu de quelques-uns. Ce qui reste vient des points qui ne voient qu'une partie de la {{or:lampe}}.",
        "**Viser seulement la {{or:lampe}} perd la lumière renvoyée par les murs.** Une direction jamais tirée ne peut pas être corrigée par un poids. L'image est plus propre, mais fausse : il faut aussi garder des rebonds selon la surface.",
      ],
      cases: [
        { title: 'Un rebond vers la lampe', text: 'Combien doit compter un rayon dont on a choisi la destination ?', worked: 'aimBounce' },
        { title: 'Moins de bruit, moins de lumière', text: 'Que gagne ce pixel à viser la lampe, et que perd-il ?', worked: 'aimNoiseCase' },
      ],
      code: "`random_to_lamp` tire un point de la lampe, `lamp_pdf` rend la densité de la direction. Dans `color_seen`, ces deux fonctions remplacent le tirage dans l'hémisphère ; le calcul du poids ne change pas. Avec 16 samples, l'image est déjà lisible.",
      render:
        "Passe de « cosinus » à « vers la lampe » avec les mêmes samples. Essaie ensuite la lampe à deux faces : des points très clairs apparaissent au plafond, juste autour d'elle. La lampe est si proche du plafond que la distance est presque nulle, donc quelques rayons reçoivent un poids énorme.{{livre:Images 7 et 8 du tome 3, à 600 pixels et 10 samples.}}",
      backstage: 'Clique un pixel du sol : tous les rebonds partent vers la lampe. Clique ensuite dans une ombre : ils visent toujours la lampe, mais un bloc les arrête.',
      bridge:
        "Un shadow ray fait le même calcul : un point tiré sur la lampe, un test pour savoir si quelque chose la cache, et le même poids. La différence est qu'un moteur de production le lance en plus du rebond, alors qu'ici il le remplace, d'où la lumière indirecte perdue.\n\nLa distance au carré et le cosinus de la lampe donnent la décroissance que tu connais : à lumière émise égale, une area light deux fois plus loin éclaire à peu près quatre fois moins. Elle ne vient d'aucun réglage de decay, seulement de la place occupée. Tout près de la lampe, cette règle ne tient plus.",
      formulaSection: {
        expr: '{{rouge:direction}} = {{or:on_lamp}} − {{rose:P}}   {{orange:pdf_value}} = distance² / (cos_lamp · area)   weight = scattering_pdf / {{orange:pdf_value}}',
        read: "La densité monte quand la lampe occupe moins de place : plus loin, plus inclinée ou plus petite.",
        terms: [
          { sym: '{{or:on_lamp}}', name: 'le point tiré sur la lampe', text: 'Un point au hasard, sans préférence, sur toute sa surface.' },
          { sym: 'distance²', name: 'la distance, au carré', text: 'De {{rose:P}} à ce point de la {{or:lampe}}.' },
          { sym: 'cos_lamp', name: "l'inclinaison de la lampe", text: "Le cosinus de l'angle entre la {{rouge:direction}} et la normale de la {{or:lampe}} : 1 de face, presque 0 par la tranche." },
          { sym: 'area', name: 'la surface de la lampe', text: 'La longueur du produit vectoriel de ses deux côtés.' },
          { sym: '{{orange:pdf_value}}', name: 'la densité de la direction', text: 'Par stéradian, pour la comparer à celle de la surface touchée.' },
        ],
        ops: [{ op: 'random' }, { op: 'length' }, { op: 'dot' }, { op: 'cross' }, { op: 'solid_angle' }, { op: 'pdf' }],
        derivation: [
          { text: "On tire un point sur la lampe, et on cherche la densité de la direction qui y mène, par stéradian. Sur la lampe, tous les points se valent : la chance de tomber dans un petit morceau est sa part de la surface.", math: 'chance = morceau / area' },
          { text: "Vu de P, ce morceau occupe un petit angle solide : sa surface, réduite par l'inclinaison et par la distance au carré.", math: 'angle_solide = morceau · cos_lamp / distance²' },
          { text: "La même chance s'écrit avec la densité cherchée.", math: 'chance = pdf_value · angle_solide' },
          { text: 'On remplace la chance et l’angle solide par leurs valeurs.', math: 'morceau / area = pdf_value · morceau · cos_lamp / distance²' },
          { text: 'On divise les deux côtés par le morceau.', math: '1 / area = pdf_value · cos_lamp / distance²' },
          { text: 'On isole la densité.', math: 'pdf_value = distance² / (cos_lamp · area)' },
        ],
        example:
          'P au sol, juste sous le centre de la lampe : P = [278, 0, 279.5]\n\non_lamp = [278, 554, 279.5]\n\ndirection = [0, 554, 0]\n\ndistance² = 554² = 306916\n\ncos_lamp = 1, la lampe est de face\n\narea = 130 · 105 = 13650\n\npdf_value = 306916 / 13650 = 22.48\n\nscattering_pdf = 1 / π = 0.3183\n\nweight = 0.3183 / 22.48 = 0.01416\n\nsol blanc, lampe à 15 : 0.73 · 0.01416 · 15 = 0.155',
      },
      params: {
        draw: 'Rebonds', 'draw.cosine': 'selon le cosinus', 'draw.lights': 'vers la lampe', sides: 'Lampe', 'sides.one': 'éclaire vers le bas', 'sides.two': 'éclaire des deux côtés',
        spp: 'Rayons par pixel (samples)', depth: 'Profondeur max (rebonds)', width: 'Largeur de l’image (pixels)', rays: 'Rayons affichés (% des pixels)',
      },
    },
    en: {
      title: 'Aiming at the lamp',
      ideas: [
        '**The renderer knows where the {{or:lamp}} is, so it can send its {{rouge:rays}} there.** It draws a random point on its surface, and the bounce goes towards it. Hardly any path gets lost on a dark wall any more.',
        '**The {{terme:density}} depends on the room the {{or:lamp}} takes up, seen from the hit point.** A {{or:lamp}} that is far away, small or seen at an angle covers a few directions only, and all the {{rouge:rays}} gather there. Each must then count that much less.',
        '**In the areas that the {{or:lamp}} lights directly, the {{terme:noise}} collapses.** Almost all the samples bring light, instead of a few. What remains comes from the points that see only part of the {{or:lamp}}.',
        '**Aiming only at the {{or:lamp}} loses the light sent back by the walls.** A direction that is never drawn cannot be corrected by a weight. The image is cleaner, but wrong: we must also keep bounces that follow the surface.',
      ],
      cases: [
        { title: 'A bounce to the lamp', text: 'How much must a ray count when we have chosen its destination?', worked: 'aimBounce' },
        { title: 'Less noise, less light', text: 'What does this pixel gain by aiming at the lamp, and what does it lose?', worked: 'aimNoiseCase' },
      ],
      code: '`random_to_lamp` draws a point of the lamp, `lamp_pdf` returns the density of the direction. In `color_seen`, these two functions replace the draw in the hemisphere; the computation of the weight does not change. With 16 samples, the image is already readable.',
      render:
        'Switch from “cosine” to “to the lamp” with the same samples. Then try the two-sided lamp: very bright dots appear on the ceiling, right around it. The lamp is so close to the ceiling that the distance is almost zero, so a few rays get a huge weight.{{livre:Images 7 and 8 of book 3, at 600 pixels and 10 samples.}}',
      backstage: 'Click a pixel of the floor: all the bounces go to the lamp. Then click inside a shadow: they still aim at the lamp, but a block stops them.',
      bridge:
        'A shadow ray does the same computation: a point drawn on the lamp, a test to know whether something hides it, and the same weight. The difference is that a production renderer sends it in addition to the bounce, whereas here it replaces it, hence the lost indirect light.\n\nThe squared distance and the cosine of the lamp give the falloff you know: for the same emitted light, an area light twice as far lights about four times less. It comes from no decay setting, only from the room it takes up. Very close to the lamp, this rule no longer holds.',
      formulaSection: {
        expr: '{{rouge:direction}} = {{or:on_lamp}} − {{rose:P}}   {{orange:pdf_value}} = distance² / (cos_lamp · area)   weight = scattering_pdf / {{orange:pdf_value}}',
        read: 'The density goes up when the lamp takes up less room: further away, more tilted or smaller.',
        terms: [
          { sym: '{{or:on_lamp}}', name: 'the point drawn on the lamp', text: 'A random point, with no preference, over its whole surface.' },
          { sym: 'distance²', name: 'the distance, squared', text: 'From {{rose:P}} to this point of the {{or:lamp}}.' },
          { sym: 'cos_lamp', name: 'the tilt of the lamp', text: 'The cosine of the angle between the {{rouge:direction}} and the normal of the {{or:lamp}}: 1 facing it, almost 0 edge-on.' },
          { sym: 'area', name: 'the area of the lamp', text: 'The length of the cross product of its two sides.' },
          { sym: '{{orange:pdf_value}}', name: 'the density of the direction', text: 'Per steradian, to compare it with that of the surface that is hit.' },
        ],
        ops: [{ op: 'random' }, { op: 'length' }, { op: 'dot' }, { op: 'cross' }, { op: 'solid_angle' }, { op: 'pdf' }],
        derivation: [
          { text: 'We draw a point on the lamp, and look for the density of the direction that leads to it, per steradian. On the lamp, all the points are equal: the chance of landing in a small patch is its share of the area.', math: 'chance = patch / area' },
          { text: 'Seen from P, this patch covers a small solid angle: its area, reduced by the tilt and by the squared distance.', math: 'solid_angle = patch · cos_lamp / distance²' },
          { text: 'The same chance can be written with the density we look for.', math: 'chance = pdf_value · solid_angle' },
          { text: 'We replace the chance and the solid angle with their values.', math: 'patch / area = pdf_value · patch · cos_lamp / distance²' },
          { text: 'We divide both sides by the patch.', math: '1 / area = pdf_value · cos_lamp / distance²' },
          { text: 'We isolate the density.', math: 'pdf_value = distance² / (cos_lamp · area)' },
        ],
        example:
          'P on the floor, right under the centre of the lamp: P = [278, 0, 279.5]\n\non_lamp = [278, 554, 279.5]\n\ndirection = [0, 554, 0]\n\ndistance² = 554² = 306916\n\ncos_lamp = 1, the lamp is facing us\n\narea = 130 · 105 = 13650\n\npdf_value = 306916 / 13650 = 22.48\n\nscattering_pdf = 1 / π = 0.3183\n\nweight = 0.3183 / 22.48 = 0.01416\n\nwhite floor, lamp at 15: 0.73 · 0.01416 · 15 = 0.155',
      },
      params: {
        draw: 'Bounces', 'draw.cosine': 'following the cosine', 'draw.lights': 'to the lamp', sides: 'Lamp', 'sides.one': 'lights downwards', 'sides.two': 'lights on both sides',
        spp: 'Rays per pixel (samples)', depth: 'Max depth (bounces)', width: 'Image width (pixels)', rays: 'Rays shown (% of pixels)',
      },
    },
  },
};
