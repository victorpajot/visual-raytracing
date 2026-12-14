<script lang="ts">
  /**
   * Étape 5, cas pratique 1 « N rayons dans le pixel » : le carré du pixel choisi, vu de près, une
   * ligne de calcul à la fois (k) :
   *  0 : le centre du pixel et ses deux côtés, pixel_delta_u et pixel_delta_v ;
   *  1 : les N décalages tirés au hasard, gradués de −0.5 à 0.5 (en pas de pixel) ;
   *  2 : les mêmes points en coordonnées de scène : les points visés, pixel_sample ;
   *  3 : ce que voit chaque rayon : le contenu du pixel en fond, chaque point de la couleur qu'il rapporte.
   * Rouge = le résultat de la ligne, ciel = le capteur, pâle = les pas intermédiaires.
   */
  import type { Locale, ParamValues } from '../../steps/types';
  import { typoDeep } from '../typo';
  import { n, v3, cssColor } from './rayPixel';
  import { seenAt, type AntialiasCalc } from './antialias';

  let { k, c, values, locale }: { k: 0 | 1 | 2 | 3; c: AntialiasCalc; values: ParamValues; locale: Locale } = $props();

  const L = {
    fr: { center: 'pixel_center', du: 'pixel_delta_u', dv: 'pixel_delta_v', ox: 'offset_x', oy: 'offset_y', rays: (N: number) => `N = ${N}`, sphere: 'la sphère', ground: 'le sol', sky: 'le fond', sees: 'voit' },
    en: { center: 'pixel_center', du: 'pixel_delta_u', dv: 'pixel_delta_v', ox: 'offset_x', oy: 'offset_y', rays: (N: number) => `N = ${N}`, sphere: 'the sphere', ground: 'the ground', sky: 'the background', sees: 'sees' },
  };
  const t = $derived(typoDeep(L[locale]));

  const W = 400, HT = 300;
  const x0 = 70, y0 = 40, SZ = 210;
  // Un décalage (ox, oy) dans le carré, en pas de pixel : −0.5 = bord gauche / haut, 0.5 = bord droit / bas.
  const X = (ox: number) => x0 + (ox + 0.5) * SZ;
  const Y = (oy: number) => y0 + (oy + 0.5) * SZ;
  const ray = $derived(c.ray);
  const f = (x: number) => n(x).replace('-', '−');
  // Au-delà de 16 rayons, les points restent mais leurs numéros disparaissent (illisibles).
  const numbered = $derived(c.spp <= 16);

  // Ligne 3 : le contenu du pixel, un petit raster de ce que voit un rayon en chaque point du carré.
  const G = 20;
  const raster = $derived.by(() => {
    if (k < 3) return [];
    const out: { x: number; y: number; fill: string }[] = [];
    for (let gy = 0; gy < G; gy++)
      for (let gx = 0; gx < G; gx++) {
        const hit = seenAt(values, ray, (gx + 0.5) / G - 0.5, (gy + 0.5) / G - 0.5);
        out.push({ x: x0 + (gx * SZ) / G, y: y0 + (gy * SZ) / G, fill: cssColor(hit.color) });
      }
    return out;
  });
  const seen = (w: number) => (w === 0 ? t.sphere : w === 1 ? t.ground : t.sky);
  const counts = $derived.by(() => {
    const m = new Map<number, number>();
    for (const s of c.samples) m.set(s.hit.winner, (m.get(s.hit.winner) ?? 0) + 1);
    return [0, 1, -1].filter((w) => m.has(w)).map((w) => `${m.get(w)} × ${seen(w)}`).join(' · ');
  });
  // Graduations : en pas de pixel (ligne 1) ou en unités de scène (ligne 2).
  const ticks = $derived(
    k === 2
      ? { x: [-0.5, 0, 0.5].map((o) => f(ray.center[0] + o * ray.du[0])), y: [-0.5, 0, 0.5].map((o) => f(ray.center[1] + o * ray.dv[1])) }
      : { x: ['−0.5', '0', '0.5'], y: ['−0.5', '0', '0.5'] },
  );
  const legend = $derived.by(() => {
    if (k === 0) return `${t.center} = ${v3(ray.center)}`;
    if (k === 1) return `${t.rays(c.spp)}`;
    if (k === 2) return c.samples.length ? `pixel_sample_0 = ${v3(c.samples[0].pixelSample)}` : '';
    return counts;
  });
</script>

<svg viewBox="0 0 {W} {HT}" role="img" class="sample-fig" data-step={k}>
  <!-- le carré du pixel, sur le capteur -->
  <rect class="square" x={x0} y={y0} width={SZ} height={SZ} />
  {#each raster as r (r.x + ':' + r.y)}
    <rect x={r.x} y={r.y} width={SZ / G + 0.5} height={SZ / G + 0.5} fill={r.fill} />
  {/each}
  <rect class="frame" x={x0} y={y0} width={SZ} height={SZ} />

  {#if k === 0}
    <!-- les deux côtés du carré : un pas de pixel dans chaque sens -->
    <line class="delta" x1={x0} y1={y0 - 14} x2={x0 + SZ} y2={y0 - 14} marker-end="url(#sf-arrow)" />
    <text class="code pale" x={x0 + SZ / 2} y={y0 - 20} text-anchor="middle">{t.du} = {v3(ray.du)}</text>
    <line class="delta" x1={x0 - 14} y1={y0} x2={x0 - 14} y2={y0 + SZ} marker-end="url(#sf-arrow)" />
    <text class="code pale" transform="rotate(-90 {x0 - 20} {y0 + SZ / 2})" x={x0 - 20} y={y0 + SZ / 2} text-anchor="middle">{t.dv} = {v3(ray.dv)}</text>
    <circle class="dot" cx={X(0)} cy={Y(0)} r="6" />
    <text class="code red" x={X(0) + 12} y={Y(0) + 4}>{t.center}</text>
  {:else}
    <!-- graduations : −0.5, 0, 0.5 en pas de pixel, ou les coordonnées de scène -->
    {#each [-0.5, 0, 0.5] as o, m (m)}
      <line class="tick" x1={X(o)} y1={y0 - 6} x2={X(o)} y2={y0} />
      <text class="code small" x={X(o)} y={y0 - 10} text-anchor="middle">{ticks.x[m]}</text>
      <line class="tick" x1={x0 - 6} y1={Y(o)} x2={x0} y2={Y(o)} />
      <text class="code small" x={x0 - 9} y={Y(o) + 4} text-anchor="end">{ticks.y[m]}</text>
    {/each}
    <text class="code pale" x={x0 + SZ / 2} y={y0 - 24} text-anchor="middle">{k === 2 ? 'x' : t.ox}</text>
    <text class="code pale" transform="rotate(-90 {x0 - 46} {y0 + SZ / 2})" x={x0 - 46} y={y0 + SZ / 2} text-anchor="middle">{k === 2 ? 'y' : t.oy}</text>
    <line class="axis" x1={X(0)} y1={y0} x2={X(0)} y2={y0 + SZ} />
    <line class="axis" x1={x0} y1={Y(0)} x2={x0 + SZ} y2={Y(0)} />
    {#each c.samples as s (s.s)}
      <circle class="dot" class:seen={k === 3} cx={X(s.ox)} cy={Y(s.oy)} r={numbered ? 6 : 4} style:fill={k === 3 ? cssColor(s.color) : undefined} />
      {#if numbered}<text class="code idx" x={X(s.ox) + 9} y={Y(s.oy) - 6}>{s.s}</text>{/if}
    {/each}
  {/if}

  <defs>
    <marker id="sf-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--pale)" />
    </marker>
  </defs>

  <!-- à droite, ce que voit chaque rayon (ligne 3) -->
  {#if k === 3 && c.spp <= 8}
    {#each c.samples as s (s.s)}
      <circle cx={x0 + SZ + 22} cy={y0 + 12 + s.s * 22} r="6" class="dot seen" style:fill={cssColor(s.color)} />
      <text class="code small" x={x0 + SZ + 34} y={y0 + 16 + s.s * 22}>{s.s}{locale === 'fr' ? '\u00A0' : ''}: {seen(s.hit.winner)}</text>
    {/each}
  {/if}

  <rect class="legend-bg" x="0" y={HT - 23} width={W} height="23" />
  <text class="code lg red" x="10" y={HT - 8}>{legend}</text>
</svg>

<style>
  svg { width: 100%; max-width: 420px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; margin: 4px 0; user-select: none; }
  .square { fill: var(--surface-2); }
  .frame { fill: none; stroke: var(--ciel); stroke-width: 2.5; }
  .delta { stroke: var(--pale); stroke-width: 2; }
  .tick { stroke: var(--sourd); stroke-width: 1; }
  .axis { stroke: var(--sourd); stroke-width: 0.8; stroke-dasharray: 3 4; }
  .dot { fill: var(--rouge); stroke: var(--encre); stroke-width: 1.5; }
  .dot.seen { stroke: var(--rouge); stroke-width: 2; }
  .code { fill: var(--texte); font: 500 11.5px var(--font-mono); }
  .code.small { font-size: 10px; }
  .code.idx { font-size: 10px; fill: var(--texte); paint-order: stroke; stroke: var(--encre); stroke-width: 3px; }
  .code.pale, .pale { fill: var(--pale); }
  .code.red, .red { fill: var(--rouge); }
  .legend-bg { fill: var(--encre); }
  @media (max-width: 800px) {
    .code { font-size: 12.5px; }
    .code.small, .code.idx { font-size: 11px; }
    .code.lg { font-size: 12px; }
  }
</style>
