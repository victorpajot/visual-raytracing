/**
 * Étape 25 — Tirer une direction (tome 3, chapitres 7 et 8). La même Cornell box, le même matériau : seule change la
 * façon de fabriquer la direction du rebond, par un disque et un repère, ou par rejet comme à l'étape 7.
 */
import { cornell3 } from '../../scenes/book3';
import type { StepModule } from '../types';
import python from '../../../python/etapes/25_directions.py?raw';

export const step: StepModule = {
  id: 'directions',
  order: 304,
  book: { volume: 3, chapter: 7, chapterTo: 8, version: '4.0.2', anchor: 'generatingrandomdirections' },
  params: [
    { id: 'method', kind: 'choice', options: ['onb', 'add'], default: 'onb', primary: true },
    { id: 'spp', kind: 'range', min: 1, max: 2000, step: 1, default: 200, scale: 'log' },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 50 },
    { id: 'width', kind: 'range', min: 16, max: 1200, step: 1, default: 400, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 0.5, step: 0.01, default: 0.02, tabs: ['backstage'] },
  ],
  scene: (v) => cornell3(v, { oneSided: false, sampling: v.method === 'onb' ? { strategy: 'cosine' } : undefined }),
  resolution: 'scene',
  mobileValues: { spp: 100, width: 240 },
  pythonValues: { width: 32, spp: 16, depth: 10 },
  bookValues: { method: 'onb', width: 600, spp: 1000, depth: 50 },
  presets: [
    { label: { fr: 'disque et repère', en: 'disk and frame' }, values: { method: 'onb' } },
    { label: { fr: 'méthode du tome 1', en: 'book 1 method' }, values: { method: 'add' } },
    { label: '1000 samples', values: { spp: 1000 } },
  ],
  backstage: '3d',
  backstageLayers: { bounces: true, sky: true },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), frameLookat: true, frameScene: true }),
  requires: ['diffuse', 'positionableCamera', 'quads', 'lights', 'instances', 'sampling'],
  python: { file: 'python/etapes/25_directions.py', source: python },
  ideaFigures: { 0: 'dirTwo', 1: 'dirDisk', 2: 'dirFrame', 3: 'dirCount' },
  texts: {
    fr: {
      title: 'Tirer une direction',
      ideas: [
        "**Deux nombres au hasard suffisent pour une direction.** Le premier choisit où elle tourne autour de la {{turquoise:normale}}, le second de combien elle s'incline. Tout l'hémisphère est couvert, sans jamais recommencer un tirage.",
        "**Pour suivre le cosinus, on tire un point dans un disque et on le remonte sur la sphère.** Le disque est l'hémisphère vu de dessus. Le remplir également revient à tirer plus de directions près de la {{turquoise:normale}}, exactement comme une surface mate renvoie la lumière.",
        "**Un {{terme:repère local}} oriente ensuite la direction selon la surface.** Le calcul est fait autour d'un axe vertical, une fois pour toutes. Trois axes perpendiculaires, dont l'un suit la {{turquoise:normale}}, l'amènent ensuite dans la scène.",
        "**Le résultat est le même qu'avant, mais le nombre de tirages est fixe.** La méthode du premier tome en consommait un nombre variable, parce qu'elle recommençait parfois. Avec deux nombres exactement, on peut les stratifier, et choisir plus tard d'autres directions que celles de la surface.",
      ],
      cases: [
        { title: 'Du hasard à la direction', text: 'Comment deux nombres deviennent-ils le rebond de ce pixel ?', worked: 'dirDraw' },
        { title: 'Trois méthodes comparées', text: 'Le disque donne-t-il bien la même répartition que la méthode du premier tome ?', worked: 'dirCompare' },
      ],
      code: "`random_cosine_direction` tire autour de l'axe z, `make_onb` construit le repère, et `random_on_cosine` assemble les deux. Cette dernière remplace la fonction du même nom des leçons précédentes : elle rend des directions réparties de la même façon.",
      render:
        "Passe d'une méthode à l'autre : l'image est la même, seul le grain est placé autrement, parce que les tirages ne sont pas les mêmes.{{livre:Image 6 du tome 3, à 600 pixels et 1000 samples.}}",
      backstage: "Clique un pixel d'un mur, puis du sol : les rebonds se serrent à chaque fois autour de la normale de la surface touchée.",
      bridge:
        "Ce repère est l'espace tangent : la même construction que celle d'une normal map, où x et y suivent la surface et z la {{turquoise:normale}}. Un shader anisotrope y ajoute une exigence, que `u` suive une direction précise de la surface, celle des poils ou du brossage du métal. Ici, une surface mate est la même dans tous les sens, donc n'importe quel `u` convient.",
      formulaSection: {
        expr: 'phi = 2 · π · r1   x = cos(phi) · √r2   y = sin(phi) · √r2   z = √(1 − r2)   {{rouge:direction}} = x · {{ciel:u}} + y · {{ciel:v}} + z · {{turquoise:w}}',
        read: 'Un point du disque, remonté sur la sphère, puis exprimé dans le repère de la surface.',
        terms: [
          { sym: 'r1, r2', name: 'les deux nombres au hasard', text: 'Entre 0 et 1, sans préférence.' },
          { sym: 'phi', name: "l'angle autour de la normale", text: 'Un tour complet vaut 2π radians.' },
          { sym: 'x, y, z', name: 'la direction, dans le repère local', text: "x et y le long de la surface, z au-dessus. z est aussi le cosinus de l'angle à la {{turquoise:normale}}." },
          { sym: '{{ciel:u}}, {{ciel:v}}, {{turquoise:w}}', name: 'le repère', text: "Trois axes de longueur 1, perpendiculaires entre eux ; {{turquoise:w}} suit la {{turquoise:normale}}." },
        ],
        ops: [{ op: 'random' }, { op: 'sin' }, { op: 'sqrt' }, { op: 'cross' }, { op: 'normalize' }, { op: 'change_basis' }],
        derivation: [
          { text: "On cherche des directions qui suivent le cosinus. À la leçon {{lecon:lumiere-renvoyee:La lumière renvoyée}}, le cosinus réduit chaque morceau d'hémisphère à sa surface vue de dessus : il faut donc remplir également le disque." },
          { text: "La part du disque à moins d'une distance r du centre est le rapport des deux surfaces.", math: 'part = π · r² / π = r²' },
          { text: 'On fait correspondre cette part à un nombre au hasard, comme avec une densité.', math: 'r2 = r²' },
          { text: 'La racine donne la distance au centre.', math: 'r = √r2' },
          { text: "Autour du centre, tous les angles se valent.", math: 'phi = 2 · π · r1' },
          { text: "Ces deux nombres placent le point dans le disque.", math: 'x = cos(phi) · r   y = sin(phi) · r' },
          { text: 'La direction est sur la sphère de rayon 1 : la somme des carrés vaut 1.', math: 'x² + y² + z² = r² + z² = 1' },
          { text: 'On remplace r² par r2 et on isole z.', math: 'z = √(1 − r2)' },
        ],
        example: 'r1 = 0.25, r2 = 0.36, normale n = [1, 0, 0]\n\nphi = 2 · π · 0.25 = 1.571 : un quart de tour\n\nx = cos(1.571) · 0.6 = 0\n\ny = sin(1.571) · 0.6 = 0.6\n\nz = √(1 − 0.36) = 0.8\n\nw = [1, 0, 0], a = [0, 1, 0] car w suit l’axe x\n\nv = cross(w, a) = [0, 0, 1]\n\nu = cross(w, v) = [0, −1, 0]\n\ndirection = 0 · u + 0.6 · v + 0.8 · w = [0.8, 0, 0.6]\n\nsa longueur : √(0.64 + 0.36) = 1',
      },
      params: {
        method: 'Méthode', 'method.onb': 'disque et repère', 'method.add': 'normale + vecteur au hasard (tome 1)',
        spp: 'Rayons par pixel (samples)', depth: 'Profondeur max (rebonds)', width: 'Largeur de l’image (pixels)', rays: 'Rayons affichés (% des pixels)',
      },
    },
    en: {
      title: 'Drawing a direction',
      ideas: [
        '**Two random numbers are enough for a direction.** The first one chooses where it turns around the {{turquoise:normal}}, the second how much it tilts. The whole hemisphere is covered, without ever starting a draw again.',
        '**To follow the cosine, we draw a point in a disk and raise it onto the sphere.** The disk is the hemisphere seen from above. Filling it evenly means drawing more directions near the {{turquoise:normal}}, exactly the way a matte surface sends light back.',
        '**A {{terme:local frame}} then orients the direction along the surface.** The computation is done around a vertical axis, once and for all. Three perpendicular axes, one of which follows the {{turquoise:normal}}, then bring it into the scene.',
        '**The result is the same as before, but the number of draws is fixed.** The method of the first book used a varying number of them, because it sometimes started again. With exactly two numbers, we can stratify them, and later choose other directions than those of the surface.',
      ],
      cases: [
        { title: 'From chance to a direction', text: 'How do two numbers become the bounce of this pixel?', worked: 'dirDraw' },
        { title: 'Three methods compared', text: 'Does the disk really give the same spread as the method of the first book?', worked: 'dirCompare' },
      ],
      code: '`random_cosine_direction` draws around the z axis, `make_onb` builds the frame, and `random_on_cosine` puts the two together. It replaces the function of the same name of the previous lessons: it returns directions that are spread in the same way.',
      render:
        'Switch from one method to the other: the image is the same, only the grain is placed differently, because the draws are not the same.{{livre:Image 6 of book 3, at 600 pixels and 1000 samples.}}',
      backstage: 'Click a pixel of a wall, then of the floor: each time, the bounces gather around the normal of the surface that is hit.',
      bridge:
        'This frame is tangent space: the same construction as that of a normal map, where x and y follow the surface and z the {{turquoise:normal}}. An anisotropic shader adds a requirement, that `u` follows a precise direction of the surface, that of the hairs or of the brushed metal. Here, a matte surface is the same in all directions, so any `u` will do.',
      formulaSection: {
        expr: 'phi = 2 · π · r1   x = cos(phi) · √r2   y = sin(phi) · √r2   z = √(1 − r2)   {{rouge:direction}} = x · {{ciel:u}} + y · {{ciel:v}} + z · {{turquoise:w}}',
        read: 'A point of the disk, raised onto the sphere, then written in the frame of the surface.',
        terms: [
          { sym: 'r1, r2', name: 'the two random numbers', text: 'Between 0 and 1, with no preference.' },
          { sym: 'phi', name: 'the angle around the normal', text: 'A full turn is 2π radians.' },
          { sym: 'x, y, z', name: 'the direction, in the local frame', text: 'x and y along the surface, z above it. z is also the cosine of the angle to the {{turquoise:normal}}.' },
          { sym: '{{ciel:u}}, {{ciel:v}}, {{turquoise:w}}', name: 'the frame', text: 'Three axes of length 1, perpendicular to each other; {{turquoise:w}} follows the {{turquoise:normal}}.' },
        ],
        ops: [{ op: 'random' }, { op: 'sin' }, { op: 'sqrt' }, { op: 'cross' }, { op: 'normalize' }, { op: 'change_basis' }],
        derivation: [
          { text: 'We look for directions that follow the cosine. In the {{lecon:lumiere-renvoyee:Scattered light}} lesson, the cosine reduces each patch of hemisphere to its area seen from above: so we must fill the disk evenly.' },
          { text: 'The share of the disk within a distance r of the centre is the ratio of the two areas.', math: 'share = π · r² / π = r²' },
          { text: 'We match this share to a random number, as with a density.', math: 'r2 = r²' },
          { text: 'The root gives the distance to the centre.', math: 'r = √r2' },
          { text: 'Around the centre, all the angles are equal.', math: 'phi = 2 · π · r1' },
          { text: 'These two numbers place the point in the disk.', math: 'x = cos(phi) · r   y = sin(phi) · r' },
          { text: 'The direction is on the sphere of radius 1: the sum of the squares is 1.', math: 'x² + y² + z² = r² + z² = 1' },
          { text: 'We replace r² with r2 and isolate z.', math: 'z = √(1 − r2)' },
        ],
        example: 'r1 = 0.25, r2 = 0.36, normal n = [1, 0, 0]\n\nphi = 2 · π · 0.25 = 1.571: a quarter turn\n\nx = cos(1.571) · 0.6 = 0\n\ny = sin(1.571) · 0.6 = 0.6\n\nz = √(1 − 0.36) = 0.8\n\nw = [1, 0, 0], a = [0, 1, 0] because w follows the x axis\n\nv = cross(w, a) = [0, 0, 1]\n\nu = cross(w, v) = [0, −1, 0]\n\ndirection = 0 · u + 0.6 · v + 0.8 · w = [0.8, 0, 0.6]\n\nits length: √(0.64 + 0.36) = 1',
      },
      params: {
        method: 'Method', 'method.onb': 'disk and frame', 'method.add': 'normal + random vector (book 1)',
        spp: 'Rays per pixel (samples)', depth: 'Max depth (bounces)', width: 'Image width (pixels)', rays: 'Rays shown (% of pixels)',
      },
    },
  },
};
