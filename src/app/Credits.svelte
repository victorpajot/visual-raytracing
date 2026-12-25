<script lang="ts">
  /** Les crédits de l'accueil, repliés au départ : une fiche, avec d'abord les livres (titre, auteurs, version et liens, comme leurs auteurs le demandent). */
  import type { Locale } from '../steps/types';
  import { planByVolume } from '../steps/plan';
  import { BOOKS, SERIES } from '../steps/book';
  import { typoDeep } from './typo';
  import { homeText } from './homeText';
  import Prose from './Prose.svelte';

  let { locale }: { locale: Locale } = $props();
  const tx = $derived(typoDeep(homeText[locale].credits));
  const books = planByVolume.map((g) => BOOKS[g.volume]);
</script>

<details>
  <summary>{tx.title}</summary>
  <dl>
    <dt>{tx.books}</dt>
    <dd>
      <p><a href={SERIES.url} target="_blank" rel="noopener">{SERIES.title}</a></p>
      <p>{tx.authors}</p>
      <ul>
        {#each books as b (b.volume)}
          <li><a href={b.url} target="_blank" rel="noopener"><cite>{b.title}</cite></a> <span class="version">{b.version}, {b.date}</span></li>
        {/each}
      </ul>
    </dd>
    {#each tx.rows as [name, lines] (name)}
      <dt>{name}</dt>
      <dd>{#each lines as l (l)}<Prose text={l} />{/each}</dd>
    {/each}
  </dl>
</details>

<style>
  details { border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface); }
  summary { display: flex; align-items: baseline; padding: 14px 18px; cursor: pointer; list-style: none; font: 700 1.05rem/1.2 var(--font-display); }
  summary::-webkit-details-marker { display: none; }
  summary::after { content: '▾'; margin-left: auto; color: var(--accent); }
  details[open] summary::after { content: '▴'; }
  summary:hover { color: var(--accent); }
  dl { display: grid; grid-template-columns: 9rem 1fr; gap: 14px 20px; margin: 0; padding: 16px 18px 18px; border-top: 1px solid var(--border); font-size: 0.95rem; overflow-wrap: anywhere; }
  dt { color: var(--pale); font-size: 0.78rem; line-height: 1.9; letter-spacing: 0.06em; text-transform: uppercase; }
  dd { margin: 0; min-width: 0; }
  dd :global(p) { margin: 0 0 2px; }
  a { color: var(--link); text-underline-offset: 3px; }
  ul { list-style: none; margin: 4px 0 0; padding: 0; }
  .version { color: var(--text-dim); font: 0.8rem var(--font-mono); white-space: nowrap; }
  @media (max-width: 800px) { dl { grid-template-columns: 1fr; gap: 2px; } dd { margin-bottom: 12px; } }
</style>
