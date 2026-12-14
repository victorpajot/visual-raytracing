<script lang="ts">
  /**
   * Étape 6, idées 2 et 3 : la marche au hasard d'un rayon, vue de côté (un jouet en 2D : l'œil, la sphère,
   * le sol, le ciel au-dessus). Le rayon caméra touche la sphère, puis rebondit au hasard du côté de la
   * normale, entre la sphère et le sol, jusqu'au ciel : à chaque rebond, la lumière rapportée est multipliée
   * par la réflectance (½). En mode « depth », la marche est coupée à la profondeur max : noir si le ciel
   * n'est pas atteint à temps. Les tirages viennent du générateur du moteur (Rng), rejoués au bouton.
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import Tspans from './Tspans.svelte';
  import type { Locale } from '../../steps/types';
  import { Rng, sampleSeed } from '../../engine/rng';
  import { backgroundColor, cssColor, mul, v3, type V } from './rayPixel';

  let { locale, mode }: { locale: Locale; mode: 'walk' | 'depth' } = $props();
  const L = {
    fr: {
      redraw: 'Autre tirage', depth: 'profondeur max', eye: '{{or:œil}}', sky: '{{ciel:ciel}}', skyWord: 'ciel', ground: 'sol', half: '× ½',
      black: 'noir : profondeur max atteinte', bounces: (k: number) => `${k} ${k > 1 ? 'rebonds' : 'rebond'}`, cut: (d: number) => `coupé après ${d} ${d > 1 ? 'rayons' : 'rayon'}`,
      captionWalk: "Vu de côté : le {{rouge:rayon}} caméra touche la sphère, puis {{orange:rebondit}} au hasard du côté de la {{turquoise:normale}}, entre la sphère et le sol, jusqu'au {{ciel:ciel}}. À chaque rebond, la lumière rapportée est divisée par deux.",
      captionDepth: "La même marche, coupée à la profondeur max : si le {{rouge:rayon}} n'a pas atteint le {{ciel:ciel}} à temps, il renvoie du noir.",
    },
    en: {
      redraw: 'Other draw', depth: 'max depth', eye: '{{or:eye}}', sky: '{{ciel:sky}}', skyWord: 'sky', ground: 'ground', half: '× ½',
      black: 'black: max depth reached', bounces: (k: number) => `${k} ${k > 1 ? 'bounces' : 'bounce'}`, cut: (d: number) => `cut after ${d} ${d > 1 ? 'rays' : 'ray'}`,
      captionWalk: 'Seen from the side: the camera {{rouge:ray}} hits the sphere, then {{orange:bounces}} at random on the side of the {{turquoise:normal}}, between the sphere and the ground, until the {{ciel:sky}}. At each bounce, the light brought back is halved.',
      captionDepth: 'The same walk, cut at the max depth: if the {{rouge:ray}} has not reached the {{ciel:sky}} in time, it returns black.',
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  // Le décor, en pixels : 21 px par unité de scène (la sphère de rayon 5 à 10 unités devant l'œil, posée sur le sol).
  const W = 640, H = 352;
  const EYE = { x: 90, y: 175 }, C = { x: 300, y: 175 }, RS = 105, GY = 280;
  type P2 = { x: number; y: number };
  // Le rayon caméra vise le bas de la sphère, 25° sous l'horizontale : la normale y regarde vers le sol,
  // les rebonds vont souvent au sol, puis de nouveau sur la sphère.
  const A0 = (25 * Math.PI) / 180;
  const DIR0: P2 = { x: Math.cos(A0), y: Math.sin(A0) };

  const DEPTHS = [1, 2, 3, 5, 10];
  let depth = $state(3);
  let draw = $state(0);
  const maxRays = $derived(mode === 'depth' ? depth : 50);

  /** L'objet le plus proche sur le rayon (o, d) : la sphère ou le sol, avec sa normale (vers l'extérieur). */
  function hit(o: P2, d: P2): { t: number; p: P2; n: P2; what: 'sphere' | 'ground' } | null {
    let best: { t: number; p: P2; n: P2; what: 'sphere' | 'ground' } | null = null;
    const ocx = o.x - C.x, ocy = o.y - C.y;
    const b = 2 * (ocx * d.x + ocy * d.y), c = ocx * ocx + ocy * ocy - RS * RS;
    const disc = b * b - 4 * c;
    if (disc > 0) {
      const t = (-b - Math.sqrt(disc)) / 2;
      if (t > 1e-6) {
        const p = { x: o.x + t * d.x, y: o.y + t * d.y };
        best = { t, p, n: { x: (p.x - C.x) / RS, y: (p.y - C.y) / RS }, what: 'sphere' };
      }
    }
    if (d.y > 0) {
      const t = (GY - o.y) / d.y;
      if (t > 1e-6 && (!best || t < best.t)) best = { t, p: { x: o.x + t * d.x, y: GY }, n: { x: 0, y: -1 }, what: 'ground' };
    }
    return best;
  }
  /** Le point où le rayon sort du cadre. */
  function far(o: P2, d: P2): P2 {
    const tx = d.x > 0 ? (W - o.x) / d.x : d.x < 0 ? -o.x / d.x : Infinity;
    const ty = d.y > 0 ? (H - o.y) / d.y : d.y < 0 ? -o.y / d.y : Infinity;
    const t = Math.min(tx, ty);
    return { x: o.x + t * d.x, y: o.y + t * d.y };
  }
  type Seg = { a: P2; b: P2; kind: 'camera' | 'bounce' | 'sky' };
  type Hit = { p: P2; n: P2; what: 'sphere' | 'ground' };
  interface Walk { segs: Seg[]; hits: Hit[]; sky: V | null; color: V; last: P2 | null }
  /** La marche : jusqu'à `maxRays` rayons ; random_on_hemisphere en 2D (un vecteur unitaire au hasard, retourné s'il part sous la surface). */
  const walk = $derived.by((): Walk => {
    const rng = new Rng(sampleSeed(6, 2, draw));
    let o = EYE, d = DIR0;
    const segs: Seg[] = [], hits: Hit[] = [];
    for (let k = 0; k < maxRays; k++) {
      const h = hit(o, d);
      if (!h) {
        segs.push({ a: o, b: far(o, d), kind: 'sky' });
        const sky = backgroundColor([d.x, -d.y, 0]);
        return { segs, hits, sky, color: mul(sky, Math.pow(0.5, hits.length)), last: null };
      }
      segs.push({ a: o, b: h.p, kind: k === 0 ? 'camera' : 'bounce' });
      hits.push(h);
      let ux = 0, uy = 0;
      for (;;) {
        const x = rng.range(-1, 1), y = rng.range(-1, 1), l = x * x + y * y;
        if (l > 1e-12 && l <= 1) { const s = 1 / Math.sqrt(l); ux = x * s; uy = y * s; break; }
      }
      if (ux * h.n.x + uy * h.n.y <= 0) { ux = -ux; uy = -uy; }
      o = h.p;
      d = { x: ux, y: uy };
    }
    return { segs, hits, sky: null, color: [0, 0, 0], last: o };
  });
  const k = $derived(walk.hits.length);
  const sw = { x: 12, y: 298, s: 20, row: 26 };
  const halves = $derived(walk.hits.map(() => tx.half).join(' '));
  const caption = $derived(mode === 'walk' ? tx.captionWalk : tx.captionDepth);
</script>

<figure>
  <svg viewBox="0 0 {W} {H}" role="img" aria-label={plainText(caption)}>
    <defs>
      <linearGradient id="wf-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color={cssColor(backgroundColor([0, 1, 0]))} />
        <stop offset="1" stop-color={cssColor(backgroundColor([0, -0.2, 1]))} />
      </linearGradient>
    </defs>
    <!-- Le décor : le ciel, le sol, la sphère. -->
    <rect x="0" y="0" width={W} height={GY} fill="url(#wf-sky)" opacity="0.35" />
    <rect class="ground" x="0" y={GY} width={W} height={H - GY} />
    <line class="horizon" x1="0" y1={GY} x2={W} y2={GY} />
    <circle class="sphere" cx={C.x} cy={C.y} r={RS} />
    <text class="code" x="12" y="18"><Tspans text={tx.sky} /></text>
    <text class="code dim" x={W - 12} y={GY - 8} text-anchor="end">{tx.ground}</text>
    <!-- La marche : rayon caméra, rebonds, segment vers le ciel. -->
    {#each walk.segs as s, i (i)}
      <line class="seg {s.kind}" x1={s.a.x} y1={s.a.y} x2={s.b.x} y2={s.b.y} />
    {/each}
    {#each walk.hits as h, i (i)}
      <line class="normal" x1={h.p.x} y1={h.p.y} x2={h.p.x + 22 * h.n.x} y2={h.p.y + 22 * h.n.y} />
      <circle class="hit" cx={h.p.x} cy={h.p.y} r="5" />
      <text class="code half" x={h.p.x + 30 * h.n.x + (h.n.x < 0 ? -4 : 4)} y={h.p.y + 30 * h.n.y + 5} text-anchor={h.n.x < 0 ? 'end' : 'start'}>{i + 1} · {tx.half}</text>
    {/each}
    {#if walk.last}
      <circle class="cutdot" cx={walk.last.x} cy={walk.last.y} r="8" />
    {/if}
    <circle class="eye" cx={EYE.x} cy={EYE.y} r="6" />
    <text class="code" x={EYE.x - 10} y={EYE.y - 10} text-anchor="end"><Tspans text={tx.eye} /></text>
    <!-- Le relevé, sur deux lignes : le fond vu, puis × ½ par rebond = la couleur du rayon, ou noir. -->
    <rect class="legend-bg" x="0" y={GY + 12} width={W} height={H - GY - 12} />
    {#if walk.sky}
      <rect class="swatch" x={sw.x} y={sw.y} width={sw.s} height={sw.s} fill={cssColor(walk.sky)} />
      <text class="code" x={sw.x + sw.s + 8} y={sw.y + 15}>{tx.bounces(k)} → {tx.skyWord} {v3(walk.sky)}</text>
      <rect class="swatch" x={sw.x} y={sw.y + sw.row} width={sw.s} height={sw.s} fill={cssColor(walk.color)} />
      <text class="code" x={sw.x + sw.s + 8} y={sw.y + sw.row + 15}>{halves} = {v3(walk.color)}</text>
    {:else}
      <rect class="swatch" x={sw.x} y={sw.y} width={sw.s} height={sw.s} fill="rgb(0,0,0)" />
      <text class="code" x={sw.x + sw.s + 8} y={sw.y + 15}>{tx.cut(maxRays)}</text>
      <text class="code" x={sw.x + sw.s + 8} y={sw.y + sw.row + 15}>{tx.black} = [0, 0, 0]</text>
    {/if}
  </svg>
  <div class="controls" role="group" aria-label={tx.redraw}>
    {#if mode === 'depth'}
      <span class="lbl">{tx.depth}{locale === 'fr' ? '\u00A0:' : ':'}</span>
      {#each DEPTHS as d (d)}
        <button class:on={depth === d} onclick={() => (depth = d)}>{d}</button>
      {/each}
    {/if}
    <button class="redraw" onclick={() => (draw = draw + 1)}>🎲 {tx.redraw}</button>
  </div>
  <figcaption><Prose text={caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 72ch; }
  svg { width: 100%; max-width: 640px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; }
  .ground { fill: color-mix(in srgb, var(--texte) 14%, transparent); }
  .horizon { stroke: var(--texte); stroke-width: 1.5; }
  .sphere { fill: color-mix(in srgb, var(--texte) 22%, var(--surface)); stroke: var(--texte); stroke-width: 1.5; }
  .seg { stroke-width: 2.5; stroke-linecap: round; }
  .seg.camera { stroke: var(--rouge); stroke-width: 3; }
  .seg.bounce { stroke: var(--orange); }
  .seg.sky { stroke: var(--ciel); stroke-dasharray: 7 5; }
  .normal { stroke: var(--turquoise); stroke-width: 2; opacity: 0.9; }
  .hit { fill: var(--rose); stroke: var(--encre); stroke-width: 1.5; }
  .cutdot { fill: #000; stroke: var(--rouge); stroke-width: 2; }
  .eye { fill: var(--or); stroke: var(--encre); stroke-width: 1.5; }
  .legend-bg { fill: var(--encre); }
  .swatch { stroke: var(--texte); stroke-width: 1.5; rx: 4; }
  text { font-family: var(--font); font-size: 12px; fill: var(--text); }
  .code { font-family: var(--font-mono); font-size: 12px; font-weight: 600; }
  .code.dim { fill: var(--sourd); font-weight: 500; }
  .code.half { fill: var(--orange); font-size: 11px; }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 8px; }
  .lbl { color: var(--text-dim); font-size: 0.9rem; margin-right: 4px; }
  button { font: inherit; font-size: 0.85rem; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  button.on { background: var(--rouge); color: var(--encre); border-color: var(--rouge); font-weight: 700; }
  button.redraw { margin-left: auto; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    button { min-height: 44px; }
    text { font-size: 16px; }
    .code { font-size: 15px; }
    .code.half { font-size: 14px; }
  }
</style>
