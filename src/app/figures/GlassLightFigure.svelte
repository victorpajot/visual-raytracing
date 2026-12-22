<script lang="ts">
  /**
   * Étape 9, idée 1 : ce que fait la lumière sous la surface de trois matières, vues en coupe. Mate : elle
   * est déviée de grain en grain et ressort n'importe où. Métal : renvoyée dès la surface. Verre : pas de
   * grains, pas d'électrons libres, elle traverse. Schéma fixe, profondeurs non à l'échelle ; les angles
   * dans le verre sont ceux de Snell (indice 1.5).
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import type { Locale } from '../../steps/types';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: {
      names: ['matière mate', 'métal', 'verre'],
      notes: ['déviée, puis ressort', 'renvoyée aussitôt', 'traverse'],
      caption: "Vue en coupe, profondeurs non à l'échelle. La même lumière arrive sur trois matières. Dans le verre, rien ne l'arrête : elle change seulement de direction en entrant, puis en sortant, et une petite part {{orange:se reflète}} à la surface.",
    },
    en: {
      names: ['matte material', 'metal', 'glass'],
      notes: ['deflected, then out', 'sent back at once', 'goes through'],
      caption: 'Cross-section, depths not to scale. The same light reaches three materials. In glass nothing stops it: it only changes direction on the way in, then on the way out, and a small share is {{orange:reflected}} at the surface.',
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  const CX = [110, 320, 530], HALF = 92, Y = 110, D = 86;
  const TH = (40 * Math.PI) / 180;
  const s1 = Math.sin(TH), c1 = Math.cos(TH);
  const s2 = s1 / 1.5, c2 = Math.sqrt(1 - s2 * s2);
  /** Un trajet type dans la matière mate, de grain en grain, relatif au point d'entrée (y vers le bas). */
  const WALK: [number, number][] = [[0, 0], [11, 24], [-13, 38], [9, 58], [33, 44], [24, 17], [42, 0]];
  const GRAINS: [number, number][] = [[-70, 20], [-46, 50], [-74, 62], [-30, 18], [62, 22], [70, 56], [44, 68], [-20, 70], [-52, 30]];
  const walk = WALK.map(([x, y]) => `${CX[0] + x},${Y + y}`).join(' ');
  const inX = 88 * s1, inY = 88 * c1;
  const outX = (D * s2) / c2;
</script>

<figure>
  <svg viewBox="0 0 640 262" role="img" aria-label={plainText(tx.caption)}>
    <defs>
      <marker id="glf-in" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--texte)" /></marker>
      <marker id="glf-out" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--orange)" /></marker>
    </defs>
    {#each CX as cx, m (m)}
      <text class="title" x={cx} y="18" text-anchor="middle">{tx.names[m]}</text>
      <rect class="matter m{m}" x={cx - HALF} y={Y} width={2 * HALF} height={D} />
      <line class="surface" x1={cx - HALF} y1={Y} x2={cx + HALF} y2={Y} />
      {#if m === 0}
        {#each [...GRAINS, ...WALK.slice(1, -1)] as [x, y], k (k)}<circle class="grain" cx={cx + x} cy={Y + y} r="4" />{/each}
        <polyline class="inside" points={walk} />
        <line class="out" x1={cx + 42} y1={Y} x2={cx + 74} y2={Y - 46} marker-end="url(#glf-out)" />
      {:else if m === 1}
        <line class="out big" x1={cx} y1={Y} x2={cx + inX} y2={Y - inY} marker-end="url(#glf-out)" />
      {:else}
        <line class="surface" x1={cx - HALF} y1={Y + D} x2={cx + HALF} y2={Y + D} />
        <line class="out faint" x1={cx} y1={Y} x2={cx + inX} y2={Y - inY} marker-end="url(#glf-out)" />
        <line class="through" x1={cx} y1={Y} x2={cx + outX} y2={Y + D} />
        <line class="through" x1={cx + outX} y1={Y + D} x2={cx + outX + 34 * s1} y2={Y + D + 34 * c1} marker-end="url(#glf-in)" />
      {/if}
      <line class="in" x1={cx - inX} y1={Y - inY} x2={cx} y2={Y} marker-end="url(#glf-in)" />
      <text class="note" x={cx - (m === 2 ? 30 : 0)} y="250" text-anchor="middle">{tx.notes[m]}</text>
    {/each}
  </svg>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 72ch; }
  svg { width: 100%; max-width: 640px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; }
  .matter { fill: color-mix(in srgb, var(--texte) 9%, transparent); }
  .matter.m1 { fill: color-mix(in srgb, var(--ciel) 14%, transparent); }
  .matter.m2 { fill: color-mix(in srgb, var(--turquoise) 9%, transparent); }
  .surface { stroke: var(--texte); stroke-width: 2; }
  .grain { fill: var(--pale); opacity: 0.5; }
  .inside { fill: none; stroke: var(--orange); stroke-width: 1.6; stroke-linejoin: round; }
  .out { stroke: var(--orange); stroke-width: 2.2; }
  .out.big { stroke-width: 3; }
  .out.faint { stroke-width: 1.4; opacity: 0.8; }
  .in, .through { stroke: var(--texte); stroke-width: 3; }
  text { font-family: var(--font); fill: var(--texte); font-size: 12.5px; }
  .title { fill: var(--sourd); }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) { text { font-size: 16px; } }
</style>
