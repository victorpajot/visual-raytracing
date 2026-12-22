<script lang="ts">
  /** Étape 12, idée 3 : la même image avec de plus en plus de rebonds autorisés. */
  import type { Locale } from '../../steps/types';
  import { defaultValues } from '../../steps/types';
  import { step } from '../../steps/12-final/index';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import ThumbImage from './ThumbImage.svelte';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: {
      depth: 'max_depth', image: 'La scène finale à cette profondeur',
      say: {
        1: "Seuls les {{rouge:rayons}} qui voient le ciel directement rapportent de la lumière. Tout objet touché est noir.",
        2: "Un rebond : les surfaces mates sont éclairées par le ciel. Le verre est presque noir, car il faut deux passages pour le traverser : on n'y voit que ses reflets.",
        3: "Deux rebonds : le verre laisse passer le ciel et le métal montre le sol. Le sol vu à travers le verre reste noir.",
        5: "Quatre rebonds : le décor apparaît à travers le verre, et les creux entre les sphères s'éclaircissent.",
        50: "La valeur du livre. La différence avec 5 est faible : chaque rebond de plus apporte moins de lumière que le précédent.",
      } as Record<number, string>,
    },
    en: {
      depth: 'max_depth', image: 'The final scene at this depth',
      say: {
        1: 'Only the {{rouge:rays}} that see the sky directly bring light back. Any object hit is black.',
        2: 'One bounce: matte surfaces are lit by the sky. Glass is almost black, since it takes two crossings to get through it: only its reflections show.',
        3: 'Two bounces: glass lets the sky through and metal shows the ground. The ground seen through glass is still black.',
        5: 'Four bounces: the surroundings appear through the glass, and the gaps between spheres get brighter.',
        50: 'The value of the book. The difference with 5 is small: each extra bounce brings less light than the one before.',
      } as Record<number, string>,
    },
  };
  const tx = $derived(locale === 'fr' ? typoDeep(L.fr) : L.en);
  let depth = $state(2);
  const scene = $derived(step.scene({ ...defaultValues(step), width: 480, spp: 32, depth }));
</script>

<figure>
  <ThumbImage {scene} {locale} label={tx.image} />
  <div class="controls">
    <span class="lbl">{tx.depth}{locale === 'fr' ? ' :' : ':'}</span>
    {#each [1, 2, 3, 5, 50] as d (d)}<button class:on={depth === d} onclick={() => (depth = d)}>{d}</button>{/each}
  </div>
  <figcaption><Prose text={tx.say[depth]} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 480px; }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 8px 0; }
  .lbl { color: var(--text-dim); font: 0.85rem var(--font-mono); }
  button { font: inherit; font-size: 0.85rem; padding: 6px 14px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  button.on { background: var(--rouge); color: var(--encre); border-color: var(--rouge); font-weight: 700; }
  figcaption { color: var(--text-dim); font-size: 0.85rem; min-height: 3em; }
  @media (max-width: 800px) { button { min-height: 44px; } }
</style>
