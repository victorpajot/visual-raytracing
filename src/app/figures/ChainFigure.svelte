<script lang="ts">
  /**
   * Étape 6, cas pratique « La chaîne des rebonds » : la couleur de chaque sample comme une chaîne de
   * pastilles (le fond, × ½ par rebond, = la couleur rapportée), puis la moyenne des N samples.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import { cssColor, v3 } from './rayPixel';
  import type { DiffuseCalc, WalkCalc } from './diffuse';

  let { k, c, shown, locale }: { k: 5 | 6; c: DiffuseCalc; shown: WalkCalc[]; locale: Locale } = $props();
  const L = {
    fr: { sky: 'fond', black: 'noir (profondeur max)', more: (m: number) => `… et ${m} autres`, mean: 'moyenne des N samples', bytes: 'octets' },
    en: { sky: 'background', black: 'black (max depth)', more: (m: number) => `… and ${m} more`, mean: 'mean of the N samples', bytes: 'bytes' },
  };
  const tx = $derived(typoDeep(L[locale]));
  const S = 20, ROW = 30;
  const factor = (w: WalkCalc) => (w.bounces.length === 0 ? '' : w.bounces.length === 1 ? ' × 0.5' : ` × 0.5^${w.bounces.length}`);
  const rows = $derived(shown.length + (c.spp > shown.length ? 1 : 0));
  const H5 = $derived(12 + rows * ROW);
  // Ligne 6 : jusqu'à 16 pastilles, puis « … », et la moyenne en grand.
  const swatches = $derived(c.samples.slice(0, 16));
</script>

{#if k === 5}
  <svg viewBox="0 0 420 {H5}" role="img" aria-hidden="true">
    {#each shown as w, i (i)}
      {@const y = 8 + i * ROW}
      <text class="code dim" x="6" y={y + 15}>color_{w.s}</text>
      <text class="code" x="68" y={y + 15}>=</text>
      {#if w.sky}
        <rect class="sw" x="82" y={y} width={S} height={S} fill={cssColor(w.sky)} />
        <text class="code" x="108" y={y + 15}>{tx.sky}{factor(w)}  =</text>
        <rect class="sw" x={108 + 7.2 * (tx.sky.length + factor(w).length + 3) + 4} y={y} width={S} height={S} fill={cssColor(w.color)} />
        <text class="code" x={108 + 7.2 * (tx.sky.length + factor(w).length + 3) + 4 + S + 6} y={y + 15}>{v3(w.color)}</text>
      {:else}
        <rect class="sw" x="82" y={y} width={S} height={S} fill="rgb(0,0,0)" />
        <text class="code" x="108" y={y + 15}>{tx.black}  =  [0, 0, 0]</text>
      {/if}
    {/each}
    {#if c.spp > shown.length}
      <text class="code dim" x="6" y={8 + shown.length * ROW + 15}>{tx.more(c.spp - shown.length)}</text>
    {/if}
  </svg>
{:else}
  <svg viewBox="0 0 420 118" role="img" aria-hidden="true">
    {#each swatches as w, i (i)}
      <rect class="sw" x={6 + i * 24} y="8" width={S} height={S} fill={cssColor(w.color)} />
    {/each}
    {#if c.spp > 16}<text class="code dim" x={6 + 16 * 24} y="23">…</text>{/if}
    <text class="code dim" x="6" y="48">{tx.mean}{locale === 'fr' ? '\u00A0' : ''}: sum × (1 / {c.spp})</text>
    <rect class="sw big" x="6" y="58" width="52" height="52" fill={cssColor(c.mean)} />
    <text class="code" x="68" y="78">pixel_color = {v3(c.mean)}</text>
    <text class="code dim" x="68" y="98">{tx.bytes}{locale === 'fr' ? '\u00A0' : ''}: {c.bytes.join(' ')}</text>
  </svg>
{/if}

<style>
  svg { width: 100%; max-width: 420px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; margin: 4px 0; }
  .sw { stroke: var(--texte); stroke-width: 1.2; rx: 3; }
  .sw.big { stroke-width: 2; rx: 6; }
  .code { fill: var(--texte); font: 500 12px var(--font-mono); }
  .code.dim { fill: var(--pale); }
</style>
