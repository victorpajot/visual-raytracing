<script lang="ts">
  /**
   * Schéma de l'étape 2, vu de profil : l'œil, le viewport découpé en pixels, et le rayon,
   * une demi-droite qui part de l'œil et passe par le centre d'une case.
   * P(t) = œil + t · direction : t = 0 à l'œil, t = 1 au centre du pixel, t > 1 au-delà.
   */
  import Tspans from './Tspans.svelte';
  import { typoDeep } from '../typo';
  import { plainText } from '../proseText';
  import Prose from '../Prose.svelte';
  import type { Locale } from '../../steps/types';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: {
      eye: 'œil', eyeSub: 'origine du {{rouge:rayon}}', viewport: 'capteur', pixels: 'une case = un pixel',
      center: 'centre du pixel', dir: ['direction', '= centre − {{or:œil}}'], beyond: 'le rayon continue vers la scène',
      behind: '{{lime:t}} < 0 : derrière l’{{or:œil}}', focal: 'focale', axis: 'axe de visée',
      at: { eye: "sur l'{{or:œil}}", before: "entre l'{{or:œil}} et le {{ciel:capteur}}", pixel: 'au centre du pixel', beyond: 'au-delà du {{ciel:capteur}}, dans la scène' },
      btnEye: 'œil (t = 0)', btnPixel: 'pixel (t = 1)', btnFar: '2 × plus loin (t = 2)',
      caption: 'Vue de profil. Fais glisser {{lime:t}} pour avancer le long du {{rouge:rayon}}.',
    },
    en: {
      eye: 'eye', eyeSub: '{{rouge:ray}} origin', viewport: 'sensor', pixels: 'one cell = one pixel',
      center: 'pixel centre', dir: ['direction', '= centre − {{or:eye}}'], beyond: 'the ray goes on into the scene',
      behind: '{{lime:t}} < 0: behind the {{or:eye}}', focal: 'focal length', axis: 'viewing axis',
      at: { eye: 'on the {{or:eye}}', before: 'between the {{or:eye}} and the {{ciel:sensor}}', pixel: 'at the pixel centre', beyond: 'past the {{ciel:sensor}}, into the scene' },
      btnEye: 'eye (t = 0)', btnPixel: 'pixel (t = 1)', btnFar: '2 × farther (t = 2)',
      caption: 'Side view. Drag {{lime:t}} to move along the {{rouge:ray}}.',
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  // Géométrie : œil E, viewport vertical en x = VX, 6 cases de CELL px, case n° J traversée.
  // L'œil à 150 : la place à sa gauche suffit aux étiquettes « œil / origine du rayon », même agrandies sur téléphone.
  const E = { x: 150, y: 190 }, VX = 330, TOP = 70, CELL = 40, N = 6, J = 1;
  const C = { x: VX, y: TOP + J * CELL + CELL / 2 };
  const d = { x: C.x - E.x, y: C.y - E.y };
  const P = (t: number) => ({ x: E.x + t * d.x, y: E.y + t * d.y });
  const end = P(2.55);
  const back = P(-0.45);
  const M = P(0.4);

  // Le point mobile : t au curseur. Dans la scène, ce pixel est à mi-hauteur du capteur : direction = [0, 2, −4].
  let t = $state(1);
  const pt = $derived(P(t));
  const where = $derived(t === 0 ? 'eye' : t < 1 ? 'before' : t === 1 ? 'pixel' : 'beyond');
  const f = (x: number) => String(Math.round(x * 100) / 100).replace('-', '−');
</script>

<figure>
  <svg viewBox="0 0 720 360" role="img" aria-label={plainText(tx.caption)}>
    <defs>
      <marker id="rtp-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="var(--rouge)" />
      </marker>
    </defs>

    <!-- Axe de visée -->
    <line class="axis" x1={E.x} y1={E.y} x2="700" y2={E.y} />
    <text class="dim" x="696" y={E.y + 18} text-anchor="end">{tx.axis}</text>

    <!-- Viewport : une colonne de cases -->
    {#each Array(N) as _, k (k)}
      <rect class="cell" class:hit={k === J} x={VX - 7} y={TOP + k * CELL} width="14" height={CELL} />
    {/each}
    <text class="label vp" x={VX} y={TOP - 14} text-anchor="middle">{tx.viewport}</text>
    <text class="dim" x={VX + 16} y={TOP + N * CELL - 6}>{tx.pixels}</text>

    <!-- Focale -->
    <line class="bracket" x1={E.x} y1="330" x2={VX} y2="330" />
    <line class="bracket" x1={E.x} y1="322" x2={E.x} y2="338" />
    <line class="bracket" x1={VX} y1="322" x2={VX} y2="338" />
    <text class="dim" x={(E.x + VX) / 2} y="352" text-anchor="middle">{tx.focal}</text>

    <!-- Pas de rayon derrière l'œil -->
    <line class="behind" x1={back.x} y1={back.y} x2={E.x} y2={E.y} />
    <text class="dim small" x={back.x - 4} y={back.y + 22}><Tspans text={tx.behind} /></text>

    <!-- Le rayon : de l'œil au centre (t de 0 à 1), puis au-delà -->
    <line class="ray" x1={E.x} y1={E.y} x2={C.x} y2={C.y} />
    <line class="ray beyond" x1={C.x} y1={C.y} x2={end.x} y2={end.y} marker-end="url(#rtp-arrow)" />
    <!-- Le nom du vecteur le long du rayon, sur deux lignes : court, il ne recouvre ni l'œil ni « t = 1 ». -->
    <text class="label dir" x={M.x} y={M.y - 26} text-anchor="middle" transform="rotate({(Math.atan2(d.y, d.x) * 180) / Math.PI} {M.x} {M.y})"><tspan x={M.x}>{tx.dir[0]}</tspan><tspan x={M.x} dy="1.15em"><Tspans text={tx.dir[1]} /></tspan></text>
    <text class="dim" x={end.x - 6} y={end.y + 62} text-anchor="end">{tx.beyond}</text>

    <!-- Repères t = 0, 1, 2 -->
    {#each [0, 1, 2] as k (k)}
      {@const p = P(k)}
      <circle class="pt" class:eye={k === 0} cx={p.x} cy={p.y} r={k === 0 ? 7 : 4} />
      <text class="t" x={p.x + (k === 1 ? -54 : 10)} y={p.y + (k === 0 ? 24 : -12)}>t = {k}</text>
    {/each}
    <!-- Le point mobile P(t) -->
    <circle class="moving" cx={pt.x} cy={pt.y} r="8" />
    <text class="label ptl" x={pt.x - 12} y={pt.y + 26} text-anchor="end">P(t)</text>

    <!-- Légendes -->
    <text class="label or" x={E.x - 12} y={E.y - 14} text-anchor="end">{tx.eye}</text>
    <text class="dim small" x={E.x - 12} y={E.y + 2} text-anchor="end"><Tspans text={tx.eyeSub} /></text>
    <text class="label" x={C.x + 22} y={C.y + 20}>{tx.center}</text>
    <text class="formula" x="700" y="352" text-anchor="end"><Tspans text={`{{rose:P(t)}} = {{or:${tx.eye}}} + {{lime:t}} · direction`} /></text>
  </svg>
  <div class="controls">
    <label><span class="mono">t = {t.toFixed(2)}</span><input type="range" min="0" max="2.5" step="0.05" bind:value={t} /></label>
    <button type="button" onclick={() => (t = 0)}>{tx.btnEye}</button>
    <button type="button" onclick={() => (t = 1)}>{tx.btnPixel}</button>
    <button type="button" onclick={() => (t = 2)}>{tx.btnFar}</button>
  </div>
  <p class="readout mono">
    <span><span class="rose">P(t)</span> = <span class="or">{tx.eye}</span> + <span class="lime">{f(t)}</span> · <span class="rouge">direction</span> = [0, {f(2 * t)}, {f(-4 * t)}]</span>
    <strong><Prose text={tx.at[where]} inline /></strong>
  </p>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 720px; }
  svg { width: 100%; height: auto; display: block; }
  .axis { stroke: var(--trait); stroke-dasharray: 4 6; }
  .cell { fill: color-mix(in srgb, var(--ciel) 10%, transparent); stroke: var(--ciel); stroke-width: 1.2; }
  .cell.hit { fill: var(--ciel); }
  .bracket { stroke: var(--sourd); }
  .behind { stroke: var(--pale); stroke-width: 2; stroke-dasharray: 2 6; }
  .ray { stroke: var(--rouge); stroke-width: 3; }
  .ray.beyond { stroke-dasharray: 10 6; }
  .pt { fill: var(--texte); }
  .pt.eye { fill: var(--or); }
  .moving { fill: var(--rouge); stroke: var(--encre); stroke-width: 1.5; }
  .ptl { fill: var(--rouge-texte); font: 600 14px var(--font-mono); paint-order: stroke; stroke: var(--encre); stroke-width: 3px; stroke-linejoin: round; }
  .controls { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 6px; }
  .controls label { display: flex; align-items: center; gap: 10px; flex: 1 1 220px; }
  .controls input[type='range'] { flex: 1; accent-color: var(--rouge); min-height: 32px; }
  .controls button { background: var(--surface-2); border: 1px solid var(--border); border-radius: 6px; color: var(--text); padding: 4px 10px; cursor: pointer; font: inherit; font-size: 0.85rem; }
  .mono { font-family: var(--font-mono); font-size: 0.9rem; white-space: nowrap; color: var(--lime); }
  .readout { margin: 6px 0 0; display: flex; gap: 16px; flex-wrap: wrap; color: var(--text-dim); }
  .readout strong { color: var(--rouge-texte); font-weight: 600; }
  .readout .rose { color: var(--rose); }
  .readout .or { color: var(--or); }
  .readout .lime { color: var(--lime); }
  .readout .rouge { color: var(--rouge-texte); }
  @media (max-width: 800px) {
    .controls input[type='range'] { min-height: 44px; }
    .controls label { flex-basis: 100%; }
  }
  .label { fill: var(--texte); font: 600 15px var(--font-display); }
  .label.vp { fill: var(--ciel); }
  .label.or { fill: var(--or); }
  .dir { fill: var(--rouge); font: 500 13px var(--font-mono); }
  .dim { fill: var(--sourd); font: 13px var(--font); }
  .small { font-size: 12px; }
  .t { fill: var(--lime); font: 13px var(--font-mono); }
  .formula { fill: var(--rouge-texte); font: 600 16px var(--font-mono); }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  /* Téléphone : le schéma est réduit de moitié, les étiquettes grossissent pour rester lisibles (Victor, PR 55). */
  @media (max-width: 800px) {
    .label { font-size: 20px; }
    .ptl { font-size: 19px; }
    .dir { font-size: 17px; }
    .dim { font-size: 17px; }
    .small { font-size: 16px; }
    .t { font-size: 17px; }
    .formula { font-size: 20px; }
  }
</style>
