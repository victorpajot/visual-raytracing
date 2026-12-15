<script lang="ts">
  /**
   * Le schéma de la page des flottants : une fenêtre (l'intervalle entre deux puissances de deux),
   * une position dedans (le nombre de graduations), la valeur réellement stockée, et les 32 bits en direct.
   * Un zoom sous la règle montre les voisins immédiats, espacés du pas : un flottant est une graduation,
   * jamais un point entre deux.
   * Code couleur de la page : la fenêtre (l'exposant) en {{ciel:ciel}}, la position (la mantisse) en {{or:or}},
   * la valeur choisie en rouge, comme partout ailleurs le résultat d'une ligne.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import { plainText } from '../proseText';
  import Prose from '../Prose.svelte';
  import { decimal, decompose, fromWindow, readable, STEPS_32 } from './floats';

  let { locale }: { locale: Locale } = $props();

  const L = {
    fr: {
      window: 'fenêtre',
      position: 'position',
      value: 'valeur stockée',
      step: 'pas',
      tick: 'graduation',
      of: 'sur',
      sign: 'signe',
      exponent: 'exposant',
      mantissa: 'mantisse',
      zoom: 'zoom : les voisins immédiats, espacés du pas',
      caption:
        'Choisis la {{ciel:fenêtre}} et la {{or:position}} : la valeur stockée est toujours une graduation. Les boutons rangent 3,14 et 0,1 là où la machine les met vraiment.',
    },
    en: {
      window: 'window',
      position: 'position',
      value: 'stored value',
      step: 'step',
      tick: 'tick',
      of: 'of',
      sign: 'sign',
      exponent: 'exponent',
      mantissa: 'mantissa',
      zoom: 'zoom: the immediate neighbours, one step apart',
      caption:
        'Pick the {{ciel:window}} and the {{or:position}}: the stored value is always a tick. The buttons put 3.14 and 0.1 where the machine really keeps them.',
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  // La fenêtre (l'exposant) et la position dedans (la mantisse, en graduations).
  let exponent = $state(1);
  let mantissa = $state(4781507); // 3,14 : la valeur du livre de Sanglard, pour arriver sur quelque chose de parlant.

  const value = $derived(fromWindow(exponent, mantissa));
  const parts = $derived(decompose(value));
  const frac = $derived(mantissa / STEPS_32);

  /** Le curseur de position va de 0 à 1 000 : 8 millions de graduations ne se font pas glisser une par une. */
  const slider = $derived(Math.round(frac * 1000));
  function setSlider(v: number) {
    mantissa = Math.min(STEPS_32 - 1, Math.round((v / 1000) * STEPS_32));
  }
  /** Un nombre connu : on le range comme la machine le range (sa fenêtre, sa graduation). */
  function preset(x: number) {
    const p = decompose(x);
    exponent = p.exponent;
    mantissa = p.mantissa;
  }

  /** Les nombres à la française : virgule décimale et espaces fins pour les milliers. */
  function num(x: number | string): string {
    const s = typeof x === 'string' ? x : readable(x);
    return locale === 'fr' ? s.replace('.', ',') : s;
  }
  function count(n: number): string {
    return n.toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-US').replace(/ | /g, ' ');
  }
  /** 2^e écrit en clair (2⁻⁴ reste lisible, 2²³ aussi). */
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  function pow2(e: number): string {
    const d = Math.abs(e)
      .toString()
      .split('')
      .map((c) => SUP[+c])
      .join('');
    return `2${e < 0 ? '⁻' : ''}${d}`;
  }

  // Géométrie du schéma : la règle de la fenêtre, puis le zoom sur les voisins.
  const X0 = 60;
  const X1 = 580;
  const Y = 96;
  const YZ = 196;
  const X = (f: number) => X0 + f * (X1 - X0);
  const TICKS = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const NEAR = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
  const lo = $derived(2 ** exponent);
  const hi = $derived(2 ** (exponent + 1));
</script>

<figure>
  <svg viewBox="0 0 640 250" role="img" aria-label={plainText(tx.caption)}>
    <!-- La fenêtre : de 2^e à 2^(e+1), découpée en graduations. -->
    <text class="lbl ciel" x={X0} y={Y - 44}>{tx.window}</text>
    <text class="val ciel" x={X0} y={Y - 22}>{pow2(exponent)} = {num(lo)}</text>
    <text class="val ciel end" x={X1} y={Y - 22}>{pow2(exponent + 1)} = {num(hi)}</text>
    <line class="rule" x1={X0} y1={Y} x2={X1} y2={Y} />
    {#each TICKS as k (k)}
      <line class="tick" x1={X(k / 8)} y1={Y - 9} x2={X(k / 8)} y2={Y + 9} />
    {/each}
    <line class="edge" x1={X0} y1={Y - 14} x2={X0} y2={Y + 14} />
    <line class="edge" x1={X1} y1={Y - 14} x2={X1} y2={Y + 14} />

    <!-- La position choisie, et la valeur qu'elle vaut. -->
    <line class="cursor" x1={X(frac)} y1={Y - 22} x2={X(frac)} y2={Y + 30} />
    <path class="head" d="M {X(frac) - 7} {Y + 30} L {X(frac) + 7} {Y + 30} L {X(frac)} {Y + 18} Z" />
    <text class="val rouge" x={Math.min(Math.max(X(frac), X0 + 40), X1 - 40)} y={Y + 52}>{num(value)}</text>

    <!-- Le zoom : les graduations voisines, espacées du pas. Un flottant tombe dessus, jamais entre. -->
    <text class="lbl" x={X0} y={YZ - 26}>{tx.zoom}</text>
    <line class="rule thin" x1={X0} y1={YZ} x2={X1} y2={YZ} />
    {#each NEAR as k (k)}
      <line class="tick" class:sel={k === 0} x1={X((k + 4) / 8)} y1={YZ - 8} x2={X((k + 4) / 8)} y2={YZ + 8} />
    {/each}
    <path class="head" d="M {X(0.5) - 7} {YZ + 24} L {X(0.5) + 7} {YZ + 24} L {X(0.5)} {YZ + 12} Z" />
    <text class="small" x={X(0.5)} y={YZ + 44}>{tx.step} = {num(decimal(parts.step))}</text>
  </svg>

  <div class="controls">
    <label>
      <span class="mono ciel">{tx.window}{locale === 'fr' ? ' :' : ':'} [{num(lo)}, {num(hi)})</span>
      <input type="range" class="ciel" min="-6" max="30" step="1" value={exponent} oninput={(e) => (exponent = +e.currentTarget.value)} />
    </label>
    <label>
      <span class="mono or">{tx.position}{locale === 'fr' ? ' :' : ':'} {count(mantissa)}</span>
      <input type="range" class="or" min="0" max="1000" step="1" value={slider} oninput={(e) => setSlider(+e.currentTarget.value)} />
    </label>
  </div>
  <div class="controls">
    <button type="button" onclick={() => preset(3.14)}>3{locale === 'fr' ? ',' : '.'}14</button>
    <button type="button" onclick={() => preset(0.1)}>0{locale === 'fr' ? ',' : '.'}1</button>
    <button type="button" onclick={() => preset(1)}>1</button>
    <button type="button" onclick={() => preset(2 ** 23 + 1)}>{count(2 ** 23 + 1)}</button>
  </div>

  <!-- Les 32 bits, tels qu'ils sont rangés : 1 signe, 8 exposant, 23 mantisse. -->
  <p class="bits mono">
    <span class="pale">{parts.bits.sign}</span>
    <span class="ciel">{parts.bits.exponent}</span>
    <span class="or">{parts.bits.mantissa}</span>
  </p>
  <p class="legend">
    <span><i class="sw pale"></i>{tx.sign}</span>
    <span><i class="sw ciel"></i>{tx.exponent} ({tx.window})</span>
    <span><i class="sw or"></i>{tx.mantissa} ({tx.position})</span>
  </p>
  <p class="readout mono">
    <span class="rouge">{tx.value} = {num(value)}</span>
    <span>{tx.tick} {count(mantissa)} {tx.of} {count(STEPS_32)}</span>
  </p>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 640px; }
  svg { width: 100%; height: auto; display: block; }
  .rule { stroke: var(--texte); stroke-width: 2; }
  .rule.thin { stroke: var(--border); stroke-width: 1.5; }
  .tick { stroke: var(--pale); stroke-width: 1.4; }
  .tick.sel { stroke: var(--rouge); stroke-width: 2.4; }
  .edge { stroke: var(--ciel); stroke-width: 2.6; }
  .cursor { stroke: var(--rouge); stroke-width: 1.8; }
  .head { fill: var(--rouge); }
  text { font-family: var(--font-mono); font-size: 13px; fill: var(--text-dim); }
  .lbl { font-family: var(--font); font-size: 13px; fill: var(--pale); }
  .val { font-size: 15px; font-weight: 600; text-anchor: middle; }
  .val.end { text-anchor: end; }
  .small { font-size: 12px; text-anchor: middle; }
  text.ciel { fill: var(--ciel); }
  text.rouge { fill: var(--rouge-texte); }
  .lbl.ciel { fill: var(--ciel); }
  text.val.ciel:not(.end) { text-anchor: start; }

  .controls { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 8px; }
  .controls label { display: flex; align-items: center; gap: 10px; flex: 1 1 100%; }
  .controls input[type='range'] { flex: 1; min-height: 32px; }
  .controls input.ciel { accent-color: var(--ciel); }
  .controls input.or { accent-color: var(--or); }
  .controls button { background: var(--surface-2); border: 1px solid var(--border); border-radius: 6px; color: var(--text); padding: 4px 10px; cursor: pointer; font: inherit; font-size: 0.85rem; }
  .controls button:hover { border-color: var(--accent); }
  .mono { font-family: var(--font-mono); font-size: 0.9rem; white-space: nowrap; }
  .mono.ciel { color: var(--ciel); }
  .mono.or { color: var(--or); }

  /* Les 32 bits : trois morceaux colorés, en mono, qui tiennent sur une ligne même sur téléphone. */
  .bits { margin: 10px 0 0; font-size: clamp(0.62rem, 2.6vw, 0.95rem); letter-spacing: 0.06em; word-break: break-all; }
  .bits span + span { margin-left: 0.6em; }
  .bits .pale { color: var(--pale); }
  .bits .ciel { color: var(--ciel); }
  .bits .or { color: var(--or); }
  .legend { margin: 6px 0 0; display: flex; flex-wrap: wrap; gap: 4px 16px; color: var(--text-dim); font-size: 0.8rem; }
  .legend span { display: inline-flex; align-items: center; gap: 6px; }
  .sw { width: 10px; height: 10px; border-radius: 2px; display: inline-block; }
  .sw.pale { background: var(--pale); }
  .sw.ciel { background: var(--ciel); }
  .sw.or { background: var(--or); }
  .readout { margin: 8px 0 0; display: flex; gap: 16px; flex-wrap: wrap; color: var(--text-dim); }
  .readout .rouge { color: var(--rouge-texte); font-weight: 600; }
  figcaption { margin-top: 8px; color: var(--text-dim); font-size: 0.85rem; }

  @media (max-width: 800px) {
    .controls input[type='range'] { min-height: 44px; }
    .controls label { flex-basis: 100%; }
    .controls button { padding: 8px 12px; min-height: 40px; }
    /* Téléphone : le schéma est réduit, les étiquettes grossissent pour rester lisibles (Victor, PR 55). */
    text { font-size: 16px; }
    .lbl { font-size: 15px; }
    .val { font-size: 18px; }
    .small { font-size: 15px; }
  }
</style>
