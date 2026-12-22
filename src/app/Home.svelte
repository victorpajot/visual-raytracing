<script lang="ts">
  import type { Locale } from '../steps/types';
  import { typo, typoDeep } from './typo';
  import { planByVolume, planEntries, type PlanEntry } from '../steps/plan';
  import { navigate, routeUrl, OPERATIONS, FLOATS, OSL } from './router.svelte';
  import { uiText } from './i18n.svelte';
  import { floatsText } from '../steps/floats';
  import { findStep } from '../steps/registry';
  import { BOOKS, SERIES } from '../steps/book';

  let { locale }: { locale: Locale } = $props();
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);

  const REPO_URL = 'https://github.com/victorpajot/visual-raytracing';
  // La citation du livre dans la forme que ses auteurs demandent (chapitre « Citing This Book ») :
  // titre de la série, titre du tome, auteurs, version et date, les deux liens. Une ligne par tome que suit
  // le parcours ; leurs données vivent dans src/steps/book.ts (Victor, 2026-12-15).
  const CITATIONS = planByVolume.map((g) => BOOKS[g.volume]);
  const BOOK_URL = BOOKS[1].url;

  const text = {
    fr: {
      kicker: 'Ray Tracing in One Weekend, en images',
      title: 'Le ray tracing, rayon par rayon',
      lead: [
        "Le livre <em>Ray Tracing in One Weekend</em> (Peter Shirley, Trevor David Black, Steve Hollasch) construit un raytracer complet en un week-end : de la première image jusqu'à une scène de sphères en matière diffuse, en métal et en verre. Le deuxième tome, <em>The Next Week</em>, y ajoute le mouvement, les textures, les lampes et les volumes.",
        "Cette app suit les livres étape par étape, avec un vrai raytracer qui tourne dans ton navigateur, sur ordinateur comme sur téléphone. Elle s'adresse aux graphistes : tu règles des samples, des AOV et des IOR tous les jours, voici ce qu'il y a derrière.",
      ],
      start: 'Commencer : étape 1',
      readBook: 'Lire le livre (en anglais)',
      howTitle: 'Comment se lit une étape',
      how: [
        ['Idée', 'L’idée, en mots simples et avec un schéma, avant tout code.'],
        ['Formule', 'La même idée écrite en formule : chaque terme et chaque opération expliqués.'],
        ['Cas pratiques', 'La formule appliquée à un pixel, ligne par ligne, avec de vrais nombres.'],
        ['Python', 'Le même concept traduit en quelques lignes de Python, au plus près des mots.'],
        ['Rendu', "L'image produite par ce code, calculée en direct ; clique sur un pixel pour l'inspecter."],
        ['Coulisses', 'La scène vue de l’extérieur : caméra, grille de pixels, rayons et rebonds.'],
      ],
      tocTitle: 'Sommaire',
      tocLead: 'Une leçon par chapitre ou presque, dans l’ordre des livres.',
      tocSoon: 'Les leçons grisées arrivent bientôt.',
      volume: 'Tome',
      chapters: 'chap.',
      opsLead: 'Produit scalaire, fit range, mélange… toutes les opérations du parcours, en une page, avec un exemple chiffré et le mot employé en production. Chaque leçon y renvoie.',
      opsLink: 'Voir les opérations',
      floatsLead: "Une machine ne range pas 3,14, mais 3,1400001 : une fenêtre, une position dedans, et un écart minuscule qui explique l'acné des ombres, le Z-fighting et les objets qui tremblent loin de l'origine. Les leçons y renvoient dès qu'il est question d'arrondi.",
      floatsLink: 'Voir les flottants',
      oslLead: "Leçon bonus : ce qu'est un shader, pourquoi la production a adopté OSL, ce que sont les patterns et les closures, et la différence avec MaterialX.",
      oslLink: 'Ouvrir la leçon bonus',
      citeTitle: 'Les livres',
      citeLead: 'Les sources de ce parcours, citées dans la forme demandée par leurs auteurs :',
      citeDate: 'du',
      footer:
        "Projet open source, dans le domaine public (CC0) comme le livre. Code sur <a href=\"" +
        REPO_URL +
        '">GitHub</a>.',
    },
    en: {
      kicker: 'Ray Tracing in One Weekend, in pictures',
      title: 'Ray tracing, one ray at a time',
      lead: [
        'The book <em>Ray Tracing in One Weekend</em> (Peter Shirley, Trevor David Black, Steve Hollasch) builds a complete ray tracer over a weekend: from the very first image to a scene of diffuse, metal and glass spheres. The second volume, <em>The Next Week</em>, adds motion, textures, lights and volumes.',
        'This app follows the books step by step, with a real ray tracer running in your browser, on desktop and on phone. It is made for CG artists: you tweak samples, AOVs and IORs every day, here is what lies underneath.',
      ],
      start: 'Start: step 1',
      readBook: 'Read the book',
      howTitle: 'How a step works',
      how: [
        ['Idea', 'The idea, in plain words and with a diagram, before any code.'],
        ['Formula', 'The same idea written as a formula: every term and every operation explained.'],
        ['Worked examples', 'The formula applied to one pixel, line by line, with real numbers.'],
        ['Python', 'The same concept translated into a few lines of Python, as close to the words as possible.'],
        ['Render', 'The image produced by that code, computed live; click a pixel to inspect it.'],
        ['Backstage', 'The scene seen from outside: camera, pixel grid, rays and bounces.'],
      ],
      tocTitle: 'Contents',
      tocLead: 'About one lesson per chapter, in the order of the books.',
      tocSoon: 'Greyed-out lessons are coming soon.',
      volume: 'Volume',
      chapters: 'ch.',
      opsLead: 'Dot product, fit range, mix… every operation of the course, on one page, with a worked number and the word used in production. Each lesson links to it.',
      opsLink: 'See the operations',
      floatsLead: 'A machine does not store 3.14 but 3.1400001: a window, a position inside it, and a tiny gap that explains shadow acne, Z-fighting and objects that jitter far from the origin. The lessons link to it whenever rounding comes up.',
      floatsLink: 'See floating point',
      oslLead: 'Bonus lesson: what a shader is, why production adopted OSL, what patterns and closures are, and how it differs from MaterialX.',
      oslLink: 'Open the bonus lesson',
      citeTitle: 'The books',
      citeLead: 'The sources of this course, cited in the form their authors ask for:',
      citeDate: 'of',
      footer:
        'Open source project, in the public domain (CC0) like the book. Code on <a href="' + REPO_URL + '">GitHub</a>.',
    },
  } as const;

  const tx = $derived(typoDeep(text[locale]));
  const first = planEntries.find((e) => e.status === 'ready');

  function title(e: PlanEntry): string {
    return e.status === 'ready' && e.step ? e.step.texts[locale].title : e.title[locale];
  }

  function open(ev: MouseEvent, e: PlanEntry) {
    if (!e.step) return;
    ev.preventDefault();
    navigate({ stepId: e.step.id });
  }
  function openOps(ev: MouseEvent) {
    ev.preventDefault();
    navigate({ stepId: OPERATIONS });
  }
  function openFloats(ev: MouseEvent) {
    ev.preventDefault();
    navigate({ stepId: FLOATS });
  }
  function openOsl(ev: MouseEvent) {
    ev.preventDefault();
    navigate({ stepId: OSL });
  }
</script>

<article class="home">
  <section class="hero">
    <p class="kicker">{tx.kicker}</p>
    <h1>{tx.title}</h1>
    {#each tx.lead as p, i (i)}
      <!-- eslint-disable-next-line svelte/no-at-html-tags -- texte statique -->
      <p class="lead">{@html p}</p>
    {/each}
    <div class="cta">
      {#if first?.step}
        <a class="btn primary" href={routeUrl(locale, first.step.id)} onclick={(ev) => open(ev, first)}>{tx.start} →</a>
      {/if}
      <a class="btn" href={BOOK_URL} target="_blank" rel="noopener">{tx.readBook} ↗</a>
    </div>
  </section>

  <section>
    <h2>{tx.howTitle}</h2>
    <ol class="how">
      {#each tx.how as [name, desc], i (name)}
        <li><span class="how-num">{i + 1}</span><strong>{name}</strong><span>{desc}</span></li>
      {/each}
    </ol>
  </section>

  <section>
    <h2>{tx.tocTitle}</h2>
    <p class="dim">{tx.tocLead}{#if planEntries.some((e) => e.status === 'soon')}{' '}{tx.tocSoon}{/if}</p>
    {#each planByVolume as g (g.volume)}
    <h3>{tx.volume} {g.volume} <span class="vol">{BOOKS[g.volume].title}</span></h3>
    <ol class="toc">
      {#each g.entries as e (e.order)}
        <li>
          {#if e.step}
            <a class="card" class:preview={e.status === 'preview'} href={routeUrl(locale, e.step.id)} onclick={(ev) => open(ev, e)}>
              <span class="num">{e.n}</span>
              <span class="body">
                <span class="title">{title(e)}{#if e.status === 'preview'}<em class="badge">{t('previewBadge')}</em>{/if}</span>
                <span class="teaser">{typo(e.teaser[locale])}</span>
                <span class="meta">{tx.chapters} {e.chapters}</span>
              </span>
            </a>
          {:else}
            <div class="card soon" aria-disabled="true">
              <span class="num">{e.n}</span>
              <span class="body">
                <span class="title">{title(e)}<em class="badge">{t('soon')}</em></span>
                <span class="teaser">{typo(e.teaser[locale])}</span>
                <span class="meta">{tx.chapters} {e.chapters}</span>
              </span>
            </div>
          {/if}
        </li>
      {/each}
    </ol>
    {/each}
  </section>

  <!-- La page des opérations : le lexique de tout le parcours (Victor, 2026-12-14). -->
  <section>
    <h2>{t('operationsTitle')}</h2>
    <p class="dim">{tx.opsLead}</p>
    <p><a class="btn" href={routeUrl(locale, OPERATIONS)} onclick={openOps}>{tx.opsLink} →</a></p>
  </section>

  <!-- La page des flottants : l'arrondi, expliqué une fois pour toutes (Victor, 2026-12-15). -->
  <section>
    <h2>{floatsText[locale].title}</h2>
    <p class="dim">{tx.floatsLead}</p>
    <p><a class="btn" href={routeUrl(locale, FLOATS)} onclick={openFloats}>{tx.floatsLink} →</a></p>
  </section>

  <!-- La leçon bonus OSL : les matériaux du moteur, écrits comme des shaders (Victor, 2026-12-16 ; leçon le 2026-12-17). -->
  <section>
    <h2>{findStep(OSL)?.texts[locale].title}</h2>
    <p class="dim">{tx.oslLead}</p>
    <p><a class="btn" href={routeUrl(locale, OSL)} onclick={openOsl}>{tx.oslLink} →</a></p>
  </section>

  <!-- La citation du livre, dans la forme demandée par ses auteurs (Victor, 2026-12-15). -->
  <section class="cite">
    <h2>{tx.citeTitle}</h2>
    <p class="dim">{tx.citeLead}</p>
    {#each CITATIONS as c (c.volume)}
      <p class="citation">
        <a href={SERIES.url} target="_blank" rel="noopener">{SERIES.title}</a>{t('colon')}
        <a href={c.url} target="_blank" rel="noopener"><cite>{c.title}</cite></a>,
        {c.authors}, {c.version} {tx.citeDate} {c.date}.
      </p>
    {/each}
  </section>

  <!-- eslint-disable-next-line svelte/no-at-html-tags -- texte statique -->
  <footer class="dim">{@html tx.footer}</footer>
</article>

<style>
  .home { max-width: 960px; width: 100%; margin: 0 auto; padding: 32px 20px 48px; }
  .kicker { color: var(--accent); font: 700 0.8rem/1 var(--font-display); letter-spacing: 0.12em; text-transform: uppercase; margin: 0 0 12px; }
  h1 { font-size: clamp(2rem, 5vw, 3rem); margin: 0 0 20px; }
  h2 { font-size: 1.4rem; margin: 40px 0 12px; }
  h3 { font-size: 1.1rem; margin: 28px 0 0; }
  .vol { margin-left: 8px; color: var(--text-dim); font-weight: 400; font-size: 0.95rem; }
  .lead { color: var(--text); font-size: 1.05rem; max-width: 68ch; margin: 0 0 12px; }
  .lead :global(em) { color: var(--accent); font-style: normal; }
  .dim { color: var(--text-dim); }
  .cta { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 24px; }
  .btn { display: inline-block; padding: 10px 18px; border-radius: var(--radius); border: 1px solid var(--border); background: var(--surface-2); color: var(--text); text-decoration: none; font-weight: 700; }
  .btn:hover { border-color: var(--accent); }
  .btn.primary { background: var(--accent); border-color: var(--accent); color: var(--encre); }
  .btn.primary:hover { filter: brightness(1.08); }

  .how { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .how li { display: flex; flex-direction: column; gap: 6px; padding: 14px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface); font-size: 0.9rem; color: var(--text-dim); }
  .how strong { color: var(--text); font-family: var(--font-display); font-size: 1rem; }
  .how-num { color: var(--accent); font: 700 0.8rem/1 var(--font-mono); }

  .toc { list-style: none; padding: 0; margin: 16px 0 0; display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
  .card { display: flex; gap: 14px; height: 100%; padding: 14px 16px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface); color: var(--text); text-decoration: none; }
  a.card:hover { border-color: var(--accent); background: var(--surface-2); }
  .card .num { font: 700 1.4rem/1.1 var(--font-display); color: var(--accent); min-width: 1.6em; }
  .card.soon { opacity: 0.5; }
  .card.soon .num { color: var(--text-dim); }
  .body { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .title { font: 700 1.02rem/1.3 var(--font-display); }
  .teaser { color: var(--text-dim); font-size: 0.9rem; }
  .meta { color: var(--pale); font: 0.75rem/1 var(--font-mono); margin-top: 2px; }
  .badge { margin-left: 8px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--border); font: 400 0.7rem/1.4 var(--font); font-style: normal; color: var(--text-dim); vertical-align: middle; white-space: nowrap; }
  .preview .badge { border-color: var(--ciel); color: var(--ciel); }

  .citation { margin: 0 0 8px; max-width: 68ch; color: var(--text); font-size: 0.95rem; line-height: 1.7; }
  .citation a { color: var(--link); text-decoration: none; }
  .citation a:hover { text-decoration: underline; }
  .citation cite { font-style: italic; }
  footer { margin-top: 40px; font-size: 0.85rem; }
  footer :global(a) { color: var(--link); }

  @media (max-width: 800px) {
    .home { padding: 24px 16px 40px; }
    .how { grid-template-columns: repeat(2, 1fr); }
    .toc { grid-template-columns: 1fr; }
  }
  @media (max-width: 420px) {
    .how { grid-template-columns: 1fr; }
  }
</style>
