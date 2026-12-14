<script lang="ts">
  /**
   * Un rayon et un curseur t : le point P(t) = œil + t·d avance le long du rayon, et l'on compare
   * sa distance au centre C avec le rayon r de la sphère. Dehors, sur la sphère (touché), dedans.
   * Direction d = [0, 2, −4] (le pixel à mi-hauteur du capteur, focale 4), sphère C = [0, 0, −10], r = 5 :
   * le rayon entre à t = 1,5 et ressort à t = 2,5, deux valeurs rondes.
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import type { Locale } from '../../steps/types';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: {
      eye: 'œil', sensor: 'capteur', dist: 'distance à {{violet:C}}', outside: '> {{vert:r}} : dehors', on: '= {{vert:r}} : sur la sphère, le {{rouge:rayon}} la touche', inside: '< {{vert:r}} : dedans',
      entry: 'entrée', exit: 'sortie',
      caption: 'Fais glisser {{lime:t}} : entrée à {{lime:t}} = 1,5, sortie à {{lime:t}} = 2,5.',
    },
    en: {
      eye: 'eye', sensor: 'sensor', dist: 'distance to {{violet:C}}', outside: '> {{vert:r}}: outside', on: '= {{vert:r}}: on the sphere, the {{rouge:ray}} hits it', inside: '< {{vert:r}}: inside',
      entry: 'entry', exit: 'exit',
      caption: 'Drag {{lime:t}}: in at {{lime:t}} = 1.5, out at {{lime:t}} = 2.5.',
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  let t = $state(1);
  const D = { y: 2, z: -4 };
  const CEN = { y: 0, z: -10 };
  const R = 5;
  const P = $derived({ y: D.y * t, z: D.z * t });
  const dist = $derived(Math.hypot(P.y - CEN.y, P.z - CEN.z));
  const where = $derived(Math.abs(dist - R) < 0.005 ? 'on' : dist < R ? 'inside' : 'outside');
  const f = (x: number) => String(Math.round(x * 100) / 100).replace('-', '−');

  // SVG : S px par unité ; l'œil à gauche, z vers la droite (la caméra regarde vers −z), y vers le haut.
  const S = 22;
  const O = { x: 48, y: 230 };
  const X = (z: number) => O.x - z * S;
  const Y = (y: number) => O.y - y * S;
  const C = { x: X(CEN.z), y: Y(CEN.y) };
  const p = $derived({ x: X(P.z), y: Y(P.y) });
  const far = { x: X(D.z * 4.4), y: Y(D.y * 4.4) };
  const rEnd = { x: C.x + R * S * Math.cos(Math.PI / 4), y: C.y + R * S * Math.sin(Math.PI / 4) };
  // L'étiquette de la distance, décalée perpendiculairement au segment P→C, du côté bas.
  const distLabel = $derived.by(() => {
    const dx = C.x - p.x, dy = C.y - p.y, len = Math.hypot(dx, dy) || 1;
    let nx = dy / len, ny = -dx / len;
    if (ny < 0) { nx = -nx; ny = -ny; }
    return { x: (p.x + C.x) / 2 + nx * 14, y: (p.y + C.y) / 2 + ny * 14 + 4 };
  });
</script>

<figure>
  <svg viewBox="0 0 640 356" role="img" aria-label={plainText(tx.caption)}>
    <line class="axis" x1="0" y1={O.y} x2="640" y2={O.y} />
    <line class="sensor" x1={X(-4)} y1={Y(4)} x2={X(-4)} y2={Y(-4)} />
    <text class="label ciel" x={X(-4)} y={Y(-4) + 18} text-anchor="middle">{tx.sensor}</text>

    <circle class="sphere" class:on={where === 'on'} cx={C.x} cy={C.y} r={R * S} />
    <line class="radius" x1={C.x} y1={C.y} x2={rEnd.x} y2={rEnd.y} />
    <text class="label vert" x={(C.x + rEnd.x) / 2 + 10} y={(C.y + rEnd.y) / 2 + 4}>r = {R}</text>

    <line class="ray" x1={O.x} y1={O.y} x2={far.x} y2={far.y} />
    <!-- la distance du point au centre -->
    <line class="dist" class:on={where === 'on'} x1={p.x} y1={p.y} x2={C.x} y2={C.y} />
    <text class="label" class:vert={where === 'on'} class:dim={where !== 'on'} x={distLabel.x} y={distLabel.y} text-anchor="middle">{f(dist)}</text>

    <circle class="center" cx={C.x} cy={C.y} r="6" />
    <text class="label violet" x={C.x} y={C.y + 24} text-anchor="middle">C</text>
    <circle class="eye" cx={O.x} cy={O.y} r="6" />
    <text class="label or" x={O.x} y={O.y + 24} text-anchor="middle">{tx.eye}</text>
    <circle class="pt" cx={p.x} cy={p.y} r="7" />
    <text class="label rouge" x={p.x - 12} y={p.y - 12} text-anchor="end">P(t)</text>
  </svg>
  <div class="controls">
    <label><span class="mono">t = {t.toFixed(2)}</span><input type="range" min="0" max="4" step="0.05" bind:value={t} /></label>
    <button type="button" onclick={() => (t = 1.5)}>{tx.entry} (t = 1.5)</button>
    <button type="button" onclick={() => (t = 2.5)}>{tx.exit} (t = 2.5)</button>
  </div>
  <p class="readout mono">
    <span><span class="rose">P(t)</span> = [0, {f(P.y)}, {f(P.z)}]</span>
    <span><Prose text={tx.dist} inline /> = {f(dist)}</span>
    <strong class:vert={where === 'on'}><Prose text={tx[where]} inline /></strong>
  </p>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 640px; }
  svg { width: 100%; height: auto; display: block; }
  .axis { stroke: var(--border); stroke-dasharray: 4 6; }
  .ray { stroke: var(--rouge); stroke-width: 1.8; }
  .sensor { stroke: var(--ciel); stroke-width: 5; stroke-linecap: round; }
  .sphere { fill: color-mix(in srgb, var(--texte) 10%, transparent); stroke: var(--texte); stroke-width: 2; }
  .sphere.on { stroke: var(--vert); stroke-width: 3.5; }
  .radius { stroke: var(--vert); stroke-width: 3; stroke-linecap: round; }
  .dist { stroke: var(--sourd); stroke-width: 1.5; stroke-dasharray: 5 4; }
  .dist.on { stroke: var(--vert); stroke-width: 2.5; stroke-dasharray: none; }
  .center { fill: var(--violet); stroke: var(--encre); stroke-width: 1.5; }
  .eye { fill: var(--or); }
  .pt { fill: var(--rouge); stroke: var(--encre); stroke-width: 1.5; }
  /* Halo couleur du fond : les étiquettes restent lisibles sur les traits. */
  text { font-family: var(--font); font-size: 12px; fill: var(--text); paint-order: stroke; stroke: var(--encre); stroke-width: 3px; stroke-linejoin: round; }
  .label { font-size: 13px; font-weight: 700; }
  .ciel { fill: var(--ciel); }
  .or { fill: var(--or); }
  .violet { fill: var(--violet); }
  .rouge { fill: var(--rouge-texte); }
  text.vert { fill: var(--vert); }
  .dim { fill: var(--text-dim); }
  .controls { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 6px; }
  .controls label { display: flex; align-items: center; gap: 10px; flex: 1 1 220px; }
  .controls input[type='range'] { flex: 1; accent-color: var(--rouge); min-height: 32px; }
  .controls button { background: var(--surface-2); border: 1px solid var(--border); border-radius: 6px; color: var(--text); padding: 4px 10px; cursor: pointer; font: inherit; font-size: 0.85rem; }
  .mono { font-family: var(--font-mono); font-size: 0.9rem; white-space: nowrap; color: var(--lime); }
  .readout { margin: 6px 0 0; display: flex; gap: 16px; flex-wrap: wrap; color: var(--text-dim); }
  .readout strong { color: var(--text-dim); font-weight: 600; }
  .readout .rose { color: var(--rose); font-weight: 600; }
  .readout strong.vert { color: var(--vert); font-weight: 700; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    .controls input[type='range'] { min-height: 44px; }
    .controls label { flex-basis: 100%; }
    /* Téléphone : le schéma est réduit de moitié, les étiquettes grossissent pour rester lisibles (Victor, PR 55). */
    text { font-size: 17px; }
    .label { font-size: 18px; }
  }
</style>
