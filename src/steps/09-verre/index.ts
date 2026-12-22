/**
 * Étape 9 — Verre (chapitre 11) : une surface que la lumière traverse. La scène de l'étape 8, où la sphère
 * de gauche passe du miroir au verre, comme le livre au 11.2 ; l'indice est réglable, et une bulle d'air
 * peut creuser la sphère (11.5).
 */
import type { Scene } from '../../engine/scene';
import { sphere } from '../../engine/scene';
import type { ParamValues, StepModule } from '../types';
import python from '../../../python/etapes/09_verre.py?raw';
import { SPHERE_RADIUS } from '../../app/figures/sphereHit';
import { FOCAL_LENGTH } from '../../app/figures/rayPixel';
import { MIRROR_CENTER, step as metal } from '../08-metal/index';

/** La sphère de verre prend la place du miroir de l'étape 8. */
export const GLASS_CENTER = MIRROR_CENTER;
/** La bulle d'air de la sphère creuse : même centre, un peu plus petite (0.4 pour 0.5 dans le livre). */
export const BUBBLE_RADIUS = 0.8 * SPHERE_RADIUS;
/** Le fuzz du métal doré, comme à l'étape 8. */
export const GOLD_FUZZ = 0.3;

function scene(v: ParamValues): Scene {
  // Mêmes caméra, sol, sphère mate et métal doré qu'à l'étape 8 : seule la sphère de gauche change.
  const s = metal.scene({ ...v, fuzz: GOLD_FUZZ });
  const index = Number(v.index);
  const materials: Scene['materials'] = { ...s.materials, '/World/Looks/glass': { type: 'dielectric', refractionIndex: index } };
  delete materials['/World/Looks/mirror'];
  const prims = s.prims.map((p) => (p.path === '/World/mirror' ? sphere('/World/glass', GLASS_CENTER, SPHERE_RADIUS, '/World/Looks/glass') : p));
  if (v.hollow) {
    // Chapitre 11.5 : l'indice est relatif au milieu qui entoure la bulle.
    materials['/World/Looks/bubble'] = { type: 'dielectric', refractionIndex: 1 / index };
    prims.push(sphere('/World/bubble', GLASS_CENTER, BUBBLE_RADIUS, '/World/Looks/bubble'));
  }
  return { ...s, materials, prims };
}

/**
 * La coupe 2D passe par le plan x = 0 : on tourne la scène autour de la verticale de l'œil pour que la
 * sphère de verre s'y trouve. Le fond ne dépend que de la hauteur, la physique est donc la même.
 */
function sectionScene(v: ParamValues): Scene {
  const s = scene(v);
  const [gx, , gz] = GLASS_CENTER;
  const d = Math.hypot(gx, gz);
  const cos = -gz / d, sin = -gx / d;
  // Dans ce plan, le capteur est vu de biais : il est plus loin de l'œil que la focale.
  const sensor = FOCAL_LENGTH / cos;
  return {
    ...s,
    camera: { ...s.camera, focalLength: sensor, focusDist: sensor },
    prims: s.prims.map((p) => {
      if (p.type !== 'Sphere') return p;
      const [x, y, z] = p['xformOp:translate'];
      const rx = x * cos - z * sin;
      return { ...p, 'xformOp:translate': [Math.abs(rx) < 1e-9 ? 0 : rx, y, x * sin + z * cos] };
    }),
  };
}

export const step: StepModule = {
  id: 'verre',
  order: 109,
  book: { volume: 1, chapter: 11, version: '4.0.2', anchor: 'dielectrics' },
  params: [
    { id: 'spp', kind: 'range', min: 1, max: 256, step: 1, default: 16, scale: 'log', primary: true },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 10 },
    { id: 'width', kind: 'range', min: 1, max: 400, step: 1, default: 400, scale: 'log' },
    { id: 'index', kind: 'range', min: 0.7, max: 2.5, step: 0.01, default: 1.5 },
    { id: 'hollow', kind: 'toggle', default: false },
    { id: 'rays', kind: 'range', min: 0, max: 100, step: 1, default: 8, tabs: ['backstage'] },
    { id: 'rayAngle', kind: 'range', min: -30, max: 30, step: 0.5, default: 12, tabs: ['backstage'] },
  ],
  scene,
  sectionScene,
  resolution: 'scene',
  pythonValues: { width: 32 },
  bookValues: { width: 400, spp: 100, depth: 50, index: 1.5, hollow: true },
  presets: [
    { label: { fr: 'verre 1,5', en: 'glass 1.5' }, values: { index: 1.5, hollow: false } },
    { label: { fr: 'sphère creuse', en: 'hollow sphere' }, values: { index: 1.5, hollow: true } },
    { label: { fr: 'eau 1,33', en: 'water 1.33' }, values: { index: 1.33, hollow: false } },
    { label: { fr: 'diamant 2,4', en: 'diamond 2.4' }, values: { index: 2.4, hollow: false } },
    { label: { fr: "bulle d'air dans l'eau", en: 'air bubble in water' }, values: { index: 0.75, hollow: false } },
    { label: '1 sample', values: { spp: 1 } },
    { label: '64 samples', values: { spp: 64 } },
    { label: '32 × 16', values: { width: 32 } },
  ],
  backstage: '3d',
  backstageExtra: 'section2d',
  backstageLayers: { bounces: true, sky: true },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), sectionRayAngle: Number(v.rayAngle) }),
  requires: ['diffuse', 'metal', 'dielectric'],
  python: { file: 'python/etapes/09_verre.py', source: python },
  ideaFigures: { 0: 'glassLight', 1: 'refractEnter', 2: 'refractExit', 3: 'fresnel' },
  texts: {
    fr: {
      title: 'Verre',
      ideas: [
        "**La lumière entre dans le verre et le traverse.** Le verre n'a pas d'{{terme:électrons libres}} pour la renvoyer comme un métal, et il n'absorbe presque rien de la lumière visible. Il n'a pas non plus les grains qui la dispersent dans une matière mate, donc on voit à travers.",
        "**Dans le verre, la lumière avance moins vite, et c'est ce qui la dévie.** Quand le faisceau arrive de biais, un bord entre et ralentit avant l'autre, et l'ensemble pivote : c'est la {{terme:réfraction}}. {{terme:L'indice}} dit de combien la lumière ralentit, et la loi de Snell en tire le nouvel angle.",
        "**En sortant du verre, la lumière peut être entièrement renvoyée à l'intérieur.** Elle accélère et s'écarte de la {{turquoise:normale}}. Passé un certain angle, il n'y a plus de sortie possible : c'est la {{terme:réflexion totale}}, celle qui guide la lumière dans une fibre optique.",
        "**Une part de la lumière se reflète toujours, et l'angle décide de sa taille.** C'est l'effet {{terme:Fresnel}} : une vitre est transparente de face et devient un miroir à ras. Un {{rouge:rayon}} ne se coupe pas en deux, donc le moteur tire au sort entre reflet et réfraction, et la moyenne des samples retrouve les bonnes parts.",
      ],
      cases: [
        { title: 'Entrer dans le verre, puis en ressortir', text: "On suit un {{rouge:rayon}} à travers la sphère. Il change deux fois de direction, avec le même calcul.", worked: 'glassCross' },
        { title: 'Reflet ou réfraction', text: "Au même point, une petite part de la lumière se reflète. Comment un seul {{rouge:rayon}} peut-il en rendre compte ?", worked: 'glassShare' },
      ],
      code: "Le code de l'étape 8, plus un matériau. `refract` applique la loi de Snell, `reflectance` donne la part reflétée, et `bounce_on_glass` choisit entre les deux par un tirage. `scatter` reçoit en plus `front_face`, pour savoir si le {{rouge:rayon}} entre ou sort.{{livre:Le livre nomme ce rapport `ri` et la classe `dielectric` : un diélectrique est une matière qui ne conduit pas l'électricité, comme le verre, l'eau ou le plastique.}}",
      render:
        "La sphère de gauche est en verre. Elle agit comme une loupe très épaisse et montre le décor à l'envers : le sol en haut, le ciel en bas. Creuse-la, et l'image se redresse, car la lumière ressort presque dans l'axe où elle est entrée. Avec un indice de 0,75, c'est une bulle d'air dans l'eau, et son bord devient un miroir.{{livre:Images 16 à 18 du chapitre 11 : le verre, la bulle d'air dans l'eau, la sphère creuse.}}",
      backstage:
        "Clique un pixel de la sphère de verre : le {{rouge:rayon}} change de direction en entrant, traverse, puis change encore en sortant. Quelques chemins se reflètent dès la surface, ce sont les tirages tombés sous la part reflétée.\n\nLa coupe, en bas, passe cette fois par la sphère de verre. Fais varier l'angle : le {{rouge:rayon}} se redresse vers la {{turquoise:normale}} à l'entrée et s'en écarte à la sortie.",
      bridge:
        "L'indice, c'est l'IOR de tes shaders, et la transmission a sa propre profondeur de rayons (Ray Depth › Transmission dans Arnold) : un {{rouge:rayon}} traverse au moins deux surfaces par objet.\n\nCe verre est simplifié. Pas de dispersion, car l'indice est le même pour toutes les couleurs. Pas d'absorption, quelle que soit l'épaisseur. Et Schlick est une approximation de Fresnel, trop faible à la sortie du verre, juste avant l'angle critique.",
      formulaSection: {
        expr: 'sin_out = index_ratio · sin_theta   refract = index_ratio · (unit + cos_theta · {{turquoise:n}}) − √(1 − |out_perp|²) · {{turquoise:n}}   share = r0 + (1 − r0) · (1 − cos_theta)⁵',
        read: "La première ligne est la loi de Snell, la deuxième en fait une direction, la troisième dit quelle part de la lumière se reflète au lieu d'entrer.",
        terms: [
          { sym: 'index_ratio', name: 'le rapport des indices', text: "L'indice du milieu quitté, divisé par celui du milieu où l'on entre. De l'air au verre : 1 / 1.5. Du verre à l'air : 1.5." },
          { sym: 'unit', name: 'la {{rouge:direction}} du {{rouge:rayon}}, de longueur 1', text: 'Indispensable ici : le calcul lit des angles dans ses composantes.' },
          { sym: 'cos_theta', name: "le cosinus de l'angle d'arrivée", text: 'Vaut −unit · {{turquoise:n}} : 1 de face, 0 à ras de la surface.' },
          { sym: 'sin_theta', name: "le sinus du même angle", text: 'Vaut √(1 − cos_theta²). Multiplié par le rapport, il ne peut pas dépasser 1 : au-delà, réflexion totale.' },
          { sym: 'out_perp', name: 'le morceau le long de la surface', text: 'Le premier terme de la réfraction. Sa longueur est le sinus de l’angle de sortie.' },
          { sym: 'share', name: 'la part reflétée', text: 'Entre r0 (de face, 4 % pour le verre) et 1. Le reste de la lumière entre.' },
        ],
        ops: [{ op: 'refract' }, { op: 'reflectance' }, { op: 'reflect' }, { op: 'normalize', sym: 'unit' }, { op: 'dot', sym: 'unit · {{turquoise:n}}' }, { op: 'random' }],
        derivation: [
          { text: 'On cherche la direction de sortie. Snell donne son angle : le sinus est multiplié par le rapport des indices.', math: 'sin_out = index_ratio · sin_theta' },
          { text: "Découpons la direction d'arrivée en deux : une part le long de la {{turquoise:normale}}, qui vaut −cos_theta · {{turquoise:n}}, et le reste, le long de la surface.", math: 'le long de la surface = unit + cos_theta · {{turquoise:n}}' },
          { text: "Ce reste a pour longueur sin_theta, puisque unit est de longueur 1. Pour qu'il ait la longueur sin_out, on le multiplie par le rapport.", math: 'out_perp = index_ratio · (unit + cos_theta · {{turquoise:n}})' },
          { text: "Il manque la part le long de la {{turquoise:normale}}. Les deux morceaux sont à angle droit et la direction de sortie est de longueur 1 : Pythagore donne la longueur manquante.", math: '|out_parallel| = √(1 − |out_perp|²)' },
          { text: "Le {{rouge:rayon}} s'enfonce dans la matière, à l'opposé de la {{turquoise:normale}} : d'où le signe moins.", math: 'out_parallel = −√(1 − |out_perp|²) · {{turquoise:n}}' },
        ],
        example: 'index_ratio = 1 / 1.5 = 0.6667   (le rayon entre)\n\ncos_theta = 0.279   (il arrive très incliné)\n\nsin_theta = √(1 − 0.279²) = 0.9602\n\nsin_out = 0.6667 · 0.9602 = 0.6402, soit 73.8° dehors et 39.8° dans le verre\n\nout_perp = 0.6667 · (unit + 0.279 · {{turquoise:n}}) = [−0.578, 0.229, −0.154]\n\nrefract = out_perp − √(1 − 0.6402²) · {{turquoise:n}} = {{rouge:[−0.549, −0.148, −0.823]}}\n\nr0 = ((1 − 0.6667) / (1 + 0.6667))² = 0.04\n\nshare = 0.04 + 0.96 · (1 − 0.279)⁵ = 0.227',
      },
      params: {
        spp: 'Rayons par pixel (samples)',
        depth: 'Profondeur max (rebonds)',
        width: 'Largeur de l’image (pixels)',
        index: 'Indice du verre',
        hollow: "Sphère creuse (bulle d'air)",
        rays: 'Rayons affichés (% des pixels)',
        rayAngle: 'Angle du rayon en coupe (°)',
      },
    },
    en: {
      title: 'Glass',
      ideas: [
        '**Light goes into glass and through it.** Glass has no {{terme:free electrons}} to send it back as a metal does, and it absorbs almost none of the visible light. Nor does it have the grains that scatter light in a matte material, so we see through it.',
        '**Inside glass, light moves more slowly, and that is what bends it.** When the beam comes in at an angle, one edge enters and slows down before the other, and the whole beam pivots: this is {{terme:refraction}}. The {{terme:index}} says how much light slows down, and Snell’s law derives the new angle from it.',
        '**On its way out of glass, light can be sent back inside entirely.** It speeds up and swings away from the {{turquoise:normal}}. Past a certain angle, there is no way out any more: this is {{terme:total reflection}}, which guides light along an optical fibre.',
        '**Part of the light is always reflected, and the angle decides how much.** This is the {{terme:Fresnel}} effect: a window is transparent head on and turns into a mirror at a grazing angle. A {{rouge:ray}} cannot be cut in two, so the renderer draws lots between reflection and refraction, and the mean of the samples brings back the right shares.',
      ],
      cases: [
        { title: 'Into the glass, then out again', text: 'We follow a {{rouge:ray}} through the sphere. It changes direction twice, with the same computation.', worked: 'glassCross' },
        { title: 'Reflection or refraction', text: 'At the same point, a small share of the light is reflected. How can a single {{rouge:ray}} account for that?', worked: 'glassShare' },
      ],
      code: 'The code of step 8, plus one material. `refract` applies Snell’s law, `reflectance` gives the share reflected, and `bounce_on_glass` picks between the two with a draw. `scatter` also receives `front_face`, to know whether the {{rouge:ray}} goes in or comes out.{{livre:The book calls this ratio `ri` and the class `dielectric`: a dielectric is a material that does not conduct electricity, such as glass, water or plastic.}}',
      render:
        'The left sphere is made of glass. It acts like a very thick magnifying glass and shows the surroundings upside down: the ground on top, the sky at the bottom. Hollow it out and the image turns the right way up, because light leaves almost along the line it came in on. With an index of 0.75, it is an air bubble in water, and its rim becomes a mirror.{{livre:Images 16 to 18 of chapter 11: glass, the air bubble in water, the hollow sphere.}}',
      backstage:
        'Click a pixel of the glass sphere: the {{rouge:ray}} changes direction on the way in, goes through, then changes again on the way out. A few paths reflect right at the surface: those are the draws that fell below the share reflected.\n\nThis time the section at the bottom goes through the glass sphere. Change the angle: the {{rouge:ray}} straightens towards the {{turquoise:normal}} on the way in and swings away from it on the way out.',
      bridge:
        'The index is the IOR of your shaders, and transmission has its own ray depth (Ray Depth › Transmission in Arnold): a {{rouge:ray}} crosses at least two surfaces per object.\n\nThis glass is simplified. No dispersion, because the index is the same for every colour. No absorption, however thick it is. And Schlick is an approximation of Fresnel, too low on the way out of glass, just before the critical angle.',
      formulaSection: {
        expr: 'sin_out = index_ratio · sin_theta   refract = index_ratio · (unit + cos_theta · {{turquoise:n}}) − √(1 − |out_perp|²) · {{turquoise:n}}   share = r0 + (1 − r0) · (1 − cos_theta)⁵',
        read: 'The first line is Snell’s law, the second turns it into a direction, the third says what share of the light is reflected instead of going in.',
        terms: [
          { sym: 'index_ratio', name: 'the ratio of the indices', text: 'The index of the medium left behind, divided by that of the medium entered. From air to glass: 1 / 1.5. From glass to air: 1.5.' },
          { sym: 'unit', name: 'the {{rouge:direction}} of the {{rouge:ray}}, of length 1', text: 'Essential here: the computation reads angles in its components.' },
          { sym: 'cos_theta', name: 'the cosine of the angle of incidence', text: 'Equal to −unit · {{turquoise:n}}: 1 head on, 0 at a grazing angle.' },
          { sym: 'sin_theta', name: 'the sine of the same angle', text: 'Equal to √(1 − cos_theta²). Multiplied by the ratio, it cannot exceed 1: beyond that, total reflection.' },
          { sym: 'out_perp', name: 'the piece along the surface', text: 'The first term of the refraction. Its length is the sine of the outgoing angle.' },
          { sym: 'share', name: 'the share reflected', text: 'Between r0 (head on, 4% for glass) and 1. The rest of the light goes in.' },
        ],
        ops: [{ op: 'refract' }, { op: 'reflectance' }, { op: 'reflect' }, { op: 'normalize', sym: 'unit' }, { op: 'dot', sym: 'unit · {{turquoise:n}}' }, { op: 'random' }],
        derivation: [
          { text: 'We look for the outgoing direction. Snell gives its angle: the sine is multiplied by the ratio of the indices.', math: 'sin_out = index_ratio · sin_theta' },
          { text: 'Split the incoming direction in two: a part along the {{turquoise:normal}}, equal to −cos_theta · {{turquoise:n}}, and the rest, along the surface.', math: 'along the surface = unit + cos_theta · {{turquoise:n}}' },
          { text: 'That rest has length sin_theta, since unit has length 1. To give it the length sin_out, we multiply it by the ratio.', math: 'out_perp = index_ratio · (unit + cos_theta · {{turquoise:n}})' },
          { text: 'The part along the {{turquoise:normal}} is missing. The two pieces are at right angles and the outgoing direction has length 1: Pythagoras gives the missing length.', math: '|out_parallel| = √(1 − |out_perp|²)' },
          { text: 'The {{rouge:ray}} goes down into the material, opposite to the {{turquoise:normal}}: hence the minus sign.', math: 'out_parallel = −√(1 − |out_perp|²) · {{turquoise:n}}' },
        ],
        example: 'index_ratio = 1 / 1.5 = 0.6667   (the ray goes in)\n\ncos_theta = 0.279   (it comes in at a steep angle)\n\nsin_theta = √(1 − 0.279²) = 0.9602\n\nsin_out = 0.6667 · 0.9602 = 0.6402, that is 73.8° outside and 39.8° in the glass\n\nout_perp = 0.6667 · (unit + 0.279 · {{turquoise:n}}) = [−0.578, 0.229, −0.154]\n\nrefract = out_perp − √(1 − 0.6402²) · {{turquoise:n}} = {{rouge:[−0.549, −0.148, −0.823]}}\n\nr0 = ((1 − 0.6667) / (1 + 0.6667))² = 0.04\n\nshare = 0.04 + 0.96 · (1 − 0.279)⁵ = 0.227',
      },
      params: {
        spp: 'Rays per pixel (samples)',
        depth: 'Max depth (bounces)',
        width: 'Image width (pixels)',
        index: 'Index of the glass',
        hollow: 'Hollow sphere (air bubble)',
        rays: 'Rays shown (% of pixels)',
        rayAngle: 'Section ray angle (°)',
      },
    },
  },
};

