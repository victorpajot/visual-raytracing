<script lang="ts">
  /** « Comment lire une leçon » : les six onglets, avec pour chacun un exemple à ouvrir, puis les réglages et le code couleur. */
  import type { Locale } from '../steps/types';
  import { planEntries } from '../steps/plan';
  import { typoDeep } from './typo';
  import { uiText } from './i18n.svelte';
  import { homeText } from './homeText';
  import { APPENDIX } from './router.svelte';
  import { TAB_KEYS, tabsOf } from './tabs';
  import Hub from './Hub.svelte';
  import PageLink from './PageLink.svelte';
  import Prose from './Prose.svelte';

  let { locale }: { locale: Locale } = $props();
  const tx = $derived(typoDeep(homeText[locale].method));
  /** La leçon qui sert d'exemple : la première qui a les six onglets. */
  const sample = planEntries.find((e) => e.step && tabsOf(e.step).length === 6);
</script>

<Hub {locale} title={uiText(locale, 'method')} lead={tx.lead} back={APPENDIX} backLabel={uiText(locale, 'appendix')}>
  <ol>
    {#each tx.tabs as [tab, text], i (tab)}
      <li>
        <span class="num">{i + 1}</span>
        <div>
          <strong>{uiText(locale, TAB_KEYS[tab])}</strong>
          <p>{text}</p>
          {#if sample?.step}<PageLink {locale} to={sample.step.id} {tab} class="example">{tx.example} {sample.n}, {uiText(locale, TAB_KEYS[tab])} →</PageLink>{/if}
        </div>
      </li>
    {/each}
  </ol>
  <h2>{tx.settingsTitle}</h2>
  <p>{tx.settings}</p>
  <h2>{tx.colorsTitle}</h2>
  <p>{tx.colors}</p>
  <ul>{#each tx.colorList as c (c)}<li><Prose text={c} inline /></li>{/each}</ul>
</Hub>

<style>
  ol { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
  ol li { display: flex; gap: 14px; padding: 14px 16px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface); }
  .num { min-width: 1.1em; color: var(--accent); font: 700 1.4rem/1.1 var(--font-display); }
  strong { font: 700 1.05rem/1.3 var(--font-display); }
  p { margin: 4px 0 8px; max-width: 68ch; color: var(--text-dim); font-size: 0.95rem; }
  ol :global(.example) { color: var(--link); font-size: 0.88rem; text-decoration: none; }
  ol :global(.example:hover) { text-decoration: underline; }
  h2 { margin: 32px 0 6px; font-size: 1.25rem; }
  ul { list-style: none; margin: 12px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
  ul li { padding: 5px 12px; border: 1px solid var(--border); border-radius: 999px; background: var(--surface); font-size: 0.9rem; }
  @media (max-width: 800px) { ol { grid-template-columns: 1fr; gap: 10px; } }
</style>
