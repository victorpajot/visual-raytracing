/** Registre des étapes : découvre automatiquement src/steps/<id>/index.ts. */
import type { StepModule } from './types';

const modules = import.meta.glob<{ step: StepModule }>('./*/index.ts', { eager: true });

/** Toutes les leçons, parcours et bonus. */
export const lessons: StepModule[] = Object.values(modules)
  .map((m) => m.step)
  .sort((a, b) => a.order - b.order);

/** Le parcours : les étapes du livre, dans l'ordre. Les leçons bonus n'y sont pas (pas de numéro, pas de voisines). */
export const steps: StepModule[] = lessons.filter((s) => !s.bonus);

/** Les leçons bonus, hors parcours (ex. OSL). */
export const bonusLessons: StepModule[] = lessons.filter((s) => s.bonus);

const ids = new Set<string>();
for (const s of lessons) {
  if (ids.has(s.id)) throw new Error(`Identifiant d'étape en double : ${s.id}`);
  ids.add(s.id);
}

export function findStep(id: string): StepModule | undefined {
  return lessons.find((s) => s.id === id);
}
