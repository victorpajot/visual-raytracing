<script lang="ts">
  /**
   * Étape 2, cas pratique « La couleur du fond », deux schémas :
   * k = 9  : le fit de y (−1..1, la hauteur du rayon) vers a (0..1) : une seule barre, deux graduations.
   * k = 10 : le mélange dosé par a : (1 − a) parts de blanc, a parts de bleu, et la couleur obtenue.
   * Même gabarit que RayStepFigure (400 × 236, légende « nom = valeur » en bas).
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import { n, v3, cssColor, type RayPixelCalc, type V } from './rayPixel';

  let { k, c, locale }: { k: 9 | 10; c: RayPixelCalc; locale: Locale } = $props();

  const L = {
    fr: {
      down: 'vers le bas', flat: 'horizontal', up: 'vers le haut', yAxis: 'y, la hauteur du rayon', aAxis: 'a, le dosage',
      same: 'même position, deux graduations', white: 'blanc', blue: 'bleu', result: 'couleur du pixel', parts: 'parts de',
    },
    en: {
      down: 'downwards', flat: 'level', up: 'upwards', yAxis: 'y, the height of the ray', aAxis: 'a, the mix amount',
      same: 'same position, two scales', white: 'white', blue: 'blue', result: 'pixel colour', parts: 'parts of',
    },
  };
  const t = $derived(typoDeep(L[locale]));

  const W = 400, HT = 236;
  const WHITE: V = [1, 1, 1], BLUE: V = [0.5, 0.7, 1];
  const y = $derived(c.unit[1]);
  const a = $derived(c.a);
  const sky = $derived(cssColor(c.color));
  const uid = $derived(`fmf${k}`);

  // La barre : a = 0 à gauche, a = 1 à droite (y = 2a − 1).
  const x0 = 44, x1 = 356;
  const X = (v: number) => x0 + v * (x1 - x0);
  const bar = $derived({ y: k === 9 ? 104 : 150, h: 22 });
  const marks = [0, 0.5, 1];
</script>

<svg viewBox="0 0 {W} {HT}" role="img" class="fit-fig" data-step={k}>
  <defs>
    <linearGradient id="{uid}-sky" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" />
      <stop offset="1" stop-color="rgb(128,179,255)" />
    </linearGradient>
  </defs>

  {#if k === 9}
    <!-- Au-dessus : y de −1 à 1 ; en dessous : a de 0 à 1. Le point rouge : le rayon choisi. -->
    <text class="dim" x={x0} y="30">{t.yAxis}</text>
    <text class="dim" x={x0} y="196">{t.aAxis}</text>
    <rect class="bar" x={x0} y={bar.y} width={x1 - x0} height={bar.h} fill="url(#{uid}-sky)" />
    {#each marks as m (m)}
      {@const x = X(m)}
      <line class="tick" x1={x} y1={bar.y - 10} x2={x} y2={bar.y + bar.h + 10} />
      <text class="code" x={x} y={bar.y - 16} text-anchor="middle">y = {m === 0 ? '−1' : m === 0.5 ? '0' : '1'}</text>
      <text class="dim small" x={x} y={bar.y - 30} text-anchor="middle">{m === 0 ? t.down : m === 0.5 ? t.flat : t.up}</text>
      <text class="code" x={x} y={bar.y + bar.h + 24} text-anchor="middle">a = {m === 0.5 ? '0.5' : m}</text>
    {/each}
    <line class="mark" x1={X(a)} y1={bar.y - 6} x2={X(a)} y2={bar.y + bar.h + 6} />
    <circle class="dot red" cx={X(a)} cy={bar.y + bar.h / 2} r="5" />
    <text class="code red" x={X(a)} y="56" text-anchor="middle">y = {n(y)}</text>
    <text class="code red" x={X(a)} y="174" text-anchor="middle">a = {n(a)}</text>
  {:else}
    <!-- Les deux ingrédients, pesés par (1 − a) et a, et le résultat. -->
    <rect class="swatch" x="39" y="40" width="50" height="50" fill={cssColor(WHITE)} />
    <text class="code" x="64" y="108" text-anchor="middle">{t.white}</text>
    <text class="code pale" x="64" y="122" text-anchor="middle">{v3(WHITE)}</text>
    <text class="code" x="113" y="68" text-anchor="middle">×</text>
    <text class="code red" x="113" y="84" text-anchor="middle">1 − a</text>
    <text class="code pale" x="113" y="97" text-anchor="middle">{n(1 - a)}</text>
    <text class="code" x="143" y="68" text-anchor="middle">+</text>
    <rect class="swatch" x="167" y="40" width="50" height="50" fill={cssColor(BLUE)} />
    <text class="code" x="192" y="108" text-anchor="middle">{t.blue}</text>
    <text class="code pale" x="192" y="122" text-anchor="middle">{v3(BLUE)}</text>
    <text class="code" x="241" y="68" text-anchor="middle">×</text>
    <text class="code red" x="241" y="84" text-anchor="middle">a</text>
    <text class="code pale" x="241" y="97" text-anchor="middle">{n(a)}</text>
    <text class="code" x="271" y="68" text-anchor="middle">=</text>
    <rect class="swatch" x="297" y="40" width="50" height="50" fill={sky} />
    <text class="code red" x="322" y="108" text-anchor="middle">{t.result}</text>
    <text class="code pale" x="322" y="122" text-anchor="middle">{v3(c.color)}</text>
    <!-- La même barre, avec la couleur obtenue à la position a -->
    <rect class="bar" x={x0} y={bar.y} width={x1 - x0} height={bar.h} fill="url(#{uid}-sky)" />
    <text class="code" x={x0} y={bar.y - 8}>a = 0</text>
    <text class="code" x={x1} y={bar.y - 8} text-anchor="end">a = 1</text>
    <line class="mark" x1={X(a)} y1={bar.y - 6} x2={X(a)} y2={bar.y + bar.h + 6} />
    <circle class="dot" cx={X(a)} cy={bar.y + bar.h / 2} r="6" fill={sky} />
    <text class="code red" x={X(a)} y={bar.y + bar.h + 22} text-anchor="middle">a = {n(a)}</text>
  {/if}

  <!-- Légende : les « nom = valeur » de cette ligne du calcul -->
  <rect class="legend-bg" x="0" y={HT - 23} width={W} height="23" />
  {#if k === 9}
    <text class="code lg" x="10" y={HT - 8}><tspan class="pale">y = {n(y)}</tspan>   <tspan class="pale">y + 1 = {n(y + 1)}</tspan>   <tspan class="red">a = (y + 1) / 2 = {n(a)}</tspan></text>
  {:else}
    <text class="code tx lg" x="10" y={HT - 8}>{t.result} = {v3(c.color)}</text>
    <rect class="swatch" x="336" y={HT - 20} width="54" height="14" fill={sky} />
  {/if}
</svg>

<style>
  svg { width: 100%; max-width: 420px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; margin: 4px 0; user-select: none; }
  .bar { stroke: var(--sourd); }
  .tick { stroke: var(--sourd); stroke-width: 1; }
  .mark { stroke: var(--rouge); stroke-width: 3; }
  .dot { stroke: var(--encre); stroke-width: 1.5; }
  .dot.red { fill: var(--rouge); }
  .code { fill: var(--texte); font: 500 11.5px var(--font-mono); }
  .code.tx { fill: var(--texte); }
  .code.pale, .pale { fill: var(--pale); }
  .code.red, .red { fill: var(--rouge); }
  .dim { fill: var(--sourd); font: 11px var(--font); }
  .small { font-size: 10px; }
  .legend-bg { fill: var(--encre); }
  .swatch { stroke: var(--border); }
  /* Téléphone : le schéma est réduit, les étiquettes grossissent pour rester lisibles (Victor, PR 55). */
  @media (max-width: 800px) {
    .code { font-size: 12.5px; }
    .code.lg { font-size: 12px; }
    .dim { font-size: 12px; }
    .small { font-size: 11px; }
  }
</style>
