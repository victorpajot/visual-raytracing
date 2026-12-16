<script lang="ts">
  /**
   * La page « OSL dans ce moteur » (src/steps/osl.ts) : une page hors parcours, sur le gabarit de la page des
   * flottants — sommaire en pastilles, sections encadrées, sources en bas, barre de retour collée en bas.
   */
  import type { Locale } from '../steps/types';
  import { typoDeep } from './typo';
  import { oslText, oslAnchor } from '../steps/osl';
  import { planEntries } from '../steps/plan';
  import { navigate, routeUrl, cameFrom, HOME } from './router.svelte';
  import { uiText, type UiKey } from './i18n.svelte';
  import Prose from './Prose.svelte';
  import OslChainFigure from './figures/OslChainFigure.svelte';
  import OslShadersFigure from './figures/OslShadersFigure.svelte';
  import LobeChoiceFigure from './figures/LobeChoiceFigure.svelte';
  import OslEditorFigure from './figures/OslEditorFigure.svelte';

  let { locale }: { locale: Locale } = $props();
  const t = (k: UiKey) => uiText(locale, k);
  const tx = $derived(typoDeep(oslText[locale]));

  // « ← Retour » : la page d'où l'on vient (la leçon, sinon l'accueil), dans une barre collée en bas
  // de l'écran, comme sur la page des opérations (Victor, 2026-12-14).
  const from = $derived(cameFrom.stepId ?? HOME);
  const fromEntry = $derived(planEntries.find((e) => e.step?.id === from));
  const backLabel = $derived(
    fromEntry?.step ? `${t('backTo')}${t('colon')} ${fromEntry.n}. ${fromEntry.step.texts[locale].title}` : t('home'),
  );
  function goBack(ev: MouseEvent) {
    ev.preventDefault();
    navigate({ stepId: from });
  }

  // Arrivée par un lien vers une section (#osl-<id>) : on fait défiler jusqu'à la section, une fois la page en place.
  $effect(() => {
    const id = location.hash.slice(1);
    if (!id) return;
    const raf = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
    return () => cancelAnimationFrame(raf);
  });
</script>

<article class="osl">
  <h1>{tx.title}</h1>
  <p class="lead">{tx.lead}</p>
  <nav class="toc" aria-label={tx.title}>
    {#each tx.sections as s, n (s.id)}
      <a href="#{oslAnchor(s.id)}"><code>{n + 1}</code><span>{s.title}</span></a>
    {/each}
  </nav>

  {#each tx.sections as s (s.id)}
    <section id={oslAnchor(s.id)}>
      <h2>{s.title}</h2>
      {#each s.body as p, i (i)}
        <div class="para"><Prose text={p} /></div>
        {#if i === 0}
          {#if s.figure === 'chain'}
            <OslChainFigure {locale} />
          {:else if s.figure === 'shaders'}
            <OslShadersFigure {locale} />
          {:else if s.figure === 'lobes'}
            <LobeChoiceFigure {locale} />
          {:else if s.figure === 'editor'}
            <OslEditorFigure {locale} />
          {/if}
          {#if s.rows}
            <table>
              {#if s.heads}
                <thead><tr>{#each s.heads as h (h)}<th>{h}</th>{/each}</tr></thead>
              {/if}
              <tbody>
                {#each s.rows as r (r.shader)}
                  <tr><td class="win">{r.shader}</td><td class="step">{r.closure}</td><td class="what">{r.prod}</td></tr>
                {/each}
              </tbody>
            </table>
          {/if}
        {/if}
      {/each}
    </section>
  {/each}

  <section class="sources">
    <h2>{tx.sourcesTitle}</h2>
    <ol>
      {#each tx.sources as src, i (i)}
        <li><Prose text={src} /></li>
      {/each}
    </ol>
  </section>

  <div class="back-bar">
    <a class="back" href={routeUrl(locale, from)} onclick={goBack}>← {backLabel}</a>
  </div>
</article>

<style>
  .osl { width: 100%; max-width: 860px; margin: 0 auto; padding: 24px 24px 0; display: flex; flex-direction: column; gap: 16px; }
  h1 { margin: 0; font-size: clamp(1.7rem, 4vw, 2.4rem); }
  .lead { margin: 0; max-width: 68ch; color: var(--sourd); }
  /* Le sommaire : une pastille par section, numérotée. */
  .toc { display: flex; flex-wrap: wrap; gap: 8px; margin: 4px 0 12px; }
  .toc a { display: inline-flex; align-items: baseline; gap: 8px; padding: 5px 12px; border: 1px solid var(--border); border-radius: 999px; background: var(--surface); color: var(--text); text-decoration: none; font-size: 0.85rem; }
  .toc a:hover { border-color: var(--accent); }
  .toc code { font: 600 0.85rem var(--font-mono); color: var(--or); }
  .toc span { color: var(--text-dim); }
  /* Comme dans les leçons : le titre de section dans un cadre teinté, 44 px d'air entre les sections. */
  section { display: flex; flex-direction: column; gap: 14px; margin-top: 28px; scroll-margin-top: 12px; }
  h2 { margin: 0; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--or); text-align: center; padding: 9px 14px; border: 1px solid color-mix(in srgb, currentColor 60%, transparent); border-radius: 8px; background: color-mix(in srgb, currentColor 7%, var(--surface)); }
  .para { max-width: 68ch; color: var(--sourd); }
  .para :global(p) { margin: 0; }
  .para :global(strong) { color: var(--text); }
  table { border-collapse: collapse; width: 100%; font-size: 0.92rem; }
  th { text-align: left; padding: 6px 10px; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--pale); font-weight: 400; border-bottom: 1px solid var(--border); }
  td { padding: 7px 10px; border-bottom: 1px solid var(--border); vertical-align: baseline; }
  .win { font-family: var(--font-mono); color: var(--ciel); white-space: nowrap; }
  .step { font-family: var(--font-mono); color: var(--or); white-space: nowrap; }
  .win, .step { vertical-align: top; }
  .what { color: var(--text-dim); }
  .para :global(a), .sources :global(a) { color: var(--link); }
  .sources ol { margin: 0; padding-left: 1.4em; display: flex; flex-direction: column; gap: 8px; max-width: 68ch; color: var(--sourd); font-size: 0.9rem; }
  .sources :global(p) { margin: 0; }
  /* La barre de retour : collée en bas de l'écran, teinte du cadre, comme le panneau Réglages. */
  .back-bar { position: sticky; bottom: 0; z-index: 3; margin: 24px -24px 0; padding: 10px 16px; background: var(--cadre); border: 1px solid var(--cadre-trait); border-bottom: none; border-radius: var(--radius) var(--radius) 0 0; box-shadow: 0 -8px 24px rgb(0 0 0 / 0.35); }
  .back { display: inline-block; padding: 6px 4px; color: var(--accent); font-weight: 700; text-decoration: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
  .back:hover { text-decoration: underline; }

  @media (max-width: 800px) {
    .osl { padding: 14px 10px 0; gap: 12px; }
    section { margin-top: 22px; }
    .back-bar { margin: 16px -10px 0; padding: 8px 12px; }
    table { font-size: 0.86rem; }
    td, th { padding: 6px 6px; }
  }
  /* Téléphone : shader et closure sur une ligne, l'équivalent de production dessous, sur toute la largeur. */
  @media (max-width: 600px) {
    table, thead, tbody { display: block; }
    thead tr { display: grid; grid-template-columns: auto 1fr; }
    thead th:last-child { display: none; }
    tbody tr { display: grid; grid-template-columns: auto 1fr; border-bottom: 1px solid var(--border); }
    tbody td { border-bottom: none; }
    tbody td.what { grid-column: 1 / -1; padding-top: 0; }
  }
</style>
