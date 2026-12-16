<script lang="ts">
  /** L'image d'une petite scène, rendue par le moteur de l'app (WebGPU, sinon CPU), via le cache des vignettes. */
  import type { Scene } from '../../engine/scene';
  import { thumbKey, thumbs, useThumb } from './thumb.svelte';

  let { scene, alt, waiting }: { scene: Scene; alt: string; waiting: string } = $props();

  const width = $derived(scene.camera.imageWidth);
  const key = $derived(thumbKey(scene, width));
  $effect(() => useThumb(key, scene, width));
  const shot = $derived(thumbs[key]);
</script>

<div class="preview" style:aspect-ratio={scene.camera.aspectRatio}>
  {#if shot?.url}
    <img src={shot.url} {alt} />
  {:else}
    <span>{waiting}</span>
  {/if}
</div>

<style>
  .preview { width: 100%; background: var(--render-bg); border-radius: 6px; overflow: hidden; display: grid; place-items: center; }
  img { width: 100%; height: 100%; display: block; image-rendering: auto; }
  span { color: var(--encre); font-size: 0.85rem; }
</style>
