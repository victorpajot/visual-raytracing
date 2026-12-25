<script lang="ts">
  /**
   * L'accueil (Victor, 2026-12-25) : une bannière, le bandeau des six onglets d'une leçon, quatre tuiles (les trois
   * livres et les annexes), les crédits repliés. Le sommaire de chaque livre a sa page (BookPage.svelte).
   * Les images viennent du moteur de l'app : scripts/home-images.mjs.
   */
  import type { Locale } from '../steps/types';
  import { BOOKS } from '../steps/book';
  import { planByVolume, planEntries } from '../steps/plan';
  import { typoDeep } from './typo';
  import { uiText } from './i18n.svelte';
  import { homeText } from './homeText';
  import { APPENDIX_PAGES } from './appendix';
  import { APPENDIX, BOOK_PAGES, METHOD } from './router.svelte';
  import { TAB_KEYS } from './tabs';
  import Credits from './Credits.svelte';
  import PageLink from './PageLink.svelte';

  let { locale }: { locale: Locale } = $props();
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);
  const tx = $derived(typoDeep(homeText[locale]));
  const first = planEntries.find((e) => e.status === 'ready')?.step;
  const tiles = $derived([
    ...planByVolume.map((g) => ({
      to: BOOK_PAGES[g.volume],
      name: `${t('bookLabel')} ${g.volume}`,
      title: BOOKS[g.volume].title,
      count: `${g.entries.length} ${tx.lessons}`,
    })),
    { to: APPENDIX, name: t('appendix'), title: tx.appendix.inside, count: `${APPENDIX_PAGES.length} ${tx.appendix.pages}` },
  ]);
</script>

<article>
  <section class="banner">
    <img src="/home/banniere.webp" alt="" width="1920" height="800" fetchpriority="high" />
    <div class="words">
      <p class="kicker">{tx.kicker}</p>
      <h1>{tx.title}</h1>
      <p class="lead">{tx.lead}</p>
      {#if first}<PageLink {locale} to={first.id} class="start">{tx.start} →</PageLink>{/if}
    </div>
  </section>

  <PageLink {locale} to={METHOD} class="method">
    <span class="tabs">{#each tx.method.tabs as [tab], i (tab)}<span class="tab"><b>{i + 1}</b> {t(TAB_KEYS[tab])}</span>{/each}</span>
    <span class="how">{tx.methodBand} →</span>
  </PageLink>

  <nav class="tiles" aria-label={t('contents')}>
    {#each tiles as tile (tile.to)}
      <PageLink {locale} to={tile.to} class="tile">
        <img src="/home/{tile.to}.webp" alt="" width="640" height="400" />
        <span class="name">{tile.name}</span>
        <span class="title">{tile.title}</span>
        <span class="count">{tile.count}</span>
      </PageLink>
    {/each}
  </nav>

  <Credits {locale} />
</article>

<style>
  article { width: 100%; max-width: 1240px; margin: 0 auto; padding: 20px 20px 32px; display: flex; flex-direction: column; gap: 16px; }

  .banner { position: relative; flex: none; min-height: clamp(320px, 40vh, 460px); display: flex; align-items: center; border-radius: var(--radius-lg); overflow: hidden; background: var(--surface); }
  .banner img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 100% 60%; }
  /* Le voile d'encre sous le titre : l'image reste intacte à droite. */
  .banner::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, rgb(14 16 32 / 0.94) 0%, rgb(14 16 32 / 0.86) 38%, rgb(14 16 32 / 0) 68%); }
  .words { position: relative; z-index: 1; max-width: 560px; padding: 28px 36px; }
  .kicker { margin: 0 0 12px; color: var(--accent); font: 700 0.78rem/1.3 var(--font-display); letter-spacing: 0.1em; text-transform: uppercase; }
  h1 { margin: 0 0 14px; font-size: clamp(2rem, 4.4vw, 3.1rem); }
  .lead { margin: 0 0 22px; font-size: 1.05rem; }
  .words :global(.start) { display: inline-block; padding: 11px 20px; border-radius: var(--radius); background: var(--accent); color: var(--encre); font-weight: 700; text-decoration: none; }
  .words :global(.start:hover) { filter: brightness(1.08); }

  article > :global(.method) { display: flex; align-items: center; justify-content: space-between; gap: 8px 20px; padding: 11px 18px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); color: var(--text); text-decoration: none; }
  article > :global(.method:hover) { border-color: var(--accent); }
  .tabs { display: flex; flex-wrap: wrap; gap: 4px 22px; }
  .tab { white-space: nowrap; font-size: 0.95rem; }
  .tab b { margin-right: 3px; color: var(--accent); font: 700 0.8rem/1 var(--font-mono); }
  .how { color: var(--link); font-size: 0.92rem; white-space: nowrap; }

  .tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
  .tiles :global(.tile) { display: flex; flex-direction: column; gap: 4px; padding-bottom: 14px; border: 1px solid var(--border); border-radius: var(--radius-lg); overflow: hidden; background: var(--surface); color: var(--text); text-decoration: none; }
  .tiles :global(.tile:hover) { border-color: var(--accent); background: var(--surface-2); }
  .tiles img { display: block; width: 100%; height: auto; aspect-ratio: 1.6; object-fit: cover; margin-bottom: 8px; }
  .tiles span { padding: 0 16px; }
  .name { font: 700 1.25rem/1.2 var(--font-display); }
  .title { color: var(--text-dim); font-size: 0.9rem; line-height: 1.4; }
  .count { margin-top: auto; padding-top: 4px !important; color: var(--accent); font: 0.78rem/1.2 var(--font-mono); }

  @media (max-width: 800px) {
    article { padding: 12px 12px 24px; gap: 12px; }
    /* Téléphone : l'image en haut, le titre dessous sur l'encre. */
    .banner { min-height: 0; align-items: flex-end; }
    .banner img { height: 58%; object-position: 88% 50%; }
    .banner::after { background: linear-gradient(180deg, rgb(14 16 32 / 0) 12%, rgb(14 16 32 / 0.9) 42%, var(--encre) 58%); }
    .words { padding: 128px 16px 18px; }
    .lead { margin-bottom: 16px; font-size: 0.98rem; }
    article > :global(.method) { flex-direction: column; align-items: flex-start; padding: 10px 14px; }
    .tabs { gap: 4px 14px; }
    .tab { font-size: 0.88rem; }
    .tiles { grid-template-columns: repeat(2, 1fr); gap: 10px; }
    .tiles span { padding: 0 12px; }
    .title { font-size: 0.82rem; }
  }
</style>
