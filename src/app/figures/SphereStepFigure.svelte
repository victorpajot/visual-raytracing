<script lang="ts">
  /**
   * Un petit repère 3D par ligne du test d'intersection (étape 3) : la sphère, l'œil (or),
   * le rayon et, en rouge, ce que la ligne calcule. Même repère que RayStepFigure (frame3d.ts) :
   * glisser pour tourner, double-clic pour revenir à la vue de départ.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import { add, dot, n, v3, type V } from './rayPixel';
  import { at, type SphereHitCalc } from './sphereHit';
  import { HOME, axesFor, fitProjection, mid, pointsOf, projector, rotator, tickEnd, tickFor } from './frame3d';

  let { k, s, locale }: { k: number; s: SphereHitCalc; locale: Locale } = $props();

  const L = {
    fr: { hint: 'glisser pour tourner', len: 'longueur²', miss: 'rate', graze: 'frôle', hit: 'touche', in: 'entre', out: 'ressort', sensor: 'capteur', foot: 'point du rayon le plus proche du centre' },
    en: { hint: 'drag to rotate', len: 'length²', miss: 'misses', graze: 'grazes', hit: 'hits', in: 'in', out: 'out', sensor: 'sensor', foot: 'point of the ray closest to the centre' },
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
    rot = {
      yaw: drag.yaw + (e.clientX - drag.x) * 0.012,
      pitch: Math.max(-1.4, Math.min(1.4, drag.pitch + (e.clientY - drag.y) * 0.012)),
    };
  }
  const up = () => (drag = null);
  const R = $derived(rotator(rot));

  const ray = $derived(s.ray);
  const corners = $derived([ray.ul, add(ray.ul, ray.u), add(add(ray.ul, ray.u), ray.v), add(ray.ul, ray.v)] as V[]);
  // Les six extrémités de la sphère : le cadrage la contient toujours en entier.
  const ball = $derived.by((): V[] => {
    const r = s.radius, c = s.center;
    return [[c[0] - r, c[1], c[2]], [c[0] + r, c[1], c[2]], [c[0], c[1] - r, c[2]], [c[0], c[1] + r, c[2]], [c[0], c[1], c[2] - r], [c[0], c[1], c[2] + r]];
  });
  // Ce que la vue doit contenir, selon la ligne : autour de la sphère, sauf pour a (la direction entière).
  const fit = $derived.by((): V[] => {
    if (k === 1) return [ray.eye, ...corners, ...ball];
    if (k === 2) return [ray.eye, ...ball, s.foot];
    if (k === 4) return [ray.eye, ...ball, ...s.roots.map((r) => at(ray, r))];
    return [ray.eye, ...ball];
  });
  const verdict = $derived(s.disc < 0 ? t.miss : s.disc === 0 ? t.graze : t.hit);
  const legend = $derived.by((): [string, string][] => {
    switch (k) {
      case 0: return [['violet', `center = ${v3(s.center)}`], ['vert', `radius = ${n(s.radius)}`], ['red', `oc = center − eye = ${v3(s.oc)}`]];
      case 1: return [['pale', `direction = ${v3(ray.dir)}`], ['red', `a = direction · direction = ${n(s.a)}   (${t.len})`]];
      case 2: return [['pale', `direction · oc = ${n(s.dOc)}`], ['red', `b = −2 × ${n(s.dOc)} = ${n(s.b)}`]];
      case 3: return [['pale', `oc · oc = ${n(dot(s.oc, s.oc))}`], ['vert', `radius² = ${n(s.radius * s.radius)}`], ['red', `c = ${n(s.c)}`]];
      default:
        return [
          ['pale', `b² = ${n(s.b * s.b)}   4 × a × c = ${n(4 * s.a * s.c)}`],
          ['red', `discriminant = ${n(s.disc)}  →  ${verdict}`],
          ...(s.roots.length ? [['tx', `t = ${n(s.roots[0])} (${t.in})   t = ${n(s.roots[1])} (${t.out})`] as [string, string]] : []),
        ];
    }
  });

  // Cadre : 400 × 236, légende en bas.
  const W = 400, HT = 236;
  const legendH = $derived(legend.length * 15 + 8);
  const area = $derived({ x0: 36, x1: 364, y0: 30, y1: HT - legendH - 10 });
  const proj = $derived(fitProjection(fit, R, area));
  const P = $derived(projector(R, proj));
  const pts = $derived(pointsOf(P));
  const tick = $derived(tickFor(proj.s));
  const axes = $derived(axesFor(fit, tick, proj.s, P));

  const uid = $derived(`ssf${k}`);
  const eye = $derived(P(ray.eye));
  const C = $derived(P(s.center));
  const rad = $derived(s.radius * proj.s);
  // Le rayon, dessiné de t = −0.5 (en pointillé, derrière l'œil) à t = 1.5 ; le cadre le coupe.
  const back = $derived(P(at(ray, -0.5)));
  const far = $derived(P(at(ray, 1.5)));
  const foot = $derived(P(s.foot));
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
    <marker id="{uid}-ax" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--sourd)" /></marker>
    <clipPath id="{uid}-clip"><rect x="0" y="0" width={W} height={HT - legendH} /></clipPath>
  </defs>

  <g clip-path="url(#{uid}-clip)">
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

    <!-- Le capteur, en pointillé (hors cadre sauf pour la ligne a) -->
    <polygon class="vp faint" points={pts(corners)} />
    <!-- La sphère : en projection orthographique, toujours un disque de rayon r -->
    <circle class="sphere" cx={C.x} cy={C.y} r={rad} />

    {#if k === 0}
      <!-- oc : la flèche de l'œil au centre -->
      <line class="vec red thick" x1={eye.x} y1={eye.y} x2={C.x} y2={C.y} marker-end="url(#{uid}-red)" />
      <text class="code red" x={mid(eye, C).x} y={mid(eye, C).y - 10} text-anchor="middle">oc</text>
      <circle class="dot violet" cx={C.x} cy={C.y} r="4" />
      <text class="code violet" x={C.x + 8} y={C.y + 16}>center</text>
    {:else if k === 1}
      <!-- a : la direction entière, de l'œil au centre du pixel -->
      {@const q = P(ray.center)}
      <line class="vec red thick" x1={eye.x} y1={eye.y} x2={q.x} y2={q.y} marker-end="url(#{uid}-red)" />
      <circle class="dot tx" cx={q.x} cy={q.y} r="4" />
      <text class="code" x={q.x + 8} y={q.y - 8}>pixel_center</text>
      <text class="code red" x={mid(eye, q).x} y={mid(eye, q).y + 24} text-anchor="middle">direction</text>
    {:else if k === 2}
      <!-- b : le produit scalaire direction · oc = ce que oc avance le long du rayon -->
      <line class="ray back" x1={eye.x} y1={eye.y} x2={back.x} y2={back.y} />
      <line class="ray" x1={eye.x} y1={eye.y} x2={far.x} y2={far.y} />
      <line class="vec pale" x1={eye.x} y1={eye.y} x2={C.x} y2={C.y} marker-end="url(#{uid}-pale)" />
      <text class="code orange" x={mid(eye, C).x} y={mid(eye, C).y - 10} text-anchor="middle">oc</text>
      <line class="vec dash" x1={C.x} y1={C.y} x2={foot.x} y2={foot.y} />
      <line class="vec red thick" x1={eye.x} y1={eye.y} x2={foot.x} y2={foot.y} />
      <circle class="dot red" cx={foot.x} cy={foot.y} r="5" />
      <text class="code red" x={foot.x + 8} y={foot.y + 16}>direction · oc</text>
      <circle class="dot violet" cx={C.x} cy={C.y} r="4" />
    {:else if k === 3}
      <!-- c : la distance² au centre, comparée à r² -->
      {@const top = P(add(s.center, [0, s.radius, 0]))}
      <line class="vec red thick" x1={eye.x} y1={eye.y} x2={C.x} y2={C.y} marker-end="url(#{uid}-red)" />
      <text class="code red" x={mid(eye, C).x} y={mid(eye, C).y - 10} text-anchor="middle">oc</text>
      <line class="vec vert" x1={C.x} y1={C.y} x2={top.x} y2={top.y} />
      <text class="code vert" x={top.x + 6} y={mid(C, top).y + 4}>radius</text>
      <circle class="dot violet" cx={C.x} cy={C.y} r="4" />
    {:else}
      <!-- Le discriminant : le rayon entier et ses points sur la sphère -->
      <line class="ray back" x1={eye.x} y1={eye.y} x2={back.x} y2={back.y} />
      <line class="ray thick" x1={eye.x} y1={eye.y} x2={far.x} y2={far.y} />
      {#each s.roots as r, i (i)}
        {@const q = P(at(ray, r))}
        <circle class="dot red" cx={q.x} cy={q.y} r="6" />
        <text class="code red" x={q.x + 8} y={q.y - 8}>t = {n(r)}</text>
      {/each}
      {#if !s.roots.length}
        <line class="vec dash" x1={C.x} y1={C.y} x2={foot.x} y2={foot.y} />
      {/if}
      <text class="code red" x={far.x - 8} y={far.y - 8} text-anchor="end">{verdict}</text>
    {/if}
    <circle class="dot or" cx={eye.x} cy={eye.y} r="5" />
    <text class="code or" x={eye.x - 6} y={eye.y - 8} text-anchor="end">eye</text>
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
  .vp.faint { stroke: var(--ciel); fill: none; stroke-dasharray: 4 4; opacity: 0.7; stroke-width: 1.5; }
  .sphere { fill: color-mix(in srgb, var(--texte) 12%, transparent); stroke: var(--texte); stroke-width: 1.5; }
  .vec { stroke-width: 2.5; }
  .vec.pale { stroke: var(--pale); }
  .vec.red { stroke: var(--rouge); }
  .vec.dash { stroke: var(--pale); stroke-width: 1.5; stroke-dasharray: 3 4; }
  .vec.thick { stroke-width: 3.5; }
  .ray { stroke: var(--rouge); stroke-width: 2; opacity: 0.75; }
  .ray.thick { stroke-width: 3; opacity: 1; }
  .ray.back { stroke-dasharray: 4 5; opacity: 0.45; }
  .dot.or { fill: var(--or); }
  .dot.red { fill: var(--rouge); stroke: var(--encre); stroke-width: 1.5; }
  .dot.tx { fill: var(--encre); stroke: var(--texte); stroke-width: 2; }
  .code { fill: var(--texte); font: 500 11.5px var(--font-mono); }
  .code.tx { fill: var(--texte); }
  .code.or { fill: var(--or); }
  .code.pale { fill: var(--pale); }
  .code.red { fill: var(--rouge); }
  .code.violet { fill: var(--violet); }
  .code.vert { fill: var(--vert); }
  .code.orange { fill: var(--orange); }
  .vec.vert { stroke: var(--vert); }
  .dot.violet { fill: var(--violet); stroke: var(--encre); stroke-width: 1.5; }
  .dim { fill: var(--sourd); font: 11px var(--font); }
  .hint { font-size: 10px; }
  .legend-bg { fill: var(--encre); }
</style>
