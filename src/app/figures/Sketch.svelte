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

  import type { Locale } from '../../steps/types';
  import VecFigure from './VecFigure.svelte';
  import type { VecScene } from './vecScene';

  let { height = 260, caption, children, controls, max = 640, space }: { height?: number; caption: string; children?: Snippet; controls?: Snippet; max?: number; /** Un schéma 3D à tourner, à la place du dessin. */ space?: { scene: VecScene; locale: Locale; id: string } } = $props();
</script>

<figure style:max-width="{max}px">
  {#if space}
    <VecFigure {...space} />
  {:else}
    <svg class="flat" viewBox="0 0 640 {height}" role="img" aria-label={plainText(caption)}>{@render children?.()}</svg>
  {/if}
  {#if controls}<div class="controls">{@render controls()}</div>{/if}
  <figcaption><Prose text={caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; }
  svg.flat { width: 100%; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; }
  svg.flat { --c: var(--texte); }
  svg.flat :global(.rouge) { --c: var(--rouge); } svg.flat :global(.or) { --c: var(--or); } svg.flat :global(.ciel) { --c: var(--ciel); }
  svg.flat :global(.violet) { --c: var(--violet); } svg.flat :global(.vert) { --c: var(--vert); } svg.flat :global(.lime) { --c: var(--lime); }
  svg.flat :global(.rose) { --c: var(--rose); } svg.flat :global(.turquoise) { --c: var(--turquoise); } svg.flat :global(.orange) { --c: var(--orange); }
  svg.flat :global(.pale) { --c: var(--pale); } svg.flat :global(.texte) { --c: var(--texte); } svg.flat :global(.dim) { --c: var(--sourd); }
  svg.flat :global(:is(line, path, circle, rect, polygon, polyline, ellipse)) { stroke: var(--c); stroke-width: 2; fill: none; }
  svg.flat :global(.thick) { stroke-width: 4; } svg.flat :global(.thin) { stroke-width: 1; }
  svg.flat :global(.fill) { fill: var(--c); stroke: none; }
  svg.flat :global(.soft) { fill: color-mix(in srgb, var(--c) 18%, transparent); }
  svg.flat :global(.dash) { stroke-dasharray: 6 5; } svg.flat :global(.ghost) { opacity: 0.3; }
  svg.flat :global(text) { font: 13px var(--font); fill: var(--c); stroke: var(--surface); stroke-width: 4px; paint-order: stroke; stroke-linejoin: round; }
  svg.flat :global(text.code) { font: 600 12.5px var(--font-mono); }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 8px 0; }
  .controls :global(label) { flex: 1 1 100%; display: flex; align-items: center; gap: 10px; }
  .controls :global(input[type='range']) { flex: 1; min-width: 0; accent-color: var(--rouge); min-height: 32px; }
  .controls :global(.lbl) { color: var(--text-dim); font-size: 0.9rem; }
  .controls :global(.val) { font: 600 0.8rem var(--font-mono); min-width: 3.4em; text-align: right; }
  .controls :global(button) { font: inherit; font-size: 0.85rem; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  .controls :global(button.on) { background: var(--rouge); color: var(--encre); border-color: var(--rouge); font-weight: 700; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    svg.flat :global(text) { font-size: 20px; } svg.flat :global(text.code) { font-size: 17px; }
    .controls :global(button) { min-height: 44px; }
  }
</style>
