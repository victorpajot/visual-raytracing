/**
 * Les onglets d'une leçon, dans l'ordre pédagogique : Concept, Cas pratiques, Python, Rendu, Coulisses.
 * « Cas pratiques » n'existe que pour les étapes qui ont des cas chiffrés (pas à pas) ; Python et Coulisses
 * n'existent pas pour toutes les étapes.
 */
import type { StepModule, Tab } from '../steps/types';

export type { Tab };
export const TAB_KEYS = { concept: 'tabConcept', practice: 'tabPractice', code: 'tabCode', render: 'tabRender', backstage: 'tabBackstage' } as const;

/** Vrai si l'étape a au moins un cas pratique chiffré : ses cas ont alors leur propre onglet (Victor, 2026-12-14). */
export function hasWorkedCases(step: StepModule): boolean {
  return !!step.texts.fr.cases?.some((c) => c.worked);
}

export function tabsOf(step: StepModule): Tab[] {
  return (['concept', 'practice', 'code', 'render', 'backstage'] as Tab[]).filter(
    (k) => (k !== 'practice' || hasWorkedCases(step)) && (k !== 'code' || !!step.python) && (k !== 'backstage' || step.backstage !== 'none'),
  );
}
