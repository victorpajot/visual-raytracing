<svelte:options namespace="svg" />

<script lang="ts">
  /**
   * Étiquette SVG écrite avec les jetons de couleur des textes : chaque {{couleur:…}} devient
   * un tspan de cette couleur, le reste garde la couleur du <text> parent.
   * À utiliser à l'intérieur d'un <text>.
   */
  import { colorParts } from '../proseText';

  let { text }: { text: string } = $props();
  const parts = $derived(colorParts(text));
</script>

{#each parts as part, k (k)}{#if part.color}<tspan class="k {part.color}">{part.text}</tspan>{:else}{part.text}{/if}{/each}

<style>
  .k { font-weight: 700; }
  .k.or { fill: var(--or); }
  .k.ciel { fill: var(--ciel); }
  .k.rouge { fill: var(--rouge-texte); }
  .k.violet { fill: var(--violet); }
  .k.vert { fill: var(--vert); }
  .k.orange { fill: var(--orange); }
  .k.rose { fill: var(--rose); }
  .k.turquoise { fill: var(--turquoise); }
  .k.lime { fill: var(--lime); }
</style>
