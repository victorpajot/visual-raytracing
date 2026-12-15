<script lang="ts">
  /**
   * Étape 3, cas pratique « Touché ou raté » : pour le pixel choisi, le test d'intersection
   * pas à pas, avec les mêmes noms que hit_sphere dans python/etapes/03_sphere.py et un petit
   * schéma par ligne. Le pixel est partagé avec l'étape 2 (pick.svelte.ts).
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import type { Locale, ParamValues } from '../../steps/types';
  import { n, v3, cssColor, dot } from './rayPixel';
  import { sphereHit } from './sphereHit';
  import SphereStepFigure from './SphereStepFigure.svelte';
  import { tick, untrack } from 'svelte';
  import Prose from '../Prose.svelte';
  import { imageGrid } from './grid';
  import { pick, sphereVisit, keepPick } from './pick.svelte';

  let { locale, values }: { locale: Locale; values: ParamValues } = $props();

  const s = $derived(sphereHit(values, pick));
  const c = $derived(s.ray);
  // Changer la largeur de l'image ne doit pas déplacer le pixel étudié dans la scène.
  $effect.pre(() => {
    keepPick(c.width, c.height);
  });

  // À la première visite de l'étape, on prend le centre de l'image : un pixel qui touche.
  $effect.pre(() => {
    untrack(() => {
      if (!sphereVisit.done) {
        sphereVisit.done = true;
        pick.i = Math.floor(c.width / 2);
        pick.j = Math.floor(c.height / 2);
      }
    });
  });

  const T = {
    fr: {
      intro: (w: number, h: number) => `Image de ${w} × ${h} pixels. Clique une case pour choisir le pixel.`,
      steps: [
        ["De l'{{or:œil}} au {{violet:centre}}", 'Le vecteur {{orange:oc}} : où est la sphère par rapport au départ du {{rouge:rayon}}.'],
        ['a : la longueur² de la {{rouge:direction}}', "La {{rouge:direction}} de l'étape 2, produit scalaire avec elle-même."],
        ['b : {{rouge:direction}} · {{orange:oc}}, le produit scalaire des deux vecteurs', "Il dit si la sphère est devant le {{rouge:rayon}} (positif) ou derrière (négatif) ; multiplié par −2, il donne b.{{livre:Le −2 vient de l'écriture du livre, b = −2 · d·oc.}}"],
        ['c : la distance² au {{violet:centre}}, moins {{vert:r}}²', "Positif : l'{{or:œil}} est hors de la sphère. Négatif : dedans."],
        ['Le discriminant', 'Négatif : le {{rouge:rayon}} rate, le pixel garde le fond. Nul ou positif : il touche, le pixel est rouge.'],
      ],
      col: 'i (colonne)', row: 'j (ligne)', goto: 'Voir le calcul, ligne', chosen: 'pixel choisi',
      key: 'Code couleur', keys: ['œil', 'capteur', 'résultat de la ligne', 'pas intermédiaires', 'centre', 'rayon de la sphère'],
      caption: "Le {{ciel:capteur}} vu de face, depuis l'{{or:œil}} : en rouge, les pixels dont le {{rouge:rayon}} touche la sphère.",
      yes: 'oui → pixel rouge', no: 'non → le fond', test: 'discriminant ≥ 0 ?',
    },
    en: {
      intro: (w: number, h: number) => `Image of ${w} × ${h} pixels. Click a cell to pick the pixel.`,
      steps: [
        ['From the {{or:eye}} to the {{violet:centre}}', 'The vector {{orange:oc}}: where the sphere is, relative to the start of the {{rouge:ray}}.'],
        ['a: the squared length of the {{rouge:direction}}', 'The {{rouge:direction}} from step 2, dot product with itself.'],
        ['b: {{rouge:direction}} · {{orange:oc}}, the dot product of the two vectors', 'It says whether the sphere is ahead of the {{rouge:ray}} (positive) or behind (negative); multiplied by −2, it gives b.{{livre:The −2 comes from the book’s notation, b = −2 · d·oc.}}'],
        ['c: the squared distance to the {{violet:centre}}, minus {{vert:r}}²', 'Positive: the {{or:eye}} is outside the sphere. Negative: inside.'],
        ['The discriminant', 'Negative: the {{rouge:ray}} misses, the pixel keeps the background. Zero or positive: it hits, the pixel is red.'],
      ],
      col: 'i (column)', row: 'j (row)', goto: 'See the computation, line', chosen: 'chosen pixel',
      key: 'Colour code', keys: ['eye', 'sensor', 'result of the line', 'intermediate steps', 'centre', 'sphere radius'],
      caption: 'The {{ciel:sensor}} seen from the front, from the {{or:eye}}: in red, the pixels whose {{rouge:ray}} hits the sphere.',
      yes: 'yes → red pixel', no: 'no → the background', test: 'discriminant ≥ 0?',
    },
  };
  const tx = $derived(typoDeep(T[locale]));

  const rows = $derived([
    [
      ['center', v3(s.center)],
      ['radius', n(s.radius)],
      ['oc = center − eye', v3(s.oc)],
    ],
    [
      ['direction = pixel_center − eye', v3(c.dir)],
      ['a = direction · direction', n(s.a)],
    ],
    [
      ['direction · oc', n(s.dOc)],
      ['b = −2 × (direction · oc)', n(s.b)],
    ],
    [
      ['oc · oc', n(dot(s.oc, s.oc))],
      ['radius²', n(s.radius * s.radius)],
      ['c = oc · oc − radius²', n(s.c)],
    ],
    [
      ['b²', n(s.b * s.b)],
      ['4 × a × c', n(4 * s.a * s.c)],
      ['discriminant = b² − 4 × a × c', n(s.disc)],
      [tx.test, s.hit ? tx.yes : tx.no],
    ],
  ] as [string, string][][]);

  // Chaque variable d'une formule renvoie à la ligne qui la calcule (clic → défilement + surbrillance).
  const DEFINED_AT: Record<string, number> = { center: 0, radius: 0, oc: 0, direction: 1, a: 1, b: 2, c: 3, discriminant: 4 };
  type Part = { text: string; to?: number; name?: string };
  /** Les variables qui ont une couleur, la même que dans les textes et les schémas. */
  const NAMED = new Set(['eye', 'direction', 'center', 'radius', 'oc', 't']);
  function parts(code: string, here: number): Part[] {
    const out: Part[] = [];
    let last = 0;
    for (const m of code.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) {
      const to = DEFINED_AT[m[0]];
      if (to === undefined && !NAMED.has(m[0])) continue;
      if (m.index! > last) out.push({ text: code.slice(last, m.index) });
      // Définie sur cette ligne (ou sans ligne) : pas de lien, mais la couleur de la variable.
      out.push(to === undefined || to === here ? { text: m[0], name: m[0] } : { text: m[0], to, name: m[0] });
      last = m.index! + m[0].length;
    }
    if (last < code.length) out.push({ text: code.slice(last) });
    return out;
  }
  let flash = $state(-1);
  let flashTimer: ReturnType<typeof setTimeout> | undefined;
  async function jump(to: number) {
    await tick();
    document.getElementById(`sh-step-${to}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    flash = to;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => (flash = -1), 1600);
  }

  // Schéma : la grille de l'image, chaque case dans la couleur que lui donne le code (rouge si
  // son rayon touche, sinon le fond). Au-delà de 32 colonnes, une case pour plusieurs pixels.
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
        const h = sphereHit(values, { i: px.i, j: px.j });
        row.push(h.hit ? 'var(--rouge)' : cssColor(h.ray.color));
      }
      out.push(row);
    }
    return out;
  });
  const sel = $derived({ x: X0 + (grid.cellOf(c.i, c.j).k + 0.5) * CW, y: Y0 + (grid.cellOf(c.i, c.j).r + 0.5) * CW });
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
    <ol>
      {#each tx.steps as [title, text], k (k)}
        <li id="sh-step-{k}" class:flash={flash === k}>
          <div class="txt"><Prose text={`**${title}.** ${text}`} /></div>
          <SphereStepFigure {k} {s} {locale} />
          <table>
            <tbody>
              {#each rows[k] as [code, value] (code)}
                <tr>
                  <td class="f">{#each parts(code, k) as part, p (p)}{#if part.to !== undefined}<button class="var {part.name}" title={`${tx.goto} ${part.to + 1}`} onclick={() => jump(part.to!)}>{part.text}</button>{:else if part.name}<span class="self {part.name}">{part.text}</span>{:else}{part.text}{/if}{/each}</td>
                  <td class="v" class:hit={code === tx.test && s.hit}>{value}</td>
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
  .var.center, .self.center { color: var(--violet); }
  .var.radius, .self.radius { color: var(--vert); }
  .var.eye, .self.eye { color: var(--or); }
  .var.direction, .self.direction { color: var(--rouge-texte); }
  .var.oc, .self.oc { color: var(--orange); }
  .var.t, .self.t { color: var(--lime); }
  .var:hover, .var:focus-visible { background: color-mix(in srgb, var(--ciel) 18%, transparent); outline: none; }
  table { border-collapse: collapse; font-family: var(--font-mono); font-size: 0.82rem; width: 100%; }
  td { padding: 3px 8px; background: var(--surface-2); border-bottom: 1px solid var(--bg); vertical-align: top; }
  td.f { color: var(--text); word-break: break-word; }
  td.v { color: var(--ciel); white-space: nowrap; text-align: right; width: 1%; }
  td.v.hit { color: var(--rouge-texte); font-weight: 600; }
  @media (max-width: 640px) {
    table, tbody, tr, td { display: block; width: auto; }
    td.v { text-align: left; border-bottom: 6px solid var(--bg); }
  }
</style>
