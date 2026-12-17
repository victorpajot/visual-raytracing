<script lang="ts">
  import { backLabel as backLabelFor } from './back';
  /**
   * La page des opérations : toutes celles du parcours (src/steps/operations.ts), par famille, chacune avec
   * ce qu'elle fait, sa règle, un exemple chiffré, le mot de production et les leçons qui l'emploient.
   * Les leçons y renvoient par ancre (#op-<id>) depuis leur section « Les opérations » (Victor, 2026-12-14).
   */
  import type { Locale } from '../steps/types';
  import { typo, typoDeep } from './typo';
  import { operations, opAnchor, type Operation, type OpGroup } from '../steps/operations';
  import { planEntries, type PlanEntry } from '../steps/plan';
  import { bonusLessons } from '../steps/registry';
  import { navigate, routeUrl, cameFrom, HOME } from './router.svelte';
  import { uiText, type UiKey } from './i18n.svelte';
  import Prose from './Prose.svelte';

  let { locale }: { locale: Locale } = $props();
  const t = (k: UiKey) => uiText(locale, k);

  const GROUPS: { id: OpGroup; key: UiKey }[] = [
    { id: 'vector', key: 'opsVectors' },
    { id: 'number', key: 'opsNumbers' },
    { id: 'range', key: 'opsRanges' },
  ];

  /** Les leçons qui emploient l'opération : celles qui la citent dans « Les opérations », plus `usedIn`. */
  function usedBy(op: Operation): PlanEntry[] {
    return planEntries.filter(
      (e) => e.step && (e.step.texts[locale].formulaSection?.ops?.some((r) => r.op === op.id) || op.usedIn?.includes(e.step.id)),
    );
  }
  /** Les leçons bonus qui citent l'opération (OSL), après celles du parcours. */
  function usedByBonus(op: Operation) {
    return bonusLessons.filter((s) => s.texts[locale].formulaSection?.ops?.some((r) => r.op === op.id));
  }
  function open(ev: MouseEvent, e: PlanEntry) {
    if (!e.step) return;
    ev.preventDefault();
    navigate({ stepId: e.step.id });
  }

  // « ← Retour » : la page d'où l'on vient (la leçon, sur l'onglet qu'on y avait ; sinon l'accueil), dans une barre
  // collée en bas de l'écran, visible où qu'on soit dans la page (Victor, 2026-12-14), comme le panneau Réglages des leçons.
  const from = $derived(cameFrom.stepId ?? HOME);
  const backLabel = $derived(backLabelFor(from, locale));
  function goBack(ev: MouseEvent) {
    ev.preventDefault();
    navigate({ stepId: from });
  }

  // Arrivée par un lien d'une leçon (#op-<id>) : on fait défiler jusqu'à l'entrée, une fois la page en place
  // (l'app remet d'abord le défilement en haut à chaque changement de page).
  $effect(() => {
    const id = location.hash.slice(1);
    if (!id) return;
    const raf = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
    return () => cancelAnimationFrame(raf);
  });
</script>

<article class="ops">
  <h1>{t('operationsTitle')}</h1>
  <p class="lead">{t('opsLead')}</p>
  <nav class="toc" aria-label={t('operationsTitle')}>
    {#each operations as op (op.id)}
      <a href="#{opAnchor(op.id)}"><code>{op.texts[locale].sym}</code><span>{typo(op.texts[locale].name)}</span></a>
    {/each}
  </nav>

  {#each GROUPS as g (g.id)}
    <section>
      <h2>{t(g.key)}</h2>
      {#each operations.filter((o) => o.group === g.id) as op (op.id)}
        {@const ot = typoDeep(op.texts[locale])}
        <article class="op" id={opAnchor(op.id)}>
          <h3><span class="sym">{ot.sym}</span><span class="name">{ot.name}</span></h3>
          <div class="what"><Prose text={ot.what} /></div>
          <dl>
            <div class="row">
              <dt>{t('opsRule')}</dt>
              <!-- Les morceaux séparés par trois espaces passent à la ligne un par un quand la place manque. -->
              <dd class="rule">{#each ot.rule.split(/ {3,}/) as part, i (i)}<span class="part">{part}</span>{/each}</dd>
            </div>
            <div class="row">
              <dt>{t('formulaExample')}</dt>
              <dd class="example"><Prose text={ot.example} /></dd>
            </div>
            <div class="row">
              <dt>{t('bridge')}</dt>
              <dd class="prod"><Prose text={ot.prod} /></dd>
            </div>
            <div class="row">
              <dt>{t('opsUsedIn')}</dt>
              <dd class="used">
                {#each usedBy(op) as e (e.order)}
                  <a href={routeUrl(locale, e.step!.id)} onclick={(ev) => open(ev, e)}>{e.n}. {e.step!.texts[locale].title}</a>
                {/each}
                {#each usedByBonus(op) as b (b.id)}
                  <a href={routeUrl(locale, b.id)} onclick={(ev) => { ev.preventDefault(); navigate({ stepId: b.id }); }}>◐ {b.texts[locale].title}</a>
                {/each}
              </dd>
            </div>
          </dl>
        </article>
      {/each}
    </section>
  {/each}
  <div class="back-bar">
    <a class="back" href={routeUrl(locale, from)} onclick={goBack}>← {backLabel}</a>
  </div>
</article>

<style>
  .ops { width: 100%; max-width: 860px; margin: 0 auto; padding: 24px 24px 0; display: flex; flex-direction: column; gap: 16px; }
  /* La barre de retour : collée en bas de l'écran (sticky dans <main>, qui défile), teinte du cadre comme le panneau Réglages. */
  .back-bar { position: sticky; bottom: 0; z-index: 3; margin: 24px -24px 0; padding: 10px 16px; background: var(--cadre); border: 1px solid var(--cadre-trait); border-bottom: none; border-radius: var(--radius) var(--radius) 0 0; box-shadow: 0 -8px 24px rgb(0 0 0 / 0.35); }
  .back { display: inline-block; padding: 6px 4px; color: var(--accent); font-weight: 700; text-decoration: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
  .back:hover { text-decoration: underline; }
  h1 { margin: 0; font-size: clamp(1.7rem, 4vw, 2.4rem); }
  .lead { margin: 0; max-width: 68ch; color: var(--sourd); }
  /* Le sommaire : une pastille par opération, en mono, pour sauter à son entrée. */
  .toc { display: flex; flex-wrap: wrap; gap: 8px; margin: 4px 0 12px; }
  .toc a { display: inline-flex; align-items: baseline; gap: 8px; padding: 5px 12px; border: 1px solid var(--border); border-radius: 999px; background: var(--surface); color: var(--text); text-decoration: none; font-size: 0.85rem; }
  .toc a:hover { border-color: var(--accent); }
  .toc code { font: 600 0.85rem var(--font-mono); color: var(--or); }
  .toc span { color: var(--text-dim); }
  section { display: flex; flex-direction: column; gap: 14px; }
  h2 { margin: 20px 0 0; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--or); text-align: center; padding: 9px 14px; border: 1px solid color-mix(in srgb, currentColor 60%, transparent); border-radius: 8px; background: color-mix(in srgb, currentColor 7%, var(--surface)); }
  /* Chaque opération dans son cadre, comme une sous-section de « La formule ». */
  .op { border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); padding: 14px 16px 12px; scroll-margin-top: 12px; }
  .op:target { border-color: var(--accent); }
  h3 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; margin: 0 0 8px; }
  /* Même hiérarchie que dans les leçons : symbole en pastille mono, nom en sourd, explication en sourd. */
  .sym { display: inline-block; padding: 2px 10px; background: var(--surface-2); border-radius: 6px; font: 600 1.15rem var(--font-mono); color: var(--text); }
  .name { font: 400 1rem var(--font); color: var(--text-dim); }
  .what { max-width: 68ch; color: var(--sourd); }
  .what :global(p) { margin: 0 0 10px; }
  dl { margin: 0; display: flex; flex-direction: column; gap: 8px; }
  .row { display: grid; grid-template-columns: 8.5rem 1fr; gap: 4px 14px; align-items: baseline; }
  dt { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--pale); }
  dd { margin: 0; min-width: 0; }
  dd :global(p) { margin: 0; }
  .rule { display: flex; flex-wrap: wrap; column-gap: 24px; row-gap: 4px; padding: 8px 12px; background: var(--surface-2); border-radius: 6px; font: 600 1rem var(--font-mono); overflow-x: auto; }
  .part { white-space: nowrap; }
  .example :global(p) { font-family: var(--font-mono); font-size: 0.9rem; line-height: 1.7; }
  .prod :global(p) { color: var(--sourd); }
  .used { display: flex; flex-wrap: wrap; gap: 6px 14px; }
  .used a { color: var(--link); text-decoration: none; }
  .used a:hover { text-decoration: underline; }

  @media (max-width: 800px) {
    .ops { padding: 14px 10px 0; gap: 12px; }
    .back-bar { margin: 16px -10px 0; padding: 8px 12px; }
    .row { grid-template-columns: 1fr; gap: 2px; }
    .sym { font-size: 1.1rem; }
    /* Téléphone : la règle passe à la ligne plutôt que de déborder. */
    .rule { font-size: 0.9rem; }
    .part { white-space: normal; }
  }
</style>
