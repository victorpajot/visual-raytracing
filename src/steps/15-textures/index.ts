/**
 * Étape 15 — Textures (tome 2, chapitre 4) : une couleur qui dépend de l'endroit touché. Un sol en damier
 * (une texture dans l'espace) et un globe qui porte une carte (une image plaquée par ses coordonnées u et v).
 */
import type { Scene, Texture } from '../../engine/scene';
import { ballOnGround } from '../../scenes/book2';
import type { ParamValues, StepModule } from '../types';
import python from '../../../python/etapes/15_textures.py?raw';

function scene(v: ParamValues): Scene {
  const checker: Texture = { type: 'checker', scale: Number(v.scale), even: [0.2, 0.3, 0.1], odd: [0.9, 0.9, 0.9] };
  const ball: Record<string, Texture | null> = { earth: { type: 'image', image: 'earth' }, checker, plain: null };
  return ballOnGround(v, checker, ball[String(v.texture)]);
}

export const step: StepModule = {
  id: 'textures',
  order: 203,
  book: { volume: 2, chapter: 4, version: '4.0.2', anchor: 'texturemapping' },
  params: [
    { id: 'texture', kind: 'choice', options: ['earth', 'checker', 'plain'], default: 'earth', primary: true },
    { id: 'scale', kind: 'range', min: 0.1, max: 2, step: 0.01, default: 0.5 },
    { id: 'spp', kind: 'range', min: 1, max: 500, step: 1, default: 100, scale: 'log' },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 50 },
    { id: 'width', kind: 'range', min: 16, max: 1200, step: 1, default: 400, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 0.5, step: 0.01, default: 0.05, tabs: ['backstage'] },
  ],
  scene,
  resolution: 'scene',
  mobileValues: { spp: 32 },
  pythonValues: { width: 32, spp: 16, depth: 10 },
  bookValues: { scale: 0.32, width: 400, spp: 100, depth: 50 },
  presets: [
    { label: { fr: 'carte', en: 'map' }, values: { texture: 'earth' } },
    { label: { fr: 'damier', en: 'checker' }, values: { texture: 'checker' } },
    { label: { fr: 'grandes cases', en: 'large cells' }, values: { scale: 1 } },
    { label: '16 samples', values: { spp: 16 } },
    { label: '32 × 18', values: { width: 32 } },
  ],
  backstage: '3d',
  backstageLayers: { bounces: true, sky: false },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), frameLookat: true }),
  requires: ['diffuse', 'positionableCamera', 'textures'],
  python: { file: 'python/etapes/15_textures.py', source: python },
  ideaFigures: { 0: 'texChoice', 1: 'texSolid', 2: 'texUv' },
  texts: {
    fr: {
      title: 'Textures',
      ideas: [
        "**Une {{terme:texture}} est une couleur qui dépend de l'endroit touché.** Jusqu'ici, un matériau renvoyait la même part de lumière partout. Maintenant, le moteur demande sa couleur à la texture à chaque point touché, et le reste du calcul ne change pas.",
        "**Une texture peut remplir l'espace.** Le damier ne connaît que la position du point : chaque endroit de l'espace a une couleur, et la surface prend celle de l'endroit où elle passe. C'est une {{terme:texture 3D}}, elle n'a besoin d'aucun dépliage.",
        "**Une image se plaque avec deux coordonnées, u et v.** Il faut donc savoir, pour chaque point de la surface, à quel endroit de l'image il correspond. Sur une sphère, ce sont la longitude et la latitude ; sur un modèle, c'est le dépliage UV fait à la main.",
      ],
      cases: [
        { title: 'Du point au pixel de la carte', text: "Le {{rouge:rayon}} touche le globe : quelle couleur a la carte à cet endroit ?", worked: 'texUv' },
        { title: 'La case du damier', text: "Le {{rouge:rayon}} touche le sol, directement ou après un rebond : dans quelle case de l'espace tombe-t-il, et de quelle couleur est-elle ?", worked: 'texChecker' },
      ],
      code: "Le matériau `matte` accepte une fonction à la place d'une couleur : `checker` n'utilise que le {{rose:point}}, `earth` n'utilise que `u` et `v`. `sphere_uv` calcule ces deux coordonnées.{{livre:Le livre lit un fichier JPEG avec stb_image, et prend 0.32 pour la taille des cases.}}",
      render:
        "Passe la sphère en damier : son motif change de taille et de forme selon l'angle sous lequel la surface coupe les cases. Avec la carte, le motif suit la sphère.{{livre:Images 2 à 5 du chapitre 4, réunies ici en une seule scène. La carte du livre vient d'une recherche sur le web ; celle-ci est dessinée à partir de Natural Earth, dans le domaine public.}}",
      backstage:
        "Clique un pixel du globe : le {{rouge:rayon}} trouve un point, et c'est ce point qui choisit la couleur. Le sol est lui aussi une sphère à damier, dessinée ici d'une seule couleur.",
      bridge:
        "En production, une texture est lue avec un filtre : un pixel de l'image rendue couvre souvent plusieurs pixels de la texture, et n'en lire qu'un fait scintiller les détails lointains. Les fichiers `.tx` et `.tex` contiennent pour cela plusieurs tailles de la même image, les mipmaps.\n\nL'espace colorimétrique compte autant que l'image. Une couleur peinte en sRGB doit être ramenée en linéaire avant d'éclairer, c'est le réglage « color space » d'un nœud image ; une carte de rugosité ou de normales se lit telle quelle, en raw.\n\nDans l'API Python d'USD, les UV sont un primvar, une donnée portée par la géométrie : `UsdGeom.PrimvarsAPI(mesh).CreatePrimvar('st', Sdf.ValueTypeNames.TexCoord2fArray, UsdGeom.Tokens.faceVarying)`. Le nom `st` est une convention, et `faceVarying` veut dire une valeur par coin de face, ce qui permet les coutures.\n\nLe shader qui lit l'image, `UsdUVTexture`, ne va pas chercher ce primvar lui-même : un second shader, `UsdPrimvarReader_float2`, lit le primvar sur la géométrie et lui passe les coordonnées. On le crée avec `reader = UsdShade.Shader.Define(stage, '/Mat/stReader')` ; `reader.CreateIdAttr('UsdPrimvarReader_float2')` dit de quel shader il s'agit, et `reader.CreateInput('varname', Sdf.ValueTypeNames.String).Set('st')` lui donne le nom du primvar à lire. Sur le shader de texture, créé de la même façon avec l'id `UsdUVTexture`, `uv = texture.CreateInput('st', Sdf.ValueTypeNames.Float2)` crée l'entrée `st`, puis `uv.ConnectToSource(reader.ConnectableAPI(), 'result')` y branche la sortie `result` du lecteur : c'est le lien que l'on tire entre deux nœuds dans un éditeur de shaders.",
      formulaSection: {
        expr: 'theta = acos(−{{turquoise:n}}[1])   phi = atan2(−{{turquoise:n}}[2], {{turquoise:n}}[0]) + π   u = phi / (2π)   v = theta / π   cell = floor({{rose:P}} / scale)   color = even si cell[0] + cell[1] + cell[2] est paire, odd sinon',
        read: "Les quatre premières lignes donnent la place d'un point de la sphère dans une image. Les deux dernières donnent la case d'un damier qui remplit l'espace.",
        terms: [
          { sym: '{{turquoise:n}}', name: "la normale vers l'extérieur", text: "C'est aussi le point touché, ramené sur une sphère de {{vert:rayon}} 1 autour de l'origine." },
          { sym: 'theta', name: 'l’angle depuis le pôle sud', text: '0 au pôle sud, π / 2 à l’équateur, π au pôle nord.' },
          { sym: 'phi', name: "l'angle autour de l'axe", text: "De 0 à 2π en faisant le tour vers l'est, depuis le bord gauche de la carte." },
          { sym: 'u, v', name: 'les coordonnées de texture', text: "De 0 à 1, de gauche à droite et de bas en haut. Elles ne dépendent pas de la taille de l'image." },
          { sym: 'scale', name: "la taille d'une case", text: 'En unités de scène, dans les trois directions.' },
          { sym: 'cell', name: 'la case du point', text: 'Trois entiers, son numéro sur chaque axe.' },
        ],
        ops: [{ op: 'acos' }, { op: 'atan2' }, { op: 'floor' }, { op: 'modulo' }],
        derivation: [
          { text: "On cherche les deux angles d'un point de la sphère de {{vert:rayon}} 1. On écrit d'abord le point à partir de ses angles : sa hauteur ne dépend que de theta.", math: '{{turquoise:n}}[1] = −cos(theta)' },
          { text: "On isole theta. Le cosinus ne prend qu'une fois chaque valeur entre 0 et π : l'angle est le bon.", math: 'theta = acos(−{{turquoise:n}}[1])' },
          { text: "Les deux autres coordonnées tournent sur un cercle de rayon sin(theta).", math: '{{turquoise:n}}[0] = −cos(phi) · sin(theta)   {{turquoise:n}}[2] = sin(phi) · sin(theta)' },
          { text: "atan2 retrouve l'angle à partir des deux, et sin(theta) s'élimine.", math: 'phi = atan2({{turquoise:n}}[2], −{{turquoise:n}}[0])' },
          { text: "atan2 rend un angle entre −π et π, on le veut entre 0 et 2π. Changer les deux signes tourne d'un demi-tour, qu'on ajoute donc.", math: 'phi = atan2(−{{turquoise:n}}[2], {{turquoise:n}}[0]) + π' },
          { text: 'Chaque angle est divisé par son maximum.', math: 'u = phi / (2π), v = theta / π' },
        ],
        example:
          '{{turquoise:n}} = [1, 0, 0]\n\ntheta = acos(0) = π / 2\n\nphi = atan2(0, 1) + π = π\n\nu = π / (2π) = 0.5\n\nv = (π / 2) / π = 0.5 : le centre de la carte\n\n{{rose:P}} = [1.2, 0, −0.4], scale = 0.5\n\n{{rose:P}} / scale = [2.4, 0, −0.8]\n\ncell = [2, 0, −1]\n\n2 + 0 − 1 = 1 : impaire, couleur odd',
      },
      params: {
        texture: 'Couleur de la sphère', 'texture.earth': 'Carte de la Terre', 'texture.checker': 'Damier', 'texture.plain': 'Couleur unie',
        scale: "Taille d'une case du damier",
        spp: 'Rayons par pixel (samples)',
        depth: 'Profondeur max (rebonds)',
        width: 'Largeur de l’image (pixels)',
        rays: 'Rayons affichés (% des pixels)',
      },
    },
    en: {
      title: 'Textures',
      ideas: [
        '**A {{terme:texture}} is a colour that depends on where the ray hits.** So far, a material returned the same share of light everywhere. Now the renderer asks the texture for its colour at each hit point, and the rest of the computation does not change.',
        '**A texture can fill space.** The checker only knows the position of the point: every place in space has a colour, and the surface takes that of the place it goes through. This is a {{terme:3D texture}}, and it needs no unwrapping.',
        '**An image is mapped with two coordinates, u and v.** So we need to know, for each point of the surface, which place of the image it corresponds to. On a sphere these are the longitude and the latitude; on a model, it is the UV unwrap done by hand.',
      ],
      cases: [
        { title: 'From the point to the pixel of the map', text: 'The {{rouge:ray}} hits the globe: what colour is the map at that place?', worked: 'texUv' },
        { title: 'The cell of the checker', text: 'The {{rouge:ray}} hits the ground, directly or after a bounce: which cell of space does it land in, and what colour is it?', worked: 'texChecker' },
      ],
      code: 'The `matte` material accepts a function in place of a colour: `checker` only uses the {{rose:point}}, `earth` only uses `u` and `v`. `sphere_uv` computes these two coordinates.{{livre:The book reads a JPEG file with stb_image, and takes 0.32 for the size of the cells.}}',
      render:
        'Switch the sphere to the checker: its pattern changes size and shape with the angle at which the surface cuts the cells. With the map, the pattern follows the sphere.{{livre:Images 2 to 5 of chapter 4, gathered here in a single scene. The map in the book comes from a web search; this one is drawn from Natural Earth, in the public domain.}}',
      backstage:
        'Click a pixel of the globe: the {{rouge:ray}} finds a point, and that point chooses the colour. The ground is a checkered sphere too, drawn here in a single colour.',
      bridge:
        'In production, a texture is read with a filter: one pixel of the rendered image often covers several pixels of the texture, and reading only one makes distant details flicker. That is why `.tx` and `.tex` files hold several sizes of the same image, the mipmaps.\n\nThe colour space matters as much as the image. A colour painted in sRGB has to be brought to linear before it takes part in lighting, which is the “color space” setting of an image node; a roughness or normal map is read as is, in raw.\n\nIn the USD Python API, UVs are a primvar, data carried by the geometry: `UsdGeom.PrimvarsAPI(mesh).CreatePrimvar(\'st\', Sdf.ValueTypeNames.TexCoord2fArray, UsdGeom.Tokens.faceVarying)`. The name `st` is a convention, and `faceVarying` means one value per face corner, which allows seams.\n\nThe shader that reads the image, `UsdUVTexture`, does not fetch this primvar itself: a second shader, `UsdPrimvarReader_float2`, reads the primvar on the geometry and hands it the coordinates. It is created with `reader = UsdShade.Shader.Define(stage, \'/Mat/stReader\')`; `reader.CreateIdAttr(\'UsdPrimvarReader_float2\')` says which shader it is, and `reader.CreateInput(\'varname\', Sdf.ValueTypeNames.String).Set(\'st\')` gives it the name of the primvar to read. On the texture shader, created the same way with the id `UsdUVTexture`, `uv = texture.CreateInput(\'st\', Sdf.ValueTypeNames.Float2)` creates the `st` input, then `uv.ConnectToSource(reader.ConnectableAPI(), \'result\')` plugs the `result` output of the reader into it: it is the link drawn between two nodes in a shader editor.',
      formulaSection: {
        expr: 'theta = acos(−{{turquoise:n}}[1])   phi = atan2(−{{turquoise:n}}[2], {{turquoise:n}}[0]) + π   u = phi / (2π)   v = theta / π   cell = floor({{rose:P}} / scale)   color = even if cell[0] + cell[1] + cell[2] is even, odd otherwise',
        read: 'The first four lines give the place of a point of the sphere in an image. The last two give the cell of a checker that fills space.',
        terms: [
          { sym: '{{turquoise:n}}', name: 'the outward normal', text: 'It is also the hit point, brought onto a sphere of {{vert:radius}} 1 around the origin.' },
          { sym: 'theta', name: 'the angle from the south pole', text: '0 at the south pole, π / 2 at the equator, π at the north pole.' },
          { sym: 'phi', name: 'the angle around the axis', text: 'From 0 to 2π going around eastwards, starting from the left edge of the map.' },
          { sym: 'u, v', name: 'the texture coordinates', text: 'From 0 to 1, left to right and bottom to top. They do not depend on the size of the image.' },
          { sym: 'scale', name: 'the size of a cell', text: 'In scene units, in all three directions.' },
          { sym: 'cell', name: 'the cell of the point', text: 'Three integers, its number along each axis.' },
        ],
        ops: [{ op: 'acos' }, { op: 'atan2' }, { op: 'floor' }, { op: 'modulo' }],
        derivation: [
          { text: 'We look for the two angles of a point on the sphere of {{vert:radius}} 1. We first write the point from its angles: its height depends only on theta.', math: '{{turquoise:n}}[1] = −cos(theta)' },
          { text: 'We isolate theta. The cosine takes each value only once between 0 and π: the angle is the right one.', math: 'theta = acos(−{{turquoise:n}}[1])' },
          { text: 'The other two coordinates turn on a circle of radius sin(theta).', math: '{{turquoise:n}}[0] = −cos(phi) · sin(theta)   {{turquoise:n}}[2] = sin(phi) · sin(theta)' },
          { text: 'atan2 recovers the angle from both, and sin(theta) cancels out.', math: 'phi = atan2({{turquoise:n}}[2], −{{turquoise:n}}[0])' },
          { text: 'atan2 returns an angle between −π and π, and we want it between 0 and 2π. Changing both signs turns by half a turn, so we add it back.', math: 'phi = atan2(−{{turquoise:n}}[2], {{turquoise:n}}[0]) + π' },
          { text: 'Each angle is divided by its maximum.', math: 'u = phi / (2π), v = theta / π' },
        ],
        example:
          '{{turquoise:n}} = [1, 0, 0]\n\ntheta = acos(0) = π / 2\n\nphi = atan2(0, 1) + π = π\n\nu = π / (2π) = 0.5\n\nv = (π / 2) / π = 0.5: the centre of the map\n\n{{rose:P}} = [1.2, 0, −0.4], scale = 0.5\n\n{{rose:P}} / scale = [2.4, 0, −0.8]\n\ncell = [2, 0, −1]\n\n2 + 0 − 1 = 1: odd, colour odd',
      },
      params: {
        texture: 'Colour of the sphere', 'texture.earth': 'Map of the Earth', 'texture.checker': 'Checker', 'texture.plain': 'Plain colour',
        scale: 'Size of a checker cell',
        spp: 'Rays per pixel (samples)',
        depth: 'Max depth (bounces)',
        width: 'Image width (pixels)',
        rays: 'Rays shown (% of pixels)',
      },
    },
  },
};
