<script lang="ts">
  /**
   * Une étape se lit de haut en bas, dans l'ordre pédagogique :
   * 1. le concept en mots simples, 2. sa traduction en Python, 3. le rendu, 4. les coulisses.
   * La même page sur téléphone et sur desktop.
   */
  import { defaultValues, type Locale, type ParamValues, type StepModule } from '../steps/types';
  import { uiText } from './i18n.svelte';
  import RenderView from './RenderView.svelte';
  import Controls from './Controls.svelte';
  import CodeView from './CodeView.svelte';
  import Prose from './Prose.svelte';
  // Three.js chargé à la demande : la page s'affiche sans attendre la vue 3D.
  const backstage3d = import('./backstage/Backstage3D.svelte');
  import InspectorPanel from './backstage/InspectorPanel.svelte';
  import PpmView from './backstage/PpmView.svelte';
  import Section2D from './backstage/Section2D.svelte';
  import { inspectPixel, MAX_INSPECTED, type Inspection } from './inspector';
  import type { Pick } from './RenderView.svelte';

  let { step, locale, index }: { step: StepModule; locale: Locale; index: number } = $props();
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);
  const tx = $derived(step.texts[locale]);
  const bookUrl = $derived(
    `https://raytracing.github.io/books/RayTracingInOneWeekend.html${step.book.anchor ? '#' + step.book.anchor : ''}`,
  );

  // Valeurs initiales seulement : la vue est recréée à chaque changement d'étape ({#key} dans App).
  // svelte-ignore state_referenced_locally
  let values = $state<ParamValues>(defaultValues(step));
  const scene = $derived(step.scene(values));
  const options = $derived(step.backstageOptions?.(values) ?? {});
  const aspect = $derived(scene.camera.aspectRatio);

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

  // Les coulisses (Three.js, coupe, PPM) ne sont montées qu'à l'approche : la page reste légère sur téléphone.
  let backstageEl = $state<HTMLElement>();
  let backstageVisible = $state(false);
  $effect(() => {
    if (!backstageEl) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          backstageVisible = true;
          io.disconnect();
        }
      },
      { rootMargin: '300px' },
    );
    io.observe(backstageEl);
    return () => io.disconnect();
  });
</script>

<article class="step">
  <header class="head">
    <p class="kicker">
      {t('step')} {index + 1} ·
      <a href={bookUrl} target="_blank" rel="noopener">{t('book')}{t('colon')} {t('chapter')} {step.book.chapter}</a>
      (v{step.book.version})
    </p>
    <h1>{tx.title}</h1>
  </header>

  <section class="concept">
    <h2><span class="n">1</span>{t('concept')}</h2>
    <div class="prose lead"><Prose text={tx.concept} /></div>
    {#if tx.formula || tx.bridge}
      <div class="extras">
        {#if tx.formula}
          <details><summary>{t('formula')}</summary><pre>{tx.formula}</pre></details>
        {/if}
        {#if tx.bridge}
          <p class="bridge"><strong>{t('bridge')}{t('colon')}</strong> {tx.bridge}</p>
        {/if}
      </div>
    {/if}
  </section>

  {#if step.python}
    <section class="code">
      <h2><span class="n">2</span>{t('code')}</h2>
      {#if tx.code}<div class="prose"><Prose text={tx.code} /></div>{/if}
      <CodeView source={step.python.source} file={step.python.file} {locale} />
    </section>
  {/if}

  <section class="render">
    <h2><span class="n">{step.python ? 3 : 2}</span>{t('render')}</h2>
    {#if tx.render}<div class="prose"><Prose text={tx.render} /></div>{/if}
    <div class="render-row">
      <div class="render-box" style:aspect-ratio={aspect}>
        <RenderView
          {scene}
          {locale}
          selected={picked}
          fixedWidth={step.resolution === 'scene' ? scene.camera.imageWidth : undefined}
          onwidth={(w) => (renderWidth = w)}
          onpick={(p) => {
            picked = p;
          }}
        />
      </div>
      <div class="side">
        <Controls {step} {locale} bind:values />
        {#if picked}
          <button class="goto" onclick={() => backstageEl?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
            {t('pixel')} ({picked.i}, {picked.j}) · {t('seeBackstage')}
          </button>
        {/if}
      </div>
    </div>
  </section>

  {#if step.backstage !== 'none'}
    <section class="backstage" bind:this={backstageEl}>
      <h2><span class="n">{step.python ? 4 : 3}</span>{t('backstage')}</h2>
      {#if tx.backstage}<div class="prose"><Prose text={tx.backstage} /></div>{/if}
      <div class="stage" class:ppm={step.backstage === 'ppm'}>
        {#if backstageVisible}
          {#if step.backstage === '3d'}
            {#await backstage3d then { default: Backstage3D }}
              <Backstage3D {scene} {inspection} {renderWidth} primaryRays={options.primaryRays ?? 0} />
            {/await}
          {:else if step.backstage === 'section2d'}
            <Section2D {scene} angle={options.sectionRayAngle ?? 0} {locale} />
          {:else if step.backstage === 'ppm'}
            <PpmView {scene} selected={picked} />
          {/if}
        {/if}
      </div>
      <div class="inspector">
        {#if inspection}
          <InspectorPanel {inspection} displayed={picked && picked.samples <= MAX_INSPECTED ? picked.displayed : null} {locale} />
        {:else}
          <p class="hint">{t('pickHint')}</p>
        {/if}
      </div>
    </section>
  {:else}
    <div bind:this={backstageEl}></div>
  {/if}
</article>

<style>
  .step { width: 100%; max-width: 980px; margin: 0 auto; padding: 24px 24px 48px; display: flex; flex-direction: column; gap: 40px; }
  .head h1 { margin: 0; font-size: 2rem; }
  .kicker { margin: 0 0 6px; color: var(--text-dim); font-size: 0.85rem; letter-spacing: 0.02em; }
  section { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
  h2 { margin: 0; display: flex; align-items: center; gap: 10px; font-size: 1.25rem; }
  .n { display: inline-grid; place-items: center; width: 1.7em; height: 1.7em; border-radius: 50%; background: var(--or); color: var(--encre); font-size: 0.85rem; flex: none; }
  .prose { max-width: 68ch; color: var(--text); }
  .prose :global(p:last-child) { margin-bottom: 0; }
  .lead { font-size: 1.08rem; }
  .extras { display: flex; flex-direction: column; gap: 8px; max-width: 68ch; }
  .bridge { margin: 0; color: var(--text-dim); font-size: 0.88rem; }
  details summary { cursor: pointer; color: var(--text-dim); font-size: 0.9rem; }
  details pre { font-family: var(--font-mono); background: var(--surface); border: 1px solid var(--border); padding: 8px 12px; border-radius: 6px; overflow: auto; }

  .render-row { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 16px; align-items: start; }
  .render-box { width: 100%; max-height: 70vh; background: var(--render-bg); border-radius: var(--radius); overflow: hidden; }
  .side { display: flex; flex-direction: column; gap: 12px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 12px; }
  .side :global(label) { grid-template-columns: 1fr 3.5rem !important; }
  .side :global(label .name) { grid-column: 1 / -1; }
  .goto { background: var(--surface-2); border: 1px solid var(--accent); color: var(--accent); border-radius: var(--radius); padding: 8px 10px; cursor: pointer; text-align: left; font-size: 0.85rem; }

  .stage { height: min(62vh, 560px); background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; }
  .stage.ppm { height: min(50vh, 420px); }
  .inspector { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 8px 10px; }
  .hint { margin: 0; color: var(--text-dim); font-size: 0.85rem; }

  @media (max-width: 800px) {
    .step { padding: 16px 12px 32px; gap: 32px; }
    .head h1 { font-size: 1.5rem; }
    .lead { font-size: 1rem; }
    .render-row { grid-template-columns: 1fr; }
    .render-box { max-height: none; }
    .stage { height: 75vw; min-height: 300px; }
    .stage.ppm { height: 60vw; }
  }
</style>
