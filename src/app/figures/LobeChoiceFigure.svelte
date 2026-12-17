<script lang="ts">
  /**
   * Le choix du lobe, avec l'adaptateur du moteur (sampleLobes) sur le shader matte_metal : la part du reflet
   * fixe les poids, les poids fixent les probabilités, et chaque tirage rapporte poids ÷ probabilité.
   * Code couleur local, annoncé par la légende : diffus en vert, reflet en orange.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import { lobeDraws, mixMaterial, previewScene } from './osl';
  import ShaderPreview from './ShaderPreview.svelte';

  let { locale }: { locale: Locale } = $props();

  const N = 400;
  const L = {
    fr: {
      share: 'part du reflet',
      lobe: 'lobe',
      weight: 'poids',
      proba: 'probabilité',
      draws: `tirages sur ${N}`,
      perDraw: 'poids ÷ probabilité',
      mean: 'moyenne des tirages :',
      waiting: 'rendu…',
      names: { diffuse: 'diffuse', reflection: 'reflection' } as Record<string, string>,
    },
    en: {
      share: 'reflection share',
      lobe: 'lobe',
      weight: 'weight',
      proba: 'probability',
      draws: `draws out of ${N}`,
      perDraw: 'weight ÷ probability',
      mean: 'mean of the draws:',
      waiting: 'rendering…',
      names: { diffuse: 'diffuse', reflection: 'reflection' } as Record<string, string>,
    },
  };
  const tx = $derived(typoDeep(L[locale]));
  let m = $state(0.3);
  const res = $derived(lobeDraws(m, N));
  // L'image suit le curseur, mais pas à chaque pixel de glissement : on attend qu'il se pose.
  let shown = $state(0.3);
  $effect(() => {
    const v = m;
    const id = setTimeout(() => (shown = v), 250);
    return () => clearTimeout(id);
  });
  const scene = $derived(previewScene(mixMaterial(shown), 240, 48));
  const fmt = (x: number, d = 2) => x.toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const color = (id: string) => (id === 'diffuse' ? 'var(--vert)' : 'var(--orange)');
</script>

<figure class="lobes">
  <div class="pair">
    <div class="data">
      <code class="formula">Ci = <span style:color="var(--vert)">{fmt(1 - m)} · Cs · diffuse(N)</span> <span class="plus">+</span> <span style:color="var(--orange)">{fmt(m)} · Cm · reflection(N, 0)</span></code>
      <label class="slider">
        <span>{tx.share}</span>
        <input type="range" min="0" max="1" step="0.05" bind:value={m} />
        <output>{fmt(m)}</output>
      </label>
      <div class="bar" aria-hidden="true">
        {#each res.rows as r (r.id)}
          <div style:flex-grow={r.draws} style:background={color(r.id)}></div>
        {/each}
      </div>
      <table>
        <thead><tr><th>{tx.lobe}</th><th>{tx.weight}</th><th>{tx.proba}</th><th>{tx.draws}</th><th>{tx.perDraw}</th></tr></thead>
        <tbody>
          {#each res.rows as r (r.id)}
            <tr>
              <td style:color={color(r.id)}><code>{tx.names[r.id]}</code></td>
              <td>{fmt(r.weight)}</td>
              <td>{fmt(r.probability)}</td>
              <td>{r.draws}</td>
              <td>{r.probability > 0 ? fmt(r.perDraw) : '—'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
      <p class="mean">{tx.mean} <strong>{fmt(res.mean)}</strong></p>
    </div>
    <div class="image">
      <ShaderPreview {scene} alt="matte_metal" waiting={tx.waiting} />
    </div>
  </div>
</figure>

<style>
  .lobes { margin: 0; }
  .pair { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 14px; align-items: start; }
  .data { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
  .formula { display: block; padding: 10px 12px; background: var(--surface-2); border-radius: 6px; font: 600 0.82rem/1.5 var(--font-mono); }
  .formula span { white-space: nowrap; }
  .slider { display: grid; grid-template-columns: auto 1fr 3.5em; gap: 10px; align-items: center; font-size: 0.88rem; color: var(--sourd); }
  .slider input { width: 100%; accent-color: var(--orange); }
  .slider output { font-family: var(--font-mono); color: var(--text); text-align: right; }
  .bar { display: flex; height: 12px; border-radius: 6px; overflow: hidden; background: var(--surface-2); }
  .bar div { flex-basis: 0; transition: flex-grow 0.15s; }
  table { border-collapse: collapse; width: 100%; font-size: 0.86rem; }
  th { text-align: left; padding: 5px 6px; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--pale); font-weight: 400; border-bottom: 1px solid var(--border); }
  td { padding: 6px; border-bottom: 1px solid var(--border); font-family: var(--font-mono); }
  .mean { margin: 0; color: var(--sourd); font-size: 0.88rem; }
  .mean strong { color: var(--text); font-family: var(--font-mono); }
  @media (max-width: 800px) {
    .pair { grid-template-columns: minmax(0, 1fr); }
    th, td { padding: 5px 4px; }
    td { word-break: break-word; }
  }
</style>
