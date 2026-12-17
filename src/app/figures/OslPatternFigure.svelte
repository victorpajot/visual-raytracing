<script lang="ts">
  /**
   * Leçon bonus OSL, idée 2 : un pattern (un damier qui lit P) donne sa couleur à une surface (diffuse).
   * Le réseau en boîtes, l'image rendue par le moteur, et l'échelle du damier à régler.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import FlowFigure from './FlowFigure.svelte';
  import ShaderPreview from './ShaderPreview.svelte';
  import { previewScene } from './osl';
  import { CHECKER_OSL } from './oslIdea';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: {
      pattern: 'pattern', patternSub: 'damier : lit {{rose:P}}, rend 0 ou 1', mix: 'mix(A, B, s)', mixSub: 'la couleur Cs', surface: 'surface', surfaceSub: 'Cs × diffuse(N)',
      scale: 'échelle du damier', waiting: 'rendu…', caption: "Le pattern ne dit rien de la lumière : il fabrique une couleur, que la surface utilise.",
    },
    en: {
      pattern: 'pattern', patternSub: 'checker: reads {{rose:P}}, returns 0 or 1', mix: 'mix(A, B, s)', mixSub: 'the colour Cs', surface: 'surface', surfaceSub: 'Cs × diffuse(N)',
      scale: 'checker scale', waiting: 'rendering…', caption: 'The pattern says nothing about light: it makes a colour, which the surface uses.',
    },
  };
  const tx = $derived(typoDeep(L[locale]));
  let scale = $state(8);
  const scene = $derived(previewScene({ type: 'shader', shader: 'checker', osl: CHECKER_OSL, params: { scale } }, 240, 32));
  const flow = $derived({
    phases: [
      {
        nodes: [
          { title: tx.pattern, sub: tx.patternSub, tone: 'ciel' as const },
          { title: tx.mix, sub: tx.mixSub, tone: 'ciel' as const },
          { title: tx.surface, sub: tx.surfaceSub, tone: 'or' as const },
        ],
      },
    ],
  });
</script>

<figure class="pattern">
  <FlowFigure {flow} />
  <div class="pair">
    <ShaderPreview {scene} alt="checker.osl" waiting={tx.waiting} />
    <div class="ctl" role="group" aria-label={tx.scale}>
      <span>{tx.scale}</span>
      {#each [2, 8, 16] as s (s)}
        <button class:on={scale === s} onclick={() => (scale = s)}>{s}</button>
      {/each}
    </div>
  </div>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  .pattern { margin: 0; display: flex; flex-direction: column; gap: 10px; max-width: 72ch; }
  .pair { display: flex; flex-direction: column; gap: 8px; max-width: 360px; }
  .ctl { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 0.88rem; color: var(--text-dim); }
  .ctl span { margin-right: 4px; }
  .ctl button { font: 600 0.85rem var(--font-mono); padding: 5px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  .ctl button.on { border-color: var(--rouge); color: var(--rouge-texte); }
  figcaption { color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) { .ctl button { min-height: 44px; } }
</style>
