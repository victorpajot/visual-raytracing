<script lang="ts">
  /**
   * Étape 7, cas pratique 3 : un dessin par ligne.
   *  k = 0 : la couleur linéaire du pixel, ses trois composantes en barres ;
   *  k = 1 : la racine carrée, sur une barre à deux graduations (linéaire au-dessus, encodé en dessous) ;
   *  k = 2 : les octets écrits, et la même couleur sans l'encodage.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import { n, cssColor } from './rayPixel';
  import type { GammaCalc } from './lambert';
  import { linearToGamma } from '../../engine/output';

  let { k, g, locale }: { k: 0 | 1 | 2; g: GammaCalc; locale: Locale } = $props();

  const L = {
    fr: { lin: 'linéaire', enc: 'encodé', chans: ['rouge', 'vert', 'bleu'], raw: 'sans gamma', withG: 'avec gamma', bytes: 'octets' },
    en: { lin: 'linear', enc: 'encoded', chans: ['red', 'green', 'blue'], raw: 'without gamma', withG: 'with gamma', bytes: 'bytes' },
  };
  const t = $derived(typoDeep(L[locale]));

  const W = 400, HT = 236;
  const x0 = 70, x1 = 350;
  /** Fin des barres de l'étape 0, qui gardent la place de leur valeur à droite. */
  const xb = 334;
  const X = (v: number) => x0 + v * (x1 - x0);
  const CH = ['rouge', 'vert', 'bleu'];
  const grey = (v: number) => `rgb(${255 * v}, ${255 * v}, ${255 * v})`;
  const shown = $derived(cssColor(g.encoded));
  const flat = $derived(cssColor(g.linear));
  const MARKS = [0, 0.25, 0.5, 0.75, 1];
</script>

<svg viewBox="0 0 {W} {HT}" role="img" class="step-fig" data-step={k}>
  <defs>
    <linearGradient id="gsf-ramp" x1="0" y1="0" x2="1" y2="0">
      {#each [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] as v (v)}
        <stop offset={v} stop-color={grey(linearToGamma(v))} />
      {/each}
    </linearGradient>
  </defs>

  {#if k === 0}
    <!-- Les trois composantes linéaires, en barres -->
    {#each g.linear as c, i (i)}
      {@const y = 40 + i * 42}
      <text class="code {CH[i]}" x={x0 - 10} y={y + 14} text-anchor="end">{t.chans[i]}</text>
      <!-- La barre s'arrête à xb : la valeur à sa droite tient dans le cadre à la taille du téléphone. -->
      <rect class="track" x={x0} y={y} width={xb - x0} height="20" />
      <rect class="fill {CH[i]}" x={x0} y={y} width={(xb - x0) * c} height="20" />
      <text class="code" x={xb + 8} y={y + 14}>{n(c)}</text>
    {/each}
    <rect class="swatch" x={x0} y="170" width="60" height="30" fill={flat} />
    <text class="code pale" x={x0 + 70} y="190">{t.lin}</text>
  {:else if k === 1}
    <!-- Une barre, deux graduations : la valeur linéaire au-dessus, la valeur encodée en dessous -->
    <text class="dim" x={x0} y="52">{t.lin}</text>
    <rect class="bar" x={x0} y="96" width={x1 - x0} height="24" fill="url(#gsf-ramp)" />
    {#each MARKS as m (m)}
      {@const px = X(m)}
      <line class="tick" x1={px} y1="86" x2={px} y2="130" />
      <text class="code small" x={px} y="80" text-anchor="middle">{m}</text>
      <text class="code small" x={px} y="146" text-anchor="middle">{n(linearToGamma(m))}</text>
    {/each}
    <text class="dim" x={x0} y="170">{t.enc}</text>
    {#each g.linear as c, i (i)}
      <line class="mark {CH[i]}" x1={X(c)} y1="92" x2={X(c)} y2="124" />
      <circle class="dot {CH[i]}" cx={X(c)} cy="108" r="5" />
    {/each}
  {:else}
    <!-- Les octets écrits, et la même couleur sans l'encodage -->
    <rect class="swatch big" x="56" y="44" width="110" height="72" fill={flat} />
    <text class="code pale" x="111" y="134" text-anchor="middle">{t.raw}</text>
    <text class="code pale" x="111" y="152" text-anchor="middle">{g.raw.join(' ')}</text>
    <rect class="swatch big red-edge" x="234" y="44" width="110" height="72" fill={shown} />
    <text class="code red" x="289" y="134" text-anchor="middle">{t.withG}</text>
    <text class="code red" x="289" y="152" text-anchor="middle">{g.bytes.join(' ')}</text>
    <text class="code" x="200" y="88" text-anchor="middle">→</text>
    <text class="code pale" x="200" y="186" text-anchor="middle">{t.bytes}</text>
  {/if}

  <rect class="legend-bg" x="0" y={HT - 26} width={W} height="26" />
  {#if k === 0}
    <text class="code lg red" x="10" y={HT - 9}>pixel_color = [{g.linear.map(n).join(', ')}]</text>
  {:else if k === 1}
    <text class="code lg red" x="10" y={HT - 9}>√pixel_color = [{g.encoded.map(n).join(', ')}]</text>
  {:else}
    <text class="code lg red" x="10" y={HT - 9}>{t.bytes} {g.bytes.join(' ')}   ({t.raw} {g.raw.join(' ')})</text>
  {/if}
</svg>

<style>
  svg { width: 100%; max-width: 420px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; margin: 4px 0; user-select: none; }
  .track { fill: var(--surface-2); stroke: var(--border); }
  .fill.rouge { fill: color-mix(in srgb, var(--rouge) 70%, white); }
  .fill.vert { fill: var(--vert); }
  .fill.bleu { fill: var(--ciel); }
  .bar { stroke: var(--sourd); }
  .tick { stroke: var(--sourd); stroke-width: 1; }
  .mark { stroke-width: 3; }
  .mark.rouge { stroke: var(--rouge); }
  .mark.vert { stroke: var(--vert); }
  .mark.bleu { stroke: var(--ciel); }
  .dot { stroke: var(--encre); stroke-width: 1.5; }
  .dot.rouge { fill: var(--rouge); }
  .dot.vert { fill: var(--vert); }
  .dot.bleu { fill: var(--ciel); }
  .swatch { stroke: var(--border); }
  .swatch.big { stroke-width: 1.5; }
  .swatch.red-edge { stroke: var(--rouge); stroke-width: 2; }
  .code { fill: var(--texte); font: 500 11.5px var(--font-mono); }
  .code.small { font-size: 10px; }
  .code.pale, .pale { fill: var(--pale); }
  .code.red, .red { fill: var(--rouge); }
  .code.rouge { fill: var(--rouge-texte); }
  .code.vert { fill: var(--vert); }
  .code.bleu { fill: var(--ciel); }
  .dim { fill: var(--sourd); font: 11px var(--font); }
  .legend-bg { fill: var(--encre); }
  @media (max-width: 800px) {
    .code { font-size: 12.5px; }
    .code.lg { font-size: 12px; }
    .code.small { font-size: 11px; }
  }
</style>
