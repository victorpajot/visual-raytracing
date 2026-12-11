<script lang="ts">
  /**
   * Schéma de l'étape 2, vu de profil : l'œil, le viewport découpé en pixels, et le rayon,
   * une demi-droite qui part de l'œil et passe par le centre d'une case.
   * P(t) = œil + t · direction : t = 0 à l'œil, t = 1 au centre du pixel, t > 1 au-delà.
   */
  import type { Locale } from '../../steps/types';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: {
      eye: 'œil', eyeSub: 'origine du rayon', viewport: 'capteur', pixels: 'une case = un pixel',
      center: 'centre du pixel', dir: 'direction = centre − œil', beyond: 'le rayon continue vers la scène',
      behind: 'rien derrière l’œil', focal: 'focale', axis: 'axe de visée',
      caption: "Vue de profil. Le rayon part de l'œil, passe par le centre d'une case du viewport et continue tout droit, sans fin, d'un seul côté : c'est une demi-droite. Chacun de ses points s'écrit P(t) = œil + t · direction.",
    },
    en: {
      eye: 'eye', eyeSub: 'ray origin', viewport: 'sensor', pixels: 'one cell = one pixel',
      center: 'pixel centre', dir: 'direction = centre − eye', beyond: 'the ray goes on into the scene',
      behind: 'nothing behind the eye', focal: 'focal length', axis: 'viewing axis',
      caption: "Side view. The ray leaves the eye, goes through the centre of a viewport cell and keeps going straight, endlessly, in one direction only: it is a half-line. Each of its points is written P(t) = eye + t · direction.",
    },
  };
  const tx = $derived(L[locale]);

  // Géométrie : œil E, viewport vertical en x = VX, 6 cases de CELL px, case n° J traversée.
  const E = { x: 110, y: 190 }, VX = 330, TOP = 70, CELL = 40, N = 6, J = 1;
  const C = { x: VX, y: TOP + J * CELL + CELL / 2 };
  const d = { x: C.x - E.x, y: C.y - E.y };
  const P = (t: number) => ({ x: E.x + t * d.x, y: E.y + t * d.y });
  const end = P(2.55);
  const back = P(-0.45);
  const M = P(0.4);
</script>

<figure>
  <svg viewBox="0 0 720 360" role="img" aria-label={tx.caption}>
    <defs>
      <marker id="rtp-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="var(--rouge)" />
      </marker>
    </defs>

    <!-- Axe de visée -->
    <line class="axis" x1={E.x} y1={E.y} x2="700" y2={E.y} />
    <text class="dim" x="696" y={E.y + 18} text-anchor="end">{tx.axis}</text>

    <!-- Viewport : une colonne de cases -->
    {#each Array(N) as _, k (k)}
      <rect class="cell" class:hit={k === J} x={VX - 7} y={TOP + k * CELL} width="14" height={CELL} />
    {/each}
    <text class="label vp" x={VX} y={TOP - 14} text-anchor="middle">{tx.viewport}</text>
    <text class="dim" x={VX + 16} y={TOP + N * CELL - 6}>{tx.pixels}</text>

    <!-- Focale -->
    <line class="bracket" x1={E.x} y1="330" x2={VX} y2="330" />
    <line class="bracket" x1={E.x} y1="322" x2={E.x} y2="338" />
    <line class="bracket" x1={VX} y1="322" x2={VX} y2="338" />
    <text class="dim" x={(E.x + VX) / 2} y="352" text-anchor="middle">{tx.focal}</text>

    <!-- Pas de rayon derrière l'œil -->
    <line class="behind" x1={back.x} y1={back.y} x2={E.x} y2={E.y} />
    <text class="dim small" x={back.x - 4} y={back.y + 22}>{tx.behind}</text>

    <!-- Le rayon : de l'œil au centre (t de 0 à 1), puis au-delà -->
    <line class="ray" x1={E.x} y1={E.y} x2={C.x} y2={C.y} />
    <line class="ray beyond" x1={C.x} y1={C.y} x2={end.x} y2={end.y} marker-end="url(#rtp-arrow)" />
    <text class="label dir" x={M.x} y={M.y - 12} text-anchor="middle" transform="rotate({(Math.atan2(d.y, d.x) * 180) / Math.PI} {M.x} {M.y})">{tx.dir}</text>
    <text class="dim" x={end.x - 6} y={end.y + 62} text-anchor="end">{tx.beyond}</text>

    <!-- Points P(t) -->
    {#each [0, 1, 2] as t (t)}
      {@const p = P(t)}
      <circle class="pt" class:eye={t === 0} cx={p.x} cy={p.y} r={t === 0 ? 7 : 5} />
      <text class="t" x={p.x + (t === 1 ? -54 : 10)} y={p.y + (t === 0 ? 24 : -12)}>t = {t}</text>
    {/each}

    <!-- Légendes -->
    <text class="label" x={E.x - 12} y={E.y - 14} text-anchor="end">{tx.eye}</text>
    <text class="dim small" x={E.x - 12} y={E.y + 2} text-anchor="end">{tx.eyeSub}</text>
    <text class="label" x={C.x + 22} y={C.y + 20}>{tx.center}</text>
    <text class="formula" x="440" y="280">P(t) = {tx.eye} + t · direction</text>
  </svg>
  <figcaption>{tx.caption}</figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 720px; }
  svg { width: 100%; height: auto; display: block; }
  .axis { stroke: var(--trait); stroke-dasharray: 4 6; }
  .cell { fill: color-mix(in srgb, var(--ciel) 10%, transparent); stroke: var(--ciel); stroke-width: 1.2; }
  .cell.hit { fill: var(--ciel); }
  .bracket { stroke: var(--sourd); }
  .behind { stroke: var(--pale); stroke-width: 2; stroke-dasharray: 2 6; }
  .ray { stroke: var(--rouge); stroke-width: 3; }
  .ray.beyond { stroke-dasharray: 10 6; }
  .pt { fill: var(--texte); }
  .pt.eye { fill: var(--or); }
  .label { fill: var(--texte); font: 600 15px var(--font-display); }
  .label.vp { fill: var(--ciel); }
  .dir { fill: var(--rouge); font: 500 13px var(--font-mono); }
  .dim { fill: var(--sourd); font: 13px var(--font); }
  .small { font-size: 12px; }
  .t { fill: var(--texte); font: 13px var(--font-mono); }
  .formula { fill: var(--rouge-texte); font: 600 16px var(--font-mono); }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
</style>
