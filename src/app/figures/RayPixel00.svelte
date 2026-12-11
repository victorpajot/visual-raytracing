<script lang="ts">
  /**
   * Étape 2, cas pratique : le rayon du pixel en haut à gauche, calculé pas à pas
   * avec les réglages courants (mêmes noms que dans python/etapes/02_rayons.py).
   * Schéma vu de face : le viewport, son coin, ses bords et le centre du pixel (0, 0).
   */
  import type { Locale, ParamValues } from '../../steps/types';
  import { rayPixel, n, v3, cssColor } from './rayPixel';
  import RayStepFigure from './RayStepFigure.svelte';

  let { locale, values }: { locale: Locale; values: ParamValues } = $props();

  // Le pixel choisi (clic sur le schéma ou champs i, j), ramené dans l'image si elle rétrécit.
  let pick = $state({ i: 0, j: 0 });
  const c = $derived(rayPixel(values, pick));

  const T = {
    fr: {
      intro: (w: number, h: number) =>
        `Avec les réglages actuels : une image de ${w} × ${h} pixels. Choisis un pixel en cliquant sur sa case du schéma, ou avec i et j : le calcul suit. Chaque ligne ci-dessous est une ligne du code Python ; clique sur une variable soulignée pour retrouver la ligne qui la calcule.`,
      steps: [
        ["L'œil", "La position de la caméra : l'origine de tous les rayons. On la met au centre du monde."],
        ['La taille du viewport', "Le viewport joue le rôle du capteur, posé dans la scène : sa hauteur se mesure en unités de scène (réglage, 8 par défaut ; le livre prend 2). Seul compte son rapport avec la focale : 8 de haut à 4 de focale, c'est l'angle d'un capteur de 24 mm derrière un 12 mm. Sa largeur garde les proportions de l'image : hauteur × largeur / hauteur en pixels. Le nombre de pixels ne change pas ce rectangle, il dit seulement en combien de cases on le découpe."],
        ['Ses deux bords', "Deux flèches : le bord du haut, vers la droite, et le bord de gauche, vers le bas. Vers le bas veut dire y négatif, car en 3D y monte, alors que dans l'image la ligne j descend."],
        ["Le pas d'un pixel", "Chaque bord divisé par le nombre de pixels : le déplacement pour passer d'une case à la voisine."],
        ['Le coin en haut à gauche', "On part de l'œil, on avance de la focale (la caméra regarde vers −z), puis on recule d'un demi-viewport vers la gauche et on monte d'un demi-viewport."],
        ['Le centre du pixel (0, 0)', "Depuis le coin, un demi-pas vers la droite et un demi-pas vers le bas : on tombe au milieu de la première case."],
        ['Le centre du pixel choisi', "Depuis le centre du pixel (0, 0), on avance de i pas vers la droite et de j pas vers le bas. C'est la seule ligne qui change d'un pixel à l'autre dans la double boucle."],
        ['La direction du rayon', "La flèche qui va de l'œil au centre de la case. Le rayon est la demi-droite œil + t · direction."],
        ['Sa couleur', "Le rayon ne touche rien : on lit le fond. On ramène la direction à une longueur de 1, on regarde sa hauteur y (entre −1 et 1), qu'on convertit en a entre 0 et 1, puis on mélange blanc et bleu."],
      ],
      chosen: 'pixel choisi', col: 'i (colonne)', row: 'j (ligne)', goto: 'Voir le calcul, ligne',
      corner: 'coin', eyeMark: "l'œil est derrière ce point", p00: 'pixel (0, 0)',
      caption: "Le viewport vu de face, depuis l'œil. Le centre du pixel (0, 0) est à un demi-pas du coin, dans chaque direction. Clique sur une case pour choisir le pixel.",
    },
    en: {
      intro: (w: number, h: number) =>
        `With the current settings: an image of ${w} × ${h} pixels. Pick a pixel by clicking its cell (or with i and j): the computation follows. Each line below is a line of the Python code; click an underlined variable to find the line that computes it.`,
      steps: [
        ['The eye', 'The position of the camera: the origin of every ray. We put it at the centre of the world.'],
        ['The size of the viewport', 'The viewport plays the role of the sensor, placed in the scene: its height is measured in scene units (a setting, 8 by default; the book takes 2). Only its ratio to the focal length matters: 8 high at a focal length of 4 is the angle of a 24 mm sensor behind a 12 mm lens. Its width keeps the proportions of the image: height × width / height in pixels. The number of pixels does not change this rectangle, it only says how many cells we cut it into.'],
        ['Its two edges', 'Two arrows: the top edge, rightwards, and the left edge, downwards. Downwards means negative y, because in 3D y goes up, whereas in the image the row j goes down.'],
        ['The step of one pixel', 'Each edge divided by the number of pixels: the move from one cell to the next.'],
        ['The top-left corner', 'Start from the eye, move forward by the focal length (the camera looks down −z), then go back half a viewport to the left and up half a viewport.'],
        ['The centre of pixel (0, 0)', 'From the corner, half a step right and half a step down: we land in the middle of the first cell.'],
        ['The centre of the chosen pixel', 'From the centre of pixel (0, 0), move i steps right and j steps down. It is the only line that changes from one pixel to the next in the double loop.'],
        ['The ray direction', 'The arrow from the eye to the centre of the cell. The ray is the half-line eye + t · direction.'],
        ['Its colour', 'The ray hits nothing: we read the background. We bring the direction to a length of 1, look at its height y (between −1 and 1), turn it into a between 0 and 1, then mix white and blue.'],
      ],
      chosen: 'chosen pixel', col: 'i (column)', row: 'j (row)', goto: 'See the computation, line',
      corner: 'corner', eyeMark: 'the eye is behind this point', p00: 'pixel (0, 0)',
      caption: 'The viewport seen from the front, from the eye. The centre of pixel (0, 0) is half a step from the corner, in each direction. Click a cell to pick the pixel.',
    },
  };
  const tx = $derived(T[locale]);

  const rows = $derived([
    [['eye = [0, 0, 0]', v3(c.eye)]],
    [
      ['viewport_height', n(c.vh)],
      [`viewport_width = viewport_height × ${c.width} / ${c.height}`, n(c.vw)],
    ],
    [
      ['viewport_u = [viewport_width, 0, 0]', v3(c.u)],
      ['viewport_v = [0, −viewport_height, 0]', v3(c.v)],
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
    eye: 0, viewport_height: 1, viewport_width: 1, viewport_u: 2, viewport_v: 2, pixel_delta_u: 3, pixel_delta_v: 3,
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
  let flash = $state(-1);
  let flashTimer: ReturnType<typeof setTimeout> | undefined;
  function jump(to: number) {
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

  <div class="pick">
    <label>{tx.col} <input type="number" min="0" max={c.width - 1} bind:value={pick.i} /></label>
    <label>{tx.row} <input type="number" min="0" max={c.height - 1} bind:value={pick.j} /></label>
    <span class="swatch" style:background={sky} aria-hidden="true"></span>
  </div>

  <figure>
    <svg viewBox="0 0 640 {Y0 + H + 40}" role="img" aria-label={tx.caption}>
      <defs>
        <marker id="rp-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--or)" />
        </marker>
        <marker id="rp-arrow-c" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--ciel)" />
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
      {#if real}<text class="code" x={X0 + W} y={Y0 + H + 26} text-anchor="end">{tx.chosen} ({c.i}, {c.j})</text>{/if}
      <!-- Centre du viewport : l'œil est derrière -->
      <g class="eye">
        <line x1={X0 + W / 2 - 8} y1={Y0 + H / 2} x2={X0 + W / 2 + 8} y2={Y0 + H / 2} />
        <line x1={X0 + W / 2} y1={Y0 + H / 2 - 8} x2={X0 + W / 2} y2={Y0 + H / 2 + 8} />
      </g>
      <text class="dim" x={X0 + W / 2} y={Y0 + H / 2 + 22} text-anchor="middle">{tx.eyeMark}</text>
    </svg>
    <figcaption>{tx.caption}</figcaption>
  </figure>

  <ol>
    {#each tx.steps as [title, text], k (k)}
      <li id="rp-step-{k}" class:flash={flash === k}>
        <p><strong>{title}.</strong> {text}</p>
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
</div>

<style>
  .worked { display: flex; flex-direction: column; gap: 10px; max-width: 72ch; }
  .intro { margin: 0; }
  figure { margin: 0; max-width: 640px; }
  svg { width: 100%; height: auto; display: block; }
  figcaption { margin-top: 4px; color: var(--text-dim); font-size: 0.85rem; }
  .cell { fill: var(--surface-2); stroke: var(--sourd); stroke-width: 1; }
  .edge { stroke: var(--or); stroke-width: 2.5; }
  .step { stroke: var(--ciel); stroke-width: 2; }
  .half { stroke: var(--texte); stroke-dasharray: 3 4; }
  .corner { fill: var(--or); }
  .p00 { fill: var(--encre); stroke: var(--texte); stroke-width: 2; }
  .sel { fill: var(--or); stroke: var(--encre); stroke-width: 2; }
  .cell.pickable { cursor: pointer; }
  .cell.pickable:hover { stroke: var(--or); }
  .cell.on { stroke: var(--texte); stroke-width: 2; }
  .pick { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
  .pick label { display: flex; align-items: center; gap: 6px; font-family: var(--font-mono); font-size: 0.85rem; color: var(--text-dim); }
  .pick input { width: 4.5em; background: var(--surface-2); color: var(--text); border: 1px solid var(--border); border-radius: 6px; padding: 4px 6px; font: inherit; }
  .eye line { stroke: var(--sourd); stroke-width: 2; }
  .label { fill: var(--texte); font: 600 14px var(--font-display); }
  .code { fill: var(--or); font: 500 13px var(--font-mono); }
  .code.c { fill: var(--ciel); }
  .code.o { fill: var(--texte); }
  .dim { fill: var(--sourd); font: 12px var(--font); }
  ol { margin: 0; padding-left: 1.4em; display: flex; flex-direction: column; gap: 12px; }
  li p { margin: 0 0 4px; }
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
