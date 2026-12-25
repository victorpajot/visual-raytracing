<script lang="ts">
  import { steps, findStep } from '../steps/registry';
  import { LOCALES } from '../steps/types';
  import { planByVolume } from '../steps/plan';
  import { floatsText } from '../steps/floats';
  import { route, navigate, routeUrl, cameFrom, volumeOf, HOME, OPERATIONS, FLOATS, OSL, APPENDIX, METHOD } from './router.svelte';
  import { uiText } from './i18n.svelte';
  import { backLabel as backLabelFor } from './back';
  import { tabsOf, TAB_KEYS, type Tab } from './tabs';
  import { lesson } from './ui.svelte';
  import { swipe } from './swipe';
  import Menu, { type MenuItem } from './Menu.svelte';
  import StepView from './StepView.svelte';
  import Home from './Home.svelte';
  import Operations from './Operations.svelte';
  import Floats from './Floats.svelte';
  import BookPage from './BookPage.svelte';
  import Appendix from './Appendix.svelte';
  import Method from './Method.svelte';
  import { BOOKS } from '../steps/book';

  const step = $derived(findStep(route.stepId));
  // Les pages hors parcours (opérations, flottants) : même en-tête qu'une leçon (menu Chapitre), sans menu Étape.
  const opsPage = $derived(route.stepId === OPERATIONS);
  const floatsPage = $derived(route.stepId === FLOATS);
  const extraPage = $derived(opsPage || floatsPage);
  // Les pages ouvertes depuis l'accueil (un livre, les annexes, la méthode) : même en-tête que l'accueil.
  const volume = $derived(volumeOf(route.stepId));
  // Une leçon bonus (OSL) n'est pas dans le parcours : index -1, ni précédente ni suivante.
  const index = $derived(step ? steps.indexOf(step) : -1);
  const t = (k: Parameters<typeof uiText>[1]) => uiText(route.locale, k);
  /** Le titre de la page hors parcours courante, dans le menu Chapitre. */
  const pageLabel = $derived(floatsPage ? t('floats') : t('operations'));
  let mainEl: HTMLElement;
  /** Leçon bonus : « ← Retour » ramène à la leçon d'où l'on vient (sinon l'accueil), comme les pages hors parcours. */
  const backLabel = $derived(backLabelFor(cameFrom.bonusFrom, route.locale));

  /** Change de leçon ; on arrive sur l'onglet demandé (le premier par défaut). */
  function goStep(stepId: string, tab: Tab = 'concept') {
    navigate({ stepId });
    lesson.tab = tab;
  }
  function goTab(tab: Tab) {
    lesson.tab = tab;
    mainEl?.scrollTo({ top: 0 });
  }
  function goHome(e: MouseEvent) {
    e.preventDefault();
    goStep(HOME);
  }

  // Les deux menus de l'en-tête : le chapitre (la leçon) et l'étape (l'onglet). Le menu Chapitre finit par la page des opérations.
  const tabs = $derived(step ? tabsOf(step) : []);
  const chapterItems = $derived<MenuItem[]>([
    { id: HOME, label: `⌂ ${t('home')}` },
    ...planByVolume.flatMap((g) => [
      { id: `volume-${g.volume}`, label: `${t('volume')} ${g.volume}`, heading: true },
      ...g.entries.map((e) => ({
        id: e.step?.id ?? `soon-${e.order}`,
        label: `${e.n}. ${e.status === 'ready' && e.step ? e.step.texts[route.locale].title : e.title[route.locale]}`,
        hint: e.status === 'preview' ? t('previewBadge') : e.status === 'soon' ? t('soon') : undefined,
        disabled: !e.step,
      })),
    ]),
    { id: 'extra', label: t('reference'), heading: true },
    { id: OPERATIONS, label: `∑ ${t('operations')}`, hint: t('opsHint') },
    { id: FLOATS, label: `≈ ${t('floats')}`, hint: t('floatsHint') },
    { id: OSL, label: `◐ ${t('osl')}`, hint: t('oslHint') },
  ]);
  const tabItems = $derived<MenuItem[]>(tabs.map((k, n) => ({ id: k, label: `${n + 1}. ${t(TAB_KEYS[k])}` })));
  const otherLocale = $derived(LOCALES.find((l) => l !== route.locale) ?? route.locale);

  // Balayage sur l'en-tête (téléphone) : onglet suivant / précédent, puis leçon suivante / précédente.
  function swipeBy(d: 1 | -1) {
    if (!step) return;
    const k = tabs.indexOf(lesson.tab) + d;
    if (k >= 0 && k < tabs.length) goTab(tabs[k]);
    else if (index < 0) return;
    else if (d > 0 && index < steps.length - 1) goStep(steps[index + 1].id);
    else if (d < 0 && index > 0) {
      const prev = steps[index - 1];
      goStep(prev.id, tabsOf(prev).at(-1));
    }
  }

  // La page défile dans <main> : nouvelle étape = retour en haut.
  $effect(() => {
    void route.stepId;
    mainEl?.scrollTo({ top: 0 });
  });

  $effect(() => {
    document.title = step
      ? `${step.texts[route.locale].title} — ${t('appTitle')}`
      : opsPage
        ? `${t('operationsTitle')} — ${t('appTitle')}`
        : floatsPage
          ? `${floatsText[route.locale].title} — ${t('appTitle')}`
          : volume
            ? `${BOOKS[volume].title} — ${t('appTitle')}`
            : route.stepId === APPENDIX || route.stepId === METHOD
              ? `${t(route.stepId === METHOD ? 'method' : 'appendix')} — ${t('appTitle')}`
              : t('appTitle');
  });
</script>

<div class="shell">
  {#if step || extraPage}
    <!-- En-tête d'une leçon : le chapitre et l'étape, cliquables ; rien d'autre. -->
    <header class="lesson" use:swipe={{ left: () => swipeBy(1), right: () => swipeBy(-1) }}>
      <a class="home" href={routeUrl(route.locale, HOME)} onclick={goHome} aria-label={t('home')} title={t('home')}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 11.5 L12 4 L21 11.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M5.5 10.2 V20 H10 V14.5 H14 V20 H18.5 V10.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" />
        </svg>
      </a>
      <div class="crumb chapter">
        <Menu kicker={t('chapterMenu')} label={step ? step.texts[route.locale].title : pageLabel} items={chapterItems} current={route.stepId} onpick={(id) => goStep(id)} />
      </div>
      {#if step}
        <span class="sep" aria-hidden="true">›</span>
        <div class="crumb tab">
          <Menu kicker={t('stepMenu')} label={t(TAB_KEYS[tabs.includes(lesson.tab) ? lesson.tab : 'concept'])} items={tabItems} current={lesson.tab} onpick={(id) => goTab(id as Tab)} align="right" />
        </div>
      {/if}
      <a class="signature" href="https://victorpajot.com/" aria-label={t('signatureLabel')}>Victor <b>Pajot</b></a>
      <button class="lang-one" onclick={() => navigate({ locale: otherLocale })} aria-label={otherLocale === 'fr' ? 'Français' : 'English'}>{otherLocale.toUpperCase()}</button>
    </header>
  {:else}
    <header>
      <a class="brand" href={routeUrl(route.locale, HOME)} onclick={goHome}>
        <svg class="logo" viewBox="0 0 32 32" aria-hidden="true">
          <circle cx="19" cy="19" r="9.5" fill="var(--or)" />
          <path d="M3 5 L19 19" stroke="var(--ciel)" stroke-width="2.4" stroke-linecap="round" />
          <circle cx="3.5" cy="5.5" r="2.2" fill="var(--ciel)" />
        </svg>
        <div class="titles">
          <strong>{t('appTitle')}</strong>
          <span class="tagline">{t('tagline')}</span>
        </div>
      </a>
      <a class="signature" href="https://victorpajot.com/" aria-label={t('signatureLabel')}>Victor <b>Pajot</b></a>
      <nav class="lang" aria-label="Langue / Language">
        {#each LOCALES as l (l)}
          <button class:active={route.locale === l} onclick={() => navigate({ locale: l })}>{l.toUpperCase()}</button>
        {/each}
      </nav>
    </header>
  {/if}

  <main bind:this={mainEl}>
    {#if step}
      {#key step.id}
        <StepView
          {step}
          locale={route.locale}
          onNextStep={index >= 0 && index < steps.length - 1 ? () => goStep(steps[index + 1].id) : undefined}
          onPrevStep={index > 0 ? () => goStep(steps[index - 1].id) : undefined}
          onBack={step.bonus ? () => goStep(cameFrom.bonusFrom ?? HOME) : undefined}
          backLabel={step.bonus ? backLabel : undefined}
          onTab={goTab}
        />
      {/key}
    {:else if opsPage}
      {#key route.locale}<Operations locale={route.locale} />{/key}
    {:else if floatsPage}
      {#key route.locale}<Floats locale={route.locale} />{/key}
    {:else if volume}
      <BookPage locale={route.locale} {volume} />
    {:else if route.stepId === APPENDIX}
      <Appendix locale={route.locale} />
    {:else if route.stepId === METHOD}
      <Method locale={route.locale} />
    {:else}
      <Home locale={route.locale} />
    {/if}
  </main>
</div>

<style>
  .shell { --header-h: 60px; display: flex; flex-direction: column; height: 100dvh; }
  /* L'en-tête fait partie du cadre, pas de la page : teinte pétrole (--cadre). */
  header { display: flex; align-items: center; gap: 12px; height: var(--header-h); padding: 0 16px; border-bottom: 1px solid var(--cadre-trait); background: var(--cadre); }
  .brand { display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; color: var(--text); text-decoration: none; }
  .brand:hover strong { color: var(--accent); }
  .logo { width: 30px; height: 30px; flex: none; }
  .titles { display: flex; flex-direction: column; min-width: 0; }
  .titles strong { font-family: var(--font-display); font-weight: 700; font-size: 1.05rem; letter-spacing: 0.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .signature { font: 700 0.8rem/1 var(--font-display); letter-spacing: 0.12em; text-transform: uppercase; color: var(--text); text-decoration: none; white-space: nowrap; }
  .signature b { color: var(--or); font-weight: inherit; }
  .signature:hover { color: var(--or); }
  .tagline { color: var(--text-dim); font-size: 0.8rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .lang { display: flex; gap: 4px; }
  header button { background: var(--cadre-2); border: 1px solid var(--cadre-trait); border-radius: var(--radius); padding: 6px 10px; cursor: pointer; }
  .lang button.active { border-color: var(--accent); color: var(--accent); }

  /* En-tête de leçon : logo, chapitre › étape, signature, langue. */
  header.lesson { gap: 6px; }
  .home { display: flex; align-items: center; justify-content: center; flex: none; width: 40px; height: 40px; margin-left: -8px; border-radius: var(--radius); color: var(--or); }
  .home svg { width: 24px; height: 24px; }
  .home:hover { background: var(--cadre-2); }
  .crumb { min-width: 0; }
  .crumb.chapter { flex: 1 1 auto; max-width: max-content; }
  .crumb.tab { flex: 1 1 auto; max-width: max-content; }
  .sep { color: var(--text-dim); font-size: 1.3rem; }
  header.lesson .signature { margin-left: auto; }
  .lang-one { font-weight: 600; }

  main { flex: 1; display: flex; flex-direction: column; min-width: 0; overflow-y: auto; }

  @media (max-width: 800px) {
    header { padding: 0 8px; }
    header .signature { display: none; }
    .home { width: 36px; height: 36px; margin-left: -4px; }
    .crumb.chapter, .crumb.tab { flex: 1 1 0; max-width: none; }
    .lang-one { margin-left: auto; padding: 6px 8px; }
  }
</style>
