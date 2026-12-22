<script lang="ts">
  /**
   * Étape 9, idées 2 à 4 : un faisceau qui franchit la surface du verre.
   *  - enter : les fronts d'onde, plus serrés dans le verre parce que la lumière y ralentit, donc le
   *    faisceau pivote vers la normale ;
   *  - exit  : le même faisceau qui sort ; au-delà de l'angle critique, tout se reflète ;
   *  - fresnel : la part reflétée et la part réfractée, en épaisseur de trait et en courbe.
   * Les directions sortent de `refract` et `reflect` du moteur (engine/vec3.ts).
   */
  import { onDestroy } from 'svelte';
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import type { Locale } from '../../steps/types';
  import { Vec3, reflect, refract } from '../../engine/vec3';
  import { bookReflectance } from './fresnel';
  import FresnelCurve from './FresnelCurve.svelte';
  import { n as num } from './rayPixel';

  let { locale, mode }: { locale: Locale; mode: 'enter' | 'exit' | 'fresnel' } = $props();
  const L = {
    fr: {
      angle: "angle d'arrivée", index: 'indice', air: 'air', glass: (i: number) => `matière, indice ${num(i)}`,
      n: 'n', play: '▶ Faire avancer la lumière', stop: '❚❚ Arrêter',
      names: ['vide', 'eau', 'verre', 'diamant'],
      out: (a: number) => `ressort à ${num(a)}°`, turned: (a: number, b: number) => `${num(a)}° → ${num(b)}°`,
      total: 'réflexion totale : rien ne sort', crit: (c: number) => `angle critique : ${num(c)}°`,
      slow: (i: number) => `vitesse divisée par ${num(i)}`,
      shares: (r: number) => `reflet ${num(100 * r)} % · réfraction ${num(100 * (1 - r))} %`,
      enter: "Chaque trait {{ciel:clair}} est un front d'onde. Dans la matière la lumière avance moins vite, les fronts se resserrent, et le faisceau entier pivote vers la {{turquoise:normale}}. Avec l'indice du vide, plus rien ne tourne.",
      exit: "Le même passage dans l'autre sens : la lumière accélère en sortant et s'écarte de la {{turquoise:normale}}. Passé l'angle critique, il n'existe plus de direction de sortie, et toute la lumière {{orange:se reflète}} à l'intérieur.",
      fresnel: "L'épaisseur des traits suit la part de lumière : {{orange:reflet}} et réfraction se la partagent. De face, le verre ne reflète presque rien ; à ras de la surface, il devient un miroir. En pointillé, la courbe exacte de Fresnel.",
    },
    en: {
      angle: 'angle of incidence', index: 'index', air: 'air', glass: (i: number) => `material, index ${num(i)}`,
      n: 'n', play: '▶ Let the light move', stop: '❚❚ Stop',
      names: ['vacuum', 'water', 'glass', 'diamond'],
      out: (a: number) => `leaves at ${num(a)}°`, turned: (a: number, b: number) => `${num(a)}° → ${num(b)}°`,
      total: 'total reflection: nothing gets out', crit: (c: number) => `critical angle: ${num(c)}°`,
      slow: (i: number) => `speed divided by ${num(i)}`,
      shares: (r: number) => `reflection ${num(100 * r)}% · refraction ${num(100 * (1 - r))}%`,
      enter: 'Each {{ciel:light}} stroke is a wavefront. Inside the material light moves more slowly, the fronts bunch up, and the whole beam pivots towards the {{turquoise:normal}}. With the index of vacuum, nothing turns any more.',
      exit: 'The same crossing the other way: light speeds up on its way out and swings away from the {{turquoise:normal}}. Past the critical angle there is no outgoing direction left, and all the light is {{orange:reflected}} inside.',
      fresnel: 'The thickness of the strokes follows the share of light: {{orange:reflection}} and refraction split it. Head on, glass reflects almost nothing; at a grazing angle it becomes a mirror. Dashed, the exact Fresnel curve.',
    },
  };
  const tx = $derived(typoDeep(L[locale]));
  const INDICES = [1, 1.33, 1.5, 2.4];

  // svelte-ignore state_referenced_locally
  let deg = $state(mode === 'exit' ? 30 : 50);
  let index = $state(1.5);
  const inside = $derived(mode === 'exit');
  /** indice du milieu d'arrivée / indice du milieu de sortie : le `index_ratio` du code. */
  const ratio = $derived(inside ? index : 1 / index);
  const th = $derived((deg * Math.PI) / 180);
  const critical = $derived((Math.asin(Math.min(1, 1 / index)) * 180) / Math.PI);
  const total = $derived(ratio * Math.sin(th) > 1);
  // Repère du calcul : la normale vers +y, du côté où le rayon arrive. À l'écran, la sortie du verre est retournée.
  const nrm = new Vec3(0, 1, 0);
  const dIn = $derived(new Vec3(Math.sin(th), -Math.cos(th), 0));
  const dOut = $derived(refract(dIn, nrm, ratio));
  const dRef = $derived(reflect(dIn, nrm));
  const outDeg = $derived((Math.asin(Math.min(1, ratio * Math.sin(th))) * 180) / Math.PI);
  const share = $derived(bookReflectance(Math.cos(th), ratio));

  const Y = 150;
  const CX = $derived(mode === 'fresnel' ? 175 : 320);
  const flip = $derived(inside ? -1 : 1);
  const at = (x: number, y: number) => ({ x: CX + x, y: Y - flip * y });
  const LEN = 135;
  const start = $derived(at(-LEN * dIn.x, -LEN * dIn.y));
  const endOut = $derived(at(LEN * dOut.x, LEN * dOut.y));
  const endRef = $derived(at(LEN * dRef.x, LEN * dRef.y));
  const nEnd = $derived(at(0, 108));

  // ---- Les fronts d'onde : des lignes de phase constante, coupées à la largeur du faisceau. ----
  /** La longueur d'onde dessinée dans l'air. */
  const LAMBDA = 24;
  const HALF = $derived(46 / Math.max(0.35, Math.cos(th)));
  let phase = $state(0);
  const fronts = $derived.by(() => {
    if (mode === 'fresnel') return [];
    const nIn = inside ? index : 1, nOut = inside ? 1 : index;
    const s = nIn * Math.sin(th);
    const out: string[] = [];
    // Un point du bord du faisceau, au temps de phase φ : avant la surface (reste < 0) ou après.
    const point = (x: number, phi: number) => {
      const rest = phi - x * s;
      const d = rest < 0 ? dIn : dOut;
      const k = rest / (rest < 0 ? nIn : nOut);
      return { p: at(x + k * d.x, k * d.y), k, rest };
    };
    for (let m = -14; m <= 14; m++) {
      const phi = (m + phase) * LAMBDA;
      const xs = [-HALF, HALF];
      const kink = s > 1e-6 ? phi / s : Infinity;
      if (Math.abs(kink) < HALF) xs.splice(1, 0, kink);
      const seg = xs.map((x) => point(x, phi));
      // Réflexion totale : rien au-delà de la surface.
      if (total && seg.some((q) => q.rest > 1e-6)) {
        const kept = seg.filter((q) => q.rest <= 1e-6);
        if (kept.length < 2) continue;
        out.push(kept.map((q) => `${q.p.x.toFixed(1)},${q.p.y.toFixed(1)}`).join(' '));
        continue;
      }
      if (seg.some((q) => Math.abs(q.k) > LEN)) continue;
      out.push(seg.map((q) => `${q.p.x.toFixed(1)},${q.p.y.toFixed(1)}`).join(' '));
    }
    return out;
  });
  let playing = $state(false);
  let raf = 0;
  let last = 0;
  function loop(now: number) {
    if (!playing) return;
    if (last) phase = (phase + (now - last) / 700) % 1;
    last = now;
    raf = requestAnimationFrame(loop);
  }
  function toggle() {
    playing = !playing;
    last = 0;
    if (playing) raf = requestAnimationFrame(loop);
    else cancelAnimationFrame(raf);
  }
  onDestroy(() => {
    playing = false;
    if (raf) cancelAnimationFrame(raf);
  });
  const caption = $derived(tx[mode]);
  const uid = $derived(`rf-${mode}`);
</script>

<figure>
  <svg viewBox="0 0 640 320" role="img" aria-label={plainText(caption)}>
    <defs>
      {#each ['texte', 'orange', 'turquoise', 'rouge'] as c (c)}
        <marker id="{uid}-{c}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--{c})" /></marker>
      {/each}
      <clipPath id="{uid}-clip"><rect x="0" y="0" width={mode === 'fresnel' ? 352 : 640} height="290" /></clipPath>
    </defs>
    <rect class="glass" x="16" y={Y} width={mode === 'fresnel' ? 330 : 608} height="140" />
    <line class="surface" x1="16" y1={Y} x2={mode === 'fresnel' ? 346 : 624} y2={Y} />
    <text class="dim" x="24" y={Y - 10}>{tx.air}</text>
    <text class="dim" x="24" y="282">{tx.glass(index)}</text>
    <g clip-path="url(#{uid}-clip)">
      {#each fronts as f, k (k)}<polyline class="front" points={f} />{/each}
      <line class="normal" x1={CX} y1={Y} x2={nEnd.x} y2={nEnd.y} marker-end="url(#{uid}-turquoise)" />
      <line class="normal back" x1={CX} y1={Y} x2={CX} y2={Y + flip * 100} />
      <line class="in" x1={start.x} y1={start.y} x2={CX} y2={Y} marker-end="url(#{uid}-rouge)" />
      {#if !total}<line class="thru" x1={CX} y1={Y} x2={endOut.x} y2={endOut.y} style:stroke-width={mode === 'fresnel' ? Math.max(0.8, 8 * (1 - share)) : 3.5} marker-end="url(#{uid}-texte)" />{/if}
      {#if mode === 'fresnel' || total}<line class="refl" x1={CX} y1={Y} x2={endRef.x} y2={endRef.y} style:stroke-width={mode === 'fresnel' ? Math.max(0.8, 8 * share) : 3.5} marker-end="url(#{uid}-orange)" />{/if}
    </g>
    <text class="code turq" x={CX + 9} y={nEnd.y + (inside ? 2 : 8)}>{tx.n}</text>
    {#if mode === 'fresnel'}
      <FresnelCurve {locale} {deg} {ratio} x={418} y={40} w={200} h={190} />
    {/if}
    <text class="code" x="12" y="310">
      {#if mode === 'enter'}{tx.turned(deg, outDeg)} · {tx.slow(index)}{:else if mode === 'exit'}{total ? tx.total : tx.out(outDeg)} · {tx.crit(critical)}{:else}{tx.shares(share)}{/if}
    </text>
  </svg>
  <div class="controls">
    <label class="slider"><span class="lbl">{tx.angle}</span><input type="range" min="0" max="89" step="1" bind:value={deg} aria-label={tx.angle} /><span class="code">{deg}°</span></label>
    <span class="lbl">{tx.index}{locale === 'fr' ? ' :' : ':'}</span>
    {#each INDICES as v, k (v)}
      {#if !(mode === 'exit' && v === 1)}<button class:on={index === v} onclick={() => (index = v)}>{tx.names[k]} {num(v)}</button>{/if}
    {/each}
    {#if mode !== 'fresnel'}<button class="play" onclick={toggle}>{playing ? tx.stop : tx.play}</button>{/if}
  </div>
  <figcaption><Prose text={caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 72ch; }
  svg { width: 100%; max-width: 640px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; user-select: none; }
  .glass { fill: color-mix(in srgb, var(--turquoise) 9%, transparent); }
  .surface { stroke: var(--texte); stroke-width: 2; }
  .front { fill: none; stroke: var(--ciel); stroke-width: 1.4; opacity: 0.75; }
  .in { stroke: var(--rouge); stroke-width: 3.5; }
  .thru { stroke: var(--texte); }
  .refl { stroke: var(--orange); }
  .normal { stroke: var(--turquoise); stroke-width: 2.5; }
  .normal.back { stroke-dasharray: 4 5; opacity: 0.6; stroke-width: 1.5; }
  text { font-family: var(--font); font-size: 12px; fill: var(--texte); }
  .dim { fill: var(--sourd); }
  .code { font-family: var(--font-mono); font-size: 12px; font-weight: 600; }
  .code.turq { fill: var(--turquoise); }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 8px; }
  .slider { display: flex; align-items: center; gap: 8px; flex: 1 1 100%; }
  .slider input { flex: 1; min-width: 120px; accent-color: var(--rouge); }
  .lbl { color: var(--text-dim); font-size: 0.9rem; }
  button { font: inherit; font-size: 0.85rem; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  button.on { background: var(--rouge); color: var(--encre); border-color: var(--rouge); font-weight: 700; }
  .play { margin-left: auto; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    button { min-height: 44px; }
    text { font-size: 16px; }
    .code { font-size: 14.5px; }
  }
</style>
