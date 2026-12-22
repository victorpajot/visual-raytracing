/**
 * Étape 11 — Profondeur de champ (chapitre 13). La caméra de l'étape 10, dont les rayons partent d'un
 * disque autour de l'œil et se croisent sur le plan de netteté.
 */
import type { Scene } from '../../engine/scene';
import type { ParamValues, StepModule } from '../types';
import python from '../../../python/etapes/11_defocus.py?raw';
import { BOOK_FROM, focalOf, step as camera } from '../10-camera/index';

/** La profondeur des trois sphères (verre, mate, métal) le long de l'axe de visée du livre. */
export const FOCUS_ON = [-10, 0, 10].map((x) => {
  const back = [BOOK_FROM[0], BOOK_FROM[1], BOOK_FROM[2] + 10];
  const len = Math.hypot(...back);
  const toSphere = [x - BOOK_FROM[0], -BOOK_FROM[1], -10 - BOOK_FROM[2]];
  return Number((-(toSphere[0] * back[0] + toSphere[1] * back[1] + toSphere[2] * back[2]) / len).toFixed(1));
});

/** Le rayon du disque de défocus. */
export const lensRadius = (v: ParamValues): number => Number(v.focus) * Math.tan((Number(v.defocus) * Math.PI) / 360);
/** L'ouverture équivalente : focale / diamètre. */
export const fStop = (v: ParamValues): number => focalOf(Number(v.vfov)) / (2 * lensRadius(v));

const VIEW = { fromX: BOOK_FROM[0], fromY: BOOK_FROM[1], fromZ: BOOK_FROM[2], atX: 0, roll: 0 };

function scene(v: ParamValues): Scene {
  const s = camera.scene({ ...v, ...VIEW });
  return { ...s, camera: { ...s.camera, defocusAngle: Number(v.defocus), focusDist: Number(v.focus) } };
}

export const step: StepModule = {
  id: 'defocus',
  order: 111,
  book: { volume: 1, chapter: 13, version: '4.0.2', anchor: 'defocusblur' },
  params: [
    { id: 'defocus', kind: 'range', min: 0, max: 20, step: 0.5, default: 10, primary: true },
    { id: 'focus', kind: 'range', min: 15, max: 80, step: 0.1, default: 34 },
    { id: 'vfov', kind: 'range', min: 5, max: 90, step: 1, default: 30 },
    { id: 'spp', kind: 'range', min: 1, max: 256, step: 1, default: 32, scale: 'log' },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 10 },
    { id: 'width', kind: 'range', min: 1, max: 400, step: 1, default: 400, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 100, step: 1, default: 1, tabs: ['backstage'] },
  ],
  scene,
  resolution: 'scene',
  pythonValues: { width: 32, spp: 16 },
  bookValues: { defocus: 10, focus: 34, vfov: 20, width: 400, spp: 100, depth: 50 },
  presets: [
    { label: { fr: 'net sur le verre', en: 'focus on the glass' }, values: { focus: FOCUS_ON[0] } },
    { label: { fr: 'net sur la mate', en: 'focus on the matte' }, values: { focus: FOCUS_ON[1] } },
    { label: { fr: 'net sur le métal', en: 'focus on the metal' }, values: { focus: FOCUS_ON[2] } },
    { label: { fr: 'tout net 0°', en: 'all sharp 0°' }, values: { defocus: 0 } },
    { label: { fr: 'très ouvert 20°', en: 'wide open 20°' }, values: { defocus: 20 } },
    { label: '1 sample', values: { spp: 1 } },
    { label: '256 samples', values: { spp: 256 } },
    { label: '32 × 16', values: { width: 32 } },
  ],
  backstage: '3d',
  backstageLayers: { bounces: true, sky: true },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays) }),
  requires: ['diffuse', 'metal', 'dielectric', 'positionableCamera', 'defocus'],
  python: { file: 'python/etapes/11_defocus.py', source: python },
  ideaFigures: { 0: 'dofLens', 1: 'dofDisk', 2: 'dofImage' },
  texts: {
    fr: {
      title: 'Profondeur de champ',
      ideas: [
        "**Un objectif laisse entrer la lumière par une ouverture, pas par un point.** La lentille ramène la lumière d'un point de la scène en un point du {{ciel:capteur}}, mais pour une seule distance : le {{terme:plan de netteté}}. Un point plus proche ou plus lointain y forme une tache, le {{terme:cercle de confusion}}.",
        "**Le moteur fait le trajet inverse, sans calculer de lentille.** Chaque {{rouge:rayon}} part d'un point au hasard d'un disque centré sur l'{{or:œil}}, et vise le même point du plan de netteté. Un objet sur ce plan est touché au même endroit par tous les samples ; ailleurs, ils se dispersent, et la moyenne donne le flou.",
        "**La taille du disque règle le flou, comme le f‑stop.** Un petit chiffre de f-stop est une grande ouverture, donc un grand disque. Le livre la donne par un angle, {{terme:defocus_angle}}, celui du cône qui va du disque au plan de netteté.",
      ],
      cases: [
        { title: 'Deux samples du même pixel', text: "On veut deux {{rouge:rayons}} qui partent d'endroits différents et se rejoignent sur le plan de netteté.", worked: 'defocusRays' },
        { title: 'La largeur du flou', text: "Combien de pixels la tache couvre-t-elle, à la distance de l'objet touché ?", worked: 'defocusBlur' },
      ],
      code: "`get_ray` rend maintenant une origine en plus d'une {{rouge:direction}}. L'image est posée sur le plan de netteté au lieu du {{ciel:capteur}} : la pyramide de vision est la même, et tous les samples d'un pixel s'y donnent rendez-vous.{{livre:Le livre raisonne comme nous : son viewport est posé sur le plan de netteté dès le chapitre 13.1.}}",
      render:
        "Le plan de netteté passe par la sphère du milieu. Le verre est devant, le métal derrière, et les deux sont flous. Le flou demande plus de samples : un pixel flou est la moyenne de points éloignés les uns des autres, donc il est plus bruité.{{livre:Image 22 du chapitre 13, avec un champ de 20° au lieu de 30°.}}",
      backstage:
        "Le cercle {{or:doré}} est le disque d'où partent les {{rouge:rayons}}. La grille de pixels est posée sur le plan de netteté : les {{rouge:rayons}} la traversent chacun dans son pixel, mais arrivent sous des angles différents. Clique un pixel flou, puis un pixel net, et compare les points touchés.",
      bridge:
        "En production, tu règles le f-stop et la distance de mise au point, et le moteur en tire le rayon du disque : focale / (2 × f-stop). C'est ce que décrivent `fStop` et `focusDistance` sur une caméra USD. Dans Arnold, `aperture_size` est directement ce rayon.\n\nUne différence avec le livre : son angle est fixe, donc reculer le plan de netteté agrandit le disque. Sur une vraie caméra, l'ouverture ne bouge pas quand on fait le point. Le disque est aussi parfaitement rond, d'où un bokeh sans lamelles.",
      formulaSection: {
        expr: 'disk_radius = focus_dist · tan(defocus_angle / 2)   origin = {{or:lookfrom}} + x · disk_radius · {{ciel:u}} + y · disk_radius · {{ciel:v}}   {{rouge:direction}} = pixel_sample − origin',
        read: "La première ligne donne la taille du disque, la deuxième y place l'origine d'un {{rouge:rayon}}, la troisième le fait passer par le point du pixel sur le plan de netteté.",
        terms: [
          { sym: 'focus_dist', name: 'la distance de mise au point', text: "De l'{{or:œil}} au plan de netteté, le long de l'axe de visée." },
          { sym: 'defocus_angle', name: "l'ouverture du cône", text: "L'angle sous lequel on voit le disque depuis le plan de netteté. À 0, tout est net." },
          { sym: 'disk_radius', name: 'le rayon du disque', text: "Celui de l'ouverture de l'objectif." },
          { sym: 'x, y', name: 'le tirage dans le disque', text: 'Deux nombres au hasard, avec x² + y² < 1. Nouveaux à chaque sample.' },
          { sym: 'origin', name: "l'origine du {{rouge:rayon}}", text: "Un point du disque. Elle remplace l'{{or:œil}}, d'où partaient jusqu'ici tous les {{rouge:rayons}}." },
          { sym: 'pixel_sample', name: 'le point visé dans le pixel', text: "Posé sur le plan de netteté, avec le décalage de l'antialiasing." },
        ],
        ops: [{ op: 'random_in_unit_disk', sym: 'x, y' }, { op: 'tan' }, { op: 'scale' }, { op: 'add' }, { op: 'sub' }],
        derivation: [
          { text: "On cherche le rayon du disque. Le cône a sa pointe sur le plan de netteté et sa base autour de l'{{or:œil}} : coupé en deux, c'est un triangle rectangle dont l'angle est la moitié de defocus_angle.", math: 'tan(defocus_angle / 2) = disk_radius / focus_dist' },
          { text: 'On isole le rayon.', math: 'disk_radius = focus_dist · tan(defocus_angle / 2)' },
          { text: "Pour le relier au f-stop, on part de sa définition : la focale divisée par le diamètre de l'ouverture.", math: 'f_stop = focal / (2 · disk_radius)' },
        ],
        example:
          'disk_radius = 34 · tan(5°) = 34 · 0.08749 = 2.975\n\nf_stop = 14.93 / (2 · 2.975) = 2.5\n\ntirage : x = 0.5, y = −0.6\n\norigin = {{or:lookfrom}} + 0.5 · 2.975 · {{ciel:u}} − 0.6 · 2.975 · {{ciel:v}}\n\norigin = [−20, 20, 10] + [1.052, 0, 1.052] + [−0.7286, −1.457, 0.7286]\n\norigin = [−19.68, 18.54, 11.78]',
      },
      params: {
        defocus: 'Angle de défocus (°)',
        focus: 'Distance de mise au point',
        vfov: 'Champ de vision vertical (°)',
        spp: 'Rayons par pixel (samples)',
        depth: 'Profondeur max (rebonds)',
        width: 'Largeur de l’image (pixels)',
        rays: 'Rayons affichés (% des pixels)',
      },
    },
    en: {
      title: 'Depth of field',
      ideas: [
        '**A lens lets light in through an opening, not through a point.** The lens brings the light of a point of the scene back to a point on the {{ciel:sensor}}, but only for one distance: the {{terme:focus plane}}. A closer or more distant point makes a spot there, the {{terme:circle of confusion}}.',
        '**The renderer goes the other way, without computing any lens.** Each {{rouge:ray}} leaves from a random point of a disk centred on the {{or:eye}}, and aims at the same point of the focus plane. An object on that plane is hit at the same place by all the samples; elsewhere they scatter, and the mean gives the blur.',
        '**The size of the disk sets the blur, like the f‑stop.** A small f-stop number is a wide aperture, so a large disk. The book gives it as an angle, {{terme:defocus_angle}}, that of the cone going from the disk to the focus plane.',
      ],
      cases: [
        { title: 'Two samples of the same pixel', text: 'We want two {{rouge:rays}} that leave from different places and meet on the focus plane.', worked: 'defocusRays' },
        { title: 'The width of the blur', text: 'How many pixels does the spot cover, at the distance of the object that was hit?', worked: 'defocusBlur' },
      ],
      code: '`get_ray` now returns an origin as well as a {{rouge:direction}}. The image is laid on the focus plane instead of the {{ciel:sensor}}: the viewing pyramid is the same, and all the samples of a pixel meet there.{{livre:The book reasons as we do: its viewport is laid on the focus plane from chapter 13.1.}}',
      render:
        'The focus plane goes through the middle sphere. The glass is in front, the metal behind, and both are blurred. Blur asks for more samples: a blurred pixel is the mean of points far from one another, so it is noisier.{{livre:Image 22 of chapter 13, with a field of view of 20° instead of 30°.}}',
      backstage:
        'The {{or:golden}} circle is the disk the {{rouge:rays}} leave from. The pixel grid is laid on the focus plane: each {{rouge:ray}} goes through it in its own pixel, but comes in at a different angle. Click a blurred pixel, then a sharp one, and compare the points they hit.',
      bridge:
        'In production, you set the f-stop and the focus distance, and the renderer derives the radius of the disk: focal length / (2 × f-stop). That is what `fStop` and `focusDistance` describe on a USD camera. In Arnold, `aperture_size` is that radius directly.\n\nOne difference with the book: its angle is fixed, so moving the focus plane back enlarges the disk. On a real camera, the aperture does not move when you pull focus. The disk is also perfectly round, hence a bokeh without blades.',
      formulaSection: {
        expr: 'disk_radius = focus_dist · tan(defocus_angle / 2)   origin = {{or:lookfrom}} + x · disk_radius · {{ciel:u}} + y · disk_radius · {{ciel:v}}   {{rouge:direction}} = pixel_sample − origin',
        read: 'The first line gives the size of the disk, the second places the origin of a {{rouge:ray}} on it, the third makes it go through the point of the pixel on the focus plane.',
        terms: [
          { sym: 'focus_dist', name: 'the focus distance', text: 'From the {{or:eye}} to the focus plane, along the line of sight.' },
          { sym: 'defocus_angle', name: 'the opening of the cone', text: 'The angle under which the disk is seen from the focus plane. At 0, everything is sharp.' },
          { sym: 'disk_radius', name: 'the radius of the disk', text: 'That of the aperture of the lens.' },
          { sym: 'x, y', name: 'the draw in the disk', text: 'Two random numbers, with x² + y² < 1. New ones for each sample.' },
          { sym: 'origin', name: 'the origin of the {{rouge:ray}}', text: 'A point of the disk. It replaces the {{or:eye}}, from which all the {{rouge:rays}} left until now.' },
          { sym: 'pixel_sample', name: 'the point aimed at in the pixel', text: 'Laid on the focus plane, with the antialiasing offset.' },
        ],
        ops: [{ op: 'random_in_unit_disk', sym: 'x, y' }, { op: 'tan' }, { op: 'scale' }, { op: 'add' }, { op: 'sub' }],
        derivation: [
          { text: 'We look for the radius of the disk. The cone has its tip on the focus plane and its base around the {{or:eye}}: cut in half, it is a right triangle whose angle is half of defocus_angle.', math: 'tan(defocus_angle / 2) = disk_radius / focus_dist' },
          { text: 'We isolate the radius.', math: 'disk_radius = focus_dist · tan(defocus_angle / 2)' },
          { text: 'To relate it to the f-stop, we start from its definition: the focal length divided by the diameter of the aperture.', math: 'f_stop = focal / (2 · disk_radius)' },
        ],
        example:
          'disk_radius = 34 · tan(5°) = 34 · 0.08749 = 2.975\n\nf_stop = 14.93 / (2 · 2.975) = 2.5\n\ndraw: x = 0.5, y = −0.6\n\norigin = {{or:lookfrom}} + 0.5 · 2.975 · {{ciel:u}} − 0.6 · 2.975 · {{ciel:v}}\n\norigin = [−20, 20, 10] + [1.052, 0, 1.052] + [−0.7286, −1.457, 0.7286]\n\norigin = [−19.68, 18.54, 11.78]',
      },
      params: {
        defocus: 'Defocus angle (°)',
        focus: 'Focus distance',
        vfov: 'Vertical field of view (°)',
        spp: 'Rays per pixel (samples)',
        depth: 'Max depth (bounces)',
        width: 'Image width (pixels)',
        rays: 'Rays shown (% of pixels)',
      },
    },
  },
};
