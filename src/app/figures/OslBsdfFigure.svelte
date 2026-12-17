<script lang="ts">
  /**
   * Leçon bonus OSL, idée « une BSDF, on en a déjà écrit deux » : les lobes de Lambert (étape 7) et du métal
   * (étape 8), chacun avec le code Python des leçons qui tire la direction du rebond, et un lien vers la leçon.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import { navigate, routeUrl } from '../router.svelte';

  let { locale }: { locale: Locale } = $props();

  const L = {
    fr: {
      lambert: 'Lambert', lambertSub: 'le rebond part autour de la {{turquoise:normale}}', lambertLink: 'Leçon 7 · Lambert',
      metal: 'Métal', metalSub: 'le rebond suit le reflet, brouillé par le fuzz', metalLink: 'Leçon 8 · Métal',
      caption: 'Les deux BSDF des leçons : du code qui dit où repart la lumière. Le lobe montre où partent les rebonds.',
    },
    en: {
      lambert: 'Lambert', lambertSub: 'the bounce leaves around the {{turquoise:normal}}', lambertLink: 'Lesson 7 · Lambert',
      metal: 'Metal', metalSub: 'the bounce follows the reflection, blurred by fuzz', metalLink: 'Lesson 8 · Metal',
      caption: 'The two BSDFs of the lessons: code that says where light leaves. The lobe shows where the bounces go.',
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  /** Lambert : r = R·cos θ depuis la normale, un cercle tangent à la surface au point touché. */
  const R = 64;
  const lambert = Array.from({ length: 49 }, (_, i) => {
    const th = -Math.PI / 2 + (Math.PI * i) / 48;
    const r = R * Math.cos(th);
    return `${(80 + r * Math.sin(th)).toFixed(1)},${(88 - r * Math.cos(th)).toFixed(1)}`;
  }).join(' ');
  /** Métal : un lobe étroit autour du reflet (45° à droite), r = R·cos^n de l'écart au reflet. */
  const AXIS = Math.PI / 4;
  const metal = Array.from({ length: 61 }, (_, i) => {
    const d = -Math.PI / 2 + (Math.PI * i) / 60;
    const r = 78 * Math.pow(Math.max(0, Math.cos(d)), 24);
    const a = AXIS + d;
    return `${(80 + r * Math.sin(a)).toFixed(1)},${(88 - r * Math.cos(a)).toFixed(1)}`;
  }).join(' ');

  const cards = $derived([
    { id: 'lambert', title: tx.lambert, sub: tx.lambertSub, link: tx.lambertLink, code: 'random_on_cosine(normal):\n    return normal + random_unit_vector()' },
    { id: 'metal', title: tx.metal, sub: tx.metalSub, link: tx.metalLink, code: 'random_on_mirror(direction, normal, fuzz):\n    reflected = reflect(direction, normal)\n    return unit_vector(reflected)\n           + random_unit_vector() * fuzz' },
  ]);
</script>

<figure class="bsdf">
  <div class="pair">
    {#each cards as c (c.id)}
      <div class="card">
        <svg viewBox="0 0 160 100" aria-hidden="true">
          {#if c.id === 'lambert'}
            <polygon points={lambert} fill="var(--ciel)" fill-opacity="0.18" stroke="var(--ciel)" stroke-width="2" />
          {:else}
            <line x1="14" y1="22" x2="80" y2="88" stroke="var(--rouge)" stroke-width="2" />
            <polygon points={metal} fill="var(--ciel)" fill-opacity="0.18" stroke="var(--ciel)" stroke-width="2" />
          {/if}
          <line x1="8" y1="88" x2="152" y2="88" stroke="var(--pale)" stroke-width="2" />
          <line x1="80" y1="88" x2="80" y2="14" stroke="var(--turquoise)" stroke-width="2" />
          <polygon points="80,8 76,16 84,16" fill="var(--turquoise)" />
          <circle cx="80" cy="88" r="3.5" fill="var(--rose)" />
        </svg>
        <span class="t">{c.title}</span>
        <span class="s"><Prose text={c.sub} inline /></span>
        <pre><code>{c.code}</code></pre>
        <a href={routeUrl(locale, c.id)} onclick={(e) => { e.preventDefault(); navigate({ stepId: c.id }); }}>{c.link} ›</a>
      </div>
    {/each}
  </div>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  .bsdf { margin: 0; display: flex; flex-direction: column; gap: 10px; max-width: 72ch; }
  .pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .card { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 10px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); min-width: 0; }
  .card svg { width: 100%; max-width: 170px; height: auto; }
  .t { font: 600 0.92rem var(--font-mono); color: var(--text); }
  .s { font-size: 0.82rem; line-height: 1.35; color: var(--sourd); text-align: center; }
  pre { margin: 4px 0 0; align-self: stretch; overflow-x: auto; padding: 8px 10px; border-radius: 6px; background: var(--surface-2); font-size: 0.74rem; line-height: 1.45; }
  a { font-size: 0.84rem; color: var(--link); }
  figcaption { color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 600px) { .pair { grid-template-columns: minmax(0, 1fr); } }
</style>
