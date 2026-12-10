<script lang="ts">
  import { defaultValues, type Locale, type ParamValues, type StepModule } from '../steps/types';
  import { uiText } from './i18n.svelte';
  import RenderView from './RenderView.svelte';
  import Controls from './Controls.svelte';
  import Explain from './Explain.svelte';

  let { step, locale }: { step: StepModule; locale: Locale } = $props();
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);

  // Valeurs initiales seulement : la vue est recréée à chaque changement d'étape ({#key} dans App).
  // svelte-ignore state_referenced_locally
  let values = $state<ParamValues>(defaultValues(step));
  const scene = $derived(step.scene(values));

  type Tab = 'render' | 'backstage' | 'explain';
  let tab = $state<Tab>('render');
</script>

<div class="step" data-tab={tab}>
  <nav class="tabs" aria-label={t('render')}>
    {#each ['render', 'backstage', 'explain'] as const as k (k)}
      <button class:active={tab === k} onclick={() => (tab = k)}>{t(k)}</button>
    {/each}
  </nav>

  <section class="zone render">
    <RenderView {scene} {locale} />
  </section>

  <section class="zone backstage">
    <div class="placeholder">{t('backstageSoon')}</div>
  </section>

  <section class="zone explain">
    <Explain {step} {locale} />
    <Controls {step} {locale} bind:values />
  </section>
</div>

<style>
  .step {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: minmax(0, 1fr) auto;
    grid-template-areas: 'render backstage' 'explain explain';
    gap: 12px;
    padding: 12px;
  }
  .tabs { display: none; }
  .zone { min-width: 0; min-height: 0; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); }
  .render { grid-area: render; background: var(--render-bg); overflow: hidden; }
  .backstage { grid-area: backstage; display: grid; place-items: center; }
  .explain { grid-area: explain; display: grid; grid-template-columns: 1fr 1fr; gap: 16px; padding: 12px 16px; max-height: 40vh; overflow: auto; }
  .placeholder { color: var(--text-dim); padding: 24px; text-align: center; }

  /* Mobile : les trois zones deviennent des onglets ; le rendu reste visible en vignette dans les coulisses. */
  @media (max-width: 800px) {
    .step { grid-template-columns: 1fr; grid-template-rows: auto minmax(0, 1fr); grid-template-areas: 'tabs' 'main'; padding: 8px; gap: 8px; }
    .tabs { grid-area: tabs; display: flex; gap: 4px; }
    .tabs button { flex: 1; padding: 10px; background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--radius); }
    .tabs button.active { border-color: var(--accent); color: var(--accent); }
    .zone { grid-area: main; display: none; }
    .explain { grid-template-columns: 1fr; max-height: none; }
    [data-tab='render'] .render,
    [data-tab='explain'] .explain { display: grid; }
    [data-tab='backstage'] .backstage { display: grid; }
    [data-tab='backstage'] .render { display: block; grid-area: main; justify-self: end; align-self: start; width: 35%; z-index: 1; margin: 8px; }
  }
</style>
