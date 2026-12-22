<script lang="ts">
  /** Étape 11, idée 3 : l'image, avec l'angle de défocus et la sphère sur laquelle on fait le point. */
  import type { Locale } from '../../steps/types';
  import { defaultValues } from '../../steps/types';
  import { FOCUS_ON, fStop, lensRadius, step } from '../../steps/11-defocus/index';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import MiniImage from './MiniImage.svelte';
  import { n } from './rayPixel';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: {
      angle: 'angle de défocus', focus: 'faire le point sur', targets: ['le verre', 'la mate', 'le métal'], image: "L'image avec ce flou",
      none: 'disque réduit à un point : tout est net', read: (d: string, N: string) => `disque de ${d} mm · f/${N}`,
      caption: "Ouvre l'angle : le disque grandit, le f-stop baisse, et ce qui est hors du plan de netteté s'étale davantage.",
    },
    en: {
      angle: 'defocus angle', focus: 'focus on', targets: ['the glass', 'the matte', 'the metal'], image: 'The image with this blur',
      none: 'disk reduced to a point: everything is sharp', read: (d: string, N: string) => `disk of ${d} mm · f/${N}`,
      caption: 'Open the angle: the disk grows, the f-stop drops, and whatever is off the focus plane spreads further.',
    },
  };
  const tx = $derived(locale === 'fr' ? typoDeep(L.fr) : L.en);
  let defocus = $state(10);
  let focus = $state(FOCUS_ON[1]);
  const values = $derived({ ...defaultValues(step), defocus, focus, depth: 8, spp: 32 });
  const scene = $derived(step.scene(values));
</script>

<figure>
  <MiniImage {scene} label={tx.image} width={240} samples={32} />
  <p class="read">{defocus ? tx.read(n(2 * lensRadius(values)), n(Number(fStop(values).toPrecision(2)))) : tx.none}</p>
  <div class="controls">
    <label><span class="lbl">{tx.angle}</span><input type="range" min="0" max="20" step="1" bind:value={defocus} aria-label={tx.angle} /><span class="val">{defocus}°</span></label>
    <span class="lbl">{tx.focus}{locale === 'fr' ? ' :' : ':'}</span>
    {#each FOCUS_ON as d, k (d)}<button class:on={focus === d} onclick={() => (focus = d)}>{tx.targets[k]}</button>{/each}
  </div>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 480px; }
  .read { margin: 6px 0 0; font: 600 0.82rem var(--font-mono); }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 8px 0; }
  label { flex: 1 1 100%; display: flex; align-items: center; gap: 10px; }
  input { flex: 1; accent-color: var(--rouge); min-height: 32px; }
  .lbl { color: var(--text-dim); font-size: 0.9rem; }
  .val { font: 600 0.8rem var(--font-mono); min-width: 2.6em; text-align: right; }
  button { font: inherit; font-size: 0.85rem; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  button.on { background: var(--rouge); color: var(--encre); border-color: var(--rouge); font-weight: 700; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) { button { min-height: 44px; } }
</style>
