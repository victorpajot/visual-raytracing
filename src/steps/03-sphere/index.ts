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
    { id: 'width', kind: 'range', min: 1, max: 400, step: 1, default: 32 },
    { id: 'rays', kind: 'range', min: 0, max: 24, step: 1, default: 12, tabs: ['backstage'] },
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
  backstageOptions: (v) => ({ primaryRays: Number(v.rays), sectionRayAngle: Number(v.rayAngle) }),
  requires: [],
  python: { file: 'python/etapes/03_sphere.py', source: python },
  ideaFigures: { 0: 'sphereBasics', 1: 'rayT', 2: 'sphereHit' },
  texts: {
    fr: {
      title: 'Une sphère',
      ideas: [
        "**Un objet : la sphère.** Un {{violet:centre}} et une taille, son {{vert:rayon}} (au sens du cercle, rien à voir avec les {{rouge:rayons}} lancés depuis la caméra). Ici, centre à 10 devant l'{{or:œil}} et rayon 5.{{livre:Le livre prend 1 et 0,5 : mêmes proportions, donc même image.}}",
        "**Une seule question par {{rouge:rayon}} : est-ce qu'il la touche ?** Un point avance le long du rayon quand t augmente ; il est sur la sphère si sa distance au {{violet:centre}} vaut exactement ce {{vert:rayon}}.",
        "**Le discriminant répond.** Écrite en maths, la condition devient une équation du second degré en t. Discriminant négatif : le rayon rate. Nul : il frôle. Positif : il touche.",
      ],
      cases: [{ title: 'Touché ou raté', worked: 'sphereHit' }],
      code:
        "`hit_sphere` traduit la question mot pour mot : trois produits scalaires pour a, b et c, puis le signe du discriminant. La boucle de l'étape 2 gagne un seul `if`. Les lignes reprises de l'étape 2 (la caméra, le fond) sont repliées.",
      render:
        "Le disque rouge, c'est l'ensemble des rayons qui touchent. Déplace la sphère, puis pousse-la derrière l'œil : elle apparaît quand même, car ce test ne regarde pas de quel côté de l'œil se trouve la sphère.{{livre:Le correctif, ne garder que t > 0, arrive au chapitre 6.}}",
      backstage:
        "En 3D, la caméra, la sphère et une partie des rayons : ceux qui touchent la sphère s'arrêtent sur sa surface et deviennent rouges, les autres filent vers le ciel. Clique sur un pixel du rendu pour voir son rayon.\n\nEn dessous, une coupe de la scène dans le plan vertical de la caméra. Change l'angle du rayon étudié (réglage « Angle du rayon en coupe », dans Réglages en bas) et regarde le discriminant changer de signe quand le rayon quitte la sphère.",
      formulaSection: {
        expr: 'a·t² + b·t + c = 0   avec   a = {{rouge:d}}·{{rouge:d}}   b = −2 · {{rouge:d}}·({{violet:C}} − {{or:œil}})   c = ({{violet:C}} − {{or:œil}})·({{violet:C}} − {{or:œil}}) − {{vert:r}}²',
        read: "« Pour quelle valeur de t le point P(t) du {{rouge:rayon}} est-il exactement à {{vert:r}} du centre {{violet:C}} ? » Une équation du second degré en t ; son discriminant b² − 4ac dit s'il y a une réponse.",
        derivation: [
          { text: "Un point du {{rouge:rayon}} : on part de l'{{or:œil}} et on avance de t fois la direction d, comme à l'étape 2. La seule inconnue est t, et elle est à la puissance 1 : l'équation du rayon est du premier degré. C'est le carré de la distance, juste après, qui fera apparaître t².", math: 'P(t) = {{or:œil}} + t·{{rouge:d}}' },
          { text: "Il est sur la sphère si sa distance au centre {{violet:C}} vaut {{vert:r}}. Attention : P − {{violet:C}} est un vecteur et {{vert:r}} un nombre, on ne peut pas les égaler. Ce qui vaut {{vert:r}}, c'est la longueur de ce vecteur, √(x² + y² + z²) : une racine carrée. On élève les deux côtés au carré pour l'enlever, sans rien perdre (deux longueurs positives sont égales si et seulement si leurs carrés le sont). Et la longueur au carré, c'est le vecteur multiplié par lui-même (produit scalaire).", math: '(P(t) − {{violet:C}})·(P(t) − {{violet:C}}) = {{vert:r}}²' },
          { text: "On remplace P(t) par {{or:œil}} + t·{{rouge:d}}. Le vecteur {{or:œil}} − {{violet:C}} est l'opposé de oc = {{violet:C}} − {{or:œil}}.", math: '(t·{{rouge:d}} − oc)·(t·{{rouge:d}} − oc) = {{vert:r}}²' },
          { text: "On développe comme un carré ordinaire, (u − v)² = u² − 2·u·v + v². Chaque facteur contient t : leur produit contient t × t = t². C'est de là que vient le second degré : la distance au carré multiplie le rayon par lui-même, et le rayon est linéaire en t.", math: 't²·({{rouge:d}}·{{rouge:d}}) − 2·t·({{rouge:d}}·oc) + oc·oc = {{vert:r}}²' },
          { text: 'On range tout à gauche, par puissance de t. Les trois parenthèses ne contiennent plus que des nombres connus : ce sont a, b et c.', math: '({{rouge:d}}·{{rouge:d}})·t² + (−2·{{rouge:d}}·oc)·t + (oc·oc − {{vert:r}}²) = 0' },
          { text: "Cohérent avec le dessin : une droite traverse une sphère en deux points au plus, et une équation du second degré a deux solutions au plus." },
        ],
        terms: [
          { sym: '{{or:œil}}', name: 'le point de départ du rayon', text: "La position de la caméra, [0, 0, 0] ici, comme à l'étape 2.{{livre:Le livre l'appelle Q.}}" },
          { sym: '{{rouge:d}}', name: 'la direction du rayon', text: "Le vecteur de l'étape 2 : pixel_center − œil." },
          { sym: '{{violet:C}}', name: 'le centre de la sphère', text: 'Un point, réglable ici en y et en z.' },
          { sym: '{{vert:r}}', name: 'le rayon de la sphère', text: 'Sa taille, un nombre : 5 ici. Rien à voir avec les {{rouge:rayons}} lancés depuis la caméra.' },
          { sym: 't', name: 'l’inconnue', text: 'Le nombre de pas le long du rayon. S’il existe un t, le rayon touche la sphère ; le plus petit t positif est le point d’entrée.' },
          { sym: 'a, b, c', name: 'trois nombres', text: 'Les coefficients de l’équation, calculés une fois par rayon avec trois produits scalaires. Ce sont les a, b, c du code.' },
        ],
        ops: [
          { sym: 'u·v', name: 'le produit scalaire', text: 'Même point « · » qu’à l’étape 2, mais cette fois il y a un vecteur de chaque côté : deux vecteurs → un seul nombre, [a, b, c]·[x, y, z] = a·x + b·y + c·z. Il mesure à quel point les deux vecteurs vont dans le même sens : positif s’ils se suivent, nul s’ils sont perpendiculaires, négatif s’ils s’opposent.' },
          { sym: 'v·v', name: 'une longueur au carré', text: 'Le produit scalaire d’un vecteur avec lui-même, c’est sa longueur au carré : x² + y² + z². C’est ainsi que « distance au {{violet:centre}} = {{vert:r}} » devient « (P − {{violet:C}})·(P − {{violet:C}}) = {{vert:r}}² », sans racine carrée.' },
          { sym: '{{violet:C}} − {{or:œil}}', name: 'soustraire deux points', text: 'Le vecteur de l’œil au centre de la sphère (oc dans le code).' },
          { sym: 'b² − 4ac', name: 'le discriminant', text: 'Négatif : aucune solution, le rayon rate la sphère. Nul : il la frôle. Positif : deux solutions, il entre et il ressort.{{livre:Au chapitre 6, le livre allège l’écriture avec h = −b/2 : même signe, mêmes solutions.}}' },
        ],
      },
      params: {
        sphereZ: 'Position de la sphère (z)',
        sphereY: 'Position de la sphère (y)',
        width: 'Largeur de l’image (pixels)',
        rays: 'Rayons affichés par ligne',
        rayAngle: 'Angle du rayon en coupe (°)',
      },
    },
    en: {
      title: 'A sphere',
      ideas: [
        "**An object: the sphere.** A {{violet:centre}} and a size, its {{vert:radius}} (nothing to do with the {{rouge:rays}} cast from the camera). Here, centre 10 in front of the {{or:eye}} and radius 5.{{livre:The book takes 1 and 0.5: same proportions, so the same image.}}",
        "**One question per {{rouge:ray}}: does it hit it?** A point moves along the ray as t grows; it is on the sphere if its distance to the {{violet:centre}} equals that {{vert:radius}}.",
        "**The discriminant answers.** Written as maths, the condition becomes a quadratic equation in t. Negative discriminant: the ray misses. Zero: it grazes. Positive: it hits.",
      ],
      cases: [{ title: 'Hit or miss', worked: 'sphereHit' }],
      code:
        "`hit_sphere` translates the question word for word: three dot products for a, b and c, then the sign of the discriminant. The loop from step 2 gains a single `if`. Lines reused from step 2 (the camera, the background) are folded.",
      render:
        "The red disc is the set of rays that hit. Move the sphere, then push it behind the eye: it still shows up, because this test does not check on which side of the eye the sphere is.{{livre:The fix, keeping only t > 0, comes in chapter 6.}}",
      backstage:
        "In 3D, the camera, the sphere and some of the rays: those that hit the sphere stop on its surface and turn red, the others fly off to the sky. Click a pixel in the render to see its ray.\n\nBelow, a section of the scene in the camera's vertical plane. Change the angle of the studied ray (setting “Section ray angle”, in Controls at the bottom) and watch the discriminant change sign when the ray leaves the sphere.",
      formulaSection: {
        expr: 'a·t² + b·t + c = 0   with   a = {{rouge:d}}·{{rouge:d}}   b = −2 · {{rouge:d}}·({{violet:C}} − {{or:eye}})   c = ({{violet:C}} − {{or:eye}})·({{violet:C}} − {{or:eye}}) − {{vert:r}}²',
        read: '“For which value of t is the point P(t) of the {{rouge:ray}} exactly {{vert:r}} away from the centre {{violet:C}}?” A quadratic equation in t; its discriminant b² − 4ac says whether there is an answer.',
        derivation: [
          { text: 'A point of the {{rouge:ray}}: start from the {{or:eye}} and move t times the direction d, as in step 2. The only unknown is t, and it is to the power 1: the ray equation is of first degree. It is the squared distance, right after, that will bring in t².', math: 'P(t) = {{or:eye}} + t·{{rouge:d}}' },
          { text: 'It is on the sphere if its distance to the centre {{violet:C}} equals {{vert:r}}. Careful: P − {{violet:C}} is a vector and {{vert:r}} a number, they cannot be set equal. What equals {{vert:r}} is the length of that vector, √(x² + y² + z²): a square root. We square both sides to remove it, losing nothing (two positive lengths are equal if and only if their squares are). And the squared length is the vector multiplied by itself (dot product).', math: '(P(t) − {{violet:C}})·(P(t) − {{violet:C}}) = {{vert:r}}²' },
          { text: 'Replace P(t) with {{or:eye}} + t·{{rouge:d}}. The vector {{or:eye}} − {{violet:C}} is the opposite of oc = {{violet:C}} − {{or:eye}}.', math: '(t·{{rouge:d}} − oc)·(t·{{rouge:d}} − oc) = {{vert:r}}²' },
          { text: 'Expand like an ordinary square, (u − v)² = u² − 2·u·v + v². Each factor contains t: their product contains t × t = t². That is where the second degree comes from: the squared distance multiplies the ray by itself, and the ray is linear in t.', math: 't²·({{rouge:d}}·{{rouge:d}}) − 2·t·({{rouge:d}}·oc) + oc·oc = {{vert:r}}²' },
          { text: 'Move everything to the left, by powers of t. The three brackets only contain known numbers: they are a, b and c.', math: '({{rouge:d}}·{{rouge:d}})·t² + (−2·{{rouge:d}}·oc)·t + (oc·oc − {{vert:r}}²) = 0' },
          { text: 'Consistent with the drawing: a line crosses a sphere in at most two points, and a quadratic equation has at most two solutions.' },
        ],
        terms: [
          { sym: '{{or:eye}}', name: 'the starting point of the ray', text: 'The camera position, [0, 0, 0] here, as in step 2.{{livre:The book calls it Q.}}' },
          { sym: '{{rouge:d}}', name: 'the ray direction', text: 'The vector from step 2: pixel_center − eye.' },
          { sym: '{{violet:C}}', name: 'the centre of the sphere', text: 'A point, adjustable here in y and z.' },
          { sym: '{{vert:r}}', name: 'the radius of the sphere', text: 'Its size, a number: 5 here. Nothing to do with the {{rouge:rays}} cast from the camera.' },
          { sym: 't', name: 'the unknown', text: 'The number of steps along the ray. If a t exists, the ray hits the sphere; the smallest positive t is the entry point.' },
          { sym: 'a, b, c', name: 'three numbers', text: 'The coefficients of the equation, computed once per ray with three dot products. They are the a, b, c of the code.' },
        ],
        ops: [
          { sym: 'u·v', name: 'the dot product', text: 'Same dot “·” as in step 2, but this time there is a vector on each side: two vectors → a single number, [a, b, c]·[x, y, z] = a·x + b·y + c·z. It measures how much the two vectors point the same way: positive if they agree, zero if perpendicular, negative if they oppose.' },
          { sym: 'v·v', name: 'a squared length', text: 'The dot product of a vector with itself is its squared length: x² + y² + z². That is how “distance to the {{violet:centre}} = {{vert:r}}” becomes “(P − {{violet:C}})·(P − {{violet:C}}) = {{vert:r}}²”, with no square root.' },
          { sym: '{{violet:C}} − {{or:eye}}', name: 'subtract two points', text: 'The vector from the eye to the centre of the sphere (oc in the code).' },
          { sym: 'b² − 4ac', name: 'the discriminant', text: 'Negative: no solution, the ray misses the sphere. Zero: it grazes it. Positive: two solutions, it goes in and comes out.{{livre:In chapter 6 the book lightens the notation with h = −b/2: same sign, same solutions.}}' },
        ],
      },
      params: {
        sphereZ: 'Sphere position (z)',
        sphereY: 'Sphere position (y)',
        width: 'Image width (pixels)',
        rays: 'Rays shown per row',
        rayAngle: 'Section ray angle (°)',
      },
    },
  },
};
