<script lang="ts">
  /**
   * Dessine un VecScene (vecScene.ts) : le repère 3D des schémas pas à pas, décrit par des données.
   * Glisser pour tourner, double-clic pour revenir. En rouge, ce que la ligne calcule.
   */
  import type { Locale } from '../../steps/types';
  import { typo } from '../typo';
  import { n } from './rayPixel';
  import { HOME, axesFor, fitProjection, mid, pointsOf, projector, rotator, tickEnd, tickFor, type P2 } from './frame3d';
  import { layoutLabels, type Cls, type LabelAsk, type VecScene } from './vecScene';

  let { scene, locale, id }: { scene: VecScene; locale: Locale; id: string } = $props();
  const hint = $derived(locale === 'fr' ? 'glisser pour tourner' : 'drag to rotate');

  const home = $derived(scene.home ?? HOME);
  /** L'écart à l'orientation de départ : la scène peut changer sans perdre la rotation choisie. */
  let turn = $state({ yaw: 0, pitch: 0 });
  let drag = $state<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  function down(e: PointerEvent) {
    drag = { x: e.clientX, y: e.clientY, yaw: turn.yaw, pitch: turn.pitch };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    turn = { yaw: drag.yaw + (e.clientX - drag.x) * 0.012, pitch: drag.pitch + (e.clientY - drag.y) * 0.012 };
  }
  const up = () => (drag = null);
  const R = $derived(rotator({ yaw: home.yaw + turn.yaw, pitch: Math.max(-1.5, Math.min(1.5, home.pitch + turn.pitch)) }));

  const W = 400, HT = 236;
  const legendH = $derived(scene.legend.length * 15 + 8);
  const area = $derived({ x0: 40, x1: 360, y0: 32, y1: HT - legendH - 14 });
  const proj = $derived(fitProjection(scene.fit, R, area));
  const P = $derived(projector(R, proj));
  const pts = $derived(pointsOf(P));
  const tick = $derived(tickFor(proj.s));
  const axes = $derived(scene.axes ? axesFor(scene.fit, tick, proj.s, P) : []);
  const CLS = ['red', 'pale', 'turq', 'rose', 'or', 'vert', 'violet', 'orange', 'lime', 'ciel', 'texte'] as const;

  type Labelled = { cls: Cls; ask: LabelAsk };
  const labelled = $derived(
    scene.items.flatMap((it): Labelled[] => {
      if ((it.kind !== 'vec' && it.kind !== 'dot') || !it.label) return [];
      const at = it.kind === 'dot' ? P(it.p) : it.at === 'mid' ? mid(P(it.a), P(it.b)) : P(it.b);
      return [{ cls: it.cls, ask: { at, label: typeof it.label === 'string' ? { text: it.label } : it.label } }];
    }),
  );
  const placed = $derived(
    layoutLabels(
      labelled.map((l) => l.ask),
      {
        segs: scene.items.flatMap((it): [P2, P2][] => (it.kind === 'vec' ? [[P(it.a), P(it.b)]] : [])),
        dots: scene.items.flatMap((it) => (it.kind === 'dot' ? [P(it.p)] : it.kind === 'vec' && it.tip !== false ? [P(it.b)] : [])),
      },
      W, 18, HT - legendH - 2, 12.5,
    ),
  );
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<svg
  viewBox="0 0 {W} {HT}"
  role="img"
  aria-label={scene.legend.map((l) => l[1]).join(' ; ')}
  class:dragging={!!drag}
  onpointerdown={down}
  onpointermove={move}
  onpointerup={up}
  onpointercancel={up}
  ondblclick={() => (turn = { yaw: 0, pitch: 0 })}
>
  <defs>
    {#each CLS as c (c)}
      <marker id="{id}-{c}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="f {c}" d="M0,0 L10,5 L0,10 z" /></marker>
    {/each}
    <marker id="{id}-ax" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--sourd)" /></marker>
    <clipPath id="{id}-clip"><rect x="0" y="0" width={W} height={HT - legendH} /></clipPath>
  </defs>
  <g clip-path="url(#{id}-clip)">
    {#each axes as ax (ax.a)}
      {@const a0 = P(ax.at(ax.from))}
      {@const a1 = P(ax.at(ax.to))}
      <line class="ax" x1={a0.x} y1={a0.y} x2={a1.x} y2={a1.y} marker-end="url(#{id}-ax)" />
      {#each ax.ticks as v, i (v)}
        {@const q = P(ax.at(v))}
        {@const d = P(tickEnd(ax, v, tick))}
        <line class="tick" x1={q.x} y1={q.y} x2={d.x} y2={d.y} />
        {#if v !== 0 && i % ax.every === 0}<text class="num" x={q.x + ax.perp.x} y={q.y + ax.perp.y + 3} text-anchor="middle">{n(v)}</text>{/if}
      {/each}
      <text class="axname" x={a1.x + 8} y={a1.y + 4}>{ax.name}</text>
    {/each}
    {#each scene.items as it, k (k)}
      {#if it.kind === 'ball'}
        {@const c = P(it.c)}
        <circle class="ball s {it.cls ?? 'texte'}" class:dashed={it.dashed} cx={c.x} cy={c.y} r={it.r * proj.s} />
      {:else if it.kind === 'poly'}
        <polygon class="poly s {it.cls}" class:dashed={it.dashed} points={pts(it.pts)} />
      {:else if it.kind === 'vec'}
        {@const a = P(it.a)}
        {@const b = P(it.b)}
        <line class="vec s {it.cls}" class:thick={it.thick} class:dashed={it.dashed} x1={a.x} y1={a.y} x2={b.x} y2={b.y} marker-end={it.tip === false ? undefined : `url(#${id}-${it.cls})`} />
      {:else}
        {@const q = P(it.p)}
        <circle class="dot f {it.cls}" cx={q.x} cy={q.y} r={it.r ?? 5} />
      {/if}
    {/each}
    <!-- Les étiquettes par-dessus tous les traits, avec un halo de la couleur du fond. -->
    {#each placed as l, k (k)}
      <text class="code f {labelled[k].cls}" x={l.x} y={l.y}>{l.text}</text>
    {/each}
  </g>
  <text class="hint" x={W - 8} y="14" text-anchor="end">↻ {hint}</text>
  <rect class="legend-bg" x="0" y={HT - legendH} width={W} height={legendH} />
  {#each scene.legend as [cls, txt], i (i)}
    <text class="code leg f {cls}" x="10" y={HT - (scene.legend.length - 1 - i) * 15 - 8}>{locale === 'fr' ? typo(txt) : txt}</text>
  {/each}
</svg>

<style>
  svg { width: 100%; max-width: 420px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; margin: 4px 0; touch-action: pan-y; cursor: grab; user-select: none; }
  svg.dragging { cursor: grabbing; }
  .ax, .tick { stroke: var(--sourd); stroke-width: 1; opacity: 0.8; }
  .num { fill: var(--pale); font: 9px var(--font-mono); }
  .axname { fill: var(--texte); font: 600 12px var(--font-mono); }
  .f.red { fill: var(--rouge); } .s.red { stroke: var(--rouge); }
  .f.pale { fill: var(--pale); } .s.pale { stroke: var(--pale); }
  .f.turq { fill: var(--turquoise); } .s.turq { stroke: var(--turquoise); }
  .f.rose { fill: var(--rose); } .s.rose { stroke: var(--rose); }
  .f.or { fill: var(--or); } .s.or { stroke: var(--or); }
  .f.vert { fill: var(--vert); } .s.vert { stroke: var(--vert); }
  .f.violet { fill: var(--violet); } .s.violet { stroke: var(--violet); }
  .f.orange { fill: var(--orange); } .s.orange { stroke: var(--orange); }
  .f.lime { fill: var(--lime); } .s.lime { stroke: var(--lime); }
  .f.ciel { fill: var(--ciel); } .s.ciel { stroke: var(--ciel); }
  .f.texte { fill: var(--texte); } .s.texte { stroke: var(--texte); }
  text.pale { fill: var(--sourd); }
  .ball { fill: color-mix(in srgb, var(--texte) 8%, transparent); stroke-width: 1.4; opacity: 0.85; }
  .ball.ciel { fill: color-mix(in srgb, var(--ciel) 10%, transparent); }
  .poly { fill: color-mix(in srgb, var(--ciel) 9%, transparent); stroke-width: 1.3; }
  .poly.vert { fill: color-mix(in srgb, var(--vert) 10%, transparent); }
  .poly.or { fill: color-mix(in srgb, var(--or) 14%, transparent); }
  .vec { stroke-width: 2.2; }
  .vec.thick { stroke-width: 3.4; }
  .dashed { stroke-dasharray: 5 4; }
  .dot { stroke: var(--encre); stroke-width: 1.5; }
  .code { font: 500 11.5px var(--font-mono); paint-order: stroke; stroke: var(--surface); stroke-width: 3px; stroke-linejoin: round; }
  .code.leg { stroke: none; }
  .hint { fill: var(--sourd); font: 10px var(--font); }
  .legend-bg { fill: var(--encre); }
  @media (max-width: 800px) {
    .code { font-size: 12.5px; }
    .num { font-size: 11px; }
  }
</style>
