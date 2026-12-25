<script lang="ts">
  /** Les annexes : les pages qu'on consulte hors du parcours des livres (Victor, 2026-12-25). */
  import type { Locale } from '../steps/types';
  import { typoDeep } from './typo';
  import { uiText } from './i18n.svelte';
  import { homeText } from './homeText';
  import { APPENDIX_PAGES } from './appendix';
  import Hub from './Hub.svelte';
  import PageLink from './PageLink.svelte';

  let { locale }: { locale: Locale } = $props();
  const tx = $derived(typoDeep(homeText[locale].appendix));
</script>

<Hub {locale} title={uiText(locale, 'appendix')} lead={tx.lead} image="/home/annexes.webp">
  <ul>
    {#each APPENDIX_PAGES as p (p.id)}
      <li>
        <PageLink {locale} to={p.id} class="card">
          <span class="symbol" aria-hidden="true">{p.symbol}</span>
          <span class="body"><strong>{uiText(locale, p.title)}</strong><span>{tx[p.text]}</span></span>
        </PageLink>
      </li>
    {/each}
  </ul>
</Hub>

<style>
  ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
  ul :global(.card) { display: flex; gap: 14px; height: 100%; padding: 16px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface); color: var(--text); text-decoration: none; }
  ul :global(.card:hover) { border-color: var(--accent); background: var(--surface-2); }
  .symbol { min-width: 1.4em; color: var(--accent); font: 700 1.4rem/1.1 var(--font-mono); }
  .body { display: flex; flex-direction: column; gap: 4px; }
  .body strong { font: 700 1.05rem/1.3 var(--font-display); }
  .body span { color: var(--text-dim); font-size: 0.9rem; }
  @media (max-width: 800px) { ul { grid-template-columns: 1fr; gap: 10px; } }
</style>
