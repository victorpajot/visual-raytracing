<script lang="ts">
  /**
   * Une sphère vue de profil et trois rayons partis de l'œil : l'un la rate, l'autre la frôle,
   * le dernier la traverse (il entre, il ressort). Le signe du discriminant sous chaque cas.
   * À l'échelle du livre : la sphère à 1 unité devant l'œil (rayon 0,5), le capteur à 4.
   */
  import type { Locale } from '../../steps/types';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: {
      eye: 'œil', sensor: 'capteur', sphere: 'sphère', miss: 'rate', graze: 'frôle', hit: 'touche',
      disc: ['discriminant < 0', 'discriminant = 0', 'discriminant > 0'], inOut: ['entre', 'ressort'],
      caption: "Trois rayons partis de l'œil, vus de profil. Pour chacun, l'équation dit s'il y a un point du rayon à la distance r du centre : aucun, un seul, ou deux.",
    },
    en: {
      eye: 'eye', sensor: 'sensor', sphere: 'sphere', miss: 'misses', graze: 'grazes', hit: 'hits',
      disc: ['discriminant < 0', 'discriminant = 0', 'discriminant > 0'], inOut: ['in', 'out'],
      caption: 'Three rays leaving the eye, seen from the side. For each one, the equation says whether a point of the ray lies at distance r from the centre: none, one, or two.',
    },
  };
  const tx = $derived(L[locale]);

  // 1 unité de scène = S px ; l'œil à gauche, z vers la droite, y vers le haut.
  const S = 64;
  const O = { x: 48, y: 232 };
  const C = { x: O.x + 1 * S, y: O.y };
  const R = 0.5 * S;
  const SX = O.x + 4 * S;
  // Trois rayons : au-dessus (rate), tangent (frôle), par le centre (touche). Pente = y/z.
  const slopes = [0.95, Math.tan(Math.asin(0.5)), 0];
  const at = (slope: number, z: number) => ({ x: O.x + z * S, y: O.y - slope * z * S });
  const FAR = 9.5;
  // Point de tangence : à distance 1 de l'œil le long du rayon tangent (cos 30° = 0.866 → z = 0.75, y = 0.433).
  const T = at(slopes[1], 0.75);
  const hits = [at(0, 0.5), at(0, 1.5)];
</script>

<figure>
  <svg viewBox="0 0 640 300" role="img" aria-label={tx.caption}>
    <line class="axis" x1="0" y1={O.y} x2="640" y2={O.y} />

    <!-- Le capteur, à 4 unités : la sphère est bien plus près -->
    <line class="sensor" x1={SX} y1={O.y - 3.4 * S} x2={SX} y2={O.y + 0.7 * S} />
    <text class="label ciel" x={SX + 8} y={O.y + 0.7 * S - 4}>{tx.sensor}</text>

    <!-- Les trois rayons -->
    {#each slopes as s, k (k)}
      {@const f = at(s, FAR)}
      <line class="ray" x1={O.x} y1={O.y} x2={f.x} y2={f.y} />
    {/each}

    <!-- La sphère -->
    <circle class="sphere" cx={C.x} cy={C.y} r={R} />
    <line class="radius" x1={C.x} y1={C.y} x2={C.x + R * Math.cos(0.9)} y2={C.y + R * Math.sin(0.9)} />
    <text class="dim" x={C.x + R * 0.5 * Math.cos(0.9) + 9} y={C.y + R * 0.5 * Math.sin(0.9) + 2}>r</text>
    <text class="label" x={C.x} y={C.y + R + 18} text-anchor="middle">{tx.sphere}</text>

    <!-- Les points de contact : « entre » à gauche de la sphère, « ressort » à droite -->
    <circle class="pt" cx={T.x} cy={T.y} r="5" />
    {#each hits as h, k (k)}
      <circle class="pt" cx={h.x} cy={h.y} r="5" />
      <text class="dim" x={h.x + (k ? 9 : -9)} y={h.y - 9} text-anchor={k ? 'start' : 'end'}>{tx.inOut[k]}</text>
    {/each}

    <!-- L'œil -->
    <circle class="eye" cx={O.x} cy={O.y} r="6" />
    <text class="label or" x={O.x} y={O.y + 24} text-anchor="middle">{tx.eye}</text>

    <!-- Verdicts : au-dessus à gauche du rayon qui rate, sous ceux qui frôlent et qui touchent -->
    {#each [[tx.miss, 2.2, -8, -6, 'end'], [tx.graze, 2.4, 8, 16, 'start'], [tx.hit, 2.4, 8, 18, 'start']] as [word, z, dx, dy, anchor], k (k)}
      {@const p = at(slopes[k], Number(z))}
      <text class="verdict" x={p.x + Number(dx)} y={p.y + Number(dy)} text-anchor={String(anchor)}>{word}</text>
      <text class="dim" x={p.x + Number(dx)} y={p.y + Number(dy) + 15} text-anchor={String(anchor)}>{tx.disc[k]}</text>
    {/each}
  </svg>
  <figcaption>{tx.caption}</figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 640px; }
  svg { width: 100%; height: auto; display: block; }
  .axis { stroke: var(--border); stroke-dasharray: 4 6; }
  .ray { stroke: var(--rouge); stroke-width: 1.8; }
  .sensor { stroke: var(--ciel); stroke-width: 5; stroke-linecap: round; }
  .sphere { fill: color-mix(in srgb, var(--texte) 10%, transparent); stroke: var(--texte); stroke-width: 2; }
  .radius { stroke: var(--text-dim); stroke-dasharray: 3 3; }
  .pt { fill: var(--rouge); stroke: var(--encre); stroke-width: 1.5; }
  .eye { fill: var(--or); }
  text { font-family: var(--font); font-size: 12px; fill: var(--text); }
  .label { font-size: 13px; font-weight: 700; }
  .verdict { font-size: 14px; font-weight: 700; fill: var(--rouge-texte); }
  .ciel { fill: var(--ciel); }
  .or { fill: var(--or); }
  .dim { fill: var(--text-dim); font-size: 11px; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
</style>
