<script lang="ts">
  import { defaultValues, type Locale, type ParamValues, type StepModule } from '../steps/types';
  import { uiText } from './i18n.svelte';
  import RenderView from './RenderView.svelte';
  import Controls from './Controls.svelte';
  import Explain from './Explain.svelte';
  // Three.js chargé à la demande : la première image s'affiche sans attendre la vue 3D.
  const backstage3d = import('./backstage/Backstage3D.svelte');
  import InspectorPanel from './backstage/InspectorPanel.svelte';
  import PpmView from './backstage/PpmView.svelte';
  import Section2D from './backstage/Section2D.svelte';
  import { inspectPixel, MAX_INSPECTED, type Inspection } from './inspector';
  import type { Pick } from './RenderView.svelte';

  let { step, locale }: { step: StepModule; locale: Locale } = $props();
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);

  // Valeurs initiales seulement : la vue est recréée à chaque changement d'étape ({#key} dans App).
  // svelte-ignore state_referenced_locally
  let values = $state<ParamValues>(defaultValues(step));
  const scene = $derived(step.scene(values));
  const options = $derived(step.backstageOptions?.(values) ?? {});

  let renderWidth = $state(0);
  let picked = $state<Pick | null>(null);
  // Une nouvelle scène invalide la sélection : les chemins ne correspondraient plus.
  $effect(() => {
    void scene;
    picked = null;
  });
  // RenderView renvoie la sélection à chaque passe : l'inspecteur suit le rendu (jusqu'à MAX_INSPECTED samples).
  const inspection = $derived<Inspection | null>(
    picked && picked.samples > 0 ? inspectPixel($state.snapshot(scene) as typeof scene, picked, picked.samples) : null,
  );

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
    <RenderView
      {scene}
      {locale}
      selected={picked}
      hold={tab !== 'render'}
      fixedWidth={step.resolution === 'scene' ? scene.camera.imageWidth : undefined}
      onwidth={(w) => (renderWidth = w)}
      onpick={(p) => {
        picked = p;
      }}
    />
  </section>

  <section class="zone backstage">
    {#if step.backstage === '3d'}
      <div class="view3d">
        {#await backstage3d then { default: Backstage3D }}
          <Backstage3D {scene} {inspection} {renderWidth} primaryRays={options.primaryRays ?? 0} />
        {/await}
      </div>
    {:else if step.backstage === 'section2d'}
      <div class="view3d"><Section2D {scene} angle={options.sectionRayAngle ?? 0} {locale} /></div>
    {:else if step.backstage === 'ppm'}
      <div class="view3d"><PpmView {scene} selected={picked} /></div>
    {/if}
    <div class="inspector">
      {#if inspection}
        <InspectorPanel {inspection} displayed={picked && picked.samples <= MAX_INSPECTED ? picked.displayed : null} {locale} />
      {:else}
        <p class="hint">{t('pickHint')}</p>
      {/if}
    </div>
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
  .backstage { grid-area: backstage; display: grid; grid-template-rows: minmax(0, 1fr) auto; overflow: hidden; }
  .view3d { min-height: 0; }
  .inspector { border-top: 1px solid var(--border); padding: 8px 10px; }
  .hint { margin: 0; color: var(--text-dim); font-size: 0.8rem; }
  .explain { grid-area: explain; display: grid; grid-template-columns: 1fr 1fr; gap: 16px; padding: 12px 16px; max-height: 40vh; overflow: auto; }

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
    [data-tab='backstage'] .render :global(.hud) { display: none; }
    [data-tab='backstage'] .render { display: block; grid-area: main; justify-self: end; align-self: start; width: 35%; z-index: 1; margin: 8px; }
  }
</style>
