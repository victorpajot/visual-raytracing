<script lang="ts">
  /**
   * La vignette de l'image d'un cas pratique, dessinée dans le SVG du parent.
   *
   *  - jusqu'à 32 pixels de large : une CASE PAR PIXEL, peinte par la leçon (`color`), avec son
   *    contour : on voit les pixels, et un clic en choisit un ;
   *  - au-delà : la VRAIE IMAGE rendue par le moteur, qui gagne en finesse à chaque fois qu'on
   *    augmente la largeur (les cases servent d'aperçu le temps du premier passage). Le pixel
   *    choisi est repéré par un cadre et deux repères sur les bords.
   */
  import type { Locale } from '../../steps/types';
  import { typo } from '../typo';
  import type { Scene } from '../../engine/scene';
  import { imageGrid } from './grid';
  import { thumbKey, thumbs, useThumb } from './thumb.svelte';

  let {
    locale,
    width,
    height,
    i,
    j,
    color,
    scene,
    onpick,
    x = 120,
    y = 50,
    w = 448,
    maxCols = 32,
    mark = 'texte',
  }: {
    locale: Locale;
    /** Taille de l'image, en pixels. */
    width: number;
    height: number;
    /** Le pixel choisi. */
    i: number;
    j: number;
    /** Couleur d'un pixel, pour le mode cases (et l'aperçu). */
    color: (i: number, j: number) => string;
    /** La scène de la leçon : sans elle, la vignette reste en cases rééchantillonnées. */
    scene?: Scene;
    onpick: (i: number, j: number) => void;
    x?: number;
    y?: number;
    w?: number;
    maxCols?: number;
    /** Couleur du repère du pixel choisi : 'encre' sur une image claire, 'texte' sur une image sombre. */
    mark?: 'texte' | 'encre';
  } = $props();

  const mk = $derived(mark === 'encre' ? 'var(--encre)' : 'var(--texte)');

  const grid = $derived(imageGrid(width, height, maxCols));
  const CW = $derived(w / grid.cols);
  /** Hauteur dessinée : les lignes de cases, ou le format exact de l'image. Voir grid.thumbHeight. */
  const H = $derived(grid.whole ? grid.rows * CW : (w * Math.max(1, height)) / Math.max(1, width));

  // Mode image : on demande le rendu au moteur et on le relâche quand le schéma disparaît.
  const key = $derived(!grid.whole && scene ? thumbKey(scene, width) : '');
  $effect(() => {
    if (!key || !scene) return;
    return useThumb(key, scene, width);
  });
  const shot = $derived(key ? thumbs[key] : undefined);
  const url = $derived(shot?.url ?? '');

  const cells = $derived.by(() => {
    // Une fois l'image du moteur arrivée, les cases ne servent plus : peindre 32 × 16 pixels
    // à la main coûte des milliers de rayons, à ne pas refaire à chaque clic.
    if (url) return [];
    const out: string[][] = [];
    for (let r = 0; r < grid.rows; r++) {
      const row: string[] = [];
      for (let k = 0; k < grid.cols; k++) {
        const px = grid.at(k, r);
        row.push(color(px.i, px.j));
      }
      out.push(row);
    }
    return out;
  });

  // Repère du pixel choisi : la case en mode cases, un petit cadre sur l'image sinon.
  const cell = $derived(grid.cellOf(i, j));
  const sel = $derived({ x: x + (cell.k + 0.5) * CW, y: y + (cell.r + 0.5) * CW });
  /** Hauteur d'une case de l'aperçu : la grille est étirée au format de l'image à venir. */
  const PH = $derived(H / grid.rows);
  const ux = $derived(w / Math.max(1, width));
  const uy = $derived(H / Math.max(1, height));
  const box = $derived({
    x: x + i * ux,
    y: y + j * uy,
    w: Math.max(ux, 7),
    h: Math.max(uy, 7),
  });
  const bx = $derived(box.x + box.w / 2 - Math.max(ux, 7) / 2);

  function hit(e: MouseEvent) {
    const r = (e.currentTarget as SVGRectElement).getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width;
    const fy = (e.clientY - r.top) / r.height;
    const pi = Math.min(width - 1, Math.max(0, Math.floor(fx * width)));
    const pj = Math.min(height - 1, Math.max(0, Math.floor(fy * height)));
    onpick(pi, pj);
  }

  const T = { fr: 'rendu…', en: 'rendering…' };
  const wait = $derived(typo(T[locale]));

  /**
   * D'où vient l'image, dit comme le bandeau de l'onglet Rendu (« GPU · 400 × 200 · 100 samples ») :
   * le moteur qui l'a rendue et la taille vraiment rendue — en mode dégradé CPU elle est plus
   * petite que l'image réglée. Les nombres du pas à pas, eux, viennent toujours du tracer de
   * référence (Victor, 2026-12-15 : savoir quel moteur dessine quoi).
   */
  const stamp = $derived.by(() => {
    if (!shot || !shot.url) return '';
    const n = shot.samples;
    // Les samples ne sont dits que s'il y en a plusieurs, comme le bandeau du Rendu.
    const spp = shot.target > 1 ? ` · ${n} ${n > 1 ? 'samples' : 'sample'}` : '';
    return `${shot.engine.toUpperCase()} · ${shot.width} × ${shot.height}${spp}`;
  });
</script>

{#if grid.whole}
  {#each cells as row, r (r)}
    {#each row as fill, k (k)}
      {@const px = grid.at(k, r)}
      {@const on = grid.cellIndex(i, j).k === k && grid.cellIndex(i, j).r === r}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <rect
        class="cell pickable"
        class:on
        x={x + k * CW}
        y={y + r * CW}
        width={CW}
        height={CW}
        style:fill={fill}
        onclick={() => onpick(px.i, px.j)}
      />
    {/each}
  {/each}
  <circle class="sel" cx={sel.x} cy={sel.y} r={Math.max(3, Math.min(6, CW * 0.4))} style:stroke={mk} />
{:else}
  <!-- L'aperçu en grosses cases reste visible le temps du premier passage du moteur. -->
  {#each cells as row, r (r)}
    {#each row as fill, k (k)}
      <rect class="pre" x={x + k * CW} y={y + r * PH} width={CW + 0.5} height={PH + 0.5} style:fill={fill} />
    {/each}
  {/each}
  {#if url}
    <image href={url} {x} {y} width={w} height={H} preserveAspectRatio="none" />
  {:else}
    <text class="wait" {x} y={y + H / 2} dx="8">{wait}</text>
  {/if}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <rect class="hit" {x} {y} width={w} height={H} onclick={hit} />
  {#if stamp}<text class="stamp" {x} y={y + H + 26}>{stamp}</text>{/if}
  <line class="guide" x1={x} y1={box.y + box.h / 2} x2={box.x} y2={box.y + box.h / 2} style:stroke={mk} />
  <line class="guide" x1={bx + Math.max(ux, 7) / 2} y1={y} x2={bx + Math.max(ux, 7) / 2} y2={box.y} style:stroke={mk} />
  <rect
    class="box"
    x={box.x + box.w / 2 - Math.max(ux, 7) / 2}
    y={box.y + box.h / 2 - Math.max(uy, 7) / 2}
    width={Math.max(ux, 7)}
    height={Math.max(uy, 7)}
    style:stroke={mk}
  />
{/if}

<style>
  .cell { stroke: var(--encre); stroke-width: 0.5; }
  .cell.pickable { cursor: pointer; }
  .cell.pickable:hover { stroke: var(--texte); stroke-width: 1.5; }
  .cell.on { stroke: var(--texte); stroke-width: 2; }
  .pre { stroke: none; }
  .hit { fill: transparent; cursor: pointer; }
  .sel { fill: none; stroke: var(--texte); stroke-width: 2; }
  .box { fill: none; stroke: var(--texte); stroke-width: 1.5; }
  .guide { stroke: var(--texte); stroke-width: 0.75; opacity: 0.45; }
  .wait { fill: var(--sourd); font-size: 13px; dominant-baseline: middle; }
  .stamp { fill: var(--pale); font: 500 12px var(--font-mono); }
  @media (max-width: 800px) {
    .stamp { font-size: 13px; }
  }
</style>
