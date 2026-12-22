<script lang="ts">
  /**
   * Étape 11, deux coupes de profil :
   *  - lens : un vrai objectif (lentille mince). La lumière d'un point entre par toute l'ouverture et se
   *    resserre derrière ; elle n'est un point sur le capteur que pour une seule distance ;
   *  - disk : le moteur, dans l'autre sens. Les rayons d'un pixel partent d'un disque et se croisent sur
   *    le plan de netteté.
   */
  import type { Locale } from '../../steps/types';
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import { n } from './rayPixel';

  let { locale, mode }: { locale: Locale; mode: 'lens' | 'disk' } = $props();
  const L = {
    fr: {
      point: 'point de la scène', lens: 'lentille et ouverture', sensor: 'capteur', spot: 'sa tache', dist: 'distance du point', aperture: 'ouverture', disk: 'disque', focus: 'plan de netteté',
      obj: 'objet', objDist: "distance de l'objet", angle: 'angle de défocus', sharp: 'net : tous les rayons touchent le même point', soft: 'flou : les rayons touchent une tache',
      near: 'trop près : la lumière se rejoint derrière le capteur', far: 'trop loin : elle se rejoint devant le capteur', ok: 'net : elle se rejoint sur le capteur',
      lensCap: "Un seul point de la scène, et la lumière qu'il envoie dans l'objectif. Déplace-le : sa tache sur le {{ciel:capteur}} s'élargit. Ferme l'ouverture, elle rétrécit.",
      diskCap: "Les {{rouge:rayons}} d'un seul pixel. Ils partent de points différents et se croisent sur le plan de netteté. Un objet placé avant ou après en reçoit une tache, et le pixel mélange tout ce qu'elle couvre.",
    },
    en: {
      point: 'point of the scene', lens: 'lens and aperture', sensor: 'sensor', spot: 'its spot', dist: 'distance of the point', aperture: 'aperture', disk: 'disk', focus: 'focus plane',
      obj: 'object', objDist: 'distance of the object', angle: 'defocus angle', sharp: 'sharp: all the rays hit the same point', soft: 'blurred: the rays hit a spot',
      near: 'too close: the light meets behind the sensor', far: 'too far: it meets in front of the sensor', ok: 'sharp: it meets on the sensor',
      lensCap: 'A single point of the scene, and the light it sends into the lens. Move it: its spot on the {{ciel:sensor}} widens. Close the aperture, it shrinks.',
      diskCap: 'The {{rouge:rays}} of a single pixel. They leave from different points and cross on the focus plane. An object placed before or after it gets a spot, and the pixel mixes everything the spot covers.',
    },
  };
  const tx = $derived(locale === 'fr' ? typoDeep(L.fr) : L.en);
  const Y = 140;

  // --- Objectif : lentille mince, 1/f = 1/z + 1/z′. Longueurs en pixels du dessin.
  const F = 90, LX = 340, FOCUS = 230;
  const back = (z: number) => 1 / (1 / F - 1 / z);
  const SENSOR = back(FOCUS);
  let z = $state(170);
  let stop = $state(1.4);
  const half = $derived(F / (2 * stop));
  const conv = $derived(back(z));
  /** Demi-hauteur de la tache sur le capteur. */
  const spot = $derived(half * Math.abs(1 - SENSOR / conv));
  const verdict = $derived(spot < 0.8 ? tx.ok : z < FOCUS ? tx.near : tx.far);

  // --- Moteur : disque à gauche, plan de netteté à FX.
  const DX = 60, FX = 350, PY = Y - 34;
  let obj = $state(480);
  let angle = $state(18);
  const disk = $derived((FX - DX) * Math.tan((angle * Math.PI) / 360));
  const starts = $derived([-0.95, -0.62, -0.3, 0.04, 0.35, 0.66, 0.95].map((k) => Y + k * disk));
  const at = (y0: number, x: number) => y0 + ((PY - y0) * (x - DX)) / (FX - DX);
  const hits = $derived(starts.map((y) => at(y, obj)));
  const width = $derived(Math.max(...hits) - Math.min(...hits));
</script>

<figure>
  <svg viewBox="0 0 640 290" role="img" aria-label={plainText(mode === 'lens' ? tx.lensCap : tx.diskCap)}>
    {#if mode === 'lens'}
      <line class="axis" x1="10" y1={Y} x2="630" y2={Y} />
      <line class="focus" x1={LX - FOCUS} y1="50" x2={LX - FOCUS} y2="225" />
      <text class="dim" x={LX - FOCUS} y="244" text-anchor="middle">{tx.focus}</text>
      <!-- La lumière du point : jusqu'à l'ouverture, puis vers son image, prolongée jusqu'au capteur. -->
      <polygon class="light" points="{LX - z},{Y} {LX},{Y - half} {LX},{Y + half}" />
      <polygon class="light" points="{LX},{Y - half} {LX + conv},{Y} {LX},{Y + half}" />
      {#each [-1, 0, 1] as k (k)}
        <line class="ray" x1={LX - z} y1={Y} x2={LX} y2={Y + k * half} />
        <line class="ray" x1={LX} y1={Y + k * half} x2={LX + Math.max(SENSOR, conv)} y2={Y + k * half * (1 - Math.max(SENSOR, conv) / conv)} />
      {/each}
      <ellipse class="lens" cx={LX} cy={Y} rx="11" ry="62" />
      <line class="blade" x1={LX} y1={Y - 72} x2={LX} y2={Y - half} /><line class="blade" x1={LX} y1={Y + half} x2={LX} y2={Y + 72} />
      <line class="sensor" x1={LX + SENSOR} y1={Y - 62} x2={LX + SENSOR} y2={Y + 62} />
      <line class="hit" x1={LX + SENSOR} y1={Y - Math.max(1.5, spot)} x2={LX + SENSOR} y2={Y + Math.max(1.5, spot)} />
      <circle class="pt" cx={LX - z} cy={Y} r="6" />
      <text class="or" x={LX - z} y={Y - 16} text-anchor="middle">{tx.point}</text>
      <text x={LX} y="52" text-anchor="middle">{tx.lens}</text>
      <text class="ciel" x={LX + SENSOR} y="222" text-anchor="middle">{tx.sensor}</text>
      <circle class="spot" cx="590" cy="62" r={Math.max(2, spot * 1.4)} />
      <text class="dim" x="590" y="22" text-anchor="middle">{tx.spot}</text>
      <text class="code" x="12" y="276">f/{stop} · {verdict}</text>
    {:else}
      <line class="axis" x1="10" y1={Y} x2="630" y2={Y} />
      <line class="focus" x1={FX} y1="30" x2={FX} y2="235" />
      <text class="dim" x={FX} y="22" text-anchor="middle">{tx.focus}</text>
      <line class="obj" x1={obj} y1="42" x2={obj} y2="222" />
      <text x={obj} y="244" text-anchor="middle">{tx.obj}</text>
      {#each starts as y, k (k)}
        <line class="ray" x1={DX} y1={y} x2={obj} y2={hits[k]} />
        <line class="ray ghost" x1={obj} y1={hits[k]} x2="630" y2={at(y, 630)} />
        <circle class="from" cx={DX} cy={y} r="3.5" />
      {/each}
      <line class="disk" x1={DX} y1={Y - disk} x2={DX} y2={Y + disk} />
      <text class="or" x={DX} y={Y + disk + 22} text-anchor="middle">{tx.disk}</text>
      <line class="hit" x1={obj} y1={Math.min(...hits) - 1.5} x2={obj} y2={Math.max(...hits) + 1.5} />
      <circle class="cross" cx={FX} cy={PY} r="4" />
      <text class="code" x="12" y="276">{angle ? `${n(angle)}° · ` : ''}{width < 2 ? tx.sharp : tx.soft}</text>
    {/if}
  </svg>
  <div class="controls">
    {#if mode === 'lens'}
      <label><span class="lbl">{tx.dist}</span><input type="range" min="150" max="320" step="1" bind:value={z} aria-label={tx.dist} /></label>
      <span class="lbl">{tx.aperture}{locale === 'fr' ? ' :' : ':'}</span>
      {#each [1.4, 2.8, 5.6, 16] as s (s)}<button class:on={stop === s} onclick={() => (stop = s)}>f/{s}</button>{/each}
    {:else}
      <label><span class="lbl">{tx.objDist}</span><input type="range" min="180" max="600" step="2" bind:value={obj} aria-label={tx.objDist} /></label>
      <label><span class="lbl">{tx.angle}</span><input type="range" min="0" max="24" step="1" bind:value={angle} aria-label={tx.angle} /><span class="val">{angle}°</span></label>
    {/if}
  </div>
  <figcaption><Prose text={mode === 'lens' ? tx.lensCap : tx.diskCap} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 640px; }
  svg { width: 100%; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; }
  .axis { stroke: var(--sourd); stroke-dasharray: 4 5; opacity: 0.5; }
  .focus { stroke: var(--vert); stroke-width: 1.6; stroke-dasharray: 7 5; }
  .light { fill: color-mix(in srgb, var(--or) 10%, transparent); }
  .ray { stroke: var(--rouge); stroke-width: 1.8; }
  .ray.ghost { opacity: 0.25; }
  .lens { fill: color-mix(in srgb, var(--turquoise) 16%, transparent); stroke: var(--turquoise); stroke-width: 1.6; }
  .blade { stroke: var(--texte); stroke-width: 5; }
  .sensor { stroke: var(--ciel); stroke-width: 4; }
  .obj { stroke: var(--texte); stroke-width: 3; opacity: 0.7; }
  .hit { stroke: var(--rouge); stroke-width: 7; }
  .disk { stroke: var(--or); stroke-width: 4; }
  .from, .pt { fill: var(--or); }
  .cross { fill: var(--vert); }
  .spot { fill: var(--rouge); }
  text { font: 13px var(--font); fill: var(--texte); paint-order: stroke; stroke: var(--surface); stroke-width: 4px; stroke-linejoin: round; }
  text.dim { fill: var(--text-dim); } text.or { fill: var(--or); } text.ciel { fill: var(--ciel); }
  text.code { font: 600 12.5px var(--font-mono); }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 8px 0; }
  label { flex: 1 1 100%; display: flex; align-items: center; gap: 10px; }
  input { flex: 1; accent-color: var(--rouge); min-height: 32px; }
  .lbl { color: var(--text-dim); font-size: 0.9rem; }
  .val { font: 600 0.8rem var(--font-mono); min-width: 2.6em; text-align: right; }
  button { font: inherit; font-size: 0.85rem; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  button.on { background: var(--rouge); color: var(--encre); border-color: var(--rouge); font-weight: 700; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    text { font-size: 20px; } text.code { font-size: 16px; }
    button { min-height: 44px; }
  }
</style>
