/**
 * Les schémas et les cas pratiques des tomes 2 et 3, par identifiant. StepView les monte sans les connaître :
 * une leçon ajoute ses lignes ici, et ses identifiants dans `Figure` et `WorkedCase` (steps/types.ts).
 */
import type { Component } from 'svelte';
import type { Figure, Locale, ParamValues, WorkedCase } from '../../steps/types';
import MotionFigure from './MotionFigure.svelte';
import MotionImageFigure from './MotionImageFigure.svelte';
import MotionCase from './MotionCase.svelte';
import BvhFigure from './BvhFigure.svelte';
import BvhSlabFigure from './BvhSlabFigure.svelte';
import BvhHeatFigure from './BvhHeatFigure.svelte';
import BvhCase from './BvhCase.svelte';
import TextureChoiceFigure from './TextureChoiceFigure.svelte';
import TextureFigure from './TextureFigure.svelte';
import TextureCase from './TextureCase.svelte';
import NoiseFigure from './NoiseFigure.svelte';
import NoiseCase from './NoiseCase.svelte';
import QuadFigure from './QuadFigure.svelte';
import QuadCase from './QuadCase.svelte';
import LampFigure from './LampFigure.svelte';
import LampCase from './LampCase.svelte';
import InstanceFigure from './InstanceFigure.svelte';
import InstanceCase from './InstanceCase.svelte';
import VolumeFigure from './VolumeFigure.svelte';
import VolumeCase from './VolumeCase.svelte';
import Final2Figure from './Final2Figure.svelte';
import Final2Case from './Final2Case.svelte';
import MonteCarloFigure from './MonteCarloFigure.svelte';
import MonteCarloCase from './MonteCarloCase.svelte';
import DensityFigure from './DensityFigure.svelte';
import DensityCase from './DensityCase.svelte';
import ScatterFigure from './ScatterFigure.svelte';
import ScatterCase from './ScatterCase.svelte';
import DrawNoiseCase from './DrawNoiseCase.svelte';
import DirectionFigure from './DirectionFigure.svelte';
import DirectionCase from './DirectionCase.svelte';
import AimFigure from './AimFigure.svelte';
import AimCase from './AimCase.svelte';
import MixFigure from './MixFigure.svelte';
import MixCase from './MixCase.svelte';
import Final3Figure from './Final3Figure.svelte';
import Final3Case from './Final3Case.svelte';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- chaque schéma a ses propres props en plus de `locale`
type AnyFigure = Component<any>;
type AnyCase = Component<{ locale: Locale; values: ParamValues; part: never }, object, 'values'>;

export const FIGURES: Partial<Record<Figure, { is: AnyFigure; props?: Record<string, unknown> }>> = {
  motionExpose: { is: MotionFigure, props: { mode: 'expose' } },
  motionInstant: { is: MotionFigure, props: { mode: 'instant' } },
  motionImage: { is: MotionImageFigure },
  bvhBox: { is: BvhFigure, props: { mode: 'box' } },
  bvhTree: { is: BvhFigure, props: { mode: 'tree' } },
  bvhHeat: { is: BvhHeatFigure },
  bvhSlab: { is: BvhSlabFigure },
  texChoice: { is: TextureChoiceFigure },
  texSolid: { is: TextureFigure, props: { mode: 'solid' } },
  texUv: { is: TextureFigure, props: { mode: 'uv' } },
  noiseField: { is: NoiseFigure, props: { mode: 'field' } },
  noiseCell: { is: NoiseFigure, props: { mode: 'cell' } },
  noiseOctaves: { is: NoiseFigure, props: { mode: 'octaves' } },
  noiseMarble: { is: NoiseFigure, props: { mode: 'marble' } },
  quadSides: { is: QuadFigure, props: { mode: 'sides' } },
  quadPlane: { is: QuadFigure, props: { mode: 'plane' } },
  quadCoords: { is: QuadFigure, props: { mode: 'coords' } },
  lampEmit: { is: LampFigure, props: { mode: 'emit' } },
  lampWalk: { is: LampFigure, props: { mode: 'walk' } },
  lampSize: { is: LampFigure, props: { mode: 'size' } },
  lampDepth: { is: LampFigure, props: { mode: 'depth' } },
  instPlace: { is: InstanceFigure, props: { mode: 'place' } },
  instRay: { is: InstanceFigure, props: { mode: 'ray' } },
  instNormal: { is: InstanceFigure, props: { mode: 'normal' } },
  instMany: { is: InstanceFigure, props: { mode: 'many' } },
  volCross: { is: VolumeFigure, props: { mode: 'cross' } },
  volDistance: { is: VolumeFigure, props: { mode: 'distance' } },
  volAlbedo: { is: VolumeFigure, props: { mode: 'albedo' } },
  volDensity: { is: VolumeFigure, props: { mode: 'density' } },
  final2Tour: { is: Final2Figure, props: { mode: 'tour' } },
  final2Blue: { is: Final2Figure, props: { mode: 'blue' } },
  final2Mist: { is: Final2Figure, props: { mode: 'mist' } },
  final2Noise: { is: Final2Figure, props: { mode: 'noise' } },
  mcPi: { is: MonteCarloFigure, props: { mode: 'pi' } },
  mcError: { is: MonteCarloFigure, props: { mode: 'error' } },
  mcStrata: { is: MonteCarloFigure, props: { mode: 'strata' } },
  mcImage: { is: MonteCarloFigure, props: { mode: 'image' } },
  pdfCurve: { is: DensityFigure, props: { mode: 'curve' } },
  pdfInverse: { is: DensityFigure, props: { mode: 'inverse' } },
  pdfBias: { is: DensityFigure, props: { mode: 'bias' } },
  pdfMatch: { is: DensityFigure, props: { mode: 'match' } },
  pdfPlot: { is: DensityFigure, props: { mode: 'plot' } },
  scAngle: { is: ScatterFigure, props: { mode: 'angle' } },
  scLobe: { is: ScatterFigure, props: { mode: 'lobe' } },
  scDraw: { is: ScatterFigure, props: { mode: 'draw' } },
  scMaterial: { is: ScatterFigure, props: { mode: 'material' } },
  dirTwo: { is: DirectionFigure, props: { mode: 'two' } },
  dirDisk: { is: DirectionFigure, props: { mode: 'disk' } },
  dirFrame: { is: DirectionFigure, props: { mode: 'frame' } },
  dirCount: { is: DirectionFigure, props: { mode: 'count' } },
  aimRays: { is: AimFigure, props: { mode: 'rays' } },
  aimDensity: { is: AimFigure, props: { mode: 'density' } },
  aimNoise: { is: AimFigure, props: { mode: 'noise' } },
  aimMissing: { is: AimFigure, props: { mode: 'missing' } },
  mixSplit: { is: MixFigure, props: { mode: 'split' } },
  mixSum: { is: MixFigure, props: { mode: 'sum' } },
  mixThree: { is: MixFigure, props: { mode: 'three' } },
  mixShare: { is: MixFigure, props: { mode: 'share' } },
  final3Targets: { is: Final3Figure, props: { mode: 'targets' } },
  final3Cone: { is: Final3Figure, props: { mode: 'cone' } },
  final3Metal: { is: Final3Figure, props: { mode: 'metal' } },
  final3Nan: { is: Final3Figure, props: { mode: 'nan' } },
};

export const CASES: Partial<Record<WorkedCase, { is: AnyCase; part: string }>> = {
  motionInstant: { is: MotionCase as AnyCase, part: 'instant' },
  motionLength: { is: MotionCase as AnyCase, part: 'length' },
  bvhSlabs: { is: BvhCase as AnyCase, part: 'slabs' },
  bvhCount: { is: BvhCase as AnyCase, part: 'count' },
  texUv: { is: TextureCase as AnyCase, part: 'uv' },
  texChecker: { is: TextureCase as AnyCase, part: 'checker' },
  noiseCorners: { is: NoiseCase as AnyCase, part: 'corners' },
  noiseMarble: { is: NoiseCase as AnyCase, part: 'marble' },
  quadPlane: { is: QuadCase as AnyCase, part: 'plane' },
  quadInside: { is: QuadCase as AnyCase, part: 'inside' },
  lampPath: { is: LampCase as AnyCase, part: 'path' },
  lampMean: { is: LampCase as AnyCase, part: 'mean' },
  instHit: { is: InstanceCase as AnyCase, part: 'hit' },
  instOrder: { is: InstanceCase as AnyCase, part: 'order' },
  volHit: { is: VolumeCase as AnyCase, part: 'hit' },
  volShare: { is: VolumeCase as AnyCase, part: 'share' },
  final2Path: { is: Final2Case as AnyCase, part: 'path' },
  final2Noise: { is: Final2Case as AnyCase, part: 'noise' },
  final2Cost: { is: Final2Case as AnyCase, part: 'cost' },
  mcPi: { is: MonteCarloCase as AnyCase, part: 'pi' },
  mcPixel: { is: MonteCarloCase as AnyCase, part: 'pixel' },
  pdfDraw: { is: DensityCase as AnyCase, part: 'draw' },
  pdfNoise: { is: DensityCase as AnyCase, part: 'noise' },
  scBounce: { is: ScatterCase as AnyCase, part: 'bounce' },
  scNoise: { is: DrawNoiseCase as AnyCase, part: 'scattered' },
  dirDraw: { is: DirectionCase as AnyCase, part: 'draw' },
  dirCompare: { is: DirectionCase as AnyCase, part: 'compare' },
  aimBounce: { is: AimCase as AnyCase, part: 'bounce' },
  aimNoiseCase: { is: DrawNoiseCase as AnyCase, part: 'aimed' },
  mixBounce: { is: MixCase as AnyCase, part: 'bounce' },
  mixNoise: { is: DrawNoiseCase as AnyCase, part: 'mixed' },
  final3Ball: { is: Final3Case as AnyCase, part: 'ball' },
  final3Noise: { is: DrawNoiseCase as AnyCase, part: 'final' },
  final3Nan: { is: Final3Case as AnyCase, part: 'nan' },
};
