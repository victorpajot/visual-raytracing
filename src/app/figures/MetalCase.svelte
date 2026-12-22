<script lang="ts">
  /**
   * Étape 8, les deux cas pratiques, pour le pixel choisi (partagé avec les étapes 2 à 7) :
   *  - mirror : la direction de sortie du premier rebond sur du métal, ligne par ligne ;
   *  - fuzz   : la même direction brouillée, les N tirages du pixel, et le rebond qui repart.
   * Mêmes tirages et mêmes noms que python/etapes/08_metal.py, un petit schéma par ligne.
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import type { Locale, ParamValues } from '../../steps/types';
  import { n, v3, cssColor, mul, sub, type V } from './rayPixel';
  import { compiled, firstMetal, pixelMetal, metalWalk, pickMetalPixel, type MetalBounce } from './metal';
  import ReflectStepFigure from './ReflectStepFigure.svelte';
  import FuzzDrawsFigure from './FuzzDrawsFigure.svelte';
  import { tick, untrack } from 'svelte';
  import Prose from '../Prose.svelte';
  import { thumbHeight } from './grid';
  import PixelImage from './PixelImage.svelte';
  import { pick, metalVisit, keepPick } from './pick.svelte';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'mirror' | 'fuzz' } = $props();

  const cs = $derived(compiled(values));
  const c = $derived(pixelMetal(cs, pick));
  const N = $derived(c.spp);
  const w = $derived(c.samples[0]);
  /** Le premier rebond sur du métal du sample 0 : celui que les deux cas détaillent. */
  const b = $derived(firstMetal(w));
  /** Le rebond qui suit, s'il y en a un (ce que le métal reflète). */
  const after = $derived.by(() => {
    if (!b) return null;
    const k = w.bounces.indexOf(b);
    return w.bounces[k + 1] ?? null;
  });
  /** Le premier rebond sur du métal de chaque sample : les tirages du fuzz, tels que le rendu les a faits. */
  const metals = $derived.by(() => {
    const out: MetalBounce[] = [];
    for (let s = 0; s < Math.min(N, 64); s++) {
      const m = firstMetal(metalWalk(cs, c.i, c.j, s));
      if (m) out.push(m);
    }
    return out;
  });
  const lost = $derived(metals.filter((x) => x.absorbed).length);
  /** Les sphères de la scène, pour les dessiner autour du point touché. */
  const spheres = $derived(cs.objects.map((s) => ({ center: [s.center.x, s.center.y, s.center.z] as V, radius: s.radius, metal: s.material.type === 'metal' })));
  const show = (x: V) => cssColor(cs.scene.render.gamma ? (x.map((v) => (v > 0 ? Math.sqrt(v) : 0)) as V) : x);

  /** Le réglage du fuzz, reprisé sous l'image : le sujet du deuxième cas (règle de la PR 96). */
  const fuzzNow = $derived(Number(values.fuzz ?? 0));
  const setFuzz = (v: number) => { values = { ...values, fuzz: v }; };

  // Changer la largeur de l'image ne doit pas déplacer le pixel étudié dans la scène.
  $effect.pre(() => {
    keepPick(c.width, c.height);
  });

  // À la première visite : un pixel de la sphère de métal doré dont la chaîne continue après le métal.
  $effect.pre(() => {
    untrack(() => {
      if (metalVisit.done) return;
      metalVisit.done = true;
      const p = pickMetalPixel(cs);
      pick.i = p.i;
      pick.j = p.j;
    });
  });

  const T = {
    fr: {
      intro: (w: number, h: number, N: number) => `Image de ${w} × ${h} pixels, ${N} ${N > 1 ? 'samples' : 'sample'} par pixel. Clique une case pour choisir le pixel ; les lignes suivent le sample 0.`,
      steps: [
        ['Le point touché', "Le {{rouge:rayon}} du sample 0 touche l'objet le plus proche : {{rose:P}} = {{or:œil}} + {{lime:t}} · {{rouge:direction}}."],
        ['La {{turquoise:normale}} en {{rose:P}}', 'Du {{violet:centre}} vers {{rose:P}}, ramenée à la longueur 1.'],
        ['La part du {{rouge:rayon}} le long de la {{turquoise:normale}}', 'Le produit scalaire est négatif : le {{rouge:rayon}} fonce vers la surface. On en garde deux fois la valeur.'],
        ['La {{rouge:direction}} du reflet', 'On retire cette part au {{rouge:rayon}}, puis on ramène le résultat à la longueur 1 pour que le fuzz pèse toujours pareil.'],
        ['La petite sphère du fuzz', 'Un vecteur unitaire est tiré au hasard, multiplié par le fuzz, puis ajouté au bout du reflet.'],
        ['Les tirages des N samples', 'Chaque sample tire son propre vecteur : autant de directions légèrement différentes, donc un reflet flou.'],
        ['Le rebond repart', 'Le nouveau {{rouge:rayon}} part de {{rose:P}} ; ce qu’il rapporte est multiplié canal par canal par l’albedo du métal.'],
      ],
      col: 'i (colonne)', row: 'j (ligne)', goto: 'Voir le calcul, ligne', chosen: 'pixel choisi',
      fuzzLabel: 'fuzz',
      key: 'Code couleur', keys: ['œil', 'point touché', 'normale', 'résultat de la ligne', 'pas intermédiaires'],
      caption: "Le {{ciel:capteur}} vu de face, depuis l'{{or:œil}} : chaque pixel peint avec la moyenne de ses samples, telle qu'elle s'affiche.",
      noMetal: 'Le sample 0 de ce pixel ne touche pas de métal : choisis un pixel sur une des deux sphères des côtés.',
      names: ['la sphère mate', 'le sol', 'le miroir', 'le métal doré'],
      sky: 'le fond', black: 'profondeur max : noir', absorbed: 'absorbé : le sample rend du noir',
      lenOne: 'longueur 1',
      lenNote: 'la direction du rayon qui arrive n’est pas de longueur 1 : reflect non plus',
      drawn: (N: number, lost: number) => `${N} ${N > 1 ? 'tirages' : 'tirage'}${lost > 0 ? `, dont ${lost} sous la surface` : ', aucun sous la surface'}`,
      mirrorPerfect: 'fuzz = 0 : la direction de sortie est exactement le reflet, le reflet est net',
      mean: 'la couleur du pixel, moyenne des samples',
    },
    en: {
      intro: (w: number, h: number, N: number) => `Image of ${w} × ${h} pixels, ${N} ${N > 1 ? 'samples' : 'sample'} per pixel. Click a cell to pick the pixel; the lines follow sample 0.`,
      steps: [
        ['The hit point', 'The {{rouge:ray}} of sample 0 hits the closest object: {{rose:P}} = {{or:eye}} + {{lime:t}} · {{rouge:direction}}.'],
        ['The {{turquoise:normal}} at {{rose:P}}', 'From the {{violet:centre}} to {{rose:P}}, brought to length 1.'],
        ['The part of the {{rouge:ray}} along the {{turquoise:normal}}', 'The dot product is negative: the {{rouge:ray}} heads into the surface. We keep twice its value.'],
        ['The reflected {{rouge:direction}}', 'We subtract that part from the {{rouge:ray}}, then bring the result to length 1 so that fuzz always weighs the same.'],
        ['The small sphere of fuzz', 'A unit vector is drawn at random, multiplied by fuzz, then added at the tip of the reflection.'],
        ['The draws of the N samples', 'Each sample draws its own vector: as many slightly different directions, hence a soft reflection.'],
        ['The bounce leaves again', 'The new {{rouge:ray}} leaves from {{rose:P}}; what it brings back is multiplied channel by channel by the albedo of the metal.'],
      ],
      col: 'i (column)', row: 'j (row)', goto: 'See the computation, line', chosen: 'chosen pixel',
      fuzzLabel: 'fuzz',
      key: 'Colour code', keys: ['eye', 'hit point', 'normal', 'result of the line', 'intermediate steps'],
      caption: 'The {{ciel:sensor}} seen from the front, from the {{or:eye}}: each pixel painted with the mean of its samples, as it is displayed.',
      noMetal: 'Sample 0 of this pixel does not hit metal: pick a pixel on one of the two side spheres.',
      names: ['the matte sphere', 'the ground', 'the mirror', 'the golden metal'],
      sky: 'the background', black: 'max depth: black', absorbed: 'absorbed: the sample returns black',
      lenOne: 'length 1',
      lenNote: 'the direction of the incoming ray does not have length 1: neither does reflect',
      drawn: (N: number, lost: number) => `${N} ${N > 1 ? 'draws' : 'draw'}${lost > 0 ? `, of which ${lost} below the surface` : ', none below the surface'}`,
      mirrorPerfect: 'fuzz = 0: the outgoing direction is exactly the reflection, and the reflection is sharp',
      mean: 'the colour of the pixel, mean of the samples',
    },
  };
  const tx = $derived(typoDeep(T[locale]));
  const PARTS: Record<typeof part, [number, number]> = { mirror: [0, 4], fuzz: [4, 7] };
  const range = $derived(PARTS[part]);
  const nameOf = (prim: number) => tx.names[prim] ?? `#${prim}`;
  /** La somme composante par composante d'un produit scalaire (règle de la PR 72). */
  const par = (x: number) => (x < 0 ? `(${n(x)})` : n(x));
  const sumOf = (a: V, bb: V) => `= ${par(a[0])} × ${par(bb[0])} + ${par(a[1])} × ${par(bb[1])} + ${par(a[2])} × ${par(bb[2])}`;

  type Row = { code: string; value?: string; detail?: boolean; sw?: V };
  const rows = $derived.by<Row[][]>(() => {
    if (!b) return [[], [], [], [], [], [], []];
    const u = b.u;
    return [
      [
        { code: 'direction = pixel_sample_0 − eye', value: v3(b.dir) },
        { code: 't', value: `${n(b.t)}  (${nameOf(b.prim)})` },
        { code: 'P = eye + t × direction', value: v3(b.p) },
      ],
      [
        { code: 'P − center', value: v3(sub(b.p, b.center)) },
        { code: 'n = (P − center) × (1 / radius)', value: v3(b.normal) },
      ],
      [
        { code: 'direction · n', value: n(b.dotDN) },
        { code: sumOf(b.dir, b.normal), detail: true },
        { code: '2 × (direction · n) × n', value: v3(b.along) },
      ],
      [
        { code: 'reflect = direction − 2 × (direction · n) × n', value: v3(b.reflected) },
        { code: `= [${n(b.dir[0])} − (${n(b.along[0])}), ${n(b.dir[1])} − (${n(b.along[1])}), ${n(b.dir[2])} − (${n(b.along[2])})]`, detail: true },
        { code: 'unit(reflect) = reflect × (1 / length(reflect))', value: v3(b.unit) },
        { code: tx.lenNote, detail: true },
      ],
      b.fuzz > 0
        ? [
            { code: 'fuzz', value: n(b.fuzz) },
            { code: 'u = random_unit_vector()', value: v3(u) },
            { code: 'fuzz × u', value: v3(mul(u, b.fuzz)) },
            { code: 'direction_1 = unit(reflect) + fuzz × u', value: v3(b.out ?? b.unit) },
            { code: `direction_1 · n = ${n(b.dotOutN)}${b.absorbed ? ' ≤ 0' : ' > 0'}`, detail: true },
            ...(b.absorbed ? [{ code: tx.absorbed, detail: true }] : []),
          ]
        : [
            { code: 'fuzz', value: '0' },
            { code: 'direction_1 = unit(reflect)', value: v3(b.out ?? b.unit) },
            { code: tx.mirrorPerfect, detail: true },
          ],
      [
        { code: `directions tirées : ${tx.drawn(metals.length, lost)}`, detail: true },
        { code: 'pixel_color = sum × (1 / samples_per_pixel)', value: v3(c.mean), sw: c.mean },
        { code: tx.mean, detail: true },
      ],
      after
        ? [
            { code: 't_1', value: `${n(after.t)}  (${nameOf(after.prim)})` },
            { code: 'albedo', value: v3(b.albedo) },
            { code: 'color_0 = albedo × …', value: v3(w.color), sw: w.color },
          ]
        : [
            { code: `rebond_1 → ${w.end === 'background' ? tx.sky : w.end === 'absorbed' ? tx.absorbed : tx.black}`, value: w.bg ? v3(w.bg) : '' },
            { code: 'albedo', value: v3(b.albedo) },
            { code: 'color_0 = albedo × …', value: v3(w.color), sw: w.color },
          ],
    ];
  });

  const DEFINED_AT: Record<string, number> = { direction: 0, t: 0, P: 0, n: 1, center: 1, radius: 1, reflect: 3, fuzz: 4, u: 4, direction_1: 4, t_1: 6, albedo: 6, color_0: 6, pixel_color: 5 };
  type Part = { text: string; to?: number; name?: string };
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
    document.getElementById(`mt-step-${to}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    flash = to;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => (flash = -1), 1600);
  }

  // La vignette de l'image : des cases tant qu'on voit les pixels, la vraie image rendue au-delà.
  const X0 = 120, Y0 = 50, W = 448;
  const H = $derived(thumbHeight(c.width, c.height, W));
  const cellColor = $derived.by(() => {
    const s = cs;
    return (i: number, j: number) => {
      let sum: V = [0, 0, 0];
      const m = Math.min(s.scene.render.samplesPerPixel, 16);
      for (let k = 0; k < m; k++) {
        const x = metalWalk(s, i, j, k).color;
        sum = [sum[0] + x[0], sum[1] + x[1], sum[2] + x[2]];
      }
      return show([sum[0] / m, sum[1] / m, sum[2] / m]);
    };
  });
</script>

<div class="worked">
  <p class="intro">{tx.intro(c.width, c.height, N)}</p>
  <p class="key"><span class="kt">{tx.key}{locale === 'fr' ? ' : ' : ': '}</span><i class="or"></i>{tx.keys[0]} · <i class="rose"></i>{tx.keys[1]} · <i class="turquoise"></i>{tx.keys[2]} · <i class="rouge"></i>{tx.keys[3]} · <i class="pale"></i>{tx.keys[4]}</p>

  <div class="pick">
    <label>{tx.col} <input type="number" min="0" max={c.width - 1} bind:value={pick.i} /></label>
    <label>{tx.row} <input type="number" min="0" max={c.height - 1} bind:value={pick.j} /></label>
  </div>

  <figure>
    <svg viewBox="0 0 640 {Y0 + H + 40}" role="img" aria-label={plainText(tx.caption)}>
      <PixelImage
        {locale}
        width={c.width}
        height={c.height}
        i={c.i}
        j={c.j}
        color={cellColor}
        scene={cs.scene}
        x={X0}
        y={Y0}
        w={W}
        onpick={(i, j) => { pick.i = i; pick.j = j; }}
      />
      <rect class="frame" x={X0} y={Y0} width={W} height={H} />
      <text class="code r" x={X0 + W} y={Y0 + H + 26} text-anchor="end">{tx.chosen} ({c.i}, {c.j})</text>
    </svg>
    {#if part === 'fuzz'}
      <!-- Le fuzz est le sujet de ce cas : on le règle sous l'image, sans ouvrir les réglages. -->
      <div class="controls" role="group" aria-label={tx.fuzzLabel}>
        <span class="lbl">{tx.fuzzLabel}{locale === 'fr' ? ' :' : ':'}</span>
        {#each [0, 0.3, 1] as f (f)}
          <button class:on={Math.abs(fuzzNow - f) < 0.001} onclick={() => setFuzz(f)}>{locale === 'fr' ? String(f).replace('.', ',') : f}</button>
        {/each}
      </div>
    {/if}
    <figcaption><Prose text={tx.caption} inline /></figcaption>
  </figure>

  {#if !b}
    <p class="none">{tx.noMetal}</p>
  {:else}
    <section class="part">
      <ol start={range[0] + 1}>
        {#each tx.steps.slice(range[0], range[1]) as [title, text], kk (kk)}
          {@const k = range[0] + kk}
          <li id="mt-step-{k}" class:flash={flash === k}>
            <div class="txt"><Prose text={`**${title}.** ${text}`} /></div>
            {#if k === 5}
              <FuzzDrawsFigure bounces={metals} {locale} />
            {:else}
              <ReflectStepFigure k={(k < 5 ? k : 5) as 0 | 1 | 2 | 3 | 4 | 5} {w} {b} {spheres} {locale} />
            {/if}
            <table>
              <tbody>
                {#each rows[k] as row, r (r)}
                  <tr class:detail={!!row.detail}>
                    {#if row.detail}
                      <td class="f" colspan="2">{row.code}</td>
                    {:else}
                      <td class="f">{#each parts(row.code, k) as part, p (p)}{#if part.to !== undefined}<button class="var {part.name}" title={`${tx.goto} ${part.to + 1}`} onclick={() => jump(part.to!)}>{part.text}</button>{:else if part.name}<span class="self {part.name}">{part.text}</span>{:else}{part.text}{/if}{/each}</td>
                      <td class="v">{#if row.sw}<i class="sw" style:background={show(row.sw)}></i>{/if}{row.value ?? ''}</td>
                    {/if}
                  </tr>
                {/each}
              </tbody>
            </table>
          </li>
        {/each}
      </ol>
    </section>
  {/if}
</div>

<style>
  .worked { display: flex; flex-direction: column; gap: 10px; max-width: 72ch; }
  .intro { margin: 0; }
  .none { margin: 0; color: var(--text-dim); }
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
  .frame { fill: none; stroke: var(--ciel); stroke-width: 2.5; }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 8px; }
  .controls .lbl { color: var(--text-dim); font-size: 0.9rem; margin-right: 4px; }
  .controls button { font: inherit; font-size: 0.85rem; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  .controls button.on { background: var(--rouge); color: var(--encre); border-color: var(--rouge); font-weight: 700; }
  @media (max-width: 800px) {
    .controls button { min-height: 44px; }
  }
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
