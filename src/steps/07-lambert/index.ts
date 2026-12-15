/**
 * Étape 7 — Acné, Lambert, gamma (chapitres 9.3 à 9.5) : les trois corrections que l'étape 6 laisse
 * volontairement de côté. Chacune est une case à cocher : décochée, le défaut revient dans le rendu.
 */
import { sphere, type Scene } from '../../engine/scene';
import type { StepModule } from '../types';
import python from '../../../python/etapes/07_lambert.py?raw';
import { FOCAL_LENGTH, SENSOR_HEIGHT, SENSOR_WIDTH } from '../../app/figures/rayPixel';
import { SPHERE_RADIUS, SPHERE_Z } from '../../app/figures/sphereHit';
import { GROUND_CENTER, GROUND_RADIUS } from '../../app/figures/normals';

/** Le seuil du livre (chapitre 9.3) : en dessous, la touche est une retouche de la surface qu'on quitte. */
export const T_MIN = 0.001;

export const step: StepModule = {
  id: 'lambert',
  order: 107,
  book: { volume: 1, chapter: 9, sections: ['9.3', '9.4', '9.5'], version: '4.0.2', anchor: 'diffusematerials/fixingshadowacne' },
  params: [
    { id: 'spp', kind: 'range', min: 1, max: 256, step: 1, default: 16, scale: 'log', primary: true },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 10 },
    // 400 de large par défaut : à 32 pixels, ni l'acné, ni le grain de Lambert, ni le gamma ne se voient (Victor).
    { id: 'width', kind: 'range', min: 1, max: 400, step: 1, default: 400, scale: 'log' },
    // Les trois corrections du chapitre, cochées : le rendu est celui de la fin du chapitre 9.
    { id: 'tmin', kind: 'toggle', default: true },
    { id: 'cosine', kind: 'toggle', default: true },
    { id: 'gamma', kind: 'toggle', default: true },
    { id: 'rays', kind: 'range', min: 0, max: 100, step: 1, default: 8, tabs: ['backstage'] },
    // −12° : avec le seuil, le rayon touche la sphère, le sol, puis le ciel ; sans le seuil, quatre
    // touches d'acné le font mourir à la profondeur max. La coupe montre les deux d'un clic.
    { id: 'rayAngle', kind: 'range', min: -45, max: 45, step: 0.5, default: -12, tabs: ['backstage'] },
  ],
  // La scène de l'étape 6, inchangée : seules les trois corrections bougent.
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
      tMin: v.tmin ? T_MIN : 0,
      integrator: 'path',
      jitter: true,
      gamma: !!v.gamma,
      diffuse: v.cosine ? 'lambert' : 'hemisphere',
    },
    materials: { '/World/Looks/grey': { type: 'lambertian', albedo: [0.5, 0.5, 0.5] } },
    prims: [
      sphere('/World/sphere', [0, 0, SPHERE_Z], SPHERE_RADIUS, '/World/Looks/grey'),
      sphere('/World/ground', GROUND_CENTER, GROUND_RADIUS, '/World/Looks/grey'),
    ],
  }),
  resolution: 'scene',
  // L'extrait Python garde une petite image : il doit rester lisible et s'exécuter en une seconde.
  pythonValues: { width: 32 },
  bookValues: { width: 400, spp: 100, depth: 50, tmin: true, cosine: true, gamma: true },
  presets: [
    { label: { fr: 'étape 6', en: 'step 6' }, values: { tmin: false, cosine: false, gamma: false } },
    { label: { fr: '+ seuil', en: '+ threshold' }, values: { tmin: true, cosine: false, gamma: false } },
    { label: '+ Lambert', values: { tmin: true, cosine: true, gamma: false } },
    { label: '+ gamma', values: { tmin: true, cosine: true, gamma: true } },
    { label: '1 sample', values: { spp: 1 } },
    { label: '16 samples', values: { spp: 16 } },
    { label: '64 samples', values: { spp: 64 } },
    { label: '8 × 4', values: { width: 8 } },
    { label: '32 × 16', values: { width: 32 } },
    { label: '64 × 32', values: { width: 64 } },
  ],
  backstage: '3d',
  backstageExtra: 'section2d',
  backstageLayers: { bounces: true, sky: true },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), sectionRayAngle: Number(v.rayAngle) }),
  requires: ['diffuse'],
  python: { file: 'python/etapes/07_lambert.py', source: python },
  ideaFigures: { 0: 'acneBall', 1: 'lobeCosine', 2: 'gammaBar' },
  texts: {
    fr: {
      title: 'Acné, Lambert, gamma',
      ideas: [
        "**Un rebond peut retoucher la surface qu'il vient de quitter.** Le {{rose:point touché}} est calculé {{flottants:en virgule flottante}}, et chaque opération arrondit : il tombe un cheveu au-dessus ou en dessous de la surface, et en dessous le nouveau {{rouge:rayon}} la retrouve aussitôt. Ces touches parasites noircissent l'image par points : c'est {{terme:l'acné}}, qu'on supprime en ignorant les touches trop proches du départ.",
        '**Le rebond de {{terme:Lambert}} : les directions se serrent autour de la {{turquoise:normale}}.** Au lieu de tirer n\'importe où dans l\'hémisphère, on ajoute une direction au hasard à la {{turquoise:normale}} : le lobe devient un cosinus, la forme de toute surface mate. Les ombres s\'adoucissent et le gris paraît juste.',
        "**L'image est calculée en lumière, l'écran l'attend autrement.** Les nombres du rendu sont linéaires : deux fois plus de lumière, deux fois plus grands. L'écran, lui, attend des valeurs encodées, et sans conversion l'image paraît bien plus sombre qu'elle ne l'est : c'est le {{terme:workflow linéaire}}.",
      ],
      cases: [
        { title: 'Le rebond qui retouche la surface', text: "Le même sample, avec et sans seuil : une touche à {{lime:t}} minuscule coupe la chaîne et vole la lumière du pixel.", worked: 'acne' },
        { title: 'La direction du rebond, en cosinus', worked: 'cosine' },
        { title: "Du linéaire à l'écran", text: "La couleur du pixel est prête ; il reste à l'encoder pour l'écran.", worked: 'gamma' },
      ],
      code: "Trois changements sur le code de l'étape 6. `t_min` passe à `hit_sphere` : les touches trop proches du départ sont ignorées. `random_on_cosine` remplace `random_on_hemisphere` : la direction du rebond est la {{turquoise:normale}} plus un vecteur unitaire au hasard. Et `linear_to_gamma` encode chaque composante juste avant d'écrire le fichier : l'image reste linéaire en mémoire.{{livre:Le livre corrige l'acné au chapitre 9.3, passe à Lambert au 9.4 et ajoute le gamma au 9.5 ; il en profite pour écrire les octets avec 256 × clamp(x, 0, 0.999) au lieu de 255.999 × x.}}",
      render:
        "Le rendu de l'étape 6, les trois corrections cochées. Décoche-les une par une pour voir ce que chacune apporte : sans seuil, les points noirs de l'acné reviennent ; sans Lambert, les ombres se durcissent et l'image change de grain ; sans gamma, tout s'assombrit d'un coup. Les quatre boutons « étape 6 », « + seuil », « + Lambert », « + gamma » rejouent la progression du chapitre.{{livre:Images 9, 11 et 13 du chapitre 9 : l'acné corrigée, la sphère en Lambert, puis la même avec le gamma.}}",
      backstage:
        "La même vue qu'à l'étape 6 : la scène en 3D, les {{rouge:rayons}} caméra de la couleur que leur premier sample rapporte, les chemins du pixel cliqué, et la coupe dans le plan vertical de la caméra.\n\nDécoche le seuil et regarde la coupe : le relevé compte les rebonds d'acné, ces touches à {{lime:t}} minuscule qui coupent la marche. Coche-le de nouveau, ils disparaissent et le chemin va plus loin, souvent jusqu'au {{ciel:ciel}}.",
      bridge:
        "Le seuil s'appelle le ray bias ou le shadow bias dans les moteurs de production ; trop grand, il décolle les ombres de contact, trop petit, l'acné revient. Le rebond en cosinus est la closure `diffuse(N)` d'OSL et le BSDF diffus de MaterialX : eux aussi tirent en cosinus, c'est la référence des surfaces mates. Le gamma, lui, n'appartient pas au rendu : on garde l'image en linéaire dans l'EXR et on applique une display transform (sRGB, ACES) à l'affichage. Les correspondances sont tenues à jour dans docs/materials.md du dépôt.",
      formulaSection: {
        expr: 'touche gardée si {{lime:t}} > t_min   {{rouge:rebond}} = ({{rose:P}}, random_on_cosine({{turquoise:n}}))   random_on_cosine({{turquoise:n}}) = {{turquoise:n}} + random_unit_vector()   octet = int(256 · clamp(√couleur, 0, 0.999))',
        read: "Trois corrections, une par chapitre : on ignore les touches trop proches du départ, on tire la direction du rebond autour de la {{turquoise:normale}}, et on encode la couleur juste avant de l'afficher.",
        terms: [
          { sym: 't_min', name: 'le seuil des touches', text: "0.001 ici comme dans le livre. En dessous, la touche n'est pas un vrai contact : c'est la surface qu'on vient de quitter, retrouvée à cause de {{flottants:l'arrondi des flottants}}." },
          { sym: 'random_on_cosine({{turquoise:n}})', name: 'la direction du rebond', text: "La {{turquoise:normale}} plus un vecteur unitaire au hasard. La somme n'est pas de longueur 1, et ce n'est pas grave : seule sa direction compte." },
          { sym: '√couleur', name: 'la couleur encodée', text: 'La racine carrée de chaque composante : le gamma 2 du livre. Elle éclaircit les valeurs sombres, que l’écran assombrit ensuite.' },
          { sym: 'clamp(x, 0, 0.999)', name: 'la valeur ramenée dans la plage', text: "Un octet ne va pas au-delà de 1 ; 0.999 garde le résultat sous 256." },
          { sym: 'octet', name: 'le nombre écrit dans l’image', text: '0 à 255 par canal, comme dans le fichier PPM de l’étape 1.' },
        ],
        ops: [
          { op: 'random_on_cosine' },
          { op: 'linear_to_gamma', sym: '√couleur' },
          { op: 'clamp', sym: 'clamp(x, 0, 0.999)' },
        ],
        derivation: [
          { text: "On cherche une direction de rebond qui privilégie la {{turquoise:normale}} : une surface mate renvoie plus de lumière vers le dessus que vers les côtés." },
          { text: 'Posons la sphère de rayon 1 posée sur la surface, tangente en {{rose:P}} : son {{violet:centre}} est en {{rose:P}} + {{turquoise:n}}.' },
          { text: 'Tirons un point au hasard sur cette sphère : vu depuis {{rose:P}}, ce point est en {{turquoise:n}} + u, où u = random_unit_vector().' },
          { text: 'Les points de cette sphère sont répartis sans direction préférée, mais vus de {{rose:P}} ils se serrent du côté de la {{turquoise:normale}} : la densité des directions suit le cosinus de l’angle à la {{turquoise:normale}}.' },
          { text: "Donc {{rouge:direction}} = {{turquoise:n}} + u, sans la ramener à la longueur 1 : le {{rouge:rayon}} n'en a pas besoin." },
        ],
        example: 'pixel (16, 4), sample 0 : {{rouge:direction}}_0 = [0.4525, 1.579, −4], la sphère, {{lime:t}} = 1.387\n\n{{rose:P}} = {{or:œil}} + {{lime:t}} · {{rouge:direction}}_0 = [0.6277, 2.19, −5.549]\n\n{{turquoise:n}} = ({{rose:P}} − {{violet:centre}}) × (1 / 5) = [0.1255, 0.438, 0.8902]\n\nrandom_unit_vector : un tirage rejeté (p · p = 1.346), le suivant gardé : u = [0.1179, −0.9028, −0.4135]\n\n{{rouge:direction}}_1 = {{turquoise:n}} + u = [0.2434, −0.4649, 0.4767] : pas de longueur 1, et c\'est voulu\n\n{{rouge:rebond}}_1 part de {{rose:P}} et touche le sol : {{lime:t}}_1 = 15.64\n\n{{rouge:rebond}}_2 ne touche rien : fond = [0.5057, 0.7034, 1]\n\ncolor_0 = 0.5 × 0.5 × fond = [0.1264, 0.1759, 0.25]\n\nsans le seuil, le même sample retouchait le sol deux fois ({{lime:t}} = 1.197e−13 puis 6.545e−14) : quatre rebonds au lieu de deux, et le quart de la lumière — [0.03846, 0.04808, 0.0625]\n\npixel_color = moyenne des 16 samples = [0.2821, 0.3443, 0.4375]\n\n√pixel_color = [0.5311, 0.5867, 0.6614], octets 135 150 169 (sans la correction : 72 88 112)',
      },
      params: {
        spp: 'Rayons par pixel (samples)',
        depth: 'Profondeur max (rebonds)',
        width: 'Largeur de l’image (pixels)',
        tmin: 'Ignorer les touches trop proches (t_min)',
        cosine: 'Rebond en cosinus (Lambert)',
        gamma: 'Correction gamma',
        rays: 'Rayons affichés (% des pixels)',
        rayAngle: 'Angle du rayon en coupe (°)',
      },
    },
    en: {
      title: 'Acne, Lambert, gamma',
      ideas: [
        '**A bounce can hit again the surface it just left.** The {{rose:hit point}} is computed {{flottants:in floating point}}, and every operation rounds: it lands a hair above or below the surface, and below it the new {{rouge:ray}} finds the surface right away. These spurious hits blacken the image in dots: that is {{terme:shadow acne}}, removed by ignoring hits too close to the start.',
        '**The {{terme:Lambert}} bounce: directions gather around the {{turquoise:normal}}.** Instead of drawing anywhere in the hemisphere, a random direction is added to the {{turquoise:normal}}: the lobe becomes a cosine, the shape of every matte surface. Shadows soften and the grey looks right.',
        '**The image is computed in light, the screen expects something else.** The numbers of the render are linear: twice the light, twice the value. The screen expects encoded values, and without the conversion the image looks far darker than it is: that is the {{terme:linear workflow}}.',
      ],
      cases: [
        { title: 'The bounce that hits its own surface', text: 'The same sample, with and without the threshold: a hit at a tiny {{lime:t}} cuts the chain and steals the light of the pixel.', worked: 'acne' },
        { title: 'The bounce direction, in cosine', worked: 'cosine' },
        { title: 'From linear to the screen', text: 'The colour of the pixel is ready; it remains to encode it for the screen.', worked: 'gamma' },
      ],
      code: 'Three changes to the code of step 6. `t_min` is passed to `hit_sphere`: hits too close to the start are ignored. `random_on_cosine` replaces `random_on_hemisphere`: the bounce direction is the {{turquoise:normal}} plus a random unit vector. And `linear_to_gamma` encodes each component just before writing the file: the image stays linear in memory.{{livre:The book fixes acne in chapter 9.3, moves to Lambert in 9.4 and adds gamma in 9.5; it also switches to writing bytes with 256 × clamp(x, 0, 0.999) instead of 255.999 × x.}}',
      render:
        'The render of step 6, with the three corrections ticked. Untick them one by one to see what each brings: without the threshold, the black dots of acne come back; without Lambert, shadows harden and the grain of the image changes; without gamma, everything darkens at once. The four buttons “step 6”, “+ threshold”, “+ Lambert”, “+ gamma” replay the progression of the chapter.{{livre:Images 9, 11 and 13 of chapter 9: acne fixed, the Lambertian sphere, then the same with gamma.}}',
      backstage:
        'The same view as in step 6: the scene in 3D, the camera {{rouge:rays}} in the colour their first sample brings back, the paths of the clicked pixel, and the section in the camera’s vertical plane.\n\nUntick the threshold and look at the section: the readout counts the acne bounces, those hits at a tiny {{lime:t}} that cut the walk short. Tick it again and they vanish, and the path goes further, often all the way to the {{ciel:sky}}.',
      bridge:
        'The threshold is called the ray bias or shadow bias in production renderers; too large, it detaches contact shadows, too small, acne comes back. The cosine bounce is OSL’s `diffuse(N)` closure and MaterialX’s diffuse BSDF: they too sample in cosine, the reference for matte surfaces. Gamma does not belong to rendering: the image is kept linear in the EXR and a display transform (sRGB, ACES) is applied at display time. The correspondences are kept up to date in docs/materials.md in the repository.',
      formulaSection: {
        expr: 'hit kept if {{lime:t}} > t_min   {{rouge:bounce}} = ({{rose:P}}, random_on_cosine({{turquoise:n}}))   random_on_cosine({{turquoise:n}}) = {{turquoise:n}} + random_unit_vector()   byte = int(256 · clamp(√colour, 0, 0.999))',
        read: 'Three corrections, one per chapter: hits too close to the start are ignored, the bounce direction is drawn around the {{turquoise:normal}}, and the colour is encoded just before being displayed.',
        terms: [
          { sym: 't_min', name: 'the hit threshold', text: '0.001 here as in the book. Below it, the hit is not a real contact: it is the surface we just left, found again because of {{flottants:floating point rounding}}.' },
          { sym: 'random_on_cosine({{turquoise:n}})', name: 'the bounce direction', text: 'The {{turquoise:normal}} plus a random unit vector. The sum is not of length 1, and that is fine: only its direction matters.' },
          { sym: '√colour', name: 'the encoded colour', text: 'The square root of each component: the book’s gamma 2. It brightens dark values, which the screen then darkens back.' },
          { sym: 'clamp(x, 0, 0.999)', name: 'the value brought into range', text: 'A byte does not go beyond 1; 0.999 keeps the result below 256.' },
          { sym: 'byte', name: 'the number written in the image', text: '0 to 255 per channel, as in the PPM file of step 1.' },
        ],
        ops: [
          { op: 'random_on_cosine' },
          { op: 'linear_to_gamma', sym: '√colour' },
          { op: 'clamp', sym: 'clamp(x, 0, 0.999)' },
        ],
        derivation: [
          { text: 'We look for a bounce direction that favours the {{turquoise:normal}}: a matte surface sends back more light upwards than sideways.' },
          { text: 'Take the sphere of radius 1 resting on the surface, tangent at {{rose:P}}: its {{violet:centre}} is at {{rose:P}} + {{turquoise:n}}.' },
          { text: 'Draw a random point on that sphere: seen from {{rose:P}}, that point is at {{turquoise:n}} + u, where u = random_unit_vector().' },
          { text: 'The points of that sphere have no preferred direction, but seen from {{rose:P}} they gather on the side of the {{turquoise:normal}}: the density of directions follows the cosine of the angle to the {{turquoise:normal}}.' },
          { text: 'So {{rouge:direction}} = {{turquoise:n}} + u, without bringing it back to length 1: the {{rouge:ray}} does not need that.' },
        ],
        example: 'pixel (16, 4), sample 0: {{rouge:direction}}_0 = [0.4525, 1.579, −4], the sphere, {{lime:t}} = 1.387\n\n{{rose:P}} = {{or:eye}} + {{lime:t}} · {{rouge:direction}}_0 = [0.6277, 2.19, −5.549]\n\n{{turquoise:n}} = ({{rose:P}} − {{violet:centre}}) × (1 / 5) = [0.1255, 0.438, 0.8902]\n\nrandom_unit_vector: one draw rejected (p · p = 1.346), the next one kept: u = [0.1179, −0.9028, −0.4135]\n\n{{rouge:direction}}_1 = {{turquoise:n}} + u = [0.2434, −0.4649, 0.4767]: not of length 1, and that is on purpose\n\n{{rouge:bounce}}_1 leaves {{rose:P}} and hits the ground: {{lime:t}}_1 = 15.64\n\n{{rouge:bounce}}_2 hits nothing: background = [0.5057, 0.7034, 1]\n\ncolor_0 = 0.5 × 0.5 × background = [0.1264, 0.1759, 0.25]\n\nwithout the threshold, the same sample hit the ground again twice ({{lime:t}} = 1.197e−13 then 6.545e−14): four bounces instead of two, and a quarter of the light — [0.03846, 0.04808, 0.0625]\n\npixel_color = mean of the 16 samples = [0.2821, 0.3443, 0.4375]\n\n√pixel_color = [0.5311, 0.5867, 0.6614], bytes 135 150 169 (without the correction: 72 88 112)',
      },
      params: {
        spp: 'Rays per pixel (samples)',
        depth: 'Max depth (bounces)',
        width: 'Image width (pixels)',
        tmin: 'Ignore hits too close (t_min)',
        cosine: 'Cosine bounce (Lambert)',
        gamma: 'Gamma correction',
        rays: 'Rays shown (% of pixels)',
        rayAngle: 'Section ray angle (°)',
      },
    },
  },
};
