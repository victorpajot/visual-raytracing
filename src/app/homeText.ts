/** Les textes de l'accueil et des pages qu'il ouvre (un livre, les annexes, la méthode, les crédits). */
import type { Locale } from '../steps/types';
import type { Volume } from '../steps/book';
import type { Tab } from './tabs';

export const REPO_URL = 'https://github.com/victorpajot/visual-raytracing';
export const REPO_NAME = 'github.com/victorpajot/visual-raytracing';

export interface HomeText {
  kicker: string;
  title: string;
  lead: string;
  start: string;
  /** Le bandeau de la méthode, sous la bannière. */
  methodBand: string;
  lessons: string;
  chapters: string;
  /** Ce que raconte chaque livre, en une phrase (tuile et page du livre). */
  books: Record<Volume, string>;
  readBook: string;
  appendix: { lead: string; /** Ce qu'il y a dedans, sur la tuile. */ inside: string; pages: string; operations: string; floats: string; osl: string; method: string };
  method: { lead: string; tabs: [Tab, string][]; example: string; settingsTitle: string; settings: string; colorsTitle: string; colors: string; colorList: string[] };
  credits: { title: string; summary: string; projectTitle: string; project: string; booksTitle: string; books: string; dated: string; sourcesTitle: string; sources: string[] };
}

export const homeText: Record<Locale, HomeText> = {
  fr: {
    kicker: 'La série Ray Tracing in One Weekend, en images',
    title: 'Le ray tracing, rayon par rayon',
    lead: 'Tu règles des samples, des AOV et des IOR tous les jours : voici ce qu’il y a derrière, avec un vrai raytracer qui tourne dans ton navigateur.',
    start: 'Commencer la leçon 1',
    methodBand: 'Comment lire une leçon',
    lessons: 'leçons',
    chapters: 'chap.',
    books: {
      1: 'De la première image à une scène de sphères en matière diffuse, en métal et en verre.',
      2: 'Le mouvement, les textures, les lampes, les instances et les volumes.',
      3: 'Pourquoi une image est bruitée, et comment viser la lumière pour réduire le bruit.',
    },
    readBook: 'Lire le livre (en anglais)',
    appendix: {
      lead: 'Les pages à consulter quand tu veux, dans n’importe quel ordre.',
      inside: 'Opérations, flottants, shaders OSL, méthode',
      pages: 'pages',
      operations: 'Produit scalaire, fit range, mélange… toutes les opérations des leçons, avec un exemple chiffré et le mot employé en production.',
      floats: 'Pourquoi 3,14 ne tombe pas juste : l’acné des ombres, le Z-fighting et les objets qui tremblent loin de l’origine.',
      osl: 'Leçon bonus : ce qu’est un shader, les patterns, les closures, et la différence avec MaterialX.',
      method: 'Les six onglets d’une leçon, les réglages et le code couleur.',
    },
    method: {
      lead: 'Toutes les leçons suivent le même chemin, de l’idée jusqu’à l’image. Les onglets se lisent dans l’ordre, mais rien n’oblige à tous les ouvrir.',
      tabs: [
        ['concept', 'L’idée en mots simples, avec un schéma, avant tout code.'],
        ['formula', 'La même idée écrite en formule : chaque terme et chaque opération sont expliqués.'],
        ['practice', 'La formule appliquée à un pixel, ligne par ligne, avec de vrais nombres.'],
        ['code', 'La même chose en quelques lignes de Python, au plus près des mots.'],
        ['render', 'L’image produite, calculée en direct. Clique sur un pixel pour l’inspecter.'],
        ['backstage', 'La scène vue de l’extérieur : caméra, grille de pixels, rayons et rebonds.'],
      ],
      example: 'Exemple : leçon',
      settingsTitle: 'Les réglages',
      settings: 'Le panneau en bas de page change la scène dans tous les onglets à la fois. « Par défaut » garde des valeurs simples à suivre, « Valeurs du livre » reprend celles des auteurs.',
      colorsTitle: 'Le code couleur',
      colors: 'Une variable garde sa couleur d’une leçon à l’autre, dans les textes comme dans les schémas.',
      colorList: ['{{or:œil}}', '{{ciel:capteur}}', '{{rouge:rayon et résultat}}', '{{violet:centre de la sphère}}', '{{vert:rayon de la sphère}}', '{{rose:P, le point touché}}', '{{turquoise:n, la normale}}', '{{lime:t, le nombre de pas}}'],
    },
    credits: {
      title: 'Crédits',
      summary: 'open source, Peter Shirley, sources',
      projectTitle: 'Le projet',
      project: `Projet open source de [Victor Pajot](https://victorpajot.com/), dans le domaine public (CC0) comme les livres. Le code est sur GitHub : [${REPO_NAME}](${REPO_URL}). Les images de cette page sont rendues par le moteur de l’app.`,
      booksTitle: 'Les livres',
      books: 'La série est écrite par Peter Shirley, Trevor David Black et Steve Hollasch. Chaque tome est cité ici dans la forme demandée par ses auteurs.',
      dated: 'du',
      sourcesTitle: 'Les autres sources',
      sources: [
        'Les nombres à virgule flottante : Fabien Sanglard, [Game Engine Black Book](https://fabiensanglard.net/).',
        'Les shaders : [Open Shading Language](https://github.com/AcademySoftwareFoundation/OpenShadingLanguage) et [MaterialX](https://github.com/AcademySoftwareFoundation/MaterialX), Academy Software Foundation.',
        'La texture de la Terre : [Natural Earth](https://www.naturalearthdata.com/), domaine public.',
        'La vue 3D des coulisses : [three.js](https://threejs.org/).',
        'Les polices : Lato, Oxygen et JetBrains Mono, sous licence SIL Open Font.',
      ],
    },
  },
  en: {
    kicker: 'The Ray Tracing in One Weekend series, in pictures',
    title: 'Ray tracing, one ray at a time',
    lead: 'You tweak samples, AOVs and IORs every day: here is what lies underneath, with a real ray tracer running in your browser.',
    start: 'Start lesson 1',
    methodBand: 'How to read a lesson',
    lessons: 'lessons',
    chapters: 'ch.',
    books: {
      1: 'From the very first image to a scene of diffuse, metal and glass spheres.',
      2: 'Motion, textures, lights, instances and volumes.',
      3: 'Why an image is noisy, and how to aim at the light to reduce the noise.',
    },
    readBook: 'Read the book',
    appendix: {
      lead: 'Pages to look up whenever you like, in any order.',
      inside: 'Operations, floating point, OSL shaders, method',
      pages: 'pages',
      operations: 'Dot product, fit range, mix… every operation used in the lessons, with a worked number and the word used in production.',
      floats: 'Why 3.14 does not land exactly: shadow acne, Z-fighting and objects that jitter far from the origin.',
      osl: 'Bonus lesson: what a shader is, patterns, closures, and how it differs from MaterialX.',
      method: 'The six tabs of a lesson, the controls and the colour code.',
    },
    method: {
      lead: 'Every lesson follows the same path, from the idea to the image. The tabs read in order, but you do not have to open them all.',
      tabs: [
        ['concept', 'The idea in plain words, with a diagram, before any code.'],
        ['formula', 'The same idea written as a formula: every term and every operation is explained.'],
        ['practice', 'The formula applied to one pixel, line by line, with real numbers.'],
        ['code', 'The same thing in a few lines of Python, as close to the words as possible.'],
        ['render', 'The resulting image, computed live. Click a pixel to inspect it.'],
        ['backstage', 'The scene seen from outside: camera, pixel grid, rays and bounces.'],
      ],
      example: 'Example: lesson',
      settingsTitle: 'The controls',
      settings: 'The panel at the bottom of the page changes the scene in every tab at once. “Defaults” keeps values that are easy to follow, “Book values” uses the authors’ own.',
      colorsTitle: 'The colour code',
      colors: 'A variable keeps its colour from one lesson to the next, in the text and in the diagrams.',
      colorList: ['{{or:eye}}', '{{ciel:sensor}}', '{{rouge:ray and result}}', '{{violet:sphere centre}}', '{{vert:sphere radius}}', '{{rose:P, the hit point}}', '{{turquoise:n, the normal}}', '{{lime:t, the number of steps}}'],
    },
    credits: {
      title: 'Credits',
      summary: 'open source, Peter Shirley, sources',
      projectTitle: 'The project',
      project: `An open source project by [Victor Pajot](https://victorpajot.com/), in the public domain (CC0) like the books. The code is on GitHub: [${REPO_NAME}](${REPO_URL}). The images on this page are rendered by the app’s own engine.`,
      booksTitle: 'The books',
      books: 'The series is written by Peter Shirley, Trevor David Black and Steve Hollasch. Each volume is cited here in the form its authors ask for.',
      dated: 'of',
      sourcesTitle: 'Other sources',
      sources: [
        'Floating point: Fabien Sanglard, [Game Engine Black Book](https://fabiensanglard.net/).',
        'Shaders: [Open Shading Language](https://github.com/AcademySoftwareFoundation/OpenShadingLanguage) and [MaterialX](https://github.com/AcademySoftwareFoundation/MaterialX), Academy Software Foundation.',
        'The Earth texture: [Natural Earth](https://www.naturalearthdata.com/), public domain.',
        'The 3D backstage view: [three.js](https://threejs.org/).',
        'Fonts: Lato, Oxygen and JetBrains Mono, under the SIL Open Font License.',
      ],
    },
  },
};
