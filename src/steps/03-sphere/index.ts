/** Étape 3 — Une sphère (chapitre 5). */
import { sphere, type Scene } from '../../engine/scene';
import type { StepModule } from '../types';
import python from '../../../python/etapes/03_sphere.py?raw';
import { FOCAL_LENGTH, SENSOR_HEIGHT, SENSOR_WIDTH } from '../../app/figures/rayPixel';
import { SPHERE_RADIUS } from '../../app/figures/sphereHit';

export const step: StepModule = {
  id: 'sphere',
  order: 103,
  book: { volume: 1, chapter: 5, version: '4.0.2', anchor: 'addingasphere' },
  params: [
    { id: 'sphereZ', kind: 'range', min: -20, max: 15, step: 0.5, default: -10, primary: true },
    { id: 'sphereY', kind: 'range', min: -6, max: 6, step: 0.5, default: 0 },
    { id: 'width', kind: 'range', min: 1, max: 400, step: 1, default: 32, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 100, step: 1, default: 25, tabs: ['backstage'] },
    { id: 'rayAngle', kind: 'range', min: -45, max: 45, step: 0.5, default: 10, tabs: ['backstage'] },
  ],
  // La caméra de l'étape 2, telle quelle : capteur 16 × 8 (1 unité = 1 mm) à la focale 4, soit le
  // champ de vision du livre (90°). L'image 32 × 16 par défaut ; le livre en prend 400 de large.
  // La sphère est plus loin que le capteur : centre à 10 devant l'œil, rayon 5 (le livre : 1 et 0,5,
  // mêmes proportions, donc même image).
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
      samplesPerPixel: 1,
      maxDepth: 1,
      seed: 0,
      // Chapitre 5 : on teste seulement « le rayon coupe-t-il la sphère ? », même derrière l'œil (t < 0).
      tMin: -Infinity,
      integrator: 'flat',
      jitter: false,
      gamma: false,
    },
    materials: { '/World/Looks/red': { type: 'lambertian', albedo: [1, 0, 0] } },
    prims: [sphere('/World/sphere', [0, Number(v.sphereY), Number(v.sphereZ)], SPHERE_RADIUS, '/World/Looks/red')],
  }),
  resolution: 'scene',
  // Petites images (format 2:1, celui du capteur) pour bien voir les pixels qui touchent la sphère.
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
  python: { file: 'python/etapes/03_sphere.py', source: python },
  ideaFigures: { 0: 'sphereBasics', 1: 'rayT', 2: 'sphereHit' },
  texts: {
    fr: {
      title: 'Une sphère',
      ideas: [
        "**Un objet : la sphère.** Un {{violet:centre C}} et un {{vert:rayon r}}, au sens du cercle (les {{rouge:rayons}} lancés depuis la caméra, eux, restent rouges).{{livre:Ici, centre à 10 devant l'œil et rayon 5 ; le livre prend 1 et 0,5 : mêmes proportions, donc même image.}}",
        "**Une seule question par {{rouge:rayon}} : touche-t-il la sphère ?** Un point avance le long du {{rouge:rayon}} avec {{lime:t}} ; il est sur la sphère si sa distance à {{violet:C}} vaut {{vert:r}}.",
        "**Touché ou raté : c'est le discriminant qui le dit.** La question devient une équation du second degré en {{lime:t}}. Son discriminant compte les solutions : négatif, aucune, le {{rouge:rayon}} rate ; nul, une, il frôle ; positif, deux, il entre et ressort.",
      ],
      cases: [{ title: 'Touché ou raté', worked: 'sphereHit' }],
      code:
        "`hit_sphere` traduit la question mot pour mot : trois produits scalaires pour a, b et c, puis le signe du discriminant. La boucle de l'étape 2 gagne un seul `if`. Les lignes reprises de l'étape 2 (la caméra, le fond) sont repliées.",
      render:
        "Le disque rouge, c'est l'ensemble des {{rouge:rayons}} qui touchent. Déplace la sphère, puis pousse-la derrière l'{{or:œil}} : elle apparaît quand même, car ce test ne regarde pas de quel côté de l'{{or:œil}} se trouve la sphère.{{livre:Le correctif, ne garder que t > 0, arrive au chapitre 6.}}",
      backstage:
        "En 3D, la caméra, la sphère et une partie des {{rouge:rayons}} : ceux qui touchent la sphère s'arrêtent sur sa surface et deviennent rouges, les autres filent vers le ciel. Clique sur un pixel du rendu pour voir son {{rouge:rayon}}.\n\nEn dessous, une coupe de la scène dans le plan vertical de la caméra. Change l'angle du {{rouge:rayon}} étudié (réglage « Angle du {{rouge:rayon}} en coupe », dans Réglages en bas) et regarde le discriminant changer de signe quand le {{rouge:rayon}} quitte la sphère.",
      formulaSection: {
        expr: 'a·{{lime:t}}² + b·{{lime:t}} + c = 0   avec   a = {{rouge:d}}·{{rouge:d}}   b = −2 · {{rouge:d}}·({{violet:C}} − {{or:œil}})   c = ({{violet:C}} − {{or:œil}})·({{violet:C}} − {{or:œil}}) − {{vert:r}}²',
        read: "« Pour quelle valeur de {{lime:t}} le point {{rose:P(t)}} du {{rouge:rayon}} est-il exactement à {{vert:r}} du {{violet:centre}} {{violet:C}} ? » Une équation du second degré en {{lime:t}}.",
        derivation: [
          { text: "Un point du {{rouge:rayon}}, comme à l'étape 2. Une seule inconnue, {{lime:t}}, à la puissance 1.", math: '{{rose:P(t)}} = {{or:œil}} + {{lime:t}}·{{rouge:d}}' },
          { text: "On cherche les points du {{rouge:rayon}} qui sont sur la sphère : ceux pour lesquels « {{rose:P(t)}} − {{violet:C}} = {{vert:r}} », la distance du point au {{violet:centre}} vaut le {{vert:rayon}}. Mais {{rose:P(t)}} − {{violet:C}} est un vecteur et {{vert:r}} un nombre : ce qui vaut {{vert:r}}, c'est la longueur du vecteur, √(x² + y² + z²). On élève les deux côtés au carré pour enlever la racine, sans rien perdre (deux longueurs positives sont égales si et seulement si leurs carrés le sont) ; et la longueur au carré, c'est le vecteur multiplié par lui-même, le produit scalaire.", math: '({{rose:P(t)}} − {{violet:C}})·({{rose:P(t)}} − {{violet:C}}) = {{vert:r}}²' },
          { text: "On remplace {{rose:P(t)}} par {{or:œil}} + {{lime:t}}·{{rouge:d}}.", math: '({{lime:t}}·{{rouge:d}} + {{or:œil}} − {{violet:C}})·({{lime:t}}·{{rouge:d}} + {{or:œil}} − {{violet:C}}) = {{vert:r}}²' },
          { text: "Le vecteur {{or:œil}} − {{violet:C}} est l'opposé de {{orange:oc}} = {{violet:C}} − {{or:œil}}, le vecteur de l'{{or:œil}} au {{violet:centre}} : on l'écrit − {{orange:oc}}.", math: '({{lime:t}}·{{rouge:d}} − {{orange:oc}})·({{lime:t}}·{{rouge:d}} − {{orange:oc}}) = {{vert:r}}²' },
          { text: "On développe comme un carré ordinaire, (u − v)² = u² − 2·u·v + v². Chaque facteur contient {{lime:t}}, leur produit contient {{lime:t}} × {{lime:t}} = {{lime:t}}² : voilà le second degré.", math: 't²·({{rouge:d}}·{{rouge:d}}) − 2·{{lime:t}}·({{rouge:d}}·{{orange:oc}}) + {{orange:oc}}·{{orange:oc}} = {{vert:r}}²' },
          { text: 'On range tout à gauche, par puissance de {{lime:t}}. Les trois parenthèses ne contiennent plus que des nombres connus : ce sont a, b et c.', math: '({{rouge:d}}·{{rouge:d}})·{{lime:t}}² + (−2·{{rouge:d}}·{{orange:oc}})·{{lime:t}} + ({{orange:oc}}·{{orange:oc}} − {{vert:r}}²) = 0' },
          { text: "Cohérent avec le dessin : une droite traverse une sphère en deux points au plus, et une équation du second degré a deux solutions au plus." },
        ],
        terms: [
          { sym: '{{or:œil}}', name: 'le point de départ du {{rouge:rayon}}', text: "La position de la caméra, [0, 0, 0] ici, comme à l'étape 2.{{livre:Le livre l'appelle Q.}}" },
          { sym: '{{rouge:d}}', name: 'la {{rouge:direction}} du {{rouge:rayon}}', text: "Le vecteur de l'étape 2 : pixel_center − {{or:œil}}." },
          { sym: '{{violet:C}}', name: 'le {{violet:centre}} de la sphère', text: 'Un point, réglable ici en y et en z.' },
          { sym: '{{vert:r}}', name: 'le {{vert:rayon}} de la sphère', text: 'Sa taille, un nombre : 5 ici.' },
          { sym: '{{lime:t}}', name: 'l’inconnue', text: 'Le nombre de pas le long du {{rouge:rayon}}. S’il existe un {{lime:t}}, le {{rouge:rayon}} touche la sphère ; le plus petit {{lime:t}} positif est le point d’entrée.' },
          { sym: 'a, b, c', name: 'trois nombres', text: 'Les coefficients de l’équation, calculés une fois par {{rouge:rayon}} avec trois produits scalaires. Ce sont les a, b, c du code.' },
        ],
        ops: [
          { op: 'dot', text: 'Même point « · » qu’à l’étape 2, mais un vecteur de chaque côté : deux vecteurs → un seul nombre, x·x′ + y·y′ + z·z′, positif s’ils vont dans le même sens, nul s’ils sont perpendiculaires, négatif s’ils s’opposent.' },
          { op: 'length', sym: 'v·v', text: 'Le produit scalaire d’un vecteur avec lui-même : sa longueur au carré, x² + y² + z².' },
          { op: 'sub', sym: '{{violet:C}} − {{or:œil}}', text: 'Le vecteur de l’{{or:œil}} au {{violet:centre}} de la sphère ({{orange:oc}} dans le code).' },
          { op: 'discriminant', text: 'Négatif : aucune solution, le {{rouge:rayon}} rate la sphère ; nul : il la frôle ; positif : deux solutions, il entre et il ressort.{{livre:Au chapitre 6, le livre allège l’écriture avec h = −b/2 : même signe, mêmes solutions.}}' },
        ],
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
      title: 'A sphere',
      ideas: [
        "**An object: the sphere.** A {{violet:centre C}} and a {{vert:radius r}} (nothing to do with the {{rouge:rays}} cast from the camera, which stay red).{{livre:Here, centre 10 in front of the eye and radius 5; the book takes 1 and 0.5: same proportions, so the same image.}}",
        "**One question per {{rouge:ray}}: does it hit the sphere?** A point moves along the {{rouge:ray}} with {{lime:t}}; it is on the sphere if its distance to {{violet:C}} equals {{vert:r}}.",
        "**Hit or miss: the discriminant tells.** The question becomes a quadratic equation in {{lime:t}}. Its discriminant counts the solutions: negative, none, the {{rouge:ray}} misses; zero, one, it grazes; positive, two, it goes in and comes out.",
      ],
      cases: [{ title: 'Hit or miss', worked: 'sphereHit' }],
      code:
        "`hit_sphere` translates the question word for word: three dot products for a, b and c, then the sign of the discriminant. The loop from step 2 gains a single `if`. Lines reused from step 2 (the camera, the background) are folded.",
      render:
        "The red disc is the set of {{rouge:rays}} that hit. Move the sphere, then push it behind the {{or:eye}}: it still shows up, because this test does not check on which side of the {{or:eye}} the sphere is.{{livre:The fix, keeping only t > 0, comes in chapter 6.}}",
      backstage:
        "In 3D, the camera, the sphere and some of the {{rouge:rays}}: those that hit the sphere stop on its surface and turn red, the others fly off to the sky. Click a pixel in the render to see its {{rouge:ray}}.\n\nBelow, a section of the scene in the camera's vertical plane. Change the angle of the studied {{rouge:ray}} (setting “Section {{rouge:ray}} angle”, in Controls at the bottom) and watch the discriminant change sign when the {{rouge:ray}} leaves the sphere.",
      formulaSection: {
        expr: 'a·{{lime:t}}² + b·{{lime:t}} + c = 0   with   a = {{rouge:d}}·{{rouge:d}}   b = −2 · {{rouge:d}}·({{violet:C}} − {{or:eye}})   c = ({{violet:C}} − {{or:eye}})·({{violet:C}} − {{or:eye}}) − {{vert:r}}²',
        read: '“For which value of {{lime:t}} is the point {{rose:P(t)}} of the {{rouge:ray}} exactly {{vert:r}} away from the {{violet:centre}} {{violet:C}}?” A quadratic equation in {{lime:t}}.',
        derivation: [
          { text: 'A point of the {{rouge:ray}}, as in step 2. A single unknown, {{lime:t}}, to the power 1.', math: '{{rose:P(t)}} = {{or:eye}} + {{lime:t}}·{{rouge:d}}' },
          { text: 'We look for the points of the {{rouge:ray}} that lie on the sphere: those for which “{{rose:P(t)}} − {{violet:C}} = {{vert:r}}”, the distance from the point to the {{violet:centre}} equals the {{vert:radius}}. But {{rose:P(t)}} − {{violet:C}} is a vector and {{vert:r}} a number: what equals {{vert:r}} is the length of the vector, √(x² + y² + z²). We square both sides to remove the root, losing nothing (two positive lengths are equal if and only if their squares are); and the squared length is the vector multiplied by itself, the dot product.', math: '({{rose:P(t)}} − {{violet:C}})·({{rose:P(t)}} − {{violet:C}}) = {{vert:r}}²' },
          { text: 'Replace {{rose:P(t)}} with {{or:eye}} + {{lime:t}}·{{rouge:d}}.', math: '({{lime:t}}·{{rouge:d}} + {{or:eye}} − {{violet:C}})·({{lime:t}}·{{rouge:d}} + {{or:eye}} − {{violet:C}}) = {{vert:r}}²' },
          { text: 'The vector {{or:eye}} − {{violet:C}} is the opposite of {{orange:oc}} = {{violet:C}} − {{or:eye}}, the vector from the {{or:eye}} to the {{violet:centre}}: we write it − {{orange:oc}}.', math: '({{lime:t}}·{{rouge:d}} − {{orange:oc}})·({{lime:t}}·{{rouge:d}} − {{orange:oc}}) = {{vert:r}}²' },
          { text: 'Expand like an ordinary square, (u − v)² = u² − 2·u·v + v². Each factor contains {{lime:t}}, their product contains {{lime:t}} × {{lime:t}} = {{lime:t}}²: there is the second degree.', math: 't²·({{rouge:d}}·{{rouge:d}}) − 2·{{lime:t}}·({{rouge:d}}·{{orange:oc}}) + {{orange:oc}}·{{orange:oc}} = {{vert:r}}²' },
          { text: 'Move everything to the left, by powers of {{lime:t}}. The three brackets only contain known numbers: they are a, b and c.', math: '({{rouge:d}}·{{rouge:d}})·{{lime:t}}² + (−2·{{rouge:d}}·{{orange:oc}})·{{lime:t}} + ({{orange:oc}}·{{orange:oc}} − {{vert:r}}²) = 0' },
          { text: 'Consistent with the drawing: a line crosses a sphere in at most two points, and a quadratic equation has at most two solutions.' },
        ],
        terms: [
          { sym: '{{or:eye}}', name: 'the starting point of the {{rouge:ray}}', text: 'The camera position, [0, 0, 0] here, as in step 2.{{livre:The book calls it Q.}}' },
          { sym: '{{rouge:d}}', name: 'the {{rouge:ray}} {{rouge:direction}}', text: 'The vector from step 2: pixel_center − {{or:eye}}.' },
          { sym: '{{violet:C}}', name: 'the {{violet:centre}} of the sphere', text: 'A point, adjustable here in y and z.' },
          { sym: '{{vert:r}}', name: 'the {{vert:radius}} of the sphere', text: 'Its size, a number: 5 here.' },
          { sym: '{{lime:t}}', name: 'the unknown', text: 'The number of steps along the {{rouge:ray}}. If a {{lime:t}} exists, the {{rouge:ray}} hits the sphere; the smallest positive {{lime:t}} is the entry point.' },
          { sym: 'a, b, c', name: 'three numbers', text: 'The coefficients of the equation, computed once per {{rouge:ray}} with three dot products. They are the a, b, c of the code.' },
        ],
        ops: [
          { op: 'dot', text: 'Same dot “·” as in step 2, but a vector on each side: two vectors → a single number, x·x′ + y·y′ + z·z′, positive if they point the same way, zero if perpendicular, negative if they oppose.' },
          { op: 'length', sym: 'v·v', text: 'The dot product of a vector with itself: its squared length, x² + y² + z².' },
          { op: 'sub', sym: '{{violet:C}} − {{or:eye}}', text: 'The vector from the {{or:eye}} to the {{violet:centre}} of the sphere ({{orange:oc}} in the code).' },
          { op: 'discriminant', text: 'Negative: no solution, the {{rouge:ray}} misses the sphere; zero: it grazes it; positive: two solutions, it goes in and comes out.{{livre:In chapter 6 the book lightens the notation with h = −b/2: same sign, same solutions.}}' },
        ],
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
