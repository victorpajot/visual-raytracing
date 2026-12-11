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
    { id: 'sphereZ', kind: 'range', min: -3, max: 2, step: 0.05, default: -1, primary: true },
    { id: 'sphereY', kind: 'range', min: -1, max: 1, step: 0.05, default: 0 },
    { id: 'negativeT', kind: 'toggle', default: true },
    { id: 'width', kind: 'range', min: 1, max: 400, step: 1, default: 32 },
    { id: 'rays', kind: 'range', min: 0, max: 24, step: 1, default: 12, tabs: ['backstage'] },
    { id: 'rayAngle', kind: 'range', min: -45, max: 45, step: 0.5, default: 10, tabs: ['backstage'] },
  ],
  // La caméra de l'étape 2, telle quelle : capteur 16 × 8 (1 unité = 1 mm) à la focale 4, soit le
  // champ de vision du livre (90°). L'image 32 × 16 par défaut ; le livre en prend 400 de large.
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
      // Chapitre 5 : on teste seulement « le rayon coupe-t-il la sphère ? », même derrière l'œil.
      tMin: v.negativeT ? -Infinity : 0,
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
  ideaFigures: { 2: 'sphereHit' },
  texts: {
    fr: {
      title: 'Une sphère',
      ideas: [
        "**Un objet : la sphère.** Un centre et une taille, son rayon (au sens du cercle, rien à voir avec les {{rouge:rayons}} lancés depuis la caméra). Le livre la pose à 1 unité devant l'{{or:œil}}, avec un rayon de 0,5 : plus près que le {{ciel:capteur}} (à 4). Rien ne l'interdit : le capteur sert seulement à donner la direction des rayons, qui partent de l'œil et traversent tout.",
        "**Une seule question par {{rouge:rayon}} : est-ce qu'il la touche ?** Un point avance le long du rayon quand t augmente ; il est sur la sphère quand sa distance au centre vaut exactement ce rayon.",
        "**Le discriminant répond.** Écrite en maths, la condition devient une équation du second degré en t. Discriminant négatif : le rayon rate. Nul : il frôle. Positif : il touche.",
      ],
      cases: [{ title: 'Touché ou raté', worked: 'sphereHit' }],
      code:
        "`hit_sphere` traduit la question mot pour mot : trois produits scalaires pour a, b et c, puis le signe du discriminant. La boucle de l'étape 2 gagne un seul `if`. Les lignes reprises de l'étape 2 (la caméra, le fond) sont repliées.",
      render:
        "Le disque rouge, c'est l'ensemble des rayons qui touchent. Déplace la sphère, puis pousse-la derrière l'œil : elle apparaît quand même, car ce test ne regarde pas de quel côté de l'œil se trouve la sphère. Le correctif (ne garder que t > 0) arrive au chapitre suivant.",
      backstage:
        "En 3D, la caméra, la sphère et une partie des rayons : ceux qui touchent la sphère s'arrêtent sur sa surface et deviennent rouges, les autres filent vers le ciel. Clique sur un pixel du rendu pour voir son rayon.\n\nEn dessous, une coupe de la scène dans le plan vertical de la caméra. Change l'angle du rayon étudié et regarde le discriminant changer de signe quand le rayon quitte la sphère.",
      formulaSection: {
        expr: 'a·t² + b·t + c = 0   avec   a = {{rouge:d}}·{{rouge:d}}   b = −2 · {{rouge:d}}·(C − {{or:Q}})   c = (C − {{or:Q}})·(C − {{or:Q}}) − r²',
        read: "« À quelle distance t le point P(t) du {{rouge:rayon}} est-il exactement à r du centre C ? » Une équation du second degré en t ; son discriminant b² − 4ac dit s'il y a une réponse.",
        terms: [
          { sym: '{{or:Q}}', name: 'l’origine du rayon', text: "L'œil, [0, 0, 0] ici. (Le livre écrit Q pour ne pas confondre avec le centre C.)" },
          { sym: '{{rouge:d}}', name: 'la direction du rayon', text: "La flèche de l'étape 2 : pixel_center − œil." },
          { sym: 'C', name: 'le centre de la sphère', text: 'Un point, réglable ici en y et en z.' },
          { sym: 'r', name: 'le rayon de la sphère', text: 'Sa taille, un nombre : 0,5 ici. Rien à voir avec les rayons lancés depuis la caméra.' },
          { sym: 't', name: 'l’inconnue', text: 'Le nombre de pas le long du rayon. S’il existe un t, le rayon touche la sphère ; le plus petit t positif est le point d’entrée.' },
          { sym: 'a, b, c', name: 'trois nombres', text: 'Les coefficients de l’équation, calculés une fois par rayon avec trois produits scalaires. Ce sont les a, b, c du code.' },
        ],
        ops: [
          { sym: 'u·v', name: 'le produit scalaire', text: 'Deux flèches → un seul nombre : [a, b, c]·[x, y, z] = a·x + b·y + c·z. Il mesure à quel point les deux flèches vont dans le même sens : positif si elles se suivent, nul si elles sont perpendiculaires, négatif si elles s’opposent.' },
          { sym: 'v·v', name: 'une longueur au carré', text: 'Le produit scalaire d’une flèche avec elle-même, c’est sa longueur au carré : x² + y² + z². C’est ainsi que « distance au centre = r » devient « (P − C)·(P − C) = r² », sans racine carrée.' },
          { sym: 'C − {{or:Q}}', name: 'soustraire deux points', text: 'La flèche de l’œil au centre de la sphère (oc dans le code).' },
          { sym: 'b² − 4ac', name: 'le discriminant', text: 'Négatif : aucune solution, le rayon rate la sphère. Nul : il la frôle. Positif : deux solutions, il entre et il ressort. (Au chapitre 6, le livre allège l’écriture avec h = −b/2 : même signe, mêmes solutions.)' },
        ],
      },
      params: {
        sphereZ: 'Position de la sphère (z)',
        sphereY: 'Position de la sphère (y)',
        negativeT: 'Voir aussi derrière l’œil (comme le chap. 5)',
        width: 'Largeur de l’image (pixels)',
        rays: 'Rayons affichés par ligne',
        rayAngle: 'Angle du rayon en coupe (°)',
      },
    },
    en: {
      title: 'A sphere',
      ideas: [
        "**An object: the sphere.** A centre and a size, its radius (nothing to do with the {{rouge:rays}} cast from the camera). The book puts it 1 unit in front of the {{or:eye}}, with a radius of 0.5: closer than the {{ciel:sensor}} (at 4). Nothing forbids it: the sensor only gives the rays their direction, and they leave the eye and go through everything.",
        "**One question per {{rouge:ray}}: does it hit it?** A point moves along the ray as t grows; it is on the sphere when its distance to the centre equals that radius.",
        "**The discriminant answers.** Written as maths, the condition becomes a quadratic equation in t. Negative discriminant: the ray misses. Zero: it grazes. Positive: it hits.",
      ],
      cases: [{ title: 'Hit or miss', worked: 'sphereHit' }],
      code:
        "`hit_sphere` translates the question word for word: three dot products for a, b and c, then the sign of the discriminant. The loop from step 2 gains a single `if`. Lines reused from step 2 (the camera, the background) are folded.",
      render:
        "The red disc is the set of rays that hit. Move the sphere, then push it behind the eye: it still shows up, because this test does not check on which side of the eye the sphere is. The fix (keep only t > 0) comes in the next chapter.",
      backstage:
        "In 3D, the camera, the sphere and some of the rays: those that hit the sphere stop on its surface and turn red, the others fly off to the sky. Click a pixel in the render to see its ray.\n\nBelow, a section of the scene in the camera's vertical plane. Change the angle of the studied ray and watch the discriminant change sign when the ray leaves the sphere.",
      formulaSection: {
        expr: 'a·t² + b·t + c = 0   with   a = {{rouge:d}}·{{rouge:d}}   b = −2 · {{rouge:d}}·(C − {{or:Q}})   c = (C − {{or:Q}})·(C − {{or:Q}}) − r²',
        read: '“At which distance t is the point P(t) of the {{rouge:ray}} exactly r away from the centre C?” A quadratic equation in t; its discriminant b² − 4ac says whether there is an answer.',
        terms: [
          { sym: '{{or:Q}}', name: 'the ray origin', text: 'The eye, [0, 0, 0] here. (The book writes Q so as not to confuse it with the centre C.)' },
          { sym: '{{rouge:d}}', name: 'the ray direction', text: 'The arrow from step 2: pixel_center − eye.' },
          { sym: 'C', name: 'the centre of the sphere', text: 'A point, adjustable here in y and z.' },
          { sym: 'r', name: 'the radius of the sphere', text: 'Its size, a number: 0.5 here. Nothing to do with the rays cast from the camera.' },
          { sym: 't', name: 'the unknown', text: 'The number of steps along the ray. If a t exists, the ray hits the sphere; the smallest positive t is the entry point.' },
          { sym: 'a, b, c', name: 'three numbers', text: 'The coefficients of the equation, computed once per ray with three dot products. They are the a, b, c of the code.' },
        ],
        ops: [
          { sym: 'u·v', name: 'the dot product', text: 'Two arrows → a single number: [a, b, c]·[x, y, z] = a·x + b·y + c·z. It measures how much the two arrows point the same way: positive if they agree, zero if perpendicular, negative if they oppose.' },
          { sym: 'v·v', name: 'a squared length', text: 'The dot product of an arrow with itself is its squared length: x² + y² + z². That is how “distance to the centre = r” becomes “(P − C)·(P − C) = r²”, with no square root.' },
          { sym: 'C − {{or:Q}}', name: 'subtract two points', text: 'The arrow from the eye to the centre of the sphere (oc in the code).' },
          { sym: 'b² − 4ac', name: 'the discriminant', text: 'Negative: no solution, the ray misses the sphere. Zero: it grazes it. Positive: two solutions, it goes in and comes out. (In chapter 6 the book lightens the notation with h = −b/2: same sign, same solutions.)' },
        ],
      },
      params: {
        sphereZ: 'Sphere position (z)',
        sphereY: 'Sphere position (y)',
        negativeT: 'Also see behind the eye (as in ch. 5)',
        width: 'Image width (pixels)',
        rays: 'Rays shown per row',
        rayAngle: 'Section ray angle (°)',
      },
    },
  },
};
