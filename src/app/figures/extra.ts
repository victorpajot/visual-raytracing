/**
 * Les schémas et les cas pratiques du tome 2, par identifiant. StepView les monte sans les connaître :
 * une leçon ajoute ses lignes ici, et ses identifiants dans `Figure` et `WorkedCase` (steps/types.ts).
 */
import type { Component } from 'svelte';
import type { Figure, Locale, ParamValues, WorkedCase } from '../../steps/types';
import MotionFigure from './MotionFigure.svelte';
import MotionImageFigure from './MotionImageFigure.svelte';
import MotionCase from './MotionCase.svelte';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- chaque schéma a ses propres props en plus de `locale`
type AnyFigure = Component<any>;
type AnyCase = Component<{ locale: Locale; values: ParamValues; part: never }, object, 'values'>;

export const FIGURES: Partial<Record<Figure, { is: AnyFigure; props?: Record<string, unknown> }>> = {
  motionExpose: { is: MotionFigure, props: { mode: 'expose' } },
  motionInstant: { is: MotionFigure, props: { mode: 'instant' } },
  motionImage: { is: MotionImageFigure },
};

export const CASES: Partial<Record<WorkedCase, { is: AnyCase; part: string }>> = {
  motionInstant: { is: MotionCase as AnyCase, part: 'instant' },
  motionLength: { is: MotionCase as AnyCase, part: 'length' },
};
