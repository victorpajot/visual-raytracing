<script lang="ts">
  /** Chapitre 2 : l'image écrite comme un fichier texte PPM (P3). Une ligne par pixel. */
  import type { Scene } from '../../engine/scene';
  import { compileScene, traceSample } from '../../engine/cpu/tracer';
  import { toByte } from '../../engine/output';

  let { scene, selected }: { scene: Scene; selected: { i: number; j: number; width: number } | null } = $props();

  /** Au-delà, on tronque : le fichier complet ferait des dizaines de milliers de lignes. */
  const MAX_LINES = 400;

  const ppm = $derived.by(() => {
    const cs = compileScene(scene);
    const { imageWidth: w, imageHeight: h } = cs.camera;
    const gamma = scene.render.gamma ?? true;
    const sel = selected && selected.width === w ? selected.j * w + selected.i : -1;
    // On affiche autour du pixel sélectionné, sinon le début du fichier.
    const start = sel >= 0 ? Math.max(0, sel - Math.floor(MAX_LINES / 2)) : 0;
    const end = Math.min(w * h, start + MAX_LINES);
    const lines: { text: string; current: boolean }[] = [];
    for (let k = start; k < end; k++) {
      const c = traceSample(cs, k % w, Math.floor(k / w), 0).color;
      lines.push({ text: `${toByte(c.x, gamma)} ${toByte(c.y, gamma)} ${toByte(c.z, gamma)}`, current: k === sel });
    }
    return { header: `P3\n${w} ${h}\n255`, lines, skippedBefore: start, skippedAfter: w * h - end };
  });

  let current = $state<HTMLElement | null>(null);
  $effect(() => current?.scrollIntoView({ block: 'center' }));
</script>

<pre class="ppm"><span class="header">{ppm.header}</span>
{#if ppm.skippedBefore}<span class="skip">… {ppm.skippedBefore} lignes …</span>
{/if}{#each ppm.lines as l, n (n)}{#if l.current}<mark bind:this={current}>{l.text}</mark>{:else}{l.text}{/if}
{/each}{#if ppm.skippedAfter}<span class="skip">… {ppm.skippedAfter} lignes …</span>{/if}</pre>

<style>
  .ppm { margin: 0; height: 100%; overflow: auto; padding: 12px 16px; font-family: var(--font-mono); font-size: 0.8rem; line-height: 1.35; }
  .header { color: var(--accent); }
  .skip { color: var(--text-dim); font-style: italic; }
  mark { background: var(--accent); color: var(--encre); }
</style>
