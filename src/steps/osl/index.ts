/**
 * Leçon bonus « Les shaders OSL » (hors parcours, Victor 2026-12-17) : l'ancienne page OSL refaite sur le
 * gabarit des leçons. Trois sphères, trois shaders : du verre (`glass`, lit backfacing), un mélange mat + métal
 * (`matte_metal`, deux lobes) et un motif qui lit P (`tiles`, source OSL lue par le moteur). Même caméra et
 * même disposition que l'étape 8.
 */
import { sphere, type Material, type Scene } from '../../engine/scene';
import type { StepModule } from '../types';
import python from '../../../python/etapes/osl_shaders.py?raw';
import { FOCAL_LENGTH, SENSOR_HEIGHT, SENSOR_WIDTH } from '../../app/figures/rayPixel';
import { SPHERE_RADIUS, SPHERE_Z } from '../../app/figures/sphereHit';
import { GROUND_CENTER, GROUND_RADIUS } from '../../app/figures/normals';
import { T_MIN } from '../07-lambert/index';
import { TILES_OSL } from '../../scenes/mixed';
import { PATH_TRACER, TOWN_HALL } from '../oslNotes';

export const SIDE_X = 10;
export const GLASS_CENTER: [number, number, number] = [-SIDE_X, 0, SPHERE_Z];
export const MIX_CENTER: [number, number, number] = [0, 0, SPHERE_Z];
export const TILES_CENTER: [number, number, number] = [SIDE_X, 0, SPHERE_Z];
/** L'ordre des prims dans la scène : les cas pratiques s'y réfèrent. */
export const PRIM = { glass: 0, mix: 1, tiles: 2, ground: 3 } as const;
export const MIX_CS: [number, number, number] = [0.5, 0.5, 0.5];
export const MIX_CM: [number, number, number] = [0.8, 0.8, 0.8];
export const TILES_CS: [number, number, number] = [0.1, 0.2, 0.5];
/** Des carreaux d’une unité de côté sur une sphère de rayon 5 : une dizaine d’un bord à l’autre. */
export const TILES_SCALE = 1;

export function oslMaterials(v: Record<string, unknown>): Record<string, Material> {
  return {
    '/World/Looks/glass': { type: 'shader', shader: 'glass', params: { ior: Number(v.ior ?? 1.5) } },
    '/World/Looks/mix': { type: 'shader', shader: 'matte_metal', params: { Cs: MIX_CS, Cm: MIX_CM, fuzz: 0, metal_weight: Number(v.metal ?? 0.3) } },
    '/World/Looks/tiles': { type: 'shader', shader: 'tiles', osl: TILES_OSL, params: { Cs: TILES_CS, scale: TILES_SCALE } },
    '/World/Looks/ground': { type: 'lambertian', albedo: [0.5, 0.5, 0.5] },
  };
}

export const step: StepModule = {
  id: 'osl',
  order: 901,
  bonus: true,
  params: [
    { id: 'metal', kind: 'range', min: 0, max: 1, step: 0.05, default: 0.3, primary: true, tabs: ['practice'] },
    { id: 'ior', kind: 'range', min: 1, max: 2.5, step: 0.05, default: 1.5, tabs: ['practice'] },
    { id: 'spp', kind: 'range', min: 1, max: 256, step: 1, default: 16, scale: 'log', tabs: ['practice'] },
    { id: 'width', kind: 'range', min: 8, max: 400, step: 1, default: 400, scale: 'log', tabs: ['practice'] },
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
      maxDepth: 10,
      seed: 0,
      tMin: T_MIN,
      integrator: 'path',
      jitter: true,
      gamma: true,
      diffuse: 'lambert',
    },
    materials: oslMaterials(v),
    prims: [
      sphere('/World/glass', GLASS_CENTER, SPHERE_RADIUS, '/World/Looks/glass'),
      sphere('/World/mix', MIX_CENTER, SPHERE_RADIUS, '/World/Looks/mix'),
      sphere('/World/tiles', TILES_CENTER, SPHERE_RADIUS, '/World/Looks/tiles'),
      sphere('/World/ground', GROUND_CENTER, GROUND_RADIUS, '/World/Looks/ground'),
    ],
  }),
  resolution: 'scene',
  presets: [
    { label: { fr: 'reflet 0.3', en: 'reflection 0.3' }, values: { metal: 0.3 } },
    { label: { fr: 'reflet 0.7', en: 'reflection 0.7' }, values: { metal: 0.7 } },
    { label: '1 sample', values: { spp: 1 } },
    { label: '64 samples', values: { spp: 64 } },
    { label: '32 × 16', values: { width: 32 } },
  ],
  backstage: 'none',
  backstageFigure: 'oslNotes',
  renderFigure: 'oslEditor',
  requires: ['diffuse', 'metal'],
  python: { file: 'python/etapes/osl_shaders.py', source: python },
  ideaFigures: { 0: 'oslShaderCall', 1: 'oslBsdf', 2: 'oslClosure', 3: 'oslNetwork', 4: 'oslRenderers', 5: 'oslMaterialX', 6: 'oslLinks' },
  formulaFigure: 'lobeChoice',
  texts: {
    fr: {
      title: 'Les shaders OSL',
      ideas: [
        "**Un shader est un petit programme qui décrit l'apparence d'une surface.** Le moteur l'appelle à chaque point touché par un {{rouge:rayon}}, en lui donnant ce qu'il sait de ce point : sa position {{rose:P}}, sa {{turquoise:normale}}, ses UV, la direction du {{rouge:rayon}}. Le shader répond en décrivant la surface en ce point.",
        "**Une BSDF, on en a déjà écrit deux : Lambert et le métal.** Dans la {{lecon:lambert:leçon 7, Lambert}}, le rebond part autour de la {{turquoise:normale}} ; dans la {{lecon:metal:leçon 8, Métal}}, il suit le reflet, brouillé par le fuzz. Une BSDF, c'est ce code : il dit dans quelle direction la lumière repart, et dans quelles proportions.",
        "**Une {{terme:closure}}, c'est un appel à cette BSDF : son nom, ses réglages, son poids.** Le mot vient de la programmation : une fonction « refermée » sur ses arguments, prête à être appelée plus tard. `Ci = albedo * diffuse(N)` veut dire « la BSDF de Lambert ({{lecon:lambert:leçon 7}}), avec cette {{turquoise:normale}}, pondérée par cet albedo » : la couleur n'est que le poids, et c'est le moteur qui exécute la BSDF, en choisissant où envoyer ses {{rouge:rayons}}.",
        "**Un réseau de nodes calcule les arguments des closures : OSL le compile en une seule fonction.** Une texture donne le poids, un bump la {{turquoise:normale}}, une map la rugosité ; sans OSL, le moteur appelle ces nodes l'un après l'autre à chaque point touché, et le réseau ne s'ouvre que dans ce moteur. Avec OSL, le réseau entier est fusionné, simplifié puis traduit en code machine une seule fois au chargement : chaque point touché ne coûte plus qu'un appel, qui rend des closures aux arguments déjà calculés.",
        "**Pourquoi tout le monde l'utilise : un langage ouvert, que lisent la plupart des moteurs.** Né chez Sony Pictures Imageworks et porté par l'Academy Software Foundation, il est lu par Arnold, V-Ray, Cycles, Redshift ou 3Delight, et par RenderMan pour ses patterns. Un nouveau node s'écrit en quelques lignes d'OSL au lieu d'un plugin C++ par moteur, et les studios partagent leurs bibliothèques.",
        "**OSL et MaterialX : un langage qu'on exécute, un format qu'on échange.** MaterialX décrit un matériau comme un graphe de nœuds standard, enregistré dans un fichier `.mtlx`, sans rien exécuter. Pour le rendre, des générateurs le traduisent en OSL pour un moteur offline, en GLSL ou MSL pour le temps réel, ou en MDL.",
        "**Pour aller plus loin : les ressources officielles.** Le site et la documentation d'OSL, la liste des closures standard, un cours d'écriture de shaders, et les pages de MaterialX et d'OpenPBR.",
      ],
      formulaSection: {
        expr: 'Ci = Σ wₖ · closureₖ   pₖ = moyenne(wₖ) / Σ moyenne(wᵢ)   atténuation = wₖ / pₖ',
        read: "Un {{rouge:rayon}} ne peut suivre qu'un lobe : le moteur en tire un au prorata de son poids, puis divise ce poids par la chance qu'il avait d'être tiré. En moyenne, chaque lobe compte exactement pour son poids.",
        terms: [
          { sym: 'Ci', name: 'ce que rend le shader', text: "La sortie d'un shader de surface OSL. Elle ne contient aucune couleur finale : la liste des lobes et de leurs poids." },
          { sym: 'closureₖ', name: 'un lobe', text: '`diffuse(N)`, `reflection(N, fuzz)`, `dielectric(N, eta)` : une façon de choisir la direction du rebond. Sans couleur.' },
          { sym: 'wₖ', name: 'le poids du lobe', text: 'Une couleur : le produit de tout ce qui multiplie la closure dans le shader (`Cs`, `metal_weight`…).' },
          { sym: 'pₖ', name: 'la chance de suivre ce lobe', text: 'Son poids, ramené à un nombre par la moyenne des trois canaux, divisé par celui de tous les lobes. Les pₖ font 1 à eux tous.' },
          { sym: 'atténuation', name: 'ce que rapporte le rebond', text: "Ce que l'intégrateur multiplie à la lumière rapportée par le rebond, comme l'albedo des leçons Diffus et Métal." },
        ],
        ops: [
          { op: 'weighted_sum', sym: 'Σ wₖ · closureₖ' },
          { op: 'average', sym: 'moyenne(wₖ)', text: 'La moyenne des trois canaux du poids : un seul nombre pour comparer des couleurs entre elles.' },
          { op: 'weighted_pick', sym: 'pₖ, wₖ / pₖ' },
        ],
        derivation: [
          { text: "On cherche ce que vaut un rebond en moyenne, sur beaucoup de samples : il doit valoir ce que décrit `Ci`, chaque lobe compté pour son poids." },
          { text: 'Sur N samples, le lobe k est suivi environ N · pₖ fois.', math: 'tirages du lobe k ≈ N · pₖ' },
          { text: "Chacun de ces tirages rapporte la lumière Lₖ trouvée dans la direction du lobe, multipliée par l'atténuation wₖ / pₖ.", math: 'part du lobe k ≈ N · pₖ · (wₖ / pₖ) · Lₖ' },
          { text: 'Les pₖ se simplifient : la part du lobe k ne dépend plus de sa probabilité.', math: 'part du lobe k ≈ N · wₖ · Lₖ' },
          { text: 'La moyenne divise la somme de toutes les parts par N.', math: 'moyenne ≈ Σ wₖ · Lₖ' },
          { text: "C'est exactement `Ci` : une probabilité mal choisie ne fausse pas l'image, elle la rend seulement plus bruitée. La choisir proche du poids garde des atténuations voisines d'un tirage à l'autre." },
        ],
        example:
          'matte_metal, metal_weight = 0.3, Cs = [0.5, 0.5, 0.5], Cm = [0.8, 0.8, 0.8]\n\nw_0 = (1 − metal_weight) · Cs = [0.35, 0.35, 0.35] : le diffus\n\nw_1 = metal_weight · Cm = [0.24, 0.24, 0.24] : le reflet\n\nmoyenne(w_0) = 0.35 ; moyenne(w_1) = 0.24\n\ntotal = 0.35 + 0.24 = 0.59\n\np_0 = 0.35 / 0.59 = 0.5932 ; p_1 = 0.24 / 0.59 = 0.4068\n\nrandom() = 0.7, point = 0.7 · 0.59 = 0.413 : au-delà de 0.35, c’est le lobe 1, le reflet\n\natténuation = w_1 / p_1 = [0.59, 0.59, 0.59]\n\navec le lobe 0 : w_0 / p_0 = [0.59, 0.59, 0.59] aussi : des poids gris rapportent le même total quel que soit le lobe tiré',
      },
      cases: [
        { title: 'Mat et métal : quel lobe ?', text: "Le shader `matte_metal` rend deux lobes ; le {{rouge:rayon}} du pixel choisi n'en suivra qu'un.", worked: 'oslMix' },
        { title: 'Le verre : entrer ou sortir', text: 'Le même shader rend un `eta` différent selon la face touchée : `backfacing()` le lui dit.', worked: 'oslGlass' },
        { title: 'Un motif qui lit P', text: "Le shader `tiles` change de lobes d'un point à l'autre : le moteur l'exécute à chaque impact.", worked: 'oslTiles' },
      ],
      code: "L'adaptateur du moteur, en Python : l'arbre `Ci` en tuples, `flatten` qui l'aplatit en lobes, `sample_lobes` qui en choisit un et divise par sa probabilité, et deux shaders, `matte_metal` et `glass`. C'est le même code que `python/rtweekend/shading.py`, utilisé par le paquet Python du dépôt, et les mêmes nombres que l'onglet Formule.",
      render:
        "Le moteur lit le code ci-dessous à chaque frappe, et l'image est rendue avec lui. Change le `fuzz`, remplace `reflection` par `diffuse`, ou ouvre `tiles.osl`, un motif qui lit `P`. Chaque paramètre devient un réglage, borné par ses métadonnées `min` et `max`.\n\nUne erreur s'affiche avec sa ligne et sa colonne, comme avec `oslc`, et l'image garde le dernier shader lu sans erreur. Ne sont pas lus : les boucles, les fonctions écrites dans le shader, les textures et la normale modifiée.",
      backstage: `**Pourquoi pas le vrai OSL ici.** Le vrai OSL compile chaque shader en code machine une fois, au chargement de la scène, avec LLVM. Ce compilateur ne tourne ni en WebAssembly ni en WebGPU, et OSL ne vise sur GPU que les cartes NVIDIA (CUDA, OptiX). Ce moteur lit donc lui-même un sous-ensemble d'OSL : les types, les opérateurs, if / else, les fonctions mathématiques courantes et les trois closures des leçons{{livre:Les closures des chapitres 9 à 11 du livre : mat, métal, verre.}}.\n\nSur le processeur, le shader est interprété. Sur la carte graphique, un shader qui ne dépend que de ses paramètres reste une table de lobes, et un shader qui lit \`P\`, \`I\` ou \`N\` est traduit en WGSL.\n\n**D'où vient la chaîne.** [Path-Tracer](${PATH_TRACER}), de Jinnie Kim, présenté à l'[OSL Virtual Town Hall 2026](${TOWN_HALL}), branche OSL sur le raytracer de Ray Tracing in One Weekend à l'endroit de \`scatter()\`. Mesuré par l'auteur sur un M1 (1200 × 675, 500 samples) : 2 min 27 avec OSL contre 1 min 57 en C++, environ un quart de plus. Avec un seul lobe, ce moteur ne tire rien, contrairement à Path-Tracer : il garde ainsi exactement la suite de tirages des leçons, et leurs images restent identiques au bit près.`,
      params: {
        metal: 'Part du reflet (metal_weight, sphère du milieu)',
        ior: 'Indice du verre (ior, sphère de gauche)',
        spp: 'Rayons par pixel (samples)',
        width: 'Largeur de l’image (pixels)',
      },
    },
    en: {
      title: 'OSL shaders',
      ideas: [
        "**A shader is a small program that describes what a surface looks like.** The renderer calls it at every point hit by a {{rouge:ray}}, handing it what it knows about that point: its position {{rose:P}}, its {{turquoise:normal}}, its UVs, the {{rouge:ray}} direction. The shader answers by describing the surface at that point.",
        "**A BSDF: we have already written two, Lambert and metal.** In {{lecon:lambert:lesson 7, Lambert}} the bounce leaves around the {{turquoise:normal}}; in {{lecon:metal:lesson 8, Metal}} it follows the reflection, blurred by fuzz. A BSDF is that code: it says in which direction light leaves, and in what proportions.",
        "**A {{terme:closure}} is a call to that BSDF: its name, its settings, its weight.** The word comes from programming: a function “closed” over its arguments, ready to be called later. `Ci = albedo * diffuse(N)` means “Lambert's BSDF ({{lecon:lambert:lesson 7}}), with this {{turquoise:normal}}, weighted by this albedo”: the colour is only the weight, and the renderer runs the BSDF, choosing where to send its {{rouge:rays}}.",
        "**A node network computes the closures' arguments: OSL compiles it into a single function.** A texture gives the weight, a bump the {{turquoise:normal}}, a map the roughness; without OSL, the renderer calls these nodes one after the other at every hit point, and the network only opens in that renderer. With OSL, the whole network is fused, simplified, then translated to machine code only once at load time: each hit point costs a single call, which returns closures whose arguments are already computed.",
        "**Why everyone uses it: an open language that most renderers read.** Born at Sony Pictures Imageworks and carried by the Academy Software Foundation, it is read by Arnold, V-Ray, Cycles, Redshift or 3Delight, and by RenderMan for its patterns. A new node is a few lines of OSL instead of a C++ plugin per renderer, and studios share their libraries.",
        "**OSL and MaterialX: a language you run, a format you exchange.** MaterialX describes a material as a graph of standard nodes, saved in a `.mtlx` file, without running anything. To render it, generators translate it into OSL for an offline renderer, into GLSL or MSL for real time, or into MDL.",
        "**To go further: the official resources.** OSL's site and documentation, the list of standard closures, a shader-writing course, and the MaterialX and OpenPBR pages.",
      ],
      formulaSection: {
        expr: 'Ci = Σ wₖ · closureₖ   pₖ = mean(wₖ) / Σ mean(wᵢ)   attenuation = wₖ / pₖ',
        read: 'A {{rouge:ray}} can follow only one lobe: the renderer draws one in proportion to its weight, then divides that weight by the chance it had of being drawn. On average, each lobe counts exactly for its weight.',
        terms: [
          { sym: 'Ci', name: 'what the shader returns', text: 'The output of an OSL surface shader. It holds no final colour: the list of lobes and their weights.' },
          { sym: 'closureₖ', name: 'a lobe', text: '`diffuse(N)`, `reflection(N, fuzz)`, `dielectric(N, eta)`: a way of choosing the bounce direction. No colour.' },
          { sym: 'wₖ', name: 'the weight of the lobe', text: 'A colour: the product of everything that multiplies the closure in the shader (`Cs`, `metal_weight`…).' },
          { sym: 'pₖ', name: 'the chance of following this lobe', text: 'Its weight, turned into one number by the mean of the three channels, divided by that of all lobes. All the pₖ add up to 1.' },
          { sym: 'attenuation', name: 'what the bounce brings back', text: 'What the integrator multiplies the light brought back by the bounce with, like the albedo of the Diffuse and Metal lessons.' },
        ],
        ops: [
          { op: 'weighted_sum', sym: 'Σ wₖ · closureₖ' },
          { op: 'average', sym: 'mean(wₖ)', text: 'The mean of the three channels of the weight: a single number to compare colours with each other.' },
          { op: 'weighted_pick', sym: 'pₖ, wₖ / pₖ' },
        ],
        derivation: [
          { text: 'We want what a bounce is worth on average, over many samples: it must be worth what `Ci` describes, each lobe counted for its weight.' },
          { text: 'Over N samples, lobe k is followed about N · pₖ times.', math: 'draws of lobe k ≈ N · pₖ' },
          { text: 'Each of these draws brings back the light Lₖ found in the lobe’s direction, multiplied by the attenuation wₖ / pₖ.', math: 'share of lobe k ≈ N · pₖ · (wₖ / pₖ) · Lₖ' },
          { text: 'The pₖ cancel out: the share of lobe k no longer depends on its probability.', math: 'share of lobe k ≈ N · wₖ · Lₖ' },
          { text: 'The mean divides the sum of all shares by N.', math: 'mean ≈ Σ wₖ · Lₖ' },
          { text: 'That is exactly `Ci`: a badly chosen probability does not bias the image, it only makes it noisier. Choosing it close to the weight keeps the attenuations similar from one draw to the next.' },
        ],
        example:
          'matte_metal, metal_weight = 0.3, Cs = [0.5, 0.5, 0.5], Cm = [0.8, 0.8, 0.8]\n\nw_0 = (1 − metal_weight) · Cs = [0.35, 0.35, 0.35]: the diffuse\n\nw_1 = metal_weight · Cm = [0.24, 0.24, 0.24]: the reflection\n\nmean(w_0) = 0.35; mean(w_1) = 0.24\n\ntotal = 0.35 + 0.24 = 0.59\n\np_0 = 0.35 / 0.59 = 0.5932; p_1 = 0.24 / 0.59 = 0.4068\n\nrandom() = 0.7, point = 0.7 · 0.59 = 0.413: beyond 0.35, it is lobe 1, the reflection\n\nattenuation = w_1 / p_1 = [0.59, 0.59, 0.59]\n\nwith lobe 0: w_0 / p_0 = [0.59, 0.59, 0.59] too: grey weights bring back the same total whichever lobe is drawn',
      },
      cases: [
        { title: 'Matte and metal: which lobe?', text: 'The `matte_metal` shader returns two lobes; the {{rouge:ray}} of the chosen pixel will follow only one.', worked: 'oslMix' },
        { title: 'Glass: going in or out', text: 'The same shader returns a different `eta` depending on the face hit: `backfacing()` tells it.', worked: 'oslGlass' },
        { title: 'A pattern that reads P', text: 'The `tiles` shader changes its lobes from one point to the next: the engine runs it at every hit.', worked: 'oslTiles' },
      ],
      code: 'The engine’s adapter, in Python: the `Ci` tree as tuples, `flatten` turning it into lobes, `sample_lobes` picking one and dividing by its probability, and two shaders, `matte_metal` and `glass`. It is the same code as `python/rtweekend/shading.py`, used by the repository’s Python package, and the same numbers as the Formula tab.',
      render:
        'The engine reads the code below at every keystroke, and the image is rendered with it. Change the `fuzz`, replace `reflection` with `diffuse`, or open `tiles.osl`, a pattern that reads `P`. Each parameter becomes a control, bounded by its `min` and `max` metadata.\n\nAn error shows its line and column, as with `oslc`, and the image keeps the last shader read without errors. Not read: loops, functions written in the shader, textures and modified normals.',
      backstage: `**Why not real OSL here.** Real OSL compiles each shader to machine code once, when the scene loads, with LLVM. That compiler runs neither in WebAssembly nor in WebGPU, and on the GPU OSL only targets NVIDIA cards (CUDA, OptiX). So this engine reads a subset of OSL itself: the types, operators, if / else, the usual math functions and the three closures of the lessons{{livre:The closures of chapters 9 to 11 of the book: matte, metal, glass.}}.\n\nOn the CPU the shader is interpreted. On the GPU, a shader that only depends on its parameters stays a table of lobes, and a shader that reads \`P\`, \`I\` or \`N\` is translated to WGSL.\n\n**Where the chain comes from.** [Path-Tracer](${PATH_TRACER}), by Jinnie Kim, presented at the [OSL Virtual Town Hall 2026](${TOWN_HALL}), plugs OSL into the Ray Tracing in One Weekend ray tracer where \`scatter()\` sits. Measured by the author on an M1 (1200 × 675, 500 samples): 2 min 27 with OSL against 1 min 57 in C++, about a quarter more. With a single lobe this engine draws nothing, unlike Path-Tracer: it keeps the lessons’ exact sequence of random numbers, and their images stay identical to the bit.`,
      params: {
        metal: 'Reflection share (metal_weight, middle sphere)',
        ior: 'Glass index (ior, left sphere)',
        spp: 'Rays per pixel (samples)',
        width: 'Image width (pixels)',
      },
    },
  },
};
