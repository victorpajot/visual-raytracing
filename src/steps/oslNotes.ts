/**
 * Les coulisses de la leçon bonus OSL (src/steps/osl/) : le tableau « du livre à la production » et les
 * sources. Le reste de l'ancienne page OSL (PR 102) est devenu la leçon elle-même (Victor, 2026-12-17).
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

export interface OslNotesText {
  tableTitle: string;
  heads: [string, string, string];
  rows: OslRow[];
  tableNote: string;
  sourcesTitle: string;
  /** Une source par ligne, rendue par Prose. */
  sources: string[];
}

export const PATH_TRACER = 'https://github.com/jinhgkim/Path-Tracer';
export const TOWN_HALL = 'https://youtu.be/FhVLqxJgdF0';
const OSL_REPO = 'https://github.com/AcademySoftwareFoundation/OpenShadingLanguage';
const TESTRENDER = 'https://github.com/AcademySoftwareFoundation/OpenShadingLanguage/tree/main/src/testrender';
const MATERIALX = 'https://github.com/AcademySoftwareFoundation/MaterialX';
const BOOK = 'https://raytracing.github.io/books/RayTracingInOneWeekend.html';

const FR: OslNotesText = {
  tableTitle: 'Du livre à la production',
  heads: ['Shader ici', 'Closure', 'En production'],
  rows: [
    { shader: 'matte', closure: 'diffuse(N)', prod: 'diffuse(N) en OSL, oren_nayar_diffuse_bsdf dans MaterialX : le même lobe en cosinus' },
    { shader: 'metal', closure: 'reflection(N, fuzz)', prod: 'microfacet("ggx", …) ou conductor_bsdf : le fuzz du livre en reste une approximation qualitative' },
    { shader: 'glass', closure: 'dielectric(N, eta)', prod: 'dielectric_bsdf : Fresnel exact au lieu de Schlick' },
  ],
  tableNote: "Les closures du livre sont plus simples que celles de production, mais elles jouent le même rôle. L'écart est détaillé dans la fiche des matériaux du dépôt (docs/materials.md).",
  sourcesTitle: 'Sources',
  sources: [
    `Jinnie Kim, [Path-Tracer](${PATH_TRACER}) (licence MIT), et sa présentation à l'[OSL Virtual Town Hall 2026](${TOWN_HALL}) : la chaîne shader → closures → intégrateur reprise ici.`,
    `[Open Shading Language](${OSL_REPO}), Academy Software Foundation : spécification du langage, et [testrender](${TESTRENDER}), son moteur de référence.`,
    `[MaterialX](${MATERIALX}), Academy Software Foundation : les BSDF de production citées dans le tableau.`,
    `Peter Shirley, Trevor David Black, Steve Hollasch, [Ray Tracing in One Weekend](${BOOK}) : les matériaux des chapitres 9 à 11.`,
  ],
};

const EN: OslNotesText = {
  tableTitle: 'From the book to production',
  heads: ['Shader here', 'Closure', 'In production'],
  rows: [
    { shader: 'matte', closure: 'diffuse(N)', prod: 'diffuse(N) in OSL, oren_nayar_diffuse_bsdf in MaterialX: the same cosine lobe' },
    { shader: 'metal', closure: 'reflection(N, fuzz)', prod: 'microfacet("ggx", …) or conductor_bsdf: the book’s fuzz is only a qualitative match' },
    { shader: 'glass', closure: 'dielectric(N, eta)', prod: 'dielectric_bsdf: exact Fresnel instead of Schlick' },
  ],
  tableNote: 'The book’s closures are simpler than production ones, but they play the same role. The gap is detailed in the repository’s materials notes (docs/materials.md).',
  sourcesTitle: 'Sources',
  sources: [
    `Jinnie Kim, [Path-Tracer](${PATH_TRACER}) (MIT license), and its presentation at the [OSL Virtual Town Hall 2026](${TOWN_HALL}): the shader → closures → integrator chain used here.`,
    `[Open Shading Language](${OSL_REPO}), Academy Software Foundation: the language specification, and [testrender](${TESTRENDER}), its reference renderer.`,
    `[MaterialX](${MATERIALX}), Academy Software Foundation: the production BSDFs named in the table.`,
    `Peter Shirley, Trevor David Black, Steve Hollasch, [Ray Tracing in One Weekend](${BOOK}): the materials of chapters 9 to 11.`,
  ],
};

export const oslNotes: Record<Locale, OslNotesText> = { fr: FR, en: EN };
