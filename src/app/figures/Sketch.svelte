<script lang="ts">
  /**
   * Le cadre commun des schémas 2D du tome 2 : le dessin (640 de large), ses réglages, sa légende.
   * Une figure ne fournit que son contenu. Les classes : un trait = couleur (rouge, or, ciel, violet, vert,
   * lime, rose, turquoise, orange, pale, texte), `fill` pour un aplat, `soft` pour un aplat léger,
   * `dash` pour un pointillé, `ghost` pour un élément en retrait ; un texte prend la même couleur.
   */
  import type { Snippet } from 'svelte';
  import { plainText } from '../proseText';
  import Prose from '../Prose.svelte';

  let { height = 260, caption, children, controls, max = 640 }: { height?: number; caption: string; children: Snippet; controls?: Snippet; max?: number } = $props();
</script>

<figure style:max-width="{max}px">
  <svg viewBox="0 0 640 {height}" role="img" aria-label={plainText(caption)}>{@render children()}</svg>
  {#if controls}<div class="controls">{@render controls()}</div>{/if}
  <figcaption><Prose text={caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; }
  svg { width: 100%; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; }
  svg { --c: var(--texte); }
  svg :global(.rouge) { --c: var(--rouge); } svg :global(.or) { --c: var(--or); } svg :global(.ciel) { --c: var(--ciel); }
  svg :global(.violet) { --c: var(--violet); } svg :global(.vert) { --c: var(--vert); } svg :global(.lime) { --c: var(--lime); }
  svg :global(.rose) { --c: var(--rose); } svg :global(.turquoise) { --c: var(--turquoise); } svg :global(.orange) { --c: var(--orange); }
  svg :global(.pale) { --c: var(--pale); } svg :global(.texte) { --c: var(--texte); } svg :global(.dim) { --c: var(--sourd); }
  svg :global(:is(line, path, circle, rect, polygon, polyline, ellipse)) { stroke: var(--c); stroke-width: 2; fill: none; }
  svg :global(.thick) { stroke-width: 4; } svg :global(.thin) { stroke-width: 1; }
  svg :global(.fill) { fill: var(--c); stroke: none; }
  svg :global(.soft) { fill: color-mix(in srgb, var(--c) 18%, transparent); }
  svg :global(.dash) { stroke-dasharray: 6 5; } svg :global(.ghost) { opacity: 0.3; }
  svg :global(text) { font: 13px var(--font); fill: var(--c); stroke: var(--surface); stroke-width: 4px; paint-order: stroke; stroke-linejoin: round; }
  svg :global(text.code) { font: 600 12.5px var(--font-mono); }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 8px 0; }
  .controls :global(label) { flex: 1 1 100%; display: flex; align-items: center; gap: 10px; }
  .controls :global(input[type='range']) { flex: 1; min-width: 0; accent-color: var(--rouge); min-height: 32px; }
  .controls :global(.lbl) { color: var(--text-dim); font-size: 0.9rem; }
  .controls :global(.val) { font: 600 0.8rem var(--font-mono); min-width: 3.4em; text-align: right; }
  .controls :global(button) { font: inherit; font-size: 0.85rem; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  .controls :global(button.on) { background: var(--rouge); color: var(--encre); border-color: var(--rouge); font-weight: 700; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    svg :global(text) { font-size: 20px; } svg :global(text.code) { font-size: 17px; }
    .controls :global(button) { min-height: 44px; }
  }
</style>
