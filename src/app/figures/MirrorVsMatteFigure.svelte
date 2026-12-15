<script lang="ts">
  /**
   * Étape 8, idée 1 : le même {{rouge:rayon}} arrive sur deux surfaces, côte à côte. À gauche une surface
   * mate : la closure `diffuse` tire N directions au hasard. À droite un miroir : la closure `reflection`
   * en calcule UNE seule, qui fait le même angle avec la {{turquoise:normale}}, de l'autre côté. Les deux
   * panneaux appellent le code du moteur (engine/closures.ts), pas un dessin approché.
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import Tspans from './Tspans.svelte';
  import type { Locale } from '../../steps/types';
  import { diffuse, reflection } from '../../engine/closures';
  import { Rng, sampleSeed } from '../../engine/rng';
  import { Vec3, reflect, unitVector } from '../../engine/vec3';

  let { locale }: { locale: Locale } = $props();

  const L = {
    fr: {
      angle: "angle d'incidence",
      redraw: 'Autre tirage',
      matte: 'surface mate (étape 7)',
      mirror: 'miroir (étape 8)',
      ray: '{{rouge:rayon}}',
      normal: '{{turquoise:n}}',
      point: '{{rose:P}}',
      drawn: 'tirée au hasard',
      computed: 'calculée',
      readout: (a: number) => `angle d’arrivée ${a}° · à droite, angle de sortie ${a}°, de l’autre côté de n`,
      caption:
        "Le même {{rouge:rayon}} sur deux surfaces. À gauche, la direction de sortie est tirée au hasard : seize {{orange:tirages}}, seize réponses. À droite, elle est calculée : une seule, symétrique du {{rouge:rayon}} par rapport à la {{turquoise:normale}}.",
    },
    en: {
      angle: 'angle of incidence',
      redraw: 'Other draw',
      matte: 'matte surface (step 7)',
      mirror: 'mirror (step 8)',
      ray: '{{rouge:ray}}',
      normal: '{{turquoise:n}}',
      point: '{{rose:P}}',
      drawn: 'drawn at random',
      computed: 'computed',
      readout: (a: number) => `incoming angle ${a}° · on the right, outgoing angle ${a}°, on the other side of n`,
      caption:
        'The same {{rouge:ray}} on two surfaces. On the left, the outgoing direction is drawn at random: sixteen {{orange:draws}}, sixteen answers. On the right, it is computed: a single one, mirroring the {{rouge:ray}} about the {{turquoise:normal}}.',
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  let angle = $state(35);
  let draw = $state(0);
  const N = 16;

  const normal = new Vec3(0, 1, 0);
  const rad = $derived((angle * Math.PI) / 180);
  const dirIn = $derived(new Vec3(Math.sin(rad), -Math.cos(rad), 0));

  /** Les N directions tirées par la surface mate (closure diffuse, variante Lambert de l'étape 7). */
  const matteDraws = $derived.by(() => {
    const out: Vec3[] = [];
    for (let k = 0; k < N; k++) {
      const rng = new Rng(sampleSeed(8, draw, k));
      const s = diffuse.sample(dirIn, normal, rng, { reflectance: new Vec3(0.5, 0.5, 0.5), variant: 'lambert' });
      if (s) out.push(unitVector(s.direction));
    }
    return out;
  });
  /** La direction du miroir : calculée, et la même à chaque fois (la closure reflection, fuzz 0). */
  const mirrorDir = $derived.by(() => {
    const rng = new Rng(sampleSeed(8, draw, 0));
    const s = reflection.sample(dirIn, normal, rng, { reflectance: new Vec3(0.8, 0.8, 0.8), fuzz: 0 });
    return s ? unitVector(s.direction) : unitVector(reflect(dirIn, normal));
  });

  // Les deux panneaux : même géométrie, P au milieu de chacun.
  const YP = 190, R = 120;
  const CX = [160, 480];
  const inAt = (cx: number) => ({ x: cx - 165 * Math.sin(rad), y: YP - 165 * Math.cos(rad) });
  /** L'arc qui marque l'angle entre un vecteur et la normale. */
  function arc(cx: number, from: Vec3, to: Vec3, r: number) {
    const a = { x: cx + r * from.x, y: YP - r * from.y };
    const b = { x: cx + r * to.x, y: YP - r * to.y };
    const sweep = from.x * to.y - from.y * to.x > 0 ? 0 : 1;
    return `M ${a.x.toFixed(1)},${a.y.toFixed(1)} A ${r},${r} 0 0 ${sweep} ${b.x.toFixed(1)},${b.y.toFixed(1)}`;
  }
  const up = new Vec3(0, 1, 0);
  const inUp = $derived(new Vec3(-dirIn.x, -dirIn.y, 0));
  const uid = 'mvm';
</script>

<figure>
  <svg viewBox="0 0 640 260" role="img" aria-label={plainText(tx.caption)}>
    <defs>
      <marker id="{uid}-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--rouge)" /></marker>
      <marker id="{uid}-turq" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--turquoise)" /></marker>
      <marker id="{uid}-or" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--orange)" /></marker>
    </defs>

    {#each CX as cx, panel (panel)}
      {@const start = inAt(cx)}
      <text class="dim title" x={cx} y="22" text-anchor="middle">{panel === 0 ? tx.matte : tx.mirror}</text>
      <rect class="matter" class:metal={panel === 1} x={cx - 150} y={YP} width="300" height="38" />
      <line class="surface" x1={cx - 150} y1={YP} x2={cx + 150} y2={YP} />

      {#if panel === 0}
        {#each matteDraws as d, k (k)}
          <line class="draw" x1={cx} y1={YP} x2={cx + R * d.x} y2={YP - R * d.y} />
          <circle class="tip" cx={cx + R * d.x} cy={YP - R * d.y} r="3" />
        {/each}
        <text class="code dim" x={cx + 148} y={YP - 8} text-anchor="end">{tx.drawn}</text>
      {:else}
        <!-- Les deux angles égaux, de part et d'autre de la normale. -->
        <path class="arc" d={arc(cx, inUp, up, 58)} />
        <path class="arc" d={arc(cx, up, mirrorDir, 58)} />
        <text class="dim small" x={cx - 30} y={YP - 66} text-anchor="middle">{angle}°</text>
        <text class="dim small" x={cx + 30} y={YP - 66} text-anchor="middle">{angle}°</text>
        <line class="out" x1={cx} y1={YP} x2={cx + R * mirrorDir.x} y2={YP - R * mirrorDir.y} marker-end="url(#{uid}-or)" />
        <text class="code dim" x={cx + 148} y={YP - 8} text-anchor="end">{tx.computed}</text>
      {/if}

      <line class="normal" x1={cx} y1={YP} x2={cx} y2={YP - 100} marker-end="url(#{uid}-turq)" />
      <text class="code" x={cx + 10} y={YP - 92}><Tspans text={tx.normal} /></text>
      <line class="in" x1={start.x} y1={start.y} x2={cx} y2={YP} marker-end="url(#{uid}-red)" />
      <text class="code" x={start.x - 6} y={start.y + 2} text-anchor="end"><Tspans text={tx.ray} /></text>
      <circle class="p" cx={cx} cy={YP} r="6" />
      <text class="code" x={cx - 12} y={YP + 22} text-anchor="end"><Tspans text={tx.point} /></text>
    {/each}

    <text class="code small" x="12" y="252">{tx.readout(angle)}</text>
  </svg>
  <div class="controls">
    <label class="slider">
      <span class="lbl">{tx.angle}</span>
      <input type="range" min="0" max="80" step="1" bind:value={angle} aria-label={tx.angle} />
      <span class="code">{angle}°</span>
    </label>
    <button onclick={() => (draw = draw + 1)}>🎲 {tx.redraw}</button>
  </div>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 72ch; }
  svg { width: 100%; max-width: 640px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; user-select: none; }
  .matter { fill: color-mix(in srgb, var(--texte) 10%, transparent); }
  .matter.metal { fill: color-mix(in srgb, var(--ciel) 12%, transparent); }
  .surface { stroke: var(--texte); stroke-width: 2; }
  .draw { stroke: var(--orange); stroke-width: 1.5; opacity: 0.75; }
  .tip { fill: var(--orange); }
  .out { stroke: var(--orange); stroke-width: 3; }
  .arc { fill: none; stroke: var(--sourd); stroke-width: 1.2; stroke-dasharray: 4 3; }
  .normal { stroke: var(--turquoise); stroke-width: 3; }
  .in { stroke: var(--rouge); stroke-width: 3; }
  .p { fill: var(--rose); stroke: var(--encre); stroke-width: 1.5; }
  text { font-family: var(--font); font-size: 12px; fill: var(--texte); }
  .code { font-family: var(--font-mono); font-size: 12px; font-weight: 600; }
  .code.small, .small { font-weight: 500; font-size: 11px; fill: var(--sourd); }
  .dim { fill: var(--sourd); }
  .title { font-size: 12.5px; }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 8px; }
  .slider { display: flex; align-items: center; gap: 8px; flex: 1 1 100%; }
  .slider input { flex: 1; min-width: 120px; accent-color: var(--rouge); }
  .slider .code { min-width: 3ch; font-size: 0.85rem; }
  .lbl { color: var(--text-dim); font-size: 0.9rem; }
  button { font: inherit; font-size: 0.85rem; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    button { min-height: 44px; }
    text { font-size: 15px; }
    .code { font-size: 14px; }
    .code.small, .small { font-size: 13px; }
  }
</style>
