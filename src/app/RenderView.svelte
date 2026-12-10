<script lang="ts">
  import type { Scene } from '../engine/scene';
  import type { Locale } from '../steps/types';
  import { ProgressiveRender, type Progress } from './progressive';
  import { uiText } from './i18n.svelte';

  let { scene, locale }: { scene: Scene; locale: Locale } = $props();

  let canvas: HTMLCanvasElement;
  let box: HTMLDivElement;
  let progress = $state<Progress | null>(null);
  let renderer: ProgressiveRender | null = null;
  let boxWidth = $state(0);

  /** Largeur de rendu : taille affichée × densité d'écran, plafonnée (budget mobile). */
  const renderWidth = $derived.by(() => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const cap = matchMedia('(max-width: 800px)').matches ? 640 : 1200;
    return Math.max(64, Math.min(cap, Math.round((boxWidth * dpr) / 8) * 8));
  });

  $effect(() => {
    renderer = new ProgressiveRender(canvas, (p) => (progress = p));
    const ro = new ResizeObserver(([e]) => (boxWidth = e.contentRect.width));
    ro.observe(box);
    return () => {
      ro.disconnect();
      renderer?.cancel();
    };
  });

  // Relance avec un léger délai pour ne pas relancer à chaque pixel de curseur.
  $effect(() => {
    const s = $state.snapshot(scene) as Scene;
    const w = renderWidth;
    if (!boxWidth) return;
    const id = setTimeout(() => renderer?.render(s, w), 30);
    return () => clearTimeout(id);
  });
</script>

<div class="render-view" bind:this={box}>
  <canvas bind:this={canvas}></canvas>
  {#if progress}
    <div class="hud">
      {progress.engine === 'gpu' ? uiText(locale, 'engineGpu') : uiText(locale, 'engineCpu')}
      · {progress.width}×{progress.height} · {progress.samples}/{progress.target} {uiText(locale, 'samples')}
      · {(progress.ms / 1000).toFixed(1)} s
    </div>
  {/if}
</div>

<style>
  .render-view { position: relative; width: 100%; height: 100%; display: grid; place-items: center; }
  canvas { max-width: 100%; max-height: 100%; width: 100%; object-fit: contain; image-rendering: pixelated; display: block; }
  .hud { position: absolute; left: 8px; bottom: 8px; font-size: 0.75rem; font-family: var(--font-mono); background: rgb(0 0 0 / 0.6); color: #fff; padding: 4px 8px; border-radius: 6px; }
</style>
