<script lang="ts">
  /**
   * Leçon bonus OSL, onglet Coulisses : le tableau « du livre à la production » et les sources
   * (src/steps/oslNotes.ts). Le tableau s'empile sur téléphone : shader et closure sur une ligne,
   * l'équivalent de production dessous.
   */
  import type { Locale } from '../../steps/types';
  import { oslNotes } from '../../steps/oslNotes';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';

  let { locale }: { locale: Locale } = $props();
  const tx = $derived(typoDeep(oslNotes[locale]));
</script>

<div class="notes">
  <section>
    <h3>{tx.tableTitle}</h3>
    <table>
      <thead><tr>{#each tx.heads as h (h)}<th>{h}</th>{/each}</tr></thead>
      <tbody>
        {#each tx.rows as r (r.shader)}
          <tr><td class="sh">{r.shader}</td><td class="cl">{r.closure}</td><td class="what">{r.prod}</td></tr>
        {/each}
      </tbody>
    </table>
    <div class="note"><Prose text={tx.tableNote} /></div>
  </section>
  <section class="sources">
    <h3>{tx.sourcesTitle}</h3>
    <ol>
      {#each tx.sources as src, i (i)}
        <li><Prose text={src} /></li>
      {/each}
    </ol>
  </section>
</div>

<style>
  .notes { display: flex; flex-direction: column; gap: 32px; max-width: 72ch; }
  section { display: flex; flex-direction: column; gap: 12px; }
  h3 { margin: 0; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--or); text-align: center; padding: 9px 14px; border: 1px solid color-mix(in srgb, currentColor 60%, transparent); border-radius: 8px; background: color-mix(in srgb, currentColor 7%, var(--surface)); }
  table { border-collapse: collapse; width: 100%; font-size: 0.92rem; }
  th { text-align: left; padding: 6px 10px; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--pale); font-weight: 400; border-bottom: 1px solid var(--border); }
  td { padding: 7px 10px; border-bottom: 1px solid var(--border); vertical-align: top; }
  .sh { font-family: var(--font-mono); color: var(--ciel); white-space: nowrap; }
  .cl { font-family: var(--font-mono); color: var(--or); white-space: nowrap; }
  .what { color: var(--text-dim); }
  .note, .sources ol { color: var(--sourd); }
  .note :global(p), .sources :global(p) { margin: 0; }
  .sources ol { margin: 0; padding-left: 1.4em; display: flex; flex-direction: column; gap: 8px; font-size: 0.9rem; }
  .sources :global(a) { color: var(--link); }
  @media (max-width: 600px) {
    table, thead, tbody { display: block; }
    thead tr { display: grid; grid-template-columns: auto 1fr; }
    thead th:last-child { display: none; }
    tbody tr { display: grid; grid-template-columns: auto 1fr; border-bottom: 1px solid var(--border); }
    tbody td { border-bottom: none; }
    tbody td.what { grid-column: 1 / -1; padding-top: 0; }
    td, th { padding: 6px; }
  }
</style>
