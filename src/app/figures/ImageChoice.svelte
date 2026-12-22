<script lang="ts" module>
  import type { Scene } from '../../engine/scene';

  export interface ImageOption {
    /** Le libellé du bouton. */
    name: string;
    scene: Scene;
    /** Ce qu'on voit dans cette image. */
    say: string;
  }
</script>

<script lang="ts">
  /** Une image du moteur et quelques boutons qui changent un seul réglage : ce que ce réglage change à l'image. */
  import type { Locale } from '../../steps/types';
  import { typo, typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import ThumbImage from './ThumbImage.svelte';

  let { locale, label, options, start = 0 }: { locale: Locale; label: string; options: ImageOption[]; start?: number } = $props();
  // svelte-ignore state_referenced_locally
  let k = $state(start);
  const o = $derived(options[k]);
  const say = (s: string) => (locale === 'fr' ? typo(s) : s);
</script>

<figure>
  <ThumbImage scene={o.scene} {locale} label={say(`${label}, ${o.name}`)} />
  <div class="controls">
    <span class="lbl">{say(label + (locale === 'fr' ? ' :' : ':'))}</span>
    {#each options as opt, i (i)}<button class:on={k === i} onclick={() => (k = i)}>{say(opt.name)}</button>{/each}
  </div>
  <figcaption><Prose text={locale === 'fr' ? typoDeep(o.say) : o.say} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 480px; }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 8px 0; }
  .lbl { color: var(--text-dim); font-size: 0.9rem; }
  button { font: inherit; font-size: 0.85rem; padding: 6px 14px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  button.on { background: var(--rouge); color: var(--encre); border-color: var(--rouge); font-weight: 700; }
  figcaption { color: var(--text-dim); font-size: 0.85rem; min-height: 3em; }
  @media (max-width: 800px) { button { min-height: 44px; } }
</style>
