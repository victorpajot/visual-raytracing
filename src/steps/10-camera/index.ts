/**
 * Étape 10 — Caméra positionnable (chapitre 12). La scène de l'étape 9, vue d'où l'on veut : un point
 * pour l'œil, un point visé, un vecteur vers le haut, et le champ de vision. Le capteur reste celui des
 * leçons (16 × 8) : changer le champ, c'est changer la focale.
 */
import type { CameraParams, Scene, Vec3Tuple } from '../../engine/scene';
import type { ParamValues, StepModule } from '../types';
import python from '../../../python/etapes/10_camera.py?raw';
import { SENSOR_HEIGHT, SENSOR_WIDTH } from '../../app/figures/rayPixel';
import { step as verre } from '../09-verre/index';

/** Les points de vue du livre (chapitre 12.2), à l'échelle des leçons : ×10, et la cible sur la sphère mate. */
export const BOOK_FROM: Vec3Tuple = [-20, 20, 10];

/** La focale qui donne ce champ vertical sur le capteur des leçons. */
export const focalOf = (vfov: number): number => SENSOR_HEIGHT / 2 / Math.tan((vfov * Math.PI) / 180 / 2);

/** Le vecteur « vers le haut » pour un roulis donné, en degrés : 0 = le haut du monde. */
export function vupOf(roll: number): Vec3Tuple {
  const a = (roll * Math.PI) / 180;
  return [Math.sin(a), Math.cos(a), 0];
}

/** La caméra des étapes 10 et suivantes, à partir des réglages. */
export function camera(v: ParamValues): CameraParams {
  const lookfrom: Vec3Tuple = [Number(v.fromX), Number(v.fromY), Number(v.fromZ)];
  const lookat: Vec3Tuple = [Number(v.atX), 0, -10];
  const focal = focalOf(Number(v.vfov));
  let vup = vupOf(Number(v.roll));
  // Visée parallèle à vup (droit vers le bas) : le produit vectoriel est nul, le haut n'est pas défini.
  // On prend alors −z, comme on le ferait à la main.
  const w = [lookfrom[0] - lookat[0], lookfrom[1] - lookat[1], lookfrom[2] - lookat[2]];
  const c = Math.hypot(vup[1] * w[2] - vup[2] * w[1], vup[2] * w[0] - vup[0] * w[2], vup[0] * w[1] - vup[1] * w[0]);
  if (c < 1e-6 * Math.hypot(...w)) vup = [0, 0, -1];
  return {
    aspectRatio: SENSOR_WIDTH / SENSOR_HEIGHT,
    imageWidth: Number(v.width),
    vfov: Number(v.vfov),
    focalLength: focal,
    verticalAperture: SENSOR_HEIGHT,
    lookfrom,
    lookat,
    vup,
    defocusAngle: 0,
    focusDist: focal,
  };
}

function scene(v: ParamValues): Scene {
  return { ...verre.scene({ ...v, index: 1.5, hollow: false }), camera: camera(v) };
}

const VIEW = { fromX: BOOK_FROM[0], fromY: BOOK_FROM[1], fromZ: BOOK_FROM[2], atX: 0, roll: 0 };

export const step: StepModule = {
  id: 'camera',
  order: 110,
  book: { volume: 1, chapter: 12, version: '4.0.2', anchor: 'positionablecamera' },
  params: [
    { id: 'vfov', kind: 'range', min: 5, max: 120, step: 1, default: 30, primary: true },
    { id: 'fromX', kind: 'range', min: -40, max: 40, step: 1, default: VIEW.fromX },
    { id: 'fromY', kind: 'range', min: 1, max: 40, step: 1, default: VIEW.fromY },
    { id: 'fromZ', kind: 'range', min: -40, max: 40, step: 1, default: VIEW.fromZ },
    { id: 'atX', kind: 'range', min: -10, max: 10, step: 1, default: 0 },
    { id: 'roll', kind: 'range', min: -180, max: 180, step: 5, default: 0 },
    { id: 'spp', kind: 'range', min: 1, max: 256, step: 1, default: 16, scale: 'log' },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 10 },
    { id: 'width', kind: 'range', min: 1, max: 400, step: 1, default: 400, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 100, step: 1, default: 4, tabs: ['backstage'] },
  ],
  scene,
  resolution: 'scene',
  pythonValues: { width: 32 },
  bookValues: { ...VIEW, vfov: 20, width: 400, spp: 100, depth: 50 },
  presets: [
    { label: { fr: 'grand-angle 90°', en: 'wide angle 90°' }, values: { ...VIEW, vfov: 90 } },
    { label: { fr: 'serré 20°', en: 'tight 20°' }, values: { ...VIEW, vfov: 20 } },
    { label: { fr: 'au ras du sol', en: 'at ground level' }, values: { fromX: 0, fromY: 1, fromZ: 25, atX: 0, roll: 0, vfov: 30 } },
    { label: { fr: 'par-derrière', en: 'from behind' }, values: { fromX: 15, fromY: 10, fromZ: -40, atX: 0, roll: 0, vfov: 40 } },
    { label: { fr: 'plongée verticale', en: 'top view' }, values: { fromX: 0, fromY: 40, fromZ: -10, atX: 0, roll: 0, vfov: 30 } },
    { label: { fr: 'penchée 20°', en: 'tilted 20°' }, values: { ...VIEW, roll: 20, vfov: 30 } },
    { label: '1 sample', values: { spp: 1 } },
    { label: '64 samples', values: { spp: 64 } },
    { label: '32 × 16', values: { width: 32 } },
  ],
  backstage: '3d',
  backstageLayers: { bounces: true, sky: true },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays) }),
  requires: ['diffuse', 'metal', 'dielectric', 'positionableCamera'],
  python: { file: 'python/etapes/10_camera.py', source: python },
  ideaFigures: { 0: 'cameraAim', 1: 'cameraUp', 2: 'cameraAxes', 3: 'fov' },
  texts: {
    fr: {
      title: 'Caméra positionnable',
      ideas: [
        "**Deux points placent la caméra.** {{terme:lookfrom}} est l'endroit où se trouve l'{{or:œil}}, {{terme:lookat}} celui qu'il vise. C'est la contrainte d'aim de Maya ou de Houdini : on déplace l'un ou l'autre, et la visée suit.",
        "**Un vecteur dit où est le haut.** Deux points laissent la caméra libre de tourner autour de son axe de visée. {{terme:vup}}, « vers le haut », fixe ce roulis.",
        "**La caméra porte ses trois axes, et le {{ciel:capteur}} est construit dessus.** Jusqu'ici, il était aligné sur les axes x, y et z du monde. Il l'est maintenant sur {{ciel:u}} (la droite de l'image), {{ciel:v}} (le haut) et {{turquoise:w}} (l'arrière), donc il tourne avec elle.",
        "**Le champ de vision et la focale sont le même réglage.** Pour un {{ciel:capteur}} donné, allonger la focale l'éloigne de l'{{or:œil}}, donc referme l'angle. Le livre règle l'angle vertical, {{terme:vfov}}, et une caméra de production règle la focale.",
      ],
      cases: [
        { title: 'Construire la caméra', text: "On part de lookfrom, lookat, vup et vfov, et on veut les trois axes, la focale et le {{ciel:capteur}}.", worked: 'cameraBuild' },
        { title: "Le rayon d'un pixel", text: "Le calcul de la leçon « Caméra et rayons », sur un {{ciel:capteur}} qui n'est plus aligné sur le monde.", worked: 'cameraRay' },
      ],
      code: "Seule la caméra change. Les quatre réglages donnent `w`, `u`, `v` et `focal_length`, puis le {{ciel:capteur}}. Tout le reste est le code de l'étape 9.{{livre:Le livre pose son viewport à la distance qui sépare lookfrom de lookat, et l'agrandit d'autant. Le nôtre garde sa taille et sa focale : les directions sont les mêmes à un facteur près, donc l'image aussi.}}",
      render:
        "La scène de la leçon précédente, vue d'en haut à gauche. Baisse le champ de vision : l'image se resserre sans que la caméra bouge, c'est un zoom. Rapproche plutôt la caméra, et la perspective change : c'est un travelling.{{livre:Images 19 à 21 du chapitre 12, avec d'autres sphères pour la première.}}",
      backstage:
        "La caméra n'est plus à l'origine. Les {{rouge:rayons}} partent toujours de l'{{or:œil}} et passent par le {{ciel:capteur}}, qui a tourné avec elle. Change la position ou le roulis dans les réglages et regarde le {{ciel:capteur}} suivre.",
      bridge:
        "Une caméra USD est décrite par une focale et une ouverture en dixièmes d'unité de scène, et par une matrice. Les trois premières lignes de cette matrice sont exactement {{ciel:u}}, {{ciel:v}} et {{turquoise:w}}, la quatrième est lookfrom : une caméra USD regarde aussi vers −z, avec y vers le haut. lookat et vup n'y figurent pas, ils servent seulement à calculer la matrice.",
      formulaSection: {
        expr: '{{turquoise:w}} = unit({{or:lookfrom}} − {{violet:lookat}})   {{ciel:u}} = unit(vup × {{turquoise:w}})   {{ciel:v}} = {{turquoise:w}} × {{ciel:u}}   focal = (sensor_height / 2) / tan(vfov / 2)',
        read: "Les trois premières lignes construisent les axes de la caméra, l'une après l'autre. La dernière convertit le champ de vision en focale. Ici, × entre deux vecteurs est le produit vectoriel.",
        terms: [
          { sym: '{{or:lookfrom}}', name: "la position de l'{{or:œil}}", text: "Le point d'où partent les {{rouge:rayons}}." },
          { sym: '{{violet:lookat}}', name: 'le point visé', text: "Il tombe au centre de l'image. Sa distance ne compte pas, seule la direction sert." },
          { sym: 'vup', name: 'le haut, approximatif', text: "[0, 1, 0] pour une caméra droite. Il n'a pas besoin d'être perpendiculaire à la visée, mais il ne peut pas lui être parallèle." },
          { sym: '{{turquoise:w}}', name: "l'axe arrière", text: "Opposé à la visée. C'est le +z de la caméra." },
          { sym: '{{ciel:u}}', name: "la droite de l'image", text: "C'est le +x de la caméra." },
          { sym: '{{ciel:v}}', name: "le haut de l'image", text: "C'est le +y de la caméra." },
          { sym: 'vfov', name: 'le champ de vision vertical', text: "L'angle entre le bas et le haut de l'image, en degrés." },
          { sym: 'focal', name: 'la focale', text: "La distance de l'{{or:œil}} au {{ciel:capteur}}, comme à la leçon « Caméra et rayons »." },
        ],
        ops: [{ op: 'cross', sym: 'vup × {{turquoise:w}}' }, { op: 'normalize', sym: 'unit(…)' }, { op: 'sub' }, { op: 'tan' }],
        derivation: [
          { text: "On cherche trois vecteurs perpendiculaires, de longueur 1, qui suivent la caméra. Le premier est imposé par la visée : il va de la cible vers l'{{or:œil}}.", math: '{{turquoise:w}} = unit({{or:lookfrom}} − {{violet:lookat}})' },
          { text: "La droite de l'image est perpendiculaire à la visée, et aussi au haut. Le produit vectoriel donne justement un vecteur perpendiculaire aux deux.", math: 'vup × {{turquoise:w}}' },
          { text: "Sa longueur dépend de l'angle entre vup et {{turquoise:w}} : on la ramène à 1.", math: '{{ciel:u}} = unit(vup × {{turquoise:w}})' },
          { text: "Le haut de l'image est perpendiculaire aux deux premiers. Ils sont déjà perpendiculaires et de longueur 1, donc le résultat l'est aussi.", math: '{{ciel:v}} = {{turquoise:w}} × {{ciel:u}}' },
          { text: "Reste la focale. L'{{or:œil}}, le centre du {{ciel:capteur}} et le milieu de son bord haut forment un triangle rectangle, dont l'angle à l'{{or:œil}} est la moitié du champ.", math: 'tan(vfov / 2) = (sensor_height / 2) / focal' },
          { text: 'On isole la focale.', math: 'focal = (sensor_height / 2) / tan(vfov / 2)' },
        ],
        example:
          '{{or:lookfrom}} − {{violet:lookat}} = [−20, 20, 10] − [0, 0, −10] = [−20, 20, 20]\n\nlongueur = √(400 + 400 + 400) = 34.64\n\n{{turquoise:w}} = [−20, 20, 20] / 34.64 = [−0.5774, 0.5774, 0.5774]\n\nvup × {{turquoise:w}} = [0, 1, 0] × {{turquoise:w}} = [0.5774, 0, 0.5774], de longueur 0.8165\n\n{{ciel:u}} = [0.7071, 0, 0.7071]\n\n{{ciel:v}} = {{turquoise:w}} × {{ciel:u}} = [0.4082, 0.8165, −0.4082]\n\nfocal = 4 / tan(15°) = 4 / 0.2679 = 14.93',
      },
      params: {
        vfov: 'Champ de vision vertical (°)',
        fromX: 'lookfrom, x',
        fromY: 'lookfrom, y (hauteur)',
        fromZ: 'lookfrom, z',
        atX: 'lookat, x (sphère visée)',
        roll: 'Roulis (°), donne vup',
        spp: 'Rayons par pixel (samples)',
        depth: 'Profondeur max (rebonds)',
        width: 'Largeur de l’image (pixels)',
        rays: 'Rayons affichés (% des pixels)',
      },
    },
    en: {
      title: 'Positionable camera',
      ideas: [
        '**Two points place the camera.** {{terme:lookfrom}} is where the {{or:eye}} is, {{terme:lookat}} is what it aims at. This is the aim constraint of Maya or Houdini: move either one, and the aim follows.',
        '**One vector says where up is.** Two points leave the camera free to spin around its line of sight. {{terme:vup}}, “view up”, sets that roll.',
        '**The camera carries its own three axes, and the {{ciel:sensor}} is built on them.** Until now, it was aligned with the x, y and z axes of the world. It is now aligned with {{ciel:u}} (right of the image), {{ciel:v}} (up) and {{turquoise:w}} (backwards), so it turns with the camera.',
        '**Field of view and focal length are the same setting.** For a given {{ciel:sensor}}, a longer focal length moves it away from the {{or:eye}}, which narrows the angle. The book sets the vertical angle, {{terme:vfov}}, and a production camera sets the focal length.',
      ],
      cases: [
        { title: 'Building the camera', text: 'We start from lookfrom, lookat, vup and vfov, and want the three axes, the focal length and the {{ciel:sensor}}.', worked: 'cameraBuild' },
        { title: 'The ray of a pixel', text: 'The computation of the “Camera and rays” lesson, on a {{ciel:sensor}} that is no longer aligned with the world.', worked: 'cameraRay' },
      ],
      code: 'Only the camera changes. The four settings give `w`, `u`, `v` and `focal_length`, then the {{ciel:sensor}}. Everything else is the code of step 9.{{livre:The book places its viewport at the distance between lookfrom and lookat, and enlarges it to match. Ours keeps its size and focal length: the directions are the same up to a factor, and so is the image.}}',
      render:
        'The scene of the previous lesson, seen from the top left. Lower the field of view: the image tightens while the camera stays put, that is a zoom. Move the camera closer instead, and the perspective changes: that is a dolly.{{livre:Images 19 to 21 of chapter 12, with other spheres for the first one.}}',
      backstage:
        'The camera is no longer at the origin. The {{rouge:rays}} still leave from the {{or:eye}} and go through the {{ciel:sensor}}, which turned with it. Change the position or the roll in the settings and watch the {{ciel:sensor}} follow.',
      bridge:
        'A USD camera is described by a focal length and an aperture in tenths of a scene unit, and by a matrix. The first three rows of that matrix are exactly {{ciel:u}}, {{ciel:v}} and {{turquoise:w}}, and the fourth is lookfrom: a USD camera also looks towards −z, with y up. lookat and vup are not in it, they only serve to compute the matrix.',
      formulaSection: {
        expr: '{{turquoise:w}} = unit({{or:lookfrom}} − {{violet:lookat}})   {{ciel:u}} = unit(vup × {{turquoise:w}})   {{ciel:v}} = {{turquoise:w}} × {{ciel:u}}   focal = (sensor_height / 2) / tan(vfov / 2)',
        read: 'The first three lines build the axes of the camera, one after the other. The last one turns the field of view into a focal length. Here, × between two vectors is the cross product.',
        terms: [
          { sym: '{{or:lookfrom}}', name: 'the position of the {{or:eye}}', text: 'The point the {{rouge:rays}} leave from.' },
          { sym: '{{violet:lookat}}', name: 'the point aimed at', text: 'It lands at the centre of the image. Its distance does not matter, only the direction is used.' },
          { sym: 'vup', name: 'up, roughly', text: '[0, 1, 0] for a level camera. It does not have to be perpendicular to the line of sight, but it cannot be parallel to it.' },
          { sym: '{{turquoise:w}}', name: 'the backward axis', text: 'Opposite to the line of sight. It is the +z of the camera.' },
          { sym: '{{ciel:u}}', name: 'the right of the image', text: 'It is the +x of the camera.' },
          { sym: '{{ciel:v}}', name: 'the top of the image', text: 'It is the +y of the camera.' },
          { sym: 'vfov', name: 'the vertical field of view', text: 'The angle between the bottom and the top of the image, in degrees.' },
          { sym: 'focal', name: 'the focal length', text: 'The distance from the {{or:eye}} to the {{ciel:sensor}}, as in the “Camera and rays” lesson.' },
        ],
        ops: [{ op: 'cross', sym: 'vup × {{turquoise:w}}' }, { op: 'normalize', sym: 'unit(…)' }, { op: 'sub' }, { op: 'tan' }],
        derivation: [
          { text: 'We look for three perpendicular vectors, of length 1, that follow the camera. The first one is set by the aim: it goes from the target to the {{or:eye}}.', math: '{{turquoise:w}} = unit({{or:lookfrom}} − {{violet:lookat}})' },
          { text: 'The right of the image is perpendicular to the line of sight, and to up as well. The cross product gives precisely a vector perpendicular to both.', math: 'vup × {{turquoise:w}}' },
          { text: 'Its length depends on the angle between vup and {{turquoise:w}}: we bring it to 1.', math: '{{ciel:u}} = unit(vup × {{turquoise:w}})' },
          { text: 'The top of the image is perpendicular to the first two. They are already perpendicular and of length 1, so the result has length 1 too.', math: '{{ciel:v}} = {{turquoise:w}} × {{ciel:u}}' },
          { text: 'The focal length remains. The {{or:eye}}, the centre of the {{ciel:sensor}} and the middle of its top edge form a right triangle, whose angle at the {{or:eye}} is half the field of view.', math: 'tan(vfov / 2) = (sensor_height / 2) / focal' },
          { text: 'We isolate the focal length.', math: 'focal = (sensor_height / 2) / tan(vfov / 2)' },
        ],
        example:
          '{{or:lookfrom}} − {{violet:lookat}} = [−20, 20, 10] − [0, 0, −10] = [−20, 20, 20]\n\nlength = √(400 + 400 + 400) = 34.64\n\n{{turquoise:w}} = [−20, 20, 20] / 34.64 = [−0.5774, 0.5774, 0.5774]\n\nvup × {{turquoise:w}} = [0, 1, 0] × {{turquoise:w}} = [0.5774, 0, 0.5774], of length 0.8165\n\n{{ciel:u}} = [0.7071, 0, 0.7071]\n\n{{ciel:v}} = {{turquoise:w}} × {{ciel:u}} = [0.4082, 0.8165, −0.4082]\n\nfocal = 4 / tan(15°) = 4 / 0.2679 = 14.93',
      },
      params: {
        vfov: 'Vertical field of view (°)',
        fromX: 'lookfrom, x',
        fromY: 'lookfrom, y (height)',
        fromZ: 'lookfrom, z',
        atX: 'lookat, x (sphere aimed at)',
        roll: 'Roll (°), sets vup',
        spp: 'Rays per pixel (samples)',
        depth: 'Max depth (bounces)',
        width: 'Image width (pixels)',
        rays: 'Rays shown (% of pixels)',
      },
    },
  },
};
