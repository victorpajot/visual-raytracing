<script lang="ts">
  /**
   * Étape 20, les quatre idées :
   *  - cross : des rayons entrent dans un volume, certains rencontrent une particule ;
   *  - distance : la répartition des distances tirées, et la part qui dépasse l'épaisseur ;
   *  - albedo : la même densité, des particules qui renvoient plus ou moins ;
   *  - density : les mêmes particules, plus ou moins nombreuses.
   */
  import type { Locale } from '../../steps/types';
  import { startValues } from '../../steps/types';
  import { Rng } from '../../engine/rng';
  import { BLOCKS, cornellSmoke } from '../../scenes/book2';
  import { step } from '../../steps/20-volumes/index';
  import ImageChoice from './ImageChoice.svelte';
  import Sketch from './Sketch.svelte';
  import { n } from './rayPixel';

  let { locale, mode }: { locale: Locale; mode: 'cross' | 'distance' | 'albedo' | 'density' } = $props();
  const T = {
    fr: {
      density: 'densité', again: 'autres tirages', through: 'traversent', of: 'sur', thick: 'épaisseur du volume', mean: 'distance moyenne',
      cross: "Des {{rouge:rayons}} parallèles entrent par la gauche. Chaque {{rose:point}} est une collision ; en gris, la direction prise ensuite.",
      dist: "Les distances de 4000 tirages, rangées par longueur. Les barres en {{or:jaune}} dépassent l'épaisseur du volume : ces {{rouge:rayons}} le traversent.",
      share: 'traversent',
      albedo: 'albedo des particules', a: [['0', 'De la suie idéale : chaque collision absorbe. Les blocs cachent ce qui est derrière, sans rien éclairer.'], ['0.5', "Chaque collision renvoie la moitié de la lumière. Après quelques-unes, il n'en reste presque rien."], ['1', "Des gouttelettes idéales : rien n'est absorbé. Toute la lumière qui entre finit par ressortir, dans une autre direction."]],
      dens: [['0.002', "Une collision toutes les 500 unités en moyenne : les murs se voient au travers."], ['0.01', 'La valeur du livre : une collision toutes les 100 unités en moyenne, pour des blocs larges de 165.'], ['0.1', "Une collision toutes les 10 unités : les blocs semblent solides, avec des bords un peu flous."]],
    },
    en: {
      density: 'density', again: 'other draws', through: 'go through', of: 'of', thick: 'thickness of the volume', mean: 'mean distance',
      cross: 'Parallel {{rouge:rays}} enter from the left. Each {{rose:point}} is a collision; in grey, the direction taken next.',
      dist: 'The distances of 4000 draws, sorted by length. The bars in {{or:yellow}} go past the thickness of the volume: these {{rouge:rays}} go through it.',
      share: 'go through',
      albedo: 'albedo of the particles', a: [['0', 'Ideal soot: each collision absorbs. The blocks hide what is behind, without lighting anything.'], ['0.5', 'Each collision sends back half of the light. After a few of them, almost nothing is left.'], ['1', 'Ideal droplets: nothing is absorbed. All the light that enters ends up leaving, in another direction.']],
      dens: [['0.002', 'One collision every 500 units on average: the walls show through.'], ['0.01', "The book's value: one collision every 100 units on average, for blocks 165 wide."], ['0.1', 'One collision every 10 units: the blocks look solid, with slightly soft edges.']],
    },
  };
  const t = $derived(T[locale]);
  const base = { ...startValues(step), width: 240, spp: 96 };

  /** L'épaisseur = la largeur d'un bloc. */
  const L = BLOCKS.small.max[0];
  let power = $state(-2), seed = $state(1);
  const density = $derived(Number((10 ** power).toPrecision(2)));
  const X0 = 170, W = 300, N = 14;
  const rays = $derived.by(() => {
    const rng = new Rng(seed);
    return Array.from({ length: N }, (_, k) => {
      const d = -Math.log(1 - rng.random()) / density, a = 2 * Math.PI * rng.random();
      return { y: 24 + k * 16, hit: d < L ? X0 + (d / L) * W : null, dx: 26 * Math.cos(a), dy: 26 * Math.sin(a) };
    });
  });
  const MAX = 500, BINS = 50, DRAWS = 4000;
  const bars = $derived.by(() => {
    const rng = new Rng(5), count = new Array<number>(BINS).fill(0);
    let through = 0;
    for (let k = 0; k < DRAWS; k++) {
      const d = -Math.log(1 - rng.random()) / density;
      if (d > L) through++;
      if (d < MAX) count[Math.floor((d / MAX) * BINS)]++;
    }
    return { count, top: Math.max(...count), share: through / DRAWS };
  });
  const X = (d: number) => 20 + (600 * d) / MAX;
</script>

{#snippet dial()}<label><span class="lbl">{t.density}</span><input type="range" min="-3" max="-1" step="0.05" bind:value={power} /><span class="val">{n(density)}</span></label>{/snippet}

{#if mode === 'cross'}
  <Sketch height={272} caption={t.cross}>
    <rect class="dim soft" x={X0} y="10" width={W} height="236" />
    {#each rays as r, k (k)}
      <line class="rouge" x1="20" y1={r.y} x2={r.hit ?? 620} y2={r.y} />
      {#if r.hit !== null}<line class="pale" x1={r.hit} y1={r.y} x2={r.hit + r.dx} y2={r.y + r.dy} /><circle class="fill rose" cx={r.hit} cy={r.y} r="4" />{/if}
    {/each}
    <text x="620" y="266" text-anchor="end">{rays.filter((r) => r.hit === null).length} {t.of} {N} {t.through}</text>
    {#snippet controls()}{@render dial()}<button onclick={() => seed++}>{t.again}</button>{/snippet}
  </Sketch>
{:else if mode === 'distance'}
  <Sketch height={230} caption={t.dist}>
    <line class="dim thin" x1="20" y1="190" x2="620" y2="190" />
    {#each bars.count as c, k (k)}<rect class="fill {(k + 0.5) * (MAX / BINS) > L ? 'or' : 'texte'}" x={X(k * (MAX / BINS)) + 1} y={190 - (150 * c) / bars.top} width={600 / BINS - 2} height={(150 * c) / bars.top} />{/each}
    <line class="violet dash" x1={X(L)} y1="24" x2={X(L)} y2="190" />
    <text class="violet" x={X(L) + 8} y="36">{t.thick} : {L}</text>
    <text class="or" x={X(L) + 8} y="62">{n(100 * bars.share)} % {t.share}</text>
    {#each [0, 100, 200, 300, 400, 500] as d (d)}<text class="code dim" x={X(d)} y="212" text-anchor={d === 0 ? 'start' : d === MAX ? 'end' : 'middle'}>{d}</text>{/each}
    <text x="620" y="88" text-anchor="end">{t.mean} : {n(1 / density)}</text>
    {#snippet controls()}{@render dial()}{/snippet}
  </Sketch>
{:else if mode === 'albedo'}
  <ImageChoice {locale} label={t.albedo} start={2} options={t.a.map(([name, say]) => ({ name, say, scene: cornellSmoke(base, { density: 0.01, tall: Number(name), small: Number(name) }) }))} />
{:else}
  <ImageChoice {locale} label={t.density} start={1} options={t.dens.map(([name, say]) => ({ name, say, scene: cornellSmoke(base, { density: Number(name) }) }))} />
{/if}
