<script lang="ts">
  /**
   * Étape 5, cas pratique 2 « La moyenne » : les N couleurs rapportées par les rayons du pixel choisi,
   * une ligne de calcul à la fois (k) :
   *  4 : les N pastilles, additionnées : la somme (des nombres, pas encore une couleur) ;
   *  5 : la somme multipliée par 1 / N : la couleur du pixel, une seule pastille ;
   *  6 : le clamp, puis les trois octets du PPM.
   * Rouge = le résultat de la ligne.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import { n, v3, cssColor } from './rayPixel';
  import type { AntialiasCalc } from './antialias';

  let { k, c, locale }: { k: 4 | 5 | 6; c: AntialiasCalc; locale: Locale } = $props();

  const L = {
    fr: { sum: 'sum', mean: 'pixel_color', bytes: 'octets', more: (m: number) => `+ ${m} …`, clamp: 'clamp(…, 0, 1)' },
    en: { sum: 'sum', mean: 'pixel_color', bytes: 'bytes', more: (m: number) => `+ ${m} …`, clamp: 'clamp(…, 0, 1)' },
  };
  const t = $derived(typoDeep(L[locale]));

  const W = 400, HT = 150;
  // Jusqu'à 8 pastilles dessinées ; au-delà, les 7 premières et « + m … ».
  const MAX = 8;
  const shown = $derived(c.spp <= MAX ? c.samples : c.samples.slice(0, MAX - 1));
  const hidden = $derived(c.spp - shown.length);
  const slots = $derived(shown.length + (hidden ? 1 : 0));
  const area = $derived(k === 4 ? 380 : 250);
  const sw = $derived(Math.min(40, Math.floor((area - 10) / slots) - 10));
  const xAt = (m: number) => 10 + m * (sw + 10);
  const yS = 36;
  const big = { x: 320, y: 22, s: 64 };
</script>

<svg viewBox="0 0 {W} {HT}" role="img" class="mean-fig" data-step={k}>
  {#if k < 6}
    {#each shown as s, m (s.s)}
      <rect class="sw" x={xAt(m)} y={yS} width={sw} height={sw} fill={cssColor(s.color)} />
      <text class="code small" x={xAt(m) + sw / 2} y={yS + sw + 14} text-anchor="middle">{s.s}</text>
      {#if k === 4 && m < slots - 1}<text class="code op" x={xAt(m) + sw + 2} y={yS + sw / 2 + 4} text-anchor="middle">+</text>{/if}
    {/each}
    {#if hidden}
      <text class="code pale" x={xAt(shown.length) + 2} y={yS + sw / 2 + 4}>{t.more(hidden)}</text>
    {/if}
  {/if}

  {#if k === 5}
    <!-- ÷ N → la pastille de la moyenne -->
    <text class="code op" x="275" y={yS + sw / 2 + 4} text-anchor="middle">× 1/{c.spp} →</text>
    <rect class="sw big" x={big.x} y={big.y} width={big.s} height={big.s} fill={cssColor(c.mean)} />
    <text class="code red" x={big.x + big.s / 2} y={big.y + big.s + 16} text-anchor="middle">{t.mean}</text>
  {:else if k === 6}
    <rect class="sw big" x="40" y={big.y} width={big.s} height={big.s} fill={cssColor(c.clamped)} />
    <text class="code pale" x={40 + big.s / 2} y={big.y + big.s + 16} text-anchor="middle">{t.clamp}</text>
    <text class="code op" x="150" y={big.y + big.s / 2 + 4} text-anchor="middle">× 255.999 →</text>
    <rect class="ppm" x="200" y={big.y + 8} width="180" height="48" />
    <text class="code lg red" x="290" y={big.y + 38} text-anchor="middle">{c.bytes.join('  ')}</text>
    <text class="code small pale" x="290" y={big.y + big.s + 16} text-anchor="middle">{t.bytes} (PPM)</text>
  {/if}

  <rect class="legend-bg" x="0" y={HT - 23} width={W} height="23" />
  {#if k === 4}
    <text class="code lg red" x="10" y={HT - 8}>{t.sum} = {v3(c.sum)}</text>
  {:else if k === 5}
    <text class="code lg red" x="10" y={HT - 8}>{t.mean} = {v3(c.mean)}</text>
  {:else}
    <text class="code lg red" x="10" y={HT - 8}>{c.bytes.map((b) => n(b)).join(' ')}</text>
  {/if}
</svg>

<style>
  svg { width: 100%; max-width: 420px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; margin: 4px 0; user-select: none; }
  .sw { stroke: var(--border); rx: 4; }
  .sw.big { stroke: var(--rouge); stroke-width: 2; }
  .ppm { fill: var(--encre); stroke: var(--border); rx: 6; }
  .code { fill: var(--texte); font: 500 11.5px var(--font-mono); }
  .code.small { font-size: 10px; }
  .code.op { font-size: 13px; fill: var(--sourd); }
  .code.pale, .pale { fill: var(--pale); }
  .code.red, .red { fill: var(--rouge); }
  .code.lg { font-size: 12.5px; }
  .legend-bg { fill: var(--encre); }
  @media (max-width: 800px) {
    .code { font-size: 12.5px; }
    .code.small { font-size: 11px; }
    .code.lg { font-size: 12px; }
  }
</style>
