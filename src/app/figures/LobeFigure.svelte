<script lang="ts">
  /**
   * Étape 6, idée 1 : le lobe de rebond d'un matériau. Le rayon arrive en P, la normale dit le côté de
   * l'extérieur ; le contour du lobe (la forme de l'ensemble des directions de rebond) et N directions
   * tirées au hasard viennent de la closure du moteur (engine/closures.ts) : le schéma et le rendu
   * partagent le même code. Deux vues : la coupe dans le plan du rayon (vue polaire) et la 3D.
   * Partagé par les étapes 6 à 9 : la prop `material` choisit la closure dessinée (diffuse en variante
   * hémisphère ou Lambert, ou bien la réflexion du métal). Dès que ce n'est pas la première, deux
   * boutons ramènent à celle de l'étape précédente : on voit l'avant et l'après sur le même schéma
   * (Victor, 2026-12-15). En métal, un curseur règle le fuzz, comme le réglage de l'étape 8.
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import Tspans from './Tspans.svelte';
  import type { Locale } from '../../steps/types';
  import { diffuse, reflection, type DiffuseVariant } from '../../engine/closures';
  import { Rng, sampleSeed } from '../../engine/rng';
  import { Vec3, reflect as reflectV, unitVector } from '../../engine/vec3';
  import { HOME, fitProjection, pointsOf, projector, rotator } from './frame3d';
  import type { V } from './rayPixel';

  // La closure dessinée : les deux variantes du diffus, ou la réflexion du métal (étape 8).
  let { locale, material = 'hemisphere' }: { locale: Locale; material?: DiffuseVariant | 'metal' } = $props();
  const L = {
    fr: {
      angle: "angle d'incidence", per: 'tirages', redraw: 'Autre tirage', cut: 'Coupe', three: '3D', hint: 'glisser pour tourner',
      ray: '{{rouge:rayon}}', normal: '{{turquoise:n}}', point: '{{rose:P}}', lobe: 'lobe', surface: 'surface mate', surfaceMetal: 'surface de métal',
      readout: (a: number, N: number, all: boolean, cos: boolean) => `angle ${a}° · ${N} ${N > 1 ? 'tirages' : 'tirage'}${all ? (cos ? ', serrés autour de n' : ', tous du côté de n') : ''}`,
      readoutMetal: (a: number, N: number, lost: number, fuzz: number) => `angle ${a}° · fuzz ${fuzz}${N > 0 ? ` · ${N} ${N > 1 ? 'tirages' : 'tirage'} autour du reflet` : ''}${lost > 0 ? ` · ${lost} sous la surface : absorbé${lost > 1 ? 's' : ''}` : ''}`,
      caption: "Le {{rouge:rayon}} arrive en {{rose:P}} ; la {{turquoise:normale}} dit de quel côté est l'extérieur. En pointillé, le lobe : les directions de rebond possibles, ici tout l'hémisphère. Chaque {{orange:trait}} est une direction tirée au hasard par le moteur.",
      captionCos: "Le {{rouge:rayon}} arrive en {{rose:P}} ; la {{turquoise:normale}} dit de quel côté est l'extérieur. En pointillé, le lobe : les directions de rebond possibles, ici un cosinus, serré autour de la {{turquoise:normale}}. Chaque {{orange:trait}} est une direction tirée au hasard par le moteur.",
      captionMetal: "Le {{rouge:rayon}} arrive en {{rose:P}} ; la {{turquoise:normale}} dit de quel côté est l'extérieur. Le reflet (une seule direction) est calculé, pas tiré ; le fuzz ouvre autour de lui un petit lobe où le moteur tire la direction de sortie. Un {{orange:trait}} qui passerait sous la surface est absorbé.",
      cutNote: ' Dans la coupe, un tirage qui sort du plan paraît plus court.',
      before: 'Hémisphère (étape 6)', after: 'Lambert (cosinus)', model: 'rebond',
      beforeMetal: 'Lambert (étape 7)', afterMetal: 'Métal (reflet)', fuzz: 'fuzz', mirror: 'reflet',
    },
    en: {
      angle: 'angle of incidence', per: 'draws', redraw: 'Other draw', cut: 'Section', three: '3D', hint: 'drag to rotate',
      ray: '{{rouge:ray}}', normal: '{{turquoise:n}}', point: '{{rose:P}}', lobe: 'lobe', surface: 'matte surface', surfaceMetal: 'metal surface',
      readout: (a: number, N: number, all: boolean, cos: boolean) => `angle ${a}° · ${N} ${N > 1 ? 'draws' : 'draw'}${all ? (cos ? ', gathered around n' : ', all on the side of n') : ''}`,
      readoutMetal: (a: number, N: number, lost: number, fuzz: number) => `angle ${a}° · fuzz ${fuzz}${N > 0 ? ` · ${N} ${N > 1 ? 'draws' : 'draw'} around the reflection` : ''}${lost > 0 ? ` · ${lost} below the surface: absorbed` : ''}`,
      caption: 'The {{rouge:ray}} arrives at {{rose:P}}; the {{turquoise:normal}} says which side is outside. Dashed, the lobe: the possible bounce directions, here the whole hemisphere. Each {{orange:stroke}} is a direction drawn at random by the engine.',
      captionCos: 'The {{rouge:ray}} arrives at {{rose:P}}; the {{turquoise:normal}} says which side is outside. Dashed, the lobe: the possible bounce directions, here a cosine, gathered around the {{turquoise:normal}}. Each {{orange:stroke}} is a direction drawn at random by the engine.',
      captionMetal: 'The {{rouge:ray}} arrives at {{rose:P}}; the {{turquoise:normal}} says which side is outside. The reflection (a single direction) is computed, not drawn; fuzz opens around it a small lobe where the engine draws the outgoing direction. An {{orange:stroke}} that would pass below the surface is absorbed.',
      cutNote: ' In the section, a draw that leaves the plane looks shorter.',
      before: 'Hemisphere (step 6)', after: 'Lambert (cosine)', model: 'bounce',
      beforeMetal: 'Lambert (step 7)', afterMetal: 'Metal (reflection)', fuzz: 'fuzz', mirror: 'reflection',
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  /** La closure dessinée : celle de l'étape, ou celle de l'étape précédente pour comparer. */
  let picked = $state<DiffuseVariant | 'metal' | null>(null);
  const shown = $derived(picked ?? material);
  const metal = $derived(shown === 'metal');
  const NS = [1, 4, 16, 64];
  let angle = $state(35);
  let N = $state(16);
  let draw = $state(0);
  let fuzz = $state(0.3);
  let view = $state<'cut' | '3d'>('cut');

  // La normale pointe vers +y ; le rayon arrive dans le plan xy, incliné de `angle` degrés sur la normale.
  const normal = new Vec3(0, 1, 0);
  const rad = $derived((angle * Math.PI) / 180);
  const dirIn = $derived(new Vec3(Math.sin(rad), -Math.cos(rad), 0));
  const albedo = new Vec3(0.5, 0.5, 0.5);
  const dParams = $derived({ reflectance: albedo, variant: (shown === 'metal' ? 'lambert' : shown) as DiffuseVariant });
  const rParams = $derived({ reflectance: albedo, fuzz });
  /** La forme du lobe dans une direction (longueur 1) : 0..1. Toujours celle de la closure du moteur. */
  const lobeAt = (d: Vec3) => (metal ? reflection.lobe(dirIn, normal, d, rParams) : diffuse.lobe(dirIn, normal, d, dParams));
  /** La direction du reflet, calculée (le pic du lobe du métal). */
  const mirrorDir = $derived(unitVector(reflectV(dirIn, normal)));

  /** N directions tirées par la closure du moteur, ramenées à la longueur 1 ; r = la valeur du lobe dans cette direction. */
  const draws = $derived.by(() => {
    const out: { d: Vec3; r: number }[] = [];
    let lost = 0;
    for (let k = 0; k < N; k++) {
      const rng = new Rng(sampleSeed(6, draw, k));
      const s = metal ? reflection.sample(dirIn, normal, rng, rParams) : diffuse.sample(dirIn, normal, rng, dParams);
      // En métal, un tirage qui repart sous la surface est absorbé : on le compte, on ne le dessine pas.
      if (!s) { lost++; continue; }
      const d = unitVector(s.direction);
      // Le lobe d'un miroir net est un pic : les tirages y sont tous dans la direction du reflet.
      out.push({ d, r: metal && fuzz <= 0 ? 1 : lobeAt(d) });
    }
    return { out, lost };
  });
  const lost = $derived(draws.lost);
  const shots = $derived(draws.out);
  const allUp = $derived(shots.every((s) => s.d.y > 0));

  // ---- Vue en coupe (plan xy) : P en bas au milieu, la normale vers le haut. ----
  const PX = 320, PY = 250, R = 150;
  /** Le contour du lobe dans le plan de la coupe : φ de −90° à 90° depuis la normale. */
  const outline = $derived.by(() => {
    const pts: string[] = [`${PX},${PY}`];
    for (let deg = -90; deg <= 90; deg += 3) {
      const a = (deg * Math.PI) / 180;
      const r = lobeAt(new Vec3(Math.sin(a), Math.cos(a), 0));
      pts.push(`${(PX + R * r * Math.sin(a)).toFixed(1)},${(PY - R * r * Math.cos(a)).toFixed(1)}`);
    }
    return pts.join(' ');
  });
  const inStart = $derived({ x: PX - 200 * Math.sin(rad), y: PY - 200 * Math.cos(rad) });
  const inMid = $derived({ x: PX - 120 * Math.sin(rad), y: PY - 120 * Math.cos(rad) });
  /** Chaque tirage projeté sur le plan de la coupe (la composante z disparaît : plus court s'il sort du plan). */
  const cutDraws = $derived(shots.map(({ d, r }) => ({ x: PX + R * r * d.x, y: PY - R * r * d.y })));

  // ---- Vue 3D : le même repère tournant que les schémas pas à pas (frame3d). ----
  let rot = $state({ yaw: HOME.yaw + 0.5, pitch: 0.35 });
  let drag = $state<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  function down(e: PointerEvent) {
    if (view !== '3d') return;
    drag = { x: e.clientX, y: e.clientY, yaw: rot.yaw, pitch: rot.pitch };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    rot = { yaw: drag.yaw + (e.clientX - drag.x) * 0.012, pitch: Math.max(-1.4, Math.min(1.4, drag.pitch + (e.clientY - drag.y) * 0.012)) };
  }
  const up = () => (drag = null);
  const Rt = $derived(rotator(rot));
  const FIT: V[] = [[-1.4, 0, -1.4], [1.4, 0, 1.4], [-1.4, 0, 1.4], [1.4, 0, -1.4], [0, 1.3, 0]];
  const proj = $derived(fitProjection(FIT, Rt, { x0: 60, x1: 580, y0: 40, y1: 290 }));
  const P3 = $derived(projector(Rt, proj));
  const pts = $derived(pointsOf(P3));
  const dirAt = (phi: number, psi: number): V => [Math.sin(phi) * Math.cos(psi), Math.cos(phi), Math.sin(phi) * Math.sin(psi)];
  /** Un point du lobe : la direction × la valeur du lobe. */
  const lobePt = (phi: number, psi: number): V => {
    const d = dirAt(phi, psi);
    const r = lobeAt(new Vec3(d[0], d[1], d[2]));
    return [d[0] * r, d[1] * r, d[2] * r];
  };
  /** Le filaire du lobe : des parallèles (φ fixe) et des méridiens (ψ fixe), tous calculés par la closure. */
  const wires = $derived.by(() => {
    const out: { closed: boolean; pts: V[] }[] = [];
    for (const deg of [30, 60, 90]) {
      const phi = (deg * Math.PI) / 180;
      const ring: V[] = [];
      for (let k = 0; k < 48; k++) ring.push(lobePt(phi, (k / 48) * 2 * Math.PI));
      if (ring.some((p) => Math.hypot(...p) > 0.02)) out.push({ closed: true, pts: ring });
    }
    for (const deg of [0, 45, 90, 135]) {
      const psi = (deg * Math.PI) / 180;
      const arc: V[] = [];
      for (let k = -18; k <= 18; k++) arc.push(lobePt((k / 18) * (Math.PI / 2), psi));
      out.push({ closed: false, pts: arc });
    }
    return out;
  });
  const O = $derived(P3([0, 0, 0]));
  const nEnd = $derived(P3([0, 1.2, 0]));
  const inFrom = $derived(P3([-dirIn.x * 1.6, -dirIn.y * 1.6, 0]));
  const inMid3 = $derived(P3([-dirIn.x * 0.9, -dirIn.y * 0.9, 0]));
  const draws3 = $derived(shots.map(({ d, r }) => P3([d.x * r, d.y * r, d.z * r])));
  const surface = $derived(pts([[-1.4, 0, -1.4], [1.4, 0, -1.4], [1.4, 0, 1.4], [-1.4, 0, 1.4]]));
  const uid = 'lobe';
  const cosLobe = $derived(shown === 'lambert');
  const caption = $derived((metal ? tx.captionMetal : cosLobe ? tx.captionCos : tx.caption) + (view === 'cut' ? tx.cutNote : ''));
  /** L'étiquette du rayon, décalée perpendiculairement : elle ne tombe pas sur le trait. */
  const rayOff = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy) || 1;
    return { x: (-dy / d) * 18, y: (dx / d) * 18 };
  };
  const off2 = $derived(rayOff(inStart, { x: PX, y: PY }));
  const off3 = $derived(rayOff(inFrom, O));
</script>

<figure>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <svg
    viewBox="0 0 640 320"
    role="img"
    aria-label={plainText(caption)}
    class:rotatable={view === '3d'}
    class:dragging={!!drag}
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
    ondblclick={() => (rot = { yaw: HOME.yaw + 0.5, pitch: 0.35 })}
  >
    <defs>
      <marker id="{uid}-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--rouge)" /></marker>
      <marker id="{uid}-turq" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--turquoise)" /></marker>
      <marker id="{uid}-or" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--orange)" /></marker>
    </defs>
    {#if view === 'cut'}
      <!-- La surface mate : tout ce qui est sous P. -->
      <rect class="matter" x="40" y={PY} width="560" height="44" />
      <line class="surface" x1="40" y1={PY} x2="600" y2={PY} />
      <text class="dim" x="46" y={PY + 20}>{metal ? tx.surfaceMetal : tx.surface}</text>
      <!-- Le lobe : le contour calculé par la closure, et les N tirages projetés dans le plan. -->
      {#if !metal || fuzz > 0}<polygon class="lobe" points={outline} />{/if}
      {#if metal}
        <!-- Le reflet : la direction calculée, le pic du lobe. -->
        <line class="mirror" x1={PX} y1={PY} x2={PX + R * mirrorDir.x} y2={PY - R * mirrorDir.y} marker-end="url(#{uid}-or)" />
        <text class="code dim" x={PX + (R + 10) * mirrorDir.x} y={PY - (R + 10) * mirrorDir.y}>{tx.mirror}</text>
      {/if}
      {#each cutDraws as d, k (k)}
        <line class="draw" x1={PX} y1={PY} x2={d.x} y2={d.y} />
        <circle class="tip" cx={d.x} cy={d.y} r={N <= 16 ? 3.5 : 2.5} />
      {/each}
      <text class="code dim" x={PX + R + 6} y={PY - 10}>{tx.lobe}</text>
      <!-- La normale et le rayon qui arrive. -->
      <line class="normal" x1={PX} y1={PY} x2={PX} y2={PY - 125} marker-end="url(#{uid}-turq)" />
      <text class="code" x={PX + 10} y={PY - 118}><Tspans text={tx.normal} /></text>
      <line class="in" x1={inStart.x} y1={inStart.y} x2={PX} y2={PY} marker-end="url(#{uid}-red)" />
      <text class="code" x={inMid.x + off2.x - 4} y={inMid.y + off2.y + 4} text-anchor="end"><Tspans text={tx.ray} /></text>
      <circle class="p" cx={PX} cy={PY} r="6" />
      <text class="code" x={PX - 12} y={PY + 20} text-anchor="end"><Tspans text={tx.point} /></text>
    {:else}
      <polygon class="matter3" points={surface} />
      {#if !metal || fuzz > 0}
        {#each wires as w, k (k)}
          {#if w.closed}<polygon class="wire" points={pts(w.pts)} />{:else}<polyline class="wire" points={pts(w.pts)} />{/if}
        {/each}
      {/if}
      {#if metal}
        {@const m = P3([mirrorDir.x, mirrorDir.y, mirrorDir.z])}
        <line class="mirror" x1={O.x} y1={O.y} x2={m.x} y2={m.y} marker-end="url(#{uid}-or)" />
        <text class="code dim" x={m.x + 8} y={m.y + 4}>{tx.mirror}</text>
      {/if}
      {#each draws3 as d, k (k)}
        <line class="draw" x1={O.x} y1={O.y} x2={d.x} y2={d.y} />
        <circle class="tip" cx={d.x} cy={d.y} r={N <= 16 ? 3.5 : 2.5} />
      {/each}
      <line class="normal" x1={O.x} y1={O.y} x2={nEnd.x} y2={nEnd.y} marker-end="url(#{uid}-turq)" />
      <text class="code" x={nEnd.x + 8} y={nEnd.y + 4}><Tspans text={tx.normal} /></text>
      <line class="in" x1={inFrom.x} y1={inFrom.y} x2={O.x} y2={O.y} marker-end="url(#{uid}-red)" />
      <text class="code" x={inMid3.x + off3.x - 4} y={inMid3.y + off3.y + 4} text-anchor="end"><Tspans text={tx.ray} /></text>
      <circle class="p" cx={O.x} cy={O.y} r="6" />
      <text class="code" x={O.x - 12} y={O.y + 20} text-anchor="end"><Tspans text={tx.point} /></text>
      <text class="dim hint" x="632" y="14" text-anchor="end">↻ {tx.hint}</text>
    {/if}
    <text class="code small" x="12" y="312">{metal ? tx.readoutMetal(angle, shots.length, lost, fuzz) : tx.readout(angle, shots.length, allUp, cosLobe)}</text>
  </svg>
  <div class="controls" role="group" aria-label={tx.per}>
    <label class="slider">
      <span class="lbl">{tx.angle}</span>
      <input type="range" min="0" max="80" step="1" bind:value={angle} aria-label={tx.angle} />
      <span class="code">{angle}°</span>
    </label>
    {#if metal}
      <label class="slider">
        <span class="lbl">{tx.fuzz}</span>
        <input type="range" min="0" max="1" step="0.05" bind:value={fuzz} aria-label={tx.fuzz} />
        <span class="code">{fuzz}</span>
      </label>
    {/if}
    <span class="lbl">{tx.per}{locale === 'fr' ? '\u00A0:' : ':'}</span>
    {#each NS as m (m)}
      <button class:on={N === m} onclick={() => (N = m)}>{m}</button>
    {/each}
    <button class="redraw" onclick={() => (draw = draw + 1)}>🎲 {tx.redraw}</button>
    <span class="views">
      <button class:on={view === 'cut'} onclick={() => (view = 'cut')}>{tx.cut}</button>
      <button class:on={view === '3d'} onclick={() => (view = '3d')}>{tx.three}</button>
    </span>
  </div>
  {#if material !== 'hemisphere'}
    <!-- Avant / après : le lobe de l'étape précédente, puis celui de l'étape. -->
    <div class="controls" role="group" aria-label={tx.model}>
      <span class="lbl">{tx.model}{locale === 'fr' ? '\u00A0:' : ':'}</span>
      {#if material === 'metal'}
        <button class:on={shown === 'lambert'} onclick={() => (picked = 'lambert')}>{tx.beforeMetal}</button>
        <button class:on={shown === 'metal'} onclick={() => (picked = 'metal')}>{tx.afterMetal}</button>
      {:else}
        <button class:on={shown === 'hemisphere'} onclick={() => (picked = 'hemisphere')}>{tx.before}</button>
        <button class:on={shown === 'lambert'} onclick={() => (picked = 'lambert')}>{tx.after}</button>
      {/if}
    </div>
  {/if}
  <figcaption><Prose text={caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 72ch; }
  svg { width: 100%; max-width: 640px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; user-select: none; }
  svg.rotatable { touch-action: pan-y; cursor: grab; }
  svg.dragging { cursor: grabbing; }
  .matter { fill: color-mix(in srgb, var(--texte) 10%, transparent); }
  .matter3 { fill: color-mix(in srgb, var(--texte) 10%, transparent); stroke: var(--texte); stroke-width: 1; opacity: 0.8; }
  .surface { stroke: var(--texte); stroke-width: 2; }
  .lobe { fill: color-mix(in srgb, var(--orange) 8%, transparent); stroke: var(--sourd); stroke-width: 1.5; stroke-dasharray: 6 5; }
  .wire { fill: none; stroke: var(--sourd); stroke-width: 1; stroke-dasharray: 4 4; opacity: 0.9; }
  .draw { stroke: var(--orange); stroke-width: 1.5; opacity: 0.75; }
  .tip { fill: var(--orange); }
  .mirror { stroke: var(--orange); stroke-width: 2.5; }
  .normal { stroke: var(--turquoise); stroke-width: 3; }
  .in { stroke: var(--rouge); stroke-width: 3; }
  .p { fill: var(--rose); stroke: var(--encre); stroke-width: 1.5; }
  text { font-family: var(--font); font-size: 12px; fill: var(--text); }
  .code { font-family: var(--font-mono); font-size: 12px; font-weight: 600; }
  .code.small { font-weight: 500; fill: var(--text-dim); }
  .dim { fill: var(--sourd); }
  .hint { font-size: 10px; }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 8px; }
  .slider { display: flex; align-items: center; gap: 8px; flex: 1 1 100%; }
  .slider input { flex: 1; min-width: 120px; accent-color: var(--rouge); }
  .slider .code { min-width: 3ch; font-size: 0.85rem; }
  .lbl { color: var(--text-dim); font-size: 0.9rem; margin-right: 4px; }
  button { font: inherit; font-size: 0.85rem; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  button.on { background: var(--rouge); color: var(--encre); border-color: var(--rouge); font-weight: 700; }
  button.redraw { margin-left: auto; }
  .views { display: inline-flex; gap: 2px; }
  .views button.on { background: var(--ciel); border-color: var(--ciel); }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    button { min-height: 44px; }
    text { font-size: 16px; }
    .code { font-size: 15px; }
  }
</style>
