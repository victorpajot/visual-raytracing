<script lang="ts">
  /**
   * Une étape se lit en quatre onglets, dans l'ordre pédagogique :
   * 1. le concept en mots simples, 2. sa traduction en Python, 3. le rendu, 4. les coulisses.
   * Les mêmes onglets sur téléphone et sur desktop. Le rendu reste visible en vignette dans les
   * coulisses (on y clique un pixel pour l'inspecter), et les réglages restent sous la main.
   */
  import { isSphere } from '../engine/scene';
  import { pythonFor, startValues, type Figure, type Locale, type ParamValues, type StepModule } from '../steps/types';
  import { typo, typoDeep } from './typo';
  import { findOperation, opAnchor, type OpId } from '../steps/operations';
  import { BOOKS, bookVolumeUrl } from '../steps/book';
  import { planEntries } from '../steps/plan';
  import { navigate, routeUrl, OPERATIONS } from './router.svelte';
  import { uiText } from './i18n.svelte';
  import { tabsOf, TAB_KEYS } from './tabs';
  import { lesson } from './ui.svelte';
  import { noteRead } from './lastRead.svelte';
  import RenderView from './RenderView.svelte';
  import SettingsDrawer from './SettingsDrawer.svelte';
  import { visibleParams } from './Controls.svelte';
  import CodeView from './CodeView.svelte';
  import Prose from './Prose.svelte';
  import PixelGrid from './figures/PixelGrid.svelte';
  import RayThroughPixel from './figures/RayThroughPixel.svelte';
  import FocalFigure from './figures/FocalFigure.svelte';
  import SphereHitFigure from './figures/SphereHitFigure.svelte';
  import SphereBasicsFigure from './figures/SphereBasicsFigure.svelte';
  import RayTFigure from './figures/RayTFigure.svelte';
  import RayPixel00 from './figures/RayPixel00.svelte';
  import SphereHit from './figures/SphereHit.svelte';
  import NormalBasicsFigure from './figures/NormalBasicsFigure.svelte';
  import NormalPaintFigure from './figures/NormalPaintFigure.svelte';
  import ClosestHitFigure from './figures/ClosestHitFigure.svelte';
  import NormalCase from './figures/NormalCase.svelte';
  import AliasEdgeFigure from './figures/AliasEdgeFigure.svelte';
  import SampleSquareFigure from './figures/SampleSquareFigure.svelte';
  import ConvergenceFigure from './figures/ConvergenceFigure.svelte';
  import AntialiasCase from './figures/AntialiasCase.svelte';
  import LobeFigure from './figures/LobeFigure.svelte';
  import WalkFigure from './figures/WalkFigure.svelte';
  import DiffuseCase from './figures/DiffuseCase.svelte';
  import LambertCase from './figures/LambertCase.svelte';
  import AcneFigure from './figures/AcneFigure.svelte';
  import GammaBarFigure from './figures/GammaBarFigure.svelte';
  import MetalLightFigure from './figures/MetalLightFigure.svelte';
  import MirrorVsMatteFigure from './figures/MirrorVsMatteFigure.svelte';
  import MirrorFigure from './figures/MirrorFigure.svelte';
  import MetalCase from './figures/MetalCase.svelte';
  import GlassLightFigure from './figures/GlassLightFigure.svelte';
  import RefractFigure from './figures/RefractFigure.svelte';
  import GlassCase from './figures/GlassCase.svelte';
  import CameraFigure from './figures/CameraFigure.svelte';
  import FovFigure from './figures/FovFigure.svelte';
  import CameraCase from './figures/CameraCase.svelte';
  import DofFigure from './figures/DofFigure.svelte';
  import DefocusImageFigure from './figures/DefocusImageFigure.svelte';
  import DefocusCase from './figures/DefocusCase.svelte';
  import FinalTourFigure from './figures/FinalTourFigure.svelte';
  import FinalMapFigure from './figures/FinalMapFigure.svelte';
  import FinalDepthFigure from './figures/FinalDepthFigure.svelte';
  import FinalCase from './figures/FinalCase.svelte';
  import OslShaderCallFigure from './figures/OslShaderCallFigure.svelte';
  import OslBsdfFigure from './figures/OslBsdfFigure.svelte';
  import OslClosureFigure from './figures/OslClosureFigure.svelte';
  import OslNetworkFigure from './figures/OslNetworkFigure.svelte';
  import OslLinksFigure from './figures/OslLinksFigure.svelte';
  import FlowFigure from './figures/FlowFigure.svelte';
  import { ideaFlows } from './figures/oslIdea';
  import LobeChoiceFigure from './figures/LobeChoiceFigure.svelte';
  import OslEditorFigure from './figures/OslEditorFigure.svelte';
  import OslCase from './figures/OslCase.svelte';
  import { CASES, FIGURES } from './figures/extra';
  import OslNotes from './figures/OslNotes.svelte';
  // Three.js chargé à la demande : la page s'affiche sans attendre la vue 3D.
  const backstage3d = import('./backstage/Backstage3D.svelte');
  import InspectorPanel from './backstage/InspectorPanel.svelte';
  import PpmView from './backstage/PpmView.svelte';
  import Section2D from './backstage/Section2D.svelte';
  import { inspectPixel, MAX_INSPECTED, type Inspection } from './inspector';
  import type { Pick } from './RenderView.svelte';
  import type { Tab } from './tabs';

  let {
    step,
    locale,
    nextStep,
    prevStep,
    onStep,
    onBack,
    back,
    onTab,
  }: { step: StepModule; locale: Locale; /** Les leçons voisines dans le parcours. */ nextStep?: StepModule; prevStep?: StepModule; onStep: (id: string) => void; onBack?: () => void; /** Où ramène le retour d'une leçon bonus. */ back?: { lesson: boolean; name: string }; onTab: (tab: Tab) => void } = $props();
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);
  // Les textes de la leçon passent par Prose (qui applique la typo française sans toucher au `code`) ;
  // les titres et libellés rendus en texte nu la reçoivent ici.
  const tx = $derived(typoDeep(step.texts[locale]));
  const bookUrl = $derived(step.book ? bookVolumeUrl(step.book.volume) + (step.book.anchor ? '#' + step.book.anchor : '') : '');

  // Valeurs initiales seulement : la vue est recréée à chaque changement d'étape ({#key} dans App).
  // svelte-ignore state_referenced_locally
  let values = $state<ParamValues>(startValues(step));
  const scene = $derived(step.scene(values));
  const sectionScene = $derived(step.sectionScene?.(values) ?? scene);
  const options = $derived(step.backstageOptions?.(values) ?? {});
  const python = $derived(pythonFor(step, values));
  // Cas pratique actif : le premier dont les réglages correspondent aux valeurs courantes.
  const activeCase = $derived(
    step.cases ? step.cases.findIndex((c) => Object.entries(c).every(([k, v]) => values[k] === v)) : -1,
  );
  const caseLabel = $derived(
    activeCase >= 0 && tx.cases?.[activeCase] ? `${t('practice')} ${activeCase + 1} · ${tx.cases[activeCase].title}` : '',
  );
  const aspect = $derived(scene.camera.aspectRatio);

  let renderWidth = $state(0);
  let picked = $state<Pick | null>(null);
  // Sections des onglets Idée et Formule repliées (clé = étape:section). Tout est ouvert au départ, sauf la
  // dérivation « D'où vient l'équation », un détour pour le lecteur pressé (Victor, PR 58).
  let folded = $state<Record<string, boolean>>({});
  const CLOSED_BY_DEFAULT = new Set(['f.why']);
  const fkey = (k: string) => `${step.id}:${k}`;
  const isOpen = (k: string) => {
    const f = folded[fkey(k)];
    return f === undefined ? !CLOSED_BY_DEFAULT.has(k) : !f;
  };
  const toggle = (k: string) => (folded[fkey(k)] = isOpen(k));
  // « Les opérations » : chaque ligne renvoie à son entrée de la page des opérations (ancre #op-<id>).
  const opsUrl = (id?: OpId) => routeUrl(locale, OPERATIONS) + (id ? `#${opAnchor(id)}` : '');
  function goOps(e: MouseEvent, id?: OpId) {
    e.preventDefault();
    navigate({ stepId: OPERATIONS }, id ? opAnchor(id) : '');
  }
  // Une nouvelle scène invalide la sélection : les chemins ne correspondraient plus.
  $effect(() => {
    void scene;
    picked = null;
  });
  // RenderView renvoie la sélection à chaque passe : l'inspecteur suit le rendu (jusqu'à MAX_INSPECTED samples).
  const inspection = $derived<Inspection | null>(
    picked && picked.samples > 0 ? inspectPixel($state.snapshot(scene) as typeof scene, picked, picked.samples) : null,
  );

  const tabs = $derived(tabsOf(step));
  // L'onglet courant vient de l'en-tête (menu « Étape ») ; repli sur le premier s'il n'existe pas ici.
  const tab = $derived<Tab>(tabs.includes(lesson.tab) ? lesson.tab : 'concept');
  // L'accueil propose « Continuer » vers la dernière étape ouverte.
  $effect(() => noteRead(step.id, tab));
  // Les cas pratiques ont leur propre onglet ; sans cas, la section reste vide et l'onglet Idée garde tout.
  const practiceTab = $derived(tabs.includes('practice'));
  // Familles de rayons affichées dans la vue 3D. Rebonds et ciel n'existent qu'en path tracing ;
  // une leçon dit lesquels cocher d'entrée (step.backstageLayers) : sans eux, les coulisses d'une
  // leçon sur les rebonds ne montreraient aucun rebond.
  let layers = $state({ camera: true, bounces: false, sky: false, normals: false });
  const hasPaths = $derived((scene.render.integrator ?? 'path') === 'path');
  const hasLamp = $derived(Object.values(scene.materials).some((m) => m.type === 'light'));
  let layersFor = '';
  $effect(() => {
    if (layersFor === step.id) return;
    layersFor = step.id;
    layers = { camera: true, bounces: false, sky: false, normals: false, ...step.backstageLayers };
  });
  // Étape 4 : le rendu peint les normales ; la vue 3D peut dessiner celles des points touchés.
  const paintsNormals = $derived(scene.render.integrator === 'normals');
  // Avant l'antialiasing (un sample, pas de rebond), l'inspecteur parle avec les mots de la leçon (Victor, PR 55).
  const simpleInspector = $derived(!hasPaths && scene.render.samplesPerPixel === 1);
  const layerDefs = $derived(
    [
      { k: 'camera' as const, color: '#f2ecd8', label: t('layerCamera') },
      ...(paintsNormals ? [{ k: 'normals' as const, color: 'linear-gradient(90deg, #ff7a7a, #7aff7a, #7a7aff)', label: t('layerNormals') }] : []),
      ...(hasPaths
        ? [
            { k: 'bounces' as const, color: '#ffa94d', label: t('layerBounces') },
            { k: 'sky' as const, color: '#8fd3ff', label: t(hasLamp ? 'layerLamp' : 'layerSky') },
          ]
        : []),
    ],
  );
  // Les coulisses (Three.js, coupe, PPM) ne sont montées qu'à la première ouverture de l'onglet.
  let backstageOpened = $state(false);
  $effect(() => {
    if (tab === 'backstage') backstageOpened = true;
  });
  const nextTab = $derived(tabs[tabs.indexOf(tab) + 1]);
  const prevTab = $derived(tabs[tabs.indexOf(tab) - 1]);
  /** « 7. Métal » : une leçon voisine, dans le pied de page. */
  function lessonName(s: StepModule): string {
    const n = planEntries.find((e) => e.step?.id === s.id)?.n;
    const title = s.texts[locale].title;
    const shown = locale === 'fr' ? typo(title) : title;
    return n === undefined ? shown : `${n}. ${shown}`;
  }
</script>

{#snippet subHead(key: string, num: number, label: string)}
  <button class="sub-head" aria-expanded={isOpen(key)} onclick={() => toggle(key)}>
    <span class="pn">{num}</span>
    <span class="pt">{label}</span>
    <span class="chev" aria-hidden="true">{isOpen(key) ? '▾' : '▸'}</span>
  </button>
{/snippet}

{#snippet figure(fig: Figure)}
  {#if fig === 'pixelGrid'}<PixelGrid {locale} />{:else if fig === 'rayThroughPixel'}<RayThroughPixel {locale} />{:else if fig === 'focal'}<FocalFigure {locale} />{:else if fig === 'sphereBasics'}<SphereBasicsFigure {locale} />{:else if fig === 'rayT'}<RayTFigure {locale} />{:else if fig === 'sphereHit'}<SphereHitFigure {locale} />{:else if fig === 'normalBasics'}<NormalBasicsFigure {locale} />{:else if fig === 'normalPaint'}<NormalPaintFigure {locale} />{:else if fig === 'closestHit'}<ClosestHitFigure {locale} />{:else if fig === 'aliasEdge'}<AliasEdgeFigure {locale} />{:else if fig === 'sampleSquare'}<SampleSquareFigure {locale} />{:else if fig === 'convergence'}<ConvergenceFigure {locale} />{:else if fig === 'lobe'}<LobeFigure {locale} />{:else if fig === 'randomWalk'}<WalkFigure {locale} mode="walk" />{:else if fig === 'maxDepth'}<WalkFigure {locale} mode="depth" />{:else if fig === 'acneBall'}<AcneFigure {locale} />{:else if fig === 'lobeCosine'}<LobeFigure {locale} material="lambert" />{:else if fig === 'gammaBar'}<GammaBarFigure {locale} />{:else if fig === 'metalLight'}<MetalLightFigure {locale} />{:else if fig === 'mirrorBounce'}<MirrorVsMatteFigure {locale} />{:else if fig === 'reflectVector'}<MirrorFigure {locale} />{:else if fig === 'lobeMetal'}<LobeFigure {locale} material="metal" />{:else if fig === 'glassLight'}<GlassLightFigure {locale} />{:else if fig === 'refractEnter'}<RefractFigure {locale} mode="enter" />{:else if fig === 'refractExit'}<RefractFigure {locale} mode="exit" />{:else if fig === 'fresnel'}<RefractFigure {locale} mode="fresnel" />{:else if fig === 'cameraAim'}<CameraFigure {locale} mode="aim" />{:else if fig === 'cameraUp'}<CameraFigure {locale} mode="up" />{:else if fig === 'cameraAxes'}<CameraFigure {locale} mode="axes" />{:else if fig === 'fov'}<FovFigure {locale} />{:else if fig === 'dofLens'}<DofFigure {locale} mode="lens" />{:else if fig === 'dofDisk'}<DofFigure {locale} mode="disk" />{:else if fig === 'dofImage'}<DefocusImageFigure {locale} />{:else if fig === 'finalTour'}<FinalTourFigure {locale} />{:else if fig === 'finalMap'}<FinalMapFigure {locale} />{:else if fig === 'finalDepth'}<FinalDepthFigure {locale} />{:else if fig === 'oslShaderCall'}<OslShaderCallFigure {locale} />{:else if fig === 'oslBsdf'}<OslBsdfFigure {locale} />{:else if fig === 'oslClosure'}<OslClosureFigure {locale} />{:else if fig === 'oslNetwork'}<OslNetworkFigure {locale} />{:else if fig === 'oslLinks'}<OslLinksFigure {locale} />{:else if fig === 'oslRenderers'}<FlowFigure flow={ideaFlows[locale].renderers} />{:else if fig === 'oslMaterialX'}<FlowFigure flow={ideaFlows[locale].materialx} />{:else if fig === 'lobeChoice'}<LobeChoiceFigure {locale} />{:else if FIGURES[fig]}{@const extra = FIGURES[fig]}<extra.is {locale} {...extra.props} />{/if}
{/snippet}

{#snippet fold(key: string, label: string)}
  <button class="fold" aria-expanded={isOpen(key)} onclick={() => toggle(key)}><span class="ft">{label}</span><span class="chev" aria-hidden="true">{isOpen(key) ? '▾' : '▸'}</span></button>
{/snippet}

{#snippet casesBlock()}
  {#if tx.practice && !tx.cases}
    <div class="practice" class:folded={!isOpen('practice')}>
      <h3>{@render fold('practice', t('practice'))}</h3>
      {#if isOpen('practice')}<Prose text={tx.practice} />{/if}
    </div>
  {:else if tx.cases}
    {#each tx.cases as c, n (n)}
      <div class="practice" class:on={activeCase === n} class:folded={!isOpen(`case${n}`)}>
        <h3>{@render fold(`case${n}`, `${t('practice')} ${n + 1} · ${c.title}`)}</h3>
        {#if isOpen(`case${n}`)}
        {#if c.text}<Prose text={c.text} />{/if}
        {#if c.formula}<pre class="case-formula">{c.formula}</pre>{/if}
        {#if c.worked === 'rayPixel00'}<RayPixel00 {locale} {values} />{:else if c.worked === 'background'}<RayPixel00 {locale} {values} only="color" />{:else if c.worked === 'sphereHit'}<SphereHit {locale} {values} />{:else if c.worked === 'normalAt'}<NormalCase {locale} {values} part="normal" />{:else if c.worked === 'normalPaint'}<NormalCase {locale} {values} part="paint" />{:else if c.worked === 'closest'}<NormalCase {locale} {values} part="closest" />{:else if c.worked === 'samples'}<AntialiasCase {locale} {values} part="samples" />{:else if c.worked === 'mean'}<AntialiasCase {locale} {values} part="mean" />{:else if c.worked === 'bounce'}<DiffuseCase {locale} {values} part="bounce" />{:else if c.worked === 'walk'}<DiffuseCase {locale} {values} part="walk" />{:else if c.worked === 'acne'}<LambertCase {locale} bind:values part="acne" />{:else if c.worked === 'cosine'}<LambertCase {locale} bind:values part="cosine" />{:else if c.worked === 'gamma'}<LambertCase {locale} bind:values part="gamma" />{:else if c.worked === 'mirror'}<MetalCase {locale} bind:values part="mirror" />{:else if c.worked === 'fuzz'}<MetalCase {locale} bind:values part="fuzz" />{:else if c.worked === 'glassCross'}<GlassCase {locale} bind:values part="cross" />{:else if c.worked === 'glassShare'}<GlassCase {locale} bind:values part="share" />{:else if c.worked === 'cameraBuild'}<CameraCase {locale} bind:values part="build" />{:else if c.worked === 'cameraRay'}<CameraCase {locale} bind:values part="ray" />{:else if c.worked === 'defocusRays'}<DefocusCase {locale} bind:values part="rays" />{:else if c.worked === 'defocusBlur'}<DefocusCase {locale} bind:values part="blur" />{:else if c.worked === 'finalPath'}<FinalCase {locale} bind:values part="path" />{:else if c.worked === 'finalCost'}<FinalCase {locale} bind:values part="cost" />{:else if c.worked === 'oslMix'}<OslCase {locale} bind:values part="mix" />{:else if c.worked === 'oslGlass'}<OslCase {locale} bind:values part="glass" />{:else if c.worked === 'oslTiles'}<OslCase {locale} bind:values part="tiles" />{:else if c.worked && CASES[c.worked]}{@const extra = CASES[c.worked]!}<extra.is {locale} bind:values part={extra.part as never} />{/if}
        {#if step.cases?.[n]}
          {#if activeCase === n}
            <p class="case-on">✓ {t('caseShown')}</p>
          {:else}
            <button onclick={() => { values = { ...values, ...step.cases![n] }; }}>{t('caseUse')}</button>
          {/if}
        {/if}
        {/if}
      </div>
    {/each}
  {/if}
{/snippet}

<article class="step">
  <div class="panels" data-tab={tab}>
    <section class="concept">
      {#if tx.ideas}
        <div class="idea" class:folded={!isOpen('idea')}>
          <h3>{@render fold('idea', t('idea'))}</h3>
          {#if isOpen('idea')}
          <ul>
            {#each tx.ideas as idea, n (n)}
              {@const m = idea.match(/^\*\*(.+?)\*\*\s*(.*)$/s)}
              <li>
                {#if m}
                  <!-- Le titre de l'idée sur sa propre ligne, en titre ; le texte en dessous. -->
                  <div class="idea-title"><Prose text={`**${m[1].replace(/[.:]\s*$/, '')}**`} /></div>
                  {#if m[2]}<div class="idea-body"><Prose text={m[2]} /></div>{/if}
                {:else}
                  <Prose text={idea} />
                {/if}
                <!-- Le schéma sous la puce qu'il illustre (il se replie avec la section). -->
                {#if step.ideaFigures?.[n]}<div class="idea-fig">{@render figure(step.ideaFigures[n])}</div>{/if}
              </li>
            {/each}
          </ul>
          {/if}
        </div>
      {:else if tx.concept}
        <div class="prose lead"><Prose text={tx.concept} /></div>
      {/if}
      {#if !practiceTab}{@render casesBlock()}{/if}
      {#if tx.formula || tx.bridge}
        <div class="extras">
          {#if tx.formula}
            <details><summary>{t('formula')}</summary><pre>{tx.formula}</pre></details>
          {/if}
          {#if tx.bridge}
            <div class="bridge" class:folded={!isOpen('bridge')}><h3>{@render fold('bridge', t('bridge'))}</h3>{#if isOpen('bridge')}<Prose text={tx.bridge} />{/if}</div>
          {/if}
        </div>
      {/if}
    </section>
    <!-- L'onglet « Formule » : la formule quitte l'onglet Idée dès que l'étape en a une (Victor, 2026-12-16). -->
    <section class="concept formulas">
        {#if tx.formulaSection}
          {@const f = tx.formulaSection}
          <!-- La formule clé, en grand, puis ses termes et ses opérations. -->
          <section class="formula" class:folded={!isOpen('formula')}>
            <h3>{@render fold('formula', t('formulaTitle'))}</h3>
            {#if isOpen('formula')}
            <!-- Les morceaux séparés par trois espaces passent à la ligne un par un quand la place manque. -->
            <div class="expr">{#each f.expr.split(/ {3,}/) as part, i (i)}<span class="part"><Prose text={part} /></span>{/each}</div>
            {#if f.read}<div class="read"><Prose text={f.read} /></div>{/if}
            {#if step.formulaFigure}<div class="idea-fig">{@render figure(step.formulaFigure)}</div>{/if}
            <!-- Sous-sections numérotées, chacune dans son cadre et repliable : les termes, les opérations, (d'où vient l'équation), l'exemple.
                 La dérivation vient après les termes et les opérations : on sait lire les symboles et le produit scalaire avant de la suivre (Victor, PR 54). -->
            {@const nOps = f.ops ? 2 : 1}
            <section class="sub" class:open={isOpen('f.terms')}>
              {@render subHead('f.terms', 1, t('formulaTerms'))}
              {#if isOpen('f.terms')}
                <dl>
                  {#each f.terms as term, n (n)}
                    <div class="term"><dt><span class="sym"><Prose text={term.sym} /></span><span class="name"><Prose text={term.name} inline /></span></dt><dd><Prose text={term.text} /></dd></div>
                  {/each}
                </dl>
              {/if}
            </section>
            {#if f.ops}
              <section class="sub ops" class:open={isOpen('f.ops')}>
                {@render subHead('f.ops', 2, t('formulaOps'))}
                {#if isOpen('f.ops')}
                  <!-- Une ligne par opération : le symbole de la leçon, le nom, une phrase, et le lien vers l'entrée de la page des opérations (Victor, 2026-12-14). -->
                  <dl>
                    {#each f.ops as ref, n (n)}
                      {@const op = findOperation(ref.op)}
                      {@const ot = op.texts[locale]}
                      <div class="term"><dt><span class="sym"><Prose text={ref.sym ?? ot.sym} /></span><span class="name"><Prose text={ot.name} inline /></span></dt><dd><Prose text={ref.text ?? ot.what} /> <a class="op-link" href={opsUrl(ref.op)} onclick={(e) => goOps(e, ref.op)}>{t('operations')} ›</a></dd></div>
                    {/each}
                  </dl>
                  <p class="ops-all"><a href={opsUrl()} onclick={(e) => goOps(e)}>{t('opsAll')} ›</a></p>
                {/if}
              </section>
            {/if}
            {#if f.derivation}
              <section class="sub" class:open={isOpen('f.why')}>
                {@render subHead('f.why', nOps + 1, t('formulaWhy'))}
                {#if isOpen('f.why')}
                  <ol class="why">
                    {#each f.derivation as line, n (n)}
                      <li><Prose text={line.text} />{#if line.math}<div class="why-math"><Prose text={line.math} /></div>{/if}</li>
                    {/each}
                  </ol>
                {/if}
              </section>
            {/if}
            {#if f.example}
              <section class="sub" class:open={isOpen('f.example')}>
                {@render subHead('f.example', nOps + (f.derivation ? 2 : 1), t('formulaExample'))}
                {#if isOpen('f.example')}<div class="example"><Prose text={f.example} /></div>{/if}
              </section>
            {/if}
            {/if}
          </section>
        {/if}
    </section>
    <!-- L'onglet « Cas pratiques » : les cas quittent Concept dès que l'étape en a, étape 1 comprise (Victor, 2026-12-14). -->
    <section class="concept cases">
      {#if practiceTab}{@render casesBlock()}{/if}
    </section>

    {#if python}
      <section class="code">
        {#if tx.code}<div class="prose"><Prose text={tx.code} /></div>{/if}
        {#if caseLabel}<p class="case-note">{caseLabel}</p>{/if}
        {#key python.file}<CodeView source={python.source} file={python.file} {locale} />{/key}
      </section>
    {/if}

    <div class="intro render-intro">
      {#if caseLabel}<p class="case-note">{caseLabel}</p>{/if}{#if tx.render}<div class="prose"><Prose text={tx.render} /></div>{/if}
      <!-- Une leçon peut remplacer le rendu par un schéma qui rend lui-même son image (l'éditeur OSL). -->
      {#if step.renderFigure === 'oslEditor' && tab === 'render'}<div class="render-fig"><OslEditorFigure {locale} /></div>
      {:else if step.renderFigure && step.renderFigure !== 'oslEditor' && tab === 'render'}{@const plot = FIGURES[step.renderFigure]}{#if plot}<div class="render-fig"><plot.is {locale} {values} {...plot.props} /></div>{/if}{/if}
    </div>
    <div class="intro backstage-intro">
      {#if tx.backstage}<div class="prose"><Prose text={tx.backstage} /></div>{/if}
      {#if step.backstageFigure === 'oslNotes' && backstageOpened}<div class="render-fig"><OslNotes {locale} /></div>{/if}
    </div>

    {#if !step.renderFigure}
    <div class="render-box" style:aspect-ratio={aspect}>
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
    </div>
    {/if}
    {#if picked && tab === 'render'}
      <div class="side">
        <div class="pixel-card">
          <h3>{t('pixel')} ({picked.i}, {picked.j})</h3>
          <code class="addr">image[{picked.j}][{picked.i}]</code>
          {#if inspection}
            <div class="value">
              <i style:background={`rgb(${picked.displayed.join(' ')})`}></i>
              <code>[<span class="r">{inspection.mean[0].toFixed(3)}</span>, <span class="g">{inspection.mean[1].toFixed(3)}</span>, <span class="b">{inspection.mean[2].toFixed(3)}</span>]</code>
            </div>
            <p class="bytes">{t('in8bits')}{t('colon')} <code>{picked.displayed.join(' ')}</code></p>
          {/if}
        </div>
      </div>
    {/if}

    {#if step.backstage !== 'none'}
      <div class="stage" class:ppm={step.backstage === 'ppm'}>
        {#if backstageOpened}
          {#if step.backstage === '3d'}
            {#await backstage3d then { default: Backstage3D }}
              <Backstage3D {scene} {inspection} {renderWidth} raysPercent={options.raysPercent ?? 0} frameLookat={options.frameLookat} frameScene={options.frameScene} boxes={options.boxes} {layers} />
            {/await}
            {#if options.raysPercent}
              <div class="layers" role="group" aria-label={t('layersLabel')}>
                {#each layerDefs as l (l.k)}
                  <label><input type="checkbox" bind:checked={layers[l.k]} /><i style:background={l.color}></i>{l.label}</label>
                {/each}
                {#if hasPaths && layers.sky}<p>{t(hasLamp ? 'lampNote' : 'skyNote')}</p>{/if}
              </div>
            {/if}
          {:else if step.backstage === 'section2d'}
            <Section2D scene={sectionScene} angle={options.sectionRayAngle ?? 0} {locale} />
          {:else if step.backstage === 'ppm'}
            <PpmView {scene} selected={picked} />
          {/if}
        {/if}
      </div>
      {#if step.backstageExtra === 'section2d'}
        <div class="stage extra">
          {#if backstageOpened}<Section2D scene={sectionScene} angle={options.sectionRayAngle ?? 0} {locale} />{/if}
        </div>
      {/if}
      <!-- L'inspecteur de chemins ; l'aide « voir ses rayons » n'a pas de sens à l'étape 1 (PPM, pas de rayon). -->
      {#if inspection || step.backstage !== 'ppm'}
        <div class="inspector">
          {#if inspection}
            <InspectorPanel {inspection} displayed={picked && picked.samples <= MAX_INSPECTED ? picked.displayed : null} {locale} simple={simpleInspector} oneRay={!hasPaths} kinds={scene.prims.map((p) => (isSphere(p) && p.radius > 100 ? 'ground' : 'sphere'))} />
          {:else}
            <p class="hint">{t('pickHint')}</p>
          {/if}
        </div>
      {/if}
    {/if}
  </div>

  <!--
    Pied de page, rangé par nature de lien, du plus attendu au plus lointain (Victor, 2026-12-31, harmonisé avec visual-ia) :
    1. les étapes (onglets), la suivante étant le seul bouton plein de la page ; 2. « Pour aller plus loin » : le livre ;
    3. les leçons voisines. Ce qui ramène en arrière est à gauche, ce qui fait avancer est à droite.
  -->
  <nav class="nav">
    {#if prevTab || nextTab}
      <div class="row">
        {#if prevTab}
          <button class="nav-btn left" onclick={() => onTab(prevTab)}>←&nbsp;<span class="pfx">{t('prev')}{t('colon')}&nbsp;</span>{t(TAB_KEYS[prevTab])}</button>
        {/if}
        {#if nextTab}
          <button class={['nav-btn right primary', { solo: !prevTab }]} onclick={() => onTab(nextTab)}>
            <span class="nav-kicker">{t('nextStep')}</span>
            <span class="name">{t(TAB_KEYS[nextTab])}&nbsp;→</span>
          </button>
        {/if}
      </div>
    {/if}
    {#if step.book}
      <section class="more">
        <h3 class="nav-kicker">{t('reference')}</h3>
        <a class="nav-card" href={bookUrl} target="_blank" rel="noopener">
          <span class="name">{t('book')}{t('colon')} {#if step.book.chapterTo}{t('chapters')} {step.book.chapter} {step.book.chapterTo - step.book.chapter > 1 ? (locale === 'fr' ? 'à' : 'to') : t('and')} {step.book.chapterTo}{:else}{t('chapter')} {step.book.chapter}{/if}&nbsp;↗</span>
          <span class="teaser">{BOOKS[step.book.volume].title} (v{step.book.version})</span>
        </a>
      </section>
    {/if}
    {#if onBack && back}
      <!-- Leçon bonus, hors parcours : pas de voisines, un retour vers la leçon d'où l'on vient. -->
      <div class="row lessons">
        <button class="nav-card left" onclick={onBack}>
            <span class="nav-kicker">←&nbsp;{t(back.lesson ? 'backToLesson' : 'backTo')}</span>
            <span class="name">{back.name}</span>
          </button>
      </div>
    {/if}
    {#if prevStep || nextStep}
      <div class="row lessons">
        {#if prevStep}
          <button class="nav-card left" onclick={() => onStep(prevStep.id)}>
            <span class="nav-kicker">←&nbsp;{t('prevLesson')}</span>
            <span class="name">{lessonName(prevStep)}</span>
          </button>
        {/if}
        {#if nextStep}
          <button class="nav-card right" onclick={() => onStep(nextStep.id)}>
            <span class="nav-kicker">{t('nextLesson')}&nbsp;→</span>
            <span class="name">{lessonName(nextStep)}</span>
          </button>
        {/if}
      </div>
    {/if}
  </nav>

  <!-- Pas de panneau Réglages sur un onglet qui n'a aucun réglage (leçon OSL : ils ne servent qu'aux cas pratiques). -->
  {#if visibleParams(step, tab).length}<SettingsDrawer {step} {locale} {tab} bind:values />{/if}
</article>

<style>
  .step { width: 100%; max-width: 1080px; flex: 1 0 auto; margin: 0 auto; padding: 24px 24px 40px; display: flex; flex-direction: column; gap: 18px; }
  .render-fig { margin-top: 18px; }


  /* Chaque onglet affiche ses éléments ; le rendu et les réglages servent à deux onglets. */
  .panels { display: grid; gap: 14px 16px; grid-template-columns: minmax(0, 1fr) 300px; align-items: start; }
  .panels > * { display: none; min-width: 0; }
  [data-tab='concept'] .concept:not(.cases):not(.formulas),
  [data-tab='formula'] .formulas,
  [data-tab='practice'] .cases,
  [data-tab='code'] .code { display: flex; grid-column: 1 / -1; }
  [data-tab='render'] .render-intro,
  [data-tab='backstage'] .backstage-intro { display: block; grid-column: 1 / -1; }
  [data-tab='render'] .render-box { display: block; grid-column: 1; grid-row: 2 / span 2; }
  [data-tab='render'] .side { display: flex; grid-column: 2; grid-row: 2; }
  [data-tab='backstage'] .stage { display: block; grid-column: 1; grid-row: 2 / span 3; }
  [data-tab='backstage'] .render-box { display: block; grid-column: 2; grid-row: 2; }
  [data-tab='backstage'] .render-box :global(.hud) { display: none; }
  [data-tab='backstage'] .side { display: flex; grid-column: 2; grid-row: 3; }
  [data-tab='backstage'] .stage.extra { display: block; grid-column: 1 / -1; grid-row: auto; height: min(50vh, 420px); }
  [data-tab='backstage'] .inspector { display: block; grid-column: 1 / -1; }
  /* Collé en bas : sur un contenu court, le pied de page reste au bas de l'écran. */
  .nav { display: flex; flex-direction: column; gap: 12px; margin-top: auto; padding-top: 20px; border-top: 1px solid var(--trait); }
  .nav .row { display: grid; grid-template-columns: 1fr 1fr; align-items: center; gap: 10px; }
  .nav .left { grid-column: 1; justify-self: start; text-align: left; }
  .nav .right { grid-column: 2; justify-self: end; text-align: right; }

  section { flex-direction: column; gap: 16px; }
  /* Les sections du concept respirent : quelques lignes d'air entre chacune (Victor). */
  .concept { gap: 44px; }
  .prose { max-width: 68ch; color: var(--text); }
  .prose :global(p:last-child) { margin-bottom: 0; }
  .lead { font-size: 1.08rem; }
  /* Titre de section cliquable, centré, le chevron juste après : replie ou déplie la section. */
  h3 > button.fold { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 8px; width: 100%; padding: 0; background: none; border: none; border-radius: 0; cursor: pointer; color: inherit; font: inherit; text-transform: inherit; letter-spacing: inherit; text-align: center; }
  .fold .ft { grid-column: 2; }
  .fold .chev { grid-column: 3; justify-self: start; font-size: 0.75rem; color: var(--text-dim); }
  .folded h3 { margin-bottom: 0; }
  /* Chaque titre de section dans un cadre sur toute la largeur de la section, de la couleur de la section. */
  .idea h3, .practice h3, .formula h3, .bridge h3 { padding: 9px 14px; border: 1px solid color-mix(in srgb, currentColor 60%, transparent); border-radius: 8px; background: color-mix(in srgb, currentColor 7%, var(--surface)); }
  .idea, .practice { max-width: 72ch; border-left: 3px solid var(--or); padding: 2px 0 2px 14px; }
  .practice { border-left-color: var(--ciel); }
  .idea h3, .practice h3 { margin: 0 0 10px; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--or); }
  .practice h3 { color: var(--ciel); }
  .idea ul { margin: 0; padding-left: 1.1em; display: flex; flex-direction: column; gap: 12px; font-size: 1.02rem; }
  .idea-title :global(p) { font: 700 1.15rem/1.3 var(--font-display); }
  .idea-body { margin-top: 3px; color: var(--sourd); }
  .idea-body :global(strong) { color: var(--text); }
  .idea li::marker { color: var(--or); }
  .idea-fig { margin-top: 10px; }
  .idea :global(p), .practice :global(p) { margin: 0; }
  .practice { display: flex; flex-direction: column; gap: 8px; align-items: flex-start; }
  .practice h3 { align-self: stretch; }
  .practice.on { background: color-mix(in srgb, var(--ciel) 6%, transparent); }
  .formula { max-width: 72ch; border-left: 3px solid var(--texte); padding: 2px 0 2px 14px; display: flex; flex-direction: column; gap: 8px; }
  .formula h3 { margin: 0; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--texte); }
  .formula .expr { padding: 12px 16px; background: var(--surface-2); border-radius: 8px; display: flex; flex-wrap: wrap; column-gap: 28px; row-gap: 4px; }
  .formula .expr .part { min-width: 0; max-width: 100%; }
  /* Un morceau plus long que la ligne passe à la ligne, avec un retrait suspendu (les morceaux courts restent entiers). */
  .formula .expr :global(p) { margin: 0; font: 600 1.35rem/1.4 var(--font-mono); white-space: normal; padding-left: 2ch; text-indent: -2ch; }
  .formula .read :global(p) { margin: 0; color: var(--sourd); }
  /* Un terme : le symbole en pastille mono, son nom en sourd dessous, et l'explication à part, en sourd
     (comme le corps d'une puce de « L'idée ») : trois niveaux qu'on distingue au premier coup d'œil (Victor, 2026-12-14). */
  .formula dl { margin: 0; display: flex; flex-direction: column; gap: 12px; }
  /* Colonne des symboles de largeur fixe : les explications sont alignées d'un terme à l'autre (le nom passe à la ligne au besoin). */
  .formula .term { display: grid; grid-template-columns: 13rem 1fr; gap: 4px 14px; align-items: baseline; }
  .formula dt { display: flex; flex-direction: column; gap: 3px; align-items: flex-start; }
  .formula .sym { display: inline-block; padding: 2px 9px; background: var(--surface-2); border-radius: 6px; }
  .formula .sym :global(p) { margin: 0; font: 600 1rem var(--font-mono); white-space: normal; overflow-wrap: anywhere; }
  .formula .name { font-size: 0.8rem; color: var(--text-dim); padding-left: 2px; }
  .formula dd { margin: 0; color: var(--sourd); }
  .formula dd :global(p) { margin: 0; }
  .formula dd :global(strong) { color: var(--text); }
  /* La ligne d'une opération : la phrase et son lien « Opérations › » sur la même ligne. */
  .ops dd :global(p) { display: inline; }
  .op-link { white-space: nowrap; font-size: 0.85rem; color: var(--link); text-decoration: none; }
  .op-link:hover { text-decoration: underline; }
  .ops-all { margin: 0; padding: 0 12px 12px; font-size: 0.85rem; text-align: right; }
  .ops-all a { color: var(--text-dim); text-decoration: none; }
  .ops-all a:hover { color: var(--link); }
  .formula .example { padding: 0 12px 12px; }
  .formula .example :global(p) { margin: 0; font-family: var(--font-mono); font-size: 0.9rem; }
  /* Sous-sections numérotées de la formule (même allure que les parties du pas à pas). */
  .sub { border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); }
  .sub-head { display: grid; grid-template-columns: 1fr auto auto auto 1fr; align-items: center; gap: 10px; width: 100%; padding: 10px 12px; background: none; border: none; cursor: pointer; color: var(--text); text-align: center; font: inherit; min-height: 44px; }
  .sub-head .pn { grid-column: 2; }
  .sub-head .pt { grid-column: 3; }
  .sub-head .chev { grid-column: 4; }
  .sub-head:hover { background: var(--surface-2); }
  /* Un filet sous le titre d'une sous-section ouverte, pour séparer le titre de son contenu (Victor, 2026-12-14). */
  .sub-head[aria-expanded='true'] { border-bottom: 1px solid var(--border); margin-bottom: 10px; }
  .sub .pn { display: inline-grid; place-items: center; width: 1.7em; height: 1.7em; border-radius: 50%; background: var(--surface-2); color: var(--text-dim); font-size: 0.85rem; flex: none; }
  /* Numéro discret : pas de pastille pleine, juste un cercle fin et un chiffre sourd. */
  .sub .pn { background: none; border: 1px solid var(--border); color: var(--text-dim); font-size: 0.8rem; }
  .sub .pt { font: 600 1rem var(--font-display); }
  .sub .chev { color: var(--text-dim); font-size: 0.75rem; }
  .sub dl { padding: 0 12px 12px; }
  /* « D'où vient l'équation » : une phrase par étape, la ligne de calcul dessous en mono. */
  .why { margin: 0; padding: 0 12px 12px 2.2em; display: flex; flex-direction: column; gap: 10px; }
  .why :global(p) { margin: 0; }
  .why-math { margin-top: 4px; padding: 6px 10px; background: var(--surface-2); border-radius: 6px; font: 600 0.95rem var(--font-mono); white-space: nowrap; overflow-x: auto; }
  .why-math :global(p) { margin: 0; line-height: 1.5; }
  .case-formula { max-width: 100%; overflow-x: auto; box-sizing: border-box; margin: 0; padding: 8px 12px; background: var(--surface-2); border-radius: 8px; font-family: var(--font-mono); font-size: 0.88rem; color: var(--text); white-space: pre; }
  .practice button { background: var(--surface-2); border: 1px solid var(--ciel); color: var(--ciel); border-radius: var(--radius); padding: 6px 12px; cursor: pointer; font-size: 0.85rem; }
  .case-on { margin: 0; color: var(--ciel); font-size: 0.85rem; }
  .case-note { margin: 0 0 6px; color: var(--ciel); font-size: 0.88rem; font-weight: 600; }
  .extras { display: flex; flex-direction: column; gap: 8px; max-width: 72ch; }
  .bridge { color: var(--text-dim); font-size: 0.92rem; border-left: 3px solid var(--or); padding: 2px 0 2px 12px; }
  .bridge h3 { margin: 0 0 8px; font-size: 0.85rem; color: var(--or); text-transform: uppercase; letter-spacing: 0.08em; }
  .bridge :global(p:last-child) { margin-bottom: 0; }
  details summary { cursor: pointer; color: var(--text-dim); font-size: 0.9rem; }
  details pre { font-family: var(--font-mono); background: var(--surface); border: 1px solid var(--border); padding: 8px 12px; border-radius: 6px; overflow: auto; }

  .render-box { width: 100%; max-height: 70vh; background: var(--render-bg); border-radius: var(--radius); overflow: hidden; }
  .side { flex-direction: column; gap: 12px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 12px; }
  .side :global(label) { grid-template-columns: 1fr 3.5rem !important; }
  .side :global(label .name) { grid-column: 1 / -1; }
  .pixel-card { border-top: 1px solid var(--border); padding-top: 10px; display: flex; flex-direction: column; gap: 6px; }
  .pixel-card h3 { margin: 0; font-size: 0.95rem; color: var(--or); }
  .pixel-card code { font-family: var(--font-mono); font-size: 0.85rem; }
  .pixel-card .addr { color: var(--text-dim); }
  .pixel-card .value { display: flex; align-items: center; gap: 8px; }
  .pixel-card i { width: 22px; height: 22px; border-radius: 4px; border: 1px solid var(--border); flex: none; }
  .pixel-card .r { color: #ff6b6b; }
  .pixel-card .g { color: #6bd96b; }
  .pixel-card .b { color: var(--ciel); }
  .bytes { margin: 0; color: var(--text-dim); font-size: 0.8rem; }

  .stage { position: relative; }
  .layers { position: absolute; left: 10px; top: 10px; display: flex; flex-direction: column; gap: 4px; background: rgb(14 16 32 / 0.85); border: 1px solid var(--border); border-radius: var(--radius); padding: 8px 10px; font-size: 0.8rem; max-width: 60%; }
  .layers label { display: flex; align-items: center; gap: 6px; cursor: pointer; }
  .layers i { width: 14px; height: 3px; border-radius: 2px; flex: none; }
  .layers p { margin: 4px 0 0; color: var(--text-dim); font-size: 0.75rem; line-height: 1.35; }
  .stage { height: min(62vh, 560px); background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; }
  .stage.ppm { height: min(56vh, 480px); }
  .inspector { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 8px 10px; }
  .hint { margin: 0; color: var(--text-dim); font-size: 0.85rem; }
  .nav-btn { min-height: 44px; padding: 8px 14px; background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--radius); color: var(--accent); font-weight: 600; cursor: pointer; }
  .nav-btn:hover { border-color: var(--accent); }
  /* L'étape suivante : le seul bouton plein de la page. */
  .nav-btn.primary { display: flex; flex-direction: column; align-items: flex-end; gap: 1px; padding: 8px 18px; background: var(--accent); border-color: var(--accent); color: var(--encre); }
  .nav-btn.primary:hover { filter: brightness(1.08); }
  .nav-btn.primary .name { font: 700 1.05rem/1.3 var(--font-display); }
  .nav-kicker { margin: 0; color: var(--text-dim); font: 700 0.72rem/1.3 var(--font); letter-spacing: 0.06em; text-transform: uppercase; }
  .primary .nav-kicker { color: inherit; }
  .more { gap: 0; max-width: 68ch; }
  .more .nav-kicker { margin-bottom: 6px; }
  /* Le livre et les leçons voisines : des cartes pointillées, pour ne pas les confondre avec l'étape suivante. */
  .nav .row.lessons { align-items: stretch; }
  .nav-card { display: flex; flex-direction: column; gap: 3px; min-height: 44px; padding: 10px 14px; background: none; border: 1px dashed var(--border); border-radius: var(--radius-lg); color: var(--text); text-decoration: none; cursor: pointer; }
  .nav-card:hover { border-style: solid; border-color: var(--accent); background: var(--surface); }
  .nav-card .name { font: 700 0.95rem/1.3 var(--font-display); text-wrap: balance; }
  .nav-card .teaser { color: var(--text-dim); font-size: 0.9rem; }
  .nav .row.lessons .nav-card { max-width: 100%; }
  .nav .row.lessons .right { align-items: flex-end; }

  @media (max-width: 800px) {
    .step { padding: 14px 10px 28px; gap: 12px; }
    .concept { gap: 32px; }
    .lead { font-size: 1rem; }
    /* Téléphone : symbole et nom sur une ligne, l'explication dessous, décalée derrière un filet. */
    .formula .term { grid-template-columns: 1fr; gap: 6px; }
    .formula dt { flex-direction: row; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; }
    .formula .name { padding-left: 0; }
    .formula dd { padding-left: 10px; border-left: 2px solid var(--trait); font-size: 0.97rem; }
    .formula .expr :global(p) { font-size: 1.1rem; }
    .why-math { font-size: 0.85rem; white-space: normal; }
    .panels { grid-template-columns: 1fr; }
    .panels > * { grid-column: 1 !important; grid-row: auto !important; }
    [data-tab='backstage'] .render-box { width: 55%; order: 3; }
    [data-tab='backstage'] .stage { order: 1; }
    [data-tab='backstage'] .stage.extra { order: 2; height: 75vw; }
    [data-tab='backstage'] .side { order: 4; }
    [data-tab='backstage'] .inspector { order: 5; }
    .nav .pfx { display: none; }
    .nav-btn { padding: 8px 12px; font-size: 0.95rem; }
    /* Sans étape précédente, l'étape suivante prend toute la largeur. */
    .nav-btn.primary.solo { grid-column: 1 / -1; justify-self: stretch; align-items: center; padding: 10px 18px; }
    .stage { height: 75vw; min-height: 300px; }
    .stage.ppm { height: 70vw; }
  }
</style>
