<script lang="ts">
  /** L'image d'une scène rendue par le moteur (thumb.svelte.ts), avec un calque facultatif par-dessus. */
  import type { Snippet } from 'svelte';
  import type { Scene } from '../../engine/scene';
  import type { Locale } from '../../steps/types';
  import { thumbKey, thumbs, useThumb } from './thumb.svelte';

  let { scene, label, locale, children }: { scene: Scene; label: string; locale: Locale; children?: Snippet } = $props();
  const width = $derived(scene.camera.imageWidth);
  const key = $derived(thumbKey(scene, width));
  $effect(() => useThumb(key, scene, width));
  /** La dernière image arrivée reste affichée le temps que la suivante commence. */
  let last = $state('');
  const url = $derived(thumbs[key]?.url ?? '');
  $effect(() => {
    if (url) last = url;
  });
</script>

<div class="box" style:aspect-ratio={scene.camera.aspectRatio}>
  {#if url || last}<img src={url || last} alt={label} class:stale={!url} />{:else}<span>{locale === 'fr' ? 'rendu…' : 'rendering…'}</span>{/if}
  {@render children?.()}
</div>

<style>
  .box { position: relative; width: 100%; display: grid; place-items: center; background: var(--surface); border-radius: 8px; overflow: hidden; border: 1px solid var(--border); }
  img { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  img.stale { opacity: 0.55; }
  span { color: var(--text-dim); font-size: 0.85rem; }
</style>
