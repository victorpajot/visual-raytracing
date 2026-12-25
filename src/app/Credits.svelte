<script lang="ts">
  /** Les crédits de l'accueil, repliés au départ : le projet, les livres cités comme leurs auteurs le demandent, les autres sources. */
  import type { Locale } from '../steps/types';
  import { planByVolume } from '../steps/plan';
  import { BOOKS, SERIES } from '../steps/book';
  import { typoDeep } from './typo';
  import { uiText } from './i18n.svelte';
  import { homeText } from './homeText';
  import Prose from './Prose.svelte';

  let { locale }: { locale: Locale } = $props();
  const tx = $derived(typoDeep(homeText[locale].credits));
  const citations = planByVolume.map((g) => BOOKS[g.volume]);
</script>

<details>
  <summary><strong>{tx.title}</strong><span>{tx.summary}</span></summary>
  <div class="body">
    <section>
      <h3>{tx.projectTitle}</h3>
      <Prose text={tx.project} />
    </section>
    <section>
      <h3>{tx.booksTitle}</h3>
      <Prose text={tx.books} />
      {#each citations as c (c.volume)}
        <p class="citation">
          <a href={SERIES.url} target="_blank" rel="noopener">{SERIES.title}</a>{uiText(locale, 'colon')}
          <a href={c.url} target="_blank" rel="noopener"><cite>{c.title}</cite></a>,
          {c.authors}, {c.version} {tx.dated} {c.date}.
        </p>
      {/each}
    </section>
    <section>
      <h3>{tx.sourcesTitle}</h3>
      <ul>{#each tx.sources as s (s)}<li><Prose text={s} inline /></li>{/each}</ul>
    </section>
  </div>
</details>

<style>
  details { border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface); }
  summary { display: flex; align-items: baseline; gap: 12px; padding: 14px 18px; cursor: pointer; list-style: none; }
  summary::-webkit-details-marker { display: none; }
  summary::after { content: '▾'; margin-left: auto; color: var(--accent); }
  details[open] summary::after { content: '▴'; }
  summary:hover strong { color: var(--accent); }
  summary strong { font: 700 1.05rem/1.2 var(--font-display); }
  summary span { color: var(--text-dim); font-size: 0.88rem; }
  .body { padding: 2px 18px 18px; border-top: 1px solid var(--border); font-size: 0.95rem; color: var(--text-dim); overflow-wrap: anywhere; }
  h3 { margin: 18px 0 8px; font-size: 1rem; color: var(--text); }
  .body :global(p) { margin: 0 0 8px; max-width: 76ch; }
  .body a { color: var(--link); text-decoration: none; }
  .body a:hover { text-decoration: underline; }
  ul { margin: 0; padding-left: 1.1em; }
  li { margin: 0 0 6px; }
</style>
