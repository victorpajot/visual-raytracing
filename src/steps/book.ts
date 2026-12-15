/**
 * Les livres de la série, et la façon dont leurs auteurs demandent qu'on les cite (chapitre
 * « Citing This Book » de chaque tome, v4.0.2 du 2025-04-25).
 *
 * Le parcours suit le tome 1 ; les tomes 2 et 3 viendront (Victor, 2026-12-15). Une étape déclare son
 * tome (`StepModule.book.volume`) et le lien « Dans le livre » suit : rien à changer ailleurs quand
 * une étape d'un autre tome arrive.
 */

export const SERIES = {
  title: 'Ray Tracing in One Weekend Series',
  url: 'https://raytracing.github.io',
} as const;

export type Volume = 1 | 2 | 3;

export interface BookVolume {
  volume: Volume;
  /** Le titre du tome, tel que le livre demande qu'on l'écrive. */
  title: string;
  url: string;
  authors: string;
  version: string;
  /** La date de la version, au format du livre. */
  date: string;
  /** La clé BibTeX donnée par le livre. */
  bibKey: string;
}

export const BOOKS: Record<Volume, BookVolume> = {
  1: {
    volume: 1,
    title: 'Ray Tracing in One Weekend',
    url: 'https://raytracing.github.io/books/RayTracingInOneWeekend.html',
    authors: 'Peter Shirley, Trevor David Black, Steve Hollasch',
    version: 'v4.0.2',
    date: '2025-04-25',
    bibKey: 'Shirley2025RTW1',
  },
  2: {
    volume: 2,
    title: 'Ray Tracing: The Next Week',
    url: 'https://raytracing.github.io/books/RayTracingTheNextWeek.html',
    authors: 'Peter Shirley, Trevor David Black, Steve Hollasch',
    version: 'v4.0.2',
    date: '2025-04-25',
    bibKey: 'Shirley2025RTW2',
  },
  3: {
    volume: 3,
    title: 'Ray Tracing: The Rest of Your Life',
    url: 'https://raytracing.github.io/books/RayTracingTheRestOfYourLife.html',
    authors: 'Peter Shirley, Trevor David Black, Steve Hollasch',
    version: 'v4.0.2',
    date: '2025-04-25',
    bibKey: 'Shirley2025RTW3',
  },
};

/** L'adresse du tome, pour un lien « Dans le livre » (ajouter `#ancre` si l'étape en donne une). */
export function bookVolumeUrl(volume: Volume): string {
  return BOOKS[volume].url;
}
