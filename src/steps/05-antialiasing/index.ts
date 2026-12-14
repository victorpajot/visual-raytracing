/** Étape 5 — Antialiasing (chapitre 8) : plusieurs rayons par pixel, tirés au hasard dans son carré, et la moyenne. */
import { sphere, type Scene } from '../../engine/scene';
import type { StepModule } from '../types';
import python from '../../../python/etapes/05_antialiasing.py?raw';
import { FOCAL_LENGTH, SENSOR_HEIGHT, SENSOR_WIDTH } from '../../app/figures/rayPixel';
import { SPHERE_RADIUS, SPHERE_Z } from '../../app/figures/sphereHit';
import { GROUND_CENTER, GROUND_RADIUS } from '../../app/figures/normals';

export const step: StepModule = {
  id: 'antialiasing',
  order: 105,
  book: { volume: 1, chapter: 8, version: '4.0.2', anchor: 'antialiasing' },
  params: [
    { id: 'spp', kind: 'range', min: 1, max: 256, step: 1, default: 4, scale: 'log', primary: true },
    { id: 'width', kind: 'range', min: 1, max: 400, step: 1, default: 32, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 100, step: 1, default: 25, tabs: ['backstage'] },
    // 27° : le rayon étudié entre près du haut de la sphère (silhouette à 30°) et traverse la ligne de pixels du bord,
    // dont les N rayons au hasard voient les uns la sphère, les autres le fond.
    { id: 'rayAngle', kind: 'range', min: -45, max: 45, step: 0.5, default: 27, tabs: ['backstage'] },
  ],
  // La scène et la caméra de l'étape 4 (sphère + sol, normales peintes). Nouveau : N rayons par pixel,
  // chacun vers un point au hasard du carré du pixel (jitter), et la couleur du pixel est leur moyenne.
  scene: (v): Scene => ({
    camera: {
      aspectRatio: SENSOR_WIDTH / SENSOR_HEIGHT,
      imageWidth: Number(v.width),
      vfov: (2 * Math.atan(SENSOR_HEIGHT / 2 / FOCAL_LENGTH) * 180) / Math.PI,
      lookfrom: [0, 0, 0],
      lookat: [0, 0, -1],
      vup: [0, 1, 0],
      defocusAngle: 0,
      focusDist: FOCAL_LENGTH,
      focalLength: FOCAL_LENGTH,
      verticalAperture: SENSOR_HEIGHT,
    },
    render: { samplesPerPixel: Math.max(1, Math.round(Number(v.spp))), maxDepth: 1, seed: 0, tMin: 0, integrator: 'normals', jitter: true, gamma: false },
    materials: { '/World/Looks/grey': { type: 'lambertian', albedo: [0.5, 0.5, 0.5] } },
    prims: [
      sphere('/World/sphere', [0, 0, SPHERE_Z], SPHERE_RADIUS, '/World/Looks/grey'),
      sphere('/World/ground', GROUND_CENTER, GROUND_RADIUS, '/World/Looks/grey'),
    ],
  }),
  resolution: 'scene',
  bookValues: { width: 400, spp: 100 },
  presets: [
    { label: '1 sample', values: { spp: 1 } },
    { label: '2 samples', values: { spp: 2 } },
    { label: '4 samples', values: { spp: 4 } },
    { label: '16 samples', values: { spp: 16 } },
    { label: '64 samples', values: { spp: 64 } },
    { label: '8 × 4', values: { width: 8 } },
    { label: '32 × 16', values: { width: 32 } },
    { label: '64 × 32', values: { width: 64 } },
  ],
  backstage: '3d',
  backstageExtra: 'section2d',
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), sectionRayAngle: Number(v.rayAngle) }),
  requires: [],
  python: { file: 'python/etapes/05_antialiasing.py', source: python },
  ideaFigures: { 0: 'aliasEdge', 1: 'sampleSquare', 2: 'convergence' },
  texts: {
    fr: {
      title: 'Antialiasing',
      ideas: [
        "**Un pixel est un carré, pas un point.** Jusqu'ici, un seul {{rouge:rayon}} par pixel, lancé par son centre : sur le bord de la sphère, chaque pixel est tout sphère ou tout fond, et le bord fait un escalier. C'est l'aliasing.",
        "**Plusieurs {{rouge:rayons}} par pixel, tirés au hasard dans son carré, et la couleur du pixel est leur moyenne.** Un pixel à cheval sur le bord reçoit des {{rouge:rayons}} qui voient la sphère et d'autres qui voient le fond : sa couleur devient un mélange, et l'escalier s'adoucit. C'est l'antialiasing.",
        "**Plus de samples, moins de bruit.** Avec peu de {{rouge:rayons}}, la moyenne dépend des tirages et l'image grésille ; en montant le nombre de samples, elle se stabilise. C'est le début du Monte Carlo, et tout le reste du parcours fera de même (AA samples chez Arnold, pixel samples chez RenderMan).",
      ],
      cases: [
        { title: 'N rayons dans le pixel', worked: 'samples' },
        { title: 'La moyenne', text: 'Chaque {{rouge:rayon}} a vu quelque chose ; il faut une seule couleur pour le pixel : la moyenne des N couleurs.', worked: 'mean' },
      ],
      code:
        "Deux nouveautés : `sample_square` tire un point au hasard dans le carré du pixel, et la boucle lance `samples_per_pixel` {{rouge:rayons}} par pixel, additionne ce qu'ils voient et multiplie par 1 / N. `color_seen` est la boucle de l'étape 4 rangée dans une fonction. Les lignes reprises de l'étape 4 (caméra, fond, sphères, `hit_sphere`, normales) sont repliées.{{livre:Le livre tire ses nombres avec rand() et appelle ray_color ce qui s'appelle ici color_seen. random_double est un petit générateur maison, le même que l'app, et chaque rayon reçoit sa propre graine (pixel, numéro) : les cas pratiques et les coulisses rejouent exactement les tirages du rendu.}}",
      render:
        "Le rendu de l'étape 4, avec plusieurs {{rouge:rayons}} par pixel : regarde le bord de la sphère et l'horizon du sol. À 1 sample, un seul {{rouge:rayon}} tiré au hasard dans chaque pixel : le bord est cassé et grésille. À 4, puis 16, il s'adoucit et se stabilise. Le bandeau sous l'image compte les samples.{{livre:Image 6 du chapitre 8 : le bord avant et après l'antialiasing, à 100 samples.}}",
      backstage:
        "En 3D, la caméra, la sphère, le sol et des {{rouge:rayons}} lancés par le centre des pixels, chacun de la couleur de la {{turquoise:normale}} qu'il voit. Clique sur un pixel du rendu : ses N {{rouge:rayons}}, tirés au hasard dans le carré du pixel, partent en éventail, chacun de la couleur de ce qu'il voit ; l'inspecteur les liste un par un, puis donne leur moyenne, la couleur du pixel.\n\nEn dessous, la coupe dans le plan vertical de la caméra : le {{rouge:rayon}} étudié (réglage « Angle du {{rouge:rayon}} en coupe ») et, autour de lui, les N {{rouge:rayons}} du pixel qu'il traverse, chacun de la couleur de ce qu'il voit.",
      formulaSection: {
        expr: 'pixel_color = (color_0 + … + color_N−1) / N   avec, pour chaque {{rouge:rayon}} s :   offset_x = random() − 0.5   offset_y = random() − 0.5   pixel_sample = pixel_center + offset_x · pixel_delta_u + offset_y · pixel_delta_v   {{rouge:direction}} = pixel_sample − {{or:œil}}   color_s = ce que voit le {{rouge:rayon}}',
        read: "« Quelle couleur pour un pixel qui voit plusieurs choses ? » N {{rouge:rayons}} tirés au hasard dans le carré du pixel, chacun rapporte une couleur ; le pixel prend la moyenne.",
        terms: [
          { sym: 'N', name: 'le nombre de {{rouge:rayons}} par pixel', text: "samples_per_pixel dans le code. Peu pour un aperçu, beaucoup pour l'image finale." },
          { sym: 'random()', name: 'un nombre au hasard entre 0 et 1', text: 'Différent à chaque appel : 0 compris, 1 exclu. Deux appels par {{rouge:rayon}}, un par axe.' },
          { sym: 'offset_x, offset_y', name: 'le décalage dans le carré du pixel', text: 'random() − 0.5 : entre −0.5 et 0.5, en pas de pixel. 0 est le centre du pixel, ±0.5 ses bords.' },
          { sym: 'pixel_sample', name: 'le point visé', text: 'Le centre du pixel, décalé de offset_x pas vers la droite et de offset_y pas vers le bas : un point au hasard du carré, sur le {{ciel:capteur}}.' },
          { sym: '{{rouge:direction}}', name: 'la direction du {{rouge:rayon}}', text: "Le point visé moins l'{{or:œil}}, comme à l'étape 2 ; seul le point visé change d'un {{rouge:rayon}} à l'autre." },
          { sym: 'color_s', name: 'ce que voit le {{rouge:rayon}} s', text: "La couleur de l'étape 4 : la {{turquoise:normale}} peinte de l'objet le plus proche, ou le fond." },
          { sym: 'pixel_color', name: 'la couleur du pixel', text: 'La somme des N couleurs divisée par N : la moyenne, composante par composante.' },
        ],
        ops: [
          { op: 'random' },
          { op: 'average', sym: 'sum / N' },
          { op: 'clamp', sym: 'clamp(x, 0, 1)', text: "Avant d'écrire les octets, chaque composante est ramenée entre 0 et 1. Sans effet ici (une moyenne de couleurs entre 0 et 1 y reste) ; indispensable plus tard, quand une couleur pourra dépasser 1." },
        ],
        example:
          "pixel (16, 3), N = 4 : pixel_center = [0.25, 2.25, −4], pixel_delta_u = [0.5, 0, 0], pixel_delta_v = [0, −0.5, 0]\n\n{{rouge:rayon}} 0 : random() = 0.6699 puis 0.2685, offset = [0.1699, −0.2315]\n\npixel_sample = [0.25 + 0.1699 × 0.5, 2.25 + (−0.2315) × (−0.5), −4] = [0.3349, 2.366, −4]\n\n{{rouge:direction}} = [0.3349, 2.366, −4] : le fond, color_0 = [0.6231, 0.7738, 1]\n\n{{rouge:rayon}} 1 : offset = [−0.2031, −0.2715], le fond, color_1 = [0.622, 0.7732, 1]\n\n{{rouge:rayon}} 2 : offset = [0.383, −0.02606], la sphère, color_2 = [0.5805, 0.9126, 0.7706]\n\n{{rouge:rayon}} 3 : offset = [−0.1256, 0.1968], la sphère, color_3 = [0.5298, 0.8427, 0.8628]\n\nsomme = [2.355, 3.302, 3.633]\n\npixel_color = somme / 4 = [0.5888, 0.8256, 0.9084] : entre le bleu du fond et le vert de la {{turquoise:normale}}, le bord adouci.",
      },
      params: {
        spp: 'Rayons par pixel (samples)',
        width: 'Largeur de l’image (pixels)',
        rays: 'Rayons affichés (% des pixels)',
        rayAngle: 'Angle du rayon en coupe (°)',
      },
    },
    en: {
      title: 'Antialiasing',
      ideas: [
        '**A pixel is a square, not a point.** So far, a single {{rouge:ray}} per pixel, cast through its centre: on the edge of the sphere, each pixel is all sphere or all background, and the edge makes a staircase. That is aliasing.',
        '**Several {{rouge:rays}} per pixel, drawn at random inside its square, and the colour of the pixel is their mean.** A pixel straddling the edge gets {{rouge:rays}} that see the sphere and others that see the background: its colour becomes a blend, and the staircase softens. That is antialiasing.',
        '**More samples, less noise.** With few {{rouge:rays}}, the mean depends on the draws and the image crackles; raising the number of samples, it settles. This is the beginning of Monte Carlo, and the whole rest of the course will do the same (AA samples in Arnold, pixel samples in RenderMan).',
      ],
      cases: [
        { title: 'N rays in the pixel', worked: 'samples' },
        { title: 'The mean', text: 'Each {{rouge:ray}} saw something; the pixel needs a single colour: the mean of the N colours.', worked: 'mean' },
      ],
      code:
        'Two new things: `sample_square` draws a random point inside the pixel’s square, and the loop casts `samples_per_pixel` {{rouge:rays}} per pixel, adds up what they see and multiplies by 1 / N. `color_seen` is the loop of step 4 moved into a function. Lines reused from step 4 (camera, background, spheres, `hit_sphere`, normals) are folded.{{livre:The book draws its numbers with rand() and calls ray_color what is called color_seen here. random_double is a small home-made generator, the same as the app, and each ray gets its own seed (pixel, number): the worked examples and the backstage replay exactly the draws of the render.}}',
      render:
        'The render of step 4, with several {{rouge:rays}} per pixel: look at the edge of the sphere and the horizon of the ground. At 1 sample, a single {{rouge:ray}} drawn at random in each pixel: the edge is broken and crackles. At 4, then 16, it softens and settles. The strip under the image counts the samples.{{livre:Image 6 of chapter 8: the edge before and after antialiasing, at 100 samples.}}',
      backstage:
        'In 3D, the camera, the sphere, the ground and {{rouge:rays}} cast through the centre of the pixels, each in the colour of the {{turquoise:normal}} it sees. Click a pixel in the render: its N {{rouge:rays}}, drawn at random inside the pixel’s square, fan out, each in the colour of what it sees; the inspector lists them one by one, then gives their mean, the colour of the pixel.\n\nBelow, the section in the camera’s vertical plane: the studied {{rouge:ray}} (setting “Section {{rouge:ray}} angle”) and, around it, the N {{rouge:rays}} of the pixel it goes through, each in the colour of what it sees.',
      formulaSection: {
        expr: 'pixel_color = (color_0 + … + color_N−1) / N   with, for each {{rouge:ray}} s:   offset_x = random() − 0.5   offset_y = random() − 0.5   pixel_sample = pixel_center + offset_x · pixel_delta_u + offset_y · pixel_delta_v   {{rouge:direction}} = pixel_sample − {{or:eye}}   color_s = what the {{rouge:ray}} sees',
        read: '“Which colour for a pixel that sees several things?” N {{rouge:rays}} drawn at random inside the pixel’s square, each brings back a colour; the pixel takes the mean.',
        terms: [
          { sym: 'N', name: 'the number of {{rouge:rays}} per pixel', text: 'samples_per_pixel in the code. Few for a preview, many for the final image.' },
          { sym: 'random()', name: 'a random number between 0 and 1', text: 'Different on every call: 0 included, 1 excluded. Two calls per {{rouge:ray}}, one per axis.' },
          { sym: 'offset_x, offset_y', name: 'the offset inside the pixel’s square', text: 'random() − 0.5: between −0.5 and 0.5, in pixel steps. 0 is the centre of the pixel, ±0.5 its edges.' },
          { sym: 'pixel_sample', name: 'the aimed point', text: 'The centre of the pixel, shifted by offset_x steps to the right and offset_y steps down: a random point of the square, on the {{ciel:sensor}}.' },
          { sym: '{{rouge:direction}}', name: 'the direction of the {{rouge:ray}}', text: 'The aimed point minus the {{or:eye}}, as in step 2; only the aimed point changes from one {{rouge:ray}} to the next.' },
          { sym: 'color_s', name: 'what {{rouge:ray}} s sees', text: 'The colour of step 4: the painted {{turquoise:normal}} of the closest object, or the background.' },
          { sym: 'pixel_color', name: 'the colour of the pixel', text: 'The sum of the N colours divided by N: the mean, component by component.' },
        ],
        ops: [
          { op: 'random' },
          { op: 'average', sym: 'sum / N' },
          { op: 'clamp', sym: 'clamp(x, 0, 1)', text: 'Before writing the bytes, each component is brought back between 0 and 1. No effect here (a mean of colours between 0 and 1 stays there); essential later, once a colour can exceed 1.' },
        ],
        example:
          'pixel (16, 3), N = 4: pixel_center = [0.25, 2.25, −4], pixel_delta_u = [0.5, 0, 0], pixel_delta_v = [0, −0.5, 0]\n\n{{rouge:ray}} 0: random() = 0.6699 then 0.2685, offset = [0.1699, −0.2315]\n\npixel_sample = [0.25 + 0.1699 × 0.5, 2.25 + (−0.2315) × (−0.5), −4] = [0.3349, 2.366, −4]\n\n{{rouge:direction}} = [0.3349, 2.366, −4]: the background, color_0 = [0.6231, 0.7738, 1]\n\n{{rouge:ray}} 1: offset = [−0.2031, −0.2715], the background, color_1 = [0.622, 0.7732, 1]\n\n{{rouge:ray}} 2: offset = [0.383, −0.02606], the sphere, color_2 = [0.5805, 0.9126, 0.7706]\n\n{{rouge:ray}} 3: offset = [−0.1256, 0.1968], the sphere, color_3 = [0.5298, 0.8427, 0.8628]\n\nsum = [2.355, 3.302, 3.633]\n\npixel_color = sum / 4 = [0.5888, 0.8256, 0.9084]: between the blue of the background and the green of the {{turquoise:normal}}, the softened edge.',
      },
      params: {
        spp: 'Rays per pixel (samples)',
        width: 'Image width (pixels)',
        rays: 'Rays shown (% of pixels)',
        rayAngle: 'Section ray angle (°)',
      },
    },
  },
};
