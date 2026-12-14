<script lang="ts">
  /**
   * Étape 5, idée 1 : un pixel est un carré, pas un point. Zoom sur le haut de la sphère de l'image
   * 32 × 16 de la leçon : chaque pixel est peint par ce que voient ses rayons. Par le centre (étape 4),
   * le bord fait un escalier ; au hasard, avec la moyenne, il s'adoucit, d'autant plus que N est grand.
   * En pointillé, la vraie silhouette de la sphère sur le capteur.
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import type { Locale } from '../../steps/types';
  import { cssColor, FOCAL_LENGTH, SENSOR_WIDTH } from './rayPixel';
  import { normalHit } from './normals';
  import { flatColor, meanColor } from './antialias';
  import { SPHERE_RADIUS, SPHERE_Z } from './sphereHit';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: {
      per: 'rayons par pixel', centre: 'un, par le centre (étape 4)', random: (N: number) => `${N} au hasard`,
      caption: 'Le haut de la sphère vu de près, peinte à plat en rouge pour voir le bord ; en pointillé, sa vraie silhouette. Chaque pixel est peint par ce que voient ses {{rouge:rayons}}.',
    },
    en: {
      per: 'rays per pixel', centre: 'one, through the centre (step 4)', random: (N: number) => `${N} at random`,
      caption: 'The top of the sphere up close, painted flat red to see the edge; dashed, its true silhouette. Each pixel is painted by what its {{rouge:rays}} see.',
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  // L'image de la leçon (32 × 16) ; le bloc zoomé : colonnes 11 à 20, lignes 2 à 6, autour du haut de la sphère.
  const VALUES = { width: 32 };
  const WIDTH = 32;
  const I0 = 11, J0 = 2, NC = 10, NR = 5, CW = 56;
  const x0 = 20, y0 = 20;
  type Mode = 'centre' | 1 | 4 | 16 | 64;
  const MODES: Mode[] = ['centre', 1, 4, 16, 64];
  let mode = $state<Mode>('centre');
  const cells = $derived.by(() => {
    const out: { x: number; y: number; fill: string }[] = [];
    for (let r = 0; r < NR; r++)
      for (let k = 0; k < NC; k++) {
        const i = I0 + k, j = J0 + r;
        // La sphère à plat, en rouge : avec la normale peinte, le bord se confondait avec le ciel.
        const color = mode === 'centre' ? flatColor(normalHit(VALUES, { i, j })) : meanColor(VALUES, i, j, mode, 0, true);
        out.push({ x: x0 + k * CW, y: y0 + r * CW, fill: cssColor(color) });
      }
    return out;
  });
  // La silhouette de la sphère sur le capteur : un cercle centré sur l'axe, de rayon focale · tan(asin(r / distance)),
  // converti en pixels (un pixel = largeur du capteur / largeur de l'image).
  const PX = SENSOR_WIDTH / WIDTH;
  const silhouette = FOCAL_LENGTH * Math.tan(Math.asin(SPHERE_RADIUS / -SPHERE_Z));
  const cx = x0 + (WIDTH / 2 - I0) * CW;
  const cy = y0 + (WIDTH / 4 - J0) * CW;
  const cr = (silhouette / PX) * CW;
</script>

<figure>
  <svg viewBox="0 0 {NC * CW + 2 * x0} {NR * CW + 2 * y0}" role="img" aria-label={plainText(tx.caption)}>
    {#each cells as c (c.x + ':' + c.y)}
      <rect class="cell" x={c.x} y={c.y} width={CW} height={CW} fill={c.fill} />
    {/each}
    <clipPath id="alias-clip"><rect x={x0} y={y0} width={NC * CW} height={NR * CW} /></clipPath>
    <circle class="silhouette" clip-path="url(#alias-clip)" {cx} {cy} r={cr} />
    <rect class="frame" x={x0} y={y0} width={NC * CW} height={NR * CW} />
  </svg>
  <div class="controls" role="group" aria-label={tx.per}>
    <span class="lbl">{tx.per}{locale === 'fr' ? '\u00A0:' : ':'}</span>
    {#each MODES as m (m)}
      <button class:on={mode === m} onclick={() => (mode = m)}>{m === 'centre' ? tx.centre : tx.random(m)}</button>
    {/each}
  </div>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 72ch; }
  svg { width: 100%; max-width: 600px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; }
  .cell { stroke: var(--encre); stroke-width: 1; }
  .silhouette { fill: none; stroke: var(--texte); stroke-width: 2.5; stroke-dasharray: 8 7; }
  .frame { fill: none; stroke: var(--ciel); stroke-width: 2.5; }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 8px; }
  .lbl { color: var(--text-dim); font-size: 0.9rem; margin-right: 4px; }
  button { font: inherit; font-size: 0.85rem; padding: 6px 10px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  button.on { background: var(--rouge); color: var(--encre); border-color: var(--rouge); font-weight: 700; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    button { min-height: 44px; }
  }
</style>
