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
      physTitle: 'Un shader physique : une liste de lobes',
      physSub: 'standard_surface ou OpenPBR rend une somme : Ci = Σ poids × closure. Chaque couche du matériau est un lobe.',
      cols: ['couche', 'closure', 'poids'],
      rows: [
        ['diffus', 'oren_nayar_diffuse_bsdf(N, base_color, diffuse_roughness)', '(1 − metalness) × base'],
        ['subsurface', 'subsurface_bssrdf(N, subsurface_color, radius, anisotropy)', 'subsurface'],
        ['reflet vernis', 'dielectric_bsdf(N, specular_color, roughness, ior)', 'specular'],
        ['métal', 'conductor_bsdf(N, roughness, ior, extinction)', 'metalness'],
        ['transmission', 'dielectric_bsdf(N, transmission_color, roughness, ior)', 'transmission'],
        ['sheen', 'sheen_bsdf(N, sheen_color, sheen_roughness)', 'sheen'],
        ['coat', 'dielectric_bsdf(coat_normal, coat_color, coat_roughness, coat_ior)', 'coat'],
        ['émission', 'uniform_edf(emission_color)', 'emission'],
      ],
      physNote: "Les closures standard d'OSL depuis la version 1.12 (celles de MaterialX), arguments abrégés et poids simplifiés. Le métal tire sa couleur de base_color, convertie en ior et extinction ; le coat est posé sur le reste avec layer(). Un moteur peut fournir d'autres closures, et un poids nul retire le lobe de la liste.",
    },
    en: {
      pick: 'Material', lambert: 'Lambert', metal: 'Metal',
      lessons: 'In the lessons: a material', lessonsSub: 'the colour and the BSDF stored together',
      osl: 'In OSL: a closure', oslSub: 'the shader computes the weight, the BSDF stays in the renderer',
      weight: 'the weight: the colour (albedo)', code: 'the BSDF: the renderer’s code',
      physTitle: 'A physical shader: a list of lobes',
      physSub: 'standard_surface or OpenPBR returns a sum: Ci = Σ weight × closure. Each layer of the material is a lobe.',
      cols: ['layer', 'closure', 'weight'],
      rows: [
        ['diffuse', 'oren_nayar_diffuse_bsdf(N, base_color, diffuse_roughness)', '(1 − metalness) × base'],
        ['subsurface', 'subsurface_bssrdf(N, subsurface_color, radius, anisotropy)', 'subsurface'],
        ['specular', 'dielectric_bsdf(N, specular_color, roughness, ior)', 'specular'],
        ['metal', 'conductor_bsdf(N, roughness, ior, extinction)', 'metalness'],
        ['transmission', 'dielectric_bsdf(N, transmission_color, roughness, ior)', 'transmission'],
        ['sheen', 'sheen_bsdf(N, sheen_color, sheen_roughness)', 'sheen'],
        ['coat', 'dielectric_bsdf(coat_normal, coat_color, coat_roughness, coat_ior)', 'coat'],
        ['emission', 'uniform_edf(emission_color)', 'emission'],
      ],
      physNote: "OSL's standard closures since version 1.12 (the MaterialX ones), arguments shortened and weights simplified. The metal takes its colour from base_color, converted into ior and extinction; the coat is laid over the rest with layer(). A renderer may provide other closures, and a zero weight removes the lobe from the list.",
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  type Seg = [string, '' | 'w' | 'b'];
  const CODE: Record<'lambert' | 'metal', { lessons: Seg[][]; osl: Seg[][] }> = {
    lambert: {
      lessons: [
        [['grey = ("matte", ', ''], ['albedo', 'w'], [')', '']],
        [['# scatter', '']],
        [['return ', ''], ['albedo', 'w'], [', ', ''], ['random_on_cosine(', 'b']],
        [['    ', ''], ['normal)', 'b']],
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

  <div class="phys">
    <span class="t">{tx.physTitle}</span>
    <span class="s">{tx.physSub}</span>
    <div class="tbl" role="table">
      <div class="tr head" role="row">{#each tx.cols as c (c)}<span role="columnheader">{c}</span>{/each}</div>
      {#each tx.rows as r (r[0])}
        <div class="tr" role="row"><span role="cell">{r[0]}</span><span role="cell"><code class="b">{r[1]}</code></span><span role="cell"><code class="w">{r[2]}</code></span></div>
      {/each}
    </div>
    <span class="s">{tx.physNote}</span>
  </div>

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
  .phys { display: flex; flex-direction: column; gap: 6px; padding: 10px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); }
  .tbl { display: flex; flex-direction: column; margin: 4px 0; font-size: 0.82rem; }
  .tr { display: grid; grid-template-columns: 7rem minmax(0, 2fr) minmax(0, 1fr); gap: 4px 10px; padding: 5px 0; border-top: 1px solid var(--border); align-items: baseline; }
  .tr.head { border-top: none; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--pale); }
  .tr code { font-size: 0.78rem; font-weight: 600; overflow-wrap: anywhere; }
  .legend { margin: 0; font-size: 0.82rem; color: var(--text-dim); }
  @media (max-width: 800px) { .seg button { min-height: 44px; } }
  @media (max-width: 600px) {
    .tr { grid-template-columns: minmax(0, 1fr); gap: 2px; }
    .tr.head { display: none; }
    .pair { grid-template-columns: minmax(0, 1fr); }
    .arrow { width: 2px; height: 16px; margin-left: 24px; align-self: flex-start; }
    .arrow::after { right: auto; left: -4px; top: auto; bottom: -1px; border: 5px solid transparent; border-top: 7px solid var(--pale); border-bottom: none; }
  }
</style>
