/**
 * Étape 13 — Flou de mouvement (tome 2, chapitre 2). La scène de l'étape 12, dont les petites sphères
 * mates montent pendant que l'obturateur est ouvert : chaque rayon part à son propre instant.
 */
import type { Scene } from '../../engine/scene';
import { finalScene } from '../../scenes/final';
import type { ParamValues, StepModule } from '../types';
import python from '../../../python/etapes/13_mouvement.py?raw';

/** Le capteur au format 16/9, comme à l'étape 12. */
const SENSOR_HEIGHT = 9;
export const VFOV = 20;
export const FOCAL = SENSOR_HEIGHT / 2 / Math.tan((VFOV * Math.PI) / 180 / 2);

/** La scène du chapitre 2 (« bouncing spheres »), réutilisée par l'étape 14. */
export function bouncingScene(v: ParamValues): Scene {
  const s = finalScene({ imageWidth: Number(v.width), samplesPerPixel: Number(v.spp), maxDepth: Number(v.depth), bouncing: true });
  return { ...s, camera: { ...s.camera, vfov: VFOV, focalLength: FOCAL, verticalAperture: SENSOR_HEIGHT, shutterOpen: 0, shutterClose: Number(v.shutter ?? 1) } };
}

export const step: StepModule = {
  id: 'mouvement',
  order: 201,
  book: { volume: 2, chapter: 2, version: '4.0.2', anchor: 'motionblur' },
  params: [
    { id: 'shutter', kind: 'range', min: 0, max: 1, step: 0.01, default: 1, primary: true },
    { id: 'spp', kind: 'range', min: 1, max: 500, step: 1, default: 100, scale: 'log' },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 50 },
    { id: 'width', kind: 'range', min: 16, max: 1200, step: 1, default: 400, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 0.5, step: 0.01, default: 0.05, tabs: ['backstage'] },
  ],
  scene: bouncingScene,
  resolution: 'scene',
  mobileValues: { spp: 32 },
  pythonValues: { width: 32, spp: 16, depth: 10 },
  bookValues: { shutter: 1, width: 400, spp: 100, depth: 50 },
  presets: [
    { label: { fr: 'figé', en: 'frozen' }, values: { shutter: 0 } },
    { label: { fr: 'obturateur 180°', en: '180° shutter' }, values: { shutter: 0.5 } },
    { label: '1 sample', values: { spp: 1 } },
    { label: '16 samples', values: { spp: 16 } },
    { label: '32 × 18', values: { width: 32 } },
  ],
  backstage: '3d',
  backstageLayers: { bounces: true, sky: true },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), frameLookat: true }),
  requires: ['diffuse', 'metal', 'dielectric', 'defocus', 'positionableCamera', 'motionBlur'],
  python: { file: 'python/etapes/13_mouvement.py', source: python },
  ideaFigures: { 0: 'motionExpose', 1: 'motionInstant', 2: 'motionImage' },
  texts: {
    fr: {
      title: 'Flou de mouvement',
      ideas: [
        "**Une image n'est pas un instant, c'est une durée.** L'{{terme:obturateur}} reste ouvert un moment, et le {{ciel:capteur}} additionne toute la lumière qui arrive pendant ce temps. Un objet qui bouge éclaire donc plusieurs endroits du capteur, chacun une partie de la pose : c'est le {{terme:flou de mouvement}}.",
        "**Chaque sample part à un instant tiré au hasard pendant la pose.** Le moteur place les objets là où ils sont à cet instant, puis cherche ce que touche le {{rouge:rayon}}. Tous les rebonds de ce sample gardent le même instant, sinon une sphère et son ombre ne correspondraient plus.",
        "**La longueur du flou suit la durée de pose.** Obturateur ouvert pendant tout l'intervalle entre deux images, le flou couvre tout le trajet ; ouvert la moitié du temps, il en couvre la moitié. Le nombre de samples ne change pas cette longueur, il change le bruit.",
      ],
      cases: [
        { title: "L'instant d'un sample", text: "Où est la sphère quand le {{rouge:rayon}} part, et la touche-t-il ?", worked: 'motionInstant' },
        { title: 'La longueur du flou', text: "Combien de pixels la sphère parcourt-elle pendant la pose, et combien de samples la voient ?", worked: 'motionLength' },
      ],
      code: "Trois fonctions reçoivent un argument de plus, `time`. `get_ray` le tire, `hit_closest` déplace les centres avant de chercher, `color_seen` le transmet aux rebonds sans y toucher.{{livre:Le livre range l'instant dans la classe ray, et le déplacement dans la classe sphere.}}",
      render:
        "Les petites sphères mates montent, chacune d'une hauteur différente ; le métal, le verre et les grosses sphères ne bougent pas. Passe la durée de pose à 0 pour figer la scène, puis baisse les samples : le flou devient un nuage de points, un par instant tiré.{{livre:Image 1 du chapitre 2. Le livre ne fixe pas la graine de son tirage : la disposition des sphères n'est donc pas la sienne.}}",
      backstage:
        "Chaque sphère mobile est dessinée deux fois : pleine à l'ouverture de l'obturateur, transparente là où elle serait à la fin de l'intervalle. Clique un pixel sur une sphère floue : ses chemins s'arrêtent à des hauteurs différentes, là où elle se trouvait à leur instant.",
      bridge:
        "En production, la durée de pose est l'angle d'obturateur : 180° veut dire ouvert la moitié de l'intervalle entre deux images, soit 0.5 ici. Sur une caméra USD, ce sont les attributs `shutter:open` et `shutter:close`, exprimés en frames autour de l'image courante.\n\nDans l'API Python d'USD, une position qui change s'écrit avec des time samples, une valeur par instant. On crée l'opération de translation une fois, `op = sphere.AddTranslateOp()`, puis on lui donne une valeur par instant : `op.Set(Gf.Vec3d(0, 0.2, 0), 1)` pour la frame 1 et `op.Set(Gf.Vec3d(0, 0.7, 0), 2)` pour la frame 2. Entre les deux, USD interpole en ligne droite, comme cette leçon.\n\nUn objet qui tourne ou se déforme a besoin de plus de deux positions, les motion samples d'Arnold ou de RenderMan : avec deux, une pale d'hélice traverserait le cercle en ligne droite.",
      formulaSection: {
        expr: 'time = shutter_open + (shutter_close − shutter_open) · random_double()   {{violet:center}} = {{violet:center1}} + time · ({{violet:center2}} − {{violet:center1}})',
        read: "La première ligne tire l'instant du sample, la seconde place la sphère à cet instant. Ensuite, l'intersection est celle de la leçon {{lecon:normales:Normales et deux sphères}}, avec ce centre-là.",
        terms: [
          { sym: 'time', name: "l'instant du sample", text: "0 quand l'image commence, 1 quand commencerait la suivante. À ne pas confondre avec {{lime:t}}, qui avance le long du {{rouge:rayon}}." },
          { sym: 'shutter_open, shutter_close', name: "l'obturateur", text: "Les instants où il s'ouvre et se ferme. Leur différence est la durée de pose." },
          { sym: '{{violet:center1}}', name: "la position à l'instant 0", text: 'Celle de la leçon précédente.' },
          { sym: '{{violet:center2}}', name: "la position à l'instant 1", text: "Là où serait la sphère à l'image suivante." },
          { sym: '{{violet:center}}', name: 'la position vue par ce sample', text: "Le centre qui entre dans le calcul de l'intersection." },
        ],
        ops: [{ op: 'random' }, { op: 'sub' }, { op: 'scale', sym: 'time · v' }, { op: 'add' }],
        derivation: [
          { text: "On cherche où est la sphère à un instant donné. On part de sa position au début et on lui ajoute le chemin parcouru.", math: '{{violet:center}} = {{violet:center1}} + déplacement' },
          { text: "Pendant tout l'intervalle, elle irait d'une position à l'autre.", math: 'déplacement total = {{violet:center2}} − {{violet:center1}}' },
          { text: "On suppose la vitesse constante : à l'instant time, elle a fait cette fraction du trajet.", math: 'déplacement = time · ({{violet:center2}} − {{violet:center1}})' },
          { text: "En remplaçant, on retrouve la forme de l'équation du {{rouge:rayon}} : un départ, plus un nombre fois un vecteur.", math: '{{violet:center}} = {{violet:center1}} + time · ({{violet:center2}} − {{violet:center1}})' },
        ],
        example:
          'shutter_open = 0, shutter_close = 0.5\n\nrandom_double() = 0.6\n\ntime = 0 + 0.5 · 0.6 = 0.3\n\n{{violet:center1}} = [2, 0.2, 1], {{violet:center2}} = [2, 0.6, 1]\n\n{{violet:center2}} − {{violet:center1}} = [0, 0.4, 0]\n\n0.3 · [0, 0.4, 0] = [0, 0.12, 0]\n\n{{violet:center}} = [2, 0.32, 1]',
      },
      params: {
        shutter: "Durée de pose (1 = tout l'intervalle)",
        spp: 'Rayons par pixel (samples)',
        depth: 'Profondeur max (rebonds)',
        width: 'Largeur de l’image (pixels)',
        rays: 'Rayons affichés (% des pixels)',
      },
    },
    en: {
      title: 'Motion blur',
      ideas: [
        '**An image is not an instant, it is a duration.** The {{terme:shutter}} stays open for a while, and the {{ciel:sensor}} adds up all the light that arrives in that time. A moving object therefore lights several places on the sensor, each for part of the exposure: that is {{terme:motion blur}}.',
        '**Each sample leaves at an instant drawn at random during the exposure.** The renderer puts the objects where they are at that instant, then looks for what the {{rouge:ray}} hits. All the bounces of that sample keep the same instant, otherwise a sphere and its shadow would no longer match.',
        '**The length of the blur follows the exposure.** With the shutter open for the whole interval between two frames, the blur covers the whole path; open half of the time, it covers half of it. The number of samples does not change that length, it changes the noise.',
      ],
      cases: [
        { title: 'The instant of a sample', text: 'Where is the sphere when the {{rouge:ray}} leaves, and does the ray hit it?', worked: 'motionInstant' },
        { title: 'The length of the blur', text: 'How many pixels does the sphere travel during the exposure, and how many samples see it?', worked: 'motionLength' },
      ],
      code: 'Three functions take one more argument, `time`. `get_ray` draws it, `hit_closest` moves the centres before searching, `color_seen` hands it to the bounces untouched.{{livre:The book stores the instant in the ray class, and the motion in the sphere class.}}',
      render:
        'The small matte spheres rise, each by a different height; the metal, the glass and the large spheres do not move. Set the exposure to 0 to freeze the scene, then lower the samples: the blur becomes a cloud of dots, one per instant drawn.{{livre:Image 1 of chapter 2. The book does not fix the seed of its draw, so the layout of the spheres is not the same.}}',
      backstage:
        'Each moving sphere is drawn twice: solid when the shutter opens, transparent where it would be at the end of the interval. Click a pixel on a blurred sphere: its paths stop at different heights, where the sphere was at their instant.',
      bridge:
        'In production, the exposure is the shutter angle: 180° means open for half of the interval between two frames, 0.5 here. On a USD camera, these are the attributes `shutter:open` and `shutter:close`, given in frames around the current one.\n\nIn the USD Python API, a position that changes is written with time samples, one value per instant. You create the translate op once, `op = sphere.AddTranslateOp()`, then set it at each instant: `op.Set(Gf.Vec3d(0, 0.2, 0), 1)` for frame 1 and `op.Set(Gf.Vec3d(0, 0.7, 0), 2)` for frame 2. In between, USD interpolates in a straight line, like this lesson.\n\nAn object that spins or deforms needs more than two positions, the motion samples of Arnold or RenderMan: with two, a propeller blade would cut straight across the circle.',
      formulaSection: {
        expr: 'time = shutter_open + (shutter_close − shutter_open) · random_double()   {{violet:center}} = {{violet:center1}} + time · ({{violet:center2}} − {{violet:center1}})',
        read: 'The first line draws the instant of the sample, the second places the sphere at that instant. The intersection is then the one of the lesson {{lecon:normales:Normals and two spheres}}, with that centre.',
        terms: [
          { sym: 'time', name: 'the instant of the sample', text: '0 when the frame starts, 1 when the next one would start. Not to be confused with {{lime:t}}, which moves along the {{rouge:ray}}.' },
          { sym: 'shutter_open, shutter_close', name: 'the shutter', text: 'The instants when it opens and closes. Their difference is the exposure.' },
          { sym: '{{violet:center1}}', name: 'the position at instant 0', text: 'That of the previous lesson.' },
          { sym: '{{violet:center2}}', name: 'the position at instant 1', text: 'Where the sphere would be at the next frame.' },
          { sym: '{{violet:center}}', name: 'the position seen by this sample', text: 'The centre that goes into the intersection.' },
        ],
        ops: [{ op: 'random' }, { op: 'sub' }, { op: 'scale', sym: 'time · v' }, { op: 'add' }],
        derivation: [
          { text: 'We look for where the sphere is at a given instant. We start from its first position and add the distance travelled.', math: '{{violet:center}} = {{violet:center1}} + displacement' },
          { text: 'Over the whole interval, it would go from one position to the other.', math: 'total displacement = {{violet:center2}} − {{violet:center1}}' },
          { text: 'We assume a constant speed: at the instant time, it has covered that fraction of the path.', math: 'displacement = time · ({{violet:center2}} − {{violet:center1}})' },
          { text: 'Substituting, we find the shape of the {{rouge:ray}} equation again: a start, plus a number times a vector.', math: '{{violet:center}} = {{violet:center1}} + time · ({{violet:center2}} − {{violet:center1}})' },
        ],
        example:
          'shutter_open = 0, shutter_close = 0.5\n\nrandom_double() = 0.6\n\ntime = 0 + 0.5 · 0.6 = 0.3\n\n{{violet:center1}} = [2, 0.2, 1], {{violet:center2}} = [2, 0.6, 1]\n\n{{violet:center2}} − {{violet:center1}} = [0, 0.4, 0]\n\n0.3 · [0, 0.4, 0] = [0, 0.12, 0]\n\n{{violet:center}} = [2, 0.32, 1]',
      },
      params: {
        shutter: 'Exposure (1 = the whole interval)',
        spp: 'Rays per pixel (samples)',
        depth: 'Max depth (bounces)',
        width: 'Image width (pixels)',
        rays: 'Rays shown (% of pixels)',
      },
    },
  },
};
