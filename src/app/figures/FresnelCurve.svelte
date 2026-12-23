<script lang="ts">
  /**
   * La part reflétée selon l'angle d'arrivée : la courbe du livre (Schlick, en orange) et, en pointillé,
   * les équations de Fresnel exactes. Le point suit l'angle étudié. Un <g> à poser dans un SVG, ou
   * seul dans son propre cadre (`framed`) pour une ligne de cas pratique.
   */
  import type { Locale } from '../../steps/types';
  import { typo } from '../typo';
  import { bookReflectance, exactReflectance } from './fresnel';
  import { n } from './rayPixel';

  let { locale, deg, ratio, x = 52, y = 26, w = 320, h = 140, framed = false }: { locale: Locale; deg: number; ratio: number; x?: number; y?: number; w?: number; h?: number; framed?: boolean } = $props();
  const T = {
    fr: { part: 'part reflétée', angle: "angle d'arrivée", exact: 'Fresnel exact', book: 'livre (Schlick)' },
    en: { part: 'share reflected', angle: 'angle of incidence', exact: 'exact Fresnel', book: 'book (Schlick)' },
  };
  const tx = $derived(T[locale]);
  const px = (d: number) => x + (w * d) / 90;
  const py = (r: number) => y + h * (1 - r);
  const line = (f: (cos: number, ratio: number) => number) => {
    const out: string[] = [];
    for (let d = 0; d <= 90; d += 0.5) out.push(`${px(d).toFixed(1)},${py(f(Math.cos((d * Math.PI) / 180), ratio)).toFixed(1)}`);
    return out.join(' ');
  };
  const here = $derived(bookReflectance(Math.cos((deg * Math.PI) / 180), ratio));
</script>

{#snippet body()}
  <line class="ax" x1={x} y1={y + h} x2={x + w} y2={y + h} />
  <line class="ax" x1={x} y1={y} x2={x} y2={y + h} />
  {#each [0, 0.5, 1] as r (r)}<text class="num" x={x - 6} y={py(r) + (r === 0 ? -1 : 4)} text-anchor="end">{r * 100}{locale === 'fr' ? ' ' : ''}%</text>{/each}
  {#each [0, 30, 60, 90] as d (d)}<text class="num" x={px(d)} y={y + h + 15} text-anchor="middle">{d}°</text>{/each}
  <polyline class="exact" points={line(exactReflectance)} />
  <polyline class="book" points={line(bookReflectance)} />
  <line class="guide" x1={px(deg)} y1={y + h} x2={px(deg)} y2={py(here)} />
  <circle class="pt" cx={px(deg)} cy={py(here)} r="5" />
  <text class="t" x={x} y={y - 9}>{tx.part}</text>
{/snippet}

{#if framed}
  <!-- Une valeur par ligne : côte à côte, les deux se recouvrent à la taille de texte du téléphone. -->
  <svg viewBox="0 0 400 254" role="img" aria-label="{tx.part} : {n(here)}">
    {@render body()}
    <text class="t" x={x + w} y={y + h + 32} text-anchor="end">{tx.angle}</text>
    <rect class="bg" x="0" y="205" width="400" height="49" />
    <text class="t o" x="10" y="224">— {tx.book}{locale === 'fr' ? typo(' :') : ':'} {n(here)}</text>
    <text class="t p" x="10" y="243">- - {tx.exact}{locale === 'fr' ? typo(' :') : ':'} {n(exactReflectance(Math.cos((deg * Math.PI) / 180), ratio))}</text>
  </svg>
{:else}
  <g>{@render body()}</g>
{/if}

<style>
  svg { width: 100%; max-width: 420px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; margin: 4px 0; }
  .ax { stroke: var(--sourd); stroke-width: 1; }
  .book { fill: none; stroke: var(--orange); stroke-width: 2.5; }
  .exact { fill: none; stroke: var(--sourd); stroke-width: 1.5; stroke-dasharray: 4 4; }
  .guide { stroke: var(--rouge); stroke-width: 1; stroke-dasharray: 3 3; }
  .pt { fill: var(--rouge); stroke: var(--encre); stroke-width: 1.5; }
  .bg { fill: var(--encre); }
  text { font: 11px var(--font-mono); fill: var(--sourd); }
  .o { fill: var(--orange); } .p { fill: var(--sourd); }
  @media (max-width: 800px) { text { font-size: 14px; } }
</style>
