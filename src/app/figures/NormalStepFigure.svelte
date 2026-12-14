<script lang="ts">
  /**
   * Un petit repère 3D par ligne des cas pratiques de l'étape 4 : la sphère, l'œil (or), le rayon,
   * le point touché, la normale et, en rouge, ce que la ligne calcule. Pour « la plus proche gagne »,
   * le sol apparaît (une sphère énorme : son bord passe dans le cadre comme une ligne d'horizon).
   * Même repère que RayStepFigure (frame3d.ts) : glisser pour tourner, double-clic pour revenir.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import { add, mul, n, v3, type V } from './rayPixel';
  import { GROUND_CENTER, GROUND_RADIUS, type NormalCalc, type SphereTest } from './normals';
  import { HOME, axesFor, fitProjection, mid, pointsOf, projector, rotator, tickEnd, tickFor } from './frame3d';

  let {
    k,
    s,
    obj,
    ground = false,
    locale,
  }: {
    k: number;
    s: NormalCalc;
    /** L'objet suivi par les lignes 1 à 4 : la sphère, ou le sol si c'est lui que le rayon touche. */
    obj?: SphereTest;
    /** Vrai si cet objet est le sol : son centre est très loin, on dessine le plan au point touché. */
    ground?: boolean;
    locale: Locale;
  } = $props();

  const L = {
    fr: { hint: 'glisser pour tourner', miss: 'rate', entry: 'entrée', exit: 'sortie', sphere: 'sphère', ground: 'sol', wins: 'gagne', none: 'rien : le fond', len: 'longueur' },
    en: { hint: 'drag to rotate', miss: 'misses', entry: 'entry', exit: 'exit', sphere: 'sphere', ground: 'ground', wins: 'wins', none: 'nothing: the background', len: 'length' },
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
  const sp = $derived(obj ?? s.sphere);
  const at = (tt: number): V => add(ray.eye, mul(ray.dir, tt));
  // La sphère seule (lignes 1 à 4) : son entrée, son point P, sa normale.
  const tS = $derived(sp.t);
  const pS = $derived<V | null>(tS === null ? null : at(tS));
  const nS = $derived<V | null>(pS ? mul([pS[0] - sp.center[0], pS[1] - sp.center[1], pS[2] - sp.center[2]], 1 / sp.radius) : null);
  // Le point touché du sol, s'il existe (lignes 7 et 8).
  const pG = $derived<V | null>(s.ground.t === null ? null : at(s.ground.t));
  const corners = $derived([ray.ul, add(ray.ul, ray.u), add(add(ray.ul, ray.u), ray.v), add(ray.ul, ray.v)] as V[]);
  const ball = $derived.by((): V[] => {
    const r = s.sphere.radius, c = s.sphere.center;
    return [[c[0] - r, c[1], c[2]], [c[0] + r, c[1], c[2]], [c[0], c[1] - r, c[2]], [c[0], c[1] + r, c[2]], [c[0], c[1], c[2] - r], [c[0], c[1], c[2] + r]];
  });
  // Ce que la vue doit contenir : l'œil et la sphère, plus les points de la ligne.
  const fit = $derived.by((): V[] => {
    const base: V[] = [ray.eye, ...ball];
    if (k >= 6 && pG) base.push(pG, add(pG, [0, -1.2, 0]));
    if (ground && pS) base.push(pS, add(pS, [0, -1.2, 0]));
    if (k === 3 && pS && nS) base.push(add(pS, mul(nS, 2)));
    if (k === 1 && tS !== null && !ground) base.push(at(sp.roots[1]));
    return base;
  });
  const legend = $derived.by((): [string, string][] => {
    switch (k) {
      case 0: return [['orange', `oc = ${v3(sp.oc)}`], ['pale', `direction = ${v3(ray.dir)}`], ['red', `a = ${n(sp.a)}   h = ${n(sp.h)}   c = ${n(sp.c)}`]];
      case 1: return tS === null ? [['red', `h² − a·c = ${n(sp.disc)} < 0  →  ${t.miss}`]] : [['pale', `${t.exit} : t = ${n(sp.roots[1])}`], ['red', `t = ${n(tS)}   (${t.entry})`]];
      case 2: return pS ? [['lime', `t = ${n(tS!)}`], ['red', `P = ${v3(pS)}`]] : [['red', t.miss]];
      case 3: return pS && nS ? [['vert', `P − center = ${v3([pS[0] - sp.center[0], pS[1] - sp.center[1], pS[2] - sp.center[2]])}   (${t.len} ${n(sp.radius)})`], ['red', `n = ${v3(nS)}   (${t.len} 1)`]] : [['red', t.miss]];
      case 6: return [['lime', `t_sphere = ${tS === null ? t.miss : n(tS)}`], ['lime', `t_ground = ${s.ground.t === null ? t.miss : n(s.ground.t)}`]];
      default:
        return s.t === null ? [['red', t.none]] : [['red', `closest_t = ${n(s.t)}  →  ${s.winner === 0 ? t.sphere : t.ground} ${t.wins}`], ['red', `normal = ${v3(s.normal!)}`]];
    }
  });

  const W = 400, HT = 236;
  const legendH = $derived(legend.length * 15 + 8);
  const area = $derived({ x0: 36, x1: 364, y0: 30, y1: HT - legendH - 10 });
  const proj = $derived(fitProjection(fit, R, area));
  const P = $derived(projector(R, proj));
  const pts = $derived(pointsOf(P));
  const tick = $derived(tickFor(proj.s));
  const axes = $derived(axesFor(fit, tick, proj.s, P));

  const uid = $derived(`nsf${k}`);
  const eye = $derived(P(ray.eye));
  // Le centre de l'objet suivi (hors cadre pour le sol) et la sphère de la scène, toujours dessinée.
  const C = $derived(P(sp.center));
  const CS = $derived(P(s.sphere.center));
  const radS = $derived(s.sphere.radius * proj.s);
  // Un point à `px` pixels de a vers b : pour poser un libellé quand b est hors cadre.
  const toward = (a: { x: number; y: number }, b: { x: number; y: number }, px: number) => {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    return { x: a.x + (dx / d) * px, y: a.y + (dy / d) * px };
  };
  // Le sol : une sphère de rayon 1000, plate à cette échelle. On en dessine un carré autour du point touché,
  // à la hauteur de son sommet (centre + rayon).
  const groundY = GROUND_CENTER[1] + GROUND_RADIUS;
  const groundQuad = $derived.by((): V[] => {
    const z = s.sphere.center[2];
    return [[-12, groundY, 3], [12, groundY, 3], [12, groundY, z - 12], [-12, groundY, z - 12]];
  });
  // Le rayon dessiné jusqu'au point touché (ou jusqu'à t = 1.5 s'il rate), en pointillé au-delà.
  const far = $derived(P(at(Math.max(1.5, (s.ground.t ?? 0) + 0.3, (tS ?? 0) + 0.5))));
  const hitEnd = $derived(k >= 6 ? (s.t === null ? null : P(at(s.t))) : pS ? P(pS) : null);
  const pP = $derived(pS ? P(pS) : null);
  const nEnd = $derived(pS && nS ? P(add(pS, mul(nS, 2))) : null);
  const pGp = $derived(pG ? P(pG) : null);
  const sky = $derived(s.normal ? `rgb(${s.normal.map((x) => Math.round(255 * (x + 1) / 2)).join(',')})` : 'var(--rouge)');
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
    <marker id="{uid}-ax" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--sourd)" /></marker>
    <clipPath id="{uid}-clip"><rect x="0" y="0" width={W} height={HT - legendH} /></clipPath>
  </defs>

  <g clip-path="url(#{uid}-clip)">
    <!-- Le sol : une sphère énorme, dont seul le bord passe dans le cadre -->
    {#if k >= 6 || ground}<polygon class="ground" points={pts(groundQuad)} />{/if}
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

    <polygon class="vp faint" points={pts(corners)} />
    <circle class="sphere" cx={CS.x} cy={CS.y} r={radS} />
    <circle class="dot violet" cx={C.x} cy={C.y} r="4" />

    {#if k === 0}
      <!-- oc et direction : les deux vecteurs dont on tire a, h et c -->
      {@const q = P(ray.center)}
      <line class="vec pale" x1={eye.x} y1={eye.y} x2={C.x} y2={C.y} marker-end="url(#{uid}-pale)" />
      {@const ocLab = ground ? toward(eye, C, 44) : mid(eye, C)}
      <text class="code orange" x={ocLab.x + (ground ? 12 : 0)} y={ocLab.y + 14} text-anchor="middle">oc</text>
      <line class="vec red thick" x1={eye.x} y1={eye.y} x2={q.x} y2={q.y} marker-end="url(#{uid}-red)" />
      <text class="code red" x={mid(eye, q).x} y={mid(eye, q).y + 24} text-anchor="middle">direction</text>
    {:else if k === 1}
      <!-- t : le rayon entier, l'entrée en rouge, la sortie en creux -->
      <line class="ray thick" x1={eye.x} y1={eye.y} x2={far.x} y2={far.y} />
      {#if tS !== null}
        {@const q2 = P(at(sp.roots[1]))}
        <circle class="dot hollow" cx={q2.x} cy={q2.y} r="5" />
        <text class="code pale" x={q2.x + 8} y={q2.y - 8}>t = {n(sp.roots[1])}</text>
        <circle class="dot red" cx={pP!.x} cy={pP!.y} r="6" />
        <text class="code red" x={pP!.x + 8} y={pP!.y - 8}>t = {n(tS)}</text>
      {:else}
        <text class="code red" x={far.x - 8} y={far.y - 8} text-anchor="end">{t.miss}</text>
      {/if}
    {:else if k === 2}
      <!-- P : le rayon s'arrête au point touché -->
      {#if pP}
        <line class="ray thick" x1={eye.x} y1={eye.y} x2={pP.x} y2={pP.y} />
        <line class="ray back" x1={pP.x} y1={pP.y} x2={far.x} y2={far.y} />
        <circle class="dot red" cx={pP.x} cy={pP.y} r="6" />
        <text class="code red" x={pP.x + 8} y={pP.y - 8}>P</text>
      {:else}
        <line class="ray thick" x1={eye.x} y1={eye.y} x2={far.x} y2={far.y} />
      {/if}
    {:else if k === 3}
      <!-- n : du centre à P (longueur r, en vert), puis la normale en rouge, longueur 1 -->
      {#if pP && nEnd}
        <line class="ray" x1={eye.x} y1={eye.y} x2={pP.x} y2={pP.y} />
        <line class="vec vert" x1={C.x} y1={C.y} x2={pP.x} y2={pP.y} marker-end="url(#{uid}-vert)" />
        {@const pcLab = ground ? toward(pP, C, 30) : mid(C, pP)}
        <text class="code vert" x={pcLab.x + 8} y={pcLab.y + 4}>P − center</text>
        <line class="vec red thick" x1={pP.x} y1={pP.y} x2={nEnd.x} y2={nEnd.y} marker-end="url(#{uid}-red)" />
        <text class="code red" x={nEnd.x + 6} y={nEnd.y - 6}>n</text>
        <circle class="dot red" cx={pP.x} cy={pP.y} r="5" />
      {/if}
    {:else if k === 6}
      <!-- Les deux candidats : l'entrée dans la sphère et l'entrée dans le sol, en creux -->
      <line class="ray thick" x1={eye.x} y1={eye.y} x2={far.x} y2={far.y} />
      {#if pP}<circle class="dot hollow" cx={pP.x} cy={pP.y} r="6" /><text class="code lime" x={pP.x + 8} y={pP.y - 8}>t_sphere = {n(tS!)}</text>{/if}
      {#if pGp}<circle class="dot hollow" cx={pGp.x} cy={pGp.y} r="6" /><text class="code lime" x={pGp.x - 8} y={pGp.y + 18} text-anchor="end">t_ground = {n(s.ground.t!)}</text>{/if}
    {:else}
      <!-- Le gagnant : le rayon s'arrête là, sa normale est dessinée de sa couleur -->
      {#if hitEnd && s.p && s.normal}
        {@const ne = P(add(s.p, mul(s.normal, 2)))}
        <line class="ray thick" x1={eye.x} y1={eye.y} x2={hitEnd.x} y2={hitEnd.y} />
        <line class="ray back" x1={hitEnd.x} y1={hitEnd.y} x2={far.x} y2={far.y} />
        {#if s.winner === 0 && pGp}<circle class="dot hollow" cx={pGp.x} cy={pGp.y} r="5" />{/if}
        {#if s.winner === 1 && pP}<circle class="dot hollow" cx={pP.x} cy={pP.y} r="5" />{/if}
        <line class="vec thick" style:stroke={sky} x1={hitEnd.x} y1={hitEnd.y} x2={ne.x} y2={ne.y} />
        <circle class="dot red" cx={hitEnd.x} cy={hitEnd.y} r="6" />
        <text class="code red" x={hitEnd.x + 8} y={hitEnd.y - 8}>closest_t = {n(s.t!)}</text>
      {:else}
        <line class="ray thick" x1={eye.x} y1={eye.y} x2={far.x} y2={far.y} />
      {/if}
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
  .ground { fill: color-mix(in srgb, var(--vert) 10%, transparent); stroke: var(--vert); stroke-width: 1.5; opacity: 0.8; }
  .vec { stroke-width: 2.5; }
  .vec.pale { stroke: var(--pale); }
  .vec.red { stroke: var(--rouge); }
  .vec.vert { stroke: var(--vert); }
  .vec.thick { stroke-width: 3.5; }
  .ray { stroke: var(--rouge); stroke-width: 2; opacity: 0.75; }
  .ray.thick { stroke-width: 3; opacity: 1; }
  .ray.back { stroke-dasharray: 4 5; opacity: 0.45; }
  .dot.or { fill: var(--or); }
  .dot.red { fill: var(--rouge); stroke: var(--encre); stroke-width: 1.5; }
  .dot.hollow { fill: var(--surface); stroke: var(--texte); stroke-width: 2; }
  .dot.violet { fill: var(--violet); stroke: var(--encre); stroke-width: 1.5; }
  .code { fill: var(--texte); font: 500 11.5px var(--font-mono); }
  .code.or { fill: var(--or); }
  .code.pale { fill: var(--pale); }
  .code.red { fill: var(--rouge); }
  .code.vert { fill: var(--vert); }
  .code.orange { fill: var(--orange); }
  .code.lime { fill: var(--lime); }
  .dim { fill: var(--sourd); font: 11px var(--font); }
  .hint { font-size: 10px; }
  .legend-bg { fill: var(--encre); }
</style>
