/**
 * Les onglets d'une leçon, dans l'ordre pédagogique : Idée, Formule, Cas pratiques, Python, Rendu, Coulisses.
 * L'onglet Idée garde l'id 'concept'. « Formule » n'existe que pour les étapes qui ont une formule
 * (texts.formulaSection), « Cas pratiques » que pour celles qui ont des cas ; Python et Coulisses
 * n'existent pas pour toutes les étapes.
 */
import type { StepModule, Tab } from '../steps/types';

export type { Tab };
export const TAB_KEYS = { concept: 'tabConcept', formula: 'tabFormula', practice: 'tabPractice', code: 'tabCode', render: 'tabRender', backstage: 'tabBackstage' } as const;

/** Vrai si l'étape a des cas pratiques (chiffrés ou non) : ils ont alors leur propre onglet, dès l'étape 1 (Victor, 2026-12-14). */
export function hasCases(step: StepModule): boolean {
  return !!step.texts.fr.cases?.length || !!step.texts.fr.practice;
}

/** Vrai si l'étape a une section « La formule » : elle a alors son propre onglet, après l'idée (Victor, 2026-12-16). */
export function hasFormula(step: StepModule): boolean {
  return !!step.texts.fr.formulaSection;
}

export function tabsOf(step: StepModule): Tab[] {
  return (['concept', 'formula', 'practice', 'code', 'render', 'backstage'] as Tab[]).filter(
    (k) => (k !== 'formula' || hasFormula(step)) && (k !== 'practice' || hasCases(step)) && (k !== 'code' || !!step.python) && (k !== 'backstage' || step.backstage !== 'none' || !!step.backstageFigure),
  );
}
