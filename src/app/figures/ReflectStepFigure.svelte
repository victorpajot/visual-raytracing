<script lang="ts">
  /**
   * Un repère 3D par ligne du cas pratique « Le rebond miroir » (étape 8) : le {{rouge:rayon}} du sample,
   * le point touché {{rose:P}}, sa {{turquoise:normale}}, la part le long de la normale, le reflet, puis le
   * fuzz et le nouveau rayon. En rouge, ce que la ligne calcule. Les lignes 2 à 4 cadrent sur les vecteurs
   * dessinés (règle de l'étape 7). Même repère que les autres pas à pas (frame3d.ts) : glisser pour tourner,
   * double-clic pour revenir.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import { add, mul, n, sub, v3, type V } from './rayPixel';
  import type { MetalWalk, MetalBounce } from './metal';
  import { HOME, axesFor, fitProjection, mid, pointsOf, projector, rotator, tickEnd, tickFor } from './frame3d';
  import { GROUND_CENTER, GROUND_RADIUS } from './normals';
  import { SPHERE_Z } from './sphereHit';

  let {
    k,
    w,
    b,
    spheres,
    locale,
  }: {
    k: 0 | 1 | 2 | 3 | 4 | 5;
    w: MetalWalk;
    /** Le rebond détaillé : le premier du sample, sur une sphère de métal. */
    b: MetalBounce;
    /** Les sphères de la scène, pour les dessiner autour. */
    spheres: { center: V; radius: number; metal: boolean }[];
    locale: Locale;
  } = $props();

  const L = {
    fr: { hint: 'glisser pour tourner', sky: 'le ciel', black: 'profondeur max : noir', absorbed: 'absorbé', len: 'longueur', names: ['la sphère mate', 'le sol', 'le miroir', 'le métal doré'] },
    en: { hint: 'drag to rotate', sky: 'the sky', black: 'max depth: black', absorbed: 'absorbed', len: 'length', names: ['the matte sphere', 'the ground', 'the mirror', 'the golden metal'] },
  };
  const t = $derived(typoDeep(L[locale]));
  const nameOf = (prim: number) => t.names[prim] ?? `#${prim}`;

  let rot = $state({ ...HOME });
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

  const EYE: V = [0, 0, 0];
  const b2 = $derived(w.bounces[1] ?? null);
  /** Le bout du nouveau rayon : le point touché suivant, ou un peu plus loin s'il part vers le fond. */
  const next = $derived<V>(b2 ? b2.p : add(b.p, mul(b.out ?? b.unit, 6)));
  /** La vue est locale à partir de la ligne 2 : les vecteurs dessinés tiennent dans le cadre. */
  const zoom = $derived(k >= 2 && k <= 4);
  const ballOf = (c: V, r: number): V[] => [
    [c[0] - r, c[1], c[2]], [c[0] + r, c[1], c[2]],
    [c[0], c[1] - r, c[2]], [c[0], c[1] + r, c[2]],
    [c[0], c[1], c[2] - r], [c[0], c[1], c[2] + r],
  ];
  /** Les sphères visibles autour (le sol est dessiné à part, c'est un plan à cette échelle). */
  const balls = $derived(spheres.filter((s) => s.radius < 100));
  const fit = $derived.by((): V[] => {
    if (zoom) {
      // Chaque ligne cadre sur SES vecteurs : la part le long de la normale est sept fois plus longue
      // que la normale, et un cadrage commun écraserait le schéma du fuzz.
      const tips: V[] =
        k === 2
          ? [b.p, sub(b.p, b.dir), add(b.p, b.normal), add(b.p, b.along)]
          : k === 3
            ? [b.p, add(b.p, b.dir), add(b.p, b.normal), add(b.p, b.reflected)]
            : [b.p, add(b.p, b.normal), add(b.p, b.unit), add(b.p, b.out ?? b.unit)];
      const m = k === 4 ? 0.35 : 0.6;
      return tips.flatMap((q): V[] => [add(q, [m, m, m]), add(q, [-m, -m, -m])]);
    }
    const base: V[] = [EYE, ...balls.flatMap((s) => ballOf(s.center, s.radius))];
    if (k === 5) base.push(next);
    return base;
  });

  const legend = $derived.by((): [string, string][] => {
    switch (k) {
      case 0:
        return [['lime', `t = ${n(b.t)}   (${nameOf(b.prim)})`], ['red', `P = ${v3(b.p)}`]];
      case 1:
        return [['vert', `P − center = ${v3(sub(b.p, b.center))}   (${t.len} ${n(b.radius)})`], ['red', `n = ${v3(b.normal)}   (${t.len} 1)`]];
      case 2:
        return [['pale', `direction · n = ${n(b.dotDN)}`], ['red', `2 · (direction · n) · n = ${v3(b.along)}`]];
      case 3:
        return [['pale', `direction = ${v3(b.dir)}`], ['red', `reflect = ${v3(b.reflected)}`], ['pale', `unit(reflect) = ${v3(b.unit)}   (${t.len} 1)`]];
      case 4:
        return b.absorbed
          ? [['pale', `fuzz · u = ${v3(mul(b.u, b.fuzz))}`], ['red', `direction_1 · n = ${n(b.dotOutN)} ≤ 0 : ${t.absorbed}`]]
          : [['pale', `fuzz · u = ${v3(mul(b.u, b.fuzz))}`], ['red', `direction_1 = unit(reflect) + fuzz · u = ${v3(b.out ?? b.unit)}`]];
      default:
        return b2
          ? [['lime', `t_1 = ${n(b2.t)}   (${nameOf(b2.prim)})`], ['red', `P_1 = ${v3(b2.p)}`]]
          : w.end === 'background'
            ? [['red', `rebond_1 → ${t.sky}`], ['pale', `albedo × ${v3(w.bg ?? [0, 0, 0])} = ${v3(w.color)}`]]
            : [['red', t.black]];
    }
  });

  const W = 400, HT = 236;
  const legendH = $derived(legend.length * 15 + 8);
  const area = $derived({ x0: 36, x1: 364, y0: 30, y1: HT - legendH - 10 });
  const proj = $derived(fitProjection(fit, R, area));
  const P = $derived(projector(R, proj));
  const pts = $derived(pointsOf(P));
  const tick = $derived(tickFor(proj.s));
  const axes = $derived(axesFor(zoom ? [b.p] : fit, tick, proj.s, P));

  /** Une étiquette longue bascule à gauche de son point quand elle sortirait du cadre. */
  const lab = (q: { x: number; y: number }, dx = 8) => (q.x > W * 0.55 ? { x: q.x - dx, anchor: 'end' as const } : { x: q.x + dx, anchor: 'start' as const });
  const uid = $derived(`rsf${k}`);
  const eye = $derived(P(EYE));
  const pP = $derived(P(b.p));
  const groundY = GROUND_CENTER[1] + GROUND_RADIUS;
  const groundQuad = $derived.by((): V[] => [
    [-24, groundY, 3],
    [24, groundY, 3],
    [24, groundY, SPHERE_Z - 14],
    [-24, groundY, SPHERE_Z - 14],
  ]);
  const showGround = $derived(!zoom && (b.prim === 1 || b2?.prim === 1));
  // Les bouts des vecteurs dessinés.
  const dirStart = $derived(P(sub(b.p, b.dir)));
  const nEnd = $derived(P(add(b.p, b.normal)));
  const alongEnd = $derived(P(add(b.p, b.along)));
  const reflEnd = $derived(P(add(b.p, b.reflected)));
  const unitEnd = $derived(P(add(b.p, b.unit)));
  const outEnd = $derived(P(add(b.p, b.out ?? b.unit)));
  const nextP = $derived(P(next));
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<svg
  viewBox="0 0 {W} {HT}"
  role="img"
  class="step-fig"
  class:dragging={!!drag}
  data-step={k}
  onpointerdown={down}
  onpointermove={move}
  onpointerup={up}
  onpointercancel={up}
  ondblclick={() => (rot = { ...HOME })}
>
  <defs>
    <marker id="{uid}-pale" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--pale)" /></marker>
    <marker id="{uid}-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--rouge)" /></marker>
    <marker id="{uid}-vert" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--vert)" /></marker>
    <marker id="{uid}-turq" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--turquoise)" /></marker>
    <marker id="{uid}-ax" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--sourd)" /></marker>
    <clipPath id="{uid}-clip"><rect x="0" y="0" width={W} height={HT - legendH} /></clipPath>
  </defs>

  <g clip-path="url(#{uid}-clip)">
    {#if showGround}<polygon class="ground" points={pts(groundQuad)} />{/if}
    {#if !zoom}
      {#each axes as ax (ax.a)}
        {@const a0 = P(ax.at(ax.from))}
        {@const a1 = P(ax.at(ax.to))}
        <line class="ax" x1={a0.x} y1={a0.y} x2={a1.x} y2={a1.y} marker-end="url(#{uid}-ax)" />
        {#each ax.ticks as v, i (v)}
          {@const q = P(ax.at(v))}
          {@const d = P(tickEnd(ax, v, tick))}
          <line class="tick" x1={q.x} y1={q.y} x2={d.x} y2={d.y} />
          {#if v !== 0 && i % ax.every === 0}<text class="num" x={q.x + ax.perp.x} y={q.y + ax.perp.y + 3} text-anchor="middle">{n(v)}</text>{/if}
        {/each}
        <text class="axname" x={a1.x + 8} y={a1.y + 4}>{ax.name}</text>
      {/each}
      <!-- Les sphères de la scène : celles de métal au trait plus clair. -->
      {#each balls as s, i (i)}
        {@const c = P(s.center)}
        <circle class="sphere" class:metal={s.metal} cx={c.x} cy={c.y} r={s.radius * proj.s} />
      {/each}
    {/if}

    {#if k === 0}
      <line class="ray thick" x1={eye.x} y1={eye.y} x2={pP.x} y2={pP.y} />
      <circle class="dot red" cx={pP.x} cy={pP.y} r="6" />
      <text class="code red" x={pP.x + 8} y={pP.y - 8}>P</text>
    {:else if k === 1}
      <line class="ray" x1={eye.x} y1={eye.y} x2={pP.x} y2={pP.y} />
      {@const C = P(b.center)}
      <line class="vec vert" x1={C.x} y1={C.y} x2={pP.x} y2={pP.y} marker-end="url(#{uid}-vert)" />
      {@const lab = mid(C, pP)}
      <text class="code vert" x={lab.x + 8} y={lab.y + 4}>P − center</text>
      <line class="vec red thick" x1={pP.x} y1={pP.y} x2={nEnd.x} y2={nEnd.y} marker-end="url(#{uid}-red)" />
      <text class="code red" x={nEnd.x + 6} y={nEnd.y - 6}>n</text>
      <circle class="dot rose" cx={pP.x} cy={pP.y} r="5" />
    {:else if k === 2}
      <!-- La part le long de la normale : le rayon arrive, n donne la direction, 2·(direction·n)·n la longueur. -->
      <line class="ray" x1={dirStart.x} y1={dirStart.y} x2={pP.x} y2={pP.y} marker-end="url(#{uid}-red)" />
      {@const ld = lab(dirStart, 6)}
      <text class="code red" x={ld.x} y={dirStart.y - 6} text-anchor={ld.anchor}>direction</text>
      <line class="vec turq" x1={pP.x} y1={pP.y} x2={nEnd.x} y2={nEnd.y} marker-end="url(#{uid}-turq)" />
      <text class="code turq" x={nEnd.x + 6} y={nEnd.y - 6}>n</text>
      <line class="vec red thick" x1={pP.x} y1={pP.y} x2={alongEnd.x} y2={alongEnd.y} marker-end="url(#{uid}-red)" />
      {@const la = lab(alongEnd)}
      <text class="code red" x={la.x} y={alongEnd.y + 14} text-anchor={la.anchor}>2 · (direction · n) · n</text>
      <circle class="dot rose" cx={pP.x} cy={pP.y} r="5" />
      <text class="code rose" x={pP.x - 8} y={pP.y + 16} text-anchor="end">P</text>
    {:else if k === 3}
      <!-- Le reflet : direction posée en P, moins la part le long de n. -->
      {@const dirEnd = P(add(b.p, b.dir))}
      <line class="vec pale dashed" x1={pP.x} y1={pP.y} x2={dirEnd.x} y2={dirEnd.y} marker-end="url(#{uid}-pale)" />
      {@const le = lab(dirEnd, 6)}
      <text class="code pale" x={le.x} y={dirEnd.y + 14} text-anchor={le.anchor}>direction</text>
      <line class="vec pale" x1={dirEnd.x} y1={dirEnd.y} x2={reflEnd.x} y2={reflEnd.y} marker-end="url(#{uid}-pale)" />
      {@const lm = lab(mid(dirEnd, reflEnd), 10)}
      <text class="code pale" x={lm.x} y={mid(dirEnd, reflEnd).y + 4} text-anchor={lm.anchor}>− 2 · (direction · n) · n</text>
      <line class="vec red thick" x1={pP.x} y1={pP.y} x2={reflEnd.x} y2={reflEnd.y} marker-end="url(#{uid}-red)" />
      {@const lr = lab(reflEnd)}
      <text class="code red" x={lr.x} y={reflEnd.y - 8} text-anchor={lr.anchor}>reflect</text>
      <line class="vec turq" x1={pP.x} y1={pP.y} x2={nEnd.x} y2={nEnd.y} marker-end="url(#{uid}-turq)" />
      <text class="code turq" x={nEnd.x + 6} y={nEnd.y - 6}>n</text>
      <circle class="dot rose" cx={pP.x} cy={pP.y} r="5" />
      <text class="code rose" x={pP.x - 8} y={pP.y + 16} text-anchor="end">P</text>
    {:else if k === 4}
      <!-- Le fuzz : la petite sphère de rayon fuzz au bout de unit(reflect), et la direction tirée. -->
      <line class="vec pale" x1={pP.x} y1={pP.y} x2={unitEnd.x} y2={unitEnd.y} marker-end="url(#{uid}-pale)" />
      {@const lu = lab(unitEnd, 6)}
      <text class="code pale" x={lu.x} y={unitEnd.y - 10} text-anchor={lu.anchor}>unit(reflect)</text>
      {#if b.fuzz > 0}
        <circle class="unit" cx={unitEnd.x} cy={unitEnd.y} r={b.fuzz * proj.s} />
        <line class="vec pale dashed" x1={unitEnd.x} y1={unitEnd.y} x2={outEnd.x} y2={outEnd.y} />
      {/if}
      <line class="vec turq" x1={pP.x} y1={pP.y} x2={nEnd.x} y2={nEnd.y} marker-end="url(#{uid}-turq)" />
      <text class="code turq" x={nEnd.x + 6} y={nEnd.y - 6}>n</text>
      <line class="vec thick" class:red={!b.absorbed} class:absorbed={b.absorbed} x1={pP.x} y1={pP.y} x2={outEnd.x} y2={outEnd.y} marker-end="url(#{uid}-red)" />
      {@const lo = lab(outEnd)}
      <text class="code red" x={lo.x} y={outEnd.y + 16} text-anchor={lo.anchor}>{b.absorbed ? t.absorbed : 'direction_1'}</text>
      <circle class="dot rose" cx={pP.x} cy={pP.y} r="5" />
      <text class="code rose" x={pP.x - 8} y={pP.y + 16} text-anchor="end">P</text>
    {:else}
      <line class="ray" x1={eye.x} y1={eye.y} x2={pP.x} y2={pP.y} />
      {#if b.absorbed}
        <circle class="dot red" cx={pP.x} cy={pP.y} r="6" />
        <text class="code red" x={pP.x + 8} y={pP.y - 8}>{t.absorbed}</text>
      {:else}
        <line class="ray thick" x1={pP.x} y1={pP.y} x2={nextP.x} y2={nextP.y} marker-end={b2 ? undefined : `url(#${uid}-red)`} />
        {#if b2}
          <circle class="dot red" cx={nextP.x} cy={nextP.y} r="6" />
          <text class="code red" x={nextP.x + 8} y={nextP.y - 8}>P_1</text>
        {:else}
          <text class="code red" x={nextP.x + 8} y={nextP.y - 8}>{w.end === 'background' ? t.sky : t.black}</text>
        {/if}
      {/if}
      <circle class="dot rose" cx={pP.x} cy={pP.y} r="5" />
      <text class="code rose" x={pP.x - 8} y={pP.y + 16} text-anchor="end">P</text>
    {/if}
    {#if !zoom}
      <circle class="dot or" cx={eye.x} cy={eye.y} r="5" />
      <text class="code or" x={eye.x - 6} y={eye.y - 8} text-anchor="end">eye</text>
    {/if}
  </g>

  <text class="dim hint" x={W - 8} y="14" text-anchor="end">↻ {t.hint}</text>

  <rect class="legend-bg" x="0" y={HT - legendH} width={W} height={legendH} />
  {#each legend as [cls, txt], i (i)}
    <text class="code {cls}" x="10" y={HT - (legend.length - 1 - i) * 15 - 8}>{txt}</text>
  {/each}
</svg>

<style>
  svg { width: 100%; max-width: 420px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; margin: 4px 0; touch-action: pan-y; cursor: grab; user-select: none; }
  svg.dragging { cursor: grabbing; }
  .ax { stroke: var(--sourd); stroke-width: 1; opacity: 0.8; }
  .tick { stroke: var(--sourd); stroke-width: 1; opacity: 0.8; }
  .num { fill: var(--pale); font: 9px var(--font-mono); }
  .axname { fill: var(--texte); font: 600 12px var(--font-mono); }
  .sphere { fill: color-mix(in srgb, var(--texte) 10%, transparent); stroke: var(--texte); stroke-width: 1.4; opacity: 0.8; }
  .sphere.metal { fill: color-mix(in srgb, var(--ciel) 10%, transparent); stroke: var(--ciel); }
  .ground { fill: color-mix(in srgb, var(--vert) 10%, transparent); stroke: var(--vert); stroke-width: 1.5; opacity: 0.8; }
  .unit { fill: color-mix(in srgb, var(--pale) 12%, transparent); stroke: var(--pale); stroke-width: 1.2; stroke-dasharray: 3 4; }
  .vec { stroke-width: 2.5; }
  .vec.pale { stroke: var(--pale); }
  .vec.dashed { stroke-dasharray: 4 4; }
  .vec.red { stroke: var(--rouge); }
  .vec.vert { stroke: var(--vert); }
  .vec.turq { stroke: var(--turquoise); }
  .vec.absorbed { stroke: var(--rouge); stroke-dasharray: 5 4; opacity: 0.7; }
  .vec.thick { stroke-width: 3.5; }
  .ray { stroke: var(--rouge); stroke-width: 2; opacity: 0.75; }
  .ray.thick { stroke-width: 3; opacity: 1; }
  .dot.or { fill: var(--or); }
  .dot.red { fill: var(--rouge); stroke: var(--encre); stroke-width: 1.5; }
  .dot.rose { fill: var(--rose); stroke: var(--encre); stroke-width: 1.5; }
  .code { fill: var(--texte); font: 500 11.5px var(--font-mono); }
  .code.or { fill: var(--or); }
  .code.pale { fill: var(--pale); }
  .code.red { fill: var(--rouge); }
  .code.vert { fill: var(--vert); }
  .code.rose { fill: var(--rose); }
  .code.turq { fill: var(--turquoise); }
  .code.lime { fill: var(--lime); }
  .dim { fill: var(--sourd); font: 11px var(--font); }
  .hint { font-size: 10px; }
  .legend-bg { fill: var(--encre); }
  @media (max-width: 800px) {
    .code { font-size: 13px; }
    .num { font-size: 11px; }
  }
</style>
