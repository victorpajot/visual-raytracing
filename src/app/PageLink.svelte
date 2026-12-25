<script lang="ts">
  /** Un lien vers une page ou une leçon de l'app : une vraie adresse (nouvel onglet, partage), sans rechargement au clic. */
  import type { Snippet } from 'svelte';
  import type { Locale } from '../steps/types';
  import type { Tab } from './tabs';
  import { navigate, routeUrl } from './router.svelte';
  import { lesson } from './ui.svelte';

  let { locale, to, tab = 'concept', class: cls = '', children }: { locale: Locale; to: string; /** L'onglet sur lequel ouvrir une leçon. */ tab?: Tab; class?: string; children: Snippet } = $props();

  function open(ev: MouseEvent) {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    ev.preventDefault();
    navigate({ stepId: to });
    lesson.tab = tab;
  }
</script>

<a class={cls} href={routeUrl(locale, to)} onclick={open}>{@render children()}</a>
