<script lang="ts">
  /** Le gabarit des pages ouvertes depuis l'accueil (un livre, les annexes, la méthode) : retour, titre, une phrase, le contenu. */
  import type { Snippet } from 'svelte';
  import type { Locale } from '../steps/types';
  import { HOME } from './router.svelte';
  import { uiText } from './i18n.svelte';
  import PageLink from './PageLink.svelte';

  let { locale, kicker, title, lead, image, back = HOME, backLabel, children }: { locale: Locale; kicker?: string; title: string; lead: string; image?: string; back?: string; backLabel?: string; children: Snippet } = $props();
</script>

<article>
  <PageLink {locale} to={back} class="hub-back">← {backLabel ?? uiText(locale, 'home')}</PageLink>
  <header class:with-image={image}>
    {#if image}<img src={image} alt="" width="640" height="400" />{/if}
    <div>
      {#if kicker}<p class="kicker">{kicker}</p>{/if}
      <h1>{title}</h1>
      <p class="lead">{lead}</p>
    </div>
  </header>
  {@render children()}
</article>

<style>
  article { width: 100%; max-width: 960px; margin: 0 auto; padding: 20px 20px 48px; }
  article > :global(.hub-back) { display: inline-block; padding: 6px 0; color: var(--accent); font-weight: 700; text-decoration: none; }
  article > :global(.hub-back:hover) { text-decoration: underline; }
  header { margin: 12px 0 24px; }
  header.with-image { display: grid; grid-template-columns: 280px 1fr; gap: 24px; align-items: center; }
  img { display: block; width: 100%; height: auto; border-radius: var(--radius-lg); border: 1px solid var(--border); }
  .kicker { margin: 0 0 8px; color: var(--accent); font: 700 0.8rem/1 var(--font-display); letter-spacing: 0.12em; text-transform: uppercase; }
  h1 { margin: 0 0 10px; font-size: clamp(1.7rem, 4vw, 2.4rem); }
  .lead { margin: 0; max-width: 62ch; color: var(--text-dim); }
  @media (max-width: 800px) {
    article { padding: 10px 16px 40px; }
    header { margin: 8px 0 18px; }
    header.with-image { grid-template-columns: 112px 1fr; gap: 14px; align-items: start; }
    img { aspect-ratio: 1; object-fit: cover; border-radius: var(--radius); }
  }
</style>
