<script lang="ts">
  /**
   * Leçon bonus OSL, idées 2 et 3 : ce qu'on branche dans l'entrée d'un shader (une couleur, ou un réseau
   * de nodes) et ce qui se passe à chaque point touché, sans OSL (matériau natif du moteur) ou avec OSL.
   * Sur une couleur : une couleur (une valeur) à côté d'une closure (un lobe de rebond pondéré par elle).
   * Sur un réseau : l'image rendue par le moteur avec le damier, et son échelle à régler.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import FlowFigure from './FlowFigure.svelte';
  import ShaderPreview from './ShaderPreview.svelte';
  import { previewScene } from './osl';
  import { CHECKER_OSL, inputFlows, type InputKind, type InputMode } from './oslIdea';

  let { locale, input = 'color' }: { locale: Locale; input?: InputKind } = $props();

  const L = {
    fr: {
      inputs: "Dans l'entrée", color: 'une couleur', network: 'un réseau de nodes',
      modes: 'Le moteur', native: 'sans OSL', osl: 'avec OSL',
      colorTitle: 'une couleur', colorSub: 'une valeur : trois nombres, rien sur la lumière',
      closureCode: 'rouge × diffuse(N)', closureTitle: 'une closure', closureSub: 'un comportement : comment la lumière repart, pondéré par la couleur',
      scale: 'échelle du damier', waiting: 'rendu…',
    },
    en: {
      inputs: 'In the input', color: 'a colour', network: 'a node network',
      modes: 'The renderer', native: 'without OSL', osl: 'with OSL',
      colorTitle: 'a colour', colorSub: 'a value: three numbers, nothing about light',
      closureCode: 'red × diffuse(N)', closureTitle: 'a closure', closureSub: 'a behaviour: how light leaves, weighted by the colour',
      scale: 'checker scale', waiting: 'rendering…',
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  // svelte-ignore state_referenced_locally
  let kind: InputKind = $state(input);
  let mode: InputMode = $state('native');
  let scale = $state(8);
  const flow = $derived(inputFlows[locale][kind][mode]);
  const scene = $derived(previewScene({ type: 'shader', shader: 'checker', osl: CHECKER_OSL, params: { scale } }, 240, 32));

  /** Le lobe de Lambert : r = R·cos θ depuis la normale, un cercle tangent à la surface au point touché. */
  const R = 70;
  const lobe = Array.from({ length: 49 }, (_, i) => {
    const th = -Math.PI / 2 + (Math.PI * i) / 48;
    const r = R * Math.cos(th);
    return `${(80 + r * Math.sin(th)).toFixed(1)},${(88 - r * Math.cos(th)).toFixed(1)}`;
  }).join(' ');
  const RED = 'rgb(204, 38, 38)';
</script>

<figure class="input">
  <div class="toggles">
    <div class="seg" role="group" aria-label={tx.inputs}>
      <span>{tx.inputs}</span>
      <button class:on={kind === 'color'} onclick={() => (kind = 'color')}>{tx.color}</button>
      <button class:on={kind === 'network'} onclick={() => (kind = 'network')}>{tx.network}</button>
    </div>
    <div class="seg" role="group" aria-label={tx.modes}>
      <span>{tx.modes}</span>
      <button class:on={mode === 'native'} onclick={() => (mode = 'native')}>{tx.native}</button>
      <button class:on={mode === 'osl'} onclick={() => (mode = 'osl')}>{tx.osl}</button>
    </div>
  </div>

  {#if kind === 'color'}
    <div class="pair">
      <div class="card">
        <svg viewBox="0 0 160 100" aria-hidden="true"><rect x="45" y="18" width="70" height="70" rx="10" fill={RED} /></svg>
        <span class="t">{tx.colorTitle}</span>
        <code>[0.8, 0.15, 0.15]</code>
        <span class="s">{tx.colorSub}</span>
      </div>
      <div class="card">
        <svg viewBox="0 0 160 100" aria-hidden="true">
          <polygon points={lobe} fill={RED} fill-opacity="0.35" stroke={RED} stroke-width="2" />
          <line x1="8" y1="88" x2="152" y2="88" stroke="var(--pale)" stroke-width="2" />
          <line x1="80" y1="88" x2="80" y2="10" stroke="var(--turquoise)" stroke-width="2" />
          <polygon points="80,4 76,12 84,12" fill="var(--turquoise)" />
          <circle cx="80" cy="88" r="3.5" fill="var(--rose)" />
        </svg>
        <span class="t">{tx.closureTitle}</span>
        <code>{tx.closureCode}</code>
        <span class="s">{tx.closureSub}</span>
      </div>
    </div>
  {/if}

  <FlowFigure {flow} />

  {#if kind === 'network'}
    <div class="preview">
      <ShaderPreview {scene} alt="checker.osl" waiting={tx.waiting} />
      <div class="seg" role="group" aria-label={tx.scale}>
        <span>{tx.scale}</span>
        {#each [2, 8, 16] as s (s)}
          <button class="num" class:on={scale === s} onclick={() => (scale = s)}>{s}</button>
        {/each}
      </div>
    </div>
  {/if}
</figure>

<style>
  .input { margin: 0; display: flex; flex-direction: column; gap: 12px; max-width: 72ch; }
  .toggles { display: flex; flex-wrap: wrap; gap: 8px 20px; }
  .seg { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 0.88rem; color: var(--text-dim); }
  .seg span { margin-right: 4px; }
  .seg button { font: 600 0.85rem var(--font-sans, inherit); padding: 5px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  .seg button.num { font-family: var(--font-mono); }
  .seg button.on { border-color: var(--rouge); color: var(--rouge-texte); }
  .pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; max-width: 480px; }
  .card { display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 10px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); text-align: center; }
  .card svg { width: 100%; max-width: 160px; height: auto; }
  .t { font: 600 0.9rem var(--font-mono); color: var(--text); }
  .card code { font-size: 0.8rem; color: var(--text); }
  .s { font-size: 0.8rem; line-height: 1.35; color: var(--sourd); }
  .preview { display: flex; flex-direction: column; gap: 8px; max-width: 360px; }
  @media (max-width: 800px) { .seg button { min-height: 44px; } }
  @media (max-width: 600px) { .seg span { flex-basis: 100%; } .seg button { flex: 1 1 0; } .seg button.num { flex: none; } }
</style>
