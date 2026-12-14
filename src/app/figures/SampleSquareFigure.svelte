<script lang="ts">
  /**
   * Étape 5, idée 2 : plusieurs rayons par pixel, tirés au hasard dans son carré, et la moyenne.
   * Le carré d'un pixel à cheval sur le bord de la sphère (le pixel (16, 3) de l'image 32 × 16), vu de
   * près : en fond, ce que verrait un rayon en chaque point ; chaque point est un rayon tiré au hasard,
   * de la couleur de ce qu'il voit ; à droite, la moyenne. Boutons : N, et « autres tirages ».
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import type { Locale } from '../../steps/types';
  import { cssColor, rayPixel, v3, add, mul, type V } from './rayPixel';
  import { flatColor, sampleAt, seenAt } from './antialias';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: { per: 'rayons', redraw: 'Autres tirages', mean: 'moyenne', sphere: 'la sphère', sky: 'le fond', ground: 'le sol', caption: "Le carré d'un pixel vu de près : en bas la sphère (peinte à plat en rouge), en haut le fond. Chaque point est un {{rouge:rayon}} tiré au hasard, de la couleur de ce qu'il voit ; à droite, la moyenne." },
    en: { per: 'rays', redraw: 'Other draws', mean: 'mean', sphere: 'the sphere', sky: 'the background', ground: 'the ground', caption: 'The square of a pixel up close: the sphere (painted flat red) at the bottom, the background at the top. Each dot is a {{rouge:ray}} drawn at random, in the colour of what it sees; on the right, the mean.' },
  };
  const tx = $derived(typoDeep(L[locale]));

  const VALUES = { width: 32 };
  const ray = rayPixel(VALUES, { i: 16, j: 3 });
  const NS = [1, 2, 4, 16, 64];
  let N = $state(4);
  let draw = $state(0);
  const samples = $derived(Array.from({ length: N }, (_, s) => sampleAt(VALUES, ray, draw * 1000 + s)));
  const mean = $derived.by(() => {
    let sum: V = [0, 0, 0];
    for (const s of samples) sum = add(sum, flatColor(s.hit));
    return mul(sum, 1 / N);
  });
  const counts = $derived.by(() => {
    const m = new Map<number, number>();
    for (const s of samples) m.set(s.hit.winner, (m.get(s.hit.winner) ?? 0) + 1);
    const name = (w: number) => (w === 0 ? tx.sphere : w === 1 ? tx.ground : tx.sky);
    return [0, 1, -1].filter((w) => m.has(w)).map((w) => `${m.get(w)} × ${name(w)}`).join(' · ');
  });

  const x0 = 30, y0 = 20, SZ = 240;
  const X = (ox: number) => x0 + (ox + 0.5) * SZ;
  const Y = (oy: number) => y0 + (oy + 0.5) * SZ;
  const G = 48;
  const raster: { x: number; y: number; fill: string }[] = [];
  for (let gy = 0; gy < G; gy++)
    for (let gx = 0; gx < G; gx++) raster.push({ x: x0 + (gx * SZ) / G, y: y0 + (gy * SZ) / G, fill: cssColor(flatColor(seenAt(VALUES, ray, (gx + 0.5) / G - 0.5, (gy + 0.5) / G - 0.5))) });
  const big = { x: 420, y: 50, s: 120 };
</script>

<figure>
  <svg viewBox="0 0 640 320" role="img" aria-label={plainText(tx.caption)}>
    {#each raster as r (r.x + ':' + r.y)}
      <rect x={r.x} y={r.y} width={SZ / G + 0.5} height={SZ / G + 0.5} fill={r.fill} />
    {/each}
    <rect class="frame" x={x0} y={y0} width={SZ} height={SZ} />
    {#each samples as s (s.s)}
      <circle class="dot" cx={X(s.ox)} cy={Y(s.oy)} r={N <= 16 ? 7 : 4} style:fill={cssColor(flatColor(s.hit))} />
    {/each}
    <text class="code" x={x0} y={y0 + SZ + 30}>{N} {tx.per} : {counts}</text>
    <line class="arrow" x1={x0 + SZ + 30} y1={y0 + SZ / 2} x2={big.x - 16} y2={y0 + SZ / 2} marker-end="url(#ssf-arrow)" />
    <defs>
      <marker id="ssf-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--pale)" />
      </marker>
    </defs>
    <rect class="big" x={big.x} y={big.y} width={big.s} height={big.s} fill={cssColor(mean)} />
    <text class="label red" x={big.x + big.s / 2} y={big.y + big.s + 22} text-anchor="middle">{tx.mean}</text>
    <text class="code small" x={big.x + big.s / 2} y={big.y + big.s + 40} text-anchor="middle">{v3(mean)}</text>
  </svg>
  <div class="controls" role="group" aria-label={tx.per}>
    <span class="lbl">{tx.per}{locale === 'fr' ? '\u00A0:' : ':'}</span>
    {#each NS as m (m)}
      <button class:on={N === m} onclick={() => (N = m)}>{m}</button>
    {/each}
    <button class="redraw" onclick={() => (draw = draw + 1)}>🎲 {tx.redraw}</button>
  </div>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 72ch; }
  svg { width: 100%; max-width: 640px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; }
  .frame { fill: none; stroke: var(--ciel); stroke-width: 2.5; }
  .dot { stroke: var(--texte); stroke-width: 2; }
  .arrow { stroke: var(--pale); stroke-width: 2; }
  .big { stroke: var(--texte); stroke-width: 3; rx: 6; }
  text { font-family: var(--font); font-size: 12px; fill: var(--text); }
  .label { font-size: 13px; font-weight: 700; }
  .code { font-family: var(--font-mono); font-size: 12px; }
  .code.small { font-size: 11px; fill: var(--text-dim); }
  .red { fill: var(--rouge-texte); }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 8px; }
  .lbl { color: var(--text-dim); font-size: 0.9rem; margin-right: 4px; }
  button { font: inherit; font-size: 0.85rem; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  button.on { background: var(--rouge); color: var(--encre); border-color: var(--rouge); font-weight: 700; }
  button.redraw { margin-left: auto; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    button { min-height: 44px; }
    text { font-size: 16px; }
    .label { font-size: 17px; }
    .code { font-size: 15px; }
    .code.small { font-size: 14px; }
  }
</style>
