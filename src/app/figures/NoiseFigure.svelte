<script lang="ts">
  /**
   * Étape 16, les quatre idées, toutes calculées par le bruit du moteur (engine/perlin.ts) :
   *  - field : une tranche du bruit, du hasard pur au bruit de Perlin ;
   *  - cell : une case de la grille, ses vecteurs et le point qui s'y déplace ;
   *  - octaves : la turbulence le long d'une ligne, une échelle de plus à chaque cran ;
   *  - marble : des bandes régulières, déformées de plus en plus par la turbulence.
   */
  import type { Locale } from '../../steps/types';
  import { noiseCorners, noiseTables, noiseValue, perlin, turbulence } from '../../engine/perlin';
  import { Rng } from '../../engine/rng';
  import { Vec3 } from '../../engine/vec3';
  import Sketch from './Sketch.svelte';

  let { locale, mode }: { locale: Locale; mode: 'field' | 'cell' | 'octaves' | 'marble' } = $props();
  const T = {
    fr: {
      kinds: { random: 'hasard pur', cells: 'une valeur par case', smooth: 'valeurs mélangées', gradient: 'vecteurs (Perlin)' },
      say: {
        random: "Un tirage neuf à chaque point : deux points voisins n'ont aucun rapport.",
        cells: 'La même valeur dans toute la case : le motif se répète à chaque calcul, mais il change d’un coup au bord.',
        smooth: 'Les valeurs des coins, mélangées selon la distance. Le grain reste aligné sur la grille.',
        gradient: "Des vecteurs à la place des valeurs : les points clairs et sombres ne tombent plus sur les coins.",
      },
      cell: "En coupe, une case de la grille. Chaque coin a un {{turquoise:vecteur}} tiré au hasard, et vaut plus quand le {{rose:point}} se trouve du côté où ce vecteur pointe. En fond, le bruit de toute la case.",
      x: 'place en x', y: 'place en y', noise: 'bruit',
      oct: 'nombre d’échelles', octaves: "En gris, chaque bruit seul, deux fois plus fin et deux fois plus faible que le précédent. En {{rouge:rouge}}, leur somme.",
      amp: 'part de turbulence', marble: "À 0, un sinus : des bandes droites. La turbulence les décale, chacune d'une quantité différente selon l'endroit.",
    },
    en: {
      kinds: { random: 'pure chance', cells: 'one value per cell', smooth: 'blended values', gradient: 'vectors (Perlin)' },
      say: {
        random: 'A new draw at each point: two neighbouring points have nothing in common.',
        cells: 'The same value in the whole cell: the pattern is repeatable, but it changes abruptly at the edge.',
        smooth: 'The values of the corners, blended by distance. The grain still lines up with the grid.',
        gradient: 'Vectors in place of values: the light and dark spots no longer land on the corners.',
      },
      cell: 'In section, one cell of the grid. Each corner has a {{turquoise:vector}} drawn at random, and is worth more when the {{rose:point}} lies on the side this vector points to. In the background, the noise over the whole cell.',
      x: 'place in x', y: 'place in y', noise: 'noise',
      oct: 'number of scales', octaves: 'In grey, each noise alone, twice as fine and twice as weak as the one before. In {{rouge:red}}, their sum.',
      amp: 'share of turbulence', marble: 'At 0, a sine: straight stripes. The turbulence shifts them, each by a different amount depending on the place.',
    },
  };
  const t = $derived(T[locale]);

  /** Une image de w × h points de gris, calculés un par un. */
  function gray(w: number, h: number, at: (i: number, j: number) => number): string {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d')!, img = ctx.createImageData(w, h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const g = 255 * Math.min(1, Math.max(0, at(i, j)));
        img.data.set([g, g, g, 255], 4 * (j * w + i));
      }
    ctx.putImageData(img, 0, 0);
    return cv.toDataURL();
  }

  const KINDS = ['random', 'cells', 'smooth', 'gradient'] as const;
  let kind = $state<(typeof KINDS)[number]>('gradient');
  const field = $derived.by(() => {
    if (mode !== 'field') return '';
    const rng = new Rng(3);
    return gray(320, 120, (i, j) => (kind === 'random' ? rng.random() : noiseValue(kind, 1, new Vec3(i / 20, j / 20, 0.4))));
  });

  // Une case : le coin bas gauche de la figure est le point entier (CX, CY) ; la tranche passe par z = 0.
  const CX = 5, CY = 2, S = 200, X0 = 70, Y0 = 238;
  let px = $state(0.35), py = $state(0.6);
  // svelte-ignore state_referenced_locally
  const cellBack = mode === 'cell' ? gray(110, 110, (i, j) => 0.5 * (1 + perlin(new Vec3(CX + (i + 0.5) / 110, CY + 1 - (j + 0.5) / 110, 0)))) : '';
  const corners = $derived(noiseCorners(new Vec3(CX + px, CY + py, 0), true, true).filter((c) => c.d[2] === 0));
  const total = $derived(corners.reduce((s, c) => s + c.value * c.weight, 0));
  const vec = (k: number) => noiseTables().vectors[k];

  let octaves = $state(3);
  const N = 320, at = (i: number, k: number) => perlin(new Vec3((i / N) * 6 + 0.3, 1.7, 0.6).scale(2 ** k)) * 0.5 ** k;
  const line = (f: (i: number) => number, mid: number, amp: number) => Array.from({ length: N + 1 }, (_, i) => `${(i / N) * 600 + 20},${(mid - amp * f(i)).toFixed(1)}`).join(' ');
  const sum = $derived(mode === 'octaves' ? line((i) => { let s = 0; for (let k = 0; k < octaves; k++) s += at(i, k); return s; }, 72, 85) : '');
  // svelte-ignore state_referenced_locally
  const singles = mode === 'octaves' ? Array.from({ length: 7 }, (_, k) => line((i) => at(i, k), 158 + k * 18, 24)) : [];

  let amp = $state(4);
  const marble = $derived(mode === 'marble' ? gray(320, 120, (i, j) => { const p = new Vec3(j / 40, 0.5, i / 40); return 0.5 * (1 + Math.sin(4 * p.z + amp * turbulence(p))); }) : '');
</script>

{#if mode === 'field'}
  <Sketch height={240} caption={t.say[kind]}>
    <image href={field} width="640" height="240" preserveAspectRatio="none" style:image-rendering={kind === 'random' ? 'pixelated' : 'auto'} />
    {#snippet controls()}{#each KINDS as k (k)}<button class:on={kind === k} onclick={() => (kind = k)}>{t.kinds[k]}</button>{/each}{/snippet}
  </Sketch>
{:else if mode === 'cell'}
  <Sketch height={280} caption={t.cell}>
    <image href={cellBack} x={X0} y={Y0 - S} width={S} height={S} opacity="0.6" />
    <rect class="ciel thin" x={X0} y={Y0 - S} width={S} height={S} />
    {#each corners as c, k (k)}
      {@const x = X0 + c.d[0] * S}{@const y = Y0 - c.d[1] * S}{@const g = vec(c.index)}
      <line class="rose dash thin" x1={x} y1={y} x2={X0 + px * S} y2={Y0 - py * S} />
      <line class="turquoise thick" x1={x} y1={y} x2={x + 45 * g.x} y2={y - 45 * g.y} />
      <circle class="fill turquoise" cx={x + 45 * g.x} cy={y - 45 * g.y} r="5" />
      <circle class="fill ciel" cx={x} cy={y} r="4" />
      <rect class={c.value * c.weight < 0 ? 'fill dim' : 'fill rouge'} x={c.value * c.weight < 0 ? 480 + 260 * c.value * c.weight : 480} y={66 + k * 34} width={Math.abs(260 * c.value * c.weight)} height="14" />
      <text class="code ciel" x="350" y={78 + k * 34}>[{c.d[0]}, {c.d[1]}]</text>
      <text class="code" x="628" y={78 + k * 34} text-anchor="end">{(c.value * c.weight).toFixed(3)}</text>
    {/each}
    <line class="dim thin" x1="480" y1="58" x2="480" y2="222" />
    <text class="code rouge" x="628" y="226" text-anchor="end">{t.noise} = {total.toFixed(3)}</text>
    <circle class="fill rose" cx={X0 + px * S} cy={Y0 - py * S} r="7" />
    {#snippet controls()}
      <label><span class="lbl">{t.x}</span><input type="range" min="0" max="1" step="0.01" bind:value={px} /><span class="val">{px.toFixed(2)}</span></label>
      <label><span class="lbl">{t.y}</span><input type="range" min="0" max="1" step="0.01" bind:value={py} /><span class="val">{py.toFixed(2)}</span></label>
    {/snippet}
  </Sketch>
{:else if mode === 'octaves'}
  <Sketch height={290} caption={t.octaves}>
    <polyline class="rouge" points={sum} />
    {#each singles as s, k (k)}<polyline class="texte thin" class:ghost={k >= octaves} points={s} />{/each}
    {#snippet controls()}<label><span class="lbl">{t.oct}</span><input type="range" min="1" max="7" step="1" bind:value={octaves} /><span class="val">{octaves}</span></label>{/snippet}
  </Sketch>
{:else}
  <Sketch height={240} caption={t.marble}>
    <image href={marble} width="640" height="240" preserveAspectRatio="none" />
    {#snippet controls()}<label><span class="lbl">{t.amp}</span><input type="range" min="0" max="10" step="0.5" bind:value={amp} /><span class="val">{amp}</span></label>{/snippet}
  </Sketch>
{/if}
