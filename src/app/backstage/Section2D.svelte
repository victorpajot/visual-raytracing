<script lang="ts">
  /**
   * Coupe 2D dans le plan vertical de la caméra (x = 0) : œil, viewport, sphère, et un rayon
   * dont on résout l'équation d'intersection. Le calcul est celui du livre (chapitre 5).
   */
  import type { Scene } from '../../engine/scene';
  import type { Locale } from '../../steps/types';
  import { cameraGeometry } from '../../engine/camera';
  import { uiText } from '../i18n.svelte';

  let { scene, angle, locale }: { scene: Scene; angle: number; locale: Locale } = $props();
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);

  const geo = $derived.by(() => {
    const cam = cameraGeometry(scene.camera);
    const prim = scene.prims[0];
    const [, cy, cz] = prim['xformOp:translate'];
    const r = prim.radius;
    // Rayon dans le plan (y, z) : origine à l'œil, direction (0, focale · tan(angle), −focale).
    // Même convention que la leçon : la direction va de l'œil au capteur, donc t = 1 sur le capteur
    // (et non une direction de longueur 1, qui donnerait t en unités de scène) (Victor, PR 55).
    const focus = scene.camera.focusDist;
    const dy = Math.tan((angle * Math.PI) / 180) * focus;
    const dz = -focus;
    const ocY = cy - 0,
      ocZ = cz - 0;
    // Les a, b, c du chapitre 5 (b = −2 · d·oc), comme dans le cas pratique de l'étape 3.
    const a = dy * dy + dz * dz;
    const b = -2 * (dy * ocY + dz * ocZ);
    const c = ocY * ocY + ocZ * ocZ - r * r;
    const disc = b * b - 4 * a * c;
    const roots = disc >= 0 ? [(-b - Math.sqrt(disc)) / (2 * a), (-b + Math.sqrt(disc)) / (2 * a)] : [];
    return { focus, vh: cam.viewportHeight, cy, cz, r, dy, dz, disc, roots, tMin: scene.render.tMin };
  });

  // Repère SVG : z vers la gauche (la caméra regarde vers −z, dessinée vers la droite), y vers le haut.
  // Échelle : 60 px par unité avec la caméra du livre ; réduite pour que le capteur et la sphère
  // restent dans le cadre en largeur (le capteur peut dépasser en hauteur).
  const S = $derived(Math.min(60, 190 / Math.max(geo.focus, Math.abs(geo.cz) + geo.r, 1)));
  // Longueur du rayon dessiné (en t) : au-delà de la sphère.
  const far = $derived(Math.max(8, Math.abs(geo.cz) + geo.r + 2) / geo.focus);
  const X = (z: number) => -z * S;
  const Y = (y: number) => -y * S;
</script>

<div class="section">
  <svg viewBox="-200 -150 460 300" role="img" aria-label={t('sectionTitle')}>
    <line x1="-200" y1="0" x2="260" y2="0" class="axis" />
    <!-- rayon prolongé vers l'arrière (t < 0) -->
    <line x1={X(0)} y1={Y(0)} x2={X(-geo.dz * far)} y2={Y(-geo.dy * far)} class="ray back" />
    <line x1={X(0)} y1={Y(0)} x2={X(geo.dz * far)} y2={Y(geo.dy * far)} class="ray" />
    <!-- le capteur -->
    <line x1={X(-geo.focus)} y1={Y(-geo.vh / 2)} x2={X(-geo.focus)} y2={Y(geo.vh / 2)} class="viewport" />
    <!-- sphère -->
    <circle cx={X(geo.cz)} cy={Y(geo.cy)} r={geo.r * S} class="sphere" />
    <circle cx={X(geo.cz)} cy={Y(geo.cy)} r="3" class="center" />
    <!-- œil -->
    <circle cx="0" cy="0" r="4" class="eye" />
    {#each geo.roots as tr, k (k)}
      <circle cx={X(geo.dz * tr)} cy={Y(geo.dy * tr)} r="5" class:behind={tr <= geo.tMin || tr < 0} class="hit" />
      <!-- Étiquettes côté sphère (entrée au-dessus à droite, sortie en dessous à gauche) : jamais l'une sur l'autre, ni sur le capteur. -->
      <text x={X(geo.dz * tr) + (k ? -9 : 9)} y={Y(geo.dy * tr) + (k ? 19 : -11)} text-anchor={k ? 'end' : 'start'} class="label">t = {tr.toFixed(2)}</text>
    {/each}
  </svg>
  <div class="readout">
    <span>{t('discriminant')}{t('colon')} <strong>{geo.disc.toFixed(3)}</strong></span>
    <span>
      {geo.disc < 0 ? t('miss') : geo.disc === 0 ? t('graze') : t('twoHits')}
      {#if geo.roots.some((x) => x < 0)} · <em>{t('behindCamera')}</em>{/if}
    </span>
  </div>
</div>

<style>
  .section { height: 100%; display: grid; grid-template-rows: minmax(0, 1fr) auto; }
  svg { width: 100%; height: 100%; }
  .axis { stroke: var(--border); stroke-dasharray: 2 4; }
  /* Code couleur des leçons : œil en or, capteur en ciel, rayon en rouge. */
  .ray { stroke: var(--rouge); stroke-width: 1.5; }
  .ray.back { stroke-dasharray: 4 4; opacity: 0.5; }
  .viewport { stroke: var(--ciel); stroke-width: 3; }
  .sphere { fill: color-mix(in srgb, var(--texte) 12%, transparent); stroke: var(--texte); stroke-width: 1.5; }
  .eye { fill: var(--or); }
  .hit { fill: #fff; stroke: #000; }
  .hit.behind { fill: var(--danger); }
  /* Halo couleur du fond : l’étiquette reste lisible sur le capteur ou le contour de la sphère. */
  .center { fill: var(--violet); }
  .label { fill: var(--text); font-size: 11px; font-family: var(--font-mono); paint-order: stroke; stroke: var(--surface); stroke-width: 4px; stroke-linejoin: round; }
  .readout { display: flex; justify-content: space-between; gap: 8px; padding: 6px 12px; font-size: 0.85rem; }
  em { color: var(--danger); font-style: normal; }
</style>
