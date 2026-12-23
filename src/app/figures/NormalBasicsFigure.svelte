<script lang="ts">
  /**
   * Étape 4, idée 1 : la normale, le vecteur qui pointe vers l'extérieur au point touché.
   * Une sphère vue de profil (centre violet), quelques normales autour, et l'une en détail :
   * de C à P (longueur r, en vert), puis n, la même direction ramenée à la longueur 1.
   * Chaque normale est dessinée de la couleur qu'elle aura une fois peinte (idée suivante).
   */
  import Tspans from './Tspans.svelte';
  import { typoDeep } from '../typo';
  import { plainText } from '../proseText';
  import Prose from '../Prose.svelte';
  import type { Locale } from '../../steps/types';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: { center: 'centre C', radius: '{{rose:P}} − {{violet:C}}', radiusLen: 'longueur {{vert:r}}', normal: '{{turquoise:n}}, longueur 1', caption: 'La normale {{turquoise:n}} = ({{rose:P}} − {{violet:C}}) / {{vert:r}} : la direction de {{violet:C}} vers {{rose:P}}, ramenée à la longueur 1. Chaque normale est dessinée de la couleur qu’elle aura une fois peinte.' },
    en: { center: 'centre C', radius: '{{rose:P}} − {{violet:C}}', radiusLen: 'length {{vert:r}}', normal: '{{turquoise:n}}, length 1', caption: 'The normal {{turquoise:n}} = ({{rose:P}} − {{violet:C}}) / {{vert:r}}: the direction from {{violet:C}} to {{rose:P}}, scaled to length 1. Each normal is drawn in the colour it will get once painted.' },
  };
  const tx = $derived(typoDeep(L[locale]));

  const C = { x: 220, y: 140 };
  const R = 88;
  // 1 unité = R / 2 : la normale, de longueur 1, fait la moitié du rayon.
  const U = R / 2;
  // La sphère vue de profil : z vers la gauche (la caméra regarde vers −z, l'œil est à gauche),
  // y vers le haut. Une normale à l'angle φ (depuis +z) vaut (0, sin φ, cos φ) et se peint
  // (0.5, (sin φ + 1) / 2, (cos φ + 1) / 2).
  // Pas de normale à 45° : la place est pour celle que l'on détaille (à 40°) et son libellé.
  const angles = [0, 90, 135, 180, 225, 270, 315];
  const pt = (deg: number, dist: number) => {
    const a = (deg * Math.PI) / 180;
    return { x: C.x - Math.cos(a) * dist, y: C.y - Math.sin(a) * dist };
  };
  const paint = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    const g = Math.round(255 * (Math.sin(a) + 1) / 2), b = Math.round(255 * (Math.cos(a) + 1) / 2);
    return `rgb(128,${g},${b})`;
  };
  const MAIN = 40;
  const P = pt(MAIN, R);
  const N = pt(MAIN, R + U);
</script>

<figure>
  <svg viewBox="0 0 400 276" role="img" aria-label={plainText(tx.caption)}>
    <defs>
      <radialGradient id="nbf-shade" cx="38%" cy="32%" r="70%">
        <stop offset="0" stop-color="var(--texte)" stop-opacity="0.28" />
        <stop offset="1" stop-color="var(--texte)" stop-opacity="0.04" />
      </radialGradient>
      {#each angles as deg (deg)}
        <marker id="nbf-m{deg}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill={paint(deg)} /></marker>
      {/each}
      <marker id="nbf-vert" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--vert)" /></marker>
    </defs>
    <circle cx={C.x} cy={C.y} r={R} class="sphere" />
    {#each angles as deg (deg)}
      {#if deg !== MAIN}
        {@const a = pt(deg, R)}
        {@const b = pt(deg, R + U)}
        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} class="normal" style:stroke={paint(deg)} marker-end="url(#nbf-m{deg})" />
        <circle cx={a.x} cy={a.y} r="2.5" style:fill={paint(deg)} />
      {/if}
    {/each}
    <!-- la normale en détail : de C à P, puis n -->
    <line x1={C.x} y1={C.y} x2={P.x} y2={P.y} class="radius" marker-end="url(#nbf-vert)" />
    <!-- le libellé tient dans la sphère, sur deux lignes : à gauche il croisait le contour et une normale -->
    <text x={C.x - 10} y={C.y - 38} class="label vert"><Tspans text={tx.radius} /></text>
    <text x={C.x - 10} y={C.y - 19} class="label vert"><Tspans text={tx.radiusLen} /></text>
    <line x1={P.x} y1={P.y} x2={N.x} y2={N.y} class="normal main" style:stroke={paint(MAIN)} marker-end="url(#nbf-m{MAIN})" />
    <circle cx={P.x} cy={P.y} r="4.5" class="on-surface" />
    <text x={P.x + 8} y={P.y - 4} class="label"><Tspans text={'{{rose:P}}'} /></text>
    <text x={N.x} y={N.y - 10} text-anchor="middle" class="label" style:fill={paint(MAIN)}><Tspans text={tx.normal} /></text>
    <circle cx={C.x} cy={C.y} r="6" class="center" />
    <text x={C.x} y={C.y + 24} text-anchor="middle" class="label violet">{tx.center}</text>
  </svg>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 72ch; }
  svg { width: 100%; max-width: 420px; height: auto; display: block; }
  .sphere { fill: url(#nbf-shade); stroke: var(--texte); stroke-width: 2; }
  .normal { stroke-width: 2.5; stroke-linecap: round; }
  .normal.main { stroke-width: 4; }
  .radius { stroke: var(--vert); stroke-width: 3; stroke-linecap: round; }
  .on-surface { fill: var(--texte); stroke: var(--encre); stroke-width: 1.5; }
  .center { fill: var(--violet); stroke: var(--encre); stroke-width: 1.5; }
  text { font-family: var(--font); font-size: 13px; fill: var(--text); paint-order: stroke; stroke: var(--encre); stroke-width: 3px; stroke-linejoin: round; }
  .label { font-size: 14px; font-weight: 700; }
  .violet { fill: var(--violet); }
  .vert { fill: var(--vert); }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    text { font-size: 16px; }
    .label { font-size: 17px; }
  }
</style>
