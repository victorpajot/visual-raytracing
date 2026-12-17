<script lang="ts">
  /**
   * Leçon bonus OSL, idée « une closure » : le matériau des leçons (albedo + BSDF rangés ensemble) face à la
   * ligne OSL qui les sépare (le poids calculé par le shader, la BSDF appelée par son nom), avec une bascule
   * Lambert / Métal ; puis ce que fait le moteur à chaque point touché (closureSteps).
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import FlowFigure from './FlowFigure.svelte';
  import { closureSteps } from './oslIdea';

  let { locale }: { locale: Locale } = $props();

  const L = {
    fr: {
      pick: 'Matériau', lambert: 'Lambert', metal: 'Métal',
      lessons: 'Dans les leçons : un matériau', lessonsSub: 'la couleur et la BSDF rangées ensemble',
      osl: 'En OSL : une closure', oslSub: 'le shader calcule le poids, la BSDF reste dans le moteur',
      weight: 'le poids : la couleur (albedo)', code: 'la BSDF : le code du moteur',
    },
    en: {
      pick: 'Material', lambert: 'Lambert', metal: 'Metal',
      lessons: 'In the lessons: a material', lessonsSub: 'the colour and the BSDF stored together',
      osl: 'In OSL: a closure', oslSub: 'the shader computes the weight, the BSDF stays in the renderer',
      weight: 'the weight: the colour (albedo)', code: 'the BSDF: the renderer’s code',
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  type Seg = [string, '' | 'w' | 'b'];
  const CODE: Record<'lambert' | 'metal', { lessons: Seg[][]; osl: Seg[][] }> = {
    lambert: {
      lessons: [
        [['grey = ("matte", ', ''], ['albedo', 'w'], [')', '']],
        [['# scatter', '']],
        [['return ', ''], ['albedo', 'w'], [', ', ''], ['random_on_cosine(normal)', 'b']],
      ],
      osl: [[['Ci = ', ''], ['albedo', 'w'], [' * ', ''], ['diffuse(N)', 'b'], [';', '']]],
    },
    metal: {
      lessons: [
        [['gold = ("metal", ', ''], ['albedo', 'w'], [', fuzz)', '']],
        [['# scatter', '']],
        [['return ', ''], ['albedo', 'w'], [', ', ''], ['random_on_mirror(', 'b']],
        [['    ', ''], ['direction, normal, fuzz)', 'b']],
      ],
      osl: [[['Ci = ', ''], ['albedo', 'w'], [' * ', ''], ['reflection(N, fuzz)', 'b'], [';', '']]],
    },
  };

  let mat: 'lambert' | 'metal' = $state('lambert');
  const code = $derived(CODE[mat]);
</script>

<figure class="closure">
  <div class="seg" role="group" aria-label={tx.pick}>
    <span>{tx.pick}</span>
    <button class:on={mat === 'lambert'} onclick={() => (mat = 'lambert')}>{tx.lambert}</button>
    <button class:on={mat === 'metal'} onclick={() => (mat = 'metal')}>{tx.metal}</button>
  </div>

  <div class="pair">
    <div class="col">
      <span class="t">{tx.lessons}</span>
      <span class="s">{tx.lessonsSub}</span>
      <pre><code>{#each code.lessons as line, k (k)}{#each line as [txt, cls], i (i)}<span class={cls}>{txt}</span>{/each}{'\n'}{/each}</code></pre>
    </div>
    <span class="arrow" aria-hidden="true"></span>
    <div class="col">
      <span class="t">{tx.osl}</span>
      <span class="s">{tx.oslSub}</span>
      <pre><code>{#each code.osl as line, k (k)}{#each line as [txt, cls], i (i)}<span class={cls}>{txt}</span>{/each}{/each}</code></pre>
    </div>
  </div>
  <p class="legend"><span class="w">■</span> {tx.weight} &nbsp; <span class="b">■</span> {tx.code}</p>

  <FlowFigure flow={closureSteps[locale]} />
</figure>

<style>
  .closure { margin: 0; display: flex; flex-direction: column; gap: 12px; max-width: 72ch; }
  .seg { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 0.88rem; color: var(--text-dim); }
  .seg span { margin-right: 4px; }
  .seg button { font-weight: 600; font-size: 0.85rem; font-family: inherit; padding: 5px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  .seg button.on { border-color: var(--rouge); color: var(--rouge-texte); }
  .pair { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); gap: 10px; align-items: stretch; }
  .col { display: flex; flex-direction: column; gap: 4px; padding: 10px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); min-width: 0; }
  .t { font-weight: 600; font-size: 0.9rem; color: var(--text); }
  .s { font-size: 0.8rem; line-height: 1.35; color: var(--sourd); }
  pre { margin: 6px 0 0; overflow-x: auto; padding: 8px 10px; border-radius: 6px; background: var(--surface-2); font-size: 0.78rem; line-height: 1.5; }
  .w { color: var(--or); font-weight: 700; }
  .b { color: var(--ciel); font-weight: 700; }
  .arrow { align-self: center; width: 22px; height: 2px; background: var(--pale); position: relative; }
  .arrow::after { content: ''; position: absolute; right: -1px; top: -4px; border: 5px solid transparent; border-left: 7px solid var(--pale); border-right: none; }
  .legend { margin: 0; font-size: 0.82rem; color: var(--text-dim); }
  @media (max-width: 800px) { .seg button { min-height: 44px; } }
  @media (max-width: 600px) {
    .pair { grid-template-columns: minmax(0, 1fr); }
    .arrow { width: 2px; height: 16px; margin-left: 24px; align-self: flex-start; }
    .arrow::after { right: auto; left: -4px; top: auto; bottom: -1px; border: 5px solid transparent; border-top: 7px solid var(--pale); border-bottom: none; }
  }
</style>
