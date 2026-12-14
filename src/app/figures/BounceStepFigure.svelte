<script lang="ts">
  /**
   * Un petit repère 3D par ligne du cas pratique « Le premier rebond » (étape 6) : l'œil (or), le rayon du
   * sample 0, le point touché P (rose), sa normale n (turquoise), les tirages du vecteur unitaire, la
   * direction gardée et le nouveau rayon ; en rouge, ce que la ligne calcule. Les lignes 2 et 3 zooment sur
   * P : la sphère unité des tirages y tient dans le cadre. Même repère que RayStepFigure (frame3d.ts) :
   * glisser pour tourner, double-clic pour revenir.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import { add, mul, n, sub, v3, type V } from './rayPixel';
  import type { WalkCalc } from './diffuse';
  import type { DiffuseVariant } from '../../engine/closures';
  import { SPHERE_RADIUS, SPHERE_Z } from './sphereHit';
  import { GROUND_CENTER, GROUND_RADIUS } from './normals';
  import { HOME, axesFor, fitProjection, mid, pointsOf, projector, rotator, tickEnd, tickFor } from './frame3d';

  let { k, w, locale, variant = 'hemisphere' }: { k: 0 | 1 | 2 | 3 | 4; w: WalkCalc; locale: Locale; variant?: DiffuseVariant } = $props();
  /** Lambert (étape 7) : la ligne 3 dessine la somme {{turquoise:n}} + u au lieu du test du côté. */
  const cos = $derived(variant === 'lambert');

  const L = {
    fr: { hint: 'glisser pour tourner', sphere: 'sphère', ground: 'sol', sky: 'rien : le fond', rejected: 'rejeté', kept: 'gardé', flipped: 'retourné', len: 'longueur', black: 'profondeur max : noir' },
    en: { hint: 'drag to rotate', sphere: 'sphere', ground: 'ground', sky: 'nothing: the background', rejected: 'rejected', kept: 'kept', flipped: 'flipped', len: 'length', black: 'max depth: black' },
  };
  const t = $derived(typoDeep(L[locale]));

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
  const CENTER: V = [0, 0, SPHERE_Z];
  const b = $derived(w.bounces[0] ?? null);
  const b2 = $derived(w.bounces[1] ?? null);
  const ground = $derived(b?.winner === 1);
  const P0 = $derived<V | null>(b ? b.p : null);
  /** Le bout du nouveau rayon : le point touché suivant, ou 4 unités plus loin s'il part vers le fond. */
  const next = $derived<V | null>(b ? (b2 ? b2.p : add(b.p, mul(b.out, 4))) : null);
  const ball = ((): V[] => {
    const r = SPHERE_RADIUS, c = CENTER;
    return [[c[0] - r, c[1], c[2]], [c[0] + r, c[1], c[2]], [c[0], c[1] - r, c[2]], [c[0], c[1] + r, c[2]], [c[0], c[1], c[2] - r], [c[0], c[1], c[2] + r]];
  })();
  const zoom = $derived(k === 2 || k === 3);
  // Ce que la vue doit contenir : l'œil et la sphère (lignes 0, 1, 4), ou la sphère unité autour de P (lignes 2, 3).
  const fit = $derived.by((): V[] => {
    if (!b) return [EYE, ...ball, add(EYE, mul(w.dir0, 2))];
    if (zoom) {
      // Lambert (ligne 3) : la vue tient les trois vecteurs dessinés, n, u et leur somme.
      if (cos && k === 3) {
        const m = 0.4;
        return [b.p, add(b.p, b.normal), add(b.p, b.u), add(b.p, b.sum)].flatMap((q): V[] => [add(q, [m, m, m]), add(q, [-m, -m, -m])]);
      }
      const z = 1.3;
      return [add(b.p, [-z, -z, -z]), add(b.p, [z, z, z]), add(b.p, [-z, z, z]), add(b.p, [z, -z, -z]), add(b.p, [z, z, -z]), add(b.p, [-z, -z, z])];
    }
    if (k === 4) return [b.p, next!, ...ball];
    const base: V[] = [EYE, ...ball];
    if (ground) base.push(b.p, add(b.p, [0, -1.2, 0]));
    if (k === 1) base.push(add(b.p, mul(b.normal, 2)));
    return base;
  });
  const legend = $derived.by((): [string, string][] => {
    if (!b) return [['red', t.sky]];
    switch (k) {
      case 0: return [['lime', `t = ${n(b.t)}   (${b.winner === 0 ? t.sphere : t.ground})`], ['red', `P = ${v3(b.p)}`]];
      case 1: return [['vert', `P − center = ${v3(sub(b.p, b.center))}   (${t.len} ${n(b.radius)})`], ['red', `n = ${v3(b.normal)}   (${t.len} 1)`]];
      case 2: return [['pale', `${b.tries.length - 1} ${t.rejected}${b.tries.length - 1 > 1 && locale === 'fr' ? 's' : ''} · 1 ${t.kept}`], ['red', `u = ${v3(b.u)}   (${t.len} 1)`]];
      case 3:
        return cos
          ? [['pale', `n = ${v3(b.normal)}`], ['pale', `u = ${v3(b.u)}`], ['red', `direction_1 = n + u = ${v3(b.out)}`]]
          : [['pale', `u · n = ${n(b.dotUN)}${b.flipped ? `  →  ${t.flipped}` : ''}`], ['red', `direction_1 = ${v3(b.out)}`]];
      default: return b2 ? [['lime', `t_1 = ${n(b2.t)}   (${b2.winner === 0 ? t.sphere : t.ground})`], ['red', `P_1 = ${v3(b2.p)}`]] : w.end === 'background' ? [['red', `rebond_1 → ${t.sky}`]] : [['red', t.black]];
    }
  });

  const W = 400, HT = 236;
  const legendH = $derived(legend.length * 15 + 8);
  const area = $derived({ x0: 36, x1: 364, y0: 30, y1: HT - legendH - 10 });
  const proj = $derived(fitProjection(fit, R, area));
  const P = $derived(projector(R, proj));
  const pts = $derived(pointsOf(P));
  const tick = $derived(tickFor(proj.s));
  const axes = $derived(axesFor(zoom && P0 ? [P0] : fit, tick, proj.s, P));

  const uid = $derived(`bsf${k}`);
  const eye = $derived(P(EYE));
  const CS = $derived(P(CENTER));
  const radS = SPHERE_RADIUS;
  const groundY = GROUND_CENTER[1] + GROUND_RADIUS;
  const groundQuad = $derived.by((): V[] => {
    const z = SPHERE_Z;
    return [[-12, groundY, 3], [12, groundY, 3], [12, groundY, z - 12], [-12, groundY, z - 12]];
  });
  const pP = $derived(P0 ? P(P0) : null);
  const far = $derived(P(add(EYE, mul(w.dir0, 2))));
  const nEnd = $derived(b ? P(add(b.p, mul(b.normal, zoom ? 1 : 2))) : null);
  const uEnd = $derived(b ? P(add(b.p, b.u)) : null);
  const outEnd = $derived(b ? P(add(b.p, b.out)) : null);
  const nextP = $derived(next ? P(next) : null);
  const toward = (a: { x: number; y: number }, c: { x: number; y: number }, px: number) => {
    const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy) || 1;
    return { x: a.x + (dx / d) * px, y: a.y + (dy / d) * px };
  };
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
    <!-- Le sol : une sphère énorme, plate à cette échelle ; dessiné dès qu'un rayon le touche. -->
    {#if !zoom && (ground || b2?.winner === 1)}<polygon class="ground" points={pts(groundQuad)} />{/if}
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
        {#if ax.a === 2}<text class="axname dim" x={a0.x - 6} y={a0.y + 4} text-anchor="end">−z</text>{/if}
      {/each}
    {/if}

    <circle class="sphere" cx={CS.x} cy={CS.y} r={radS * proj.s} />
    {#if !zoom}<circle class="dot violet" cx={CS.x} cy={CS.y} r="4" />{/if}

    {#if !b}
      <!-- Le sample 0 ne touche rien : le rayon file vers le fond. -->
      <line class="ray thick" x1={eye.x} y1={eye.y} x2={far.x} y2={far.y} marker-end="url(#{uid}-red)" />
    {:else if k === 0}
      <!-- P : le rayon s'arrête au point touché -->
      <line class="ray thick" x1={eye.x} y1={eye.y} x2={pP!.x} y2={pP!.y} />
      <line class="ray back" x1={pP!.x} y1={pP!.y} x2={far.x} y2={far.y} />
      <circle class="dot red" cx={pP!.x} cy={pP!.y} r="6" />
      <text class="code red" x={pP!.x + 8} y={pP!.y - 8}>P</text>
    {:else if k === 1}
      <!-- n : du centre à P (longueur r, en vert), puis la normale en rouge, longueur 1 -->
      <line class="ray" x1={eye.x} y1={eye.y} x2={pP!.x} y2={pP!.y} />
      {@const C = P(b.center)}
      <line class="vec vert" x1={C.x} y1={C.y} x2={pP!.x} y2={pP!.y} marker-end="url(#{uid}-vert)" />
      {@const pcLab = ground ? toward(pP!, C, 30) : mid(C, pP!)}
      <text class="code vert" x={pcLab.x + 8} y={pcLab.y + 4}>P − center</text>
      <line class="vec red thick" x1={pP!.x} y1={pP!.y} x2={nEnd!.x} y2={nEnd!.y} marker-end="url(#{uid}-red)" />
      <text class="code red" x={nEnd!.x + 6} y={nEnd!.y - 6}>n</text>
      <circle class="dot rose" cx={pP!.x} cy={pP!.y} r="5" />
    {:else if k === 2}
      <!-- u : la sphère unité autour de P, les tirages (en creux : rejetés), le vecteur gardé en rouge -->
      <circle class="unit" cx={pP!.x} cy={pP!.y} r={proj.s} />
      <line class="ray" x1={eye.x} y1={eye.y} x2={pP!.x} y2={pP!.y} />
      {#each b.tries as tr, i (i)}
        {@const q = P(add(b.p, tr.p))}
        {#if tr.ok}
          <line class="vec pale dashed" x1={pP!.x} y1={pP!.y} x2={q.x} y2={q.y} />
          <circle class="dot pale" cx={q.x} cy={q.y} r="4" />
          <text class="code pale" x={q.x + 7} y={q.y + 4}>p</text>
        {:else}
          <circle class="dot hollow" cx={q.x} cy={q.y} r="4" />
          <text class="code pale" x={q.x + 7} y={q.y + 4}>p ✕</text>
        {/if}
      {/each}
      <line class="vec red thick" x1={pP!.x} y1={pP!.y} x2={uEnd!.x} y2={uEnd!.y} marker-end="url(#{uid}-red)" />
      <text class="code red" x={uEnd!.x + 8} y={uEnd!.y - 6}>u</text>
      <circle class="dot rose" cx={pP!.x} cy={pP!.y} r="5" />
      <text class="code rose" x={pP!.x - 8} y={pP!.y + 16} text-anchor="end">P</text>
    {:else if k === 3 && cos}
      <!-- Lambert : n (turquoise), puis u posé au bout de n, et la somme n + u en rouge -->
      {@const nTip = P(add(b.p, b.normal))}
      {@const sumEnd = P(add(b.p, b.out))}
      {@const uTip = P(add(add(b.p, b.normal), b.u))}
      <circle class="unit faint" cx={nTip.x} cy={nTip.y} r={proj.s} />
      <line class="ray" x1={eye.x} y1={eye.y} x2={pP!.x} y2={pP!.y} />
      <line class="vec turq" x1={pP!.x} y1={pP!.y} x2={nTip.x} y2={nTip.y} marker-end="url(#{uid}-turq)" />
      <text class="code turq" x={nTip.x + 6} y={nTip.y - 6}>n</text>
      <line class="vec pale dashed" x1={nTip.x} y1={nTip.y} x2={uTip.x} y2={uTip.y} marker-end="url(#{uid}-pale)" />
      <text class="code pale" x={uTip.x + 6} y={uTip.y + 12}>u</text>
      <line class="vec red thick" x1={pP!.x} y1={pP!.y} x2={sumEnd.x} y2={sumEnd.y} marker-end="url(#{uid}-red)" />
      <text class="code red" x={sumEnd.x + 8} y={sumEnd.y - 6}>n + u</text>
      <circle class="dot rose" cx={pP!.x} cy={pP!.y} r="5" />
      <text class="code rose" x={pP!.x - 8} y={pP!.y + 16} text-anchor="end">P</text>
    {:else if k === 3}
      <!-- direction_1 : n (turquoise), u (pâle, en pointillé s'il est retourné), la direction gardée en rouge -->
      <circle class="unit faint" cx={pP!.x} cy={pP!.y} r={proj.s} />
      <line class="ray" x1={eye.x} y1={eye.y} x2={pP!.x} y2={pP!.y} />
      <line class="vec turq" x1={pP!.x} y1={pP!.y} x2={nEnd!.x} y2={nEnd!.y} marker-end="url(#{uid}-turq)" />
      <text class="code turq" x={nEnd!.x + 6} y={nEnd!.y - 6}>n</text>
      {#if b.flipped}
        <line class="vec pale dashed" x1={pP!.x} y1={pP!.y} x2={uEnd!.x} y2={uEnd!.y} marker-end="url(#{uid}-pale)" />
        <text class="code pale" x={uEnd!.x + 6} y={uEnd!.y + 14}>u   (u · n ≤ 0)</text>
      {/if}
      <line class="vec red thick" x1={pP!.x} y1={pP!.y} x2={outEnd!.x} y2={outEnd!.y} marker-end="url(#{uid}-red)" />
      <text class="code red" x={outEnd!.x + 8} y={outEnd!.y - 6}>direction_1</text>
      <circle class="dot rose" cx={pP!.x} cy={pP!.y} r="5" />
      <text class="code rose" x={pP!.x - 8} y={pP!.y + 16} text-anchor="end">P</text>
    {:else}
      <!-- Le nouveau rayon : de P jusqu'à ce qu'il touche (en creux), ou vers le fond -->
      <line class="ray" x1={eye.x} y1={eye.y} x2={pP!.x} y2={pP!.y} />
      {#if b2}
        <line class="ray thick" x1={pP!.x} y1={pP!.y} x2={nextP!.x} y2={nextP!.y} />
        <circle class="dot red" cx={nextP!.x} cy={nextP!.y} r="6" />
        <text class="code red" x={nextP!.x + 8} y={nextP!.y - 8}>P_1   t_1 = {n(b2.t)}</text>
      {:else}
        <line class="ray thick" x1={pP!.x} y1={pP!.y} x2={nextP!.x} y2={nextP!.y} marker-end="url(#{uid}-red)" />
        <text class="code red" x={nextP!.x + 8} y={nextP!.y - 8}>{w.end === 'background' ? t.sky : t.black}</text>
      {/if}
      <circle class="dot rose" cx={pP!.x} cy={pP!.y} r="5" />
      <text class="code rose" x={pP!.x - 8} y={pP!.y + 16} text-anchor="end">P</text>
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
  .axname.dim { fill: var(--sourd); font-weight: 400; }
  .sphere { fill: color-mix(in srgb, var(--texte) 12%, transparent); stroke: var(--texte); stroke-width: 1.5; }
  .ground { fill: color-mix(in srgb, var(--vert) 10%, transparent); stroke: var(--vert); stroke-width: 1.5; opacity: 0.8; }
  .unit { fill: none; stroke: var(--pale); stroke-width: 1.2; stroke-dasharray: 3 4; }
  .unit.faint { opacity: 0.5; }
  .vec { stroke-width: 2.5; }
  .vec.pale { stroke: var(--pale); }
  .vec.dashed { stroke-dasharray: 4 4; }
  .vec.red { stroke: var(--rouge); }
  .vec.vert { stroke: var(--vert); }
  .vec.turq { stroke: var(--turquoise); }
  .vec.thick { stroke-width: 3.5; }
  .ray { stroke: var(--rouge); stroke-width: 2; opacity: 0.75; }
  .ray.thick { stroke-width: 3; opacity: 1; }
  .ray.back { stroke-dasharray: 4 5; opacity: 0.45; }
  .dot.or { fill: var(--or); }
  .dot.red { fill: var(--rouge); stroke: var(--encre); stroke-width: 1.5; }
  .dot.rose { fill: var(--rose); stroke: var(--encre); stroke-width: 1.5; }
  .dot.pale { fill: var(--pale); stroke: var(--encre); stroke-width: 1; }
  .dot.hollow { fill: var(--surface); stroke: var(--pale); stroke-width: 2; }
  .dot.violet { fill: var(--violet); stroke: var(--encre); stroke-width: 1.5; }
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
</style>
