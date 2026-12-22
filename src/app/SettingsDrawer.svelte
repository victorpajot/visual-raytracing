<script lang="ts">
  /**
   * Panneau Réglages collé en bas de la page, sur tous les onglets. Replié : une ligne qui résume
   * les valeurs (largeur, focale…) ; ouvert : les curseurs et les presets. Un seul geste pour passer
   * de l'un à l'autre, et l'état est gardé d'une leçon à l'autre.
   */
  import type { Locale, ParamValues, StepModule, Tab } from '../steps/types';
  import Controls, { visibleParams } from './Controls.svelte';
  import { uiText } from './i18n.svelte';
  import { settingsDrawer } from './ui.svelte';

  let { step, locale, tab, values = $bindable() }: { step: StepModule; locale: Locale; tab: Tab; values: ParamValues } = $props();
  const labels = $derived(step.texts[locale].params);
  // Résumé court des réglages de cet onglet, le principal en premier, sans les unités entre
  // parenthèses (« (mm) », pas « (z) »), trois au plus : « Focale 4 · Largeur du capteur 16 · … ».
  const summary = $derived.by(() => {
    const shown = visibleParams(step, tab).filter((p) => p.kind !== 'toggle' || values[p.id]);
    const items = shown.map((p) => `${(labels[p.id] ?? p.id).replace(/\s*\([^)]{2,}\)/, '')} ${p.kind === 'toggle' ? '✓' : (labels[`${p.id}.${values[p.id]}`] ?? values[p.id])}`);
    return items.length > 3 ? [...items.slice(0, 3), '…'].join(' · ') : items.join(' · ');
  });
</script>

<aside class="drawer" class:open={settingsDrawer.open} aria-label={uiText(locale, 'controls')}>
  <button class="bar" aria-expanded={settingsDrawer.open} onclick={() => (settingsDrawer.open = !settingsDrawer.open)}>
    <span class="title">⚙ {uiText(locale, 'controls')}</span>
    <span class="summary">{summary}</span>
    <span class="chev" aria-hidden="true">{settingsDrawer.open ? '▼' : '▲'}</span>
  </button>
  {#if settingsDrawer.open}
    <div class="body">
      <Controls {step} {locale} {tab} bind:values />
    </div>
  {/if}
</aside>

<style>
  /* Fond légèrement hachuré (Victor) : des rayures à 45°, à peine visibles, pour distinguer le
     panneau de réglages de la page sans l'alourdir. La teinte pétrole reste dessous. */
  .drawer { position: sticky; bottom: 0; z-index: 3; margin: 6px -8px 0; background: repeating-linear-gradient(45deg, rgb(255 255 255 / 0.015) 0 3px, transparent 3px 10px), var(--cadre); border: 1px solid var(--cadre-trait); border-bottom: none; border-radius: var(--radius) var(--radius) 0 0; box-shadow: 0 -8px 24px rgb(0 0 0 / 0.35); }
  .bar { display: flex; align-items: center; gap: 12px; width: 100%; padding: 10px 14px; background: none; border: none; cursor: pointer; color: var(--text); text-align: left; font: inherit; min-height: 44px; }
  .title { color: var(--accent); font: 600 0.95rem var(--font-display); white-space: nowrap; }
  .summary { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text-dim); font-size: 0.85rem; }
  .open .summary { visibility: hidden; }
  .chev { color: var(--text-dim); font-size: 0.75rem; }
  .body { padding: 2px 14px 14px; max-height: 48vh; overflow-y: auto; border-top: 1px solid var(--cadre-trait); }
  /* Sur grand écran, les curseurs se rangent sur deux colonnes ; les presets prennent toute la largeur. */
  .body :global(.controls) { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 8px 28px; padding-top: 10px; }
  .body :global(.controls .presets) { grid-column: 1 / -1; padding-top: 4px; }
  @media (max-width: 800px) {
    .drawer { margin: 6px -4px 0; }
    .bar { padding: 8px 10px; gap: 8px; }
    .body { max-height: 55vh; }
    .body :global(.controls) { grid-template-columns: 1fr; gap: 6px; }
  }
</style>
