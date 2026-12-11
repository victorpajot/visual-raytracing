<script lang="ts">
  /**
   * Texte d'étape : paragraphes séparés par une ligne vide, `code` entre accents graves,
   * liens au format [texte](https://…), **gras**.
   */
  let { text }: { text: string } = $props();
  type Part = { kind: 'text' | 'code' | 'strong'; text: string } | { kind: 'link'; text: string; href: string };
  const INLINE = /`([^`]+)`|\[([^\]]+)\]\((https:\/\/[^)\s]+)\)|\*\*([^*]+)\*\*/g;

  function parse(p: string): Part[] {
    const out: Part[] = [];
    let last = 0;
    for (const m of p.matchAll(INLINE)) {
      if (m.index > last) out.push({ kind: 'text', text: p.slice(last, m.index) });
      out.push(
        m[1] !== undefined ? { kind: 'code', text: m[1] } : m[4] !== undefined ? { kind: 'strong', text: m[4] } : { kind: 'link', text: m[2], href: m[3] },
      );
      last = m.index + m[0].length;
    }
    if (last < p.length) out.push({ kind: 'text', text: p.slice(last) });
    return out;
  }
  const paragraphs = $derived(text.split(/\n\s*\n/).map(parse));
</script>

{#each paragraphs as parts, n (n)}
  <p>{#each parts as part, k (k)}{#if part.kind === 'code'}<code>{part.text}</code>{:else if part.kind === 'strong'}<strong>{part.text}</strong>{:else if part.kind === 'link'}<a href={part.href} target="_blank" rel="noopener">{part.text}</a>{:else}{part.text}{/if}{/each}</p>
{/each}

<style>
  p { margin: 0 0 0.8em; line-height: 1.6; }
  strong { color: var(--text); }
  code { font-family: var(--font-mono); font-size: 0.88em; background: var(--surface-2); padding: 1px 5px; border-radius: 4px; color: var(--or); }
</style>
