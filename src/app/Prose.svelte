<script lang="ts">
  /** Texte d'étape : paragraphes séparés par une ligne vide, `code` entre accents graves. */
  let { text }: { text: string } = $props();
  const paragraphs = $derived(text.split(/\n\s*\n/).map((p) => p.split(/`([^`]+)`/)));
</script>

{#each paragraphs as parts, n (n)}
  <p>{#each parts as part, k (k)}{#if k % 2}<code>{part}</code>{:else}{part}{/if}{/each}</p>
{/each}

<style>
  p { margin: 0 0 0.8em; line-height: 1.6; }
  code { font-family: var(--font-mono); font-size: 0.88em; background: var(--surface-2); padding: 1px 5px; border-radius: 4px; color: var(--or); }
</style>
