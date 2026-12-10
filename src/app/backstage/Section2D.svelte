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
    // Rayon dans le plan (y, z) : origine à l'œil, direction (0, tan(angle), -1).
    const dy = Math.tan((angle * Math.PI) / 180);
    const dz = -1;
    const ocY = cy - 0,
      ocZ = cz - 0;
    const a = dy * dy + dz * dz;
    const h = dy * ocY + dz * ocZ;
    const c = ocY * ocY + ocZ * ocZ - r * r;
    const disc = h * h - a * c;
    const roots = disc >= 0 ? [(h - Math.sqrt(disc)) / a, (h + Math.sqrt(disc)) / a] : [];
    return { focus: scene.camera.focusDist, vh: cam.viewportHeight, cy, cz, r, dy, dz, disc, roots, tMin: scene.render.tMin };
  });

  // Repère SVG : z vers la gauche (la caméra regarde vers −z, dessinée vers la droite), y vers le haut.
  const S = 60;
  const X = (z: number) => -z * S;
  const Y = (y: number) => -y * S;
</script>

<div class="section">
  <svg viewBox="-200 -150 420 300" role="img" aria-label={t('sectionTitle')}>
    <line x1="-200" y1="0" x2="220" y2="0" class="axis" />
    <!-- rayon prolongé vers l'arrière (t < 0) -->
    <line x1={X(0)} y1={Y(0)} x2={X(-geo.dz * 4)} y2={Y(-geo.dy * 4)} class="ray back" />
    <line x1={X(0)} y1={Y(0)} x2={X(geo.dz * 4)} y2={Y(geo.dy * 4)} class="ray" />
    <!-- viewport -->
    <line x1={X(-geo.focus)} y1={Y(-geo.vh / 2)} x2={X(-geo.focus)} y2={Y(geo.vh / 2)} class="viewport" />
    <!-- sphère -->
    <circle cx={X(geo.cz)} cy={Y(geo.cy)} r={geo.r * S} class="sphere" />
    <!-- œil -->
    <circle cx="0" cy="0" r="4" class="eye" />
    {#each geo.roots as tr, k (k)}
      <circle cx={X(geo.dz * tr)} cy={Y(geo.dy * tr)} r="5" class:behind={tr <= geo.tMin || tr < 0} class="hit" />
      <text x={X(geo.dz * tr) + 6} y={Y(geo.dy * tr) - 8} class="label">t = {tr.toFixed(2)}</text>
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
  .ray { stroke: var(--accent); stroke-width: 1.5; }
  .ray.back { stroke-dasharray: 4 4; opacity: 0.5; }
  .viewport { stroke: var(--text-dim); stroke-width: 3; }
  .sphere { fill: color-mix(in srgb, var(--danger) 25%, transparent); stroke: var(--danger); stroke-width: 1.5; }
  .eye { fill: var(--accent); }
  .hit { fill: #fff; stroke: #000; }
  .hit.behind { fill: var(--danger); }
  .label { fill: var(--text); font-size: 11px; font-family: var(--font-mono); }
  .readout { display: flex; justify-content: space-between; gap: 8px; padding: 6px 12px; font-size: 0.85rem; }
  em { color: var(--danger); font-style: normal; }
</style>
