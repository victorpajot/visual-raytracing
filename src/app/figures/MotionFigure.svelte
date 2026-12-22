<script lang="ts">
  /**
   * Étape 13, deux schémas :
   *  - expose : ce que reçoit le capteur pendant que l'obturateur est ouvert ; chaque point additionne la
   *    lumière de la bille (tant qu'elle est devant) et celle du fond (le reste du temps) ;
   *  - instant : un pixel, ses samples, un instant par sample ; à chacun, la bille est ailleurs.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import Sketch from './Sketch.svelte';

  let { locale, mode }: { locale: Locale; mode: 'expose' | 'instant' } = $props();
  const L = {
    fr: {
      open: 'durée de pose', start: 'ouverture', end: 'fermeture', film: 'le capteur, une fois la pose finie', ball: 'la bille',
      expose: "La bille monte pendant la pose. Là où elle n'est passée qu'une partie du temps, le {{ciel:capteur}} a reçu un peu de sa lumière et un peu de celle du fond.",
      time: 'instant', ray: 'rayons du pixel', hit: 'voit la bille', miss: 'voit le fond', share: 'samples qui voient la bille',
      instant: "Seize samples du même pixel, donc la même visée, mais chacun à son instant. La couleur du pixel est la moyenne de ce qu'ils voient.",
    },
    en: {
      open: 'exposure', start: 'opening', end: 'closing', film: 'the sensor, once the exposure is over', ball: 'the ball',
      expose: 'The ball rises during the exposure. Where it was only present part of the time, the {{ciel:sensor}} received some of its light and some of the light of the background.',
      time: 'instant', ray: 'rays of the pixel', hit: 'sees the ball', miss: 'sees the background', share: 'samples that see the ball',
      instant: 'Sixteen samples of the same pixel, so the same aim, but each at its own instant. The colour of the pixel is the mean of what they see.',
    },
  };
  const tx = $derived(locale === 'fr' ? typoDeep(L.fr) : L.en);

  // La bille va de Y0 (instant 0) à Y1 (instant 1), sur la même verticale.
  const R = 34, Y0 = 196, Y1 = 74;
  const yAt = (t: number) => Y0 + (Y1 - Y0) * t;
  let shutter = $state(0.6);

  /** La part de la pose pendant laquelle un point (dx, y) du capteur est couvert par la bille. */
  function cover(dx: number, y: number, close: number): number {
    if (Math.abs(dx) >= R) return 0;
    const half = Math.sqrt(R * R - dx * dx);
    const a = (Y0 - (y + half)) / (Y0 - Y1), b = (Y0 - (y - half)) / (Y0 - Y1);
    if (close === 0) return a <= 0 && b >= 0 ? 1 : 0;
    return Math.max(0, Math.min(close, b) - Math.max(0, a)) / close;
  }
  const CELL = 8;
  const cells = Array.from({ length: 12 * 28 }, (_, k) => ({ c: k % 12, r: Math.floor(k / 12) }));

  // Seize instants tirés une fois pour toutes, un par tranche pour que le schéma reste lisible.
  const draws = [0.03, 0.62, 0.27, 0.91, 0.48, 0.14, 0.77, 0.35, 0.98, 0.55, 0.2, 0.84, 0.41, 0.09, 0.7, 0.31];
  const AIM = 118, BX = 420;
  let k = $state(4);
  const hits = draws.map((t) => Math.abs(yAt(t) - AIM) < R);
  const seen = hits.filter(Boolean).length;
  const by = $derived(yAt(draws[k]));
  const endX = $derived(hits[k] ? BX - Math.sqrt(R * R - (by - AIM) ** 2) : 620);
</script>

{#if mode === 'expose'}
  <Sketch height={270} caption={tx.expose}>
    {#each [0, 0.25, 0.5, 0.75, 1] as f (f)}<circle class="texte soft" class:ghost={f < 1} cx="150" cy={yAt(f * shutter)} r={R} />{/each}
    <circle class="violet fill" cx="150" cy={yAt(0)} r="4" /><circle class="violet fill" cx="150" cy={yAt(shutter)} r="4" />
    <line class="violet dash" x1="150" y1={yAt(0)} x2="150" y2={yAt(shutter)} />
    <text x="196" y={Y0 + 5}>{tx.start}</text>
    {#if shutter > 0.12}<text x="196" y={yAt(shutter) + 5}>{tx.end}</text>{/if}
    <text class="dim" x="150" y="256" text-anchor="middle">{tx.ball}</text>
    {#each cells as { c, r } (r * 12 + c)}
      {@const f = cover((c - 5.5) * CELL, 26 + (r + 0.5) * CELL, shutter)}
      <rect class="fill" x={430 + c * CELL} y={26 + r * CELL} width={CELL + 0.5} height={CELL + 0.5} style:fill="color-mix(in srgb, var(--or) {Math.round(f * 100)}%, var(--encre))" />
    {/each}
    <rect class="ciel" x="430" y="26" width={12 * CELL} height={28 * CELL} />
    <text class="ciel" x="478" y="18" text-anchor="middle">{tx.film}</text>
    {#snippet controls()}
      <label><span class="lbl">{tx.open}</span><input type="range" min="0" max="1" step="0.02" bind:value={shutter} aria-label={tx.open} /></label>
    {/snippet}
  </Sketch>
{:else}
  <Sketch height={270} caption={tx.instant}>
    <line class="violet dash" x1={BX} y1={Y0} x2={BX} y2={Y1} />
    <circle class="texte ghost" cx={BX} cy={Y0} r={R} /><circle class="texte ghost" cx={BX} cy={Y1} r={R} />
    <circle class="texte soft" cx={BX} cy={by} r={R} /><circle class="violet fill" cx={BX} cy={by} r="4" />
    <rect class="ciel" x="118" y={AIM - 9} width="5" height="18" />
    <line class="rouge thick" x1="40" y1={AIM} x2={endX} y2={AIM} />
    <circle class="or fill" cx="40" cy={AIM} r="6" />
    {#if hits[k]}<circle class="rose fill" cx={endX} cy={AIM} r="5" />{/if}
    <text class="code" x="40" y="40">{tx.time} {draws[k].toFixed(2)}{locale === 'fr' ? ' :' : ':'} {hits[k] ? tx.hit : tx.miss}</text>
    {#each hits as seesBall, s (s)}
      <rect class={seesBall ? 'or fill' : 'dim soft'} x={40 + s * 17} y="176" width="14" height="22" />
      {#if s === k}<rect class="rouge" x={38 + s * 17} y="173" width="18" height="28" />{/if}
    {/each}
    <text class="dim" x="40" y="222">{tx.share}{locale === 'fr' ? ' :' : ':'} {seen} / 16</text>
    {#snippet controls()}
      <label><span class="lbl">sample</span><input type="range" min="0" max="15" step="1" bind:value={k} aria-label="sample" /><span class="val">{k}</span></label>
    {/snippet}
  </Sketch>
{/if}
