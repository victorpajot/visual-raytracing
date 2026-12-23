<script lang="ts" module>
  import type { VecScene } from './vecScene';
  import type { V as Vec } from './rayPixel';

  export interface CaseRow {
    code: string;
    value?: string;
    /** Une ligne en sourdine sous la précédente (la somme d'un produit scalaire, un verdict). */
    detail?: boolean;
    /** Une couleur linéaire à montrer en pastille. */
    sw?: Vec;
  }
  export interface CaseStep {
    title: string;
    text: string;
    rows: CaseRow[];
    /** Le schéma 3D de la ligne. */
    scene?: VecScene;
  }
</script>

<script lang="ts">
  /**
   * Le gabarit d'un cas pratique chiffré (étapes 9 à 12) : l'image cliquable qui choisit le pixel, le code
   * couleur, puis une ligne de calcul à la fois : une phrase, un schéma, les valeurs. Une variable renvoie
   * d'un clic à la ligne qui la calcule. La leçon fournit les données ; rien ici ne dépend d'une étape.
   */
  import { tick, type Snippet } from 'svelte';
  import type { Locale } from '../../steps/types';
  import type { CompiledScene } from '../../engine/cpu/tracer';
  import { plainText } from '../proseText';
  import { typo } from '../typo';
  import Prose from '../Prose.svelte';
  import PixelImage from './PixelImage.svelte';
  import VecFigure from './VecFigure.svelte';
  import { thumbHeight } from './grid';
  import { keepPick, pick } from './pick.svelte';
  import type { Cls } from './vecScene';
  import { pixelMean, shownColor } from './walk';

  let {
    locale,
    id,
    cs,
    steps,
    start = 0,
    definedAt = {},
    keys,
    none,
    controls,
    extra,
    image = true,
    follow = true,
  }: {
    locale: Locale;
    /** Préfixe des identifiants DOM, unique par cas. */
    id: string;
    cs: CompiledScene;
    steps: CaseStep[];
    /** Numéro de la première ligne, quand le cas précédent s'arrête à start − 1. */
    start?: number;
    /** Variable → indice (dans `steps`) de la ligne qui la calcule. */
    definedAt?: Record<string, number>;
    keys: [Cls, string][];
    /** Affiché à la place du calcul quand le pixel choisi ne s'y prête pas. */
    none?: string;
    /** Boutons sous l'image : le réglage dont parle le cas. */
    controls?: Snippet;
    /** Un schéma propre à la ligne k, à la place du schéma 3D. */
    extra?: Snippet<[number]>;
    /** false : un calcul sur l'image entière, sans pixel à choisir. */
    image?: boolean;
    /** false : les lignes portent sur tous les samples du pixel, pas sur le premier. */
    follow?: boolean;
  } = $props();

  const T = {
    fr: {
      intro: (w: number, h: number, N: number, follow: boolean) => `Image de ${w} × ${h} pixels, ${N} ${N > 1 ? 'samples' : 'sample'} par pixel. Clique l'image pour choisir le pixel${follow ? ' ; les lignes suivent le sample 0' : ''}.`,
      col: 'i (colonne)', row: 'j (ligne)', chosen: 'pixel choisi', key: 'Code couleur', goto: 'Voir le calcul, ligne',
      caption: "Le {{ciel:capteur}} vu depuis l'{{or:œil}} : chaque pixel est la moyenne de ses samples.",
    },
    en: {
      intro: (w: number, h: number, N: number, follow: boolean) => `Image of ${w} × ${h} pixels, ${N} ${N > 1 ? 'samples' : 'sample'} per pixel. Click the image to pick the pixel${follow ? '; the lines follow sample 0' : ''}.`,
      col: 'i (column)', row: 'j (row)', chosen: 'chosen pixel', key: 'Colour code', goto: 'See the computation, line',
      caption: 'The {{ciel:sensor}} seen from the {{or:eye}}: each pixel is the mean of its samples.',
    },
  };
  const tx = $derived(T[locale]);
  const say = (s: string) => (locale === 'fr' ? typo(s) : s);

  const width = $derived(cs.camera.imageWidth);
  const height = $derived(cs.camera.imageHeight);
  const i = $derived(Math.min(width - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(height - 1, Math.max(0, pick.j)));
  // Changer la largeur de l'image ne doit pas déplacer le pixel étudié dans la scène.
  $effect.pre(() => {
    keepPick(width, height);
  });

  const X0 = 96, Y0 = 8, W = 448;
  const H = $derived(thumbHeight(width, height, W));
  /** Une fonction stable tant que la scène ne change pas : sinon la vignette se repeindrait à chaque clic. */
  const cellColor = $derived.by(() => {
    const c = cs;
    return (a: number, b: number) => shownColor(c, pixelMean(c, a, b, 16));
  });

  type Part = { text: string; to?: number; name?: string };
  /** Les variables qui portent une couleur dans tout le parcours. */
  const NAMED: Record<string, string> = {
    eye: 'or', lookfrom: 'or', origin: 'or', direction: 'rouge', P: 'rose', n: 'turquoise', center: 'violet', lookat: 'violet', radius: 'vert', t: 'lime',
    u: 'ciel', v: 'ciel', w: 'turquoise',
  };
  function parts(code: string, here: number): Part[] {
    const out: Part[] = [];
    let last = 0;
    for (const m of code.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) {
      const base = m[0].replace(/_\d+$/, '');
      const to = Object.hasOwn(definedAt, m[0]) ? definedAt[m[0]] : undefined;
      const name = Object.hasOwn(NAMED, base) ? NAMED[base] : undefined;
      if (to === undefined && !name) continue;
      if (m.index > last) out.push({ text: code.slice(last, m.index) });
      out.push({ text: m[0], name, to: to !== here ? to : undefined });
      last = m.index + m[0].length;
    }
    if (last < code.length) out.push({ text: code.slice(last) });
    return out;
  }
  let flash = $state(-1);
  let timer: ReturnType<typeof setTimeout> | undefined;
  async function jump(to: number) {
    await tick();
    document.getElementById(`${id}-${to}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    flash = to;
    clearTimeout(timer);
    timer = setTimeout(() => (flash = -1), 1600);
  }
</script>

<div class="worked">
  {#if image}
    <p class="intro">{say(tx.intro(width, height, cs.scene.render.samplesPerPixel, follow))}</p>
    <div class="pick">
      <label>{tx.col} <input type="number" min="0" max={width - 1} bind:value={pick.i} /></label>
      <label>{tx.row} <input type="number" min="0" max={height - 1} bind:value={pick.j} /></label>
    </div>
    <figure>
      <svg viewBox="0 0 640 {Y0 + H + 40}" role="img" aria-label={plainText(tx.caption)}>
        <PixelImage {locale} {width} {height} {i} {j} color={cellColor} scene={cs.scene} x={X0} y={Y0} w={W} onpick={(a, b) => { pick.i = a; pick.j = b; }} />
        <rect class="frame" x={X0} y={Y0} width={W} height={H} />
        <text class="chosen" x={X0 + W} y={Y0 + H + 26} text-anchor="end">{tx.chosen} ({i}, {j})</text>
      </svg>
      {#if controls}<div class="controls">{@render controls()}</div>{/if}
      <figcaption><Prose text={tx.caption} inline /></figcaption>
    </figure>
  {:else if controls}
    <div class="controls">{@render controls()}</div>
  {/if}

  {#if none}
    <p class="none"><Prose text={none} inline /></p>
  {:else}
    {#if keys.length}<p class="key"><span class="kt">{say(`${tx.key}${locale === 'fr' ? ' :' : ':'}`)}</span>{#each keys as [cls, label], k (k)}{k ? ' · ' : ' '}<i class={cls}></i>{label}{/each}</p>{/if}
    <ol start={start + 1}>
      {#each steps as st, k (k)}
        <li id="{id}-{k}" class:flash={flash === k}>
          <div class="txt"><Prose text={`**${st.title}.** ${st.text}`} /></div>
          {#if st.scene}<VecFigure scene={st.scene} {locale} id="{id}-v{k}" />{:else if extra}{@render extra(k)}{/if}
          <table>
            <tbody>
              {#each st.rows as row, r (r)}
                <tr class:detail={row.detail}>
                  {#if row.detail}
                    <td class="f" colspan="2">{say(row.code)}</td>
                  {:else}
                    <td class="f">{#each parts(row.code, k) as part, p (p)}{#if part.to !== undefined}<button class="var {part.name ?? ''}" title="{tx.goto} {start + part.to + 1}" onclick={() => jump(part.to!)}>{part.text}</button>{:else if part.name}<span class={part.name}>{part.text}</span>{:else}{part.text}{/if}{/each}</td>
                    <td class="v">{#if row.sw}<i class="sw" style:background={shownColor(cs, row.sw)}></i>{/if}{row.value ?? ''}</td>
                  {/if}
                </tr>
              {/each}
            </tbody>
          </table>
        </li>
      {/each}
    </ol>
  {/if}
</div>

<style>
  .worked { display: flex; flex-direction: column; gap: 10px; max-width: 72ch; }
  .intro { margin: 0; }
  .none { margin: 0; color: var(--text-dim); }
  .key { margin: 0; color: var(--text-dim); font-size: 0.85rem; }
  .key .kt { color: var(--text); }
  .key i { display: inline-block; width: 0.7em; height: 0.7em; border-radius: 50%; margin: 0 4px 0 2px; vertical-align: -1px; }
  i.or { background: var(--or); } i.rose { background: var(--rose); } i.turq { background: var(--turquoise); }
  i.red { background: var(--rouge); } i.pale { background: var(--pale); } i.ciel { background: var(--ciel); }
  i.violet { background: var(--violet); } i.vert { background: var(--vert); } i.orange { background: var(--orange); } i.lime { background: var(--lime); }
  .txt :global(p) { margin: 0 0 4px; }
  figure { margin: 0; max-width: 640px; }
  svg { width: 100%; height: auto; display: block; }
  figcaption { margin-top: 4px; color: var(--text-dim); font-size: 0.85rem; }
  .frame { fill: none; stroke: var(--ciel); stroke-width: 2.5; pointer-events: none; }
  .chosen { font: 500 13px var(--font-mono); fill: var(--rouge); }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 8px 0; }
  .controls :global(.lbl) { color: var(--text-dim); font-size: 0.9rem; margin-right: 4px; }
  .controls :global(button) { font: inherit; font-size: 0.85rem; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  .controls :global(button.on) { background: var(--rouge); color: var(--encre); border-color: var(--rouge); font-weight: 700; }
  .pick { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
  .pick label { display: flex; align-items: center; gap: 6px; font-family: var(--font-mono); font-size: 0.85rem; color: var(--text-dim); }
  .pick input { width: 4.5em; background: var(--surface-2); color: var(--text); border: 1px solid var(--border); border-radius: 6px; padding: 4px 6px; font: inherit; }
  ol { margin: 0; padding: 0 0 0 1.6em; display: flex; flex-direction: column; gap: 14px; }
  li { border-radius: 8px; transition: background 0.4s, box-shadow 0.4s; }
  li.flash { background: color-mix(in srgb, var(--or) 10%, transparent); box-shadow: 0 0 0 6px color-mix(in srgb, var(--or) 10%, transparent); }
  .var { all: unset; cursor: pointer; text-decoration: underline dotted; text-underline-offset: 3px; border-radius: 3px; color: var(--ciel); }
  .var:hover, .var:focus-visible { background: color-mix(in srgb, var(--ciel) 18%, transparent); }
  td .or { color: var(--or); } td .rouge { color: var(--rouge-texte); } td .rose { color: var(--rose); } td .turquoise { color: var(--turquoise); }
  td .violet { color: var(--violet); } td .vert { color: var(--vert); } td .lime { color: var(--lime); } td .ciel { color: var(--ciel); }
  table { border-collapse: collapse; font-family: var(--font-mono); font-size: 0.82rem; width: 100%; }
  td { padding: 3px 8px; background: var(--surface-2); border-bottom: 1px solid var(--bg); vertical-align: top; }
  td.f { color: var(--text); word-break: break-word; }
  td.v { color: var(--ciel); white-space: nowrap; text-align: right; width: 1%; }
  tr.detail td { color: var(--pale); font-size: 0.76rem; padding: 0 8px 4px 20px; }
  .sw { display: inline-block; width: 0.9em; height: 0.9em; border-radius: 3px; border: 1px solid var(--border); margin-right: 6px; vertical-align: -2px; }
  @media (max-width: 800px) {
    .controls :global(button) { min-height: 44px; }
  }
  @media (max-width: 640px) {
    table, tbody, tr, td { display: block; width: auto; }
    td.v { text-align: left; border-bottom: 6px solid var(--bg); width: auto; white-space: normal; }
  }
</style>
