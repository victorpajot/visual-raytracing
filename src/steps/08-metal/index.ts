/**
 * Étape 8 — Métal (chapitre 10) : la première surface dont la direction de sortie est CALCULÉE et non
 * tirée au hasard. La scène de l'étape 7 (sphère mate + sol) reçoit deux sphères de métal, à gauche et
 * à droite, comme le livre au 10.4 : un miroir gris et un métal doré dont le fuzz est réglable (10.5).
 */
import { sphere, type Scene } from '../../engine/scene';
import type { StepModule } from '../types';
import python from '../../../python/etapes/08_metal.py?raw';
import { FOCAL_LENGTH, SENSOR_HEIGHT, SENSOR_WIDTH } from '../../app/figures/rayPixel';
import { SPHERE_RADIUS, SPHERE_Z } from '../../app/figures/sphereHit';
import { GROUND_CENTER, GROUND_RADIUS } from '../../app/figures/normals';
import { T_MIN } from '../07-lambert/index';

/** Les deux sphères de métal : même rayon que celle du centre, posées de part et d'autre, et qui la touchent exactement, comme les trois sphères du chapitre 10.4. */
export const METAL_X = 10;
export const MIRROR_CENTER: [number, number, number] = [-METAL_X, 0, SPHERE_Z];
export const GOLD_CENTER: [number, number, number] = [METAL_X, 0, SPHERE_Z];
/** Les albedos du livre (chapitre 10.4) : un miroir un peu sale, un métal doré. */
export const MIRROR_ALBEDO: [number, number, number] = [0.8, 0.8, 0.8];
export const GOLD_ALBEDO: [number, number, number] = [0.8, 0.6, 0.2];
/** Le fuzz du miroir de gauche reste à zéro : c'est lui qui montre le reflet net. */
export const MIRROR_FUZZ = 0;

export const step: StepModule = {
  id: 'metal',
  order: 108,
  book: { volume: 1, chapter: 10, version: '4.0.2', anchor: 'metal' },
  params: [
    { id: 'spp', kind: 'range', min: 1, max: 256, step: 1, default: 16, scale: 'log', primary: true },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 10 },
    { id: 'width', kind: 'range', min: 1, max: 400, step: 1, default: 400, scale: 'log' },
    // Le fuzz de la sphère de droite (chapitre 10.5) ; celle de gauche reste un miroir net, pour comparer.
    { id: 'fuzz', kind: 'range', min: 0, max: 1, step: 0.05, default: 0.3 },
    { id: 'rays', kind: 'range', min: 0, max: 100, step: 1, default: 8, tabs: ['backstage'] },
    { id: 'rayAngle', kind: 'range', min: -45, max: 45, step: 0.5, default: -12, tabs: ['backstage'] },
  ],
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
      tMin: T_MIN,
      integrator: 'path',
      jitter: true,
      gamma: true,
      diffuse: 'lambert',
    },
    materials: {
      '/World/Looks/grey': { type: 'lambertian', albedo: [0.5, 0.5, 0.5] },
      '/World/Looks/mirror': { type: 'metal', albedo: MIRROR_ALBEDO, fuzz: MIRROR_FUZZ },
      '/World/Looks/gold': { type: 'metal', albedo: GOLD_ALBEDO, fuzz: Number(v.fuzz) },
    },
    prims: [
      sphere('/World/sphere', [0, 0, SPHERE_Z], SPHERE_RADIUS, '/World/Looks/grey'),
      sphere('/World/ground', GROUND_CENTER, GROUND_RADIUS, '/World/Looks/grey'),
      sphere('/World/mirror', MIRROR_CENTER, SPHERE_RADIUS, '/World/Looks/mirror'),
      sphere('/World/gold', GOLD_CENTER, SPHERE_RADIUS, '/World/Looks/gold'),
    ],
  }),
  resolution: 'scene',
  // L'extrait Python garde une petite image : quatre sphères et des rebonds, il doit rester rapide.
  pythonValues: { width: 32 },
  bookValues: { width: 400, spp: 100, depth: 50, fuzz: 0.3 },
  presets: [
    { label: { fr: 'miroir parfait', en: 'perfect mirror' }, values: { fuzz: 0 } },
    { label: 'fuzz 0.3', values: { fuzz: 0.3 } },
    { label: 'fuzz 1', values: { fuzz: 1 } },
    { label: '1 sample', values: { spp: 1 } },
    { label: '16 samples', values: { spp: 16 } },
    { label: '64 samples', values: { spp: 64 } },
    { label: '32 × 16', values: { width: 32 } },
    { label: '64 × 32', values: { width: 64 } },
  ],
  backstage: '3d',
  backstageExtra: 'section2d',
  backstageLayers: { bounces: true, sky: true },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), sectionRayAngle: Number(v.rayAngle) }),
  requires: ['diffuse', 'metal'],
  python: { file: 'python/etapes/08_metal.py', source: python },
  ideaFigures: { 0: 'metalLight', 1: 'mirrorBounce', 2: 'reflectVector', 3: 'lobeMetal' },
  texts: {
    fr: {
      title: 'Métal',
      ideas: [
        "**La lumière ne pénètre pas en profondeur dans un métal : elle est renvoyée dès la surface.** Dans une matière mate, une grande partie de la lumière entre, est déviée de grain en grain, puis ressort dans n'importe quelle direction : c'est ce que le rebond au hasard imitait. Un métal est rempli {{terme:d'électrons libres}} qui renvoient presque toute la lumière, et le peu qui passe est absorbé aussitôt, sans jamais ressortir.",
        "**Il ne reste que le reflet : une seule direction, qui se calcule.** Rien ne ressort de la matière, donc un métal n'a pas de diffus et il n'y a plus rien à tirer au hasard. Si sa surface est parfaitement lisse, c'est un {{terme:miroir}} : le {{rouge:rayon}} repart avec le même angle par rapport à la {{turquoise:normale}}, de l'autre côté.",
        "**La formule retire au {{rouge:rayon}} deux fois sa part le long de la {{turquoise:normale}}.** Ce qui fonçait vers la surface repart dans l'autre sens, ce qui glissait le long de la surface ne bouge pas. Une soustraction et un produit scalaire suffisent.",
        "**Le {{terme:fuzz}} brouille cette direction, et le reflet devient flou.** Un métal dépoli renvoie toujours la lumière dès la surface, mais cette surface est faite de reliefs microscopiques, et chacun la renvoie de son côté. Le fuzz imite ce désordre : le {{rouge:rayon}} part quelque part dans une petite sphère autour du reflet, et plus elle est grosse, plus le métal paraît dépoli.",
      ],
      cases: [
        { title: 'Le rebond miroir', text: 'Le {{rouge:rayon}} du pixel choisi touche une sphère de métal : sa direction de sortie se calcule en trois opérations, sans aucun tirage.', worked: 'mirror' },
        { title: 'Le fuzz, tirage par tirage', text: "La même direction, brouillée : chaque sample part un peu ailleurs, et certains repartent sous la surface.", worked: 'fuzz' },
      ],
      code: "Le code de l'étape 7, plus un matériau par sphère. `reflect` calcule la direction de sortie, `random_on_mirror` la brouille, et `scatter` choisit selon le matériau : mate (Lambert) ou métal. La couleur rapportée est multipliée canal par canal par l'albedo, donc un métal doré teinte ce qu'il reflète.{{livre:Le livre introduit au chapitre 10 une classe `material` abstraite ; ici, un matériau est un simple tuple, pour garder l'extrait court.}}",
      render:
        "Deux sphères de métal encadrent la sphère mate : à gauche un miroir net, à droite un métal doré dont tu règles le fuzz. Monte le fuzz et regarde le reflet se brouiller, puis se salir : au-delà de 0,5, beaucoup de rayons repartent sous la surface et sont absorbés, la sphère s'assombrit.{{livre:Images 14 et 15 du chapitre 10 : les sphères de métal, puis les mêmes avec un reflet flou.}}",
      backstage:
        "La même vue qu'aux étapes 6 et 7. Clique un pixel sur une sphère de métal : son chemin repart en ligne droite, sans dispersion, et rebondit souvent plusieurs fois entre les sphères avant d'atteindre le {{ciel:ciel}}.\n\nMonte le fuzz et les chemins du métal doré se mettent à diverger. La direction est de nouveau tirée au hasard, mais pour une autre raison que sur la sphère mate : ici on imite le relief de la surface, pas un passage dans la matière.\n\nLa coupe, en bas, passe par le plan vertical de la caméra : les deux sphères de métal sont de part et d'autre, elle ne les traverse pas et ne les dessine donc pas. Un rebond qui part vers elles sort du plan et passe en pointillé ; c'est la vue 3D qui le montre en entier.",
      bridge:
        "En production, le fuzz s'appelle la rugosité (roughness), mais la ressemblance s'arrête là : un moteur moderne ne tire pas dans une petite sphère, il échantillonne une distribution de microfacettes (GGX), ce qui donne ce reflet qui s'étire sur les bords. Un métal y est décrit par un albedo et une rugosité, parfois par ses indices n et k. En OSL, c'est la closure `reflection(N)` pour le miroir et `microfacet(\"ggx\", …)` pour un métal rugueux ; en MaterialX, `standard_surface` avec `metalness` à 1, qui coupe le diffus, et `specular_roughness`. Les correspondances sont tenues à jour dans docs/materials.md du dépôt.",
      formulaSection: {
        expr: 'reflect({{rouge:direction}}, {{turquoise:n}}) = {{rouge:direction}} − 2 · ({{rouge:direction}} · {{turquoise:n}}) · {{turquoise:n}}   {{rouge:rebond}} = ({{rose:P}}, unit(reflect) + fuzz · random_unit_vector())   couleur = albedo × couleur rapportée',
        read: "La direction de sortie est calculée à partir de celle d'arrivée, brouillée par le fuzz, et la couleur du métal teinte ce qu'il reflète.",
        terms: [
          { sym: '{{rouge:direction}} · {{turquoise:n}}', name: 'la part le long de la normale', text: "Négative : le {{rouge:rayon}} arrive vers la surface. C'est cette part qu'il faut retourner." },
          { sym: 'reflect', name: 'la direction du reflet', text: 'La direction de sortie, exacte : même angle avec la {{turquoise:normale}}, de l’autre côté.' },
          { sym: 'fuzz', name: 'le flou du reflet', text: 'Le rayon de la petite sphère où l’on tire la direction finale. 0 : un miroir. 1 : la sphère est aussi grosse que le vecteur.' },
          { sym: 'albedo', name: 'la couleur du métal', text: "La part de lumière renvoyée, canal par canal. Sans diffus, la couleur d'un métal est celle de son reflet : l'or absorbe une part du bleu, donc tout ce qu'il reflète jaunit." },
        ],
        ops: [{ op: 'reflect' }, { op: 'dot', sym: '{{rouge:direction}} · {{turquoise:n}}' }],
        derivation: [
          { text: 'On cherche la direction qui sort du miroir : celle qui fait avec la {{turquoise:normale}} le même angle que celle qui arrive, de l’autre côté.' },
          { text: 'Découpons le {{rouge:rayon}} qui arrive en deux morceaux : une part le long de la {{turquoise:normale}}, une part le long de la surface.' },
          { text: 'La part le long de la {{turquoise:normale}} vaut ({{rouge:direction}} · {{turquoise:n}}) · {{turquoise:n}}, puisque {{turquoise:n}} est de longueur 1.' },
          { text: 'Au reflet, la part le long de la surface ne change pas, et celle le long de la {{turquoise:normale}} change de signe.' },
          { text: 'Changer son signe, c’est la retirer deux fois : reflect = {{rouge:direction}} − 2 · ({{rouge:direction}} · {{turquoise:n}}) · {{turquoise:n}}.' },
        ],
        example:
          "pixel (270, 76), sample 0 : {{rouge:direction}} = [2.814, 0.9444, −4], le métal doré, {{lime:t}} = 2.047\n\n{{rose:P}} = {{or:œil}} + {{lime:t}} · {{rouge:direction}} = [5.76, 1.933, −8.187]\n\n{{turquoise:n}} = ({{rose:P}} − {{violet:centre}}) × (1 / 5) = [−0.848, 0.3866, 0.3625]\n\n{{rouge:direction}} · {{turquoise:n}} = −3.471 : négatif, le rayon fonce vers la surface\n\n2 · ({{rouge:direction}} · {{turquoise:n}}) · {{turquoise:n}} = [5.888, −2.684, −2.517]\n\nreflect = {{rouge:direction}} − 2 · ({{rouge:direction}} · {{turquoise:n}}) · {{turquoise:n}} = [−3.073, 3.628, −1.483]\n\nunit(reflect) = [−0.617, 0.7284, −0.2978] : la direction de sortie, et la seule, tant que le fuzz vaut 0\n\nu = random_unit_vector() = [−0.8844, −0.2594, −0.3879], fuzz = 0.3\n\n{{rouge:direction}}_1 = unit(reflect) + fuzz · u = [−0.8824, 0.6506, −0.4141], et {{rouge:direction}}_1 · {{turquoise:n}} = 0.8496 > 0 : le rayon repart au-dessus de la surface\n\n{{rouge:rebond}}_1 touche la sphère mate ({{lime:t}}_1 = 3.152), le suivant ne touche rien : fond = [0.6337, 0.7802, 1]\n\ncolor_0 = albedo × 0.5 × fond = [0.2535, 0.2341, 0.1] : le doré a mangé le bleu\n\npixel_color = moyenne des 16 samples = [0.4089, 0.4015, 0.1813] ; à ce fuzz, aucun sample ne repart sous la surface",
      },
      params: {
        spp: 'Rayons par pixel (samples)',
        depth: 'Profondeur max (rebonds)',
        width: 'Largeur de l’image (pixels)',
        fuzz: 'Flou du reflet (fuzz, sphère de droite)',
        rays: 'Rayons affichés (% des pixels)',
        rayAngle: 'Angle du rayon en coupe (°)',
      },
    },
    en: {
      title: 'Metal',
      ideas: [
        '**Light does not travel deep into a metal: it is sent back right at the surface.** In a matte material, much of the light goes in, is deflected from grain to grain, then comes back out in any direction: that is what the random bounce was imitating. A metal is full of {{terme:free electrons}} that send almost all the light back, and the little that gets through is absorbed at once, never to come out again.',
        '**Only the reflection is left: a single direction, which can be computed.** Nothing comes back out of the material, so a metal has no diffuse and there is nothing left to draw at random. If its surface is perfectly smooth, it is a {{terme:mirror}}: the {{rouge:ray}} leaves at the same angle to the {{turquoise:normal}}, on the other side.',
        '**The formula subtracts from the {{rouge:ray}} twice its part along the {{turquoise:normal}}.** What was heading into the surface leaves the other way, what was sliding along the surface does not move. One subtraction and one dot product are enough.',
        '**{{terme:Fuzz}} blurs that direction, and the reflection turns soft.** A frosted metal still sends light back right at the surface, but that surface is made of microscopic bumps, and each one sends it its own way. Fuzz imitates that disorder: the {{rouge:ray}} leaves somewhere inside a small sphere around the reflection, and the bigger that sphere, the more frosted the metal looks.',
      ],
      cases: [
        { title: 'The mirror bounce', text: 'The {{rouge:ray}} of the chosen pixel hits a metal sphere: its outgoing direction takes three operations, with no draw at all.', worked: 'mirror' },
        { title: 'Fuzz, draw by draw', text: 'The same direction, blurred: every sample leaves slightly elsewhere, and some leave below the surface.', worked: 'fuzz' },
      ],
      code: 'The code of step 7, plus one material per sphere. `reflect` computes the outgoing direction, `random_on_mirror` blurs it, and `scatter` chooses according to the material: matte (Lambert) or metal. The colour brought back is multiplied channel by channel by the albedo, so a golden metal tints what it reflects.{{livre:The book introduces an abstract `material` class in chapter 10; here a material is a plain tuple, to keep the snippet short.}}',
      render:
        'Two metal spheres frame the matte one: on the left a clean mirror, on the right a golden metal whose fuzz you control. Raise the fuzz and watch the reflection blur, then dirty: past 0.5, many rays leave below the surface and are absorbed, and the sphere darkens.{{livre:Images 14 and 15 of chapter 10: the metal spheres, then the same with a fuzzy reflection.}}',
      backstage:
        'The same view as in steps 6 and 7. Click a pixel on a metal sphere: its path leaves in a straight line, with no spread, and often bounces several times between the spheres before reaching the {{ciel:sky}}.\n\nRaise the fuzz and the paths of the golden metal start to diverge. The direction is drawn at random again, but for another reason than on the matte sphere: here it imitates the relief of the surface, not a trip through the material.\n\nThe section at the bottom lies in the vertical plane of the camera: the two metal spheres sit on either side of it, so the plane does not cut them and does not draw them. A bounce heading their way leaves the plane and turns dashed; the 3D view above is where you see it whole.',
      bridge:
        'In production, fuzz is called roughness, but the resemblance stops there: a modern renderer does not draw inside a small sphere, it samples a microfacet distribution (GGX), which gives that reflection stretched at grazing angles. A metal there is described by an albedo and a roughness, sometimes by its n and k indices. In OSL it is the `reflection(N)` closure for a mirror and `microfacet("ggx", …)` for a rough metal; in MaterialX, `standard_surface` with `metalness` at 1, which switches the diffuse off, and `specular_roughness`. The correspondences are kept up to date in docs/materials.md in the repository.',
      formulaSection: {
        expr: 'reflect({{rouge:direction}}, {{turquoise:n}}) = {{rouge:direction}} − 2 · ({{rouge:direction}} · {{turquoise:n}}) · {{turquoise:n}}   {{rouge:bounce}} = ({{rose:P}}, unit(reflect) + fuzz · random_unit_vector())   colour = albedo × colour brought back',
        read: 'The outgoing direction is computed from the incoming one, blurred by fuzz, and the colour of the metal tints what it reflects.',
        terms: [
          { sym: '{{rouge:direction}} · {{turquoise:n}}', name: 'the part along the normal', text: 'Negative: the {{rouge:ray}} arrives towards the surface. That is the part to flip.' },
          { sym: 'reflect', name: 'the reflected direction', text: 'The outgoing direction, exactly: same angle with the {{turquoise:normal}}, on the other side.' },
          { sym: 'fuzz', name: 'the blur of the reflection', text: 'The radius of the small sphere where the final direction is drawn. 0: a mirror. 1: the sphere is as big as the vector.' },
          { sym: 'albedo', name: 'the colour of the metal', text: 'The share of light sent back, channel by channel. With no diffuse, the colour of a metal is that of its reflection: gold absorbs part of the blue, so everything it reflects turns yellow.' },
        ],
        ops: [{ op: 'reflect' }, { op: 'dot', sym: '{{rouge:direction}} · {{turquoise:n}}' }],
        derivation: [
          { text: 'We look for the direction leaving the mirror: the one making with the {{turquoise:normal}} the same angle as the incoming one, on the other side.' },
          { text: 'Split the incoming {{rouge:ray}} into two pieces: a part along the {{turquoise:normal}}, a part along the surface.' },
          { text: 'The part along the {{turquoise:normal}} is ({{rouge:direction}} · {{turquoise:n}}) · {{turquoise:n}}, since {{turquoise:n}} has length 1.' },
          { text: 'On reflection, the part along the surface does not change, and the part along the {{turquoise:normal}} changes sign.' },
          { text: 'Changing its sign means subtracting it twice: reflect = {{rouge:direction}} − 2 · ({{rouge:direction}} · {{turquoise:n}}) · {{turquoise:n}}.' },
        ],
        example:
          "pixel (270, 76), sample 0: {{rouge:direction}} = [2.814, 0.9444, −4], the golden metal, {{lime:t}} = 2.047\n\n{{rose:P}} = {{or:eye}} + {{lime:t}} · {{rouge:direction}} = [5.76, 1.933, −8.187]\n\n{{turquoise:n}} = ({{rose:P}} − {{violet:centre}}) × (1 / 5) = [−0.848, 0.3866, 0.3625]\n\n{{rouge:direction}} · {{turquoise:n}} = −3.471: negative, the ray heads into the surface\n\n2 · ({{rouge:direction}} · {{turquoise:n}}) · {{turquoise:n}} = [5.888, −2.684, −2.517]\n\nreflect = {{rouge:direction}} − 2 · ({{rouge:direction}} · {{turquoise:n}}) · {{turquoise:n}} = [−3.073, 3.628, −1.483]\n\nunit(reflect) = [−0.617, 0.7284, −0.2978]: the outgoing direction, and the only one, as long as fuzz is 0\n\nu = random_unit_vector() = [−0.8844, −0.2594, −0.3879], fuzz = 0.3\n\n{{rouge:direction}}_1 = unit(reflect) + fuzz · u = [−0.8824, 0.6506, −0.4141], and {{rouge:direction}}_1 · {{turquoise:n}} = 0.8496 > 0: the ray leaves above the surface\n\n{{rouge:bounce}}_1 hits the matte sphere ({{lime:t}}_1 = 3.152), the next one hits nothing: background = [0.6337, 0.7802, 1]\n\ncolor_0 = albedo × 0.5 × background = [0.2535, 0.2341, 0.1]: the gold has eaten the blue\n\npixel_color = mean of the 16 samples = [0.4089, 0.4015, 0.1813]; at this fuzz, no sample leaves below the surface",
      },
      params: {
        spp: 'Rays per pixel (samples)',
        depth: 'Max depth (bounces)',
        width: 'Image width (pixels)',
        fuzz: 'Reflection blur (fuzz, right sphere)',
        rays: 'Rays shown (% of pixels)',
        rayAngle: 'Section ray angle (°)',
      },
    },
  },
};
