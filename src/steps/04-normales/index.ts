/** Étape 4 — Normales et deux sphères (chapitres 6 et 7). */
import { sphere, type Scene } from '../../engine/scene';
import type { StepModule } from '../types';
import python from '../../../python/etapes/04_normales.py?raw';
import { FOCAL_LENGTH, SENSOR_HEIGHT, SENSOR_WIDTH } from '../../app/figures/rayPixel';
import { SPHERE_RADIUS, SPHERE_Z } from '../../app/figures/sphereHit';
import { GROUND_CENTER, GROUND_RADIUS } from '../../app/figures/normals';

export const step: StepModule = {
  id: 'normales',
  order: 104,
  book: { volume: 1, chapter: 6, chapterTo: 7, version: '4.0.2', anchor: 'surfacenormalsandmultipleobjects' },
  params: [
    { id: 'sphereZ', kind: 'range', min: -20, max: 15, step: 0.5, default: SPHERE_Z, primary: true },
    { id: 'sphereY', kind: 'range', min: -6, max: 6, step: 0.5, default: 0 },
    { id: 'width', kind: 'range', min: 1, max: 400, step: 1, default: 32, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 100, step: 1, default: 25, tabs: ['backstage'] },
    { id: 'rayAngle', kind: 'range', min: -45, max: 45, step: 0.5, default: -15, tabs: ['backstage'] },
  ],
  // La caméra et la sphère de l'étape 3, plus le sol du livre à la même échelle : une sphère de
  // rayon 1000 posée juste sous la première (le livre : 100, sous une sphère de 0,5). Chapitre 6 :
  // on ne garde que les intersections devant l'œil (t > 0), et chaque pixel est peint avec la normale.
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
    render: { samplesPerPixel: 1, maxDepth: 1, seed: 0, tMin: 0, integrator: 'normals', jitter: false, gamma: false },
    materials: { '/World/Looks/grey': { type: 'lambertian', albedo: [0.5, 0.5, 0.5] } },
    prims: [
      sphere('/World/sphere', [0, Number(v.sphereY), Number(v.sphereZ)], SPHERE_RADIUS, '/World/Looks/grey'),
      sphere('/World/ground', GROUND_CENTER, GROUND_RADIUS, '/World/Looks/grey'),
    ],
  }),
  resolution: 'scene',
  bookValues: { width: 400 },
  presets: [
    { label: '1 px', values: { width: 1 } },
    { label: '2 × 1', values: { width: 2 } },
    { label: '4 × 2', values: { width: 4 } },
    { label: '8 × 4', values: { width: 8 } },
    { label: '16 × 8', values: { width: 16 } },
    { label: '32 × 16', values: { width: 32 } },
    { label: '64 × 32', values: { width: 64 } },
  ],
  backstage: '3d',
  backstageExtra: 'section2d',
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), sectionRayAngle: Number(v.rayAngle) }),
  requires: [],
  python: { file: 'python/etapes/04_normales.py', source: python },
  ideaFigures: { 0: 'normalBasics', 1: 'normalPaint', 2: 'closestHit' },
  texts: {
    fr: {
      title: 'Normales et deux sphères',
      ideas: [
        "**La {{turquoise:normale}} : le vecteur qui pointe vers l'extérieur au point touché.** Sur une sphère, c'est la direction du {{violet:centre}} vers le point, ramenée à la longueur un. Elle dit de quel côté regarde la surface : tout l'éclairage, plus tard, en dépendra.",
        "**Pour voir une {{turquoise:normale}}, on la peint.** Ses trois composantes peuvent être négatives, or une couleur ne l'est pas : le même fit qu'à l'étape Rayons et caméra les ramène dans la plage d'une couleur. C'est la passe de {{turquoise:normales}}, l'AOV N que l'on sort en EXR.",
        "**Plusieurs objets : le plus proche gagne.** Chaque {{rouge:rayon}} teste tous les objets et garde le plus petit {{lime:t}} positif, devant l'{{or:œil}} : le premier objet rencontré cache les autres. Le sol est une sphère énorme, la même formule sert pour tout.",
      ],
      cases: [
        { title: 'La normale au point touché', worked: 'normalAt' },
        { title: 'Peindre la normale', worked: 'normalPaint' },
        { title: 'Deux sphères : la plus proche gagne', text: "Le sol est une deuxième sphère, énorme. Un {{rouge:rayon}} peut toucher les deux : il faut choisir laquelle on voit.", worked: 'closest' },
      ],
      code:
        "`hit_sphere` rend maintenant {{lime:t}}, le nombre de pas jusqu'au point touché, au lieu de oui ou non, avec l'écriture h = −b/2 ; `normal_at` calcule la {{turquoise:normale}}, `normal_color` la peint. La boucle parcourt la liste `spheres` et garde le plus proche. Les lignes reprises de l'étape 2 (la caméra, le fond) sont repliées.{{livre:Au chapitre 7, le livre range la caméra dans une classe camera : même code, mieux rangé. Ici, les lignes de l'étape 2 restent telles quelles.}}",
      render:
        "Chaque pixel est peint avec la {{turquoise:normale}} du point touché : rose quand elle regarde vers la droite, vert clair vers le haut, bleu clair vers toi. Le sol, vert clair, est le dessus d'une sphère énorme. Pousse la sphère derrière l'{{or:œil}} : cette fois elle disparaît, car on ne garde que {{lime:t}} > 0.{{livre:Image 5 du chapitre 6.}}",
      backstage:
        "En 3D, la caméra, la sphère, le sol (qui dépasse du cadre) et des {{rouge:rayons}} qui s'arrêtent sur le premier objet rencontré, chacun de la couleur de la {{turquoise:normale}} qu'il voit. Coche « Normales (peintes) » pour dessiner la {{turquoise:normale}} à chaque point touché. Clique sur un pixel du rendu pour voir son {{rouge:rayon}} et sa {{turquoise:normale}}.\n\nEn dessous, la coupe dans le plan vertical de la caméra : la sphère, le sol et le {{rouge:rayon}} étudié (réglage « Angle du {{rouge:rayon}} en coupe », dans Réglages en bas), avec {{lime:t}} pour chaque objet, le gagnant et sa {{turquoise:normale}}.",
      formulaSection: {
        expr: 't = (h − √(h² − a·c)) / a   avec   h = {{rouge:d}}·({{violet:C}} − {{or:œil}})   puis   {{rose:P}} = {{or:œil}} + {{lime:t}}·{{rouge:d}}   {{turquoise:n}} = ({{rose:P}} − {{violet:C}}) / {{vert:r}}   couleur = ({{turquoise:n}} + 1) / 2',
        read: "« À combien de pas le {{rouge:rayon}} touche-t-il, et de quel côté regarde la surface ? » Le plus petit {{lime:t}} devant l'{{or:œil}}, le point {{rose:P}}, puis la {{turquoise:normale}} {{turquoise:n}}, peinte en couleur.",
        derivation: [
          { text: "L'équation de l'étape 3, avec ses trois nombres a, b, c. On cherche {{lime:t}}, le nombre de pas jusqu'à la sphère.", math: 'a·{{lime:t}}² + b·{{lime:t}} + c = 0' },
          { text: "On veut isoler {{lime:t}}, mais il apparaît deux fois ({{lime:t}}² et {{lime:t}}). On divise tout par a (a = {{rouge:d}}·{{rouge:d}}, jamais nul) pour que {{lime:t}}² soit seul devant.", math: '{{lime:t}}² + (b/a)·{{lime:t}} + c/a = 0' },
          { text: "On passe c/a de l'autre côté : à gauche, seulement les termes en {{lime:t}}.", math: '{{lime:t}}² + (b/a)·{{lime:t}} = −c/a' },
          { text: "Astuce : {{lime:t}}² + (b/a)·{{lime:t}} ressemble au début du carré ({{lime:t}} + b/(2·a))² = {{lime:t}}² + (b/a)·{{lime:t}} + b²/(4·a²). Il manque b²/(4·a²) : on l'ajoute des deux côtés.", math: '{{lime:t}}² + (b/a)·{{lime:t}} + b²/(4·a²) = b²/(4·a²) − c/a' },
          { text: "À gauche, c'est exactement ce carré : {{lime:t}} n'apparaît plus qu'une fois.", math: '({{lime:t}} + b/(2·a))² = b²/(4·a²) − c/a' },
          { text: "À droite, on met tout sur le même dénominateur 4·a² : c/a = 4·a·c/(4·a²). En haut apparaît b² − 4·a·c, le discriminant de l'étape 3.", math: '({{lime:t}} + b/(2·a))² = (b² − 4·a·c) / (4·a²)' },
          { text: "On prend la racine carrée des deux côtés. Un carré a deux racines, une positive et une négative : d'où le ±. Et √(4·a²) = 2·a.", math: 't + b/(2·a) = ± √(b² − 4·a·c) / (2·a)' },
          { text: "On passe b/(2·a) de l'autre côté : {{lime:t}} est isolé. C'est la formule des solutions d'une équation du second degré.", math: 't = (−b ± √(b² − 4·a·c)) / (2·a)' },
          { text: 'b = −2·{{rouge:d}}·{{orange:oc}} contient un −2 qui va se simplifier. On pose h = {{rouge:d}}·{{orange:oc}}, donc b = −2·h, et on remplace b.', math: 't = (2·h ± √(4·h² − 4·a·c)) / (2·a)' },
          { text: 'Sous la racine, 4 est en facteur : √(4·(h² − a·c)) = 2·√(h² − a·c).', math: 't = (2·h ± 2·√(h² − a·c)) / (2·a)' },
          { text: 'Tout le haut a 2 en facteur, comme le bas : on simplifie par 2.', math: '{{lime:t}} = (h ± √(h² − a·c)) / a' },
          { text: "Deux solutions : l'entrée (le −, le plus petit {{lime:t}}) et la sortie (le +). On garde l'entrée si elle est devant l'{{or:œil}}, {{lime:t}} > 0 ; sinon la sortie, si elle est devant (l'{{or:œil}} est dans la sphère) ; sinon le {{rouge:rayon}} rate.", math: '{{lime:t}} = (h − √(h² − a·c)) / a' },
          { text: "Le point touché, comme à l'étape 2 : {{lime:t}} pas le long du {{rouge:rayon}}.", math: '{{rose:P}} = {{or:œil}} + {{lime:t}}·{{rouge:d}}' },
          { text: "La {{turquoise:normale}} : le vecteur du {{violet:centre}} au point touché. {{rose:P}} est sur la sphère, donc ce vecteur a pour longueur {{vert:r}} ; on le divise par {{vert:r}} pour qu'il ait la longueur 1.", math: '{{turquoise:n}} = ({{rose:P}} − {{violet:C}}) / {{vert:r}}' },
          { text: 'Chaque composante de {{turquoise:n}} est entre −1 et 1 ; on ajoute 1 (entre 0 et 2) et on divise par 2 (entre 0 et 1) : une couleur.', math: 'couleur = ({{turquoise:n}} + 1) / 2' },
        ],
        terms: [
          { sym: 'h', name: 'la moitié de −b', text: "{{rouge:d}}·{{orange:oc}}, avec {{orange:oc}} = {{violet:C}} − {{or:œil}} comme à l'étape 3. Positif si la sphère est devant le {{rouge:rayon}}, négatif si elle est derrière." },
          { sym: 'a, c', name: "les deux autres nombres de l'étape 3", text: 'a = {{rouge:d}}·{{rouge:d}} et c = {{orange:oc}}·{{orange:oc}} − {{vert:r}}². Rien de nouveau.' },
          { sym: '{{lime:t}}', name: "le nombre de pas jusqu'au point touché", text: "Le plus petit des deux, s'il est devant l'{{or:œil}} ({{lime:t}} > 0) : l'entrée dans la sphère." },
          { sym: 'P', name: 'le point touché', text: "Le point du {{rouge:rayon}} à {{lime:t}} pas : {{or:œil}} + {{lime:t}}·{{rouge:d}}, le {{rose:P(t)}} de l'étape 2." },
          { sym: '{{turquoise:n}}', name: 'la {{turquoise:normale}}', text: 'Le vecteur de {{violet:C}} à {{rose:P}}, divisé par {{vert:r}} : longueur 1, vers l’extérieur.' },
          { sym: 'couleur', name: 'la {{turquoise:normale}} peinte', text: 'Chaque composante de {{turquoise:n}} ramenée de −1..1 à 0..1 : x fait le rouge, y le vert, z le bleu.' },
        ],
        ops: [
          { op: 'sqrt', sym: '√(h² − a·c)', text: "Le nombre positif dont le carré vaut h² − a·c ; elle n'existe que si h² − a·c ≥ 0, le discriminant de l'étape 3 divisé par 4, même signe." },
          { op: 'normalize', sym: '({{rose:P}} − {{violet:C}}) / {{vert:r}}', text: 'Chaque composante divisée par {{vert:r}} ; comme {{rose:P}} est sur la sphère, {{rose:P}} − {{violet:C}} a pour longueur {{vert:r}}, donc le résultat a pour longueur 1 (normalize).' },
          { op: 'fit', sym: '({{turquoise:n}} + 1) / 2', text: "On ajoute 1 à chaque composante, puis on divise chacune par 2 : le fit range de l'étape 2, trois fois (numpy le fait d'un coup, c'est le broadcasting)." },
        ],
        example:
          "pixel (16, 11) : {{rouge:d}} = [0.25, −1.75, −4], {{orange:oc}} = [0, 0, −10]\n\na = 19.13, h = 40, c = 75\n\nh² − a·c = 165.6, √ = 12.87\n\n{{lime:t}} = (40 − 12.87) / 19.13 = 1.419 (la sortie serait à 2.764)\n\n{{rose:P}} = [0.3546, −2.483, −5.674]\n\n{{rose:P}} − {{violet:C}} = [0.3546, −2.483, 4.326]\n\n{{turquoise:n}} = [0.07093, −0.4965, 0.8651]\n\ncouleur = [0.5355, 0.2517, 0.9326] : un bleu violacé, la {{turquoise:normale}} regarde surtout vers nous (z) et un peu vers le bas (y négatif).",
      },
      params: {
        sphereZ: 'Position de la sphère (z)',
        sphereY: 'Position de la sphère (y)',
        width: 'Largeur de l’image (pixels)',
        rays: 'Rayons affichés (% des pixels)',
        rayAngle: 'Angle du rayon en coupe (°)',
      },
    },
    en: {
      title: 'Normals and two spheres',
      ideas: [
        '**The {{turquoise:normal}}: the vector that points outwards at the hit point.** On a sphere, it is the direction from the {{violet:centre}} to the point, scaled to length one. It says which way the surface faces: all the lighting, later, will depend on it.',
        '**To see a {{turquoise:normal}}, we paint it.** Its three components can be negative, and a colour cannot: the same fit as in the Rays and camera step brings them into the range of a colour. That is the {{turquoise:normal}} pass, the N AOV we write out in EXR.',
        '**Several objects: the closest wins.** Each {{rouge:ray}} tests every object and keeps the smallest positive {{lime:t}}, ahead of the {{or:eye}}: the first object met hides the others. The ground is a huge sphere, the same formula serves for everything.',
      ],
      cases: [
        { title: 'The normal at the hit point', worked: 'normalAt' },
        { title: 'Painting the normal', worked: 'normalPaint' },
        { title: 'Two spheres: the closest wins', text: 'The ground is a second sphere, a huge one. A {{rouge:ray}} can hit both: we have to choose which one we see.', worked: 'closest' },
      ],
      code:
        '`hit_sphere` now returns {{lime:t}}, the number of steps to the hit point, instead of yes or no, written with h = −b/2; `normal_at` computes the {{turquoise:normal}}, `normal_color` paints it. The loop goes through the `spheres` list and keeps the closest. Lines reused from step 2 (the camera, the background) are folded.{{livre:In chapter 7 the book moves the camera into a camera class: same code, better organised. Here, the lines from step 2 stay as they are.}}',
      render:
        'Each pixel is painted with the {{turquoise:normal}} of the hit point: pink when it faces right, light green when it faces up, light blue when it faces you. The ground, light green, is the top of a huge sphere. Push the sphere behind the {{or:eye}}: this time it disappears, because only {{lime:t}} > 0 is kept.{{livre:Image 5 of chapter 6.}}',
      backstage:
        'In 3D, the camera, the sphere, the ground (which spills out of the frame) and {{rouge:rays}} that stop on the first object they meet, each in the colour of the {{turquoise:normal}} it sees. Tick “Normals (painted)” to draw the {{turquoise:normal}} at every hit point. Click a pixel in the render to see its {{rouge:ray}} and its {{turquoise:normal}}.\n\nBelow, the section in the camera’s vertical plane: the sphere, the ground and the studied {{rouge:ray}} (setting “Section {{rouge:ray}} angle”, in Controls at the bottom), with {{lime:t}} for each object, the winner and its {{turquoise:normal}}.',
      formulaSection: {
        expr: 't = (h − √(h² − a·c)) / a   with   h = {{rouge:d}}·({{violet:C}} − {{or:eye}})   then   {{rose:P}} = {{or:eye}} + {{lime:t}}·{{rouge:d}}   {{turquoise:n}} = ({{rose:P}} − {{violet:C}}) / {{vert:r}}   colour = ({{turquoise:n}} + 1) / 2',
        read: '“How many steps until the {{rouge:ray}} hits, and which way does the surface face?” The smallest {{lime:t}} ahead of the {{or:eye}}, the point {{rose:P}}, then the {{turquoise:normal}} {{turquoise:n}}, painted as a colour.',
        derivation: [
          { text: 'The equation from step 3, with its three numbers a, b, c. We look for {{lime:t}}, the number of steps to the sphere.', math: 'a·{{lime:t}}² + b·{{lime:t}} + c = 0' },
          { text: 'We want to isolate {{lime:t}}, but it appears twice ({{lime:t}}² and {{lime:t}}). Divide everything by a (a = {{rouge:d}}·{{rouge:d}}, never zero) so that {{lime:t}}² stands alone in front.', math: '{{lime:t}}² + (b/a)·{{lime:t}} + c/a = 0' },
          { text: 'Move c/a to the other side: on the left, only the terms in {{lime:t}}.', math: '{{lime:t}}² + (b/a)·{{lime:t}} = −c/a' },
          { text: 'Trick: {{lime:t}}² + (b/a)·{{lime:t}} looks like the start of the square ({{lime:t}} + b/(2·a))² = {{lime:t}}² + (b/a)·{{lime:t}} + b²/(4·a²). b²/(4·a²) is missing: add it to both sides.', math: '{{lime:t}}² + (b/a)·{{lime:t}} + b²/(4·a²) = b²/(4·a²) − c/a' },
          { text: 'On the left, this is exactly that square: {{lime:t}} now appears only once.', math: '({{lime:t}} + b/(2·a))² = b²/(4·a²) − c/a' },
          { text: 'On the right, put everything over the same denominator 4·a²: c/a = 4·a·c/(4·a²). On top appears b² − 4·a·c, the discriminant from step 3.', math: '({{lime:t}} + b/(2·a))² = (b² − 4·a·c) / (4·a²)' },
          { text: 'Take the square root of both sides. A square has two roots, one positive and one negative: hence the ±. And √(4·a²) = 2·a.', math: 't + b/(2·a) = ± √(b² − 4·a·c) / (2·a)' },
          { text: 'Move b/(2·a) to the other side: {{lime:t}} is isolated. This is the formula for the solutions of a quadratic equation.', math: 't = (−b ± √(b² − 4·a·c)) / (2·a)' },
          { text: 'b = −2·{{rouge:d}}·{{orange:oc}} contains a −2 that is about to cancel. Let h = {{rouge:d}}·{{orange:oc}}, so b = −2·h, and replace b.', math: 't = (2·h ± √(4·h² − 4·a·c)) / (2·a)' },
          { text: 'Under the root, 4 is a common factor: √(4·(h² − a·c)) = 2·√(h² − a·c).', math: 't = (2·h ± 2·√(h² − a·c)) / (2·a)' },
          { text: 'The whole top has 2 as a factor, like the bottom: simplify by 2.', math: '{{lime:t}} = (h ± √(h² − a·c)) / a' },
          { text: 'Two solutions: the entry (the −, the smallest {{lime:t}}) and the exit (the +). Keep the entry if it is ahead of the {{or:eye}}, {{lime:t}} > 0; else the exit, if it is ahead (the {{or:eye}} is inside the sphere); else the {{rouge:ray}} misses.', math: '{{lime:t}} = (h − √(h² − a·c)) / a' },
          { text: 'The hit point, as in step 2: {{lime:t}} steps along the {{rouge:ray}}.', math: '{{rose:P}} = {{or:eye}} + {{lime:t}}·{{rouge:d}}' },
          { text: 'The {{turquoise:normal}}: the vector from the {{violet:centre}} to the hit point. {{rose:P}} is on the sphere, so this vector has length {{vert:r}}; divide it by {{vert:r}} so that it has length 1.', math: '{{turquoise:n}} = ({{rose:P}} − {{violet:C}}) / {{vert:r}}' },
          { text: 'Each component of {{turquoise:n}} is between −1 and 1; add 1 (between 0 and 2) and divide by 2 (between 0 and 1): a colour.', math: 'colour = ({{turquoise:n}} + 1) / 2' },
        ],
        terms: [
          { sym: 'h', name: 'half of −b', text: '{{rouge:d}}·{{orange:oc}}, with {{orange:oc}} = {{violet:C}} − {{or:eye}} as in step 3. Positive if the sphere is ahead of the {{rouge:ray}}, negative if it is behind.' },
          { sym: 'a, c', name: 'the two other numbers from step 3', text: 'a = {{rouge:d}}·{{rouge:d}} and c = {{orange:oc}}·{{orange:oc}} − {{vert:r}}². Nothing new.' },
          { sym: '{{lime:t}}', name: 'the number of steps to the hit point', text: 'The smaller of the two, if it is ahead of the {{or:eye}} ({{lime:t}} > 0): the entry into the sphere.' },
          { sym: 'P', name: 'the hit point', text: 'The point of the {{rouge:ray}} at {{lime:t}} steps: {{or:eye}} + {{lime:t}}·{{rouge:d}}, the {{rose:P(t)}} of step 2.' },
          { sym: '{{turquoise:n}}', name: 'the {{turquoise:normal}}', text: 'The vector from {{violet:C}} to {{rose:P}}, divided by {{vert:r}}: length 1, outwards.' },
          { sym: 'colour', name: 'the painted {{turquoise:normal}}', text: 'Each component of {{turquoise:n}} brought from −1..1 to 0..1: x makes red, y green, z blue.' },
        ],
        ops: [
          { op: 'sqrt', sym: '√(h² − a·c)', text: 'The positive number whose square is h² − a·c; it only exists if h² − a·c ≥ 0, the discriminant from step 3 divided by 4, same sign.' },
          { op: 'normalize', sym: '({{rose:P}} − {{violet:C}}) / {{vert:r}}', text: 'Each component divided by {{vert:r}}; since {{rose:P}} is on the sphere, {{rose:P}} − {{violet:C}} has length {{vert:r}}, so the result has length 1 (normalize).' },
          { op: 'fit', sym: '({{turquoise:n}} + 1) / 2', text: 'Add 1 to each component, then divide each by 2: the fit range from step 2, three times (numpy does it at once, that is broadcasting).' },
        ],
        example:
          'pixel (16, 11): {{rouge:d}} = [0.25, −1.75, −4], {{orange:oc}} = [0, 0, −10]\n\na = 19.13, h = 40, c = 75\n\nh² − a·c = 165.6, √ = 12.87\n\n{{lime:t}} = (40 − 12.87) / 19.13 = 1.419 (the exit would be at 2.764)\n\n{{rose:P}} = [0.3546, −2.483, −5.674]\n\n{{rose:P}} − {{violet:C}} = [0.3546, −2.483, 4.326]\n\n{{turquoise:n}} = [0.07093, −0.4965, 0.8651]\n\ncolour = [0.5355, 0.2517, 0.9326]: a purplish blue, the {{turquoise:normal}} mostly faces us (z) and a little downwards (negative y).',
      },
      params: {
        sphereZ: 'Sphere position (z)',
        sphereY: 'Sphere position (y)',
        width: 'Image width (pixels)',
        rays: 'Rays shown (% of pixels)',
        rayAngle: 'Section ray angle (°)',
      },
    },
  },
};
