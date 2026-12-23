<script lang="ts">
  /**
   * Étape 4, idée 2 : pour voir une normale, on la peint. La sphère rendue avec la passe de
   * normales (calculée ici même, pixel par pixel : couleur = (n + 1) / 2), et trois normales
   * repères avec leur couleur : vers la droite (x), vers le haut (y), vers toi (z).
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import type { Locale } from '../../steps/types';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: {
      right: 'vers la droite', up: 'vers le haut', you: 'vers toi',
      caption: 'La sphère peinte avec ses {{turquoise:normales}} : {{turquoise:n}} = [1, 0, 0] (vers la droite) donne [1, 0.5, 0.5], rose ; [0, 1, 0] (vers le haut) donne [0.5, 1, 0.5], vert clair ; [0, 0, 1] (vers toi) donne [0.5, 0.5, 1], bleu clair.',
    },
    en: {
      right: 'to the right', up: 'up', you: 'towards you',
      caption: 'The sphere painted with its {{turquoise:normals}}: {{turquoise:n}} = [1, 0, 0] (to the right) gives [1, 0.5, 0.5], pink; [0, 1, 0] (up) gives [0.5, 1, 0.5], light green; [0, 0, 1] (towards you) gives [0.5, 0.5, 1], light blue.',
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  // La passe de normales d'une sphère vue de face, en projection orthographique : pour un pixel
  // (u, v) du disque, n = (u, v, √(1 − u² − v²)), couleur = (n + 1) / 2.
  const SIZE = 128;
  let href = $state('');
  $effect(() => {
    const cv = document.createElement('canvas');
    cv.width = SIZE;
    cv.height = SIZE;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(SIZE, SIZE);
    for (let py = 0; py < SIZE; py++) {
      for (let px = 0; px < SIZE; px++) {
        const u = ((px + 0.5) / SIZE) * 2 - 1;
        const v = 1 - ((py + 0.5) / SIZE) * 2;
        const rr = u * u + v * v;
        const o = (py * SIZE + px) * 4;
        if (rr > 1) continue;
        const w = Math.sqrt(1 - rr);
        img.data[o] = Math.round(255 * (u + 1) / 2);
        img.data[o + 1] = Math.round(255 * (v + 1) / 2);
        img.data[o + 2] = Math.round(255 * (w + 1) / 2);
        img.data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    href = cv.toDataURL();
  });

  const C = { x: 108, y: 128 };
  const R = 90;
  const legend = $derived([
    { k: 'right', n: '[1, 0, 0]', c: '[1, 0.5, 0.5]', css: 'rgb(255,128,128)' },
    { k: 'up', n: '[0, 1, 0]', c: '[0.5, 1, 0.5]', css: 'rgb(128,255,128)' },
    { k: 'you', n: '[0, 0, 1]', c: '[0.5, 0.5, 1]', css: 'rgb(128,128,255)' },
  ] as const);
</script>

<figure>
  <svg viewBox="0 0 400 256" role="img" aria-label={plainText(tx.caption)}>
    <defs>
      <marker id="npf-r" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="rgb(255,128,128)" /></marker>
      <marker id="npf-g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="rgb(128,255,128)" /></marker>
    </defs>
    {#if href}<image {href} x={C.x - R} y={C.y - R} width={R * 2} height={R * 2} />{/if}
    <circle cx={C.x} cy={C.y} r={R} class="rim" />
    <!-- vers la droite : x -->
    <line x1={C.x + R} y1={C.y} x2={C.x + R + 34} y2={C.y} class="arrow" style:stroke="rgb(255,128,128)" marker-end="url(#npf-r)" />
    <!-- vers le haut : y -->
    <line x1={C.x} y1={C.y - R} x2={C.x} y2={C.y - R - 30} class="arrow" style:stroke="rgb(128,255,128)" marker-end="url(#npf-g)" />
    <!-- vers toi : z, une flèche vue de face (un point dans un cercle) -->
    <circle cx={C.x} cy={C.y} r="10" class="toyou" />
    <circle cx={C.x} cy={C.y} r="3.5" class="toyou-dot" />

    {#each legend as l, i (l.k)}
      {@const y = 70 + i * 50}
      <rect x="246" y={y - 14} width="20" height="20" rx="4" style:fill={l.css} class="sw" />
      <text x="273" y={y - 1} class="label">{tx[l.k]}</text>
      <text x="273" y={y + 15} class="code">n = {l.n}</text>
      <text x="273" y={y + 29} class="code dim">→ {l.c}</text>
    {/each}
  </svg>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 72ch; }
  svg { width: 100%; max-width: 420px; height: auto; display: block; }
  .rim { fill: none; stroke: var(--texte); stroke-width: 1.5; opacity: 0.6; }
  .arrow { stroke-width: 4; stroke-linecap: round; }
  .toyou { fill: none; stroke: var(--encre); stroke-width: 3; }
  .toyou-dot { fill: var(--encre); }
  .sw { stroke: var(--border); }
  text { font-family: var(--font); font-size: 13px; fill: var(--text); }
  .label { font-size: 14px; font-weight: 700; }
  .code { font-family: var(--font-mono); font-size: 11.5px; }
  .dim { fill: var(--text-dim); }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    text { font-size: 15px; }
    .label { font-size: 16px; }
    .code { font-size: 13px; }
  }
</style>
