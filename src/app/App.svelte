<script lang="ts">
  import { steps, findStep } from '../steps/registry';
  import { LOCALES } from '../steps/types';
  import { planEntries } from '../steps/plan';
  import { route, navigate, routeUrl, HOME } from './router.svelte';
  import { uiText } from './i18n.svelte';
  import StepView from './StepView.svelte';
  import Home from './Home.svelte';

  const step = $derived(findStep(route.stepId));
  const index = $derived(step ? steps.indexOf(step) : -1);

  function go(e: MouseEvent, stepId: string) {
    e.preventDefault();
    navigate({ stepId });
    tocOpen = false;
  }
  const t = (k: Parameters<typeof uiText>[1]) => uiText(route.locale, k);
  let tocOpen = $state(false);
  let mainEl: HTMLElement;

  // La page défile dans <main> : nouvelle étape = retour en haut.
  $effect(() => {
    void route.stepId;
    mainEl?.scrollTo({ top: 0 });
  });

  $effect(() => {
    document.title = step ? `${step.texts[route.locale].title} — ${t('appTitle')}` : t('appTitle');
  });
</script>

<div class="shell">
  <header>
    <button class="toc-btn" onclick={() => (tocOpen = !tocOpen)} aria-expanded={tocOpen}>☰ <span>{t('contents')}</span></button>
    <a class="brand" href={routeUrl(route.locale, HOME)} onclick={(e) => go(e, HOME)}>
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

  <div class="body">
    <aside class:open={tocOpen}>
      <ol>
        <li>
          <a href={routeUrl(route.locale, HOME)} class:current={!step} onclick={(e) => go(e, HOME)}>
            <span class="num">⌂</span>
            {t('home')}
          </a>
        </li>
        {#each planEntries as e (e.order)}
          <li>
            {#if e.step}
              {@const s = e.step}
              <a href={routeUrl(route.locale, s.id)} class:current={s.id === step?.id} onclick={(ev) => go(ev, s.id)}>
                <span class="num">{e.n}</span>
                <span>
                  {e.status === 'ready' ? s.texts[route.locale].title : e.title[route.locale]}
                  {#if e.status === 'preview'}<em>({t('previewBadge')})</em>{/if}
                </span>
              </a>
            {:else}
              <span class="soon" aria-disabled="true">
                <span class="num">{e.n}</span>
                <span>{e.title[route.locale]} <em>({t('soon')})</em></span>
              </span>
            {/if}
          </li>
        {/each}
      </ol>
      <a class="signature aside-signature" href="https://victorpajot.com/">Victor <b>Pajot</b></a>
    </aside>

    <main bind:this={mainEl}>
      {#if step}
        {#key step.id}
          <StepView
            {step}
            {index}
            locale={route.locale}
            onPrevStep={index > 0 ? () => navigate({ stepId: steps[index - 1].id }) : undefined}
            onNextStep={index < steps.length - 1 ? () => navigate({ stepId: steps[index + 1].id }) : undefined}
          />
        {/key}
        <footer class="pager">
          <button onclick={() => navigate({ stepId: index <= 0 ? HOME : steps[index - 1].id })}>
            ← {index <= 0 ? t('home') : t('prev')}
          </button>
          <span>{index + 1} / {steps.length}</span>
          <button disabled={index >= steps.length - 1} onclick={() => navigate({ stepId: steps[index + 1].id })}>{t('next')} →</button>
        </footer>
      {:else}
        <Home locale={route.locale} />
      {/if}
    </main>
  </div>
</div>

<style>
  .shell { --header-h: 60px; display: flex; flex-direction: column; height: 100dvh; }
  header { display: flex; align-items: center; gap: 12px; height: var(--header-h); padding: 0 16px; border-bottom: 1px solid var(--border); background: var(--surface); }
  .brand { display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; color: var(--text); text-decoration: none; }
  .brand:hover strong { color: var(--accent); }
  .logo { width: 30px; height: 30px; flex: none; }
  .titles { display: flex; flex-direction: column; min-width: 0; }
  .titles strong { font-family: var(--font-display); font-weight: 700; font-size: 1.05rem; letter-spacing: 0.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .signature { font: 700 0.8rem/1 var(--font-display); letter-spacing: 0.12em; text-transform: uppercase; color: var(--text); text-decoration: none; white-space: nowrap; }
  .signature b { color: var(--or); font-weight: inherit; }
  .signature:hover { color: var(--or); }
  .aside-signature { display: block; padding: 16px; border-top: 1px solid var(--border); border-radius: 0; margin-top: 8px; }
  .tagline { color: var(--text-dim); font-size: 0.8rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .lang { display: flex; gap: 4px; }
  header button { background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--radius); padding: 6px 10px; cursor: pointer; }
  .lang button.active { border-color: var(--accent); color: var(--accent); }
  .body { flex: 1; display: flex; min-height: 0; }
  aside { width: 260px; border-right: 1px solid var(--border); overflow: auto; background: var(--surface); }
  aside ol { list-style: none; margin: 0; padding: 8px; }
  aside a, aside .soon { display: flex; gap: 8px; padding: 8px; border-radius: var(--radius); color: var(--text); text-decoration: none; font-size: 0.9rem; }
  aside .soon { color: var(--text-dim); opacity: 0.6; cursor: default; }
  aside a:hover { background: var(--surface-2); }
  aside a.current { background: var(--surface-2); color: var(--accent); }
  aside em { color: var(--text-dim); font-style: normal; font-size: 0.75rem; }
  .num { color: var(--text-dim); min-width: 1.5em; }
  main { flex: 1; display: flex; flex-direction: column; min-width: 0; overflow-y: auto; }
  .pager { display: flex; justify-content: space-between; align-items: center; padding: 8px 16px; border-top: 1px solid var(--border); }
  .pager button { background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--radius); padding: 8px 14px; cursor: pointer; }
  .pager button:disabled { opacity: 0.4; cursor: default; }
  .toc-btn { display: none; }

  @media (max-width: 800px) {
    .toc-btn { display: block; }
    .toc-btn span { display: none; }
    header .signature { display: none; }
    aside { position: fixed; inset: var(--header-h) 0 0 0; width: auto; z-index: 10; display: none; }
    aside.open { display: block; }
  }
</style>
