<script lang="ts">
  /**
   * Étape 22, les deux cas pratiques :
   *  - pi : l'estimation de π, tirage par tirage, avec les nombres de l'extrait Python ;
   *  - pixel : un pixel de la Cornell box, l'erreur attendue sur sa couleur, puis l'erreur mesurée.
   */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import { darts, piError, piOf } from '../../engine/estimates';
  import { compileScene, stratumOf, type CompiledScene } from '../../engine/cpu/tracer';
  import { Rng, sampleSeed } from '../../engine/rng';
  import { step } from '../../steps/22-monte-carlo/index';
  import Sketch from './Sketch.svelte';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { keepPick, monteCarloVisit, pick } from './pick.svelte';
  import { n } from './rayPixel';
  import { walkOf } from './walk';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'pi' | 'pixel' } = $props();
  const T = {
    fr: {
      N: 'Tirages', grid: 'avec la grille', free: 'sans grille', edge: 'le bord de la lampe', floor: 'le sol', at: 'Pixel',
      pi: [
        ['Un tirage', "Deux nombres au hasard placent un point dans le carré. S'il tombe dans le cercle il vaut 4, sinon 0."],
        ['La moyenne', "Le carré a une surface de 4, le cercle une surface de π. La moyenne des valeurs approche donc π."],
        ["L'erreur attendue", "`spread` dit de combien un tirage s'éloigne de la moyenne. Divisé par la racine du nombre de tirages, il donne l'erreur attendue sur la moyenne."],
        ["L'erreur de cet essai", "On connaît π : on peut vérifier. Un essai peut tomber mieux ou moins bien que l'erreur attendue."],
        ['Les mêmes tirages, un par case', "Une grille de `side` × `side` cases, un point au hasard dans chacune. Seules les cases traversées par le cercle peuvent encore changer le résultat."],
      ],
      typical: 'erreur typique, sur 200 essais', in: 'dans le cercle',
      px: [
        ['D’où partent les rayons', "Le pixel est découpé en `side` × `side` cases, et chaque {{rouge:rayon}} part d'un point au hasard de la sienne. Un point {{or:jaune}} voit la lampe, un point gris voit autre chose."],
        ['La moyenne des samples', "Chaque sample rapporte une quantité de lumière. Ce pixel affiche leur moyenne."],
        ["L'erreur attendue, sans grille", "Le calcul est celui de π : l'écart type des samples, divisé par la racine de leur nombre. Pour une erreur deux fois plus petite, il faut quatre fois plus de samples."],
        ["L'erreur mesurée", "On rend ce pixel 40 fois, avec d'autres tirages à chaque fois, et on mesure de combien les 40 résultats s'écartent de leur moyenne."],
      ],
      half: 'samples pour une erreur ÷ 2', caption: 'Le carré du pixel, et le point de départ de ses {{rouge:rayons}} : sans grille à gauche, avec la grille à droite.', level: 'moyenne des canaux', ratio: 'erreur avec la grille / sans grille',
    },
    en: {
      N: 'Draws', grid: 'with the grid', free: 'without a grid', edge: 'the edge of the lamp', floor: 'the floor', at: 'Pixel',
      pi: [
        ['One draw', 'Two random numbers place a point in the square. If it falls inside the circle it is worth 4, otherwise 0.'],
        ['The mean', 'The square has an area of 4, the circle an area of π. So the mean of the values approaches π.'],
        ['The expected error', '`spread` says how far a draw is from the mean. Divided by the root of the number of draws, it gives the expected error on the mean.'],
        ['The error of this try', 'We know π, so we can check. A try can land better or worse than the expected error.'],
        ['The same draws, one per cell', 'A grid of `side` × `side` cells, one random point in each. Only the cells crossed by the circle can still change the result.'],
      ],
      typical: 'typical error, over 200 tries', in: 'in the circle',
      px: [
        ['Where the rays start', 'The pixel is cut into `side` × `side` cells, and each {{rouge:ray}} starts from a random point of its own. A {{or:yellow}} point sees the lamp, a grey point sees something else.'],
        ['The mean of the samples', 'Each sample brings an amount of light. This pixel shows their mean.'],
        ['The expected error, without a grid', 'The computation is the one of π: the standard deviation of the samples, divided by the root of their number. For an error twice as small, it takes four times more samples.'],
        ['The measured error', 'We render this pixel 40 times, with other draws each time, and we measure how far the 40 results are from their mean.'],
      ],
      half: 'samples for an error ÷ 2', caption: 'The square of the pixel, and the starting point of its {{rouge:rays}}: without a grid on the left, with the grid on the right.', level: 'mean of the channels', ratio: 'error with the grid / without a grid',
    },
  };
  const tx = $derived(T[locale]);
  const line = (m: string[], rows: CaseStep['rows']): CaseStep => ({ title: m[0], text: m[1], rows });
  const sd = (v: number[]) => { const m = v.reduce((a, b) => a + b, 0) / v.length; return { mean: m, spread: Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) }; };

  let side = $state(16);
  const N = $derived(side * side);
  const pi = $derived.by<CaseStep[]>(() => {
    if (part !== 'pi') return [];
    const free = darts(N), grid = darts(N, 0, side), m = tx.pi, f = sd(free.map((p) => (p.inside ? 4 : 0))), p = free[0];
    const count = free.filter((q) => q.inside).length, inGrid = grid.filter((q) => q.inside).length;
    return [
      line(m[0], [{ code: 'x_0 = 2 · random() − 1', value: n(p.x) }, { code: 'y_0 = 2 · random() − 1', value: n(p.y) }, { code: 'x_0² + y_0²', value: n(p.x ** 2 + p.y ** 2) }, { code: 'f_0', value: p.inside ? '4' : '0' }]),
      line(m[1], [{ code: 'N', value: String(N) }, { code: `inside (${tx.in})`, value: String(count) }, { code: 'estimate = 4 · inside / N', value: n(piOf(free)) }]),
      line(m[2], [{ code: 'spread', value: n(f.spread) }, { code: 'expected_error = spread / √N', value: n(f.spread / side) }]),
      line(m[3], [{ code: 'π', value: n(Math.PI) }, { code: 'estimate − π', value: n(piOf(free) - Math.PI) }, { code: tx.typical, value: n(piError(side, false, 200)) }]),
      line(m[4], [{ code: 'side = √N', value: String(side) }, { code: `inside (${tx.in})`, value: String(inGrid) }, { code: 'estimate = 4 · inside / N', value: n(piOf(grid)) }, { code: 'estimate − π', value: n(piOf(grid) - Math.PI) }, { code: tx.typical, value: n(piError(side, true, 200)) }]),
    ];
  });

  // ---- le pixel ----------------------------------------------------------------------------------
  const cs = $derived(compileScene(step.scene(values)));
  /** La même scène, avec ou sans grille, et une autre graine ; 100 samples au plus, pour garder la page fluide. */
  const variant = (c: CompiledScene, stratify: boolean, seed: number): CompiledScene => ({ ...c, scene: { ...c.scene, render: { ...c.scene.render, stratify, seed, samplesPerPixel: Math.min(100, c.scene.render.samplesPerPixel) } } });
  const level = (c: number[]) => (c[0] + c[1] + c[2]) / 3;
  const goTo = (i: number, j: number) => Object.assign(pick, { i, j });
  function edge() {
    const { imageWidth: W, imageHeight: H } = cs.camera, c = variant(cs, false, 0), a = Math.floor(W * 0.45);
    for (let b = 0; b < H; b++) {
      const seen = Array.from({ length: 16 }, (_, s) => walkOf(c, a, b, s).bounces[0]?.kind === 'light').filter(Boolean).length;
      if (seen >= 5 && seen <= 11) return goTo(a, b);
    }
    goTo(a, Math.floor(H * 0.12));
  }
  $effect.pre(() => {
    keepPick(cs.camera.imageWidth, cs.camera.imageHeight);
    untrack(() => {
      if (monteCarloVisit.done) return;
      monteCarloVisit.done = true;
      edge();
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));
  const px = $derived.by(() => {
    if (part !== 'pixel') return null;
    const count = Math.min(100, cs.scene.render.samplesPerPixel), cells = Math.max(1, Math.floor(Math.sqrt(count)));
    const all = (stratify: boolean, seed: number) => { const c = variant(cs, stratify, seed); return Array.from({ length: count }, (_, s) => level(walkOf(c, i, j, s).color)); };
    const starts = [false, true].map((stratify) => {
      const c = variant(cs, stratify, 0);
      return Array.from({ length: count }, (_, s) => {
        const rng = new Rng(sampleSeed(0, j * c.camera.imageWidth + i, s)), cell = stratumOf(c.scene, s), a = rng.random(), b = rng.random();
        return { x: cell ? (cell.i + a) / cell.n : a, y: cell ? (cell.j + b) / cell.n : b, lamp: walkOf(c, i, j, s).bounces[0]?.kind === 'light' };
      });
    });
    const err = [false, true].map((stratify) => sd(Array.from({ length: 40 }, (_, seed) => sd(all(stratify, seed + 1)).mean)).spread);
    return { count, cells, starts, one: sd(all(false, 0)), err };
  });
  const pixel = $derived.by<CaseStep[]>(() => {
    if (!px) return [];
    const m = tx.px, { count, one, err, cells } = px;
    return [
      line(m[0], [{ code: 'samples_per_pixel', value: String(count) }, { code: 'side = floor(√samples_per_pixel)', value: String(cells) }]),
      line(m[1], [{ code: `mean (${tx.level})`, value: n(one.mean) }]),
      line(m[2], [{ code: 'spread', value: n(one.spread) }, { code: `expected_error = spread / √${count}`, value: n(one.spread / Math.sqrt(count)) }, { code: tx.half, value: String(4 * count) }]),
      line(m[3], [{ code: tx.free, value: n(err[0]) }, { code: tx.grid, value: n(err[1]) }, ...(err[0] > 0 ? [{ code: tx.ratio, value: n(err[1] / err[0]) }] : [])]),
    ];
  });
</script>

{#snippet sizes()}
  <span class="lbl">{tx.N}{locale === 'fr' ? ' :' : ':'}</span>
  {#each [4, 8, 16, 32, 64] as s (s)}<button class:on={side === s} onclick={() => (side = s)}>{s * s}</button>{/each}
{/snippet}
{#snippet spots()}
  <span class="lbl">{tx.at}{locale === 'fr' ? ' :' : ':'}</span>
  <button onclick={edge}>{tx.edge}</button><button onclick={() => goTo(Math.floor(cs.camera.imageWidth * 0.3), Math.floor(cs.camera.imageHeight * 0.88))}>{tx.floor}</button>
{/snippet}

{#if part === 'pi'}
  <StepCase {locale} id="mc-pi" {cs} steps={pi} keys={[]} controls={sizes} image={false} definedAt={{ spread: 2 }} />
{:else}
  <StepCase {locale} id="mc-pixel" {cs} follow={false} steps={pixel} keys={[]} controls={spots} definedAt={{ spread: 2 }}>
    {#snippet extra(k)}
      {#if k === 0 && px}
        <Sketch height={230} caption={tx.caption} max={420}>
          {#each px.starts as pts, q (q)}
            {@const x0 = q ? 390 : 50}
            <rect class="dim" x={x0} y="10" width="200" height="200" />
            {#if q}{#each Array.from({ length: px.cells - 1 }, (_, g) => ((g + 1) * 200) / px!.cells) as g (g)}<line class="dim thin ghost" x1={x0 + g} y1="10" x2={x0 + g} y2="210" /><line class="dim thin ghost" x1={x0} y1={10 + g} x2={x0 + 200} y2={10 + g} />{/each}{/if}
            {#each pts as p, s (s)}<circle class="fill {p.lamp ? 'or' : 'pale'}" cx={x0 + 200 * p.x} cy={10 + 200 * p.y} r="4" />{/each}
          {/each}
        </Sketch>
      {/if}
    {/snippet}
  </StepCase>
{/if}
