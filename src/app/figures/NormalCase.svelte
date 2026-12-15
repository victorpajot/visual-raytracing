<script lang="ts">
  /**
   * Étape 4, les trois cas pratiques, pour le pixel choisi (partagé avec les étapes 2 et 3) :
   *  - normal : du test de l'étape 3 au point touché P et à sa normale n ;
   *  - paint : les trois composantes de n, le fit −1..1 → 0..1, la couleur ;
   *  - closest : t pour la sphère et pour le sol, le plus petit gagne.
   * Mêmes noms que python/etapes/04_normales.py, un petit schéma par ligne.
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import type { Locale, ParamValues } from '../../steps/types';
  import { n, v3, cssColor } from './rayPixel';
  import { normalHit, GROUND_CENTER, GROUND_RADIUS } from './normals';
  import NormalStepFigure from './NormalStepFigure.svelte';
  import PaintStepFigure from './PaintStepFigure.svelte';
  import { tick, untrack } from 'svelte';
  import Prose from '../Prose.svelte';
  import { imageGrid } from './grid';
  import { pick, normalsVisit, keepPick } from './pick.svelte';

  let { locale, values, part }: { locale: Locale; values: ParamValues; part: 'normal' | 'paint' | 'closest' } = $props();

  const s = $derived(normalHit(values, pick));
  const c = $derived(s.ray);
  // L'objet vraiment touché par le rayon : la sphère, ou le sol (la deuxième sphère) quand il passe devant.
  // Les cas 1 et 2 suivent cet objet ; si le rayon ne touche rien, la sphère sert d'exemple (lignes « rate »).
  const onGround = $derived(s.winner === 1);
  const obj = $derived(onGround ? s.ground : s.sphere);
  // Changer la largeur de l'image ne doit pas déplacer le pixel étudié dans la scène.
  $effect.pre(() => {
    keepPick(c.width, c.height);
  });

  // À la première visite de l'étape : un pixel du bas de la sphère, dont le rayon touche aussi le sol.
  $effect.pre(() => {
    untrack(() => {
      if (!normalsVisit.done) {
        normalsVisit.done = true;
        pick.i = Math.floor(c.width / 2);
        pick.j = Math.min(c.height - 1, Math.round(c.height * 0.7));
      }
    });
  });

  const T = {
    fr: {
      intro: (w: number, h: number) => `Image de ${w} × ${h} pixels. Clique une case pour choisir le pixel.`,
      steps: [
        ["Repris de l'étape 3 : {{orange:oc}}, a, h et c", 'Les mêmes nombres, avec h = {{rouge:direction}} · {{orange:oc}} à la place de b (b = −2 × h).'],
        ['{{lime:t}} : le nombre de pas jusqu’au point touché', "La plus petite des deux solutions, l'entrée, si elle est devant l'{{or:œil}}."],
        ['{{rose:P}} : le point touché', "{{lime:t}} pas le long du {{rouge:rayon}}, comme {{rose:P(t)}} à l'étape 2."],
        ['{{turquoise:n}} : la normale', 'Le vecteur du {{violet:centre}} à {{rose:P}} a pour longueur {{vert:r}} : divisé par {{vert:r}}, il a pour longueur 1.'],
        ['Les trois composantes de {{turquoise:n}}', 'Trois nombres entre −1 et 1 : vers la droite (x), vers le haut (y), vers toi (z).'],
        ['Le fit, composante par composante', 'Chacune passe de −1..1 à 0..1 : x fait le rouge, y le vert, z le bleu.'],
        ['{{lime:t}} pour chaque objet', 'Le même calcul pour la sphère et pour le sol, chacun avec son {{violet:centre}} et son {{vert:rayon}}.'],
        ['Le plus proche gagne', 'Le plus petit {{lime:t}} positif : cet objet cache l’autre, sa {{turquoise:normale}} fait la couleur.'],
      ],
      col: 'i (colonne)', row: 'j (ligne)', goto: 'Voir le calcul, ligne', chosen: 'pixel choisi',
      key: 'Code couleur', keys: ['œil', 'capteur', 'résultat de la ligne', 'pas intermédiaires', 'centre', 'rayon de la sphère'],
      caption: "Le {{ciel:capteur}} vu de face, depuis l'{{or:œil}} : chaque pixel peint avec la {{turquoise:normale}} qu'il voit (ou le fond).",
      miss: 'rate', sphere: 'la sphère', ground: 'le sol', none: 'rien : le fond', length: 'longueur de n',
    },
    en: {
      intro: (w: number, h: number) => `Image of ${w} × ${h} pixels. Click a cell to pick the pixel.`,
      steps: [
        ['Reused from step 3: {{orange:oc}}, a, h and c', 'The same numbers, with h = {{rouge:direction}} · {{orange:oc}} instead of b (b = −2 × h).'],
        ['{{lime:t}}: the number of steps to the hit point', 'The smaller of the two solutions, the entry, if it is ahead of the {{or:eye}}.'],
        ['{{rose:P}}: the hit point', 't steps along the {{rouge:ray}}, like {{rose:P(t)}} in step 2.'],
        ['{{turquoise:n}}: the normal', 'The vector from the {{violet:centre}} to {{rose:P}} has length {{vert:r}}: divided by {{vert:r}}, it has length 1.'],
        ['The three components of {{turquoise:n}}', 'Three numbers between −1 and 1: to the right (x), up (y), towards you (z).'],
        ['The fit, component by component', 'Each goes from −1..1 to 0..1: x makes red, y green, z blue.'],
        ['{{lime:t}} for each object', 'The same computation for the sphere and for the ground, each with its {{violet:centre}} and {{vert:radius}}.'],
        ['The closest wins', 'The smallest positive {{lime:t}}: that object hides the other, its {{turquoise:normal}} makes the colour.'],
      ],
      col: 'i (column)', row: 'j (row)', goto: 'See the computation, line', chosen: 'chosen pixel',
      key: 'Colour code', keys: ['eye', 'sensor', 'result of the line', 'intermediate steps', 'centre', 'sphere radius'],
      caption: 'The {{ciel:sensor}} seen from the front, from the {{or:eye}}: each pixel painted with the {{turquoise:normal}} it sees (or the background).',
      miss: 'misses', sphere: 'the sphere', ground: 'the ground', none: 'nothing: the background', length: 'length of n',
    },
  };
  const tx = $derived(typoDeep(T[locale]));
  const PARTS: Record<typeof part, [number, number]> = { normal: [0, 4], paint: [4, 6], closest: [6, 8] };
  const range = $derived(PARTS[part]);

  // Cas 1 et 2 : le point touché sur l'objet gagnant, le vecteur du centre à ce point, la normale.
  const tS = $derived(obj.t);
  const pS = $derived(tS === null ? null : ([c.eye[0] + tS * c.dir[0], c.eye[1] + tS * c.dir[1], c.eye[2] + tS * c.dir[2]] as [number, number, number]));
  const pcS = $derived(pS ? ([pS[0] - obj.center[0], pS[1] - obj.center[1], pS[2] - obj.center[2]] as [number, number, number]) : null);
  const nS = $derived(pcS ? ([pcS[0] / obj.radius, pcS[1] / obj.radius, pcS[2] / obj.radius] as [number, number, number]) : null);
  // Le produit scalaire écrit composante par composante, sous la ligne qui l'utilise.
  const num = (x: number) => (x < 0 ? `(${n(x)})` : n(x));
  const dotTerms = (u: readonly number[], v: readonly number[]) => u.map((x, i) => `${num(x)} × ${num(v[i])}`).join(' + ');
  // Sous la ligne 1 : quel objet est touché, et pourquoi h ne dépend pas du pixel quand oc est le long de z.
  const note0 = $derived.by(() => {
    if (onGround)
      return locale === 'fr'
        ? `Ce {{rouge:rayon}} rate la sphère et touche le sol, la deuxième sphère (cas pratique 3) : {{violet:center}} = ${v3(obj.center)} et {{vert:radius}} = ${n(obj.radius)} sont ceux du sol.`
        : `This {{rouge:ray}} misses the sphere and hits the ground, the second sphere (worked example 3): {{violet:center}} = ${v3(obj.center)} and {{vert:radius}} = ${n(obj.radius)} are the ground's.`;
    if (s.winner < 0)
      return locale === 'fr'
        ? "Ce {{rouge:rayon}} ne touche rien : la couleur du fond, comme à l'étape 2. Choisis un pixel sur la sphère ou sur le sol."
        : 'This {{rouge:ray}} hits nothing: the background colour, as in step 2. Choose a pixel on the sphere or on the ground.';
    if (obj.oc[0] === 0 && obj.oc[1] === 0)
      return locale === 'fr'
        ? `Ici {{orange:oc}} n'a qu'une composante z, et la composante z de {{rouge:direction}} vaut toujours ${n(c.dir[2])} (la focale) : h = ${num(c.dir[2])} × ${num(obj.oc[2])} = ${n(obj.h)}, le même pour tous les pixels ; seul a change avec le pixel.`
        : `Here {{orange:oc}} only has a z component, and the z component of {{rouge:direction}} is always ${n(c.dir[2])} (the focal length): h = ${num(c.dir[2])} × ${num(obj.oc[2])} = ${n(obj.h)}, the same for every pixel; only a changes with the pixel.`;
    return '';
  });
  const colS = $derived(nS ? ([(nS[0] + 1) / 2, (nS[1] + 1) / 2, (nS[2] + 1) / 2] as [number, number, number]) : null);
  const tt = (t: number | null) => (t === null ? tx.miss : n(t));

  const rows = $derived([
    [
      ['oc = center − eye', v3(obj.oc)],
      [`= ${v3(obj.center)} − ${v3(c.eye)}`, '', true],
      ['a = direction · direction', n(obj.a)],
      [`= ${dotTerms(c.dir, c.dir)}`, '', true],
      ['h = direction · oc', n(obj.h)],
      [`= ${dotTerms(c.dir, obj.oc)}`, '', true],
      ['c = oc · oc − radius²', n(obj.c)],
      [`= ${dotTerms(obj.oc, obj.oc)} − ${num(obj.radius)} × ${num(obj.radius)}`, '', true],
    ],
    [
      ['h² − a × c', n(obj.disc)],
      ['√(h² − a × c)', obj.disc >= 0 ? n(obj.sqrtd) : '—'],
      ['t = (h − √(h² − a × c)) / a', tt(tS)],
    ],
    [
      ['t × direction', pS ? v3([tS! * c.dir[0], tS! * c.dir[1], tS! * c.dir[2]]) : '—'],
      ['P = eye + t × direction', pS ? v3(pS) : '—'],
    ],
    [
      ['P − center', pcS ? v3(pcS) : '—'],
      ['n = (P − center) / radius', nS ? v3(nS) : '—'],
      [tx.length, nS ? n(Math.hypot(...nS)) : '—'],
    ],
    [
      ['x = n[0]', nS ? n(nS[0]) : '—'],
      ['y = n[1]', nS ? n(nS[1]) : '—'],
      ['z = n[2]', nS ? n(nS[2]) : '—'],
    ],
    [
      ['red = (x + 1) / 2', colS ? n(colS[0]) : '—'],
      ['green = (y + 1) / 2', colS ? n(colS[1]) : '—'],
      ['blue = (z + 1) / 2', colS ? n(colS[2]) : '—'],
      ['color = [red, green, blue]', colS ? v3(colS) : '—'],
    ],
    [
      ['t_sphere', tt(s.sphere.t)],
      ['center_ground', v3(GROUND_CENTER)],
      ['radius_ground', n(GROUND_RADIUS)],
      ['t_ground', tt(s.ground.t)],
    ],
    [
      ['closest_t = min(t_sphere, t_ground)', s.t === null ? '—' : n(s.t)],
      ['closest', s.winner === 0 ? tx.sphere : s.winner === 1 ? tx.ground : tx.none],
      ['normal', s.normal ? v3(s.normal) : '—'],
      ['color = (normal + 1) / 2', v3(s.color)],
    ],
  ] as [string, string, boolean?][][]);

  // Chaque variable d'une formule renvoie à la ligne qui la calcule (clic → défilement + surbrillance),
  // seulement à l'intérieur du cas affiché.
  const DEFINED_AT: Record<string, number> = { oc: 0, a: 0, h: 0, c: 0, t: 1, P: 2, n: 3, x: 4, y: 4, z: 4, red: 5, green: 5, blue: 5, color: 5, t_sphere: 6, t_ground: 6, center_ground: 6, radius_ground: 6, closest_t: 7, closest: 7, normal: 7 };
  type Part = { text: string; to?: number; name?: string };
  /** Les variables qui ont une couleur, la même que dans les textes et les schémas. */
  const NAMED = new Set(['eye', 'direction', 'center', 'radius', 'oc', 'P', 'n', 't']);
  function parts(code: string, here: number): Part[] {
    const out: Part[] = [];
    let last = 0;
    for (const m of code.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) {
      const to = DEFINED_AT[m[0]];
      const name = NAMED.has(m[0]) ? m[0] : undefined;
      if (to === undefined && !name) continue;
      if (m.index! > last) out.push({ text: code.slice(last, m.index) });
      if (to !== undefined && to !== here && to >= range[0] && to < range[1]) out.push({ text: m[0], to, name: m[0] });
      else out.push({ text: m[0], name: name ?? m[0] });
      last = m.index! + m[0].length;
    }
    if (last < code.length) out.push({ text: code.slice(last) });
    return out;
  }
  let flash = $state(-1);
  let flashTimer: ReturnType<typeof setTimeout> | undefined;
  async function jump(to: number) {
    await tick();
    document.getElementById(`nc-step-${to}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    flash = to;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => (flash = -1), 1600);
  }

  // Schéma : la vraie grille de l'image tant qu'elle reste lisible (≤ 32 colonnes), chaque case
  // dans la couleur que lui donne le code (la normale peinte, ou le fond).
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
        row.push(cssColor(normalHit(values, { i: px.i, j: px.j }).color));
      }
      out.push(row);
    }
    return out;
  });
  const sel = $derived({ x: X0 + (grid.cellOf(c.i, c.j).k + 0.5) * CW, y: Y0 + (grid.cellOf(c.i, c.j).r + 0.5) * CW });
  const swatch = (k: number, code: string) => (k === 5 && code.startsWith('color')) || (k === 7 && code.startsWith('color'));
</script>

<div class="worked">
  <p class="intro">{tx.intro(c.width, c.height)}</p>
  <p class="key"><span class="kt">{tx.key}{locale === 'fr' ? '\u00A0: ' : ': '}</span><i class="or"></i>{tx.keys[0]} · <i class="ciel"></i>{tx.keys[1]} · <i class="rouge"></i>{tx.keys[2]} · <i class="pale"></i>{tx.keys[3]} · <i class="violet"></i>{tx.keys[4]} · <i class="vert"></i>{tx.keys[5]}</p>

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
        <li id="nc-step-{k}" class:flash={flash === k}>
          <div class="txt"><Prose text={`**${title}.** ${text}${k === 0 && note0 ? ` ${note0}` : ''}`} /></div>
          {#if k === 4 || k === 5}
            <PaintStepFigure {k} normal={nS} color={colS} {locale} />
          {:else}
            <NormalStepFigure {k} {s} {obj} ground={onGround} {locale} />
          {/if}
          <table>
            <tbody>
              {#each rows[k] as [code, value, detail] (code)}
                <tr class:detail={!!detail}>
                  {#if detail}
                    <!-- Le détail du calcul (produit scalaire composante par composante), en sourd. -->
                    <td class="f" colspan="2">{code}</td>
                  {:else}
                    <td class="f">{#each parts(code, k) as part, p (p)}{#if part.to !== undefined}<button class="var {part.name}" title={`${tx.goto} ${part.to + 1}`} onclick={() => jump(part.to!)}>{part.text}</button>{:else if part.name}<span class="self {part.name}">{part.text}</span>{:else}{part.text}{/if}{/each}</td>
                    <td class="v">{#if swatch(k, code)}<i class="sw" style:background={cssColor(k === 7 ? s.color : (colS ?? [0, 0, 0]))}></i>{/if}{value}</td>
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
  .key i.violet { background: var(--violet); }
  .key i.vert { background: var(--vert); }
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
  .var.center, .self.center, .self.center_ground { color: var(--violet); }
  .var.radius, .self.radius, .self.radius_ground { color: var(--vert); }
  .var.eye, .self.eye { color: var(--or); }
  .var.direction, .self.direction { color: var(--rouge-texte); }
  .var.oc, .self.oc { color: var(--orange); }
  .var.P, .self.P { color: var(--rose); }
  .var.n, .self.n { color: var(--turquoise); }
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
    td.v { text-align: left; border-bottom: 6px solid var(--bg); }
  }
</style>
