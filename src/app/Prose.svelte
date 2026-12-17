<script lang="ts">
  /**
   * Texte d'étape : paragraphes séparés par une ligne vide, `code` entre accents graves,
   * liens au format [texte](https://…), **gras**, et les jetons de couleur {{or:œil}}, {{ciel:capteur}},
   * {{rouge:rayon}}, {{violet:centre}}, {{vert:rayon}}, {{orange:oc}}, {{rose:P}}, {{turquoise:n}}, {{lime:t}} (le code couleur des concepts,
   * le même que dans les schémas), aussi dans le gras.
   * {{lecon:id:texte}} : un lien vers une leçon (id d'étape), dans l'app.
   * {{livre:…}} (ou {{note:…}}, même rendu) : une note sur le livre, cachée derrière un astérisque cliquable pour alléger la lecture (Victor, PR 56).
   * {{terme:…}} : le mot que la leçon nomme (l'acné, Lambert…), surligné — les couleurs sont prises par les
   * variables, donc un terme se marque autrement (Victor, 2026-12-15).
   * {{flottants:…}} : un renvoi vers la page des nombres à virgule flottante, dès qu'une leçon parle d'arrondi.
   */
  /** `inline` : des <span> au lieu de <p> (légende de schéma, relevé), pour un texte d'un seul paragraphe. */
  import { typo } from './typo';
  import { route, navigate, routeUrl, FLOATS } from './router.svelte';

  let { text, inline = false }: { text: string; inline?: boolean } = $props();
  type Part =
    | { kind: 'text' | 'code'; text: string }
    | { kind: 'strong'; parts: Part[] }
    | { kind: 'color'; color: string; text: string }
    | { kind: 'note'; id: number; text: string }
    | { kind: 'term'; text: string }
    | { kind: 'page'; text: string }
    | { kind: 'lesson'; text: string; id: string }
    | { kind: 'link'; text: string; href: string };
  const INLINE = /`([^`]+)`|\[([^\]]+)\]\((https:\/\/[^)\s]+)\)|\*\*([^*]+)\*\*|\{\{(or|ciel|rouge|violet|vert|orange|rose|turquoise|lime):([^}]+)\}\}|\{\{(?:livre|note):([^}]+)\}\}|\{\{terme:([^}]+)\}\}|\{\{flottants:([^}]+)\}\}|\{\{lecon:([a-z0-9-]+):([^}]+)\}\}/g;

  // Notes dépliées (par numéro d'apparition dans le texte) ; tout est replié au départ.
  let openNotes = $state<Record<number, boolean>>({});
  let noteCount = 0;

  function parse(p: string): Part[] {
    const out: Part[] = [];
    let last = 0;
    for (const m of p.matchAll(INLINE)) {
      if (m.index > last) out.push({ kind: 'text', text: typo(p.slice(last, m.index)) });
      out.push(
        m[1] !== undefined
          ? { kind: 'code', text: m[1] }
          : m[4] !== undefined
            ? { kind: 'strong', parts: parse(m[4]) }
            : m[5] !== undefined
              ? { kind: 'color', color: m[5], text: typo(m[6]) }
              : m[7] !== undefined
                ? { kind: 'note', id: noteCount++, text: typo(m[7]) }
                : m[8] !== undefined
                  ? { kind: 'term', text: typo(m[8]) }
                  : m[9] !== undefined
                    ? { kind: 'page', text: typo(m[9]) }
                    : m[10] !== undefined
                      ? { kind: 'lesson', id: m[10], text: typo(m[11]) }
                      : { kind: 'link', text: typo(m[2]), href: m[3] },
      );
      last = m.index + m[0].length;
    }
    if (last < p.length) out.push({ kind: 'text', text: typo(p.slice(last)) });
    return out;
  }
  const paragraphs = $derived.by(() => {
    noteCount = 0;
    return text.split(/\n\s*\n/).map(parse);
  });
</script>

{#snippet run(parts: Part[])}
  {#each parts as part, k (k)}{#if part.kind === 'code'}<code>{part.text}</code>{:else if part.kind === 'strong'}<strong>{@render run(part.parts)}</strong>{:else if part.kind === 'color'}<span class="k {part.color}">{part.text}</span>{:else if part.kind === 'note'}<span class="note"><span class="note-mark" role="button" tabindex="0" aria-label="Note" aria-expanded={!!openNotes[part.id]} onclick={() => (openNotes[part.id] = !openNotes[part.id])} onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openNotes[part.id] = !openNotes[part.id]; } }}>*</span>{#if openNotes[part.id]}<span class="note-text">{part.text}</span>{/if}</span>{:else if part.kind === 'term'}<span class="term">{part.text}</span>{:else if part.kind === 'page'}<a class="page" href={routeUrl(route.locale, FLOATS)} onclick={(e) => { e.preventDefault(); navigate({ stepId: FLOATS }); }}>{part.text}</a>{:else if part.kind === 'lesson'}<a class="page" href={routeUrl(route.locale, part.id)} onclick={(e) => { e.preventDefault(); navigate({ stepId: part.id }); }}>{part.text}</a>{:else if part.kind === 'link'}<a href={part.href} target="_blank" rel="noopener">{part.text}</a>{:else}{part.text}{/if}{/each}
{/snippet}

{#each paragraphs as parts, n (n)}
  {#if inline}<span>{@render run(parts)}</span>{:else}<p>{@render run(parts)}</p>{/if}
{/each}

<style>
  p { margin: 0 0 0.8em; line-height: 1.6; }
  strong { color: var(--text); }
  .k { font-weight: 600; }
  /* Le mot que la leçon nomme : surligné, puisque les couleurs désignent les variables. */
  .term { font-weight: 600; color: var(--text); background: color-mix(in srgb, var(--or) 18%, transparent); border-radius: 4px; padding: 0 4px; box-decoration-break: clone; }
  .k.or { color: var(--or); }
  .k.ciel { color: var(--ciel); }
  .k.rouge { color: var(--rouge-texte); }
  .k.violet { color: var(--violet); }
  .k.vert { color: var(--vert); }
  .k.orange { color: var(--orange); }
  .k.rose { color: var(--rose); }
  .k.turquoise { color: var(--turquoise); }
  .k.lime { color: var(--lime); }
  code { font-family: var(--font-mono); font-size: 0.88em; background: var(--surface-2); padding: 1px 5px; border-radius: 4px; color: var(--or); }
  /* Note sur le livre : un astérisque or, cliquable ; la note se déplie à la suite, en sourdine.
     Un span en ligne (pas un bouton inline-block) : l'astérisque reste collé au mot qui le précède, jamais seul en début de ligne. */
  .note-mark { display: inline; padding: 0 2px 0 1px; cursor: pointer; user-select: none; color: var(--or); font: 700 1.05em/1 var(--font-display); vertical-align: super; }
  .note-mark:hover, .note-mark[aria-expanded='true'] { color: var(--text); }
  .note-text { color: var(--text-dim); font-size: 0.92em; font-style: italic; margin-left: 2px; }
  .note-text::before { content: '(' ; }
  .note-text::after { content: ')' ; }
  /* Renvoi vers une page de l'app (les flottants) : un lien discret, souligné en pointillé. */
  .page { color: var(--link); text-decoration: underline; text-decoration-style: dotted; text-underline-offset: 3px; cursor: pointer; }
  .page:hover { text-decoration-style: solid; }
</style>
