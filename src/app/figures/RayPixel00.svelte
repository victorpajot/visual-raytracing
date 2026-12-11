<script lang="ts">
  /**
   * Étape 2, cas pratique : le rayon du pixel en haut à gauche, calculé pas à pas
   * avec les réglages courants (mêmes noms que dans python/etapes/02_rayons.py).
   * Schéma vu de face : le viewport, son coin, ses bords et le centre du pixel (0, 0).
   */
  import type { Locale, ParamValues } from '../../steps/types';
  import { rayPixel, n, v3, cssColor } from './rayPixel';
  import RayStepFigure from './RayStepFigure.svelte';
  import { tick } from 'svelte';
  import Prose from '../Prose.svelte';

  let { locale, values }: { locale: Locale; values: ParamValues } = $props();

  // Le pixel choisi (clic sur le schéma ou champs i, j), ramené dans l'image si elle rétrécit.
  let pick = $state({ i: 0, j: 0 });
  const c = $derived(rayPixel(values, pick));

  const T = {
    fr: {
      intro: (w: number, h: number) =>
        `Avec les réglages actuels : une image de ${w} × ${h} pixels. Choisis un pixel en cliquant sur sa case du schéma, ou avec i et j : le calcul suit. Chaque ligne ci-dessous est une ligne du code Python ; clique sur une variable soulignée pour retrouver la ligne qui la calcule.`,
      steps: [
        ["L'{{or:œil}}", "La position de la caméra : l'origine de tous les {{rouge:rayons}}. On la met au centre du monde."],
        ['Le {{ciel:capteur}}', "Le viewport du livre, c'est le {{ciel:capteur}} posé dans la scène, devant l'{{or:œil}}. Il se mesure en unités de scène ; pour simplifier, ici 1 unité = 1 mm. Largeur et hauteur sont deux réglages (16 × 8 par défaut ; le livre prend 2 de haut au format 16/9) et donnent le format de l'image : hauteur en pixels = largeur en pixels × 8 / 16. Les pixels ne changent pas le capteur, ils disent seulement en combien de cases on le découpe."],
        ['Les deux bords du {{ciel:capteur}}', "Deux flèches : le bord du haut, vers la droite, et le bord de gauche, vers le bas. Vers le bas veut dire y négatif, car en 3D y monte, alors que dans l'image la ligne j descend."],
        ["Le pas d'un pixel", "Chaque bord divisé par le nombre de pixels : le déplacement pour passer d'une case à la voisine."],
        ['Le coin en haut à gauche du {{ciel:capteur}}', "On part de l'{{or:œil}}, on avance de la focale (la caméra regarde vers −z), puis on recule d'un demi-viewport vers la gauche et on monte d'un demi-viewport."],
        ['Le centre du pixel (0, 0)', "Depuis le coin, un demi-pas vers la droite et un demi-pas vers le bas : on tombe au milieu de la première case."],
        ['Le centre du pixel choisi', "Depuis le centre du pixel (0, 0), on avance de i pas vers la droite et de j pas vers le bas. C'est la seule ligne qui change d'un pixel à l'autre dans la double boucle."],
        ['La direction du {{rouge:rayon}}', "La flèche qui va de l'{{or:œil}} au centre de la case. Le {{rouge:rayon}} est la demi-droite œil + t · direction."],
        ['Sa couleur', "Le {{rouge:rayon}} ne touche rien : on lit le fond. On ramène la direction à une longueur de 1, on regarde sa hauteur y (entre −1 et 1), qu'on convertit en a entre 0 et 1, puis on mélange blanc et bleu."],
      ],
      chosen: 'pixel choisi', col: 'i (colonne)', row: 'j (ligne)', goto: 'Voir le calcul, ligne',
      parts: ['Le capteur et ses pixels', 'Le pixel choisi', 'Le rayon et sa couleur'], lines: (k: number) => `${k} lignes`,
      key: 'Code couleur', keys: ['œil', 'capteur', 'résultat de la ligne', 'pas intermédiaires'],
      corner: 'coin', eyeMark: "l'œil est derrière ce point", p00: 'pixel (0, 0)',
      caption: "Le capteur vu de face, depuis l'œil. Le centre du pixel (0, 0) est à un demi-pas du coin, dans chaque direction. Clique sur une case pour choisir le pixel.",
    },
    en: {
      intro: (w: number, h: number) =>
        `With the current settings: an image of ${w} × ${h} pixels. Pick a pixel by clicking its cell (or with i and j): the computation follows. Each line below is a line of the Python code; click an underlined variable to find the line that computes it.`,
      steps: [
        ['The {{or:eye}}', 'The position of the camera: the origin of every {{rouge:ray}}. We put it at the centre of the world.'],
        ['The {{ciel:sensor}}', 'The book’s viewport is the {{ciel:sensor}} placed in the scene, in front of the {{or:eye}}. It is measured in scene units; to keep it simple, here 1 unit = 1 mm. Width and height are two settings (16 × 8 by default; the book takes 2 high at 16:9) and give the image format: height in pixels = width in pixels × 8 / 16. The pixels do not change the sensor, they only say how many cells we cut it into.'],
        ['The two edges of the {{ciel:sensor}}', 'Two arrows: the top edge, rightwards, and the left edge, downwards. Downwards means negative y, because in 3D y goes up, whereas in the image the row j goes down.'],
        ['The step of one pixel', 'Each edge divided by the number of pixels: the move from one cell to the next.'],
        ['The top-left corner of the {{ciel:sensor}}', 'Start from the {{or:eye}}, move forward by the focal length (the camera looks down −z), then go back half a viewport to the left and up half a viewport.'],
        ['The centre of pixel (0, 0)', 'From the corner, half a step right and half a step down: we land in the middle of the first cell.'],
        ['The centre of the chosen pixel', 'From the centre of pixel (0, 0), move i steps right and j steps down. It is the only line that changes from one pixel to the next in the double loop.'],
        ['The {{rouge:ray}} direction', 'The arrow from the {{or:eye}} to the centre of the cell. The {{rouge:ray}} is the half-line eye + t · direction.'],
        ['Its colour', 'The {{rouge:ray}} hits nothing: we read the background. We bring the direction to a length of 1, look at its height y (between −1 and 1), turn it into a between 0 and 1, then mix white and blue.'],
      ],
      chosen: 'chosen pixel', col: 'i (column)', row: 'j (row)', goto: 'See the computation, line',
      parts: ['The sensor and its pixels', 'The chosen pixel', 'The ray and its colour'], lines: (k: number) => `${k} lines`,
      key: 'Colour code', keys: ['eye', 'sensor', 'result of the line', 'intermediate steps'],
      corner: 'corner', eyeMark: 'the eye is behind this point', p00: 'pixel (0, 0)',
      caption: 'The sensor seen from the front, from the eye. The centre of pixel (0, 0) is half a step from the corner, in each direction. Click a cell to pick the pixel.',
    },
  };
  const tx = $derived(T[locale]);

  const rows = $derived([
    [['eye = [0, 0, 0]', v3(c.eye)]],
    [
      ['sensor_width', n(c.vw)],
      ['sensor_height', n(c.vh)],
      [`height = trunc(${c.width} × sensor_height / sensor_width)`, String(c.height)],
    ],
    [
      ['viewport_u = [sensor_width, 0, 0]', v3(c.u)],
      ['viewport_v = [0, −sensor_height, 0]', v3(c.v)],
    ],
    [
      [`pixel_delta_u = viewport_u / ${c.width}`, v3(c.du)],
      [`pixel_delta_v = viewport_v / ${c.height}`, v3(c.dv)],
    ],
    [['upper_left = eye − [0, 0, focal_length] − viewport_u / 2 − viewport_v / 2', v3(c.ul)]],
    [['pixel00 = upper_left + 0.5 × (pixel_delta_u + pixel_delta_v)', v3(c.p00)]],
    [[`pixel_center = pixel00 + ${c.i} × pixel_delta_u + ${c.j} × pixel_delta_v`, v3(c.center)]],
    [['direction = pixel_center − eye', v3(c.dir)]],
    [
      [`length = √(${c.dir.map((x) => (x < 0 ? `(${n(x)})²` : `${n(x)}²`)).join(' + ')})`, n(c.len)],
      ['unit = direction / length', v3(c.unit)],
      ['a = 0.5 × (unit[1] + 1)', n(c.a)],
      ['color = (1 − a) × [1, 1, 1] + a × [0.5, 0.7, 1]', v3(c.color)],
    ],
  ] as [string, string][][]);

  // Chaque variable d'une formule renvoie à la ligne qui la calcule (clic → défilement + surbrillance).
  const DEFINED_AT: Record<string, number> = {
    eye: 0, sensor_width: 1, sensor_height: 1, height: 1, viewport_u: 2, viewport_v: 2, pixel_delta_u: 3, pixel_delta_v: 3,
    upper_left: 4, pixel00: 5, pixel_center: 6, direction: 7, length: 8, unit: 8,
  };
  type Part = { text: string; to?: number };
  function parts(code: string, here: number): Part[] {
    const out: Part[] = [];
    let last = 0;
    for (const m of code.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) {
      const to = DEFINED_AT[m[0]];
      if (to === undefined || to === here) continue;
      if (m.index! > last) out.push({ text: code.slice(last, m.index) });
      out.push({ text: m[0], to });
      last = m.index! + m[0].length;
    }
    if (last < code.length) out.push({ text: code.slice(last) });
    return out;
  }
  // Le pas à pas en trois parties repliables : la première ouverte, les autres se dépliant au clic.
  const PARTS: [number, number][] = [
    [0, 4],
    [4, 7],
    [7, 9],
  ];
  let openParts = $state([true, false, false]);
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
</script>

<div class="worked">
  <p class="intro">{tx.intro(c.width, c.height)}</p>

  <p class="key"><span class="kt">{tx.key}{locale === 'fr' ? ' : ' : ': '}</span><i class="or"></i>{tx.keys[0]} · <i class="ciel"></i>{tx.keys[1]} · <i class="rouge"></i>{tx.keys[2]} · <i class="pale"></i>{tx.keys[3]}</p>

  <div class="pick">
    <label>{tx.col} <input type="number" min="0" max={c.width - 1} bind:value={pick.i} /></label>
    <label>{tx.row} <input type="number" min="0" max={c.height - 1} bind:value={pick.j} /></label>
    <span class="swatch" style:background={sky} aria-hidden="true"></span>
  </div>

  <figure>
    <svg viewBox="0 0 640 {Y0 + H + 40}" role="img" aria-label={tx.caption}>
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
          <rect class="cell" class:pickable={real} class:on x={X0 + k * CW} y={Y0 + r * CW} width={CW} height={CW} style:fill={on ? sky : undefined} onclick={() => real && (pick = { i: k, j: r })} />
        {/each}
      {/each}
      <!-- Bords du viewport -->
      <line class="edge" x1={X0} y1={Y0 - 22} x2={X0 + W} y2={Y0 - 22} marker-end="url(#rp-arrow)" />
      <text class="code" x={X0 + W / 2} y={Y0 - 30} text-anchor="middle">viewport_u</text>
      <line class="edge" x1={X0 - 22} y1={Y0} x2={X0 - 22} y2={Y0 + H} marker-end="url(#rp-arrow)" />
      <text class="code" x={X0 - 30} y={Y0 + H / 2} text-anchor="middle" transform="rotate(-90 {X0 - 30} {Y0 + H / 2})">viewport_v</text>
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
      <!-- Centre du viewport : l'œil est derrière -->
      <g class="eye">
        <line x1={X0 + W / 2 - 8} y1={Y0 + H / 2} x2={X0 + W / 2 + 8} y2={Y0 + H / 2} />
        <line x1={X0 + W / 2} y1={Y0 + H / 2 - 8} x2={X0 + W / 2} y2={Y0 + H / 2 + 8} />
      </g>
      <text class="dim" x={X0 + W / 2} y={Y0 + H / 2 + 22} text-anchor="middle">{tx.eyeMark}</text>
    </svg>
    <figcaption>{tx.caption}</figcaption>
  </figure>

  {#each PARTS as [from, to], p (p)}
    <section class="part" class:open={openParts[p]}>
      <button class="part-head" aria-expanded={openParts[p]} onclick={() => (openParts[p] = !openParts[p])}>
        <span class="pn">{p + 1}</span>
        <span class="pt">{tx.parts[p]}</span>
        <span class="pl">{tx.lines(to - from)}</span>
        <span class="chev" aria-hidden="true">{openParts[p] ? '▾' : '▸'}</span>
      </button>
      {#if openParts[p]}
        <ol start={from + 1}>
          {#each tx.steps.slice(from, to) as [title, text], d (d)}
            {@const k = from + d}
            <li id="rp-step-{k}" class:flash={flash === k}>
              <div class="txt"><Prose text={`**${title}.** ${text}`} /></div>
              <RayStepFigure {k} {c} {locale} {real} />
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
              {#if k === 8}<span class="swatch" style:background={sky} aria-hidden="true"></span>{/if}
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
  .part-head { display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px 12px; background: none; border: none; cursor: pointer; color: var(--text); text-align: left; font: inherit; min-height: 44px; }
  .part-head:hover { background: var(--surface-2); }
  .pn { display: inline-grid; place-items: center; width: 1.7em; height: 1.7em; border-radius: 50%; background: var(--surface-2); color: var(--text-dim); font-size: 0.85rem; flex: none; }
  .open .pn { background: var(--or); color: var(--encre); }
  .pt { flex: 1; font: 600 1rem var(--font-display); }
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
