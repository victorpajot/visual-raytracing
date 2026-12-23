<script lang="ts">
  /**
   * Étape 23 : la densité et ses tirages (curve), le passage d'un nombre au hasard à un x (inverse), la moyenne avec et
   * sans division (bias), ce que rapporte chaque tirage (match). `plot` remplace le rendu : l'estimation qui avance.
   */
  import type { Locale, ParamValues } from '../../steps/types';
  import { DENSITIES, DENSITY_IDS, draws1D, EXACT, meanAndSpread, type Density } from '../../engine/estimates';
  import Sketch from './Sketch.svelte';
  import { n } from './rayPixel';

  let { locale, mode, values }: { locale: Locale; mode: 'curve' | 'inverse' | 'bias' | 'match' | 'plot'; values?: ParamValues } = $props();
  const T = {
    fr: {
      names: { uniform: 'uniforme', linear: 'linéaire', quadratic: 'quadratique' }, density: 'densité', again: 'autres tirages',
      curve: "2000 tirages entre 0 et 2, rangés par tranches. La courbe {{orange:orange}} est la densité : les barres la suivent, et la surface sous la courbe vaut 1.",
      inverse: "En {{orange:orange}}, la part des tirages qui tombent avant x. On part d'un nombre au hasard sur l'axe vertical, on lit le x qui lui correspond.",
      bias: "Tirages selon la densité linéaire : plus nombreux près de 2, où x² est grand. L'estimation, au fil des tirages.",
      raw: 'sans diviser', fixed: 'divisé par la densité', exact: 'valeur exacte',
      match: "En {{ciel:bleu}}, x², dont on cherche la surface ; en {{orange:orange}}, la densité. En dessous, x² / densité pour 60 tirages : plus ces barres se ressemblent, moins il y a de bruit.",
      spread: 'écart type', N: 'tirages', est: 'estimation',
      plot: "L'estimation de la surface sous x², tirage après tirage, pour trois essais. La zone claire est l'erreur attendue, spread / √N, autour de 8/3.",
    },
    en: {
      names: { uniform: 'uniform', linear: 'linear', quadratic: 'quadratic' }, density: 'density', again: 'other draws',
      curve: '2000 draws between 0 and 2, sorted into slices. The {{orange:orange}} curve is the density: the bars follow it, and the area under the curve is 1.',
      inverse: 'In {{orange:orange}}, the share of the draws that fall before x. We start from a random number on the vertical axis, and read the x that matches it.',
      bias: 'Draws following the linear density: more of them near 2, where x² is large. The estimate, as the draws go on.',
      raw: 'without dividing', fixed: 'divided by the density', exact: 'exact value',
      match: 'In {{ciel:blue}}, x², whose area we look for; in {{orange:orange}}, the density. Below, x² / density for 60 draws: the more these bars look alike, the less noise there is.',
      spread: 'standard deviation', N: 'draws', est: 'estimate',
      plot: 'The estimate of the area under x², draw after draw, for three tries. The light area is the expected error, spread / √N, around 8/3.',
    },
  };
  const t = $derived(T[locale]);
  let kind = $state<Density>('linear'), run = $state(0), d = $state(0.5);
  const D = $derived(DENSITIES[kind]);
  const XS = Array.from({ length: 61 }, (_, k) => k / 30);
  const line = (pts: [number, number][]) => pts.map((p) => p.join(',')).join(' ');
  const X = (x: number) => 50 + x * 270;
  // curve : 20 tranches de 0,1 ; la hauteur est la part des tirages divisée par la largeur de la tranche.
  const bins = $derived.by(() => {
    const out = new Array<number>(20).fill(0);
    if (mode === 'curve') for (const q of draws1D(kind, 2000, run)) out[Math.min(19, Math.floor(q.x * 10))] += 1 / 2000 / 0.1;
    return out;
  });
  const YC = (y: number) => 200 - y * 110;
  const YI = (y: number) => 205 - y * 170;
  const running = (v: number[]) => { let s = 0; return v.map((x, k) => (s += x) / (k + 1)); };
  const BN = 300, YB = (y: number) => 210 - (Math.min(5, y) / 5) * 185;
  const bias = $derived.by(() => {
    if (mode !== 'bias') return null;
    const q = draws1D('linear', BN, run);
    return { x: q.map((a) => a.x), raw: running(q.map((a) => 2 * a.f)), fixed: running(q.map((a) => a.value)) };
  });
  const match = $derived(mode === 'match' ? draws1D(kind, 60, run) : []);
  const all = $derived(mode === 'match' ? meanAndSpread(draws1D(kind, 20000, 7).map((q) => q.value)).spread : 0);

  const plot = $derived.by(() => {
    if (mode !== 'plot' || !values) return null;
    const density = values.density as Density, N = Number(values.draws), spread = density === 'quadratic' ? 0 : Math.sqrt(density === 'uniform' ? 12.8 - EXACT ** 2 : 8 - EXACT ** 2);
    const tries = [0, 1, 2].map((r) => running(draws1D(density, N, r).map((q) => q.value)));
    const PX = (k: number) => 60 + (Math.log(k) / Math.log(Math.max(2, N))) * 560, PY = (y: number) => Math.min(262, Math.max(12, 137 - (y - EXACT) * 75));
    const ks = [...new Set(Array.from({ length: 120 }, (_, q) => Math.max(1, Math.round(N ** (q / 119)))))];
    return { N, spread, tries, PX, PY, ks, band: [...ks.map((k) => [PX(k), PY(EXACT + spread / Math.sqrt(k))]), ...[...ks].reverse().map((k) => [PX(k), PY(EXACT - spread / Math.sqrt(k))])] as [number, number][] };
  });
</script>

{#snippet pickDensity()}
  <span class="lbl">{t.density}{locale === 'fr' ? ' :' : ':'}</span>
  {#each DENSITY_IDS as id (id)}<button class:on={kind === id} onclick={() => (kind = id)}>{t.names[id]}</button>{/each}
{/snippet}
{#snippet axis(y: number)}
  <line class="dim thin" x1="50" y1={y} x2="590" y2={y} />
  {#each [0, 0.5, 1, 1.5, 2] as x (x)}<text class="code dim" x={X(x)} y={y + 20} text-anchor="middle">{x}</text>{/each}
{/snippet}

{#if mode === 'curve'}
  <Sketch height={235} caption={t.curve}>
    {#each bins as b, k (k)}<rect class="fill pale" x={X(k / 10) + 2} y={YC(b)} width="23" height={200 - YC(b)} />{/each}
    <polyline class="orange thick" points={line(XS.map((x) => [X(x), YC(D.pdf(x))]))} />
    {@render axis(200)}
    {#snippet controls()}{@render pickDensity()}<button onclick={() => run++}>{t.again}</button>{/snippet}
  </Sketch>
{:else if mode === 'inverse'}
  <Sketch height={240} caption={t.inverse}>
    {#each [0, 0.5, 1] as y (y)}<line class="dim thin ghost" x1="50" y1={YI(y)} x2="590" y2={YI(y)} /><text class="code dim" x="42" y={YI(y) + 4} text-anchor="end">{y}</text>{/each}
    <polyline class="orange thick" points={line(XS.map((x) => [X(x), YI(D.cdf(x))]))} />
    <polyline class="rouge dash" points={line([[50, YI(d)], [X(D.icd(d)), YI(d)], [X(D.icd(d)), 205]])} />
    <circle class="fill rouge" cx={X(D.icd(d))} cy={YI(d)} r="5" />
    {@render axis(205)}
    <text class="code rouge" x="60" y="24">random() = {n(d)} → x = {n(D.icd(d))}</text>
    {#snippet controls()}<label><span class="lbl">random()</span><input type="range" min="0.01" max="0.99" step="0.01" bind:value={d} /><span class="val">{d.toFixed(2)}</span></label>{@render pickDensity()}{/snippet}
  </Sketch>
{:else if mode === 'bias' && bias}
  <Sketch height={250} caption={t.bias}>
    {#each [1, 2, 3, 4, 5] as y (y)}<line class="dim thin ghost" x1="50" y1={YB(y)} x2="620" y2={YB(y)} /><text class="code dim" x="42" y={YB(y) + 4} text-anchor="end">{y}</text>{/each}
    <line class="texte dash" x1="50" y1={YB(EXACT)} x2="620" y2={YB(EXACT)} />
    <polyline class="pale" points={line(bias.raw.map((y, k) => [50 + (k * 570) / BN, YB(y)]))} />
    <polyline class="rouge" points={line(bias.fixed.map((y, k) => [50 + (k * 570) / BN, YB(y)]))} />
    <text class="pale" x="620" y={YB(4.28)} text-anchor="end">{t.raw} : {n(bias.raw.at(-1)!)}</text>
    <text class="rouge" x="620" y={YB(2.15)} text-anchor="end">{t.fixed} : {n(bias.fixed.at(-1)!)}</text>
    <text x="60" y={YB(1.45)}>{t.exact} : {n(EXACT)}</text>
    <text class="code dim" x="620" y="238" text-anchor="end">{BN} {t.N}</text>
    {#snippet controls()}<button onclick={() => run++}>{t.again}</button>{/snippet}
  </Sketch>
{:else if mode === 'match'}
  <Sketch height={330} caption={t.match}>
    <polyline class="ciel thick" points={line(XS.map((x) => [X(x), 150 - x * x * 32]))} />
    <polyline class="orange thick" points={line(XS.map((x) => [X(x), 150 - D.pdf(x) * 85]))} />
    {@render axis(150)}
    <text class="ciel" x={X(1.62)} y="28" text-anchor="end">x²</text>
    {#each match as q, k (k)}<rect class="fill rouge" x={52 + k * 9} y={315 - q.value * 14} width="6" height={q.value * 14} />{/each}
    <line class="texte dash" x1="50" y1={315 - EXACT * 14} x2="590" y2={315 - EXACT * 14} />
    <text class="rouge" x="590" y="196" text-anchor="end">{t.spread} : {all < 1e-6 ? 0 : n(all)}</text>
    {#snippet controls()}{@render pickDensity()}<button onclick={() => run++}>{t.again}</button>{/snippet}
  </Sketch>
{:else if plot}
  <Sketch height={300} caption={t.plot} max={760}>
    <polygon class="orange fill ghost" points={line(plot.band)} />
    {#each [1.5, 2, 2.5, 3, 3.5, 4] as y (y)}<line class="dim thin ghost" x1="60" y1={plot.PY(y)} x2="620" y2={plot.PY(y)} /><text class="code dim" x="50" y={plot.PY(y) + 4} text-anchor="end">{y}</text>{/each}
    <line class="texte dash" x1="60" y1={plot.PY(EXACT)} x2="620" y2={plot.PY(EXACT)} />
    {#each plot.tries as v, r (r)}<polyline class={r ? 'pale' : 'rouge'} points={line(plot.ks.map((k) => [plot!.PX(k), plot!.PY(v[k - 1])]))} />{/each}
    {#each [1, 10, 100, 1000, 10000].filter((k) => k <= plot!.N) as k (k)}<text class="code dim" x={plot.PX(k)} y="288" text-anchor={k === plot.N ? 'end' : 'middle'}>{k}</text>{/each}
    <text class="code rouge" x="620" y="24" text-anchor="end">{t.est} : {plot.tries[0].at(-1)!.toFixed(4)}</text>
    <text class="code" x="620" y="50" text-anchor="end">8/3 = 2.6667</text>
    <text class="code orange" x="620" y="256" text-anchor="end">spread / √N = {(plot.spread / Math.sqrt(plot.N)).toFixed(4)}</text>
  </Sketch>
{/if}
