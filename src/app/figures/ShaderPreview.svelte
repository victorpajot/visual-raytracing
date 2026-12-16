<script lang="ts">
  /** L'image d'une petite scène, rendue par le moteur de l'app (WebGPU, sinon CPU), via le cache des vignettes. */
  import type { Scene } from '../../engine/scene';
  import { thumbKey, thumbs, useThumb } from './thumb.svelte';

  let { scene, alt, waiting }: { scene: Scene; alt: string; waiting: string } = $props();

  const width = $derived(scene.camera.imageWidth);
  const key = $derived(thumbKey(scene, width));
  $effect(() => useThumb(key, scene, width));
  const shot = $derived(thumbs[key]);
  // Pendant qu'une nouvelle image se rend, on garde la précédente (pas de « rendu… » à chaque réglage).
  let last = $state('');
  $effect(() => {
    if (shot?.url) last = shot.url;
  });
  const url = $derived(shot?.url || last);
</script>

<div class="preview" style:aspect-ratio={scene.camera.aspectRatio}>
  {#if url}
    <img src={url} {alt} class:stale={!shot?.url} />
  {:else}
    <span>{waiting}</span>
  {/if}
</div>

<style>
  .preview { width: 100%; background: var(--render-bg); border-radius: 6px; overflow: hidden; display: grid; place-items: center; }
  img { width: 100%; height: 100%; display: block; image-rendering: auto; transition: opacity 0.2s; }
  img.stale { opacity: 0.6; }
  span { color: var(--encre); font-size: 0.85rem; }
</style>
