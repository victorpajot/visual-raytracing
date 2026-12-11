/** Les quatre onglets d'une leçon, dans l'ordre pédagogique ; Python et Coulisses n'existent pas pour toutes les étapes. */
import type { StepModule } from '../steps/types';

export type Tab = 'concept' | 'code' | 'render' | 'backstage';
export const TAB_KEYS = { concept: 'tabConcept', code: 'tabCode', render: 'tabRender', backstage: 'tabBackstage' } as const;

export function tabsOf(step: StepModule): Tab[] {
  return (['concept', 'code', 'render', 'backstage'] as Tab[]).filter(
    (k) => (k !== 'code' || !!step.python) && (k !== 'backstage' || step.backstage !== 'none'),
  );
}
