<script lang="ts">
  /** Étape 12, idée 2 : le plan de la scène, vu de dessus. Un autre tirage donne une autre scène. */
  import type { Locale } from '../../steps/types';
  import { finalScene } from '../../scenes/final';
  import { isSphere } from '../../engine/scene';
  import { linearToGamma } from '../../engine/output';
  import { typoDeep } from '../typo';
  import { plainText } from '../proseText';
  import Prose from '../Prose.svelte';
  import { cssColor, type V } from './rayPixel';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: {
      again: 'Autre tirage', book: "Le tirage de l'app", matte: 'mates', metal: 'métal', glass: 'verre', eye: 'œil',
      caption: "Vue de dessus. Une sphère par case de la grille, décalée au hasard dans sa case. Contour épais : métal ; contour {{ciel:clair}} et vide : verre ; sans contour : mate. L'{{or:œil}} est à droite.",
    },
    en: {
      again: 'Another draw', book: 'The draw of the app', matte: 'matte', metal: 'metal', glass: 'glass', eye: 'eye',
      caption: 'Top view. One sphere per cell of the grid, shifted at random in its cell. Thick outline: metal; {{ciel:light}} empty outline: glass; no outline: matte. The {{or:eye}} is on the right.',
    },
  };
  const tx = $derived(locale === 'fr' ? typoDeep(L.fr) : L.en);
  let seed = $state(1);
  const balls = $derived.by(() => {
    const s = finalScene({ layoutSeed: seed });
    return s.prims.filter(isSphere).slice(1).map((p) => {
      const m = s.materials[p['material:binding']];
      const [x, , z] = p['xformOp:translate'];
      const fill = 'albedo' in m ? cssColor(m.albedo.map(linearToGamma) as V) : 'none';
      return { x, z, r: p.radius, kind: m.type, fill };
    });
  });
  const count = (k: string) => balls.filter((b) => b.kind === k).length;
  const cells = Array.from({ length: 23 }, (_, k) => k - 11);
</script>

<figure>
  <svg viewBox="-12 -12 28 24" role="img" aria-label={plainText(tx.caption)}>
    {#each cells as c (c)}
      <line class="grid" x1={c} y1="-11" x2={c} y2="11" /><line class="grid" x1="-11" y1={c} x2="11" y2={c} />
    {/each}
    <line class="aim" x1="13" y1="3" x2="0" y2="0" />
    {#each balls as b, k (k)}<circle class={b.kind} cx={b.x} cy={b.z} r={b.r} style:fill={b.fill} />{/each}
    <circle class="eye" cx="13" cy="3" r="0.35" />
    <text x="13" y="4.6" text-anchor="middle">{tx.eye}</text>
  </svg>
  <p class="read">{count('lambertian')} {tx.matte} · {count('metal')} {tx.metal} · {count('dielectric')} {tx.glass}</p>
  <div class="controls">
    <button onclick={() => (seed = seed + 1)}>{tx.again}</button>
    <button class:on={seed === 1} onclick={() => (seed = 1)}>{tx.book}</button>
  </div>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 480px; }
  svg { width: 100%; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; }
  .grid { stroke: var(--sourd); stroke-width: 0.03; opacity: 0.5; }
  .metal { stroke: var(--texte); stroke-width: 0.1; }
  .dielectric { stroke: var(--ciel); stroke-width: 0.07; }
  .aim { stroke: var(--rouge); stroke-width: 0.08; stroke-dasharray: 0.4 0.3; }
  .eye { fill: var(--or); }
  text { fill: var(--or); font: 1.1px var(--font); }
  .read { margin: 6px 0 0; font: 600 0.82rem var(--font-mono); }
  .controls { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
  button { font: inherit; font-size: 0.85rem; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  button.on { background: var(--rouge); color: var(--encre); border-color: var(--rouge); font-weight: 700; }
  figcaption { color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) { button { min-height: 44px; } }
</style>
