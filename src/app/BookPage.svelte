<script lang="ts">
  /** La page d'un livre : son sommaire, une leçon par ligne, et les autres livres en bas (Victor, 2026-12-25). */
  import type { Locale } from '../steps/types';
  import { BOOKS, type Volume } from '../steps/book';
  import { planByVolume, type PlanEntry } from '../steps/plan';
  import { typo, typoDeep } from './typo';
  import { uiText } from './i18n.svelte';
  import { homeText } from './homeText';
  import { BOOK_PAGES } from './router.svelte';
  import Hub from './Hub.svelte';
  import PageLink from './PageLink.svelte';

  let { locale, volume }: { locale: Locale; volume: Volume } = $props();
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);
  const tx = $derived(typoDeep(homeText[locale]));
  const entries = $derived(planByVolume.find((g) => g.volume === volume)?.entries ?? []);
  const others = $derived(planByVolume.map((g) => g.volume).filter((v) => v !== volume));
  const title = (e: PlanEntry) => typo(e.status === 'ready' && e.step ? e.step.texts[locale].title : e.title[locale]);
</script>

{#snippet card(e: PlanEntry)}
  <span class="num">{e.n}</span>
  <span class="body">
    <span class="title">{title(e)}{#if e.status !== 'ready'}<em class="badge {e.status}">{t(e.status === 'preview' ? 'previewBadge' : 'soon')}</em>{/if}</span>
    <span class="teaser">{typo(e.teaser[locale])}</span>
    <span class="meta">{tx.chapters} {e.chapters}</span>
  </span>
{/snippet}

<Hub {locale} kicker="{t('bookLabel')} {volume}" title={BOOKS[volume].title} lead={tx.books[volume]} image="/home/livre-{volume}.webp">
  <ol class="toc">
    {#each entries as e (e.order)}
      <li>
        {#if e.step}
          <PageLink {locale} to={e.step.id} class="card {e.status}">{@render card(e)}</PageLink>
        {:else}
          <div class="card soon" aria-disabled="true">{@render card(e)}</div>
        {/if}
      </li>
    {/each}
  </ol>
  <nav class="more">
    {#each others as v (v)}<PageLink {locale} to={BOOK_PAGES[v]} class="link">{t('bookLabel')} {v}</PageLink>{/each}
    <a class="link book" href={BOOKS[volume].url} target="_blank" rel="noopener">{tx.readBook} ↗</a>
  </nav>
</Hub>

<style>
  .toc { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
  .toc :global(.card) { display: flex; gap: 14px; height: 100%; padding: 14px 16px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface); color: var(--text); text-decoration: none; }
  .toc :global(a.card:hover) { border-color: var(--accent); background: var(--surface-2); }
  .num { font: 700 1.4rem/1.1 var(--font-display); color: var(--accent); min-width: 1.6em; }
  .card.soon { opacity: 0.5; }
  .card.soon .num { color: var(--text-dim); }
  .body { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .title { font: 700 1.02rem/1.3 var(--font-display); }
  .teaser { color: var(--text-dim); font-size: 0.9rem; }
  .meta { color: var(--pale); font: 0.75rem/1 var(--font-mono); margin-top: 2px; }
  .badge { margin-left: 8px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--border); font: 400 0.7rem/1.4 var(--font); color: var(--text-dim); vertical-align: middle; white-space: nowrap; }
  .badge.preview { border-color: var(--ciel); color: var(--ciel); }
  .more { display: flex; flex-wrap: wrap; gap: 10px 22px; margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--border); }
  .more :global(.link) { color: var(--link); text-decoration: none; }
  .more :global(.link:hover) { text-decoration: underline; }
  .more .book { margin-left: auto; }
  @media (max-width: 800px) {
    .toc { grid-template-columns: 1fr; gap: 10px; }
    .more .book { margin-left: 0; }
  }
</style>
