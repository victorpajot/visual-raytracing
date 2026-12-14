<script lang="ts">
  /**
   * Étape 5, idée 3 : plus de samples, moins de bruit. Le même pixel à cheval sur le bord de la sphère
   * (le pixel (16, 3) de l'image 32 × 16), avec de plus en plus de rayons : une pastille par N.
   * « Autres tirages » relance les dés : à gauche la couleur saute, à droite elle ne bouge presque plus.
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import type { Locale } from '../../steps/types';
  import { cssColor, type V } from './rayPixel';
  import { meanColor } from './antialias';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: { redraw: 'Autres tirages', rays: 'rayons', ray: 'rayon', caption: "Le même pixel (sphère rouge à plat, fond bleu) avec de plus en plus de {{rouge:rayons}}. Relance les dés : à gauche la couleur saute d'un tirage à l'autre, à droite elle ne bouge presque plus." },
    en: { redraw: 'Other draws', rays: 'rays', ray: 'ray', caption: 'The same pixel (flat red sphere, blue background) with more and more {{rouge:rays}}. Roll the dice again: on the left the colour jumps from one draw to the next, on the right it hardly moves.' },
  };
  const tx = $derived(typoDeep(L[locale]));

  const VALUES = { width: 32 };
  // Deux décimales suffisent pour voir la couleur se stabiliser.
  const v2 = (c: V) => `[${c.map((x) => String(Math.round(x * 100) / 100)).join(', ')}]`;
  const NS = [1, 2, 4, 8, 16, 32, 64, 128, 256];
  let draw = $state(0);
  const swatches = $derived(NS.map((N) => ({ N, color: meanColor(VALUES, 16, 3, N, draw * 1000, true) })));
</script>

<figure>
  <div class="row" role="img" aria-label={plainText(tx.caption)}>
    {#each swatches as s (s.N)}
      <div class="item">
        <i class="sw" style:background={cssColor(s.color)}></i>
        <span class="n">{s.N} {s.N > 1 ? tx.rays : tx.ray}</span>
        <span class="v">{v2(s.color)}</span>
      </div>
    {/each}
  </div>
  <div class="controls">
    <button onclick={() => (draw = draw + 1)}>🎲 {tx.redraw}</button>
  </div>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 72ch; }
  .row { display: flex; flex-wrap: wrap; gap: 10px; padding: 12px; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; }
  .item { display: flex; flex-direction: column; align-items: center; gap: 4px; flex: 0 0 auto; width: 120px; }
  .sw { display: block; width: 56px; height: 56px; border-radius: 6px; border: 1px solid var(--border); }
  .n { font-family: var(--font-mono); font-size: 0.78rem; color: var(--text); white-space: nowrap; }
  .v { font-family: var(--font-mono); font-size: 0.64rem; color: var(--text-dim); white-space: nowrap; }
  .controls { display: flex; margin-top: 8px; }
  button { font: inherit; font-size: 0.85rem; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    button { min-height: 44px; }
    .item { width: 110px; }
    .v { font-size: 0.6rem; }
  }
</style>
