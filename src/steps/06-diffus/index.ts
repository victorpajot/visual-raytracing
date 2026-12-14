/** Étape 6 — Matériau diffus (chapitre 9.1 et 9.2) : le rayon rebondit au hasard, la couleur est une chaîne de rebonds. */
import { sphere, type Scene } from '../../engine/scene';
import type { StepModule } from '../types';
import python from '../../../python/etapes/06_diffus.py?raw';
import { FOCAL_LENGTH, SENSOR_HEIGHT, SENSOR_WIDTH } from '../../app/figures/rayPixel';
import { SPHERE_RADIUS, SPHERE_Z } from '../../app/figures/sphereHit';
import { GROUND_CENTER, GROUND_RADIUS } from '../../app/figures/normals';

export const step: StepModule = {
  id: 'diffus',
  order: 106,
  book: { volume: 1, chapter: 9, version: '4.0.2', anchor: 'diffusematerials' },
  params: [
    { id: 'spp', kind: 'range', min: 1, max: 256, step: 1, default: 16, scale: 'log', primary: true },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 10 },
    { id: 'width', kind: 'range', min: 1, max: 400, step: 1, default: 32, scale: 'log' },
    // 8 % : avec les rebonds dessinés, un rayon caméra devient un chemin entier ; au-delà la vue se brouille.
    { id: 'rays', kind: 'range', min: 0, max: 100, step: 1, default: 8, tabs: ['backstage'] },
    // −7° : le rayon étudié touche la sphère, rebondit sur le sol, puis part vers le ciel — la même
    // chaîne que le cas pratique, sans rebond d'acné.
    { id: 'rayAngle', kind: 'range', min: -45, max: 45, step: 0.5, default: -7, tabs: ['backstage'] },
  ],
  // La scène et la caméra de l'étape 5, mais la sphère et le sol sont mats et gris (réflectance 0.5) :
  // path tracing, rebond « hémisphère » du chapitre 9.1, pas encore de t_min (l'acné) ni de gamma (chapitre 9.3 et 9.5).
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
    render: {
      samplesPerPixel: Math.max(1, Math.round(Number(v.spp))),
      maxDepth: Math.max(1, Math.round(Number(v.depth))),
      seed: 0,
      tMin: 0,
      integrator: 'path',
      jitter: true,
      gamma: false,
      diffuse: 'hemisphere',
    },
    materials: { '/World/Looks/grey': { type: 'lambertian', albedo: [0.5, 0.5, 0.5] } },
    prims: [
      sphere('/World/sphere', [0, 0, SPHERE_Z], SPHERE_RADIUS, '/World/Looks/grey'),
      sphere('/World/ground', GROUND_CENTER, GROUND_RADIUS, '/World/Looks/grey'),
    ],
  }),
  resolution: 'scene',
  bookValues: { width: 400, spp: 100, depth: 50 },
  presets: [
    { label: '1 sample', values: { spp: 1 } },
    { label: '4 samples', values: { spp: 4 } },
    { label: '16 samples', values: { spp: 16 } },
    { label: '64 samples', values: { spp: 64 } },
    { label: 'depth 1', values: { depth: 1 } },
    { label: 'depth 2', values: { depth: 2 } },
    { label: 'depth 5', values: { depth: 5 } },
    { label: 'depth 50', values: { depth: 50 } },
    { label: '8 × 4', values: { width: 8 } },
    { label: '32 × 16', values: { width: 32 } },
    { label: '64 × 32', values: { width: 64 } },
  ],
  backstage: '3d',
  backstageExtra: 'section2d',
  // La leçon parle des rebonds : les calques correspondants sont cochés à l'ouverture.
  backstageLayers: { bounces: true, sky: true },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), sectionRayAngle: Number(v.rayAngle) }),
  requires: ['diffuse'],
  python: { file: 'python/etapes/06_diffus.py', source: python },
  ideaFigures: { 0: 'lobe', 1: 'randomWalk', 2: 'maxDepth' },
  texts: {
    fr: {
      title: 'Matériau diffus',
      ideas: [
        "**Une surface mate renvoie le {{rouge:rayon}} dans une direction au hasard.** Le {{rouge:rayon}} qui touche la sphère ne s'arrête plus : il repart de {{rose:P}}, n'importe où du côté de la {{turquoise:normale}}, sans se souvenir d'où il venait. L'ensemble des directions possibles dessine le lobe du matériau : pour une surface mate, tout l'hémisphère, sans direction préférée.",
        "**La couleur est une chaîne de rebonds.** À chaque rebond, la surface absorbe une part de la lumière : ce que le {{rouge:rayon}} rapporte est multiplié par la réflectance, jusqu'au ciel, la seule lumière de la scène. Le {{rouge:rayon}} refait à l'envers le chemin de la lumière, et l'ombre sous la sphère apparaît toute seule : c'est l'occlusion.",
        "**On limite le nombre de rebonds.** Un {{rouge:rayon}} coincé entre la sphère et le sol pourrait rebondir sans fin : passé une profondeur maximale, il renvoie du noir. C'est le ray depth des moteurs de production (diffuse depth chez Arnold, max path length chez RenderMan).",
      ],
      cases: [
        { title: 'Le premier rebond', worked: 'bounce' },
        { title: 'La chaîne des rebonds', text: "Le {{rouge:rayon}} rebondit jusqu'au fond, ou jusqu'à la profondeur max ; la couleur du sample est celle du fond, multipliée par la réflectance à chaque rebond.", worked: 'walk' },
      ],
      code:
        "Trois nouveautés : `random_unit_vector` tire une direction au hasard de longueur 1, `random_on_hemisphere` la retourne si elle part sous la surface, et `color_seen` devient récursive : au point touché, elle lance un nouveau {{rouge:rayon}} et renvoie `reflectance` × ce qu'il voit, jusqu'à `max_depth` rebonds. Les lignes reprises de l'étape 5 (caméra, fond, sphères, `hit_sphere`, normales, tirages, `get_ray`) sont repliées.{{livre:Le livre appelle ray_color cette fonction récursive, et prend max_depth = 50 et 100 samples. Les images 7 et 8 du chapitre 9 montrent le résultat, sombre et grêlé : l'acné (chapitre 9.3) et le gamma (9.5) attendent la prochaine étape.}}",
      render:
        "Le rendu de l'étape 5, mais la sphère et le sol sont gris et mats : plus de {{turquoise:normales}} peintes, la couleur vient des rebonds. Regarde l'ombre sous la sphère : personne ne l'a calculée, elle naît des {{rouge:rayons}} qui, après un rebond sur le sol, touchent la sphère au lieu du ciel. L'image est sombre (pas encore de correction gamma) et piquetée de points noirs : l'acné, que la prochaine étape corrige. Monte les samples pour calmer le bruit ; baisse la profondeur max à 1 : tout devient noir, les {{rouge:rayons}} n'ont plus le droit de rebondir.{{livre:Image 7 du chapitre 9 : la première sphère diffuse, à 100 samples et 50 rebonds, avant l'acné et le gamma.}}",
      backstage:
        "En 3D, la caméra, la sphère, le sol et des {{rouge:rayons}} caméra, de la couleur que leur premier sample rapporte : clairs quand le chemin voit vite le ciel, sombres quand il s'enfonce entre la sphère et le sol. Les calques « Rebonds (GI) » et « Vers le ciel » dessinent ces chemins, rebond après rebond.\n\nClique un pixel du rendu : ses N chemins apparaissent avec le code couleur de la leçon ({{rouge:rayon}} caméra, {{orange:rebonds}}, segment vers le {{ciel:ciel}}), et l'inspecteur liste chaque sample, son nombre de segments, comment il finit (fond atteint, profondeur max) et la couleur qu'il rapporte.\n\nEn dessous, la coupe dans le plan vertical de la caméra : le {{rouge:rayon}} étudié (réglage « Angle du {{rouge:rayon}} en coupe ») et sa marche au hasard, projetée sur le plan de coupe — un segment en pointillé sort de ce plan, il est donc plus court qu'en vrai.",
      bridge:
        "Dans un moteur de production, ce rebond est une closure : en OSL, `diffuse(N)` (avec le lobe en cosinus de la prochaine étape) ; en MaterialX, le nœud `oren_nayar_diffuse_bsdf` à rugosité nulle, ou la `diffuseColor` d'un `UsdPreviewSurface`. La réflectance s'appelle l'albedo ou la couleur diffuse ; la profondeur max, diffuse depth (Arnold) ou max path length (RenderMan). Les correspondances sont tenues à jour dans docs/materials.md du dépôt.",
      formulaSection: {
        expr: 'color({{rouge:rayon}}, depth) = reflectance · color({{rouge:rebond}}, depth − 1)   {{rouge:rebond}} = ({{rose:P}}, random_on_hemisphere({{turquoise:n}}))   depth = 0 → [0, 0, 0]   rien touché → fond',
        read: "« Quelle couleur pour un {{rouge:rayon}} qui touche une surface mate ? » Celle que voit un nouveau {{rouge:rayon}}, parti de {{rose:P}} dans une direction au hasard, réduite par la réflectance ; et ainsi de suite, jusqu'au fond ou jusqu'à la profondeur max.",
        terms: [
          { sym: 'color({{rouge:rayon}}, depth)', name: 'ce que voit le {{rouge:rayon}}', text: "color_seen dans le code. La fonction s'appelle elle-même pour le {{rouge:rayon}} suivant : une récursion, un rebond par appel." },
          { sym: 'reflectance', name: 'la part de lumière renvoyée', text: "0.5 ici : la surface garde la moitié de ce qu'elle reçoit. Un seul nombre pour l'instant ; plus tard, une couleur par objet, l'albedo." },
          { sym: '{{rose:P}}', name: 'le point touché', text: "{{or:œil}} + {{lime:t}} · {{rouge:direction}}, comme à l'étape 4 : le nouveau {{rouge:rayon}} part de là." },
          { sym: '{{turquoise:n}}', name: 'la normale au point touché', text: "De longueur 1, tournée vers le {{rouge:rayon}} : elle dit de quel côté est l'extérieur." },
          { sym: 'random_on_hemisphere({{turquoise:n}})', name: 'une direction au hasard du côté de {{turquoise:n}}', text: "Un vecteur unitaire au hasard, retourné s'il part sous la surface. Toutes les directions de l'hémisphère sont aussi probables." },
          { sym: '{{rouge:rebond}}', name: 'le nouveau {{rouge:rayon}}', text: 'Il part de {{rose:P}} dans la direction tirée ; il peut toucher le sol, la sphère, ou partir vers le fond.' },
          { sym: 'depth', name: "les rebonds qu'il reste", text: 'max_depth au départ, un de moins à chaque rebond. À 0, le {{rouge:rayon}} renvoie du noir : [0, 0, 0].' },
          { sym: 'fond', name: 'la couleur du fond', text: "Le dégradé de l'étape 2, la seule lumière de la scène : tout ce qui est clair dans l'image a vu le ciel." },
        ],
        ops: [
          { op: 'random_unit_vector' },
          { op: 'random_on_hemisphere' },
          { op: 'scale', sym: 'reflectance · color', text: 'La couleur rapportée, multipliée par la réflectance : chaque composante est divisée par deux à chaque rebond.' },
        ],
        example: 'pixel (16, 8), sample 0 : {{rouge:direction}}_0 = [0.1056, −0.2989, −4], la sphère, {{lime:t}} = 1.254\n\n{{rose:P}} = {{or:œil}} + {{lime:t}} · {{rouge:direction}}_0 = [0.1324, −0.3749, −5.016]\n\n{{turquoise:n}} = ({{rose:P}} − {{violet:centre}}) × (1 / 5) = [0.02648, −0.07497, 0.9968]\n\nrandom_unit_vector : p = [0.2049, −0.7458, 0.08779], p · p = 0.606 ≤ 1, gardé ; u = p × (1 / √0.606) = [0.2632, −0.9581, 0.1128]\n\nu · {{turquoise:n}} = 0.1912 > 0 : u part vers l\'extérieur, {{rouge:direction}}_1 = u\n\n{{rouge:rebond}}_1 part de {{rose:P}} et touche le sol : {{lime:t}}_1 = 4.844, {{rose:P}}_1 = [1.407, −5.016, −4.469], {{turquoise:n}}_1 = [0.001407, 1, 0.005531]\n\nrandom_unit_vector : deux tirages hors de la sphère unité (p · p = 1.469, puis 1.13), le troisième gardé : u = [0.6489, −0.1971, −0.7349]\n\nu · {{turquoise:n}}_1 = −0.2002 ≤ 0 : u part sous le sol, retourné : {{rouge:direction}}_2 = [−0.6489, 0.1971, 0.7349]\n\n{{rouge:rebond}}_2 ne touche rien : fond = [0.7007, 0.8204, 1]\n\ncolor_0 = 0.5 × 0.5 × fond = [0.1752, 0.2051, 0.25] : deux rebonds, le quart du ciel\n\npixel_color = moyenne des 16 samples = [0.1665, 0.2038, 0.2599], octets 42 52 66 : le gris sombre du rendu, sans gamma',
      },
      params: {
        spp: 'Rayons par pixel (samples)',
        depth: 'Profondeur max (rebonds)',
        width: 'Largeur de l’image (pixels)',
        rays: 'Rayons affichés (% des pixels)',
        rayAngle: 'Angle du rayon en coupe (°)',
      },
    },
    en: {
      title: 'Diffuse material',
      ideas: [
        '**A matte surface sends the {{rouge:ray}} off in a random direction.** The {{rouge:ray}} that hits the sphere no longer stops: it leaves again from {{rose:P}}, anywhere on the side of the {{turquoise:normal}}, with no memory of where it came from. The set of possible directions draws the lobe of the material: for a matte surface, the whole hemisphere, with no preferred direction.',
        '**The colour is a chain of bounces.** At each bounce, the surface absorbs part of the light: what the {{rouge:ray}} brings back is multiplied by the reflectance, until the sky, the only light in the scene. The {{rouge:ray}} retraces the path of light backwards, and the shadow under the sphere appears on its own: that is occlusion.',
        '**We limit the number of bounces.** A {{rouge:ray}} stuck between the sphere and the ground could bounce forever: past a maximum depth, it returns black. That is the ray depth of production renderers (diffuse depth in Arnold, max path length in RenderMan).',
      ],
      cases: [
        { title: 'The first bounce', worked: 'bounce' },
        { title: 'The chain of bounces', text: 'The {{rouge:ray}} bounces until the background, or until the maximum depth; the colour of the sample is that of the background, multiplied by the reflectance at each bounce.', worked: 'walk' },
      ],
      code:
        'Three new things: `random_unit_vector` draws a random direction of length 1, `random_on_hemisphere` flips it if it heads below the surface, and `color_seen` becomes recursive: at the hit point, it casts a new {{rouge:ray}} and returns `reflectance` × what it sees, up to `max_depth` bounces. Lines reused from step 5 (camera, background, spheres, `hit_sphere`, normals, draws, `get_ray`) are folded.{{livre:The book calls this recursive function ray_color, and takes max_depth = 50 and 100 samples. Images 7 and 8 of chapter 9 show the result, dark and speckled: shadow acne (chapter 9.3) and gamma (9.5) wait for the next step.}}',
      render:
        'The render of step 5, but the sphere and the ground are grey and matte: no more painted {{turquoise:normals}}, the colour comes from the bounces. Look at the shadow under the sphere: nobody computed it, it emerges from the {{rouge:rays}} that, after a bounce on the ground, hit the sphere instead of the sky. The image is dark (no gamma correction yet) and speckled with black dots: shadow acne, which the next step fixes. Raise the samples to calm the noise; lower the max depth to 1: everything turns black, the {{rouge:rays}} are no longer allowed to bounce.{{livre:Image 7 of chapter 9: the first diffuse sphere, at 100 samples and 50 bounces, before acne and gamma.}}',
      backstage:
        'In 3D, the camera, the sphere, the ground and camera {{rouge:rays}}, in the colour their first sample brings back: bright when the path quickly sees the sky, dark when it sinks between the sphere and the ground. The “Bounces (GI)” and “To the sky” layers draw those paths, bounce after bounce.\n\nClick a pixel in the render: its N paths appear with the colour code of the lesson (camera {{rouge:ray}}, {{orange:bounces}}, segment to the {{ciel:sky}}), and the inspector lists each sample, its number of segments, how it ends (background reached, max depth) and the colour it brings back.\n\nBelow, the section in the camera’s vertical plane: the studied {{rouge:ray}} (setting “Section {{rouge:ray}} angle”) and its random walk, projected onto the section plane — a dashed segment leaves that plane, so it looks shorter than it is.',
      bridge:
        'In a production renderer, this bounce is a closure: in OSL, `diffuse(N)` (with the cosine lobe of the next step); in MaterialX, the `oren_nayar_diffuse_bsdf` node at zero roughness, or the `diffuseColor` of a `UsdPreviewSurface`. The reflectance is called the albedo or the diffuse colour; the max depth, diffuse depth (Arnold) or max path length (RenderMan). The correspondences are kept up to date in docs/materials.md in the repository.',
      formulaSection: {
        expr: 'color({{rouge:ray}}, depth) = reflectance · color({{rouge:bounce}}, depth − 1)   {{rouge:bounce}} = ({{rose:P}}, random_on_hemisphere({{turquoise:n}}))   depth = 0 → [0, 0, 0]   nothing hit → background',
        read: '“Which colour for a {{rouge:ray}} that hits a matte surface?” The one seen by a new {{rouge:ray}}, leaving {{rose:P}} in a random direction, reduced by the reflectance; and so on, until the background or the maximum depth.',
        terms: [
          { sym: 'color({{rouge:ray}}, depth)', name: 'what the {{rouge:ray}} sees', text: 'color_seen in the code. The function calls itself for the next {{rouge:ray}}: a recursion, one bounce per call.' },
          { sym: 'reflectance', name: 'the share of light sent back', text: '0.5 here: the surface keeps half of what it receives. A single number for now; later, one colour per object, the albedo.' },
          { sym: '{{rose:P}}', name: 'the hit point', text: '{{or:eye}} + {{lime:t}} · {{rouge:direction}}, as in step 4: the new {{rouge:ray}} leaves from there.' },
          { sym: '{{turquoise:n}}', name: 'the normal at the hit point', text: 'Of length 1, facing the {{rouge:ray}}: it says which side is outside.' },
          { sym: 'random_on_hemisphere({{turquoise:n}})', name: 'a random direction on the side of {{turquoise:n}}', text: 'A random unit vector, flipped if it heads below the surface. All directions of the hemisphere are equally likely.' },
          { sym: '{{rouge:bounce}}', name: 'the new {{rouge:ray}}', text: 'It leaves {{rose:P}} in the drawn direction; it may hit the ground, the sphere, or head for the background.' },
          { sym: 'depth', name: 'the bounces left', text: 'max_depth at the start, one less at each bounce. At 0, the {{rouge:ray}} returns black: [0, 0, 0].' },
          { sym: 'background', name: 'the colour of the background', text: 'The gradient of step 2, the only light in the scene: everything bright in the image has seen the sky.' },
        ],
        ops: [
          { op: 'random_unit_vector' },
          { op: 'random_on_hemisphere' },
          { op: 'scale', sym: 'reflectance · color', text: 'The colour brought back, multiplied by the reflectance: each component is halved at each bounce.' },
        ],
        example: 'pixel (16, 8), sample 0: {{rouge:direction}}_0 = [0.1056, −0.2989, −4], the sphere, {{lime:t}} = 1.254\n\n{{rose:P}} = {{or:eye}} + {{lime:t}} · {{rouge:direction}}_0 = [0.1324, −0.3749, −5.016]\n\n{{turquoise:n}} = ({{rose:P}} − {{violet:centre}}) × (1 / 5) = [0.02648, −0.07497, 0.9968]\n\nrandom_unit_vector: p = [0.2049, −0.7458, 0.08779], p · p = 0.606 ≤ 1, kept; u = p × (1 / √0.606) = [0.2632, −0.9581, 0.1128]\n\nu · {{turquoise:n}} = 0.1912 > 0: u heads outside, {{rouge:direction}}_1 = u\n\n{{rouge:bounce}}_1 leaves {{rose:P}} and hits the ground: {{lime:t}}_1 = 4.844, {{rose:P}}_1 = [1.407, −5.016, −4.469], {{turquoise:n}}_1 = [0.001407, 1, 0.005531]\n\nrandom_unit_vector: two draws outside the unit sphere (p · p = 1.469, then 1.13), the third kept: u = [0.6489, −0.1971, −0.7349]\n\nu · {{turquoise:n}}_1 = −0.2002 ≤ 0: u heads below the ground, flipped: {{rouge:direction}}_2 = [−0.6489, 0.1971, 0.7349]\n\n{{rouge:bounce}}_2 hits nothing: background = [0.7007, 0.8204, 1]\n\ncolor_0 = 0.5 × 0.5 × background = [0.1752, 0.2051, 0.25]: two bounces, a quarter of the sky\n\npixel_color = mean of the 16 samples = [0.1665, 0.2038, 0.2599], bytes 42 52 66: the dark grey of the render, without gamma',
      },
      params: {
        spp: 'Rays per pixel (samples)',
        depth: 'Max depth (bounces)',
        width: 'Image width (pixels)',
        rays: 'Rays shown (% of pixels)',
        rayAngle: 'Section ray angle (°)',
      },
    },
  },
};
