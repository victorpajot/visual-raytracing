<script lang="ts">
  /**
   * Un petit repère 3D par ligne du calcul du rayon (étape 2) : les axes x, y, z gradués
   * en unités de scène, la caméra (œil, viewport) en or, et en rouge ce que la ligne calcule.
   * Projection orthographique qu'on fait tourner à la souris ou au doigt (glisser) ;
   * double-clic pour revenir à la vue de départ. Pas de WebGL : du SVG, léger sur téléphone.
   */
  import type { Locale } from '../../steps/types';
  import { add, mul, sub, n, v3, cssColor, type RayPixelCalc, type V } from './rayPixel';

  let { k, c, locale, real }: { k: number; c: RayPixelCalc; locale: Locale; real: boolean } = $props();

  const L = {
    fr: {
      hint: 'glisser pour tourner', simple: 'grille simplifiée', down: 'vers le bas (y < 0)', image: 'image :',
      white: 'blanc', blue: 'bleu', result: 'couleur du pixel', unit: 'longueur 1', front: '−z : devant la caméra',
      units: 'graduations : 1 unité de scène',
    },
    en: {
      hint: 'drag to rotate', simple: 'simplified grid', down: 'downwards (y < 0)', image: 'image:',
      white: 'white', blue: 'blue', result: 'pixel colour', unit: 'length 1', front: '−z: in front of the camera',
      units: 'ticks: 1 scene unit',
    },
  };
  const t = $derived(L[locale]);

  // Vue de départ : depuis la gauche de la caméra, un peu au-dessus ; −z (devant) part vers la droite.
  const HOME = { yaw: -0.95, pitch: 0.3 };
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

  // Rotation : lacet autour de y, puis tangage autour de x. Retourne (X à droite, Y en haut, profondeur).
  const R = $derived.by(() => {
    const cy = Math.cos(rot.yaw), sy = Math.sin(rot.yaw), cp = Math.cos(rot.pitch), sp = Math.sin(rot.pitch);
    return (p: V): V => {
      const x = p[0] * cy + p[2] * sy;
      const z = -p[0] * sy + p[2] * cy;
      return [x, p[1] * cp - z * sp, p[1] * sp + z * cp];
    };
  });

  const corners = $derived([c.ul, add(c.ul, c.u), add(add(c.ul, c.u), c.v), add(c.ul, c.v)] as V[]);
  const cellUL = $derived([c.ul, add(c.ul, c.du), add(add(c.ul, c.du), c.dv), add(c.ul, c.dv)] as V[]);
  // Ce que la vue doit contenir, selon la ligne.
  const fit = $derived.by((): V[] => {
    if (k === 5) return cellUL;
    if (k === 7) return [c.eye, ...corners, add(c.eye, mul(c.dir, 1.5))];
    if (k === 8) return [[-1.2, -1.2, -1.2], [1.2, 1.2, 1.2]];
    return [c.eye, ...corners];
  });
  const legend = $derived.by((): [string, string][] => {
    switch (k) {
      case 0: return [['red', `eye = ${v3(c.eye)}`], ['dim', `${t.front} · ${t.units}`]];
      case 1: return [['red', `sensor_width = ${n(c.vw)}   sensor_height = ${n(c.vh)}`], ['tx', `${t.image} ${c.width} × ${c.height} px`]];
      case 2: return [['red', `viewport_u = ${v3(c.u)}`], ['red', `viewport_v = ${v3(c.v)} · ${t.down}`]];
      case 3: return [['red', `pixel_delta_u = ${v3(c.du)}`], ['red', `pixel_delta_v = ${v3(c.dv)}`], ...(real ? [] : [['dim', t.simple] as [string, string]])];
      case 4: return [['or', '① − [0, 0, focal_length]    ② − viewport_u / 2'], ['or', '③ − viewport_v / 2'], ['red', `upper_left = ${v3(c.ul)}`]];
      case 5: return [['pale', `0.5 × pixel_delta_u = ${v3(mul(c.du, 0.5))}`], ['pale', `0.5 × pixel_delta_v = ${v3(mul(c.dv, 0.5))}`], ['red', `pixel00 = ${v3(c.p00)}`]];
      case 6: return [['pale', `${c.i} × pixel_delta_u, ${c.j} × pixel_delta_v${real ? '' : ` · ${t.simple}`}`], ['red', `pixel_center = ${v3(c.center)}`]];
      case 7: return [['red', `direction = pixel_center − eye = ${v3(c.dir)}`]];
      default: return [['red', `unit = ${v3(c.unit)} · ${t.unit}`], ['pale', `unit[1] = ${n(c.unit[1])}  →  a = ${n(c.a)}`], ['tx', `${t.result} = ${v3(c.color)}`]];
    }
  });

  // Cadre : 400 × 236, légende en bas, jauge à droite pour la ligne 9.
  const W = 400, HT = 236;
  const legendH = $derived(legend.length * 15 + 8);
  const area = $derived({ x0: 36, x1: k === 8 ? 290 : 364, y0: 30, y1: HT - legendH - 10 });
  const proj = $derived.by(() => {
    const ps = fit.map(R);
    const xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const s = Math.min((area.x1 - area.x0) / Math.max(maxX - minX, 1e-6), (area.y1 - area.y0) / Math.max(maxY - minY, 1e-6));
    const cx = (area.x0 + area.x1) / 2 - ((minX + maxX) / 2) * s;
    const cy = (area.y0 + area.y1) / 2 + ((minY + maxY) / 2) * s;
    return { s, cx, cy };
  });
  const P = $derived((p: V) => {
    const q = R(p);
    return { x: proj.cx + q[0] * proj.s, y: proj.cy - q[1] * proj.s };
  });
  const pts = (ps: V[]) => ps.map((p) => { const q = P(p); return `${q.x.toFixed(1)},${q.y.toFixed(1)}`; }).join(' ');
  const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

  // Axes gradués : un tick tous les `tick` (1 unité dès que ça reste lisible), étiquette tous les 2 ticks.
  const tick = $derived.by(() => {
    for (const s of [0.1, 0.2, 0.5, 1, 2, 5, 10, 20]) if (s * proj.s >= 16) return s;
    return 50;
  });
  const axes = $derived.by(() => {
    const lo: V = [Infinity, Infinity, Infinity], hi: V = [-Infinity, -Infinity, -Infinity];
    for (const p of [...fit, [0, 0, 0] as V]) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a]); hi[a] = Math.max(hi[a], p[a]); }
    return [0, 1, 2].map((a) => {
      const from = Math.floor(lo[a] / tick) * tick - tick, to = Math.ceil(hi[a] / tick) * tick + tick;
      const ticks: number[] = [];
      for (let v = from; v <= to + 1e-9; v += tick) ticks.push(Number(v.toFixed(6)));
      const at = (v: number): V => [a === 0 ? v : 0, a === 1 ? v : 0, a === 2 ? v : 0];
      // Les nombres sont décalés de 10 px perpendiculairement à l'axe, à l'écran.
      const a0 = P(at(from)), a1 = P(at(to));
      const len = Math.hypot(a1.x - a0.x, a1.y - a0.y) || 1;
      const perp = { x: ((a1.y - a0.y) / len) * 10, y: (-(a1.x - a0.x) / len) * 10 };
      if (perp.y > 0) { perp.x = -perp.x; perp.y = -perp.y; }
      return { a, from, to, ticks, at, name: 'xyz'[a], perp, every: tick * proj.s >= 28 ? 1 : 2 };
    });
  });
  // Petit trait perpendiculaire pour chaque graduation.
  const tickDir = (a: number): V => (a === 2 ? [1, 0, 0] : [0, 0, 1]);

  const NC = $derived(real ? c.width : 8);
  const NR = $derived(real ? c.height : 4);
  const cu = $derived(mul(c.u, 1 / NC));
  const cv = $derived(mul(c.v, 1 / NR));
  const sky = $derived(cssColor(c.color));
  const gaugeY = (y: number) => area.y1 - 6 - ((y + 1) / 2) * (area.y1 - area.y0 - 12);
  const uid = $derived(`rsf${k}`);
  const eye = $derived(P(c.eye));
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
    <marker id="{uid}-or" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--or)" /></marker>
    <marker id="{uid}-pale" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--pale)" /></marker>
    <marker id="{uid}-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--rouge)" /></marker>
    <marker id="{uid}-ax" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--sourd)" /></marker>
    <linearGradient id="{uid}-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="rgb(128,179,255)" />
      <stop offset="1" stop-color="#fff" />
    </linearGradient>
    <clipPath id="{uid}-clip"><rect x="0" y="0" width={W} height={HT - legendH} /></clipPath>
  </defs>

  <g clip-path="url(#{uid}-clip)">
    <!-- Le repère : trois axes gradués passant par l'origine (l'œil) -->
    {#each axes as ax (ax.a)}
      {@const a0 = P(ax.at(ax.from))}
      {@const a1 = P(ax.at(ax.to))}
      <line class="ax" x1={a0.x} y1={a0.y} x2={a1.x} y2={a1.y} marker-end="url(#{uid}-ax)" />
      {#each ax.ticks as v, i (v)}
        {@const q = P(ax.at(v))}
        {@const d = P(add(ax.at(v), mul(tickDir(ax.a), tick * 0.18)))}
        <line class="tick" x1={q.x} y1={q.y} x2={d.x} y2={d.y} />
        {#if v !== 0 && i % ax.every === 0}<text class="num" x={q.x + ax.perp.x} y={q.y + ax.perp.y + 3} text-anchor="middle">{n(v)}</text>{/if}
      {/each}
      <text class="axname" x={a1.x + 8} y={a1.y + 4}>{ax.name}</text>
      {#if ax.a === 2}<text class="axname dim" x={a0.x - 6} y={a0.y + 4} text-anchor="end">−z</text>{/if}
    {/each}

    {#if k === 0}
      <!-- L'œil : l'origine du repère -->
      <polygon class="vp faint" points={pts(corners)} />
      <circle class="dot red" cx={eye.x} cy={eye.y} r="7" />
      <text class="code red" x={eye.x + 10} y={eye.y - 10}>eye</text>
    {:else if k === 1}
      <!-- La taille du capteur : deux cotes -->
      <circle class="dot or" cx={eye.x} cy={eye.y} r="4" />
      <polygon class="vp" points={pts(corners)} />
      {@const r0 = P(corners[1])}
      {@const r1 = P(corners[2])}
      {@const b0 = P(corners[3])}
      <line class="cote" x1={r0.x} y1={r0.y} x2={r1.x} y2={r1.y} marker-start="url(#{uid}-red)" marker-end="url(#{uid}-red)" />
      <text class="code red" x={mid(r0, r1).x + 10} y={mid(r0, r1).y + 4}>sensor_height</text>
      <line class="cote" x1={b0.x} y1={b0.y} x2={r1.x} y2={r1.y} marker-start="url(#{uid}-red)" marker-end="url(#{uid}-red)" />
      <text class="code red" x={mid(b0, r1).x} y={mid(b0, r1).y + 18} text-anchor="middle">sensor_width</text>
    {:else if k === 2}
      <!-- Les deux bords : deux flèches depuis le coin -->
      <circle class="dot or" cx={eye.x} cy={eye.y} r="4" />
      <polygon class="vp faint" points={pts(corners)} />
      {@const a0 = P(c.ul)}
      {@const au = P(add(c.ul, c.u))}
      {@const av = P(add(c.ul, c.v))}
      <line class="vec red" x1={a0.x} y1={a0.y} x2={au.x} y2={au.y} marker-end="url(#{uid}-red)" />
      <text class="code red" x={mid(a0, au).x} y={mid(a0, au).y - 8} text-anchor="middle">viewport_u</text>
      <line class="vec red" x1={a0.x} y1={a0.y} x2={av.x} y2={av.y} marker-end="url(#{uid}-red)" />
      <text class="code red" x={mid(a0, av).x - 8} y={mid(a0, av).y + 4} text-anchor="end">viewport_v</text>
      <circle class="dot ciel" cx={a0.x} cy={a0.y} r="4" />
    {:else if k === 3 || k === 6}
      <!-- La grille des pixels -->
      <polygon class="vp" points={pts(corners)} />
      {#each Array(NC + 1) as _, i (i)}
        {@const a = P(add(c.ul, mul(cu, i)))}
        {@const b = P(add(add(c.ul, mul(cu, i)), c.v))}
        <line class="grid" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
      {/each}
      {#each Array(NR + 1) as _, j (j)}
        {@const a = P(add(c.ul, mul(cv, j)))}
        {@const b = P(add(add(c.ul, mul(cv, j)), c.u))}
        <line class="grid" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
      {/each}
      {#if k === 3}
        <!-- Le pas d'un pixel : la première case -->
        {@const a0 = P(c.ul)}
        {@const au = P(add(c.ul, cu))}
        {@const av = P(add(c.ul, cv))}
        <polygon class="cell" points={pts([c.ul, add(c.ul, cu), add(add(c.ul, cu), cv), add(c.ul, cv)])} />
        <line class="vec red" x1={a0.x} y1={a0.y} x2={au.x} y2={au.y} marker-end="url(#{uid}-red)" />
        <line class="vec red" x1={a0.x} y1={a0.y} x2={av.x} y2={av.y} marker-end="url(#{uid}-red)" />
        <text class="code red" x={au.x + 6} y={au.y - 6}>pixel_delta_u</text>
        <text class="code red" x={av.x - 8} y={av.y + 12} text-anchor="end">pixel_delta_v</text>
      {:else}
        <!-- Le centre du pixel choisi : i pas, puis j pas -->
        {@const q0 = P(c.p00)}
        {@const q1 = P(add(c.p00, mul(c.du, c.i)))}
        {@const q2 = P(c.center)}
        {#if real}
          {@const o = sub(c.center, mul(add(c.du, c.dv), 0.5))}
          <polygon class="cell" points={pts([o, add(o, c.du), add(add(o, c.du), c.dv), add(o, c.dv)])} style:fill={sky} />
        {/if}
        {#if c.i > 0}<line class="vec pale" x1={q0.x} y1={q0.y} x2={q1.x} y2={q1.y} marker-end={c.j > 0 ? undefined : `url(#${uid}-pale)`} />{/if}
        {#if c.j > 0}<line class="vec pale" x1={q1.x} y1={q1.y} x2={q2.x} y2={q2.y} marker-end="url(#{uid}-pale)" />{/if}
        <circle class="dot tx" cx={q0.x} cy={q0.y} r="4" />
        <text class="code" x={q0.x - 8} y={q0.y - 8} text-anchor="end">pixel00</text>
        <circle class="dot red" cx={q2.x} cy={q2.y} r="6" />
        <text class="code red" x={q2.x + 8} y={q2.y + 18}>pixel_center</text>
      {/if}
    {:else if k === 4}
      <!-- Le coin en haut à gauche : trois déplacements depuis l'œil -->
      <polygon class="vp faint" points={pts(corners)} />
      {@const q1 = P(sub(c.eye, [0, 0, c.focal]))}
      {@const q2 = P(sub(sub(c.eye, [0, 0, c.focal]), mul(c.u, 0.5)))}
      {@const q3 = P(c.ul)}
      <line class="vec or" x1={eye.x} y1={eye.y} x2={q1.x} y2={q1.y} marker-end="url(#{uid}-or)" />
      <text class="badge" x={mid(eye, q1).x} y={mid(eye, q1).y + 16} text-anchor="middle">①</text>
      <line class="vec or" x1={q1.x} y1={q1.y} x2={q2.x} y2={q2.y} marker-end="url(#{uid}-or)" />
      <text class="badge" x={mid(q1, q2).x + 10} y={mid(q1, q2).y - 6}>②</text>
      <line class="vec or" x1={q2.x} y1={q2.y} x2={q3.x} y2={q3.y} marker-end="url(#{uid}-or)" />
      <text class="badge" x={mid(q2, q3).x - 8} y={mid(q2, q3).y + 5} text-anchor="end">③</text>
      <circle class="dot or" cx={eye.x} cy={eye.y} r="5" />
      <text class="code" x={eye.x - 6} y={eye.y - 8} text-anchor="end">eye</text>
      <circle class="dot red" cx={q3.x} cy={q3.y} r="6" />
      <text class="code red" x={q3.x + 8} y={q3.y - 8}>upper_left</text>
    {:else if k === 5}
      <!-- Le centre du pixel (0, 0) : la première case, et les deux demi-pas -->
      {@const a0 = P(c.ul)}
      {@const h = P(add(c.ul, mul(c.du, 0.5)))}
      {@const q = P(c.p00)}
      <polygon class="cell" points={pts(cellUL)} />
      <circle class="dot ciel" cx={a0.x} cy={a0.y} r="6" />
      <text class="code ciel" x={a0.x - 8} y={a0.y + 4} text-anchor="end">upper_left</text>
      <line class="vec pale" x1={a0.x} y1={a0.y} x2={h.x} y2={h.y} marker-end="url(#{uid}-pale)" />
      <text class="code pale" x={mid(a0, h).x} y={mid(a0, h).y - 10} text-anchor="middle">0.5 × pixel_delta_u</text>
      <line class="vec pale" x1={h.x} y1={h.y} x2={q.x} y2={q.y} marker-end="url(#{uid}-pale)" />
      <text class="code pale" x={mid(h, q).x + 8} y={mid(h, q).y + 4}>0.5 × pixel_delta_v</text>
      <circle class="dot red" cx={q.x} cy={q.y} r="6" />
      <text class="code red" x={q.x + 10} y={q.y + 20}>pixel00</text>
    {:else if k === 7}
      <!-- La direction : de l'œil au centre de la case, et le rayon qui continue -->
      <polygon class="vp faint" points={pts(corners)} />
      {@const q = P(c.center)}
      {@const far = P(add(c.eye, mul(c.dir, 1.5)))}
      <line class="ray far" x1={q.x} y1={q.y} x2={far.x} y2={far.y} />
      <line class="vec red thick" x1={eye.x} y1={eye.y} x2={q.x} y2={q.y} marker-end="url(#{uid}-red)" />
      <circle class="dot or" cx={eye.x} cy={eye.y} r="5" />
      <text class="code" x={eye.x - 6} y={eye.y + 18} text-anchor="end">eye</text>
      <circle class="dot tx" cx={q.x} cy={q.y} r="5" />
      <text class="code" x={q.x + 8} y={q.y - 8}>pixel_center</text>
      <text class="code red" x={mid(eye, q).x} y={mid(eye, q).y + 28} text-anchor="middle">direction</text>
    {:else}
      <!-- La couleur : la direction ramenée à 1, sa hauteur y lue sur le dégradé du fond -->
      {@const uq = P(c.unit)}
      {@const foot = P([c.unit[0], 0, c.unit[2]])}
      {@const far = P(mul(c.unit, 1.9))}
      <line class="vec faint" x1={eye.x} y1={eye.y} x2={far.x} y2={far.y} />
      <line class="vec pale" x1={foot.x} y1={foot.y} x2={uq.x} y2={uq.y} />
      <text class="code pale" x={uq.x + 8} y={mid(foot, uq).y + 4}>y</text>
      <line class="vec red thick" x1={eye.x} y1={eye.y} x2={uq.x} y2={uq.y} marker-end="url(#{uid}-red)" />
      <circle class="dot or" cx={eye.x} cy={eye.y} r="5" />
      <text class="code" x={eye.x - 8} y={eye.y - 8} text-anchor="end">eye</text>
      <text class="code red" x={mid(eye, uq).x} y={mid(eye, uq).y + 22} text-anchor="middle">unit</text>
    {/if}
  </g>

  {#if k === 8}
    <!-- Jauge : la hauteur y de unit, entre −1 (blanc) et 1 (bleu) -->
    <rect class="gauge" x="336" y={area.y0 - 6} width="16" height={area.y1 - area.y0 + 12} fill="url(#{uid}-sky)" />
    <text class="dim" x="330" y={area.y0 - 2} text-anchor="end">y = 1 · {t.blue}</text>
    <text class="dim" x="330" y={area.y1 + 8} text-anchor="end">y = −1 · {t.white}</text>
    <line class="mark" x1="330" y1={gaugeY(c.unit[1])} x2="358" y2={gaugeY(c.unit[1])} />
    <text class="code pale" x="362" y={gaugeY(c.unit[1]) + 4}>y</text>
  {/if}

  <text class="dim hint" x={W - 8} y="14" text-anchor="end">↻ {t.hint}</text>

  <!-- Légende : les « nom = valeur » de cette ligne du calcul -->
  <rect class="legend-bg" x="0" y={HT - legendH} width={W} height={legendH} />
  {#each legend as [cls, txt], i (i)}
    <text class="code {cls}" x="10" y={HT - (legend.length - 1 - i) * 15 - 8}>{txt}</text>
  {/each}
  {#if k === 8}<rect class="swatch" x="336" y={HT - 20} width="54" height="14" fill={sky} />{/if}
</svg>

<style>
  svg { width: 100%; max-width: 420px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; margin: 4px 0; touch-action: pan-y; cursor: grab; user-select: none; }
  svg.dragging { cursor: grabbing; }
  .ax { stroke: var(--sourd); stroke-width: 1; opacity: 0.8; }
  .tick { stroke: var(--sourd); stroke-width: 1; opacity: 0.8; }
  .num { fill: var(--pale); font: 9px var(--font-mono); }
  .axname { fill: var(--texte); font: 600 12px var(--font-mono); }
  .axname.dim { fill: var(--sourd); font-weight: 400; }
  .vp { fill: color-mix(in srgb, var(--ciel) 10%, transparent); stroke: var(--ciel); stroke-width: 1.5; }
  .vp.faint { stroke: var(--ciel); fill: none; stroke-dasharray: 4 4; opacity: 0.7; }
  .grid { stroke: var(--trait); stroke-width: 1; }
  .cell { fill: color-mix(in srgb, var(--ciel) 30%, transparent); stroke: var(--texte); stroke-width: 1.5; }
  .vec { stroke-width: 2.5; }
  .vec.or { stroke: var(--or); }
  .vec.pale { stroke: var(--pale); }
  .vec.red { stroke: var(--rouge); }
  .vec.faint { stroke: var(--trait); stroke-width: 1.5; stroke-dasharray: 3 4; }
  .vec.thick { stroke-width: 3.5; }
  .ray.far { stroke: var(--rouge); stroke-width: 2; stroke-dasharray: 6 5; opacity: 0.6; }
  .cote { stroke: var(--rouge); stroke-width: 1.5; }
  .dot.or { fill: var(--or); }
  .dot.ciel { fill: var(--ciel); }
  .dot.red { fill: var(--rouge); stroke: var(--encre); stroke-width: 1.5; }
  .dot.tx { fill: var(--encre); stroke: var(--texte); stroke-width: 2; }
  .code { fill: var(--texte); font: 500 11.5px var(--font-mono); }
  .code.tx { fill: var(--texte); }
  .code.or { fill: var(--or); }
  .code.ciel { fill: var(--ciel); }
  .code.pale { fill: var(--pale); }
  .code.red { fill: var(--rouge); }
  .code.dim { fill: var(--sourd); font: 11px var(--font); }
  .dim { fill: var(--sourd); font: 11px var(--font); }
  .hint { font-size: 10px; }
  .badge { fill: var(--or); font: 600 14px var(--font-mono); }
  .legend-bg { fill: var(--encre); }
  .gauge { stroke: var(--sourd); }
  .mark { stroke: var(--rouge); stroke-width: 3; }
  .swatch { stroke: var(--border); }
</style>
