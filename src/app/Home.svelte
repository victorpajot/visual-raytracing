<script lang="ts">
  /**
   * L'accueil (Victor, 2026-12-25) : une bannière, le bandeau des six onglets d'une leçon, quatre tuiles (les trois
   * livres et les annexes), les crédits repliés. Le sommaire de chaque livre a sa page (BookPage.svelte).
   * Les images viennent du moteur de l'app : scripts/home-images.mjs.
   */
  import type { Locale } from '../steps/types';
  import { BOOKS } from '../steps/book';
  import { planByVolume, planEntries } from '../steps/plan';
  import { typo, typoDeep } from './typo';
  import { uiText } from './i18n.svelte';
  import { homeText } from './homeText';
  import { APPENDIX_PAGES } from './appendix';
  import { APPENDIX, BOOK_PAGES, METHOD } from './router.svelte';
  import { TAB_KEYS, tabsOf } from './tabs';
  import { lastRead } from './lastRead.svelte';
  import Credits from './Credits.svelte';
  import PageLink from './PageLink.svelte';

  let { locale }: { locale: Locale } = $props();
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);
  const tx = $derived(typoDeep(homeText[locale]));
  const first = planEntries.find((e) => e.status === 'ready')?.step;
  /** La dernière étape ouverte : « Commencer » devient « Continuer » et y ramène (Victor, 2027-01-01). */
  const last = $derived(lastRead.page);
  /** Où mène « Continuer » : « Leçon 2, Cas pratiques » ; pour une leçon bonus, son titre à la place du numéro. */
  const lastWhere = $derived.by(() => {
    if (!last) return '';
    const n = planEntries.find((e) => e.step?.id === last.lesson.id)?.n;
    const where = `${n === undefined ? last.lesson.texts[locale].title : `${t('lessonWord')} ${n}`}, ${t(TAB_KEYS[last.tab])}`;
    return locale === 'fr' ? typo(where) : where;
  });
  /** Déjà au début du parcours : « Reprendre au début » ne mènerait nulle part ailleurs. */
  const atStart = $derived(!!last && !!first && last.lesson.id === first.id && last.tab === tabsOf(first)[0]);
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
      <h1>{tx.title}</h1>
      <p class="lead">{tx.lead}</p>
      <div class="actions">
        {#if last}
          <PageLink {locale} to={last.lesson.id} tab={last.tab} class="start">{tx.resume} →</PageLink>
        {:else if first}
          <PageLink {locale} to={first.id} class="start">{tx.start} →</PageLink>
        {/if}
      </div>
      {#if last}
        <p class="where"><span>{lastWhere}</span>{#if first && !atStart}<span class="dot" aria-hidden="true">·</span><PageLink {locale} to={first.id} class="restart">{tx.restart}</PageLink>{/if}</p>
      {/if}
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
  article { width: 100%; max-width: 1240px; margin: 0 auto; padding: 16px 20px 16px; display: flex; flex-direction: column; gap: 17px; }

  .banner { position: relative; flex: none; min-height: clamp(320px, 39vh, 460px); display: flex; align-items: center; border-radius: var(--radius-lg); overflow: hidden; background: var(--surface); }
  .banner img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 100% 60%; }
  /* Le voile d'encre sous le titre : l'image reste intacte à droite. */
  .banner::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, rgb(14 16 32 / 0.94) 0%, rgb(14 16 32 / 0.86) 38%, rgb(14 16 32 / 0) 68%); }
  .words { position: relative; z-index: 1; max-width: 560px; padding: 28px 36px; }
  h1 { margin: 0 0 14px; font-size: clamp(2rem, 4.4vw, 3.1rem); }
  .lead { margin: 0 0 22px; font-size: 1.05rem; }
  .words :global(.start) { display: inline-block; padding: 11px 20px; border-radius: var(--radius); background: var(--accent); color: var(--encre); font-weight: 700; text-decoration: none; }
  .words :global(.start:hover) { filter: brightness(1.08); }
  .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 12px; }
  .where { margin: 12px 0 0; color: var(--text-dim); font-size: 0.9rem; }
  .dot { margin: 0 8px; }
  .words :global(.restart) { color: var(--link); text-decoration: none; }
  .words :global(.restart:hover) { text-decoration: underline; }

  /* Entre deux filets, centré, comme une cimaise : la page respire, les images portent le reste. */
  article > :global(.method) { align-self: center; width: min(100%, 760px); display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 12px 8px; border: solid color-mix(in srgb, var(--ciel) 45%, transparent); border-width: 1px 0; color: var(--text); text-decoration: none; }
  .tabs { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 22px; }
  .tab { white-space: nowrap; font-size: 0.98rem; }
  .tab b { margin-right: 3px; color: var(--accent); font: 700 0.8rem/1 var(--font-mono); }
  .how { color: var(--link); font-size: 0.9rem; }
  article > :global(.method:hover .how) { text-decoration: underline; }

  /* Pas de cadre autour des tuiles : l'image, puis son nom centré dessous. */
  .tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; }
  .tiles :global(.tile) { display: flex; flex-direction: column; align-items: center; gap: 3px; color: var(--text); text-align: center; text-decoration: none; }
  .tiles img { display: block; width: 100%; height: auto; aspect-ratio: 1.65; object-fit: cover; margin-bottom: 8px; border-radius: var(--radius); outline: 2px solid transparent; outline-offset: 3px; transition: outline-color 0.15s; }
  .tiles :global(.tile:hover img) { outline-color: var(--accent); }
  .tiles :global(.tile:hover .name) { color: var(--accent); }
  .name { font: 700 1.3rem/1.2 var(--font-display); }
  .title { color: var(--text-dim); font-size: 0.9rem; line-height: 1.4; }
  .count { color: var(--accent); font: 0.78rem/1.4 var(--font-mono); }

  @media (max-width: 800px) {
    article { padding: 12px 12px 24px; gap: 18px; }
    /* Téléphone : l'image entière, puis le titre centré dessous. */
    .banner { display: block; overflow: visible; background: none; }
    .banner img { position: static; height: auto; aspect-ratio: 2.1; object-position: 88% 50%; border-radius: var(--radius-lg); }
    .banner::after { content: none; }
    .words { max-width: none; padding: 16px 6px 0; text-align: center; }
    .lead { margin-bottom: 16px; font-size: 0.98rem; }
    .actions { justify-content: center; }
    .tabs { gap: 4px 14px; }
    .tab { font-size: 0.9rem; }
    .tiles { grid-template-columns: repeat(2, 1fr); gap: 18px 12px; }
    .tiles img { aspect-ratio: 1.3; margin-bottom: 6px; }
    .title { font-size: 0.82rem; }
  }
</style>
