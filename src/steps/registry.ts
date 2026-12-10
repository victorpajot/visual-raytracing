/** Registre des étapes : découvre automatiquement src/steps/<id>/index.ts. */
import type { StepModule } from './types';

const modules = import.meta.glob<{ step: StepModule }>('./*/index.ts', { eager: true });

export const steps: StepModule[] = Object.values(modules)
  .map((m) => m.step)
  .sort((a, b) => a.order - b.order);

const ids = new Set<string>();
for (const s of steps) {
  if (ids.has(s.id)) throw new Error(`Identifiant d'étape en double : ${s.id}`);
  ids.add(s.id);
}

export function findStep(id: string): StepModule | undefined {
  return steps.find((s) => s.id === id);
}
