<script lang="ts">
  /**
   * Les trois shaders du livre : leur source OSL (le texte gardé dans src/engine/shaders.ts) à côté de l'image
   * que le moteur rend avec eux. Un bouton par shader.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import { SHADERS, RTWEEKEND_H } from '../../engine/shaders';
  import { GALLERY, previewScene } from './osl';
  import ShaderPreview from './ShaderPreview.svelte';

  let { locale }: { locale: Locale } = $props();

  const L = {
    fr: { waiting: 'rendu…', header: 'déclare les closures du livre', render: 'rendu par le moteur de l’app' },
    en: { waiting: 'rendering…', header: 'declares the book’s closures', render: 'rendered by the app’s engine' },
  };
  const tx = $derived(typoDeep(L[locale]));
  let picked = $state(0);
  const item = $derived(GALLERY[picked]);
  const shader = $derived(SHADERS[item.shader]);
  const scene = $derived(previewScene(item.material));
</script>

<figure class="gallery">
  <div class="picker" role="tablist">
    {#each GALLERY as g, k (g.shader)}
      <button role="tab" aria-selected={k === picked} class:on={k === picked} onclick={() => (picked = k)}>{g.shader}.osl</button>
    {/each}
  </div>
  <div class="pair">
    <div class="code">
      <pre><code>{shader.osl}</code></pre>
      {#if shader.osl.includes('#include')}
        <p class="file">rtweekend.h · {tx.header}</p>
        <pre class="header"><code>{RTWEEKEND_H}</code></pre>
      {/if}
    </div>
    <div class="image">
      <ShaderPreview {scene} alt={`${item.shader}.osl`} waiting={tx.waiting} />
      <p class="file">{tx.render}</p>
    </div>
  </div>
</figure>

<style>
  .gallery { margin: 0; display: flex; flex-direction: column; gap: 10px; }
  .picker { display: flex; gap: 6px; flex-wrap: wrap; }
  .picker button { font: 600 0.85rem var(--font-mono); padding: 5px 12px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--sourd); cursor: pointer; }
  .picker button.on { border-color: var(--or); color: var(--or); }
  .pair { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 14px; align-items: start; }
  pre { margin: 0; padding: 12px 14px; background: var(--surface-2); border-radius: 6px; overflow-x: auto; font: 0.82rem/1.5 var(--font-mono); color: var(--text); }
  pre.header { margin-top: 6px; color: var(--sourd); font-size: 0.76rem; }
  .file { margin: 8px 0 0; font-size: 0.78rem; color: var(--pale); }
  @media (max-width: 800px) {
    .pair { grid-template-columns: minmax(0, 1fr); }
    .image { order: -1; }
    pre { font-size: 0.76rem; }
  }
</style>
