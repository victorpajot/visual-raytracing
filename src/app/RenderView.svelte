<script lang="ts">
  import type { Scene } from '../engine/scene';
  import type { Locale } from '../steps/types';
  import { ProgressiveRender, type Progress } from './progressive';
  import { uiText } from './i18n.svelte';

  export interface Pick {
    i: number;
    j: number;
    width: number;
    height: number;
    /** Samples déjà accumulés : l'inspecteur rejoue exactement ceux-là. */
    samples: number;
    /** Couleur affichée (8 bits). */
    displayed: [number, number, number];
  }

  let {
    scene,
    locale,
    selected = null,
    onpick,
    onwidth,
    fixedWidth,
    hold = false,
  }: {
    scene: Scene;
    locale: Locale;
    selected?: { i: number; j: number; width: number } | null;
    onpick?: (p: Pick) => void;
    onwidth?: (w: number) => void;
    /** Résolution imposée par l'étape (affichée en gros pixels) au lieu de suivre l'écran. */
    fixedWidth?: number;
    /**
     * La zone est affichée en vignette ou masquée (onglets mobiles) : on garde la résolution
     * de rendu au lieu de la recalculer sur la taille de la vignette, sinon changer d'onglet
     * relancerait le rendu à une autre résolution.
     */
    hold?: boolean;
  } = $props();

  let canvas: HTMLCanvasElement;
  let box: HTMLDivElement;
  let progress = $state<Progress | null>(null);
  let renderer: ProgressiveRender | null = null;
  let boxWidth = $state(0);
  /** Incrémenté à chaque changement de taille de la zone, même quand la résolution est figée. */
  let layoutTick = $state(0);

  /** Largeur de rendu : taille affichée × densité d'écran, plafonnée (budget mobile). */
  const renderWidth = $derived.by(() => {
    if (fixedWidth) return fixedWidth;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const cap = matchMedia('(max-width: 800px)').matches ? 640 : 1200;
    return Math.max(64, Math.min(cap, Math.round((boxWidth * dpr) / 8) * 8));
  });

  $effect(() => onwidth?.(renderWidth));

  /** Position du contenu du canvas (object-fit: contain) dans son rectangle. */
  function contentBox() {
    const r = canvas.getBoundingClientRect();
    const scale = Math.min(r.width / canvas.width, r.height / canvas.height);
    const w = canvas.width * scale,
      h = canvas.height * scale;
    return { left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, scale };
  }

  // Un glissé (défilement au doigt) n'est pas un clic : on ne sélectionne pas de pixel.
  let downAt: { x: number; y: number } | null = null;
  function pick(e: PointerEvent) {
    const moved = downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 10;
    downAt = null;
    if (moved || !progress || !canvas.width) return;
    const b = contentBox();
    const i = Math.floor((e.clientX - b.left) / b.scale);
    const j = Math.floor((e.clientY - b.top) / b.scale);
    if (i < 0 || j < 0 || i >= canvas.width || j >= canvas.height) return;
    emitPick(i, j);
  }

  function emitPick(i: number, j: number) {
    if (!progress) return;
    const d = canvas.getContext('2d')!.getImageData(i, j, 1, 1).data;
    onpick?.({ i, j, width: canvas.width, height: canvas.height, samples: progress.samples, displayed: [d[0], d[1], d[2]] });
  }

  let marker = $state<{ x: number; y: number; size: number } | null>(null);
  $effect(() => {
    void progress; // recalcule si l'image change de taille
    void boxWidth;
    void layoutTick;
    if (!selected || !canvas || selected.width !== canvas.width) {
      marker = null;
      return;
    }
    const b = contentBox();
    const host = box.getBoundingClientRect();
    marker = { x: b.left - host.left + selected.i * b.scale, y: b.top - host.top + selected.j * b.scale, size: Math.max(6, b.scale) };
  });

  $effect(() => {
    renderer = new ProgressiveRender(canvas, (p) => {
      progress = p;
      // Le pixel sélectionné suit le rendu : nouveaux samples, nouvelle couleur affichée.
      // Si la résolution a changé (aperçu → pleine résolution), on garde le même point de l'image.
      if (selected) {
        const k = p.width / selected.width;
        emitPick(Math.min(p.width - 1, Math.floor((selected.i + 0.5) * k)), Math.min(p.height - 1, Math.floor((selected.j + 0.5) * k)));
      }
    });
    const ro = new ResizeObserver(([e]) => {
      layoutTick++;
      const w = e.contentRect.width;
      // Zone masquée (largeur 0) ou en vignette : la résolution de rendu ne change pas,
      // sauf s'il n'y en a pas encore (vignette affichée avant la vue principale).
      if (w > 0 && (!hold || !boxWidth)) boxWidth = w;
    });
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
  <canvas bind:this={canvas} onpointerdown={(e) => (downAt = { x: e.clientX, y: e.clientY })} onpointerup={pick}></canvas>
  {#if marker}
    <div class="marker" style:left="{marker.x}px" style:top="{marker.y}px" style:width="{marker.size}px" style:height="{marker.size}px"></div>
  {/if}
  {#if progress}
    <div class="hud">
      <!-- Les samples n'apparaissent qu'à partir de l'antialiasing (plusieurs par pixel) : avant, le mot n'est pas encore introduit. -->
      {progress.engine === 'gpu' ? uiText(locale, 'engineGpu') : uiText(locale, 'engineCpu')}
      · {progress.width}×{progress.height}{#if progress.target > 1}&nbsp;· {progress.samples}/{progress.target} {uiText(locale, 'samples')}{/if}
      · {(progress.ms / 1000).toFixed(1).replace('.', locale === 'fr' ? ',' : '.')} s
    </div>
  {/if}
</div>

<style>
  .render-view { position: relative; width: 100%; height: 100%; display: grid; place-items: center; }
  canvas { max-width: 100%; max-height: 100%; width: 100%; object-fit: contain; image-rendering: pixelated; display: block; }
  canvas { cursor: crosshair; }
  .marker { position: absolute; outline: 2px solid #fff; box-shadow: 0 0 0 3px #000a; pointer-events: none; }
  .hud { position: absolute; left: 8px; bottom: 8px; font-size: 0.75rem; font-family: var(--font-mono); background: rgb(0 0 0 / 0.6); color: #fff; padding: 4px 8px; border-radius: 6px; }
</style>
