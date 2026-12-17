/**
 * La page « OSL dans ce moteur » (/fr/osl, /en/osl) : une page hors parcours, sur le gabarit de la page des
 * flottants. Elle raconte comment les matériaux du livre deviennent des shaders façon OSL, à partir de
 * l'intégration de Path-Tracer (Jinnie Kim, présentée à l'OSL Virtual Town Hall 2026) que Victor a apportée,
 * et du travail fait dans ce moteur (src/engine/shaders.ts, closures.ts, docs/materials.md).
 */
import type { Locale } from './types';

/** Une ligne du tableau « du livre à la production ». */
export interface OslRow {
  /** Le shader du moteur. */
  shader: string;
  /** La closure qu'il rend. */
  closure: string;
  /** L'équivalent en production, et l'écart. */
  prod: string;
}

export interface OslSection {
  /** Identifiant stable : l'ancre de la section (#osl-<id>). */
  id: string;
  title: string;
  /** Les paragraphes, rendus par Prose. */
  body: string[];
  /** Le schéma placé après le premier paragraphe. */
  figure?: 'chain' | 'shaders' | 'lobes' | 'editor';
  rows?: OslRow[];
  heads?: [string, string, string];
}

export interface OslText {
  title: string;
  lead: string;
  sections: OslSection[];
  /** Les sources, en bas de page (une par ligne, rendues par Prose). */
  sourcesTitle: string;
  sources: string[];
}

const PATH_TRACER = 'https://github.com/jinhgkim/Path-Tracer';
const TOWN_HALL = 'https://youtu.be/FhVLqxJgdF0';
const OSL_REPO = 'https://github.com/AcademySoftwareFoundation/OpenShadingLanguage';
const TESTRENDER = 'https://github.com/AcademySoftwareFoundation/OpenShadingLanguage/tree/main/src/testrender';
const MATERIALX = 'https://github.com/AcademySoftwareFoundation/MaterialX';
const BOOK = 'https://raytracing.github.io/books/RayTracingInOneWeekend.html';

const FR: OslText = {
  title: 'OSL dans ce moteur',
  lead: "Dans un moteur de production, un matériau est un shader OSL. Ce moteur suit le même découpage : les matériaux du livre sont écrits comme des shaders, et l'intégrateur ne sait pas qu'ils existent.",
  sections: [
    {
      id: 'closure',
      title: 'Un shader rend une closure, pas une couleur',
      body: [
        "**Un shader OSL ne calcule pas la couleur du pixel : il décrit comment la surface renvoie la lumière.** Il écrit dans `Ci` une {{terme:closure}}, une somme pondérée de lobes : `diffuse(N)`, `reflection(N)`, `refraction(N, eta)`… C'est le moteur qui décide ensuite dans quelle direction repartir et combien de lumière garder.",
        "Ce découpage est celui d'Arnold, de V-Ray ou de Cycles dans Blender, qui lisent les shaders OSL ; RenderMan s'en sert pour ses motifs. OSL est né chez Sony Pictures Imageworks, ouvert en 2010, et fait partie de l'Academy Software Foundation depuis 2020.",
      ],
    },
    {
      id: 'chaine',
      title: 'La chaîne de Path-Tracer',
      figure: 'chain',
      body: [
        `**[Path-Tracer](${PATH_TRACER}), de Jinnie Kim, branche OSL sur le raytracer du livre sans toucher à l'intégrateur.** Présenté à l'[OSL Virtual Town Hall 2026](${TOWN_HALL}), il rend la scène finale du tome 1 avec deux jeux de matériaux interchangeables : le C++ du livre, ou trois shaders OSL de quinze lignes.`,
        "**La frontière est `scatter()`, la fonction du livre qui renvoie la direction du rebond et l'atténuation.** Côté OSL, elle remplit les variables du shader (le point P, la normale N, la face touchée), exécute le shader, lit l'arbre de closures dans `Ci`, en tire un lobe, et rend le même couple qu'avant. La géométrie, le BVH et `ray_color` n'ont aucune ligne OSL.",
        "Le prix de cette souplesse, mesuré par l'auteur sur un M1 (1200 × 675, 500 samples) : 2 min 27 avec OSL contre 1 min 57 en C++, environ un quart de plus.",
      ],
    },
    {
      id: 'shaders',
      title: 'Les trois matériaux du livre, en OSL',
      figure: 'shaders',
      body: [
        "**Ce moteur reprend la même chaîne : chaque matériau du livre est un shader.** Les surfaces mates passent par `matte`, le métal par `metal`, le verre par `glass`. Le code ci-dessous est la source OSL de chaque shader ; l'image est rendue par le moteur de l'app avec ce shader.",
        "Comme en OSL, la couleur n'est pas un paramètre de la closure : c'est le poids posé devant (`Cs * …`). Et `glass` lit `backfacing()` pour savoir si le rayon entre dans le verre ou en sort, ce qui inverse le rapport des indices.",
        "Les closures `reflection(N, fuzz)` et `dielectric(N, eta)` sont celles du livre : un miroir brouillé par le fuzz, et un verre qui choisit au hasard entre reflet et réfraction selon Schlick. Path-Tracer les déclare de la même manière, comme closures propres au moteur.",
      ],
    },
    {
      id: 'lobes',
      title: 'Plusieurs lobes : lequel suivre ?',
      figure: 'lobes',
      body: [
        "**Quand `Ci` additionne plusieurs lobes, un rayon ne peut en suivre qu'un.** Le moteur en tire un au hasard, avec une probabilité proportionnelle à son poids, puis divise le poids par cette probabilité. En moyenne sur beaucoup de samples, chaque lobe compte exactement pour son poids : l'image est juste, seulement plus bruitée.",
        "Le shader `matte_metal` mélange un diffus et un reflet. Fais varier la part du reflet : les tirages se répartissent selon les probabilités, et chaque tirage rapporte le même poids total.",
        "Avec un seul lobe, ce moteur ne tire rien : contrairement à Path-Tracer, il garde ainsi exactement la suite de tirages du livre, et les images des leçons restent identiques au bit près.",
      ],
    },
    {
      id: 'navigateur',
      title: 'Pourquoi pas le vrai OSL ici',
      body: [
        "**Le vrai OSL compile chaque shader en code machine au moment du rendu, avec LLVM.** Ce compilateur ne tourne ni en WebAssembly ni en WebGPU, et OSL ne vise sur GPU que les cartes NVIDIA (CUDA, OptiX). Dans un navigateur, il faut donc reproduire nous-mêmes la partie utile.",
        "Ce moteur lit donc lui-même un sous-ensemble d'OSL : les types, les opérateurs, if / else, les fonctions mathématiques courantes et les trois closures du livre. Sur le processeur, le shader est interprété ; sur la carte graphique, un shader qui ne dépend que de ses paramètres reste une table de lobes, et un shader qui lit `P`, `I` ou `N` est traduit en WGSL.",
      ],
    },
    {
      id: 'editeur',
      title: 'Écrire un shader',
      figure: 'editor',
      body: [
        "**Le code ci-dessous est lu par le moteur à chaque frappe, et l'image est rendue avec lui.** Change le `fuzz`, remplace `reflection` par `diffuse`, ou ouvre `tiles.osl`, un motif qui lit `P`. Chaque paramètre devient un réglage, borné par ses métadonnées `min` et `max`.",
        "Une erreur s'affiche avec sa ligne et sa colonne, comme avec `oslc`, et l'image garde le dernier shader lu sans erreur. Ne sont pas lus : les boucles, les fonctions écrites dans le shader, les textures et la normale modifiée.",
      ],
    },
    {
      id: 'production',
      title: 'Du livre à la production',
      heads: ['Shader ici', 'Closure', 'En production'],
      rows: [
        { shader: 'matte', closure: 'diffuse(N)', prod: "diffuse(N) en OSL, oren_nayar_diffuse_bsdf dans MaterialX : le même lobe en cosinus" },
        { shader: 'metal', closure: 'reflection(N, fuzz)', prod: "microfacet(\"ggx\", …) ou conductor_bsdf : le fuzz du livre en reste une approximation qualitative" },
        { shader: 'glass', closure: 'dielectric(N, eta)', prod: 'dielectric_bsdf : Fresnel exact au lieu de Schlick' },
      ],
      body: [
        "**Les closures du livre sont plus simples que celles de production, mais elles jouent le même rôle.** Le tableau donne l'équivalent le plus proche ; l'écart est détaillé dans la fiche des matériaux du dépôt.",
      ],
    },
  ],
  sourcesTitle: 'Sources',
  sources: [
    `Jinnie Kim, [Path-Tracer](${PATH_TRACER}) (licence MIT), et sa présentation à l'[OSL Virtual Town Hall 2026](${TOWN_HALL}) : la chaîne shader → closures → intégrateur reprise ici.`,
    `[Open Shading Language](${OSL_REPO}), Academy Software Foundation : spécification du langage, et [testrender](${TESTRENDER}), son moteur de référence.`,
    `[MaterialX](${MATERIALX}), Academy Software Foundation : les BSDF de production citées dans le tableau.`,
    `Peter Shirley, Trevor David Black, Steve Hollasch, [Ray Tracing in One Weekend](${BOOK}) : les matériaux des chapitres 9 à 11.`,
  ],
};

const EN: OslText = {
  title: 'OSL in this engine',
  lead: 'In a production renderer, a material is an OSL shader. This engine follows the same split: the book’s materials are written as shaders, and the integrator does not know they exist.',
  sections: [
    {
      id: 'closure',
      title: 'A shader returns a closure, not a color',
      body: [
        '**An OSL shader does not compute the pixel color: it describes how the surface sends light back.** It writes a {{terme:closure}} into `Ci`, a weighted sum of lobes: `diffuse(N)`, `reflection(N)`, `refraction(N, eta)`… The renderer then decides which way to bounce and how much light to keep.',
        'Arnold, V-Ray and Blender’s Cycles all read OSL shaders this way; RenderMan uses it for its patterns. OSL was born at Sony Pictures Imageworks, open-sourced in 2010, and has been part of the Academy Software Foundation since 2020.',
      ],
    },
    {
      id: 'chaine',
      title: 'The Path-Tracer chain',
      figure: 'chain',
      body: [
        `**[Path-Tracer](${PATH_TRACER}), by Jinnie Kim, plugs OSL into the book’s ray tracer without touching the integrator.** Presented at the [OSL Virtual Town Hall 2026](${TOWN_HALL}), it renders the book’s final scene with two interchangeable sets of materials: the book’s C++, or three fifteen-line OSL shaders.`,
        '**The boundary is `scatter()`, the book’s function that returns the bounce direction and the attenuation.** On the OSL side it fills the shader’s variables (the point P, the normal N, which face was hit), runs the shader, reads the closure tree from `Ci`, picks one lobe, and returns the same pair as before. Geometry, the BVH and `ray_color` have no OSL code at all.',
        'The cost of that flexibility, measured by the author on an M1 (1200 × 675, 500 samples): 2 min 27 with OSL against 1 min 57 in C++, about a quarter more.',
      ],
    },
    {
      id: 'shaders',
      title: 'The book’s three materials, in OSL',
      figure: 'shaders',
      body: [
        '**This engine uses the same chain: every material of the book is a shader.** Matte surfaces go through `matte`, metal through `metal`, glass through `glass`. The code below is each shader’s OSL source; the image is rendered by the app’s engine with that shader.',
        'As in OSL, the color is not a parameter of the closure: it is the weight in front of it (`Cs * …`). And `glass` reads `backfacing()` to know whether the ray enters or leaves the glass, which flips the ratio of indices.',
        'The `reflection(N, fuzz)` and `dielectric(N, eta)` closures are the book’s own: a mirror blurred by fuzz, and a glass that randomly picks reflection or refraction using Schlick. Path-Tracer declares them the same way, as renderer-specific closures.',
      ],
    },
    {
      id: 'lobes',
      title: 'Several lobes: which one to follow?',
      figure: 'lobes',
      body: [
        '**When `Ci` adds several lobes, a ray can only follow one.** The engine picks one at random, with a probability proportional to its weight, then divides the weight by that probability. Averaged over many samples, each lobe counts exactly for its weight: the image is right, only noisier.',
        'The `matte_metal` shader mixes a diffuse and a reflection. Change the reflection share: the draws split according to the probabilities, and every draw brings back the same total weight.',
        'With a single lobe, this engine draws nothing: unlike Path-Tracer, it keeps the book’s exact sequence of random numbers, and the lessons’ images stay identical to the bit.',
      ],
    },
    {
      id: 'navigateur',
      title: 'Why not real OSL here',
      body: [
        '**Real OSL compiles each shader to machine code at render time, with LLVM.** That compiler runs neither in WebAssembly nor in WebGPU, and on the GPU OSL only targets NVIDIA cards (CUDA, OptiX). In a browser, we have to rebuild the useful part ourselves.',
        'So this engine reads a subset of OSL itself: the types, operators, if / else, the usual math functions and the book\'s three closures. On the CPU the shader is interpreted; on the GPU, a shader that only depends on its parameters stays a table of lobes, and a shader that reads `P`, `I` or `N` is translated to WGSL.',
      ],
    },
    {
      id: 'editeur',
      title: 'Write a shader',
      figure: 'editor',
      body: [
        '**The engine reads the code below at every keystroke, and the image is rendered with it.** Change the `fuzz`, replace `reflection` with `diffuse`, or open `tiles.osl`, a pattern that reads `P`. Each parameter becomes a control, bounded by its `min` and `max` metadata.',
        'An error shows its line and column, as with `oslc`, and the image keeps the last shader read without errors. Not read: loops, functions written in the shader, textures and modified normals.',
      ],
    },
    {
      id: 'production',
      title: 'From the book to production',
      heads: ['Shader here', 'Closure', 'In production'],
      rows: [
        { shader: 'matte', closure: 'diffuse(N)', prod: 'diffuse(N) in OSL, oren_nayar_diffuse_bsdf in MaterialX: the same cosine lobe' },
        { shader: 'metal', closure: 'reflection(N, fuzz)', prod: 'microfacet("ggx", …) or conductor_bsdf: the book’s fuzz is only a qualitative match' },
        { shader: 'glass', closure: 'dielectric(N, eta)', prod: 'dielectric_bsdf: exact Fresnel instead of Schlick' },
      ],
      body: [
        '**The book’s closures are simpler than production ones, but they play the same role.** The table gives the closest equivalent; the gap is detailed in the repository’s materials notes.',
      ],
    },
  ],
  sourcesTitle: 'Sources',
  sources: [
    `Jinnie Kim, [Path-Tracer](${PATH_TRACER}) (MIT license), and its presentation at the [OSL Virtual Town Hall 2026](${TOWN_HALL}): the shader → closures → integrator chain used here.`,
    `[Open Shading Language](${OSL_REPO}), Academy Software Foundation: the language specification, and [testrender](${TESTRENDER}), its reference renderer.`,
    `[MaterialX](${MATERIALX}), Academy Software Foundation: the production BSDFs named in the table.`,
    `Peter Shirley, Trevor David Black, Steve Hollasch, [Ray Tracing in One Weekend](${BOOK}): the materials of chapters 9 to 11.`,
  ],
};

export const oslText: Record<Locale, OslText> = { fr: FR, en: EN };

export function oslAnchor(id: string): string {
  return `osl-${id}`;
}
