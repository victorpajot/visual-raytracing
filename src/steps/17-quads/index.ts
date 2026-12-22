/**
 * Étape 17 — Quads (tome 2, chapitre 6). Cinq parallélogrammes de couleur, chacun sur un plan. Le réglage
 * `shape` ne change que le test intérieur : le même plan donne un quad, un triangle ou un disque.
 */
import { quad, QUAD_SHAPES, type QuadShape, type Scene } from '../../engine/scene';
import { bookCamera, bookRender, FIVE_QUADS } from '../../scenes/book2';
import type { ParamValues, StepModule } from '../types';
import python from '../../../python/etapes/17_quads.py?raw';

function scene(v: ParamValues): Scene {
  return {
    camera: bookCamera(v, { lookfrom: [0, 0, 9], lookat: [0, 0, 0], vfov: 80, sensorWidth: 9 }),
    render: bookRender(v),
    materials: Object.fromEntries(FIVE_QUADS.map((q) => [`/World/Looks/${q.name}`, { type: 'lambertian' as const, albedo: q.color }])),
    prims: FIVE_QUADS.map((q) => quad(`/World/${q.name}`, q.corner, q.u, q.v, `/World/Looks/${q.name}`, v.shape as QuadShape)),
  };
}

export const step: StepModule = {
  id: 'quads',
  order: 205,
  book: { volume: 2, chapter: 6, version: '4.0.2', anchor: 'quadrilaterals' },
  params: [
    { id: 'shape', kind: 'choice', options: [...QUAD_SHAPES], default: 'quad', primary: true },
    { id: 'spp', kind: 'range', min: 1, max: 500, step: 1, default: 100, scale: 'log' },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 50 },
    { id: 'width', kind: 'range', min: 16, max: 1200, step: 1, default: 400, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 0.5, step: 0.01, default: 0.05, tabs: ['backstage'] },
  ],
  scene,
  resolution: 'scene',
  mobileValues: { spp: 32 },
  pythonValues: { width: 32, spp: 16, depth: 10 },
  bookValues: { shape: 'quad', width: 400, spp: 100, depth: 50 },
  presets: [
    ...QUAD_SHAPES.map((k, n) => ({ label: { fr: ['quads', 'triangles', 'disques'][n], en: ['quads', 'triangles', 'disks'][n] }, values: { shape: k } })),
    { label: '16 samples', values: { spp: 16 } },
    { label: '32 × 32', values: { width: 32 } },
  ],
  backstage: '3d',
  backstageLayers: { bounces: true, sky: false },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays) }),
  requires: ['diffuse', 'positionableCamera', 'quads'],
  python: { file: 'python/etapes/17_quads.py', source: python },
  ideaFigures: { 0: 'quadSides', 1: 'quadPlane', 2: 'quadCoords' },
  texts: {
    fr: {
      title: 'Quads',
      ideas: [
        "**Un {{terme:quad}} se décrit par un coin et ses deux côtés.** Le coin est un point, les côtés sont deux vecteurs qui en partent. Le reste s'en déduit : les trois autres coins, et la {{turquoise:normale}}, la même partout puisque la surface est plate.",
        "**Le {{rouge:rayon}} coupe d'abord le {{terme:plan}} du quad.** Un plan est plat et sans bord : un {{rouge:rayon}} le coupe une seule fois, sauf s'il lui est parallèle. Le calcul est plus court que pour une sphère, sans racine carrée.",
        "**Le quad est touché si le {{rose:point}} se trouve entre ses côtés.** On compte combien de côtés il faut parcourir dans chaque sens pour l'atteindre depuis le coin. Changer ce seul test donne un triangle ou un disque.",
      ],
      cases: [
        { title: 'Le rayon et le plan', text: "À quel {{rose:point}} le {{rouge:rayon}} coupe-t-il le plan du quad qu'il touche ?", worked: 'quadPlane' },
        { title: 'Dans le quad, ou à côté', text: "Ce {{rose:point}} du plan est-il entre les côtés du quad ?", worked: 'quadInside' },
      ],
      code: "`make_quad` calcule une fois ce qui ne dépend pas du {{rouge:rayon}} ; `hit_quad` coupe le plan puis fait le test intérieur. `hit_closest` parcourt des quads à la place des sphères, sans autre changement.",
      render:
        "Les quads du tour s'assombrissent vers le fond : plus près des autres, chaque point reçoit moins de ciel. Passe aux triangles et aux disques : seule une ligne du test change.{{livre:Image 16 du chapitre 6. Le livre propose triangles et disques en exercice, avec un disque centré sur le coin ; ici il est inscrit dans le quad.}}",
      backstage:
        "Les cinq quads vus de côté, avec les {{rouge:rayons}} de la caméra. Un quad n'a pas d'épaisseur : on le voit des deux côtés.",
      bridge:
        "En production, ce test est celui de presque toute la géométrie. Un mesh est une liste de faces, coupées en triangles au chargement, et chaque triangle se teste comme ici : le plan, puis deux coordonnées. Ce sont ses {{terme:coordonnées barycentriques}}, celles que `xyzdist` rend dans Houdini et que `primuv` relit, et c'est avec elles que le moteur interpole les UV et les {{turquoise:normales}} entre les points.\n\nEn USD, il n'y a pas de prim « quad » : c'est un `Mesh` à une seule face. Avec l'API Python, on crée la prim, puis on remplit trois attributs. `mesh = UsdGeom.Mesh.Define(stage, '/World/quad')` crée la prim. `mesh.CreatePointsAttr([(-2, -2, 0), (2, -2, 0), (2, 2, 0), (-2, 2, 0)])` donne ses quatre coins. `mesh.CreateFaceVertexCountsAttr([4])` dit qu'il y a une face, à quatre points. `mesh.CreateFaceVertexIndicesAttr([0, 1, 2, 3])` dit lesquels, dans l'ordre. Cet ordre décide du sens de la {{turquoise:normale}}, comme l'ordre de `u` et `v` ici.",
      formulaSection: {
        expr: '{{turquoise:n}} = (u × v) / |u × v|   D = {{turquoise:n}} · Q   {{lime:t}} = (D − {{turquoise:n}} · {{or:origin}}) / ({{turquoise:n}} · {{rouge:direction}})   p = {{rose:P}} − Q   alpha = w · (p × v)   beta = w · (u × p)   touché si 0 ≤ alpha ≤ 1 et 0 ≤ beta ≤ 1',
        read: "Les deux premières égalités décrivent le plan, la troisième dit quand le {{rouge:rayon}} le coupe. Les dernières situent le {{rose:point}} dans le quad.",
        terms: [
          { sym: 'Q, u, v', name: 'le quad', text: 'Un coin, et les deux côtés qui en partent.' },
          { sym: '{{turquoise:n}}, D', name: 'le plan', text: "La {{turquoise:normale}}, et un nombre : le produit scalaire de la {{turquoise:normale}} avec n'importe quel point du plan donne toujours `D`." },
          { sym: '{{rose:P}}, p', name: 'le point du plan', text: "`p` va du coin `Q` au {{rose:point}} où le {{rouge:rayon}} coupe le plan." },
          { sym: 'w', name: 'le vecteur des coordonnées', text: "`(u × v) / ((u × v) · (u × v))`. Il ne dépend que du quad, on le calcule une seule fois." },
          { sym: 'alpha, beta', name: 'la place dans le quad', text: '{{rose:P}} = Q + alpha · u + beta · v. Ce sont aussi ses coordonnées de texture.' },
        ],
        ops: [{ op: 'cross' }, { op: 'dot' }, { op: 'normalize' }],
        derivation: [
          { text: 'On cherche le {{lime:t}} où le {{rouge:rayon}} coupe le plan. Tous les points du plan vérifient la même égalité.', math: '{{turquoise:n}} · {{rose:P}} = D' },
          { text: 'On remplace {{rose:P}} par un point du {{rouge:rayon}}.', math: '{{turquoise:n}} · ({{or:origin}} + {{lime:t}} · {{rouge:direction}}) = D' },
          { text: 'On développe le produit scalaire.', math: '{{turquoise:n}} · {{or:origin}} + {{lime:t}} · ({{turquoise:n}} · {{rouge:direction}}) = D' },
          { text: "On retire la part de l'origine des deux côtés.", math: '{{lime:t}} · ({{turquoise:n}} · {{rouge:direction}}) = D − {{turquoise:n}} · {{or:origin}}' },
          { text: 'On divise.', math: '{{lime:t}} = (D − {{turquoise:n}} · {{or:origin}}) / ({{turquoise:n}} · {{rouge:direction}})' },
          { text: "On cherche maintenant `alpha`. Le vecteur du coin au {{rose:point}} se compte en côtés.", math: 'p = alpha · u + beta · v' },
          { text: 'On fait le produit vectoriel des deux membres avec v.', math: 'p × v = alpha · (u × v) + beta · (v × v)' },
          { text: "Un vecteur est parallèle à lui-même : v × v est nul, `beta` disparaît.", math: 'p × v = alpha · (u × v)' },
          { text: "On ne divise pas par un vecteur : on fait d'abord le produit scalaire des deux membres avec u × v, pour n'avoir que des nombres.", math: '(u × v) · (p × v) = alpha · ((u × v) · (u × v))' },
          { text: 'On divise par (u × v) · (u × v), et on range tout ce qui ne dépend que du quad dans w.', math: 'alpha = w · (p × v)' },
          { text: 'Le même calcul avec u à gauche fait disparaître `alpha`.', math: 'beta = w · (u × p)' },
        ],
        example:
          'Q = [−2, −2, 0], u = [4, 0, 0], v = [0, 4, 0]\n\n{{or:origin}} = [0, 0, 9], {{rouge:direction}} = [1, 0, −9]\n\nu × v = [0, 0, 16]\n\n{{turquoise:n}} = [0, 0, 1]\n\nD = 0\n\n{{lime:t}} = (0 − 9) / −9 = 1\n\n{{rose:P}} = [1, 0, 0]\n\np = [3, 2, 0]\n\nw = [0, 0, 16] / 256 = [0, 0, 0.0625]\n\nalpha = 0.0625 · 12 = 0.75\n\nbeta = 0.0625 · 8 = 0.5\n\ntouché',
      },
      params: {
        shape: 'Forme', 'shape.quad': 'Quad', 'shape.triangle': 'Triangle', 'shape.disk': 'Disque',
        spp: 'Rayons par pixel (samples)',
        depth: 'Profondeur max (rebonds)',
        width: 'Largeur de l’image (pixels)',
        rays: 'Rayons affichés (% des pixels)',
      },
    },
    en: {
      title: 'Quads',
      ideas: [
        '**A {{terme:quad}} is described by a corner and its two sides.** The corner is a point, the sides are two vectors that leave from it. The rest follows: the three other corners, and the {{turquoise:normal}}, the same everywhere since the surface is flat.',
        '**The {{rouge:ray}} first crosses the {{terme:plane}} of the quad.** A plane is flat and has no edge: a {{rouge:ray}} crosses it only once, unless it is parallel to it. The computation is shorter than for a sphere, without a square root.',
        '**The quad is hit if the {{rose:point}} lies between its sides.** We count how many sides must be travelled in each direction to reach it from the corner. Changing this single test gives a triangle or a disk.',
      ],
      cases: [
        { title: 'The ray and the plane', text: 'At which {{rose:point}} does the {{rouge:ray}} cross the plane of the quad it hits?', worked: 'quadPlane' },
        { title: 'Inside the quad, or beside it', text: 'Does this {{rose:point}} of the plane lie between the sides of the quad?', worked: 'quadInside' },
      ],
      code: '`make_quad` computes once what does not depend on the {{rouge:ray}}; `hit_quad` crosses the plane, then runs the interior test. `hit_closest` goes through quads instead of spheres, with no other change.',
      render:
        'The surrounding quads get darker towards the back: closer to the others, each point receives less sky. Switch to triangles and disks: only one line of the test changes.{{livre:Image 16 of chapter 6. The book suggests triangles and disks as an exercise, with a disk centred on the corner; here it is inscribed in the quad.}}',
      backstage:
        'The five quads seen from the side, with the {{rouge:rays}} of the camera. A quad has no thickness: it is seen from both sides.',
      bridge:
        "In production, this test is that of almost all geometry. A mesh is a list of faces, cut into triangles at load time, and each triangle is tested as here: the plane, then two coordinates. These are its {{terme:barycentric coordinates}}, the ones `xyzdist` returns in Houdini and `primuv` reads back, and it is with them that the renderer interpolates UVs and {{turquoise:normals}} between points.\n\nIn USD, there is no “quad” prim: it is a `Mesh` with a single face. With the Python API, we create the prim, then fill three attributes. `mesh = UsdGeom.Mesh.Define(stage, '/World/quad')` creates the prim. `mesh.CreatePointsAttr([(-2, -2, 0), (2, -2, 0), (2, 2, 0), (-2, 2, 0)])` gives its four corners. `mesh.CreateFaceVertexCountsAttr([4])` says there is one face, with four points. `mesh.CreateFaceVertexIndicesAttr([0, 1, 2, 3])` says which ones, in order. That order decides which way the {{turquoise:normal}} points, like the order of `u` and `v` here.",
      formulaSection: {
        expr: '{{turquoise:n}} = (u × v) / |u × v|   D = {{turquoise:n}} · Q   {{lime:t}} = (D − {{turquoise:n}} · {{or:origin}}) / ({{turquoise:n}} · {{rouge:direction}})   p = {{rose:P}} − Q   alpha = w · (p × v)   beta = w · (u × p)   hit if 0 ≤ alpha ≤ 1 and 0 ≤ beta ≤ 1',
        read: 'The first two equalities describe the plane, the third says when the {{rouge:ray}} crosses it. The last ones place the {{rose:point}} inside the quad.',
        terms: [
          { sym: 'Q, u, v', name: 'the quad', text: 'A corner, and the two sides that leave from it.' },
          { sym: '{{turquoise:n}}, D', name: 'the plane', text: 'The {{turquoise:normal}}, and a number: the dot product of the {{turquoise:normal}} with any point of the plane always gives `D`.' },
          { sym: '{{rose:P}}, p', name: 'the point on the plane', text: '`p` goes from the corner `Q` to the {{rose:point}} where the {{rouge:ray}} crosses the plane.' },
          { sym: 'w', name: 'the vector of the coordinates', text: '`(u × v) / ((u × v) · (u × v))`. It only depends on the quad, so it is computed once.' },
          { sym: 'alpha, beta', name: 'the place inside the quad', text: '{{rose:P}} = Q + alpha · u + beta · v. They are also its texture coordinates.' },
        ],
        ops: [{ op: 'cross' }, { op: 'dot' }, { op: 'normalize' }],
        derivation: [
          { text: 'We look for the {{lime:t}} at which the {{rouge:ray}} crosses the plane. Every point of the plane satisfies the same equality.', math: '{{turquoise:n}} · {{rose:P}} = D' },
          { text: 'We replace {{rose:P}} with a point of the {{rouge:ray}}.', math: '{{turquoise:n}} · ({{or:origin}} + {{lime:t}} · {{rouge:direction}}) = D' },
          { text: 'We expand the dot product.', math: '{{turquoise:n}} · {{or:origin}} + {{lime:t}} · ({{turquoise:n}} · {{rouge:direction}}) = D' },
          { text: 'We subtract the part of the origin on both sides.', math: '{{lime:t}} · ({{turquoise:n}} · {{rouge:direction}}) = D − {{turquoise:n}} · {{or:origin}}' },
          { text: 'We divide.', math: '{{lime:t}} = (D − {{turquoise:n}} · {{or:origin}}) / ({{turquoise:n}} · {{rouge:direction}})' },
          { text: 'We now look for `alpha`. The vector from the corner to the {{rose:point}} is counted in sides.', math: 'p = alpha · u + beta · v' },
          { text: 'We take the cross product of both members with v.', math: 'p × v = alpha · (u × v) + beta · (v × v)' },
          { text: 'A vector is parallel to itself: v × v is zero, `beta` disappears.', math: 'p × v = alpha · (u × v)' },
          { text: 'We cannot divide by a vector: we first take the dot product of both members with u × v, to be left with numbers only.', math: '(u × v) · (p × v) = alpha · ((u × v) · (u × v))' },
          { text: 'We divide by (u × v) · (u × v), and put everything that only depends on the quad into w.', math: 'alpha = w · (p × v)' },
          { text: 'The same computation with u on the left makes `alpha` disappear.', math: 'beta = w · (u × p)' },
        ],
        example:
          'Q = [−2, −2, 0], u = [4, 0, 0], v = [0, 4, 0]\n\n{{or:origin}} = [0, 0, 9], {{rouge:direction}} = [1, 0, −9]\n\nu × v = [0, 0, 16]\n\n{{turquoise:n}} = [0, 0, 1]\n\nD = 0\n\n{{lime:t}} = (0 − 9) / −9 = 1\n\n{{rose:P}} = [1, 0, 0]\n\np = [3, 2, 0]\n\nw = [0, 0, 16] / 256 = [0, 0, 0.0625]\n\nalpha = 0.0625 · 12 = 0.75\n\nbeta = 0.0625 · 8 = 0.5\n\nhit',
      },
      params: {
        shape: 'Shape', 'shape.quad': 'Quad', 'shape.triangle': 'Triangle', 'shape.disk': 'Disk',
        spp: 'Rays per pixel (samples)',
        depth: 'Max depth (bounces)',
        width: 'Image width (pixels)',
        rays: 'Rays shown (% of pixels)',
      },
    },
  },
};
