<script lang="ts">
  /**
   * Schéma de l'étape 1 : une petite image de 6 × 4 pixels, chaque case avec son adresse (i, j),
   * colorée par la règle du livre (r = i / (largeur − 1), g = j / (hauteur − 1)).
   * Le pixel en haut à droite est détaillé : image[0][5] = [1.0, 0.0, 0.0].
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import type { Locale } from '../../steps/types';

  let { locale }: { locale: Locale } = $props();
  const W = 6, H = 4, C = 64, X0 = 64, Y0 = 52;
  const L = {
    fr: { cols: 'colonne i →', rows: 'ligne j ↓', caption: 'Une image de 6 × 4 pixels : chaque case porte son adresse (i, j).', pixel: 'image[0][5] =' },
    en: { cols: 'column i →', rows: 'row j ↓', caption: 'A 6 × 4 pixel image: each cell shows its address (i, j).', pixel: 'image[0][5] =' },
  };
  const tx = $derived(typoDeep(L[locale]));
  const cells = Array.from({ length: W * H }, (_, k) => {
    const i = k % W, j = Math.floor(k / W);
    const r = i / (W - 1), g = j / (H - 1);
    return { i, j, fill: `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} 0)`, dark: r + g > 0.9 };
  });
  const fmt = (x: number) => x.toFixed(1);
</script>

<figure>
  <svg viewBox="0 0 {X0 + W * C + 190} {Y0 + H * C + 12}" role="img" aria-label={plainText(tx.caption)}>
    <text class="axis" x={X0} y="16">{tx.cols}</text>
    <text class="axis" x="8" y={Y0 - 12}>{tx.rows}</text>
    {#each Array(W) as _, i (i)}<text class="num" x={X0 + i * C + C / 2} y={Y0 - 10} text-anchor="middle">{i}</text>{/each}
    {#each Array(H) as _, j (j)}<text class="num" x={X0 - 14} y={Y0 + j * C + C / 2 + 5} text-anchor="middle">{j}</text>{/each}
    {#each cells as c (c.i + c.j * W)}
      <rect x={X0 + c.i * C} y={Y0 + c.j * C} width={C} height={C} fill={c.fill} />
      <text class="addr" class:dark={c.dark} x={X0 + c.i * C + C / 2} y={Y0 + c.j * C + C / 2 + 5} text-anchor="middle">{c.i},{c.j}</text>
    {/each}
    <!-- Lignes de la grille -->
    {#each Array(W + 1) as _, i (i)}<line x1={X0 + i * C} y1={Y0} x2={X0 + i * C} y2={Y0 + H * C} />{/each}
    {#each Array(H + 1) as _, j (j)}<line x1={X0} y1={Y0 + j * C} x2={X0 + W * C} y2={Y0 + j * C} />{/each}
    <!-- Le pixel détaillé -->
    <rect class="hl" x={X0 + 5 * C} y={Y0} width={C} height={C} />
    <line class="lead" x1={X0 + W * C} y1={Y0 + C / 2} x2={X0 + W * C + 22} y2={Y0 + C / 2} />
    <text class="code" x={X0 + W * C + 28} y={Y0 + C / 2 - 8}>{tx.pixel}</text>
    <text class="code val" x={X0 + W * C + 28} y={Y0 + C / 2 + 14}>[<tspan class="r">{fmt(1)}</tspan>, <tspan class="g">{fmt(0)}</tspan>, <tspan class="b">{fmt(0)}</tspan>]</text>
  </svg>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 640px; }
  svg { width: 100%; height: auto; display: block; }
  line { stroke: var(--encre); stroke-width: 1.5; }
  .axis { fill: var(--or); font: 600 14px var(--font-display); }
  .num { fill: var(--text-dim); font: 13px var(--font-mono); }
  .addr { fill: #fff; font: 13px var(--font-mono); }
  .addr.dark { fill: var(--encre); }
  .hl { fill: none; stroke: #fff; stroke-width: 3; }
  .lead { stroke: #fff; stroke-width: 2; }
  .code { fill: var(--text); font: 14px var(--font-mono); }
  .val .r { fill: #ff6b6b; }
  .val .g { fill: #6bd96b; }
  .val .b { fill: var(--ciel); }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  /* Téléphone : le schéma est réduit de moitié, les étiquettes grossissent pour rester lisibles (Victor, PR 55). */
  @media (max-width: 800px) {
    .axis { font-size: 18px; }
    .num { font-size: 16px; }
    .addr { font-size: 15px; }
    .code { font-size: 17px; }
  }
</style>
