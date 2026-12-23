<script lang="ts">
  /**
   * Étape 22, les quatre idées :
   *  - pi : des points au hasard dans un carré, et ce qu'ils disent de la surface du cercle ;
   *  - error : l'erreur typique selon le nombre de tirages, mesurée sur 200 essais, avec et sans grille ;
   *  - strata : les mêmes tirages, libres ou un par case ;
   *  - image : le bord de la lampe rendu par le moteur, sans grille puis avec.
   */
  import type { Locale } from '../../steps/types';
  import { darts, piError, piOf } from '../../engine/estimates';
  import { bookCamera } from '../../scenes/book2';
  import { cornell3 } from '../../scenes/book3';
  import ImageChoice from './ImageChoice.svelte';
  import Sketch from './Sketch.svelte';
  import { n } from './rayPixel';

  let { locale, mode }: { locale: Locale; mode: 'pi' | 'error' | 'strata' | 'image' } = $props();
  const T = {
    fr: {
      N: 'tirages', again: 'autres tirages', inside: 'dans le cercle', est: 'estimation de π', err: 'erreur typique', free: 'sans grille', grid: 'une grille',
      pi: 'Le côté du carré vaut 2, le rayon du cercle vaut 1. Les points {{rouge:dans le cercle}} sont comptés, les autres non.',
      error: "L'erreur typique sur π, mesurée sur 200 essais. Chaque graduation multiplie le nombre de tirages par 4.",
      strata: 'Le même nombre de tirages des deux côtés. À droite, chaque case en reçoit exactement un.',
      image: 'départ des rayons', o: [['au hasard', 'Neuf {{rouge:rayons}} par pixel, partis de n’importe où dans le pixel. Le bord de la {{or:lampe}} est irrégulier.'], ['une grille', "Neuf {{rouge:rayons}} par pixel, un par case d'une grille de 3 × 3. Le bord est plus régulier ; le bruit du plafond, lui, est le même."]],
    },
    en: {
      N: 'draws', again: 'other draws', inside: 'in the circle', est: 'estimate of π', err: 'typical error', free: 'without a grid', grid: 'a grid',
      pi: 'The side of the square is 2, the radius of the circle is 1. The points {{rouge:in the circle}} are counted, the others are not.',
      error: 'The typical error on π, measured over 200 tries. Each tick multiplies the number of draws by 4.',
      strata: 'The same number of draws on both sides. On the right, each cell gets exactly one.',
      image: 'start of the rays', o: [['at random', 'Nine {{rouge:rays}} per pixel, starting from anywhere in the pixel. The edge of the {{or:lamp}} is uneven.'], ['a grid', 'Nine {{rouge:rays}} per pixel, one per cell of a 3 × 3 grid. The edge is more even; the noise of the ceiling is the same.']],
    },
  };
  const t = $derived(T[locale]);
  // svelte-ignore state_referenced_locally
  let power = $state(8), run = $state(mode === 'strata' ? 1 : 0), side = $state(8), level = $state(2);
  const N = $derived(2 ** power);
  const pts = $derived(mode === 'pi' ? darts(N, run) : []);

  // svelte-ignore state_referenced_locally
  const curve = mode === 'error' ? [2, 4, 8, 16, 32, 64].map((s) => ({ N: s * s, plain: piError(s, false, 200), grid: piError(s, true, 200) })) : [];
  const X = (k: number) => 70 + k * 104, Y = (e: number) => 30 + ((0 - Math.log10(e)) * 170) / 3.2;
  const lines = [['plain', 'texte'], ['grid', 'rouge']] as const;

  const R = 105, at = (cx: number, p: { x: number; y: number }) => ({ cx: cx + p.x * R, cy: 125 - p.y * R });
  const close = (stratify: boolean) => {
    const v = { width: 80, spp: 9, depth: 50 }, s = cornell3(v, { stratify, content: 'empty', oneSided: false });
    return { ...s, camera: bookCamera(v, { lookfrom: [278, 278, -800], lookat: [218, 554, 270], vfov: 5, sensorWidth: 9, focusDist: 800 }) };
  };
</script>

{#if mode === 'pi'}
  <Sketch height={250} caption={t.pi}>
    <rect class="dim" x={150 - R} y={125 - R} width={2 * R} height={2 * R} />
    <circle class="texte" cx="150" cy="125" r={R} />
    {#each pts as p, k (k)}<circle class="fill {p.inside ? 'rouge' : 'pale'}" {...at(150, p)} r={N > 1000 ? 1.4 : 2.4} />{/each}
    <text x="300" y="60">{t.N} : {N}</text>
    <text class="rouge" x="300" y="95">{t.inside} : {pts.filter((p) => p.inside).length}</text>
    <text class="code" x="300" y="145">4 · {pts.filter((p) => p.inside).length} / {N} = {n(piOf(pts))}</text>
    <text class="code dim" x="300" y="180">π = 3.142</text>
    {#snippet controls()}<label><span class="lbl">{t.N}</span><input type="range" min="2" max="12" step="1" bind:value={power} /><span class="val">{N}</span></label><button onclick={() => run++}>{t.again}</button>{/snippet}
  </Sketch>
{:else if mode === 'error'}
  <Sketch height={250} caption={t.error}>
    {#each [1, 0.1, 0.01, 0.001] as e (e)}<line class="dim thin ghost" x1="60" y1={Y(e)} x2="620" y2={Y(e)} /><text class="code dim" x="54" y={Y(e) + 4} text-anchor="end">{e}</text>{/each}
    {#each curve as c, k (c.N)}<text class="code {k === level ? 'texte' : 'dim'}" x={X(k)} y="236" text-anchor="middle">{c.N}</text>{/each}
    <line class="dim dash" x1={X(level)} y1="24" x2={X(level)} y2="216" />
    {#each lines as [key, cls] (key)}
      <polyline class={cls} points={curve.map((c, k) => `${X(k)},${Y(c[key])}`).join(' ')} />
      <circle class="fill {cls}" cx={X(level)} cy={Y(curve[level][key])} r="5" />
    {/each}
    <text class="texte" x="620" y="22" text-anchor="end">{t.free} : {n(curve[level].plain)}</text>
    <text class="rouge" x="620" y="48" text-anchor="end">{t.grid} : {n(curve[level].grid)}</text>
    {#snippet controls()}<label><span class="lbl">{t.N}</span><input type="range" min="0" max="5" step="1" bind:value={level} /><span class="val">{curve[level].N}</span></label>{/snippet}
  </Sketch>
{:else if mode === 'strata'}
  <Sketch height={285} caption={t.strata}>
    {#each [150, 490] as cx, q (cx)}
      {@const d = darts(side * side, run, q ? side : 0)}
      <rect class="dim" x={cx - R} y={125 - R} width={2 * R} height={2 * R} />
      {#if q}{#each Array.from({ length: side - 1 }, (_, k) => cx - R + ((k + 1) * 2 * R) / side) as g, k (k)}<line class="dim thin ghost" x1={g} y1={125 - R} x2={g} y2={125 + R} /><line class="dim thin ghost" x1={cx - R} y1={g - cx + 125} x2={cx + R} y2={g - cx + 125} />{/each}{/if}
      <circle class="texte" {cx} cy="125" r={R} />
      {#each d as p, k (k)}<circle class="fill {p.inside ? 'rouge' : 'pale'}" {...at(cx, p)} r={side > 12 ? 2 : 3} />{/each}
      <text x={cx} y="252" text-anchor="middle">{q ? t.grid : t.free}</text>
      <text class="code" x={cx} y="275" text-anchor="middle">{n(piOf(d))}</text>
    {/each}
    {#snippet controls()}<span class="lbl">{t.N}{locale === 'fr' ? ' :' : ':'}</span>{#each [4, 8, 16] as s (s)}<button class:on={side === s} onclick={() => (side = s)}>{s * s}</button>{/each}<button onclick={() => run++}>{t.again}</button>{/snippet}
  </Sketch>
{:else}
  <ImageChoice {locale} label={t.image} options={t.o.map(([name, say], k) => ({ name, say, scene: close(k === 1) }))} />
{/if}
