<script lang="ts">
  /**
   * Étape 7, les trois cas pratiques, pour le pixel choisi (partagé avec les étapes 2 à 6) :
   *  - acne   : la même marche sans seuil puis avec le seuil, et la lumière perdue ;
   *  - cosine : le premier rebond, direction = n + u (le lobe en cosinus) ;
   *  - gamma  : la couleur linéaire du pixel, encodée, puis écrite en octets.
   * Mêmes tirages et mêmes noms que python/etapes/07_lambert.py, un petit schéma par ligne.
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import type { Locale, ParamValues } from '../../steps/types';
  import { n, v3, cssColor, type V } from './rayPixel';
  import { meanColor, pixelWalks, walkSample } from './diffuse';
  import { acnePair, compiled, gammaOf, T_MIN } from './lambert';
  import BounceStepFigure from './BounceStepFigure.svelte';
  import AcneStepFigure from './AcneStepFigure.svelte';
  import GammaStepFigure from './GammaStepFigure.svelte';
  import { tick, untrack } from 'svelte';
  import Prose from '../Prose.svelte';
  import { thumbHeight } from './grid';
  import PixelImage from './PixelImage.svelte';
  import { pick, lambertVisit, keepPick } from './pick.svelte';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'acne' | 'cosine' | 'gamma' } = $props();

  /**
   * L'interrupteur du cas, repris du panneau Réglages et posé sous l'image : on bascule avec et
   * sans la correction sans ouvrir les réglages (Victor, 2026-12-15). Le bouton de gauche est
   * toujours l'état de l'étape 6, celui de droite l'étape 7 corrigée.
   */
  const KEY = { acne: 'tmin', cosine: 'cosine', gamma: 'gamma' } as const;
  const key = $derived(KEY[part]);
  const on = $derived(!!values[key]);
  const setOn = (v: boolean) => { values = { ...values, [key]: v }; };

  const cs = $derived(compiled(values));
  const c = $derived(pixelWalks(cs, pick));
  const N = $derived(c.spp);
  const w = $derived(c.samples[0]);
  const b = $derived(w.bounces[0] ?? null);
  const b2 = $derived(w.bounces[1] ?? null);
  const pair = $derived(acnePair(cs, c.i, c.j, 0));
  const g = $derived(gammaOf(c.mean));
  const gammaOn = $derived(!!cs.scene.render.gamma);
  const cosine = $derived((cs.scene.render.diffuse ?? 'lambert') === 'lambert');
  /** Les samples que l'acné bloque à la profondeur max : du noir au lieu d'une couleur. */
  const stuck = $derived.by(() => {
    let k = 0;
    for (let s = 0; s < N; s++) if (walkSample(cs, c.i, c.j, s, 0).end === 'maxDepth') k++;
    return k;
  });
  /** La couleur telle qu'on la voit à l'écran (encodée quand la correction est cochée). */
  const show = (x: V) => cssColor(gammaOn ? (x.map((v) => (v > 0 ? Math.sqrt(v) : 0)) as V) : x);

  // Changer la largeur de l'image ne doit pas déplacer le pixel étudié dans la scène.
  $effect.pre(() => {
    keepPick(c.width, c.height);
  });

  // À la première visite : la colonne du milieu, et la première ligne dont le sample 0 montre l'acné
  // sans le seuil et atteint le fond avec le seuil (la comparaison est alors parlante).
  $effect.pre(() => {
    untrack(() => {
      if (lambertVisit.done) return;
      lambertVisit.done = true;
      const i = Math.floor(c.width / 2);
      let j = Math.min(c.height - 1, Math.round(c.height * 0.25));
      for (let r = 0; r < c.height; r++) {
        const p = acnePair(cs, i, r, 0);
        if (p.acne > 0 && p.fixed.end === 'background' && p.fixed.bounces.length >= 2) { j = r; break; }
      }
      pick.i = i;
      pick.j = j;
    });
  });

  const T = {
    fr: {
      intro: (w: number, h: number, N: number) => `Image de ${w} × ${h} pixels, ${N} ${N > 1 ? 'samples' : 'sample'} par pixel. Clique une case pour choisir le pixel ; les deux premiers cas suivent le sample 0.`,
      steps: [
        ['La chaîne du sample, si on ne met pas de seuil', "Le {{rouge:rayon}} touche, rebondit, et parfois retouche aussitôt la surface qu'il vient de quitter : ces touches-là sont de l'acné."],
        ['La touche parasite, de très près', "Elle arrive à un {{lime:t}} minuscule : le point de départ n'est pas exactement sur la surface, et le {{orange:rebond}} la retraverse."],
        ['Avec le seuil : la chaîne repart', 'Les touches sous t_min sont ignorées ; le {{rouge:rayon}} continue, et le pixel retrouve la lumière que l’acné lui prenait.'],
        ['Repris de l’étape 6 : le point touché', 'Le {{rouge:rayon}} du sample 0 touche l’objet le plus proche : {{rose:P}} = {{or:œil}} + {{lime:t}} · {{rouge:direction}}.'],
        ['Repris de l’étape 6 : la {{turquoise:normale}} en {{rose:P}}', 'Du {{violet:centre}} vers {{rose:P}}, ramenée à la longueur 1.'],
        ['random_unit_vector : le vecteur tiré au hasard', 'Le même tirage qu’à l’étape 6 : un point du cube, gardé s’il tombe dans la sphère unité, puis ramené à la longueur 1.'],
        ['Lambert : {{rouge:direction}} = {{turquoise:n}} + u', 'On pose u au bout de la {{turquoise:normale}} : la somme penche du côté de la {{turquoise:normale}}, et sa longueur n’a pas d’importance.'],
        ['La couleur du pixel, en linéaire', 'La moyenne des N samples, celle qu’on garderait dans un EXR : ses trois composantes sont proportionnelles à la lumière reçue.'],
        ['La racine carrée, composante par composante', 'linear_to_gamma remonte les valeurs sombres ; les deux graduations de la barre montrent la même valeur avant et après.'],
        ['L’octet écrit dans l’image', 'La valeur encodée, ramenée sous 0.999 et multipliée par 256 : le nombre que lit l’écran.'],
      ],
      col: 'i (colonne)', row: 'j (ligne)', goto: 'Voir le calcul, ligne', chosen: 'pixel choisi',
      toggle: {
        acne: { label: 'acné', off: 'avec', on: 'sans' },
        cosine: { label: 'Lambert', off: 'sans', on: 'avec' },
        gamma: { label: 'gamma', off: 'sans', on: 'avec' },
      },
      key: 'Code couleur', keys: ['œil', 'point touché', 'normale', 'résultat de la ligne', 'pas intermédiaires'],
      caption: "Le {{ciel:capteur}} vu de face, depuis l'{{or:œil}} : chaque pixel peint avec la moyenne de ses samples, telle qu'elle s'affiche.",
      sphere: 'la sphère', ground: 'le sol', sky: 'le fond', acne: 'acné', nothing: 'rien touché : le fond', black: 'profondeur max : noir',
      others: (m: number) => `… et ${m} autres`,
      why: "le point de départ n'est pas exactement sur la surface : les flottants arrondissent",
      lost: (k: number) => `${k} ${k > 1 ? 'touches parasites' : 'touche parasite'} : autant de fois × 0.5 en moins`,
      stuck: (k: number, N: number) => `sans seuil, ${k} des ${N} samples de ce pixel s'arrêtent à la profondeur max : du noir`,
      keptAll: 'aucune touche sous le seuil sur ce sample : la chaîne est la même',
      offTmin: 'le seuil est décoché : le rendu montre l’acné',
      offCos: 'le rebond en cosinus est décoché : la direction vient de l’hémisphère (étape 6)',
      offGamma: 'la correction gamma est décochée : les octets sont écrits en linéaire',
    },
    en: {
      intro: (w: number, h: number, N: number) => `Image of ${w} × ${h} pixels, ${N} ${N > 1 ? 'samples' : 'sample'} per pixel. Click a cell to pick the pixel; the first two cases follow sample 0.`,
      steps: [
        ['The chain of the sample, with no threshold', 'The {{rouge:ray}} hits, bounces, and sometimes hits again at once the surface it just left: those hits are acne.'],
        ['The spurious hit, very close up', 'It comes at a tiny {{lime:t}}: the starting point is not exactly on the surface, and the {{orange:bounce}} crosses it again.'],
        ['With the threshold: the chain carries on', 'Hits below t_min are ignored; the {{rouge:ray}} carries on, and the pixel recovers the light acne was taking from it.'],
        ['Reused from step 6: the hit point', 'The {{rouge:ray}} of sample 0 hits the closest object: {{rose:P}} = {{or:eye}} + {{lime:t}} · {{rouge:direction}}.'],
        ['Reused from step 6: the {{turquoise:normal}} at {{rose:P}}', 'From the {{violet:centre}} to {{rose:P}}, brought to length 1.'],
        ['random_unit_vector: the vector drawn at random', 'The same draw as in step 6: a point of the cube, kept if it falls inside the unit sphere, then brought to length 1.'],
        ['Lambert: {{rouge:direction}} = {{turquoise:n}} + u', 'We place u at the tip of the {{turquoise:normal}}: the sum leans towards the {{turquoise:normal}}, and its length does not matter.'],
        ['The colour of the pixel, in linear', 'The mean of the N samples, the one we would keep in an EXR: its three components are proportional to the light received.'],
        ['The square root, component by component', 'linear_to_gamma lifts the dark values; the two scales of the bar show the same value before and after.'],
        ['The byte written into the image', 'The encoded value, brought below 0.999 and multiplied by 256: the number the screen reads.'],
      ],
      col: 'i (column)', row: 'j (row)', goto: 'See the computation, line', chosen: 'chosen pixel',
      toggle: {
        acne: { label: 'acne', off: 'with', on: 'without' },
        cosine: { label: 'Lambert', off: 'without', on: 'with' },
        gamma: { label: 'gamma', off: 'without', on: 'with' },
      },
      key: 'Colour code', keys: ['eye', 'hit point', 'normal', 'result of the line', 'intermediate steps'],
      caption: 'The {{ciel:sensor}} seen from the front, from the {{or:eye}}: each pixel painted with the mean of its samples, as it is displayed.',
      sphere: 'the sphere', ground: 'the ground', sky: 'the background', acne: 'acne', nothing: 'nothing hit: the background', black: 'max depth: black',
      others: (m: number) => `… and ${m} more`,
      why: 'the starting point is not exactly on the surface: floating-point numbers round',
      lost: (k: number) => `${k} spurious ${k > 1 ? 'hits' : 'hit'}: that many × 0.5 lost`,
      stuck: (k: number, N: number) => `without the threshold, ${k} of the ${N} samples of this pixel stop at the max depth: black`,
      keptAll: 'no hit below the threshold on this sample: the chain is the same',
      offTmin: 'the threshold is unticked: the render shows acne',
      offCos: 'the cosine bounce is unticked: the direction comes from the hemisphere (step 6)',
      offGamma: 'the gamma correction is unticked: bytes are written in linear',
    },
  };
  const tx = $derived(typoDeep(T[locale]));
  const PARTS: Record<typeof part, [number, number]> = { acne: [0, 3], cosine: [3, 7], gamma: [7, 10] };
  const range = $derived(PARTS[part]);

  const seen = (k: number) => (k === 0 ? tx.sphere : k === 1 ? tx.ground : tx.sky);
  const ex = (x: number) => x.toExponential(3).replace('e-', 'e−');
  /** La chaîne en toutes lettres ; au-delà de huit rebonds, les premiers puis « … et m autres ». */
  const chainOf = (bs: { winner: 0 | 1; t: number; acne: boolean }[], end: string) => {
    const all = bs.map((x) => `${seen(x.winner)} (${x.acne ? tx.acne : `t = ${n(x.t)}`})`);
    const shown = all.length > 8 ? [...all.slice(0, 7), tx.others(all.length - 7)] : all;
    return [...shown, end === 'background' ? tx.sky : tx.black].join(' → ');
  };

  type Row = { code: string; value?: string; detail?: boolean; sw?: V };
  const firstAcne = $derived(pair.raw.bounces.find((x) => x.acne) ?? null);
  const rows = $derived<Row[][]>([
    [
      { code: 'direction_0 = pixel_sample_0 − eye', value: v3(w.dir0) },
      { code: `chaîne : ${chainOf(pair.raw.bounces, pair.raw.end)}`, detail: true },
      { code: `color_0 = reflectance^${pair.raw.bounces.length} × fond`, value: v3(pair.raw.color), sw: pair.raw.color },
      ...(pair.acne ? [{ code: tx.lost(pair.acne), detail: true }] : [{ code: tx.keptAll, detail: true }]),
    ],
    firstAcne
      ? [
          { code: 't', value: ex(firstAcne.t) },
          { code: tx.why, detail: true },
          { code: `t < t_min = ${n(T_MIN)}`, value: '' },
        ]
      : [{ code: tx.keptAll, detail: true }],
    [
      { code: 'hit_sphere(center, radius, origin, direction, t_min, closest_t)' },
      { code: `chaîne : ${chainOf(pair.fixed.bounces, pair.fixed.end)}`, detail: true },
      { code: `color_0 = reflectance^${pair.fixed.bounces.length} × fond`, value: v3(pair.fixed.color), sw: pair.fixed.color },
      { code: tx.stuck(stuck, N), detail: true },
    ],
    b
      ? [
          { code: 't', value: `${n(b.t)}  (${seen(b.winner)})` },
          { code: 'P = eye + t × direction_0', value: v3(b.p) },
        ]
      : [{ code: 't', value: tx.nothing }],
    b ? [{ code: 'n = (P − center) × (1 / radius)', value: v3(b.normal) }] : [],
    b
      ? [
          ...b.tries.flatMap((tr) => [
            { code: 'p = [random() × 2 − 1, random() × 2 − 1, random() × 2 − 1]', value: v3(tr.p) },
            { code: `lensq = p · p = ${n(tr.lensq)}${tr.ok ? ' ≤ 1' : ' > 1'}`, detail: true },
          ]),
          { code: 'u = p × (1 / √lensq)', value: v3(b.u) },
        ]
      : [],
    b
      ? [
          { code: 'direction_1 = n + u', value: v3(b.out) },
          { code: `= [${n(b.normal[0])} + ${n(b.u[0])}, ${n(b.normal[1])} + (${n(b.u[1])}), ${n(b.normal[2])} + (${n(b.u[2])})]`, detail: true },
          ...(cosine ? [] : [{ code: tx.offCos, detail: true }]),
          ...(b2
            ? [{ code: 't_1', value: `${n(b2.t)}  (${seen(b2.winner)})` }]
            : [{ code: 'rebond_1 →  ' + (w.end === 'background' ? tx.nothing : tx.black), value: v3(w.color), sw: w.color }]),
        ]
      : [],
    [
      { code: `sum = color_0 + … + color_${N - 1}`, value: v3(c.sum) },
      { code: 'pixel_color = sum × (1 / samples_per_pixel)', value: v3(c.mean), sw: c.mean },
    ],
    [
      { code: 'linear_to_gamma(x) = √x', value: '' },
      { code: '√pixel_color', value: v3(g.encoded) },
      { code: `= [√${n(g.linear[0])}, √${n(g.linear[1])}, √${n(g.linear[2])}]`, detail: true },
    ],
    [
      { code: `${locale === 'fr' ? 'octet' : 'byte'} = int(256 × clamp(√pixel_color, 0, 0.999))`, value: g.bytes.join(' '), sw: g.encoded },
      { code: `${tx.steps[9][0]} : ${g.raw.join(' ')} ${locale === 'fr' ? 'sans la correction' : 'without the correction'}`, detail: true },
      ...(gammaOn ? [] : [{ code: tx.offGamma, detail: true }]),
    ],
  ]);

  const DEFINED_AT: Record<string, number> = { direction_0: 0, t: 3, P: 3, n: 4, p: 5, lensq: 5, u: 5, direction_1: 6, t_1: 6, color_0: 2, sum: 7, pixel_color: 7, octet: 9, byte: 9 };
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
    document.getElementById(`lb-step-${to}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    flash = to;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => (flash = -1), 1600);
  }

  // La vignette de l'image : des cases tant qu'on voit les pixels, la vraie image rendue au-delà.
  const X0 = 120, Y0 = 50, W = 448;
  const H = $derived(thumbHeight(c.width, c.height, W));
  // Fonction STABLE tant que la scène ne change pas : PixelImage ne repeint pas ses cases
  // à chaque clic sur un pixel (un cas pratique recalcule sinon toute la vignette).
  const cellColor = $derived.by(() => {
    const s = cs;
    return (i: number, j: number) => show(meanColor(s, i, j, 16));
  });
</script>

<div class="worked">
  <p class="intro">{tx.intro(c.width, c.height, N)}</p>
  <p class="key"><span class="kt">{tx.key}{locale === 'fr' ? ' : ' : ': '}</span><i class="or"></i>{tx.keys[0]} · <i class="rose"></i>{tx.keys[1]} · <i class="turquoise"></i>{tx.keys[2]} · <i class="rouge"></i>{tx.keys[3]} · <i class="pale"></i>{tx.keys[4]}</p>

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
    <div class="controls" role="group" aria-label={tx.toggle[part].label}>
      <span class="lbl">{tx.toggle[part].label}{locale === 'fr' ? '\u00A0:' : ':'}</span>
      <button class:on={!on} onclick={() => setOn(false)}>{tx.toggle[part].off}</button>
      <button class:on={on} onclick={() => setOn(true)}>{tx.toggle[part].on}</button>
    </div>
    <figcaption><Prose text={tx.caption} inline /></figcaption>
  </figure>

  <section class="part">
    <ol start={range[0] + 1}>
      {#each tx.steps.slice(range[0], range[1]) as [title, text], kk (kk)}
        {@const k = range[0] + kk}
        <li id="lb-step-{k}" class:flash={flash === k}>
          <div class="txt"><Prose text={`**${title}.** ${text}`} /></div>
          {#if k <= 2}
            <AcneStepFigure k={k as 0 | 1 | 2} {pair} {locale} gamma={gammaOn} />
          {:else if k <= 6}
            <BounceStepFigure k={(k - 3) as 0 | 1 | 2 | 3} {w} {locale} variant={cosine ? 'lambert' : 'hemisphere'} />
          {:else}
            <GammaStepFigure k={(k - 7) as 0 | 1 | 2} {g} {locale} />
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
