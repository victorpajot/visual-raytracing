<script lang="ts">
  /**
   * Étape 2, cas pratique : le rayon du pixel en haut à gauche, calculé pas à pas
   * avec les réglages courants (mêmes noms que dans python/etapes/02_rayons.py).
   * Schéma vu de face : le capteur, son coin, ses bords et le centre du pixel (0, 0).
   */
  import Tspans from './Tspans.svelte';
  import { typoDeep } from '../typo';
  import { plainText } from '../proseText';
  import type { Locale, ParamValues } from '../../steps/types';
  import { rayPixel, n, v3, cssColor, mul } from './rayPixel';
  import RayStepFigure from './RayStepFigure.svelte';
  import FitMixFigure from './FitMixFigure.svelte';
  import { tick } from 'svelte';
  import Prose from '../Prose.svelte';

  import { pick, keepPick } from './pick.svelte';

  /**
   * `only` : 'ray' = cas 1 « Lancer un rayon » (schéma, choix du pixel, lignes 1-8 jusqu'à la direction) ;
   * 'color' = cas 2 « La couleur du fond » (lignes 9 à 11 : hauteur, fit, mélange, pour le pixel choisi au cas 1).
   */
  let { locale, values, only = 'ray' }: { locale: Locale; values: ParamValues; only?: 'ray' | 'color' } = $props();

  // Le pixel choisi (clic sur le schéma ou champs i, j), partagé entre les deux cas.
  const c = $derived(rayPixel(values, pick));

  const T = {
    fr: {
      intro: (w: number, h: number, real: boolean) =>
        real
          ? `Image de ${w} × ${h} pixels. Clique une case pour choisir le pixel.`
          : `Image de ${w} × ${h} pixels. Le schéma en montre le coin en haut à gauche ; choisis le pixel avec les champs ci-dessus.`,
      steps: [
        ["L'{{or:œil}}", "La caméra, au centre du monde : tous les {{rouge:rayons}} partent de là."],
        ['Le {{ciel:capteur}}', "Un rectangle posé devant l'{{or:œil}} (1 unité = 1 mm). L'image garde son format : sa hauteur en pixels, c'est sa largeur en pixels multipliée par le ratio hauteur / largeur du {{ciel:capteur}}, pour que les pixels restent carrés."],
        ['Les deux bords du {{ciel:capteur}}', "Bord du haut vers la droite, bord de gauche vers le bas (y négatif : en 3D y monte, dans l'image j descend)."],
        ["Le pas d'un pixel", "Chaque bord divisé par le nombre de pixels de l'image : d'une case à la voisine."],
        ['Le coin en haut à gauche du {{ciel:capteur}}', "Depuis l'{{or:œil}} : la focale vers l'avant (−z), puis un demi-capteur vers la gauche et vers le haut."],
        ['Le centre du pixel (0, 0)', "Depuis le coin, un demi-pas à droite et un demi-pas en bas : le milieu de la première case."],
        ['Le centre du pixel choisi', "i pas vers la droite, j pas vers le bas. La seule ligne qui change d'un pixel à l'autre."],
        ['La direction du {{rouge:rayon}}', "Le vecteur de l'{{or:œil}} au centre de la case. Le {{rouge:rayon}} : {{or:œil}} + {{lime:t}} · {{rouge:direction}}."],
        ['La hauteur du {{rouge:rayon}}', "On ramène la {{rouge:direction}} à la longueur 1 : unit. Sa composante y est la hauteur du rayon : −1 s'il pointe droit vers le bas, 1 droit vers le haut, 0 à l'horizontale."],
        ['Le fit : de −1..1 à 0..1', "Pour doser un mélange de deux couleurs il faut un nombre a entre 0 et 1, or y va de −1 à 1. On décale : y + 1 va de 0 à 2. On divise par 2 : a = (y + 1) / 2 va de 0 à 1. C'est un fit range (Houdini) ou un remap (Nuke) de la plage −1..1 vers 0..1 : y = −1 donne a = 0, y = 0 donne a = 0,5, y = 1 donne a = 1."],
        ['Le mélange', "a dose le mélange, composante par composante : (1 − a) parts de blanc et a parts de bleu. a = 0 : tout blanc. a = 1 : tout bleu. Entre les deux, le dégradé (un lerp, le mix d'un nœud de shading)."],
      ],
      chosen: 'pixel choisi', col: 'i (colonne)', row: 'j (ligne)', goto: 'Voir le calcul, ligne',
      parts: ['Le capteur et ses pixels', 'Le pixel choisi et son rayon'], lines: (k: number) => `${k} lignes`,
      from: (i: number, j: number) => `Pour le pixel (${i}, ${j}) choisi au cas 1 :`,
      key: 'Code couleur', keys: ['œil', 'capteur', 'résultat de la ligne', 'pas intermédiaires'],
      corner: 'coin', eyeMark: "l'{{or:œil}} est derrière ce point", p00: 'pixel (0, 0)',
      caption: "Le {{ciel:capteur}} vu de face, depuis l'{{or:œil}}.",
    },
    en: {
      intro: (w: number, h: number, real: boolean) =>
        real
          ? `Image of ${w} × ${h} pixels. Click a cell to pick the pixel.`
          : `Image of ${w} × ${h} pixels. The drawing shows its top-left corner; pick the pixel with the fields above.`,
      steps: [
        ['The {{or:eye}}', 'The camera, at the centre of the world: every {{rouge:ray}} starts there.'],
        ['The {{ciel:sensor}}', 'A rectangle placed in front of the {{or:eye}} (1 unit = 1 mm). The image keeps its format: its height in pixels is its width in pixels times the {{ciel:sensor}} height / width ratio, so that pixels stay square.'],
        ['The two edges of the {{ciel:sensor}}', 'Top edge to the right, left edge downwards (negative y: in 3D y goes up, in the image j goes down).'],
        ['The step of one pixel', 'Each edge divided by the number of pixels of the image: from one cell to the next.'],
        ['The top-left corner of the {{ciel:sensor}}', 'From the {{or:eye}}: the focal length forward (−z), then half a sensor to the left and up.'],
        ['The centre of pixel (0, 0)', 'From the corner, half a step right and half a step down: the middle of the first cell.'],
        ['The centre of the chosen pixel', 'i steps right, j steps down. The only line that changes from one pixel to the next.'],
        ['The {{rouge:ray}} direction', 'The vector from the {{or:eye}} to the centre of the cell. The {{rouge:ray}}: {{or:eye}} + {{lime:t}} · {{rouge:direction}}.'],
        ['The height of the {{rouge:ray}}', 'We scale the {{rouge:direction}} to length 1: unit. Its y component is the height of the ray: −1 if it points straight down, 1 straight up, 0 when level.'],
        ['The fit: from −1..1 to 0..1', 'To set the amount of a mix of two colours we need a number a between 0 and 1, but y goes from −1 to 1. We shift it: y + 1 goes from 0 to 2. We divide by 2: a = (y + 1) / 2 goes from 0 to 1. That is a fit range (Houdini) or a remap (Nuke) from the range −1..1 to 0..1: y = −1 gives a = 0, y = 0 gives a = 0.5, y = 1 gives a = 1.'],
        ['The mix', 'a sets the mix, component by component: (1 − a) parts of white and a parts of blue. a = 0: all white. a = 1: all blue. In between, the gradient (a lerp, the mix of a shading node).'],
      ],
      chosen: 'chosen pixel', col: 'i (column)', row: 'j (row)', goto: 'See the computation, line',
      parts: ['The sensor and its pixels', 'The chosen pixel and its ray'], lines: (k: number) => `${k} lines`,
      from: (i: number, j: number) => `For pixel (${i}, ${j}), chosen in case 1:`,
      key: 'Colour code', keys: ['eye', 'sensor', 'result of the line', 'intermediate steps'],
      corner: 'corner', eyeMark: 'the {{or:eye}} is behind this point', p00: 'pixel (0, 0)',
      caption: 'The {{ciel:sensor}} seen from the front, from the {{or:eye}}.',
    },
  };
  const tx = $derived(typoDeep(T[locale]));

  const rows = $derived([
    [['eye = [0, 0, 0]', v3(c.eye)]],
    [
      ['sensor_width', n(c.vw)],
      ['sensor_height', n(c.vh)],
      ['ratio = sensor_height / sensor_width', n(c.vh / c.vw)],
      ['image_width', String(c.width)],
      ['image_height = trunc(image_width × ratio)', String(c.height)],
    ],
    [
      ['sensor_u = [sensor_width, 0, 0]', v3(c.u)],
      ['sensor_v = [0, −sensor_height, 0]', v3(c.v)],
    ],
    [
      ['pixel_delta_u = sensor_u / image_width', v3(c.du)],
      ['pixel_delta_v = sensor_v / image_height', v3(c.dv)],
    ],
    [['upper_left = eye − [0, 0, focal_length] − sensor_u / 2 − sensor_v / 2', v3(c.ul)]],
    [['pixel00 = upper_left + 0.5 × (pixel_delta_u + pixel_delta_v)', v3(c.p00)]],
    [[`pixel_center = pixel00 + ${c.i} × pixel_delta_u + ${c.j} × pixel_delta_v`, v3(c.center)]],
    [['direction = pixel_center − eye', v3(c.dir)]],
    [
      [`length = √(${c.dir.map((x) => (x < 0 ? `(${n(x)})²` : `${n(x)}²`)).join(' + ')})`, n(c.len)],
      ['unit = direction / length', v3(c.unit)],
      ['y = unit[1]', n(c.unit[1])],
    ],
    [
      ['y + 1', n(c.unit[1] + 1)],
      ['a = (y + 1) / 2', n(c.a)],
    ],
    [
      ['white = [1, 1, 1]', '[1, 1, 1]'],
      ['blue = [0.5, 0.7, 1]', '[0.5, 0.7, 1]'],
      ['(1 − a) × white', v3(mul([1, 1, 1], 1 - c.a))],
      ['a × blue', v3(mul([0.5, 0.7, 1], c.a))],
      ['color = (1 − a) × white + a × blue', v3(c.color)],
    ],
  ] as [string, string][][]);

  // Chaque variable d'une formule renvoie à la ligne qui la calcule (clic → défilement + surbrillance).
  const DEFINED_AT: Record<string, number> = {
    eye: 0, sensor_width: 1, sensor_height: 1, ratio: 1, image_width: 1, image_height: 1, sensor_u: 2, sensor_v: 2, pixel_delta_u: 3, pixel_delta_v: 3,
    upper_left: 4, pixel00: 5, pixel_center: 6, direction: 7, length: 8, unit: 8, y: 8, a: 9, white: 10, blue: 10,
  };
  type Part = { text: string; to?: number };
  function parts(code: string, here: number): Part[] {
    const out: Part[] = [];
    let last = 0;
    for (const m of code.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) {
      const to = DEFINED_AT[m[0]];
      // Pas de lien vers une ligne qui n'est pas affichée (le cas 2 ne montre que la ligne 9).
      if (to === undefined || to === here || to < FIRST || to >= LAST) continue;
      if (m.index! > last) out.push({ text: code.slice(last, m.index) });
      out.push({ text: m[0], to });
      last = m.index! + m[0].length;
    }
    if (last < code.length) out.push({ text: code.slice(last) });
    return out;
  }
  // Le pas à pas en parties repliables : la première ouverte, les autres se dépliant au clic.
  // Cas 1 : lignes 1-8 en deux parties ; cas 2 : les lignes 9-11 (sans en-tête de partie).
  const PARTS = $derived<[number, number][]>(only === 'ray' ? [[0, 4], [4, 8]] : [[8, 11]]);
  const FIRST = $derived(PARTS[0][0]), LAST = $derived(PARTS[PARTS.length - 1][1]);
  // Les deux parties ouvertes : la seconde (du coin au rayon) est le cœur du cas (Victor, PR 55).
  let openParts = $state([true, true]);
  let flash = $state(-1);
  let flashTimer: ReturnType<typeof setTimeout> | undefined;
  async function jump(to: number) {
    openParts[PARTS.findIndex(([a, b]) => to >= a && to < b)] = true;
    await tick();
    document.getElementById(`rp-step-${to}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    flash = to;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => (flash = -1), 1600);
  }

  // Schéma : la vraie grille de l'image tant qu'elle reste lisible (≤ 32 colonnes), sinon une grille
  // illustrative de 8 × 4 et le choix du pixel passe par les champs i, j.
  const X0 = 120, Y0 = 50, W = 448;
  const real = $derived(c.width <= 32);
  const NC = $derived(real ? c.width : 8);
  const NR = $derived(real ? c.height : 4);
  const CW = $derived(W / NC);
  const H = $derived(NR * CW);
  const sky = $derived(cssColor(c.color));
  const sel = $derived({ x: X0 + (c.i + 0.5) * CW, y: Y0 + (c.j + 0.5) * CW });
  // Changer la largeur de l'image ne doit pas déplacer le pixel étudié dans la scène.
  $effect.pre(() => {
    keepPick(c.width, c.height);
  });

</script>

<div class="worked">
  {#if only === 'color'}
  <p class="intro from">{tx.from(c.i, c.j)} <code>direction = {v3(c.dir)}</code></p>
  {:else}
  <p class="intro">{tx.intro(c.width, c.height, real)}</p>

  <p class="key"><span class="kt">{tx.key}{locale === 'fr' ? '\u00A0: ' : ': '}</span><i class="or"></i>{tx.keys[0]} · <i class="ciel"></i>{tx.keys[1]} · <i class="rouge"></i>{tx.keys[2]} · <i class="pale"></i>{tx.keys[3]}</p>

  <div class="pick">
    <label>{tx.col} <input type="number" min="0" max={c.width - 1} bind:value={pick.i} /></label>
    <label>{tx.row} <input type="number" min="0" max={c.height - 1} bind:value={pick.j} /></label>
    <span class="swatch" style:background={sky} aria-hidden="true"></span>
  </div>

  <figure>
    <svg viewBox="0 0 640 {Y0 + H + 40}" role="img" aria-label={plainText(tx.caption)}>
      <defs>
        <marker id="rp-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--ciel)" />
        </marker>
        <marker id="rp-arrow-c" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--pale)" />
        </marker>
      </defs>
      {#each Array(NR) as _, r (r)}
        {#each Array(NC) as _, k (k)}
          {@const on = real && r === c.j && k === c.i}
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <rect class="cell" class:pickable={real} class:on x={X0 + k * CW} y={Y0 + r * CW} width={CW} height={CW} style:fill={on ? sky : undefined} onclick={() => { if (real) { pick.i = k; pick.j = r; } }} />
        {/each}
      {/each}
      <!-- Bords du capteur -->
      <line class="edge" x1={X0} y1={Y0 - 22} x2={X0 + W} y2={Y0 - 22} marker-end="url(#rp-arrow)" />
      <text class="code" x={X0 + W / 2} y={Y0 - 30} text-anchor="middle">sensor_u</text>
      <line class="edge" x1={X0 - 22} y1={Y0} x2={X0 - 22} y2={Y0 + H} marker-end="url(#rp-arrow)" />
      <text class="code" x={X0 - 30} y={Y0 + H / 2} text-anchor="middle" transform="rotate(-90 {X0 - 30} {Y0 + H / 2})">sensor_v</text>
      <!-- Coin et centre du pixel (0, 0) -->
      <circle class="corner" cx={X0} cy={Y0} r="6" />
      <text class="label" x={X0 - 10} y={Y0 - 8} text-anchor="end">{tx.corner}</text>
      <text class="code" x={X0 - 10} y={Y0 + 10} text-anchor="end">upper_left</text>
      <line class="half" x1={X0} y1={Y0} x2={X0 + CW / 2} y2={Y0 + CW / 2} />
      <!-- Du pixel (0, 0) au pixel choisi : i pas vers la droite, puis j pas vers le bas -->
      {#if real && (c.i > 0 || c.j > 0)}
        {#if c.i > 0}<line class="step" x1={X0 + CW / 2} y1={Y0 + CW / 2} x2={sel.x} y2={Y0 + CW / 2} marker-end={c.j > 0 ? undefined : 'url(#rp-arrow-c)'} />{/if}
        {#if c.j > 0}<line class="step" x1={sel.x} y1={Y0 + CW / 2} x2={sel.x} y2={sel.y} marker-end="url(#rp-arrow-c)" />{/if}
        {#if c.i > 0}<text class="code c" x={(X0 + CW / 2 + sel.x) / 2} y={Y0 + CW / 2 - 8} text-anchor="middle">{c.i} × pixel_delta_u</text>{/if}
        {#if c.j > 0}<text class="code c" x={sel.x + 8} y={(Y0 + CW / 2 + sel.y) / 2 + 4}>{c.j} × pixel_delta_v</text>{/if}
      {/if}
      <circle class="p00" cx={X0 + CW / 2} cy={Y0 + CW / 2} r="5" />
      {#if real}<circle class="sel" cx={sel.x} cy={sel.y} r="6" />{/if}
      <text class="code o" x={X0} y={Y0 + H + 26}>pixel00 = {tx.p00}</text>
      {#if real}<text class="code r" x={X0 + W} y={Y0 + H + 26} text-anchor="end">{tx.chosen} ({c.i}, {c.j})</text>{/if}
      <!-- Centre du capteur : l'œil est derrière -->
      <g class="eye">
        <line x1={X0 + W / 2 - 8} y1={Y0 + H / 2} x2={X0 + W / 2 + 8} y2={Y0 + H / 2} />
        <line x1={X0 + W / 2} y1={Y0 + H / 2 - 8} x2={X0 + W / 2} y2={Y0 + H / 2 + 8} />
      </g>
      <text class="dim" x={X0 + W / 2} y={Y0 + H / 2 + 22} text-anchor="middle"><Tspans text={tx.eyeMark} /></text>
    </svg>
    <figcaption><Prose text={tx.caption} inline /></figcaption>
  </figure>
  {/if}

  {#each PARTS as [from, to], p (p)}
    <section class="part" class:open={openParts[p]} class:bare={only === 'color'}>
      {#if only === 'ray'}
      <button class="part-head" aria-expanded={openParts[p]} onclick={() => (openParts[p] = !openParts[p])}>
        <span class="pn">{p + 1}</span>
        <span class="pt">{tx.parts[p]}</span>
        <span class="pl">{tx.lines(to - from)}</span>
        <span class="chev" aria-hidden="true">{openParts[p] ? '▾' : '▸'}</span>
      </button>
      {/if}
      {#if openParts[p]}
        <ol start={only === 'ray' ? from + 1 : 1}>
          {#each tx.steps.slice(from, to) as [title, text], d (d)}
            {@const k = from + d}
            <li id="rp-step-{k}" class:flash={flash === k}>
              <div class="txt"><Prose text={`**${title}.** ${text}`} /></div>
              {#if k >= 9}<FitMixFigure k={k as 9 | 10} {c} {locale} />{:else}<RayStepFigure {k} {c} {locale} {real} />{/if}
              <table>
                <tbody>
                  {#each rows[k] as [code, value] (code)}
                    <tr>
                      <td class="f">{#each parts(code, k) as part, n (n)}{#if part.to !== undefined}<button class="var" title={`${tx.goto} ${part.to + 1}`} onclick={() => jump(part.to!)}>{part.text}</button>{:else}{part.text}{/if}{/each}</td>
                      <td class="v">{value}</td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </li>
          {/each}
        </ol>
      {/if}
    </section>
  {/each}
</div>

<style>
  .worked { display: flex; flex-direction: column; gap: 10px; max-width: 72ch; }
  .intro { margin: 0; }
  .from code { font-family: var(--font-mono); font-size: 0.9em; color: var(--rouge-texte); }
  .part.bare { border: none; background: none; }
  .part.bare ol { padding-top: 0; }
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
  .cell { fill: var(--surface-2); stroke: var(--sourd); stroke-width: 1; }
  .edge { stroke: var(--ciel); stroke-width: 2.5; }
  .step { stroke: var(--pale); stroke-width: 2; }
  .half { stroke: var(--texte); stroke-dasharray: 3 4; }
  .corner { fill: var(--ciel); }
  .p00 { fill: var(--encre); stroke: var(--texte); stroke-width: 2; }
  .sel { fill: var(--rouge); stroke: var(--encre); stroke-width: 2; }
  .cell.pickable { cursor: pointer; }
  .cell.pickable:hover { stroke: var(--rouge); }
  .cell.on { stroke: var(--texte); stroke-width: 2; }
  .pick { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
  .pick label { display: flex; align-items: center; gap: 6px; font-family: var(--font-mono); font-size: 0.85rem; color: var(--text-dim); }
  .pick input { width: 4.5em; background: var(--surface-2); color: var(--text); border: 1px solid var(--border); border-radius: 6px; padding: 4px 6px; font: inherit; }
  .eye line { stroke: var(--sourd); stroke-width: 2; }
  .label { fill: var(--texte); font: 600 14px var(--font-display); }
  .code { fill: var(--ciel); font: 500 13px var(--font-mono); }
  .code.c { fill: var(--pale); }
  .code.o { fill: var(--texte); }
  .code.r { fill: var(--rouge); }
  .dim { fill: var(--sourd); font: 12px var(--font); }
  .part { border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); }
  /* Titre de partie centré (numéro, titre, nombre de lignes), le chevron juste après. */
  .part-head { display: grid; grid-template-columns: 1fr auto auto auto auto 1fr; align-items: center; gap: 10px; width: 100%; padding: 10px 12px; background: none; border: none; cursor: pointer; color: var(--text); text-align: center; font: inherit; min-height: 44px; }
  .part-head .pn { grid-column: 2; }
  .part-head .pt { grid-column: 3; }
  .part-head .pl { grid-column: 4; }
  .part-head .chev { grid-column: 5; }
  .part-head:hover { background: var(--surface-2); }
  .part-head[aria-expanded='true'] { border-bottom: 1px solid var(--border); }
  .pn { display: inline-grid; place-items: center; width: 1.7em; height: 1.7em; border-radius: 50%; background: var(--surface-2); color: var(--text-dim); font-size: 0.85rem; flex: none; }
  .open .pn { background: var(--or); color: var(--encre); }
  .pt { font: 600 1rem var(--font-display); }
  .pl { color: var(--text-dim); font-size: 0.8rem; }
  .chev { color: var(--text-dim); }
  ol { margin: 0; padding: 4px 12px 12px 2.4em; display: flex; flex-direction: column; gap: 14px; border-top: 1px solid var(--border); }
  li { border-radius: 8px; transition: background 0.4s, box-shadow 0.4s; }
  li.flash { background: color-mix(in srgb, var(--or) 10%, transparent); box-shadow: 0 0 0 6px color-mix(in srgb, var(--or) 10%, transparent); }
  .var { all: unset; cursor: pointer; color: var(--ciel); text-decoration: underline dotted; text-underline-offset: 3px; border-radius: 3px; }
  .var:hover, .var:focus-visible { background: color-mix(in srgb, var(--ciel) 18%, transparent); outline: none; }
  table { border-collapse: collapse; font-family: var(--font-mono); font-size: 0.82rem; width: 100%; }
  td { padding: 3px 8px; background: var(--surface-2); border-bottom: 1px solid var(--bg); vertical-align: top; }
  td.f { color: var(--text); word-break: break-word; }
  td.v { color: var(--ciel); white-space: nowrap; text-align: right; width: 1%; }
  .swatch { display: inline-block; width: 48px; height: 18px; border-radius: 4px; margin-top: 4px; border: 1px solid var(--border); }
  @media (max-width: 640px) {
    table, tbody, tr, td { display: block; width: auto; }
    td.v { text-align: left; border-bottom: 6px solid var(--bg); }
  }
</style>
