<script lang="ts">
  /**
   * Un petit schéma par ligne du calcul du rayon (étape 2) : on y voit la donnée qu'on
   * cherche, dessinée dans la scène avec sa valeur. Vue en 3/4 depuis la gauche de la
   * caméra : la profondeur (−z, là où regarde la caméra) va vers la droite, x un peu vers
   * la droite et le bas, y vers le haut.
   */
  import type { Locale } from '../../steps/types';
  import { add, mul, sub, n, v3, cssColor, type RayPixelCalc, type V } from './rayPixel';

  let { k, c, locale, real }: { k: number; c: RayPixelCalc; locale: Locale; real: boolean } = $props();

  const L = {
    fr: {
      eye: 'œil', axes: 'x à droite, y en haut, z vers toi', front: 'la caméra regarde vers −z',
      simple: 'grille simplifiée', half: 'demi-pas', chosen: 'pixel choisi', down: 'vers le bas (y < 0)',
      height: 'hauteur de la direction', white: 'blanc', blue: 'bleu', result: 'couleur du pixel',
      unit: 'longueur 1',
    },
    en: {
      eye: 'eye', axes: 'x right, y up, z towards you', front: 'the camera looks down −z',
      simple: 'simplified grid', half: 'half a step', chosen: 'chosen pixel', down: 'downwards (y < 0)',
      height: 'height of the direction', white: 'white', blue: 'blue', result: 'pixel colour',
      unit: 'length 1',
    },
  };
  const t = $derived(L[locale]);

  // Projection 3/4 : X = profondeur + 0.35 x ; Y = −0.6 y + 0.18 x (en unités de scène × s).
  // La zone de dessin fait 300 px de large (240 quand la jauge de l'étape 9 prend la droite),
  // au-dessus d'une légende de 1 à 3 lignes où vont les « nom = valeur ».
  const g = $derived.by(() => {
    const f = c.focal, hw = c.vw / 2, hh = c.vh / 2;
    const minX1 = Math.min(0, f - hw * 0.35), maxX1 = f + hw * 0.35;
    const ext1 = Math.max(maxX1 - minX1, 1e-6);
    const yext1 = 2 * (hh * 0.6 + hw * 0.18) + 0.01;
    const avail = k === 8 ? 230 : 300;
    const s = Math.min(avail / ext1, 140 / yext1);
    const ox = 50 - minX1 * s + (avail - ext1 * s) / 2;
    const oy = 92;
    const P = (p: V) => ({ x: ox + -p[2] * s + p[0] * s * 0.35, y: oy - p[1] * s * 0.6 + p[0] * s * 0.18 });
    return { s, P };
  });
  const P = $derived(g.P);
  const pt = (p: V) => {
    const q = P(p);
    return `${q.x.toFixed(1)},${q.y.toFixed(1)}`;
  };
  const corners = $derived([c.ul, add(c.ul, c.u), add(add(c.ul, c.u), c.v), add(c.ul, c.v)] as V[]);
  const poly = $derived(corners.map(pt).join(' '));
  const vc = $derived(add(c.ul, mul(add(c.u, c.v), 0.5)));
  const eye = $derived(P(c.eye));
  // Grille : la vraie si elle reste lisible, sinon 8 × 4 (dit dans la légende).
  const NC = $derived(real ? c.width : 8);
  const NR = $derived(real ? c.height : 4);
  const cu = $derived(mul(c.u, 1 / NC));
  const cv = $derived(mul(c.v, 1 / NR));
  const sky = $derived(cssColor(c.color));
  const axisL = $derived(Math.max(c.vw, c.vh) * 0.22);
  // Étape 9 : jauge verticale du fond, de y = −1 (blanc) à y = +1 (bleu).
  const gaugeY = (y: number) => 160 - ((y + 1) / 2) * 130;
  const uid = $derived(`rsf${k}`);
  // Étape 6 : zoom de face sur la première case.
  const X = 120, Y = 28, S = 120;
  const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

  const legend = $derived.by((): [string, string][] => {
    switch (k) {
      case 0: return [['or', `eye = ${v3(c.eye)}`], ['dim', `${t.axes} · ${t.front}`]];
      case 1: return [['tx', `viewport_height = ${n(c.vh)}`], ['tx', `viewport_width = ${n(c.vh)} × ${c.width} / ${c.height} = ${n(c.vw)}`]];
      case 2: return [['or', `viewport_u = ${v3(c.u)}`], ['or', `viewport_v = ${v3(c.v)} · ${t.down}`]];
      case 3: return [['ciel', `pixel_delta_u = ${v3(c.du)}`], ['ciel', `pixel_delta_v = ${v3(c.dv)}`], ...(real ? [] : [['dim', t.simple] as [string, string]])];
      case 4: return [['or', '① − [0, 0, focal_length]    ② − viewport_u / 2'], ['or', '③ − viewport_v / 2'], ['tx', `upper_left = ${v3(c.ul)}`]];
      case 5: return [['ciel', `0.5 × pixel_delta_u = ${v3(mul(c.du, 0.5))}`], ['ciel', `0.5 × pixel_delta_v = ${v3(mul(c.dv, 0.5))}`], ['tx', `pixel00 = ${v3(c.p00)}`]];
      case 6: return [['ciel', `${c.i} × pixel_delta_u, ${c.j} × pixel_delta_v${real ? '' : ` · ${t.simple}`}`], ['or', `pixel_center = ${v3(c.center)}`]];
      case 7: return [['or', `direction = pixel_center − eye = ${v3(c.dir)}`]];
      default: return [['or', `unit = ${v3(c.unit)} · ${t.unit}`], ['ciel', `unit[1] = ${n(c.unit[1])}  →  a = ${n(c.a)}`], ['tx', `${t.result} = ${v3(c.color)}`]];
    }
  });
</script>

<svg viewBox="0 0 400 236" role="img" class="step-fig" data-step={k}>
  <defs>
    <marker id="{uid}-or" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--or)" /></marker>
    <marker id="{uid}-ciel" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--ciel)" /></marker>
    <marker id="{uid}-tx" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--texte)" /></marker>
    <linearGradient id="{uid}-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="rgb(128,179,255)" />
      <stop offset="1" stop-color="#fff" />
    </linearGradient>
  </defs>

  {#if k === 0}
    <!-- L'œil : l'origine, avec les trois axes -->
    <polygon class="vp faint" points={poly} />
    {#each [[[axisL, 0, 0], 'x'], [[0, axisL, 0], 'y'], [[0, 0, axisL], 'z']] as [d, name] (name)}
      {@const q = P(d as V)}
      <line class="axis" x1={eye.x} y1={eye.y} x2={q.x} y2={q.y} marker-end="url(#{uid}-tx)" />
      <text class="lbl" x={q.x + (name === 'z' ? -12 : 6)} y={q.y + (name === 'y' ? -4 : 14)}>{name}</text>
    {/each}
    <circle class="dot or" cx={eye.x} cy={eye.y} r="7" />
    <text class="code or" x={eye.x + 10} y={eye.y - 10}>eye</text>
  {:else if k === 1}
    <!-- La taille du viewport : deux cotes -->
    <circle class="dot faint" cx={eye.x} cy={eye.y} r="4" />
    <line class="axis faint" x1={eye.x} y1={eye.y} x2={P(vc).x} y2={P(vc).y} />
    <polygon class="vp" points={poly} />
    {@const r0 = P(corners[1])}
    {@const r1 = P(corners[2])}
    {@const b0 = P(corners[3])}
    <line class="cote" x1={r0.x + 10} y1={r0.y} x2={r1.x + 10} y2={r1.y} marker-start="url(#{uid}-tx)" marker-end="url(#{uid}-tx)" />
    <text class="code" x={r0.x + 14} y={(r0.y + r1.y) / 2 + 4}>viewport_height</text>
    <line class="cote" x1={b0.x} y1={b0.y + 12} x2={r1.x} y2={r1.y + 12} marker-start="url(#{uid}-tx)" marker-end="url(#{uid}-tx)" />
    <text class="code" x={b0.x + 4} y={b0.y + 30}>viewport_width</text>
  {:else if k === 2}
    <!-- Les deux bords : deux flèches depuis le coin -->
    <circle class="dot faint" cx={eye.x} cy={eye.y} r="4" />
    <polygon class="vp faint" points={poly} />
    {@const a0 = P(c.ul)}
    {@const au = P(add(c.ul, c.u))}
    {@const av = P(add(c.ul, c.v))}
    <line class="vec or" x1={a0.x} y1={a0.y} x2={au.x} y2={au.y} marker-end="url(#{uid}-or)" />
    <text class="code or" x={mid(a0, au).x} y={mid(a0, au).y - 8} text-anchor="middle">viewport_u</text>
    <line class="vec or" x1={a0.x} y1={a0.y} x2={av.x} y2={av.y} marker-end="url(#{uid}-or)" />
    <text class="code or" x={mid(a0, av).x - 8} y={mid(a0, av).y + 4} text-anchor="end">viewport_v</text>
    <circle class="dot or" cx={a0.x} cy={a0.y} r="4" />
  {:else if k === 3}
    <!-- Le pas d'un pixel : la grille et la première case -->
    <polygon class="vp" points={poly} />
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
    {@const a0 = P(c.ul)}
    {@const au = P(add(c.ul, cu))}
    {@const av = P(add(c.ul, cv))}
    <polygon class="cell" points={[c.ul, add(c.ul, cu), add(add(c.ul, cu), cv), add(c.ul, cv)].map(pt).join(' ')} />
    <line class="vec ciel" x1={a0.x} y1={a0.y} x2={au.x} y2={au.y} marker-end="url(#{uid}-ciel)" />
    <line class="vec ciel" x1={a0.x} y1={a0.y} x2={av.x} y2={av.y} marker-end="url(#{uid}-ciel)" />
    <text class="code ciel" x={au.x + 6} y={au.y - 6}>pixel_delta_u</text>
    <text class="code ciel" x={av.x - 8} y={av.y + 12} text-anchor="end">pixel_delta_v</text>
  {:else if k === 4}
    <!-- Le coin en haut à gauche : trois déplacements depuis l'œil -->
    <polygon class="vp faint" points={poly} />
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
    <circle class="dot or" cx={q3.x} cy={q3.y} r="6" />
    <text class="code or" x={q3.x + 8} y={q3.y - 8}>upper_left</text>
  {:else if k === 5}
    <!-- Le centre du pixel (0, 0) : zoom de face sur la première case -->
    <rect class="cell" x={X} y={Y} width={S} height={S} />
    <circle class="dot or" cx={X} cy={Y} r="6" />
    <text class="code or" x={X - 8} y={Y + 4} text-anchor="end">upper_left</text>
    <line class="vec ciel" x1={X} y1={Y} x2={X + S / 2} y2={Y} marker-end="url(#{uid}-ciel)" />
    <text class="code ciel" x={X + S / 2 + 8} y={Y + 4}>0.5 × pixel_delta_u</text>
    <line class="vec ciel" x1={X + S / 2} y1={Y} x2={X + S / 2} y2={Y + S / 2} marker-end="url(#{uid}-ciel)" />
    <text class="code ciel" x={X + S / 2 + 8} y={Y + S / 2 - 12}>0.5 × pixel_delta_v</text>
    <circle class="dot tx" cx={X + S / 2} cy={Y + S / 2} r="6" />
    <text class="code" x={X + S / 2 + 10} y={Y + S / 2 + 18}>pixel00</text>
    <text class="dim" x={X + S / 2} y={Y + S + 16} text-anchor="middle">{t.half}</text>
  {:else if k === 6}
    <!-- Le centre du pixel choisi : i pas, puis j pas -->
    <polygon class="vp" points={poly} />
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
    {@const q0 = P(c.p00)}
    {@const q1 = P(add(c.p00, mul(c.du, c.i)))}
    {@const q2 = P(c.center)}
    {#if real}
      {@const o = sub(c.center, mul(add(c.du, c.dv), 0.5))}
      <polygon class="cell" points={[o, add(o, c.du), add(add(o, c.du), c.dv), add(o, c.dv)].map(pt).join(' ')} style:fill={sky} />
    {/if}
    {#if c.i > 0}<line class="vec ciel" x1={q0.x} y1={q0.y} x2={q1.x} y2={q1.y} marker-end={c.j > 0 ? undefined : `url(#${uid}-ciel)`} />{/if}
    {#if c.j > 0}<line class="vec ciel" x1={q1.x} y1={q1.y} x2={q2.x} y2={q2.y} marker-end="url(#{uid}-ciel)" />{/if}
    <circle class="dot tx" cx={q0.x} cy={q0.y} r="4" />
    <text class="code" x={q0.x - 8} y={q0.y - 8} text-anchor="end">pixel00</text>
    <circle class="dot or" cx={q2.x} cy={q2.y} r="6" />
    <text class="code or" x={q2.x + 8} y={q2.y + 18}>pixel_center</text>
  {:else if k === 7}
    <!-- La direction : de l'œil au centre de la case, et le rayon qui continue -->
    <polygon class="vp faint" points={poly} />
    {@const q = P(c.center)}
    {@const far = P(add(c.eye, mul(c.dir, 1.5)))}
    <line class="ray far" x1={q.x} y1={q.y} x2={far.x} y2={far.y} />
    <line class="vec or thick" x1={eye.x} y1={eye.y} x2={q.x} y2={q.y} marker-end="url(#{uid}-or)" />
    <circle class="dot or" cx={eye.x} cy={eye.y} r="5" />
    <text class="code" x={eye.x - 6} y={eye.y + 18} text-anchor="end">eye</text>
    <circle class="dot tx" cx={q.x} cy={q.y} r="5" />
    <text class="code" x={q.x + 8} y={q.y - 8}>pixel_center</text>
    <text class="code or" x={mid(eye, q).x} y={mid(eye, q).y + 28} text-anchor="middle">direction</text>
  {:else}
    <!-- La couleur : la direction ramenée à 1 (ici 1 unité = 70 px), sa hauteur y lue sur le dégradé du fond -->
    {@const E = { x: 130, y: 96 }}
    {@const P8 = (p: V) => ({ x: E.x + -p[2] * 70 + p[0] * 70 * 0.35, y: E.y - p[1] * 70 * 0.6 + p[0] * 70 * 0.18 })}
    {@const uq = P8(c.unit)}
    {@const foot = P8([c.unit[0], 0, c.unit[2]])}
    {@const far = P8(mul(c.unit, 1.9))}
    <line class="vec faint" x1={E.x} y1={E.y} x2={far.x} y2={far.y} />
    <line class="axis faint" x1={E.x - 90} y1={E.y} x2={E.x + 120} y2={E.y} />
    <text class="dim" x={E.x + 122} y={E.y + 4}>y = 0</text>
    <line class="vec ciel" x1={foot.x} y1={foot.y} x2={uq.x} y2={uq.y} />
    <text class="code ciel" x={uq.x + 8} y={(foot.y + uq.y) / 2 + 4}>y</text>
    <line class="vec or thick" x1={E.x} y1={E.y} x2={uq.x} y2={uq.y} marker-end="url(#{uid}-or)" />
    <circle class="dot or" cx={E.x} cy={E.y} r="5" />
    <text class="code" x={E.x - 8} y={E.y - 8} text-anchor="end">eye</text>
    <text class="code or" x={mid(E, uq).x} y={mid(E, uq).y + 22} text-anchor="middle">unit</text>
    <!-- Jauge : la hauteur y de unit, entre −1 (blanc) et 1 (bleu) -->
    <rect class="gauge" x="340" y="30" width="16" height="130" fill="url(#{uid}-sky)" />
    <text class="dim" x="334" y="34" text-anchor="end">y = 1 · {t.blue}</text>
    <text class="dim" x="334" y="164" text-anchor="end">y = −1 · {t.white}</text>
    <line class="mark" x1="334" y1={gaugeY(c.unit[1])} x2="362" y2={gaugeY(c.unit[1])} />
    <text class="code ciel" x="366" y={gaugeY(c.unit[1]) + 4}>y</text>
  {/if}

  <!-- Légende : les « nom = valeur » de cette ligne du calcul -->
  <rect class="legend-bg" x="0" y={236 - legend.length * 15 - 8} width="400" height={legend.length * 15 + 8} />
  {#each legend as [cls, txt], i (i)}
    <text class="code {cls}" x="10" y={236 - (legend.length - 1 - i) * 15 - 8}>{txt}</text>
  {/each}
  {#if k === 8}<rect class="swatch" x="336" y="216" width="54" height="14" fill={sky} />{/if}
</svg>

<style>
  svg { width: 100%; max-width: 420px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; margin: 4px 0; }
  .vp { fill: color-mix(in srgb, var(--ciel) 8%, transparent); stroke: var(--sourd); stroke-width: 1.2; }
  .vp.faint { stroke: var(--trait); fill: none; stroke-dasharray: 4 4; }
  .grid { stroke: var(--trait); stroke-width: 1; }
  .cell { fill: color-mix(in srgb, var(--ciel) 30%, transparent); stroke: var(--texte); stroke-width: 1.5; }
  .axis { stroke: var(--texte); stroke-width: 1.5; }
  .axis.faint { stroke: var(--trait); stroke-dasharray: 3 4; marker-end: none; }
  .vec { stroke-width: 2.5; }
  .vec.or { stroke: var(--or); }
  .vec.ciel { stroke: var(--ciel); }
  .vec.faint { stroke: var(--trait); stroke-width: 1.5; stroke-dasharray: 3 4; }
  .vec.thick { stroke-width: 3.5; }
  .ray.far { stroke: var(--or); stroke-width: 2; stroke-dasharray: 6 5; opacity: 0.7; }
  .cote { stroke: var(--texte); stroke-width: 1.2; }
  .dot.or { fill: var(--or); }
  .dot.tx { fill: var(--encre); stroke: var(--texte); stroke-width: 2; }
  .dot.faint { fill: var(--pale); }
  .lbl { fill: var(--texte); font: 600 13px var(--font-mono); }
  .code { fill: var(--texte); font: 500 11.5px var(--font-mono); }
  .code.tx { fill: var(--texte); }
  .code.dim { fill: var(--sourd); font: 11px var(--font); }
  .badge { fill: var(--or); font: 600 14px var(--font-mono); }
  .legend-bg { fill: var(--encre); }
  .code.or { fill: var(--or); }
  .code.ciel { fill: var(--ciel); }
  .dim { fill: var(--sourd); font: 11px var(--font); }
  .gauge { stroke: var(--sourd); }
  .mark { stroke: var(--or); stroke-width: 3; }
  .swatch { stroke: var(--border); }
</style>
