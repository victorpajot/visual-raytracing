<script lang="ts">
  /**
   * Étape 8, cas pratique « Le fuzz » : les directions de sortie des N samples du pixel, posées au même
   * point. Au milieu, la direction du reflet (calculée, longueur 1) et la petite sphère de rayon fuzz
   * autour de son bout : chaque {{orange:trait}} est un tirage qui finit sur cette sphère. Un tirage qui
   * passe sous la surface est absorbé, en rouge pointillé. Les directions viennent des rebonds du rendu,
   * pas d'un tirage refait pour le dessin.
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import type { Locale } from '../../steps/types';
  import type { MetalBounce } from './metal';
  import { add, mul, n as num, sub, type V } from './rayPixel';
  import { fitProjection, pointsOf, projector, rotator } from './frame3d';

  let {
    bounces,
    locale,
  }: {
    /** Le premier rebond sur du métal de chaque sample du pixel (le même point, à la gigue près). */
    bounces: MetalBounce[];
    locale: Locale;
  } = $props();

  const L = {
    fr: {
      hint: 'glisser pour tourner',
      surface: 'surface',
      mirror: 'unit(reflect)',
      normal: 'n',
      fuzzBall: 'sphère de rayon fuzz',
      readout: (N: number, lost: number, fuzz: number) =>
        `fuzz ${num(fuzz)} · ${N} ${N > 1 ? 'directions tirées' : 'direction tirée'} sur la sphère de rayon fuzz${lost > 0 ? ` · ${lost} sous la surface : absorbé${lost > 1 ? 's' : ''}` : ' · aucune sous la surface'}`,
      caption:
        "Les directions de sortie des samples du pixel, posées au même point et vues dans le repère de la surface. Elles finissent toutes sur la sphère de rayon fuzz centrée au bout de la direction du reflet ; celles qui passent sous la {{turquoise:surface}} sont absorbées.",
      none: 'Aucun sample de ce pixel ne touche de métal.',
    },
    en: {
      hint: 'drag to rotate',
      surface: 'surface',
      mirror: 'unit(reflect)',
      normal: 'n',
      readout: (N: number, lost: number, fuzz: number) =>
        `fuzz ${num(fuzz)} · ${N} ${N > 1 ? 'directions drawn' : 'direction drawn'} on the sphere of radius fuzz${lost > 0 ? ` · ${lost} below the surface: absorbed` : ' · none below the surface'}`,
      caption:
        'The outgoing directions of the samples of the pixel, placed at the same point and seen in the frame of the surface. They all end on the sphere of radius fuzz centred at the tip of the reflected direction; those passing below the {{turquoise:surface}} are absorbed.',
      none: 'No sample of this pixel hits metal.',
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  let rot = $state({ yaw: 0.35, pitch: 0.35 });
  let drag = $state<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  function down(e: PointerEvent) {
    drag = { x: e.clientX, y: e.clientY, yaw: rot.yaw, pitch: rot.pitch };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    rot = { yaw: drag.yaw + (e.clientX - drag.x) * 0.012, pitch: Math.max(-1.4, Math.min(1.4, drag.pitch + (e.clientY - drag.y) * 0.012)) };
  }
  const up = () => (drag = null);
  const R = $derived(rotator(rot));

  /** Le rebond de référence : celui du sample 0 ; les autres donnent leurs directions. */
  const ref = $derived(bounces[0] ?? null);
  const fuzz = $derived(ref?.fuzz ?? 0);
  const lost = $derived(bounces.filter((b) => b.absorbed).length);
  const ORIGIN: V = [0, 0, 0];
  /**
   * Le dessin est fait dans le repère de la SURFACE : la {{turquoise:normale}} vers le haut, le plan de
   * la surface à plat, et le {{rouge:rayon}} qui arrive dans le plan de face. C'est un changement de
   * repère orthonormé : les longueurs et les angles sont ceux du rendu, seule l'orientation change,
   * et le schéma se lit pareil quel que soit le pixel choisi.
   */
  const frame = $derived.by(() => {
    const nv: V = ref ? ref.normal : [0, 1, 0];
    const din: V = ref ? ref.dir : [0, -1, 0];
    // t1 : la part du rayon qui glisse le long de la surface, ramenée à la longueur 1.
    let t1: V = sub(din, mul(nv, din[0] * nv[0] + din[1] * nv[1] + din[2] * nv[2]));
    const l1 = Math.hypot(...t1);
    t1 = l1 > 1e-9 ? mul(t1, 1 / l1) : (Math.abs(nv[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
    const t2: V = [nv[1] * t1[2] - nv[2] * t1[1], nv[2] * t1[0] - nv[0] * t1[2], nv[0] * t1[1] - nv[1] * t1[0]];
    return (d: V): V => [d[0] * t1[0] + d[1] * t1[1] + d[2] * t1[2], d[0] * nv[0] + d[1] * nv[1] + d[2] * nv[2], d[0] * t2[0] + d[1] * t2[1] + d[2] * t2[2]];
  });
  /** Toutes les directions ramenées à la longueur de leur vecteur (unit(reflect) + fuzz · u). */
  const dirs = $derived(bounces.map((b) => ({ d: frame((b.out ?? b.unit) as V), absorbed: b.absorbed })));
  const mirror = $derived<V>(ref ? frame(ref.unit) : [0, 1, 0]);
  const nrm: V = [0, 1, 0];

  const W = 400, HT = 300;
  /** Le plan de la surface : dans ce repère, le carré horizontal autour du point. */
  const plane: V[] = [
    [0.95, 0, 0.95],
    [0.95, 0, -0.95],
    [-0.95, 0, -0.95],
    [-0.95, 0, 0.95],
  ];
  const fit = $derived<V[]>([
    ORIGIN,
    ...dirs.map((x) => x.d),
    ...plane,
    add(mirror, [fuzz + 0.15, fuzz + 0.15, fuzz + 0.15]),
    sub(mirror, [fuzz + 0.15, fuzz + 0.15, fuzz + 0.15]),
    nrm,
  ]);
  const proj = $derived(fitProjection(fit, R, { x0: 40, x1: W - 40, y0: 34, y1: HT - 52 }));
  const P = $derived(projector(R, proj));
  const pts = $derived(pointsOf(P));
  const O = $derived(P(ORIGIN));
  const mEnd = $derived(P(mirror));
  const nEnd = $derived(P(nrm));
  const uid = 'fuzzd';
</script>

<figure>
  {#if !ref}
    <p class="none">{tx.none}</p>
  {:else}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <svg
      viewBox="0 0 {W} {HT}"
      role="img"
      aria-label={plainText(tx.caption)}
      class:dragging={!!drag}
      onpointerdown={down}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={up}
      ondblclick={() => (rot = { yaw: 0.35, pitch: 0.35 })}
    >
      <defs>
        <marker id="{uid}-turq" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--turquoise)" /></marker>
        <marker id="{uid}-pale" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--pale)" /></marker>
      </defs>

      <polygon class="plane" points={pts(plane)} />
      <text class="dim" x="10" y={HT - 34}>{tx.surface}</text>

      {#if fuzz > 0}
        <circle class="ball" cx={mEnd.x} cy={mEnd.y} r={fuzz * proj.s} />
      {/if}

      {#each dirs as x, k (k)}
        {@const q = P(x.d)}
        <line class="draw" class:absorbed={x.absorbed} x1={O.x} y1={O.y} x2={q.x} y2={q.y} />
        <circle class="tip" class:absorbed={x.absorbed} cx={q.x} cy={q.y} r="3" />
      {/each}

      <line class="mirror" x1={O.x} y1={O.y} x2={mEnd.x} y2={mEnd.y} marker-end="url(#{uid}-pale)" />
      <text class="code pale" x={Math.min(W - 12, Math.max(12, mEnd.x))} y={Math.max(16, mEnd.y - fuzz * proj.s - 10)} text-anchor="middle">{tx.mirror}</text>
      <line class="normal" x1={O.x} y1={O.y} x2={nEnd.x} y2={nEnd.y} marker-end="url(#{uid}-turq)" />
      <text class="code turq" x={nEnd.x + 8} y={nEnd.y - 4}>{tx.normal}</text>
      <circle class="p" cx={O.x} cy={O.y} r="5" />

      <text class="dim hint" x={W - 8} y="14" text-anchor="end">↻ {tx.hint}</text>
      <text class="code small" x="10" y={HT - 10}>{tx.readout(dirs.length, lost, fuzz)}</text>
    </svg>
  {/if}
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 4px 0; max-width: 72ch; }
  svg { width: 100%; max-width: 420px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; touch-action: pan-y; cursor: grab; user-select: none; }
  svg.dragging { cursor: grabbing; }
  .plane { fill: color-mix(in srgb, var(--turquoise) 10%, transparent); stroke: var(--turquoise); stroke-width: 1.2; opacity: 0.7; }
  .ball { fill: color-mix(in srgb, var(--orange) 8%, transparent); stroke: var(--sourd); stroke-width: 1.2; stroke-dasharray: 4 4; }
  .draw { stroke: var(--orange); stroke-width: 1.6; opacity: 0.8; }
  .draw.absorbed { stroke: var(--rouge); stroke-dasharray: 4 3; opacity: 0.7; }
  .tip { fill: var(--orange); }
  .tip.absorbed { fill: var(--rouge); }
  .mirror { stroke: var(--pale); stroke-width: 2.5; }
  .normal { stroke: var(--turquoise); stroke-width: 2.5; }
  .p { fill: var(--rose); stroke: var(--encre); stroke-width: 1.5; }
  text { font-family: var(--font); font-size: 12px; fill: var(--texte); }
  .code { font-family: var(--font-mono); font-size: 12px; font-weight: 600; }
  .code.pale { fill: var(--pale); }
  .code.turq { fill: var(--turquoise); }
  .code.small, .small { font-weight: 500; font-size: 11px; fill: var(--sourd); }
  .dim { fill: var(--sourd); }
  .hint { font-size: 10px; }
  .none { color: var(--text-dim); font-size: 0.9rem; margin: 0; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    text { font-size: 14px; }
    .code { font-size: 13px; }
    .code.small, .small { font-size: 12.5px; }
  }
</style>
