<script lang="ts">
  /**
   * Étape 5, les deux cas pratiques, pour le pixel choisi (partagé avec les étapes 2 à 4) :
   *  - samples : les N rayons du pixel, tirés au hasard dans son carré, et ce que chacun voit ;
   *  - mean : la somme des N couleurs, divisée par N, le clamp et les octets.
   * Mêmes tirages et mêmes noms que python/etapes/05_antialiasing.py, un petit schéma par ligne.
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import type { Locale, ParamValues } from '../../steps/types';
  import { n, v3, cssColor, type V } from './rayPixel';
  import { pixelSamples, meanColor } from './antialias';
  import SampleFigure from './SampleFigure.svelte';
  import MeanFigure from './MeanFigure.svelte';
  import { tick, untrack } from 'svelte';
  import Prose from '../Prose.svelte';
  import { imageGrid } from './grid';
  import { pick, antialiasVisit, keepPick } from './pick.svelte';

  let { locale, values, part }: { locale: Locale; values: ParamValues; part: 'samples' | 'mean' } = $props();

  const c = $derived(pixelSamples(values, pick));
  const ray = $derived(c.ray);
  const N = $derived(c.spp);
  // Changer la largeur de l'image ne doit pas déplacer le pixel étudié dans la scène.
  $effect.pre(() => {
    keepPick(ray.width, ray.height);
  });

  // À la première visite de l'étape : la colonne du milieu, et la première ligne (depuis le haut) dont les
  // rayons ne voient pas tous la même chose, le bord de la sphère ; sinon une ligne du haut de la sphère.
  $effect.pre(() => {
    untrack(() => {
      if (antialiasVisit.done) return;
      antialiasVisit.done = true;
      const i = Math.floor(ray.width / 2);
      let j = Math.min(ray.height - 1, Math.round(ray.height * 0.2));
      for (let r = 0; r < ray.height; r++) {
        const w = new Set(pixelSamples(values, { i, j: r }).samples.map((s) => s.hit.winner));
        if (w.size > 1) { j = r; break; }
      }
      pick.i = i;
      pick.j = j;
    });
  });

  const T = {
    fr: {
      intro: (w: number, h: number, N: number) => `Image de ${w} × ${h} pixels, ${N} ${N > 1 ? 'rayons' : 'rayon'} par pixel. Clique une case pour choisir le pixel.`,
      steps: [
        ["Repris de l'étape 2 : le centre du pixel et le pas d'un pixel", 'Le pixel choisi est un carré du {{ciel:capteur}} : son centre, et ses deux côtés, pixel_delta_u (vers la droite) et pixel_delta_v (vers le bas).'],
        ['Deux tirages par {{rouge:rayon}}', 'random() donne un nombre entre 0 et 1 ; moins 0.5, il tombe entre −0.5 et 0.5 : un décalage au hasard, en pas de pixel, dans chaque sens.'],
        ['pixel_sample : le point visé', 'Le centre du pixel, décalé de offset_x pas vers la droite et de offset_y pas vers le bas : un point au hasard du carré.'],
        ['Ce que voit chaque {{rouge:rayon}}', "Sa {{rouge:direction}} = pixel_sample − {{or:œil}}, puis le calcul de l'étape 4 : l'objet le plus proche et sa {{turquoise:normale}} peinte, ou le fond."],
        ['La somme des N couleurs', 'Composante par composante : les rouges ensemble, les verts ensemble, les bleus ensemble.'],
        ['La moyenne : multipliée par 1 / N', 'pixel_samples_scale = 1 / N ; la somme multipliée par ce nombre, composante par composante : la couleur du pixel.'],
        ['Le clamp, puis les octets', 'Chaque composante ramenée entre 0 et 1 (sans effet ici), puis × 255.999 et tronquée : les trois nombres du PPM.'],
      ],
      col: 'i (colonne)', row: 'j (ligne)', goto: 'Voir le calcul, ligne', chosen: 'pixel choisi',
      key: 'Code couleur', keys: ['œil', 'capteur', 'résultat de la ligne', 'pas intermédiaires'],
      caption: "Le {{ciel:capteur}} vu de face, depuis l'{{or:œil}} : chaque pixel peint avec la moyenne de ses {{rouge:rayons}}.",
      sphere: 'la sphère', ground: 'le sol', sky: 'le fond', more: (m: number) => `… et ${m} autres rayons, même calcul`, chans: ['rouge', 'vert', 'bleu'],
    },
    en: {
      intro: (w: number, h: number, N: number) => `Image of ${w} × ${h} pixels, ${N} ${N > 1 ? 'rays' : 'ray'} per pixel. Click a cell to pick the pixel.`,
      steps: [
        ['Reused from step 2: the centre of the pixel and the pixel step', 'The chosen pixel is a square of the {{ciel:sensor}}: its centre, and its two sides, pixel_delta_u (to the right) and pixel_delta_v (down).'],
        ['Two draws per {{rouge:ray}}', 'random() gives a number between 0 and 1; minus 0.5, it lands between −0.5 and 0.5: a random offset, in pixel steps, in each direction.'],
        ['pixel_sample: the aimed point', 'The centre of the pixel, shifted by offset_x steps to the right and offset_y steps down: a random point of the square.'],
        ['What each {{rouge:ray}} sees', 'Its {{rouge:direction}} = pixel_sample − {{or:eye}}, then the computation of step 4: the closest object and its painted {{turquoise:normal}}, or the background.'],
        ['The sum of the N colours', 'Component by component: the reds together, the greens together, the blues together.'],
        ['The mean: multiplied by 1 / N', 'pixel_samples_scale = 1 / N; the sum multiplied by this number, component by component: the colour of the pixel.'],
        ['The clamp, then the bytes', 'Each component brought back between 0 and 1 (no effect here), then × 255.999 and truncated: the three numbers of the PPM.'],
      ],
      col: 'i (column)', row: 'j (row)', goto: 'See the computation, line', chosen: 'chosen pixel',
      key: 'Colour code', keys: ['eye', 'sensor', 'result of the line', 'intermediate steps'],
      caption: 'The {{ciel:sensor}} seen from the front, from the {{or:eye}}: each pixel painted with the mean of its {{rouge:rays}}.',
      sphere: 'the sphere', ground: 'the ground', sky: 'the background', more: (m: number) => `… and ${m} more rays, same computation`, chans: ['red', 'green', 'blue'],
    },
  };
  const tx = $derived(typoDeep(T[locale]));
  const PARTS: Record<typeof part, [number, number]> = { samples: [0, 4], mean: [4, 7] };
  const range = $derived(PARTS[part]);

  const num = (x: number) => (x < 0 ? `(${n(x)})` : n(x));
  const seen = (w: number) => (w === 0 ? tx.sphere : w === 1 ? tx.ground : tx.sky);
  // Au-delà de 8 rayons, les tableaux montrent les 4 premiers et une ligne « … et m autres ».
  const shown = $derived(N <= 8 ? c.samples : c.samples.slice(0, 4));
  const hidden = $derived(N - shown.length);

  type Row = { code: string; value?: string; detail?: boolean; sw?: V };
  const moreRow = (): Row[] => (hidden ? [{ code: tx.more(hidden), detail: true }] : []);
  const rows = $derived<Row[][]>([
    [
      { code: 'pixel_center = pixel00 + i × pixel_delta_u + j × pixel_delta_v', value: v3(ray.center) },
      { code: 'pixel_delta_u', value: v3(ray.du) },
      { code: 'pixel_delta_v', value: v3(ray.dv) },
    ],
    [
      ...shown.flatMap((s) => [
        { code: `offset_${s.s} = [random() − 0.5, random() − 0.5]`, value: `[${n(s.ox)}, ${n(s.oy)}]` },
        { code: `= [${n(s.r1)} − 0.5, ${n(s.r2)} − 0.5]`, detail: true },
      ]),
      ...moreRow(),
    ],
    [
      ...shown.flatMap((s) => [
        { code: `pixel_sample_${s.s} = pixel_center + offset_${s.s}[0] × pixel_delta_u + offset_${s.s}[1] × pixel_delta_v`, value: v3(s.pixelSample) },
        { code: `= [${n(ray.center[0])} + ${num(s.ox)} × ${num(ray.du[0])}, ${n(ray.center[1])} + ${num(s.oy)} × ${num(ray.dv[1])}, ${n(ray.center[2])}]`, detail: true },
      ]),
      ...moreRow(),
    ],
    [
      ...shown.flatMap((s) => [
        { code: `direction_${s.s} = pixel_sample_${s.s} − eye`, value: v3(s.dir) },
        { code: `color_${s.s}`, value: `${seen(s.hit.winner)} · ${v3(s.color)}`, sw: s.color },
      ]),
      ...moreRow(),
    ],
    [
      ...shown.map((s) => ({ code: `color_${s.s}`, value: v3(s.color), sw: s.color })),
      ...moreRow(),
      { code: `sum = color_0 + … + color_${N - 1}`, value: v3(c.sum) },
      ...(N <= 8 ? [0, 1, 2].map((ch) => ({ code: `${tx.chans[ch]}${locale === 'fr' ? '\u00A0' : ''}: ${c.samples.map((s) => n(s.color[ch])).join(' + ')} = ${n(c.sum[ch])}`, detail: true })) : []),
    ],
    [
      { code: 'pixel_samples_scale = 1 / samples_per_pixel', value: n(c.scale) },
      { code: `= 1 / ${N}`, detail: true },
      { code: 'pixel_color = sum × pixel_samples_scale', value: v3(c.mean), sw: c.mean },
    ],
    [
      { code: 'red = clamp(pixel_color[0], 0, 1)', value: n(c.clamped[0]) },
      { code: 'green = clamp(pixel_color[1], 0, 1)', value: n(c.clamped[1]) },
      { code: 'blue = clamp(pixel_color[2], 0, 1)', value: n(c.clamped[2]) },
      { code: 'bytes = int(255.999 × [red, green, blue])', value: c.bytes.join(' '), sw: c.clamped },
    ],
  ]);

  // Chaque variable d'une formule renvoie à la ligne qui la calcule (clic → défilement + surbrillance),
  // seulement à l'intérieur du cas affiché. offset_3 → offset, pixel_sample_0 → pixel_sample…
  const DEFINED_AT: Record<string, number> = { pixel_center: 0, pixel_delta_u: 0, pixel_delta_v: 0, offset: 1, pixel_sample: 2, direction: 3, color: 3, sum: 4, pixel_samples_scale: 5, pixel_color: 5, red: 6, green: 6, blue: 6 };
  type Part = { text: string; to?: number; name?: string };
  /** Les variables qui ont une couleur, la même que dans les textes et les schémas. */
  const NAMED = new Set(['eye', 'direction']);
  function parts(code: string, here: number): Part[] {
    const out: Part[] = [];
    let last = 0;
    for (const m of code.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) {
      const base = m[0].replace(/_\d+$/, '');
      const to = DEFINED_AT[base];
      const name = NAMED.has(base) ? base : undefined;
      if (to === undefined && !name) continue;
      if (m.index! > last) out.push({ text: code.slice(last, m.index) });
      if (to !== undefined && to !== here && to >= range[0] && to < range[1]) out.push({ text: m[0], to, name: base });
      else out.push({ text: m[0], name: name ?? base });
      last = m.index! + m[0].length;
    }
    if (last < code.length) out.push({ text: code.slice(last) });
    return out;
  }
  let flash = $state(-1);
  let flashTimer: ReturnType<typeof setTimeout> | undefined;
  async function jump(to: number) {
    await tick();
    document.getElementById(`aa-step-${to}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    flash = to;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => (flash = -1), 1600);
  }

  // Schéma : la vraie grille de l'image tant qu'elle reste lisible (≤ 32 colonnes), chaque case
  // dans la couleur que lui donne le code : la moyenne de ses N rayons.
  const X0 = 120, Y0 = 50, W = 448;
  const grid = $derived(imageGrid(ray.width, ray.height));
  const NC = $derived(grid.cols);
  const NR = $derived(grid.rows);
  const CW = $derived(W / NC);
  const H = $derived(NR * CW);
  const cells = $derived.by(() => {
    const out: string[][] = [];
    for (let r = 0; r < NR; r++) {
      const row: string[] = [];
      for (let k = 0; k < NC; k++) {
        const px = grid.at(k, r);
        row.push(cssColor(meanColor(values, px.i, px.j, N)));
      }
      out.push(row);
    }
    return out;
  });
  const sel = $derived({ x: X0 + (grid.cellOf(ray.i, ray.j).k + 0.5) * CW, y: Y0 + (grid.cellOf(ray.i, ray.j).r + 0.5) * CW });
</script>

<div class="worked">
  <p class="intro">{tx.intro(ray.width, ray.height, N)}</p>
  <p class="key"><span class="kt">{tx.key}{locale === 'fr' ? '\u00A0: ' : ': '}</span><i class="or"></i>{tx.keys[0]} · <i class="ciel"></i>{tx.keys[1]} · <i class="rouge"></i>{tx.keys[2]} · <i class="pale"></i>{tx.keys[3]}</p>

  <div class="pick">
    <label>{tx.col} <input type="number" min="0" max={ray.width - 1} bind:value={pick.i} /></label>
    <label>{tx.row} <input type="number" min="0" max={ray.height - 1} bind:value={pick.j} /></label>
  </div>

  <figure>
    <svg viewBox="0 0 640 {Y0 + H + 40}" role="img" aria-label={plainText(tx.caption)}>
      {#each cells as row, r (r)}
        {#each row as fill, k (k)}
          {@const px = grid.at(k, r)}{@const on = grid.cellIndex(ray.i, ray.j).k === k && grid.cellIndex(ray.i, ray.j).r === r}
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <rect class="cell pickable" class:on x={X0 + k * CW} y={Y0 + r * CW} width={CW} height={CW} style:fill={fill} onclick={() => { pick.i = px.i; pick.j = px.j; }} />
        {/each}
      {/each}
      <rect class="frame" x={X0} y={Y0} width={W} height={H} />
      <circle class="sel" cx={sel.x} cy={sel.y} r={Math.max(3, Math.min(6, CW * 0.4))} />
      <text class="code r" x={X0 + W} y={Y0 + H + 26} text-anchor="end">{tx.chosen} ({ray.i}, {ray.j})</text>
    </svg>
    <figcaption><Prose text={tx.caption} inline /></figcaption>
  </figure>

  <section class="part">
    <ol start={range[0] + 1}>
      {#each tx.steps.slice(range[0], range[1]) as [title, text], kk (kk)}
        {@const k = range[0] + kk}
        <li id="aa-step-{k}" class:flash={flash === k}>
          <div class="txt"><Prose text={`**${title}.** ${text}`} /></div>
          {#if k <= 3}
            <SampleFigure k={k as 0 | 1 | 2 | 3} {c} {values} {locale} />
          {:else}
            <MeanFigure k={k as 4 | 5 | 6} {c} {locale} />
          {/if}
          <table>
            <tbody>
              {#each rows[k] as row (row.code)}
                <tr class:detail={!!row.detail}>
                  {#if row.detail}
                    <!-- Le détail du calcul (la substitution, composante par composante), en sourd. -->
                    <td class="f" colspan="2">{row.code}</td>
                  {:else}
                    <td class="f">{#each parts(row.code, k) as part, p (p)}{#if part.to !== undefined}<button class="var {part.name}" title={`${tx.goto} ${part.to + 1}`} onclick={() => jump(part.to!)}>{part.text}</button>{:else if part.name}<span class="self {part.name}">{part.text}</span>{:else}{part.text}{/if}{/each}</td>
                    <td class="v">{#if row.sw}<i class="sw" style:background={cssColor(row.sw)}></i>{/if}{row.value}</td>
                  {/if}
                </tr>
              {/each}
            </tbody>
          </table>
        </li>
      {/each}
    </ol>
  </section>
</div>

<style>
  .worked { display: flex; flex-direction: column; gap: 10px; max-width: 72ch; }
  .intro { margin: 0; }
  .key { margin: 0; color: var(--text-dim); font-size: 0.85rem; }
  .key .kt { color: var(--text); }
  .key i { display: inline-block; width: 0.7em; height: 0.7em; border-radius: 50%; margin: 0 4px 0 2px; vertical-align: -1px; }
  .key i.or { background: var(--or); }
  .key i.ciel { background: var(--ciel); }
  .key i.rouge { background: var(--rouge); }
  .key i.pale { background: var(--pale); }
  .txt :global(p) { margin: 0 0 4px; }
  figure { margin: 0; max-width: 640px; }
  svg { width: 100%; height: auto; display: block; }
  figcaption { margin-top: 4px; color: var(--text-dim); font-size: 0.85rem; }
  .cell { stroke: var(--encre); stroke-width: 0.5; }
  .cell.pickable { cursor: pointer; }
  .cell.pickable:hover { stroke: var(--texte); stroke-width: 1.5; }
  .cell.on { stroke: var(--texte); stroke-width: 2; }
  .frame { fill: none; stroke: var(--ciel); stroke-width: 2.5; }
  .sel { fill: none; stroke: var(--encre); stroke-width: 2; }
  .pick { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
  .pick label { display: flex; align-items: center; gap: 6px; font-family: var(--font-mono); font-size: 0.85rem; color: var(--text-dim); }
  .pick input { width: 4.5em; background: var(--surface-2); color: var(--text); border: 1px solid var(--border); border-radius: 6px; padding: 4px 6px; font: inherit; }
  .code { font: 500 13px var(--font-mono); }
  .code.r { fill: var(--rouge); }
  .part { border: none; background: none; }
  ol { margin: 0; padding: 0 0 0 1.6em; display: flex; flex-direction: column; gap: 14px; }
  li { border-radius: 8px; transition: background 0.4s, box-shadow 0.4s; }
  li.flash { background: color-mix(in srgb, var(--or) 10%, transparent); box-shadow: 0 0 0 6px color-mix(in srgb, var(--or) 10%, transparent); }
  .var { all: unset; cursor: pointer; color: var(--ciel); text-decoration: underline dotted; text-underline-offset: 3px; border-radius: 3px; }
  .var.eye, .self.eye { color: var(--or); }
  .var.direction, .self.direction { color: var(--rouge-texte); }
  .var:hover, .var:focus-visible { background: color-mix(in srgb, var(--ciel) 18%, transparent); outline: none; }
  table { border-collapse: collapse; font-family: var(--font-mono); font-size: 0.82rem; width: 100%; }
  td { padding: 3px 8px; background: var(--surface-2); border-bottom: 1px solid var(--bg); vertical-align: top; }
  td.f { color: var(--text); word-break: break-word; }
  td.v { color: var(--ciel); white-space: nowrap; text-align: right; width: 1%; }
  tr.detail td { color: var(--pale); font-size: 0.76rem; padding: 0 8px 4px 20px; }
  .sw { display: inline-block; width: 0.9em; height: 0.9em; border-radius: 3px; border: 1px solid var(--border); margin-right: 6px; vertical-align: -2px; }
  @media (max-width: 640px) {
    table, tbody, tr, td { display: block; width: auto; }
    td.v { text-align: left; border-bottom: 6px solid var(--bg); width: auto; }
  }
</style>
