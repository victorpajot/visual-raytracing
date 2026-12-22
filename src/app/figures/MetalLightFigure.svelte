<script lang="ts">
  /**
   * Étape 8, idée 1 : ce que fait la LUMIÈRE (pas encore le rayon du moteur) sous deux surfaces, vues en
   * coupe. À gauche une matière mate : la lumière entre, se réfracte, est déviée de grain en grain, puis
   * ressort ailleurs et dans une direction quelconque, ou finit absorbée. À droite un métal : elle est
   * renvoyée dès la surface, et le peu qui passe est absorbé aussitôt. Schéma, profondeurs non à l'échelle.
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import Tspans from './Tspans.svelte';
  import type { Locale } from '../../steps/types';
  import { Rng, sampleSeed } from '../../engine/rng';

  let { locale }: { locale: Locale } = $props();

  const L = {
    fr: {
      redraw: 'Autres trajets',
      matte: 'matière mate',
      metal: 'métal',
      light: 'lumière',
      out: '{{orange:reflet}}',
      grains: 'grains de matière',
      electrons: 'électrons libres',
      absorbed: '✕ absorbée',
      caption:
        "Vue en coupe, très agrandie, profondeurs non à l'échelle. À gauche, six trajets de la lumière sous la surface : elle {{orange:ressort}} dans tous les sens, ou finit absorbée (✕). À droite, un seul {{orange:reflet}}.",
    },
    en: {
      redraw: 'Other paths',
      matte: 'matte material',
      metal: 'metal',
      light: 'light',
      out: '{{orange:reflection}}',
      grains: 'grains of matter',
      electrons: 'free electrons',
      absorbed: '✕ absorbed',
      caption:
        'Cross-section, hugely magnified, depths not to scale. On the left, six paths of light below the surface: it {{orange:comes back out}} in every direction, or ends up absorbed (✕). On the right, a single {{orange:reflection}}.',
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  // Repère de chaque panneau : origine au point d'entrée, y vers le haut ; la surface est à y = 0.
  const YP = 140, DEPTH = 105, HALF = 150, CX = [160, 480];
  const INCIDENCE = (40 * Math.PI) / 180;
  const IOR = 1.5;
  const PATHS = 6, STEP = 26, MAX_GRAINS = 8, OUT = 78;

  type Pt = { x: number; y: number };
  type Path = { inside: Pt[]; out: Pt | null };

  /** Un trajet sous la surface : réfraction à l'entrée, une déviation au hasard par grain, réfraction à la sortie. */
  function walk(rng: Rng): Path {
    const entry = Math.asin(Math.sin(INCIDENCE) / IOR);
    let p: Pt = { x: 0, y: 0 };
    let d: Pt = { x: Math.sin(entry), y: -Math.cos(entry) };
    const inside: Pt[] = [p];
    for (let k = 0; k < MAX_GRAINS; k++) {
      const s = STEP * (0.6 + rng.random());
      const q = { x: p.x + s * d.x, y: p.y + s * d.y };
      if (q.y >= 0) {
        const exit = { x: p.x + (-p.y / d.y) * d.x, y: 0 };
        inside.push(exit);
        const sin = d.x * IOR;
        if (Math.abs(sin) < 0.97) {
          return { inside, out: { x: exit.x + OUT * sin, y: OUT * Math.sqrt(1 - sin * sin) } };
        }
        // Trop rasant : réflexion totale, la lumière replonge.
        p = exit;
        d = { x: d.x, y: -d.y };
        continue;
      }
      inside.push(q);
      p = q;
      const a = 2 * Math.PI * rng.random();
      d = { x: Math.cos(a), y: Math.sin(a) };
    }
    return { inside, out: null };
  }
  const fits = (path: Path) =>
    path.inside.every((p) => Math.abs(p.x) < HALF - 12 && p.y > -DEPTH + 24) && (!path.out || Math.abs(path.out.x) < HALF);

  let draw = $state(0);
  /** Six trajets qui tiennent dans le cadre ; un ou deux finissent absorbés, les autres ressortent. */
  const paths = $derived.by(() => {
    const out: Path[] = [], absorbed: Path[] = [];
    for (let k = 0; k < 4000 && out.length + absorbed.length < PATHS; k++) {
      const path = walk(new Rng(sampleSeed(88, draw, k)));
      if (!fits(path)) continue;
      if (path.out && out.length < PATHS - 1) out.push(path);
      else if (!path.out && absorbed.length < 1) absorbed.push(path);
    }
    return [...out, ...absorbed];
  });

  /** Points de fond (grains ou électrons) : une grille secouée, fixe. */
  function dots(seed: number, dx: number, dy: number): Pt[] {
    const rng = new Rng(sampleSeed(seed, 0, 0));
    const pts: Pt[] = [];
    for (let y = -10; y > -DEPTH + 22; y -= dy)
      for (let x = -HALF + 10; x < HALF - 6; x += dx) pts.push({ x: x + 8 * rng.random() - 4, y: y - 6 * rng.random() });
    return pts;
  }
  const background = dots(1, 27, 20);
  /** Un grain à chaque déviation, plus ceux du fond qui ne les chevauchent pas : la lumière tourne SUR un grain. */
  const grains = $derived.by(() => {
    const hit = paths.flatMap((path) => path.inside.filter((p) => p.y < 0));
    return [...hit, ...background.filter((g) => hit.every((p) => Math.hypot(p.x - g.x, p.y - g.y) > 13))];
  });
  const electrons = dots(2, 18, 13);

  const poly = (cx: number, pts: Pt[]) => pts.map((p) => `${(cx + p.x).toFixed(1)},${(YP - p.y).toFixed(1)}`).join(' ');
  const inStart = { x: -130 * Math.sin(INCIDENCE), y: 130 * Math.cos(INCIDENCE) };
  const uid = 'mlf';
</script>

<figure>
  <svg viewBox="0 0 640 256" role="img" aria-label={plainText(tx.caption)}>
    <defs>
      <marker id="{uid}-in" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--texte)" /></marker>
      <marker id="{uid}-out" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--orange)" /></marker>
    </defs>

    {#each CX as cx, panel (panel)}
      <text class="title" x={cx} y="20" text-anchor="middle">{panel === 0 ? tx.matte : tx.metal}</text>
      <rect class="matter" class:metal={panel === 1} x={cx - HALF} y={YP} width={2 * HALF} height={DEPTH} />
      {#each panel === 0 ? grains : electrons as g, k (k)}
        <circle class={panel === 0 ? 'grain' : 'electron'} cx={cx + g.x} cy={YP - g.y} r={panel === 0 ? 4 : 1.8} />
      {/each}
      <line class="surface" x1={cx - HALF} y1={YP} x2={cx + HALF} y2={YP} />

      {#if panel === 0}
        {#each paths as path, k (k)}
          {@const last = path.inside[path.inside.length - 1]}
          <polyline class="inside" points={poly(cx, path.inside)} />
          {#if path.out}
            <line class="out thin" x1={cx + last.x} y1={YP} x2={cx + path.out.x} y2={YP - path.out.y} marker-end="url(#{uid}-out)" />
          {:else}
            <text class="cross" x={cx + last.x} y={YP - last.y + 5} text-anchor="middle">✕</text>
          {/if}
        {/each}
      {:else}
        <line class="out" x1={cx} y1={YP} x2={cx - inStart.x} y2={YP - inStart.y} marker-end="url(#{uid}-out)" />
        <text class="label" x={cx + HALF - 4} y={YP - 46} text-anchor="end"><Tspans text={tx.out} /></text>
        <line class="lost" x1={cx} y1={YP} x2={cx + 5} y2={YP + 11} />
        <text class="note" x={cx + 12} y={YP + 21}>{tx.absorbed}</text>
      {/if}

      <line class="in" x1={cx + inStart.x} y1={YP - inStart.y} x2={cx} y2={YP} marker-end="url(#{uid}-in)" />
      <text class="label" x={cx + inStart.x - 6} y={YP - inStart.y + 22} text-anchor="end">{tx.light}</text>
      <text class="note" x={cx - HALF + 8} y={YP + DEPTH - 6}>{panel === 0 ? tx.grains : tx.electrons}</text>
    {/each}
  </svg>
  <div class="controls">
    <button onclick={() => (draw = draw + 1)}>🎲 {tx.redraw}</button>
  </div>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 72ch; }
  svg { width: 100%; max-width: 640px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; user-select: none; }
  .matter { fill: color-mix(in srgb, var(--texte) 8%, transparent); }
  .matter.metal { fill: color-mix(in srgb, var(--ciel) 12%, transparent); }
  .surface { stroke: var(--texte); stroke-width: 2; }
  .grain { fill: var(--pale); opacity: 0.45; }
  .electron { fill: var(--sourd); opacity: 0.6; }
  .inside { fill: none; stroke: var(--orange); stroke-width: 1.3; stroke-linejoin: round; opacity: 0.7; }
  .out { stroke: var(--orange); stroke-width: 3; }
  .out.thin { stroke-width: 1.8; }
  .in { stroke: var(--texte); stroke-width: 3; }
  .lost { stroke: var(--texte); stroke-width: 2; opacity: 0.7; }
  text { font-family: var(--font); font-size: 12px; fill: var(--texte); }
  .title { font-size: 12.5px; fill: var(--sourd); }
  .label { font-family: var(--font-mono); font-weight: 600; }
  .note { font-size: 11px; fill: var(--texte); paint-order: stroke; stroke: var(--surface); stroke-width: 4px; }
  .cross { font-size: 14px; font-weight: 700; paint-order: stroke; stroke: var(--surface); stroke-width: 3px; }
  .controls { display: flex; margin-top: 8px; }
  button { font: inherit; font-size: 0.85rem; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    button { min-height: 44px; }
    text, .title, .cross { font-size: 15px; }
    .label { font-size: 14px; }
    .note { font-size: 14px; }
  }
</style>
