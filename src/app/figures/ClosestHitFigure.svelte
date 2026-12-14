<script lang="ts">
  /**
   * Étape 4, idée 3 : plusieurs objets, le plus proche gagne. Une coupe de profil : l'œil, le capteur,
   * la sphère et le sol (une sphère énorme, dont le bord passe comme une ligne). Un curseur incline
   * le rayon ; pour chaque objet on calcule t, et le plus petit t positif gagne.
   * Même convention que les leçons : direction = de l'œil au capteur, t = 1 sur le capteur.
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import type { Locale } from '../../steps/types';
  import { testSphere, GROUND_CENTER, GROUND_RADIUS } from './normals';
  import { SPHERE_RADIUS, SPHERE_Z } from './sphereHit';
  import { n } from './rayPixel';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: {
      eye: 'œil', sensor: 'capteur', sphere: 'sphère', ground: 'sol', angle: 'angle du rayon', miss: 'rate', wins: 'gagne', none: 'rien : le fond',
      caption: "Fais glisser l'angle : pour chaque objet, {{lime:t}} ; le plus petit {{lime:t}} positif gagne, l'autre point reste caché derrière.",
    },
    en: {
      eye: 'eye', sensor: 'sensor', sphere: 'sphere', ground: 'ground', angle: 'ray angle', miss: 'misses', wins: 'wins', none: 'nothing: the background',
      caption: 'Drag the angle: for each object, {{lime:t}}; the smallest positive {{lime:t}} wins, the other point stays hidden behind.',
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  let angle = $state(-12);
  const FOCAL = 4;
  // Direction dans le plan (y, z) : (0, focale · tan(angle), −focale).
  const dir = $derived<[number, number, number]>([0, Math.tan((angle * Math.PI) / 180) * FOCAL, -FOCAL]);
  const eye: [number, number, number] = [0, 0, 0];
  const sph = $derived(testSphere([0, 0, SPHERE_Z], SPHERE_RADIUS, eye, dir, 0, Infinity));
  const gnd = $derived(testSphere(GROUND_CENTER, GROUND_RADIUS, eye, dir, 0, Infinity));
  const winner = $derived(sph.t !== null && (gnd.t === null || sph.t <= gnd.t) ? 0 : gnd.t !== null ? 1 : -1);
  const tWin = $derived(winner === 0 ? sph.t : winner === 1 ? gnd.t : null);
  const f = (x: number) => n(x).replace('-', '−');

  // SVG : S px par unité ; l'œil à gauche, z vers la droite (la caméra regarde vers −z), y vers le haut.
  const S = 20;
  const O = { x: 48, y: 150 };
  const X = (z: number) => O.x - z * S;
  const Y = (y: number) => O.y - y * S;
  const at = (t: number) => ({ x: X(dir[2] * t), y: Y(dir[1] * t) });
  const far = $derived(at(6));
  const pWin = $derived(tWin === null ? null : at(tWin));
  const pS = $derived(sph.t === null ? null : at(sph.t));
  const pG = $derived(gnd.t === null ? null : at(gnd.t));
</script>

<figure>
  <svg viewBox="0 0 640 300" role="img" aria-label={plainText(tx.caption)}>
    <!-- le sol : une sphère de rayon 1000, dont seul le dessus passe dans le cadre -->
    <circle cx={X(GROUND_CENTER[2])} cy={Y(GROUND_CENTER[1])} r={GROUND_RADIUS * S} class="ground" />
    <text x="12" y={Y(-5) + 22} class="label vert">{tx.ground}</text>
    <line class="sensor" x1={X(-FOCAL)} y1={Y(4)} x2={X(-FOCAL)} y2={Y(-4)} />
    <text class="label ciel" x={X(-FOCAL)} y={Y(4) - 8} text-anchor="middle">{tx.sensor}</text>
    <circle class="sphere" cx={X(SPHERE_Z)} cy={Y(0)} r={SPHERE_RADIUS * S} />
    <text x={X(SPHERE_Z)} y={Y(0) - SPHERE_RADIUS * S - 8} text-anchor="middle" class="label">{tx.sphere}</text>
    <circle class="center" cx={X(SPHERE_Z)} cy={Y(0)} r="4" />

    <!-- le rayon : plein jusqu'au gagnant, pointillé au-delà -->
    {#if pWin}
      <line class="ray" x1={O.x} y1={O.y} x2={pWin.x} y2={pWin.y} />
      <line class="ray back" x1={pWin.x} y1={pWin.y} x2={far.x} y2={far.y} />
    {:else}
      <line class="ray" x1={O.x} y1={O.y} x2={far.x} y2={far.y} />
    {/if}
    {#if pS}
      <circle cx={pS.x} cy={pS.y} r="6" class="hit" class:win={winner === 0} />
      <text x={pS.x + 10} y={pS.y - 12} class="code" class:red={winner === 0}>t = {f(sph.t!)}</text>
    {/if}
    {#if pG}
      <circle cx={pG.x} cy={pG.y} r="6" class="hit" class:win={winner === 1} />
      {@const left = pG.x > 540}
      <text x={left ? pG.x - 10 : pG.x + 10} y={pG.y + 20} text-anchor={left ? 'end' : 'start'} class="code" class:red={winner === 1}>t = {f(gnd.t!)}</text>
    {/if}
    <circle class="eye" cx={O.x} cy={O.y} r="5" />
    <text class="label or" x={O.x} y={O.y + 22} text-anchor="middle">{tx.eye}</text>
  </svg>
  <div class="controls">
    <label><span class="mono">{tx.angle}</span><input type="range" min="-40" max="30" step="0.5" bind:value={angle} /><span class="mono">{angle}°</span></label>
  </div>
  <p class="readout">
    <span>{tx.sphere}{locale === 'fr' ? '\u00A0: ' : ': '}<strong class:red={winner === 0}>{sph.t === null ? tx.miss : `t = ${f(sph.t)}`}</strong></span>
    <span>{tx.ground}{locale === 'fr' ? '\u00A0: ' : ': '}<strong class:red={winner === 1}>{gnd.t === null ? tx.miss : `t = ${f(gnd.t)}`}</strong></span>
    <span>→ <strong class="red">{winner === 0 ? `${tx.sphere} ${tx.wins}` : winner === 1 ? `${tx.ground} ${tx.wins}` : tx.none}</strong></span>
  </p>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 72ch; }
  svg { width: 100%; max-width: 640px; height: auto; display: block; }
  .ground { fill: color-mix(in srgb, var(--vert) 12%, transparent); stroke: var(--vert); stroke-width: 2; }
  .sensor { stroke: var(--ciel); stroke-width: 4; stroke-linecap: round; }
  .sphere { fill: color-mix(in srgb, var(--texte) 12%, transparent); stroke: var(--texte); stroke-width: 2; }
  .center { fill: var(--violet); stroke: var(--encre); stroke-width: 1.5; }
  .ray { stroke: var(--rouge); stroke-width: 3; stroke-linecap: round; }
  .ray.back { stroke-dasharray: 5 6; opacity: 0.45; stroke-width: 2; }
  .hit { fill: var(--surface); stroke: var(--texte); stroke-width: 2; }
  .hit.win { fill: var(--rouge); stroke: var(--encre); }
  .eye { fill: var(--or); }
  text { font-family: var(--font); font-size: 12px; fill: var(--text); paint-order: stroke; stroke: var(--encre); stroke-width: 3px; stroke-linejoin: round; }
  .label { font-size: 13px; font-weight: 700; }
  .code { font-family: var(--font-mono); font-size: 12px; }
  .ciel { fill: var(--ciel); }
  .or { fill: var(--or); }
  text.vert { fill: var(--vert); }
  text.red { fill: var(--rouge-texte); }
  .controls { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 6px; }
  .controls label { display: flex; align-items: center; gap: 10px; flex: 1 1 220px; }
  .controls input[type='range'] { flex: 1; accent-color: var(--rouge); min-height: 32px; }
  .mono { font-family: var(--font-mono); font-size: 0.9rem; white-space: nowrap; }
  .readout { margin: 6px 0 0; display: flex; gap: 16px; flex-wrap: wrap; color: var(--text-dim); }
  .readout strong { color: var(--text-dim); font-weight: 600; }
  .readout strong.red { color: var(--rouge-texte); font-weight: 700; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    .controls input[type='range'] { min-height: 44px; }
    .controls label { flex-basis: 100%; }
    text { font-size: 17px; }
    .label { font-size: 18px; }
    .code { font-size: 16px; }
  }
</style>
