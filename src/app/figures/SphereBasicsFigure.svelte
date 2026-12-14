<script lang="ts">
  /**
   * Une sphère, c'est deux données : son centre (violet) et son rayon (vert), la distance du centre
   * à n'importe quel point de sa surface. Le même code couleur que dans le texte de l'idée.
   */
  import Prose from '../Prose.svelte';
  import { typoDeep } from '../typo';
  import type { Locale } from '../../steps/types';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: { center: 'centre', radius: 'rayon', surface: 'surface', caption: 'Tous les points de la surface sont à la distance {{vert:r}} de {{violet:C}}.' },
    en: { center: 'centre', radius: 'radius', surface: 'surface', caption: 'Every point of the surface is at distance {{vert:r}} from {{violet:C}}.' },
  };
  const tx = $derived(typoDeep(L[locale]));

  const C = { x: 200, y: 130 };
  const R = 96;
  // Le rayon dessiné vers le haut à droite, jusqu'à la surface.
  const a = -Math.PI / 6;
  const P = { x: C.x + R * Math.cos(a), y: C.y + R * Math.sin(a) };
</script>

<figure>
  <svg viewBox="0 0 400 250" role="img" aria-label="{tx.center} C, {tx.radius} r">
    <defs>
      <radialGradient id="sphere-shade" cx="38%" cy="32%" r="70%">
        <stop offset="0" stop-color="var(--texte)" stop-opacity="0.28" />
        <stop offset="1" stop-color="var(--texte)" stop-opacity="0.04" />
      </radialGradient>
    </defs>
    <circle cx={C.x} cy={C.y} r={R} class="sphere" />
    <!-- le rayon de la sphère : du centre à la surface -->
    <line x1={C.x} y1={C.y} x2={P.x} y2={P.y} class="radius" />
    <circle cx={P.x} cy={P.y} r="4" class="on-surface" />
    <text x={(C.x + P.x) / 2 - 6} y={(C.y + P.y) / 2 - 10} text-anchor="end" class="label vert">{tx.radius} r</text>
    <!-- le centre -->
    <circle cx={C.x} cy={C.y} r="6" class="center" />
    <text x={C.x} y={C.y + 24} text-anchor="middle" class="label violet">{tx.center} C</text>
    <text x={C.x + R + 8} y={C.y + 60} class="dim">{tx.surface}</text>
  </svg>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  /* Le dessin reste petit, la légende prend la largeur du texte (Victor, PR 55). */
  figure { margin: 0; max-width: 72ch; }
  svg { width: 100%; max-width: 420px; height: auto; display: block; }
  .sphere { fill: url(#sphere-shade); stroke: var(--texte); stroke-width: 2; }
  .radius { stroke: var(--vert); stroke-width: 3; stroke-linecap: round; }
  .on-surface { fill: var(--vert); }
  .center { fill: var(--violet); stroke: var(--encre); stroke-width: 1.5; }
  text { font-family: var(--font); font-size: 13px; fill: var(--text); }
  .label { font-size: 14px; font-weight: 700; }
  .violet { fill: var(--violet); }
  .vert { fill: var(--vert); }
  .dim { fill: var(--text-dim); font-size: 11px; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  /* Téléphone : le schéma est réduit de moitié, les étiquettes grossissent pour rester lisibles (Victor, PR 55). */
  @media (max-width: 800px) {
    text { font-size: 16px; }
    .label { font-size: 17px; }
    .dim { font-size: 14px; }
  }
</style>
