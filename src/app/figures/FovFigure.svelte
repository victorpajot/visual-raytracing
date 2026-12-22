<script lang="ts">
  /**
   * Étape 10, idée 4 : le champ de vision et la focale, vus de profil. Le capteur garde sa hauteur ;
   * l'éloigner de l'œil referme l'angle, et l'image se resserre.
   */
  import type { Locale } from '../../steps/types';
  import { defaultValues } from '../../steps/types';
  import { step } from '../../steps/10-camera/index';
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import MiniImage from './MiniImage.svelte';
  import { SENSOR_HEIGHT, n } from './rayPixel';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: {
      eye: 'œil', sensor: 'capteur', focal: 'focale', image: "L'image à cette focale",
      full: (f: string) => `sur un capteur plein format, haut de 24 mm : ${f} mm`,
      caption: "Vue de profil. Le {{ciel:capteur}} garde sa hauteur ; plus il est loin de l'{{or:œil}}, plus l'angle se referme. La caméra ne bouge pas : c'est un zoom.",
    },
    en: {
      eye: 'eye', sensor: 'sensor', focal: 'focal length', image: 'The image at this focal length',
      full: (f: string) => `on a full-frame sensor, 24 mm high: ${f} mm`,
      caption: 'Side view. The {{ciel:sensor}} keeps its height; the further it is from the {{or:eye}}, the narrower the angle. The camera does not move: this is a zoom.',
    },
  };
  const tx = $derived(locale === 'fr' ? typoDeep(L.fr) : L.en);

  let focal = $state(15);
  const half = $derived(Math.atan(SENSOR_HEIGHT / 2 / focal));
  const vfov = $derived((half * 360) / Math.PI);
  const scene = $derived(step.scene({ ...defaultValues(step), vfov, depth: 8, spp: 16 }));

  const O = { x: 36, y: 110 }, S = 8.2;
  const sx = $derived(O.x + focal * S);
  const h = (SENSOR_HEIGHT / 2) * S;
  const END = 350;
  const spread = $derived((END - O.x) * Math.tan(half));
  const ARC = 34;
  const arc = $derived(`M ${O.x + ARC * Math.cos(half)} ${O.y - ARC * Math.sin(half)} A ${ARC} ${ARC} 0 0 1 ${O.x + ARC * Math.cos(half)} ${O.y + ARC * Math.sin(half)}`);
</script>

<figure>
  <div class="pair">
    <svg viewBox="0 0 360 220" role="img" aria-label={plainText(tx.caption)}>
      <defs><clipPath id="fov-clip"><rect x="0" y="0" width="360" height="190" /></clipPath></defs>
      <g clip-path="url(#fov-clip)">
        <polygon class="cone" points="{O.x},{O.y} {END},{O.y - spread} {END},{O.y + spread}" />
        <line class="ray" x1={O.x} y1={O.y} x2={END} y2={O.y - spread} />
        <line class="ray" x1={O.x} y1={O.y} x2={END} y2={O.y + spread} />
        <path class="arc" d={arc} />
      </g>
      <line class="axis" x1={O.x} y1={O.y} x2={END} y2={O.y} />
      <line class="sensor" x1={sx} y1={O.y - h} x2={sx} y2={O.y + h} />
      <circle class="eye" cx={O.x} cy={O.y} r="6" />
      <text class="or" x={O.x} y={O.y + 24} text-anchor="middle">{tx.eye}</text>
      <text class="ciel" x={Math.min(sx, 318)} y={O.y - h - 8} text-anchor="middle">{tx.sensor}</text>
      <line class="dim" x1={O.x} y1="172" x2={sx} y2="172" />
      <line class="dim" x1={O.x} y1="167" x2={O.x} y2="177" /><line class="dim" x1={sx} y1="167" x2={sx} y2="177" />
      <text class="code" x="10" y="208">{tx.focal} {n(Number(focal.toFixed(1)))} mm · vfov {n(Number(vfov.toFixed(1)))}°</text>
    </svg>
    <MiniImage {scene} label={tx.image} />
  </div>
  <label><span class="lbl">{tx.focal}</span><input type="range" min="4" max="36" step="0.5" bind:value={focal} aria-label={tx.focal} /><span class="val">{focal} mm</span></label>
  <p class="full">{tx.full(n(Math.round(focal * 24 / SENSOR_HEIGHT)))}</p>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 640px; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; align-items: center; }
  svg { width: 100%; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; }
  .cone { fill: color-mix(in srgb, var(--rouge) 8%, transparent); }
  .ray { stroke: var(--rouge); stroke-width: 2; }
  .arc { fill: none; stroke: var(--rouge); stroke-width: 2; }
  .axis { stroke: var(--sourd); stroke-dasharray: 4 5; opacity: 0.6; }
  .sensor { stroke: var(--ciel); stroke-width: 4; }
  .eye { fill: var(--or); }
  .dim { stroke: var(--texte); stroke-width: 1.4; }
  text { font: 13px var(--font); fill: var(--texte); }
  text.or { fill: var(--or); } text.ciel { fill: var(--ciel); }
  text.code { font: 600 13px var(--font-mono); }
  label { display: flex; align-items: center; gap: 10px; margin: 8px 0 2px; }
  input { flex: 1; accent-color: var(--rouge); min-height: 32px; }
  .lbl { color: var(--text-dim); font-size: 0.9rem; }
  .val { font: 600 0.8rem var(--font-mono); min-width: 4.4em; text-align: right; }
  .full { margin: 0; font: 500 0.8rem var(--font-mono); color: var(--text-dim); }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 560px) { .pair { grid-template-columns: 1fr; } }
</style>
