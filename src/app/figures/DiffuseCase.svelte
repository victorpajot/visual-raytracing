<script lang="ts">
  /**
   * Étape 6, les deux cas pratiques, pour le pixel choisi (partagé avec les étapes 2 à 5) :
   *  - bounce : le premier rebond du sample 0 : le point touché, la normale, le vecteur unitaire tiré au hasard,
   *    le test du côté, le nouveau rayon et ce qu'il touche ;
   *  - walk : la chaîne complète de chaque sample (fond × ½ par rebond), puis la moyenne des N samples.
   * Mêmes tirages et mêmes noms que python/etapes/06_diffus.py, un petit schéma par ligne.
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import type { Locale, ParamValues } from '../../steps/types';
  import { n, v3, cssColor, sub, type V } from './rayPixel';
  import { compiled, meanColor, pixelWalks, walkSample, REFLECTANCE } from './diffuse';
  import BounceStepFigure from './BounceStepFigure.svelte';
  import ChainFigure from './ChainFigure.svelte';
  import { tick, untrack } from 'svelte';
  import Prose from '../Prose.svelte';
  import { imageGrid } from './grid';
  import { pick, diffuseVisit, keepPick } from './pick.svelte';

  let { locale, values, part }: { locale: Locale; values: ParamValues; part: 'bounce' | 'walk' } = $props();

  const cs = $derived(compiled(values));
  const c = $derived(pixelWalks(cs, pick));
  const N = $derived(c.spp);
  const w = $derived(c.samples[0]);
  const b = $derived(w.bounces[0] ?? null);
  const b2 = $derived(w.bounces[1] ?? null);
  // Changer la largeur de l'image ne doit pas déplacer le pixel étudié dans la scène.
  $effect.pre(() => {
    keepPick(c.width, c.height);
  });

  // À la première visite de l'étape : la colonne du milieu, et la première ligne (depuis le haut) dont le
  // sample 0 rebondit au moins deux fois (la sphère, puis le sol) avant le fond, sans rebond parasite (l'acné).
  $effect.pre(() => {
    untrack(() => {
      if (diffuseVisit.done) return;
      diffuseVisit.done = true;
      const i = Math.floor(c.width / 2);
      let j = Math.min(c.height - 1, Math.round(c.height * 0.5));
      for (let r = 0; r < c.height; r++) {
        const s = walkSample(cs, i, r, 0);
        if (s.end === 'background' && s.bounces.length >= 2 && s.bounces.every((x) => x.t > 0.01)) { j = r; break; }
      }
      pick.i = i;
      pick.j = j;
    });
  });

  const T = {
    fr: {
      intro: (w: number, h: number, N: number, d: number) => `Image de ${w} × ${h} pixels, ${N} ${N > 1 ? 'samples' : 'sample'} par pixel, ${d} ${d > 1 ? 'rayons' : 'rayon'} de profondeur max. Clique une case pour choisir le pixel ; le premier cas suit le sample 0.`,
      steps: [
        ["Repris des étapes 4 et 5 : le {{rouge:rayon}} du sample 0 et le point touché", "Sa {{rouge:direction}} vise un point au hasard du pixel ; l'objet le plus proche donne {{lime:t}}, et {{rose:P}} = {{or:œil}} + {{lime:t}} · {{rouge:direction}}."],
        ['La {{turquoise:normale}} en {{rose:P}}', 'Du {{violet:centre}} vers {{rose:P}}, ramenée à la longueur 1 ; elle dit de quel côté est l’extérieur.'],
        ['random_unit_vector : un vecteur de longueur 1, tiré au hasard', 'Trois tirages donnent un point du cube de côté 2 ; hors de la sphère unité, on recommence ; dedans, on le ramène à la longueur 1.'],
        ['random_on_hemisphere : du côté de la {{turquoise:normale}}', 'Le produit scalaire u · {{turquoise:n}} dit le côté : positif, u part vers l’extérieur ; sinon, on le retourne.'],
        ['Le nouveau {{rouge:rayon}}, et ce qu’il touche', 'Il part de {{rose:P}} dans la direction gardée : le même calcul recommence là où il touche, et le sample rapporte la réflectance × ce que voit ce {{rouge:rayon}}.'],
        ['Sample par sample : la chaîne jusqu’au fond', 'Chaque sample rebondit jusqu’au fond : sa couleur est celle du fond, × 0.5 par rebond ; passé la profondeur max, du noir.'],
        ['Repris de l’étape 5 : la moyenne des N samples, le clamp, les octets', 'La somme des N couleurs, multipliée par 1 / N : la couleur du pixel, puis × 255.999 et tronquée.'],
      ],
      col: 'i (colonne)', row: 'j (ligne)', goto: 'Voir le calcul, ligne', chosen: 'pixel choisi',
      key: 'Code couleur', keys: ['œil', 'point touché', 'normale', 'résultat de la ligne', 'pas intermédiaires'],
      caption: "Le {{ciel:capteur}} vu de face, depuis l'{{or:œil}} : chaque pixel peint avec la moyenne de ses samples, sans gamma.",
      sphere: 'la sphère', ground: 'le sol', sky: 'le fond', nothing: 'rien touché : le fond', kept: '≤ 1 : dans la sphère unité, gardé', rejected: '> 1 : hors de la sphère unité, on retire',
      side: (pos: boolean) => (pos ? "> 0 : u part vers l'extérieur, gardé" : '≤ 0 : u part sous la surface, retourné'),
      more: (m: number) => `… et ${m} autres samples, même calcul`, black: 'profondeur max : noir', next: 'la suite au cas pratique 2', chain: 'chaîne', acne: '0 : l’acné',
    },
    en: {
      intro: (w: number, h: number, N: number, d: number) => `Image of ${w} × ${h} pixels, ${N} ${N > 1 ? 'samples' : 'sample'} per pixel, max depth ${d} ${d > 1 ? 'rays' : 'ray'}. Click a cell to pick the pixel; the first case follows sample 0.`,
      steps: [
        ['Reused from steps 4 and 5: the {{rouge:ray}} of sample 0 and the hit point', 'Its {{rouge:direction}} aims at a random point of the pixel; the closest object gives {{lime:t}}, and {{rose:P}} = {{or:eye}} + {{lime:t}} · {{rouge:direction}}.'],
        ['The {{turquoise:normal}} at {{rose:P}}', 'From the {{violet:centre}} to {{rose:P}}, brought to length 1; it says which side is outside.'],
        ['random_unit_vector: a random vector of length 1', 'Three draws give a point of the cube of side 2; outside the unit sphere, we try again; inside, we bring it to length 1.'],
        ['random_on_hemisphere: on the side of the {{turquoise:normal}}', 'The dot product u · {{turquoise:n}} tells the side: positive, u heads outside; otherwise, we flip it.'],
        ['The new {{rouge:ray}}, and what it hits', 'It leaves {{rose:P}} in the kept direction: the same computation starts again where it hits, and the sample brings back the reflectance × what this {{rouge:ray}} sees.'],
        ['Sample by sample: the chain up to the background', 'Each sample bounces until the background: its colour is that of the background, × 0.5 per bounce; past the max depth, black.'],
        ['Reused from step 5: the mean of the N samples, the clamp, the bytes', 'The sum of the N colours, multiplied by 1 / N: the colour of the pixel, then × 255.999 and truncated.'],
      ],
      col: 'i (column)', row: 'j (row)', goto: 'See the computation, line', chosen: 'chosen pixel',
      key: 'Colour code', keys: ['eye', 'hit point', 'normal', 'result of the line', 'intermediate steps'],
      caption: 'The {{ciel:sensor}} seen from the front, from the {{or:eye}}: each pixel painted with the mean of its samples, without gamma.',
      sphere: 'the sphere', ground: 'the ground', sky: 'the background', nothing: 'nothing hit: the background', kept: '≤ 1: inside the unit sphere, kept', rejected: '> 1: outside the unit sphere, try again',
      side: (pos: boolean) => (pos ? '> 0: u heads outside, kept' : '≤ 0: u heads below the surface, flipped'),
      more: (m: number) => `… and ${m} more samples, same computation`, black: 'max depth: black', next: 'continued in worked example 2', chain: 'chain', acne: '0: shadow acne',
    },
  };
  const tx = $derived(typoDeep(T[locale]));
  const PARTS: Record<typeof part, [number, number]> = { bounce: [0, 5], walk: [5, 7] };
  const range = $derived(PARTS[part]);

  const seen = (w: number) => (w === 0 ? tx.sphere : w === 1 ? tx.ground : tx.sky);
  // Au-delà de 8 samples, les tableaux montrent les 4 premiers et une ligne « … et m autres ».
  const shown = $derived(N <= 8 ? c.samples : c.samples.slice(0, 4));
  const hidden = $derived(N - shown.length);
  /** La couleur que voit rebond_1 : fond × 0.5^(k − 1), ou noir. */
  const seenByBounce = $derived<V>(w.sky ? (w.sky.map((x) => x * w.factor / REFLECTANCE) as V) : [0, 0, 0]);

  type Row = { code: string; value?: string; detail?: boolean; sw?: V };
  const moreRow = (): Row[] => (hidden ? [{ code: tx.more(hidden), detail: true }] : []);
  // Un rebond à t presque nul, c'est l'acné : le rayon repart juste sous la surface qu'il vient de quitter.
  const chainOf = (s: typeof w) => [...s.bounces.map((x) => `${seen(x.winner)} (t = ${x.t < 1e-3 ? tx.acne : n(x.t)})`), s.end === 'background' ? tx.sky : tx.black].join(' → ');
  const rows = $derived<Row[][]>([
    b
      ? [
          { code: 'direction_0 = pixel_sample_0 − eye', value: v3(w.dir0) },
          { code: 't', value: `${n(b.t)}  (${seen(b.winner)})` },
          { code: 'P = eye + t × direction_0', value: v3(b.p) },
        ]
      : [
          { code: 'direction_0 = pixel_sample_0 − eye', value: v3(w.dir0) },
          { code: 't', value: tx.nothing },
          { code: 'color_0 = fond', value: v3(w.color), sw: w.color },
        ],
    b
      ? [
          { code: 'P − center', value: v3(sub(b.p, b.center)) },
          { code: `= [${n(b.p[0])} − ${n(b.center[0])}, ${n(b.p[1])} − (${n(b.center[1])}), ${n(b.p[2])} − (${n(b.center[2])})]`, detail: true },
          { code: 'n = (P − center) × (1 / radius)', value: v3(b.normal) },
          { code: `radius = ${n(b.radius)}`, detail: true },
        ]
      : [],
    b
      ? [
          ...b.tries.flatMap((tr) => [
            { code: 'p = [random() × 2 − 1, random() × 2 − 1, random() × 2 − 1]', value: v3(tr.p) },
            { code: `lensq = p · p = ${n(tr.lensq)}`, detail: true },
            { code: tr.ok ? tx.kept : tx.rejected, detail: true },
          ]),
          { code: 'u = p × (1 / √lensq)', value: v3(b.u) },
        ]
      : [],
    b
      ? [
          { code: 'u · n', value: n(b.dotUN) },
          { code: `= ${n(b.u[0])} × ${n(b.normal[0])} + ${n(b.u[1])} × (${n(b.normal[1])}) + ${n(b.u[2])} × ${n(b.normal[2])}`, detail: true },
          { code: tx.side(!b.flipped), detail: true },
          { code: b.flipped ? 'direction_1 = −u' : 'direction_1 = u', value: v3(b.out) },
        ]
      : [],
    b
      ? [
          { code: 'rebond_1 = (P, direction_1)' },
          ...(b2
            ? [
                { code: 't_1', value: `${n(b2.t)}  (${seen(b2.winner)})` },
                { code: 'P_1 = P + t_1 × direction_1', value: v3(b2.p) },
              ]
            : w.end === 'background'
              ? [{ code: 'rebond_1 →  ' + tx.nothing, value: v3(w.sky!), sw: w.sky! }]
              : [{ code: 'rebond_1 →  ' + tx.black, value: '[0, 0, 0]', sw: [0, 0, 0] as V }]),
          { code: 'color_0 = reflectance × color(rebond_1)', value: v3(w.color), sw: w.color },
          { code: `= ${n(REFLECTANCE)} × ${v3(seenByBounce)}${b2 ? `   (${tx.next})` : ''}`, detail: true },
        ]
      : [],
    [
      ...shown.flatMap((s) => [
        s.sky
          ? { code: `color_${s.s} = reflectance^${s.bounces.length} × fond`, value: v3(s.color), sw: s.color }
          : { code: `color_${s.s} = [0, 0, 0]`, value: tx.black, sw: [0, 0, 0] as V },
        { code: `${tx.chain} : ${chainOf(s)}${s.sky ? ` = ${v3(s.sky)}` : ''}`, detail: true },
      ]),
      ...moreRow(),
    ],
    [
      { code: `sum = color_0 + … + color_${N - 1}`, value: v3(c.sum) },
      { code: 'pixel_color = sum × (1 / samples_per_pixel)', value: v3(c.mean), sw: c.mean },
      { code: `= sum × (1 / ${N})`, detail: true },
      { code: 'bytes = int(255.999 × clamp(pixel_color, 0, 1))', value: c.bytes.join(' '), sw: c.clamped },
    ],
  ]);

  // Chaque variable d'une formule renvoie à la ligne qui la calcule (clic → défilement + surbrillance),
  // seulement à l'intérieur du cas affiché. Le nom complet d'abord (direction_1 → ligne 3), puis sans suffixe.
  const DEFINED_AT: Record<string, number> = { direction_0: 0, t: 0, P: 0, n: 1, p: 2, lensq: 2, u: 2, direction_1: 3, rebond_1: 4, t_1: 4, P_1: 4, color_0: 4, color: 5, sum: 6, pixel_color: 6, bytes: 6 };
  type Part = { text: string; to?: number; name?: string };
  /** Les variables qui ont une couleur, la même que dans les textes et les schémas. */
  const NAMED = new Set(['eye', 'direction', 'P', 'n', 'center', 'radius', 't']);
  function parts(code: string, here: number): Part[] {
    const out: Part[] = [];
    let last = 0;
    for (const m of code.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) {
      const base = m[0].replace(/_\d+$/, '');
      const to = DEFINED_AT[m[0]] ?? DEFINED_AT[base];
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
    document.getElementById(`df-step-${to}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    flash = to;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => (flash = -1), 1600);
  }

  // Schéma : la vraie grille de l'image tant qu'elle reste lisible (≤ 32 colonnes), chaque case
  // dans la couleur que lui donne le code : la moyenne de ses N samples (le rendu, sans gamma).
  const X0 = 120, Y0 = 50, W = 448;
  const grid = $derived(imageGrid(c.width, c.height));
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
        row.push(cssColor(meanColor(cs, px.i, px.j, 16)));
      }
      out.push(row);
    }
    return out;
  });
  const sel = $derived({ x: X0 + (grid.cellOf(c.i, c.j).k + 0.5) * CW, y: Y0 + (grid.cellOf(c.i, c.j).r + 0.5) * CW });
</script>

<div class="worked">
  <p class="intro">{tx.intro(c.width, c.height, N, c.depth)}</p>
  <p class="key"><span class="kt">{tx.key}{locale === 'fr' ? '\u00A0: ' : ': '}</span><i class="or"></i>{tx.keys[0]} · <i class="rose"></i>{tx.keys[1]} · <i class="turquoise"></i>{tx.keys[2]} · <i class="rouge"></i>{tx.keys[3]} · <i class="pale"></i>{tx.keys[4]}</p>

  <div class="pick">
    <label>{tx.col} <input type="number" min="0" max={c.width - 1} bind:value={pick.i} /></label>
    <label>{tx.row} <input type="number" min="0" max={c.height - 1} bind:value={pick.j} /></label>
  </div>

  <figure>
    <svg viewBox="0 0 640 {Y0 + H + 40}" role="img" aria-label={plainText(tx.caption)}>
      {#each cells as row, r (r)}
        {#each row as fill, k (k)}
          {@const px = grid.at(k, r)}{@const on = grid.cellIndex(c.i, c.j).k === k && grid.cellIndex(c.i, c.j).r === r}
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <rect class="cell pickable" class:on x={X0 + k * CW} y={Y0 + r * CW} width={CW} height={CW} style:fill={fill} onclick={() => { pick.i = px.i; pick.j = px.j; }} />
        {/each}
      {/each}
      <rect class="frame" x={X0} y={Y0} width={W} height={H} />
      <circle class="sel" cx={sel.x} cy={sel.y} r={Math.max(3, Math.min(6, CW * 0.4))} />
      <text class="code r" x={X0 + W} y={Y0 + H + 26} text-anchor="end">{tx.chosen} ({c.i}, {c.j})</text>
    </svg>
    <figcaption><Prose text={tx.caption} inline /></figcaption>
  </figure>

  <section class="part">
    <ol start={range[0] + 1}>
      {#each tx.steps.slice(range[0], range[1]) as [title, text], kk (kk)}
        {@const k = range[0] + kk}
        <li id="df-step-{k}" class:flash={flash === k}>
          <div class="txt"><Prose text={`**${title}.** ${text}`} /></div>
          {#if k <= 4}
            <BounceStepFigure k={k as 0 | 1 | 2 | 3 | 4} {w} {locale} />
          {:else}
            <ChainFigure k={k as 5 | 6} {c} {shown} {locale} />
          {/if}
          <table>
            <tbody>
              {#each rows[k] as row, r (r)}
                <tr class:detail={!!row.detail}>
                  {#if row.detail}
                    <!-- Le détail du calcul (la substitution, composante par composante), en sourd. -->
                    <td class="f" colspan="2">{row.code}</td>
                  {:else}
                    <td class="f">{#each parts(row.code, k) as part, p (p)}{#if part.to !== undefined}<button class="var {part.name}" title={`${tx.goto} ${part.to + 1}`} onclick={() => jump(part.to!)}>{part.text}</button>{:else if part.name}<span class="self {part.name}">{part.text}</span>{:else}{part.text}{/if}{/each}</td>
                    <td class="v">{#if row.sw}<i class="sw" style:background={cssColor(row.sw)}></i>{/if}{row.value ?? ''}</td>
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
  .key i.rose { background: var(--rose); }
  .key i.turquoise { background: var(--turquoise); }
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
  .sel { fill: none; stroke: var(--texte); stroke-width: 2; }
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
  .var.P, .self.P { color: var(--rose); }
  .var.n, .self.n { color: var(--turquoise); }
  .var.center, .self.center { color: var(--violet); }
  .var.radius, .self.radius { color: var(--vert); }
  .var.t, .self.t { color: var(--lime); }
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
