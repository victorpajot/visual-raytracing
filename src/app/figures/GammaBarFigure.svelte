<script lang="ts">
  /**
   * Étape 7, idée 3 : le passage du linéaire à l'écran. Une barre, deux graduations (la règle des
   * remaps, PR 66) : au-dessus la valeur linéaire du rendu, en dessous la valeur écrite dans l'image.
   * Les deux pastilles montrent la même valeur écrite telle quelle, puis encodée.
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import type { Locale } from '../../steps/types';
  import { linearToGamma, toByte } from '../../engine/output';

  let { locale }: { locale: Locale } = $props();

  const L = {
    fr: {
      lin: 'valeur linéaire, celle du rendu',
      enc: "valeur écrite dans l'image",
      raw: 'écrite telle quelle',
      gam: 'encodée',
      value: 'valeur linéaire',
      readout: (x: number, g: number, a: number, b: number) =>
        `linéaire ${f(x)} → √ = ${f(g)} → octet ${b} (sans gamma : ${a})`,
      caption:
        "La même valeur, lue de deux façons : au-dessus ce que le rendu calcule, en dessous ce qu'on écrit dans l'image. La racine carrée remonte les valeurs sombres ; l'écran les redescend, et l'image retrouve la bonne clarté.",
    },
    en: {
      lin: 'linear value, the one the render computes',
      enc: 'value written into the image',
      raw: 'written as is',
      gam: 'encoded',
      value: 'linear value',
      readout: (x: number, g: number, a: number, b: number) =>
        `linear ${f(x)} → √ = ${f(g)} → byte ${b} (without gamma: ${a})`,
      caption:
        'The same value, read in two ways: above what the render computes, below what is written into the image. The square root lifts the dark values; the screen brings them back down, and the image regains its proper brightness.',
    },
  };
  const f = (x: number) => String(+x.toFixed(4));
  const tx = $derived(typoDeep(L[locale]));

  const STOPS = [0.05, 0.18, 0.25, 0.5];
  let x = $state(0.25);
  const g = $derived(linearToGamma(x));
  const byteGamma = $derived(toByte(x, true));
  const byteRaw = $derived(toByte(x, false));
  const grey = (v: number) => `rgb(${255 * v}, ${255 * v}, ${255 * v})`;

  const W = 640, HT = 300;
  const x0 = 70, x1 = 570;
  const X = (v: number) => x0 + v * (x1 - x0);
  const BAR = { y: 150, h: 26 };
  const MARKS = [0, 0.25, 0.5, 0.75, 1];
  const uid = 'gamma-bar';
</script>

<figure>
  <svg viewBox="0 0 {W} {HT}" role="img" aria-label={plainText(tx.caption)}>
    <defs>
      <!-- Le dégradé montre l'image correcte : la valeur linéaire, encodée avant l'affichage. -->
      <linearGradient id="{uid}-ramp" x1="0" y1="0" x2="1" y2="0">
        {#each [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] as v (v)}
          <stop offset={v} stop-color={grey(linearToGamma(v))} />
        {/each}
      </linearGradient>
    </defs>

    <!-- Les deux pastilles : la même valeur, écrite telle quelle puis encodée. -->
    <rect class="swatch" x={X(0.13) - 55} y="24" width="110" height="56" fill={grey(x)} />
    <text class="code" x={X(0.13)} y="96" text-anchor="middle">{tx.raw}</text>
    <text class="code pale" x={X(0.13)} y="112" text-anchor="middle">{byteRaw} {byteRaw} {byteRaw}</text>
    <rect class="swatch red-edge" x={X(0.87) - 55} y="24" width="110" height="56" fill={grey(g)} />
    <text class="code red" x={X(0.87)} y="96" text-anchor="middle">{tx.gam}</text>
    <text class="code pale" x={X(0.87)} y="112" text-anchor="middle">{byteGamma} {byteGamma} {byteGamma}</text>

    <text class="dim" x={W / 2} y={BAR.y - 40} text-anchor="middle">{tx.lin}</text>
    <rect class="bar" x={x0} y={BAR.y} width={x1 - x0} height={BAR.h} fill="url(#{uid}-ramp)" />
    {#each MARKS as m (m)}
      {@const px = X(m)}
      <line class="tick" x1={px} y1={BAR.y - 10} x2={px} y2={BAR.y + BAR.h + 10} />
      <text class="code" x={px} y={BAR.y - 16} text-anchor="middle">{m}</text>
      <text class="code" x={px} y={BAR.y + BAR.h + 26} text-anchor="middle">{f(linearToGamma(m))}</text>
    {/each}
    <text class="dim" x={W / 2} y={BAR.y + BAR.h + 48} text-anchor="middle">{tx.enc}</text>

    <line class="mark" x1={X(x)} y1={BAR.y - 6} x2={X(x)} y2={BAR.y + BAR.h + 6} />
    <circle class="dot" cx={X(x)} cy={BAR.y + BAR.h / 2} r="6" />

    <rect class="legend-bg" x="0" y={HT - 26} width={W} height="26" />
    <text class="code lg red" x="10" y={HT - 9}>{tx.readout(x, g, byteRaw, byteGamma)}</text>
  </svg>

  <div class="ctl">
    <span class="lbl">{tx.value}</span>
    <input type="range" min="0.01" max="1" step="0.01" bind:value={x} />
    {#each STOPS as s (s)}
      <button class="chip" class:on={Math.abs(x - s) < 1e-9} onclick={() => (x = s)}>{s}</button>
    {/each}
  </div>

  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 640px; }
  svg { width: 100%; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; user-select: none; }
  .bar { stroke: var(--sourd); }
  .tick { stroke: var(--sourd); stroke-width: 1; }
  .mark { stroke: var(--rouge); stroke-width: 3; }
  .dot { fill: var(--rouge); stroke: var(--encre); stroke-width: 1.5; }
  .swatch { stroke: var(--border); }
  .swatch.red-edge { stroke: var(--rouge); stroke-width: 2; }
  .code { fill: var(--texte); font: 500 12px var(--font-mono); }
  .code.pale, .pale { fill: var(--pale); }
  .code.red, .red { fill: var(--rouge); }
  .dim { fill: var(--sourd); font: 12px var(--font); }
  .legend-bg { fill: var(--encre); }
  .ctl { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 8px; }
  .lbl { color: var(--text-dim); font-size: 0.85rem; }
  .ctl input { flex: 1 1 140px; accent-color: var(--rouge); min-height: 32px; }
  .chip { background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--radius); padding: 4px 10px; cursor: pointer; color: var(--text); font: inherit; font-size: 0.8rem; min-height: 32px; }
  .chip.on { border-color: var(--rouge); color: var(--rouge-texte); }
  figcaption { margin-top: 4px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    /* Téléphone : mêmes tailles que les autres schémas d'idée (LobeFigure, WalkFigure). */
    .code { font-size: 15px; }
    .code.lg { font-size: 14px; }
    .dim { font-size: 15px; }
    .chip, button { min-height: 44px; }
  }
</style>
