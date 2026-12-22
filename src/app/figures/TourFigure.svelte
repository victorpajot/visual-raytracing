<script lang="ts" module>
  import type { V } from './rayPixel';

  /** Un endroit de l'image : une sphère de la scène, ou un point en fractions de l'image. */
  export type Spot = { c: V; r: number } | { x: number; y: number; r: number };
</script>

<script lang="ts">
  /** L'image d'une scène finale, et la leçon qui explique chaque élément : un bouton par élément, son repère sur l'image. */
  import type { Locale } from '../../steps/types';
  import type { Scene } from '../../engine/scene';
  import { cameraGeometry } from '../../engine/camera';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import ThumbImage from './ThumbImage.svelte';
  import { dot, sub } from './rayPixel';
  import { tup } from './walk';

  let { locale, scene, spots, image, items, start = 0, max = 640 }: { locale: Locale; scene: Scene; spots: Spot[]; image: string; /** Le nom de l'élément, puis sa phrase. */ items: string[][]; start?: number; max?: number } = $props();
  const tx = $derived(locale === 'fr' ? typoDeep({ image, items }) : { image, items });
  // svelte-ignore state_referenced_locally
  let on = $state(start);

  const cam = $derived(cameraGeometry(scene.camera));
  /** Centre et rayon d'un repère, en fractions de la largeur et de la hauteur. */
  const marks = $derived(spots.map((s) => {
    if ('x' in s) return s;
    const d = sub(s.c, tup(cam.center));
    const z = -dot(d, tup(cam.w));
    const k = scene.camera.focusDist / z;
    return { x: 0.5 + (dot(d, tup(cam.u)) * k) / cam.viewportWidth, y: 0.5 - (dot(d, tup(cam.v)) * k) / cam.viewportHeight, r: (s.r * 1.08 * k) / cam.viewportWidth };
  }));
  const A = $derived(scene.camera.aspectRatio);
</script>

<figure style:max-width="{max}px">
  <ThumbImage {scene} {locale} label={tx.image}>
    <svg viewBox="0 0 {A * 100} 100" aria-hidden="true">
      {#each marks as m, k (k)}
        {#if k === on}
          <ellipse class="mark" cx={m.x * A * 100} cy={m.y * 100} rx={m.r * A * 100} ry={Math.min(m.r * A * 100, 48)} />
        {/if}
      {/each}
    </svg>
  </ThumbImage>
  <div class="controls">
    {#each tx.items as it, k (k)}<button class:on={k === on} onclick={() => (on = k)}>{it[0]}</button>{/each}
  </div>
  <figcaption aria-live="polite"><Prose text={tx.items[on][1]} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .mark { fill: none; stroke: var(--rouge); stroke-width: 1; }
  .controls { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
  button { font: inherit; font-size: 0.85rem; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  button.on { background: var(--rouge); color: var(--encre); border-color: var(--rouge); font-weight: 700; }
  figcaption { color: var(--text); font-size: 0.95rem; min-height: 4.6em; }
  @media (max-width: 800px) { button { min-height: 44px; } figcaption { min-height: 6.2em; } }
</style>
