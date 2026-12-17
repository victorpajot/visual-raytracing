<script lang="ts">
  /**
   * Leçon bonus OSL, idée « un réseau de nodes » : ce qui se passe à chaque point touché sans OSL (des nodes
   * C++ appelés l'un après l'autre) ou avec OSL (le réseau fusionné et compilé une fois), et l'image rendue
   * par le moteur avec le damier, dont on règle l'échelle.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import FlowFigure from './FlowFigure.svelte';
  import ShaderPreview from './ShaderPreview.svelte';
  import { previewScene } from './osl';
  import { CHECKER_OSL, networkFlows, type NetworkMode } from './oslIdea';

  let { locale }: { locale: Locale } = $props();

  const L = {
    fr: { modes: 'Le moteur', native: 'sans OSL', osl: 'avec OSL', scale: 'échelle du damier', waiting: 'rendu…' },
    en: { modes: 'The renderer', native: 'without OSL', osl: 'with OSL', scale: 'checker scale', waiting: 'rendering…' },
  };
  const tx = $derived(typoDeep(L[locale]));

  let mode: NetworkMode = $state('native');
  let scale = $state(8);
  const flow = $derived(networkFlows[locale][mode]);
  const scene = $derived(previewScene({ type: 'shader', shader: 'checker', osl: CHECKER_OSL, params: { scale } }, 240, 32));
</script>

<figure class="network">
  <div class="seg" role="group" aria-label={tx.modes}>
    <span>{tx.modes}</span>
    <button class:on={mode === 'native'} onclick={() => (mode = 'native')}>{tx.native}</button>
    <button class:on={mode === 'osl'} onclick={() => (mode = 'osl')}>{tx.osl}</button>
  </div>

  <FlowFigure {flow} />

  <div class="preview">
    <ShaderPreview {scene} alt="checker.osl" waiting={tx.waiting} />
    <div class="seg" role="group" aria-label={tx.scale}>
      <span>{tx.scale}</span>
      {#each [2, 8, 16] as s (s)}
        <button class="num" class:on={scale === s} onclick={() => (scale = s)}>{s}</button>
      {/each}
    </div>
  </div>
</figure>

<style>
  .network { margin: 0; display: flex; flex-direction: column; gap: 12px; max-width: 72ch; }
  .seg { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 0.88rem; color: var(--text-dim); }
  .seg span { margin-right: 4px; }
  .seg button { font-weight: 600; font-size: 0.85rem; font-family: inherit; padding: 5px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  .seg button.num { font-family: var(--font-mono); }
  .seg button.on { border-color: var(--rouge); color: var(--rouge-texte); }
  .preview { display: flex; flex-direction: column; gap: 8px; max-width: 360px; }
  @media (max-width: 800px) { .seg button { min-height: 44px; } }
</style>
