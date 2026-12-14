<script lang="ts">
  /**
   * Étape 4, « Peindre la normale » : trois barres, une par composante de n (x, y, z), graduées
   * de −1 à 1 ; à la ligne suivante (k = 5), la seconde graduation 0..1 et la pastille de la
   * couleur obtenue. Même gabarit que FitMixFigure (400 × 236, légende en bas).
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import { n, v3, cssColor, type V } from './rayPixel';

  let { k, normal, color, locale }: { k: 4 | 5; normal: V | null; color: V | null; locale: Locale } = $props();

  const L = {
    fr: { comps: ['x, vers la droite', 'y, vers le haut', 'z, vers toi'], chans: ['x → rouge', 'y → vert', 'z → bleu'], miss: 'le rayon rate : pas de normale', result: 'color' },
    en: { comps: ['x, to the right', 'y, up', 'z, towards you'], chans: ['x → red', 'y → green', 'z → blue'], miss: 'the ray misses: no normal', result: 'color' },
  };
  const t = $derived(typoDeep(L[locale]));

  const W = 400, HT = 236;
  const x0 = 110, x1 = 300;
  const X = (v: number) => x0 + ((v + 1) / 2) * (x1 - x0);
  const rowY = (i: number) => 52 + i * 52;
  const CH = ['#ff6b6b', '#5ad38a', '#8fd3ff'];
  const uid = $derived(`psf${k}`);
  const sky = $derived(color ? cssColor(color) : 'transparent');
</script>

<svg viewBox="0 0 {W} {HT}" role="img" class="paint-fig" data-step={k}>
  <defs>
    {#each CH as ch, i (i)}
      <linearGradient id="{uid}-g{i}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#000" />
        <stop offset="1" stop-color={ch} />
      </linearGradient>
    {/each}
  </defs>
  {#each [0, 1, 2] as i (i)}
    {@const y = rowY(i)}
    {@const v = normal ? normal[i] : null}
    {#if k === 5}<text class="code" x="10" y={y + 12} style:fill={CH[i]}>{t.chans[i]}</text>{:else}<text class="dim" x="10" y={y + 12}>{t.comps[i]}</text>{/if}
    <rect class="bar" x={x0} y={y} width={x1 - x0} height="16" fill={k === 5 ? `url(#${uid}-g${i})` : 'var(--surface-2)'} />
    {#each [-1, 0, 1] as m (m)}
      <line class="tick" x1={X(m)} y1={y - 4} x2={X(m)} y2={y + 20} />
      <text class="code small" x={X(m)} y={y - 8} text-anchor="middle">{m === -1 ? '−1' : m}</text>
      {#if k === 5}<text class="code small pale" x={X(m)} y={y + 32} text-anchor="middle">{m === -1 ? '0' : m === 0 ? '0.5' : '1'}</text>{/if}
    {/each}
    {#if v !== null}
      <line class="mark" x1={X(v)} y1={y - 3} x2={X(v)} y2={y + 19} />
      <circle class="dot" cx={X(v)} cy={y + 8} r="5" />
      <text class="code red" x={x1 + 14} y={y + 12}>{k === 5 ? n((v + 1) / 2) : n(v)}</text>
    {/if}
  {/each}

  <rect class="legend-bg" x="0" y={HT - 23} width={W} height="23" />
  {#if normal && color}
    {#if k === 4}
      <text class="code lg" x="10" y={HT - 8}><tspan class="turquoise">n = {v3(normal)}</tspan></text>
    {:else}
      <text class="code lg" x="10" y={HT - 8}><tspan class="red">{t.result} = {v3(color)}</tspan></text>
      <rect class="swatch" x="336" y={HT - 20} width="54" height="14" fill={sky} />
    {/if}
  {:else}
    <text class="code lg pale" x="10" y={HT - 8}>{t.miss}</text>
  {/if}
</svg>

<style>
  svg { width: 100%; max-width: 420px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; margin: 4px 0; user-select: none; }
  .bar { stroke: var(--sourd); }
  .tick { stroke: var(--sourd); stroke-width: 1; }
  .mark { stroke: var(--rouge); stroke-width: 3; }
  .dot { fill: var(--rouge); stroke: var(--encre); stroke-width: 1.5; }
  .code { fill: var(--texte); font: 500 11.5px var(--font-mono); }
  .code.pale, .pale { fill: var(--pale); }
  .code.red, .red { fill: var(--rouge); }
  .turquoise { fill: var(--turquoise); }
  .dim { fill: var(--sourd); font: 11px var(--font); }
  .small { font-size: 10px; }
  .legend-bg { fill: var(--encre); }
  .swatch { stroke: var(--border); }
  @media (max-width: 800px) {
    .code { font-size: 12.5px; }
    .code.lg { font-size: 12px; }
    .dim { font-size: 12px; }
    .small { font-size: 11px; }
  }
</style>
