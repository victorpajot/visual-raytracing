/**
 * Étape provisoire pour valider le gabarit : la scène finale du livre avec les réglages
 * principaux. Elle sera remplacée par l'étape 12 au jalon 3.
 */
import { finalScene } from '../../scenes/final';
import type { StepModule } from '../types';

export const step: StepModule = {
  id: 'apercu',
  order: 199,
  draft: true,
  book: { volume: 1, chapter: 14, version: '4.0.2', anchor: 'wherenext?/afinalrender' },
  params: [
    { id: 'spp', kind: 'range', min: 1, max: 500, step: 1, default: 100, scale: 'log', primary: true },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 50 },
    { id: 'vfov', kind: 'range', min: 5, max: 90, step: 1, default: 20 },
    { id: 'defocus', kind: 'range', min: 0, max: 3, step: 0.1, default: 0.6 },
    { id: 'rays', kind: 'range', min: 0, max: 100, step: 1, default: 1 },
  ],
  scene: (v) => {
    const s = finalScene({ samplesPerPixel: Number(v.spp), maxDepth: Number(v.depth) });
    s.camera.vfov = Number(v.vfov);
    s.camera.defocusAngle = Number(v.defocus);
    return s;
  },
  // Rendus volontairement mauvais : on voit le bruit et le rôle de la profondeur.
  presets: [
    { label: '1 spp', values: { spp: 1 } },
    { label: '4 spp', values: { spp: 4 } },
    { label: '16 spp', values: { spp: 16 } },
    { label: '4 spp · depth 1', values: { spp: 4, depth: 1 } },
    { label: '4 spp · depth 2', values: { spp: 4, depth: 2 } },
  ],
  backstage: '3d',
  backstageOptions: (v) => ({ raysPercent: Number(v.rays) }),
  requires: ['diffuse', 'metal', 'dielectric', 'defocus', 'positionableCamera'],
  texts: {
    fr: {
      title: 'Aperçu : la scène finale',
      concept:
        "Étape provisoire qui sert à valider le gabarit. L'image est calculée dans ton navigateur, sample après sample : elle part bruitée et s'affine sous tes yeux.",
      bridge: 'Camera AA samples, ray depth, FOV, fStop.',
      params: { spp: 'Samples par pixel', depth: 'Profondeur max', vfov: 'Champ vertical (°)', defocus: 'Angle de défocus (°)', rays: 'Rayons affichés (% des pixels)' },
    },
    en: {
      title: 'Preview: the final scene',
      concept:
        'Temporary step used to validate the layout. The image is computed in your browser, sample after sample: it starts noisy and refines before your eyes.',
      bridge: 'Camera AA samples, ray depth, FOV, fStop.',
      params: { spp: 'Samples per pixel', depth: 'Max depth', vfov: 'Vertical FOV (°)', defocus: 'Defocus angle (°)', rays: 'Rays shown (% of pixels)' },
    },
  },
};
