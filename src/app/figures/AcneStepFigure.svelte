<script lang="ts">
  /**
   * Étape 7, cas pratique 1 : un dessin par ligne.
   *  k = 0 : la chaîne du sample sans seuil, les touches parasites en rouge ;
   *  k = 1 : la touche parasite de près (le départ sous la surface, la sortie immédiate, le seuil) ;
   *  k = 2 : les deux chaînes, sans et avec seuil, et les deux couleurs.
   * Les nombres viennent du moteur (figures/lambert.ts), le dessin de près est un agrandissement.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import { n, cssColor, type V } from './rayPixel';
  import type { AcnePair } from './lambert';
  import type { WalkCalc } from './diffuse';

  let { k, pair, locale, gamma = false }: { k: 0 | 1 | 2; pair: AcnePair; locale: Locale; gamma?: boolean } = $props();

  const L = {
    fr: {
      sphere: 'sphère', ground: 'sol', sky: 'le ciel', black: 'profondeur max', acne: 'acné', acneN: "touches d'acné",
      without: 'sans seuil', with: 'avec le seuil', eye: 'eye', surface: 'la surface, de très près',
      out: 'ressort aussitôt', tmin: 't_min = 0.001', hint: 'écart exagéré', more: (m: number) => `+ ${m}`,
      lost: 'lumière perdue',
    },
    en: {
      sphere: 'sphere', ground: 'ground', sky: 'the sky', black: 'max depth', acne: 'acne', acneN: 'acne hits',
      without: 'without threshold', with: 'with the threshold', eye: 'eye', surface: 'the surface, very close',
      out: 'comes straight back out', tmin: 't_min = 0.001', hint: 'gap exaggerated', more: (m: number) => `+ ${m}`,
      lost: 'light lost',
    },
  };
  const t = $derived(typoDeep(L[locale]));
  const show = (c: V) => cssColor(gamma ? (c.map((x) => (x > 0 ? Math.sqrt(x) : 0)) as V) : c);

  const W = 400;
  /** Une seule chaîne (k = 0) tient dans un cadre plus bas. */
  const HT = $derived(k === 0 ? 170 : k === 1 ? 236 : 270);
  /**
   * Les étapes d'une marche : l'œil, puis chaque rebond, puis la fin. Au-delà de MAX rebonds
   * (image large, profondeur max élevée), on montre les premiers et on résume le reste : six
   * pastilles restent lisibles, quinze non.
   */
  const MAX = 6;
  type Node = { what: string; t: number; acne: boolean; more?: number };
  const nodes = (w: WalkCalc): Node[] => {
    const all = w.bounces.map((b) => ({ what: b.winner === 0 ? t.sphere : t.ground, t: b.t, acne: b.acne }));
    if (all.length <= MAX) return all;
    const rest = all.slice(MAX - 1);
    return [...all.slice(0, MAX - 1), { what: '…', t: 0, acne: rest.some((d) => d.acne), more: rest.length }];
  };
  const first = $derived(pair.raw.bounces.find((b) => b.acne) ?? null);

  /** Une chaîne dessinée sur une ligne : œil → rebonds → fin, avec la couleur rapportée. */
  function layout(w: WalkCalc, y: number) {
    const ns = nodes(w);
    const x0 = 34, x1 = 300;
    const step = ns.length ? (x1 - x0) / (ns.length + 1) : x1 - x0;
    // Les étiquettes alternent sur deux hauteurs, la dernière au plus près de la chaîne : six
    // « sphère » de suite ne tiennent pas sur une ligne à la taille de texte du téléphone.
    return { ns: ns.map((d, i) => ({ ...d, x: x0 + (i + 1) * step, far: (ns.length - 1 - i) % 2 === 1 })), x0, x1, y, end: w.end, color: w.color };
  }
  const rawRow = $derived(layout(pair.raw, k === 0 ? 84 : 96));
  const fixRow = $derived(layout(pair.fixed, 200));

  // Dessin de près (k = 1) : la surface à plat, P un cheveu en dessous, la sortie à un t minuscule.
  const SY = 150, EPS = 26, PX = 170, RMIN = 40;
  /** La sortie du rebond, là où il retraverse la surface. */
  const EX = PX + (EPS * 150) / (EPS + 40);
</script>

<svg viewBox="0 0 {W} {HT}" role="img" class="step-fig" data-step={k}>
  <defs>
    <marker id="asf-or" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--orange)" /></marker>
    <marker id="asf-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--rouge)" /></marker>
    <pattern id="asf-mat" width="9" height="9" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="9" stroke="var(--trait)" stroke-width="3" />
    </pattern>
  </defs>

  {#if k === 1 && first}
    <!-- La matière, la surface, et le rebond qui ressort tout de suite -->
    <rect x="0" y={SY} width={W} height={HT - SY - 46} fill="url(#asf-mat)" opacity="0.5" />
    <line class="surface" x1="0" y1={SY} x2={W} y2={SY} />
    <text class="dim small" x="12" y={SY - 10}>{t.surface}</text>
    <text class="dim small" x={W - 10} y={SY - 10} text-anchor="end">{t.hint}</text>
    <circle class="tmin" cx={PX} cy={SY + EPS} r={RMIN} />
    <text class="code pale" x={PX - RMIN - 6} y={SY + EPS + 4} text-anchor="end">{t.tmin}</text>
    <line class="bounce" x1={PX} y1={SY + EPS} x2={PX + 150} y2={SY - 40} marker-end="url(#asf-or)" />
    <circle class="p" cx={PX} cy={SY + EPS} r="6" />
    <text class="code rose" x={PX} y={SY + EPS + 22} text-anchor="middle">P</text>
    <path class="hitmark" d="M{EX - 7},{SY - 7} L{EX + 7},{SY + 7} M{EX + 7},{SY - 7} L{EX - 7},{SY + 7}" />
    <!-- Les deux étiquettes au-dessus du rebond : la droite monte, elles ne la touchent pas. -->
    <text class="code red" x={EX + 12} y="78">t = {first.t.toExponential(3).replace('e-', 'e−')}</text>
    <text class="code red" x={EX + 12} y="96">{t.out}</text>
  {:else}
    <!-- Une ou deux chaînes : œil → rebonds → fin -->
    {#each k === 0 ? [rawRow] : [rawRow, fixRow] as row, r (r)}
      <text class="code dim" x={row.x0 - 24} y={row.y - 44}>{k === 0 ? t.without : r === 0 ? t.without : t.with}</text>
      <line class="chain" x1={row.x0} y1={row.y} x2={row.x1} y2={row.y} marker-end="url(#asf-or)" />
      <circle class="dot or" cx={row.x0} cy={row.y} r="5" />
      <text class="code or" x={row.x0} y={row.y - 12} text-anchor="middle">{t.eye}</text>
      {#each row.ns as d, i (i)}
        <circle class="dot" class:acne={d.acne} class:more={d.more} cx={d.x} cy={row.y} r="6" />
        <text class="code" class:red={d.acne && !d.more} x={d.x} y={row.y - (d.far ? 27 : 12)} text-anchor="middle">{d.what}</text>
        <!-- Une ligne sur deux plus loin : les voisins ne se chevauchent pas. -->
        <text class="code small" class:red={d.acne} class:pale={!d.acne} x={d.x} y={row.y + (d.far ? 34 : 20)} text-anchor="middle">{d.more ? t.more(d.more) : d.acne ? t.acne : `t = ${n(d.t)}`}</text>
      {/each}
      <text class="code" x={W - 8} y={row.y - 27} text-anchor="end">{row.end === 'background' ? t.sky : t.black}</text>
      <rect class="swatch" x={row.x1 + 6} y={row.y - 2} width="54" height="22" fill={show(row.color)} />
    {/each}
    {#if k === 2}
      <text class="code red" x={W - 8} y={rawRow.y + 38} text-anchor="end">{t.lost}</text>
    {/if}
  {/if}

  <rect class="legend-bg" x="0" y={HT - 26} width={W} height="26" />
  {#if k === 1 && first}
    <text class="code lg red" x="10" y={HT - 9}>t = {first.t.toExponential(3).replace('e-', 'e−')} &lt; 0.001</text>
  {:else if k === 0}
    <text class="code lg red" x="10" y={HT - 9}>{pair.acne} {t.acneN} · {pair.raw.bounces.length} {locale === 'fr' ? 'rebonds' : 'bounces'}</text>
  {:else}
    <text class="code lg red" x="10" y={HT - 9}>{pair.raw.bounces.length} → {pair.fixed.bounces.length} {locale === 'fr' ? 'rebonds' : 'bounces'}</text>
  {/if}
</svg>

<style>
  svg { width: 100%; max-width: 420px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; margin: 4px 0; user-select: none; }
  .chain { stroke: var(--orange); stroke-width: 2; }
  .surface { stroke: var(--sourd); stroke-width: 2; }
  .bounce { stroke: var(--orange); stroke-width: 2.5; }
  .tmin { fill: none; stroke: var(--pale); stroke-width: 1.5; stroke-dasharray: 5 5; }
  .hitmark { stroke: var(--rouge); stroke-width: 3; fill: none; }
  .p { fill: var(--rose); stroke: var(--encre); stroke-width: 1.5; }
  .dot { fill: var(--surface-2); stroke: var(--pale); stroke-width: 2; }
  .dot.or { fill: var(--or); stroke: var(--encre); }
  .dot.acne { fill: var(--rouge); stroke: var(--rouge); }
  .dot.more { fill: var(--surface-2); stroke: var(--sourd); }
  .swatch { stroke: var(--border); }
  .code { fill: var(--texte); font: 500 11.5px var(--font-mono); }
  .code.small { font-size: 10px; }
  .code.pale, .pale { fill: var(--pale); }
  .code.red, .red { fill: var(--rouge); }
  .code.or { fill: var(--or); }
  .code.rose { fill: var(--rose); }
  .code.dim { fill: var(--sourd); }
  .dim { fill: var(--sourd); font: 11px var(--font); }
  .dim.small { font-size: 10px; }
  .legend-bg { fill: var(--encre); }
  @media (max-width: 800px) {
    .code { font-size: 12.5px; }
    .code.lg { font-size: 12px; }
    .code.small { font-size: 11px; }
  }
</style>
