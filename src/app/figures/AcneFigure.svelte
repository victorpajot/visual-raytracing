<script lang="ts">
  /**
   * Étape 7, idée 1 : l'acné. Vue très agrandie de la surface au point touché. Le point de départ du
   * rebond tombe un cheveu sous la surface (l'arrondi des flottants, exagéré ici) : le nouveau rayon
   * ressort aussitôt, à un t minuscule. Le seuil t_min ignore cette touche et le rayon continue.
   * Le curseur change l'angle du rebond, la bascule met le seuil ou l'enlève.
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import Tspans from './Tspans.svelte';
  import type { Locale } from '../../steps/types';

  let { locale }: { locale: Locale } = $props();

  const L = {
    fr: {
      angle: 'angle du rebond',
      withT: 'avec le seuil',
      without: 'sans seuil',
      surface: 'la surface, très agrandie',
      inside: 'sous la surface',
      pt: '{{rose:P}}',
      normal: '{{turquoise:n}}',
      ray: '{{rouge:rayon}}',
      bounce: '{{orange:rebond}}',
      again: 'elle se retouche',
      ignored: 'touche ignorée',
      sky: 'le rebond continue',
      black: 'le sample rend du noir',
      tmin: 't_min',
      readout: (t: string, on: boolean) =>
        on ? `t = ${t} < t_min = 0.001 : touche ignorée, le rebond continue` : `t = ${t} : la chaîne s'arrête ici, le pixel perd sa lumière`,
      caption:
        "Le {{orange:rebond}} part d'un cheveu sous la surface et la retouche aussitôt, à un {{lime:t}} minuscule (l'écart est énorme sur ce dessin). Le cercle en pointillé est le seuil : à l'intérieur, la touche ne compte pas.",
    },
    en: {
      angle: 'bounce angle',
      withT: 'with the threshold',
      without: 'without threshold',
      surface: 'the surface, greatly magnified',
      inside: 'below the surface',
      pt: '{{rose:P}}',
      normal: '{{turquoise:n}}',
      ray: '{{rouge:ray}}',
      bounce: '{{orange:bounce}}',
      again: 'it hits itself',
      ignored: 'hit ignored',
      sky: 'the bounce carries on',
      black: 'the sample returns black',
      tmin: 't_min',
      readout: (t: string, on: boolean) =>
        on ? `t = ${t} < t_min = 0.001: hit ignored, the bounce carries on` : `t = ${t}: the chain stops here, the pixel loses its light`,
      caption:
        'The {{orange:bounce}} starts a hair below the surface and hits it again at once, at a tiny {{lime:t}} (the gap is huge in this drawing). The dashed circle is the threshold: inside it, the hit does not count.',
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  let angle = $state(35);
  let on = $state(true);

  const W = 640, HT = 320;
  // La surface : une horizontale à mi-hauteur, la matière en dessous. P tombe EPS sous elle.
  const SY = 170, EPS = 26;
  const PX = 180, PY = SY + EPS;
  const rad = $derived((angle * Math.PI) / 180);
  /** La sortie : le rebond repart de P et traverse la surface après EPS / sin(angle). */
  const len = $derived(EPS / Math.sin(rad));
  const exit = $derived({ x: PX + len * Math.cos(rad), y: PY - EPS });
  /** Le t du livre, à l'échelle de la scène : l'écart des flottants divisé par le sinus. */
  const tAcne = $derived((1e-13 / Math.sin(rad)).toExponential(1).replace('e-', 'e−'));
  /** Sortie du rebond au bord du dessin : l'étiquette doit rester dans le cadre. */
  const edge = $derived(Math.min((W - 16 - PX) / Math.cos(rad), (PY - 16) / Math.sin(rad)));
  const far = $derived({ x: PX + edge * Math.cos(rad), y: PY - edge * Math.sin(rad) });
  const farLbl = $derived(
    far.x > W - 160
      ? { x: far.x - 8, y: far.y + 18, anchor: 'end' as const }
      : { x: far.x + 8, y: far.y + 18, anchor: 'start' as const },
  );
  /** Sans seuil, le rebond repart de la sortie vers l'intérieur : la chaîne s'enfonce. */
  const back = $derived({ x: exit.x + 90 * Math.cos(rad + 1.1), y: exit.y + 90 * Math.sin(rad + 1.1) });
  const RMIN = 54;
</script>

<figure>
  <svg viewBox="0 0 {W} {HT}" role="img" aria-label={plainText(tx.caption)}>
    <defs>
      <marker id="acne-head" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto">
        <path d="M0,0 L9,4.5 L0,9 z" fill="var(--orange)" />
      </marker>
      <marker id="acne-head-r" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto">
        <path d="M0,0 L9,4.5 L0,9 z" fill="var(--rouge)" />
      </marker>
      <pattern id="acne-mat" width="10" height="10" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
        <line x1="0" y1="0" x2="0" y2="10" stroke="var(--trait)" stroke-width="3" />
      </pattern>
    </defs>

    <!-- La matière, sous la surface -->
    <rect x="0" y={SY} width={W} height={HT - SY - 26} fill="url(#acne-mat)" opacity="0.5" />
    <line class="surface" x1="0" y1={SY} x2={W} y2={SY} />
    <text class="dim" x={W - 14} y={SY - 10} text-anchor="end">{tx.surface}</text>
    <text class="dim" x={W - 14} y={SY + 22} text-anchor="end">{tx.inside}</text>

    <!-- Le rayon qui arrive, la normale, le point touché -->
    <line class="ray" x1={PX - 150} y1={PY - 120} x2={PX} y2={PY} marker-end="url(#acne-head-r)" />
    <text class="code" x={PX - 160} y={PY - 128}><Tspans text={tx.ray} /></text>
    <line class="normal" x1={PX} y1={PY} x2={PX} y2={PY - 108} />
    <text class="code" x={PX - 10} y={PY - 116} text-anchor="end"><Tspans text={tx.normal} /></text>

    <!-- Le seuil : en deçà, la touche ne compte pas -->
    <circle class="tmin" cx={PX} cy={PY} r={RMIN} />
    <text class="code pale" x={PX - RMIN - 6} y={PY + 4} text-anchor="end">{tx.tmin}</text>

    <!-- Le rebond : d'abord jusqu'à la sortie, puis selon le seuil -->
    {#if on}
      <line class="bounce" x1={PX} y1={PY} x2={far.x} y2={far.y} marker-end="url(#acne-head)" />
      <text class="code or-t" x={farLbl.x} y={farLbl.y} text-anchor={farLbl.anchor}>{tx.sky}</text>
      <circle class="miss" cx={exit.x} cy={exit.y} r="5" />
      <text class="code pale" x={exit.x + 14} y={exit.y - 14}>{tx.ignored}</text>
    {:else}
      <line class="bounce" x1={PX} y1={PY} x2={exit.x} y2={exit.y} marker-end="url(#acne-head)" />
      <line class="bounce dim-line" x1={exit.x} y1={exit.y} x2={back.x} y2={back.y} marker-end="url(#acne-head)" />
      <path class="hitmark" d="M{exit.x - 7},{exit.y - 7} L{exit.x + 7},{exit.y + 7} M{exit.x + 7},{exit.y - 7} L{exit.x - 7},{exit.y + 7}" />
      <text class="code red" x={exit.x + 12} y={exit.y - 12}>{tx.again}</text>
      <rect class="swatch" x={back.x - 24} y={back.y + 8} width="48" height="26" fill="#000" />
      <text class="code pale" x={back.x + 32} y={back.y + 26}>{tx.black}</text>
    {/if}

    <circle class="p" cx={PX} cy={PY} r="6" />
    <text class="code" x={PX - 12} y={PY + 20} text-anchor="end"><Tspans text={tx.pt} /></text>

    <rect class="legend-bg" x="0" y={HT - 26} width={W} height="26" />
    <text class="code lg red" x="10" y={HT - 9}>{tx.readout(tAcne, on)}</text>
  </svg>

  <div class="ctl">
    <span class="lbl">{tx.angle}</span>
    <input type="range" min="8" max="85" step="1" bind:value={angle} />
    <output class="val">{angle}°</output>
    <button class="chip" class:on onclick={() => (on = !on)}>{on ? tx.withT : tx.without}</button>
  </div>

  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 640px; }
  svg { width: 100%; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; user-select: none; }
  .surface { stroke: var(--sourd); stroke-width: 2; }
  .ray { stroke: var(--rouge); stroke-width: 2.5; }
  .normal { stroke: var(--turquoise); stroke-width: 2.5; }
  .bounce { stroke: var(--orange); stroke-width: 2.5; }
  .bounce.dim-line { opacity: 0.45; }
  .tmin { fill: none; stroke: var(--pale); stroke-width: 1.5; stroke-dasharray: 5 5; }
  .p { fill: var(--rose); stroke: var(--encre); stroke-width: 1.5; }
  .miss { fill: none; stroke: var(--pale); stroke-width: 2; }
  .hitmark { stroke: var(--rouge); stroke-width: 3; fill: none; }
  .swatch { stroke: var(--border); }
  .code { fill: var(--texte); font: 500 12px var(--font-mono); }
  .code.pale, .pale { fill: var(--pale); }
  .code.red, .red { fill: var(--rouge); }
  .code.or-t { fill: var(--orange); }
  .dim { fill: var(--sourd); font: 12px var(--font); }
  .legend-bg { fill: var(--encre); }
  .ctl { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 8px; }
  .lbl { color: var(--text-dim); font-size: 0.85rem; }
  .ctl input { flex: 1 1 140px; accent-color: var(--rouge); min-height: 32px; }
  .val { font-family: var(--font-mono); font-size: 0.85rem; color: var(--text); }
  .chip { background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--radius); padding: 4px 10px; cursor: pointer; color: var(--text); font: inherit; font-size: 0.8rem; min-height: 32px; }
  .chip.on { border-color: var(--accent); color: var(--accent); }
  figcaption { margin-top: 4px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    /* Téléphone : mêmes tailles que les autres schémas d'idée (LobeFigure, WalkFigure). */
    .code { font-size: 15px; }
    .code.lg { font-size: 14px; }
    .dim { font-size: 15px; }
    .chip, button { min-height: 44px; }
  }
</style>
