<script lang="ts">
  /**
   * Leçon bonus OSL, idée 1 : un rayon touche la surface en P ; le moteur appelle le shader avec ce qu'il sait
   * du point (P, N, u v, I) et le shader répond par la description de la surface en ce point.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import { plainText } from '../proseText';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: {
      eye: 'œil', shader: 'shader', inLabel: 'reçoit du moteur', ins: ['P  position', 'N  normale', 'u, v  UV', 'I  direction du rayon'], outLabel: 'rend au moteur', out: ['Ci  la surface en ce point'],
      caption: "Le {{rouge:rayon}} touche la sphère en {{rose:P}} : le moteur appelle le shader avec ce qu'il sait de ce point, et le shader lui rend Ci.",
    },
    en: {
      eye: 'eye', shader: 'shader', inLabel: 'receives from the renderer', ins: ['P  position', 'N  normal', 'u, v  UV', 'I  ray direction'], outLabel: 'returns to the renderer', out: ['Ci  the surface at this point'],
      caption: 'The {{rouge:ray}} hits the sphere at {{rose:P}}: the renderer calls the shader with what it knows about that point, and the shader returns Ci.',
    },
  };
  const tx = $derived(typoDeep(L[locale]));
  const C = { x: 250, y: 128, r: 74 };
  const a = (-125 * Math.PI) / 180;
  const P = { x: C.x + C.r * Math.cos(a), y: C.y + C.r * Math.sin(a) };
  const N = { x: P.x + 52 * Math.cos(a), y: P.y + 52 * Math.sin(a) };
  const E = { x: 34, y: 170 };
</script>

<figure class="call">
  <div class="pair">
  <svg viewBox="0 0 360 240" role="img" aria-label={plainText(tx.caption)}>
    <defs>
      <marker id="call-n" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--turquoise)" /></marker>
      <marker id="call-r" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--rouge)" /></marker>
    </defs>
    <circle class="sphere" cx={C.x} cy={C.y} r={C.r} />
    <circle class="eye" cx={E.x} cy={E.y} r="7" />
    <text class="lbl or" x={E.x} y={E.y + 28} text-anchor="middle">{tx.eye}</text>
    <line class="ray" x1={E.x} y1={E.y} x2={P.x} y2={P.y} marker-end="url(#call-r)" />
    <line class="nrm" x1={P.x} y1={P.y} x2={N.x} y2={N.y} marker-end="url(#call-n)" />
    <text class="lbl turquoise" x={N.x - 6} y={N.y - 8} text-anchor="end">N</text>
    <circle class="p" cx={P.x} cy={P.y} r="6" />
    <text class="lbl rose" x={P.x + 12} y={P.y - 4}>P</text>
  </svg>
  <div class="box">
    <p class="title">{tx.shader}</p>
    <p class="sec">{tx.inLabel}</p>
    <ul>{#each tx.ins as l, k (k)}<li><code>{l.split('  ')[0]}</code> {l.split('  ')[1]}</li>{/each}</ul>
    <p class="sec">{tx.outLabel}</p>
    <ul class="out">{#each tx.out as l, k (k)}<li><code>{l.split('  ')[0]}</code> {l.split('  ')[1]}</li>{/each}</ul>
  </div>
  </div>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  .call { margin: 0; max-width: 680px; }
  svg { width: 100%; height: auto; display: block; }
  .sphere { fill: color-mix(in srgb, var(--ciel) 12%, var(--surface)); stroke: var(--border); stroke-width: 1.5; }
  .eye { fill: var(--or); }
  .ray { stroke: var(--rouge); stroke-width: 2.5; }
  .nrm { stroke: var(--turquoise); stroke-width: 2.5; }
  .p { fill: var(--rose); }
  .pair { display: flex; align-items: center; gap: 4px; }
  .pair svg { flex: 1 1 56%; min-width: 0; }
  .box { flex: 1 1 44%; padding: 12px 14px; border-radius: 10px; background: var(--surface-2); border: 1px solid color-mix(in srgb, var(--or) 60%, transparent); }
  .box p { margin: 0; }
  .title { font: 700 1rem var(--font-mono); color: var(--or); }
  ul { list-style: none; margin: 4px 0; padding: 0; display: flex; flex-direction: column; gap: 4px; font-size: 0.88rem; color: var(--sourd); }
  ul code { font: 600 0.85rem var(--font-mono); color: var(--text); margin-right: 6px; }
  .sec { margin-top: 8px !important; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.07em; color: var(--pale); }
  ul.out code { color: var(--rouge-texte); }
  .lbl { font: 700 16px var(--font-display); }
  .or { fill: var(--or); }
  .rose { fill: var(--rose); }
  .turquoise { fill: var(--turquoise); }
  figcaption { margin-top: 4px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 600px) {
    .pair { flex-direction: column; align-items: stretch; }
    .pair svg { max-width: 300px; align-self: center; }
    .lbl { font-size: 20px; }
  }
</style>
