<script lang="ts">
  /**
   * La focale, vue de profil : dans un vrai appareil le capteur est derrière le trou, à la distance
   * focale, et l'image s'y forme à l'envers. Un moteur de rendu 3D pose le capteur devant l'œil, à la même
   * distance : mêmes rayons, même angle de vue, image à l'endroit.
   */
  import type { Locale } from '../../steps/types';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: {
      eye: 'œil (le trou)', real: 'capteur réel', realSub: 'derrière, image à l’envers', book: 'capteur d’un moteur de rendu 3D', bookSub: 'devant, image à l’endroit',
      focal: 'focale', focal2: 'la même focale', scene: 'la scène',
      caption: "Même focale des deux côtés du trou : le capteur d'un moteur de rendu 3D est le capteur réel, prolongé devant l'œil. Même angle de vue, image à l'endroit.",
    },
    en: {
      eye: 'eye (the pinhole)', real: 'real sensor', realSub: 'behind, image upside down', book: 'sensor of a 3D render engine', bookSub: 'in front, image upright',
      focal: 'focal length', focal2: 'the same focal length', scene: 'the scene',
      caption: 'The same focal length on both sides of the pinhole: the sensor of a 3D render engine is the real sensor, carried in front of the eye. Same angle of view, upright image.',
    },
  };
  const tx = $derived(L[locale]);

  // Géométrie : trou O, focale F px, capteurs verticaux en O.x − F (réel) et O.x + F (moteur), personnage à droite.
  const O = { x: 300, y: 160 }, F = 90, H = 70;
  const obj = { x: 640, top: 70, base: 210 };
  const at = (from: { x: number; y: number }, x: number) => O.y + ((from.y - O.y) * (x - O.x)) / (from.x - O.x);
  const tip = { x: obj.x, y: obj.top }, base = { x: obj.x, y: obj.base };
  const RX = O.x - F, BX = O.x + F, END = RX - 60;
  const realTip = at(tip, RX), realBase = at(base, RX), bookTip = at(tip, BX), bookBase = at(base, BX);
</script>

<figure>
  <svg viewBox="0 0 720 320" role="img" aria-label={tx.caption}>
    <!-- Silhouette de personnage : pieds en (x, feet), tête vers feet + h (h < 0 : debout, h > 0 : à l'envers). -->
    {#snippet person(x: number, feet: number, h: number, cls: string)}
      <g class="person {cls}" transform="translate({x} {feet}) scale({Math.abs(h)} {h})">
        <circle cx="0" cy="0.87" r="0.12" />
        <path d="M0,0.74 V0.38 M-0.26,0.5 L0,0.7 L0.26,0.5 M-0.2,0 L0,0.38 L0.2,0" />
      </g>
    {/snippet}

    <!-- Axe -->
    <line class="axis" x1={END} y1={O.y} x2="700" y2={O.y} />

    <!-- Un personnage debout dans la scène -->
    {@render person(obj.x, obj.base, obj.top - obj.base, 'obj')}
    <text class="dim" x={obj.x} y={obj.base + 22} text-anchor="middle">{tx.scene}</text>

    <!-- Deux rayons : de la pointe et du pied de l'objet, à travers le trou, jusque derrière -->
    <line class="ray" x1={tip.x} y1={tip.y} x2={END} y2={at(tip, END)} />
    <line class="ray" x1={base.x} y1={base.y} x2={END} y2={at(base, END)} />

    <!-- Capteur réel, derrière le trou : l'image y est à l'envers -->
    <line class="sensor" x1={RX} y1={O.y - H} x2={RX} y2={O.y + H} />
    {@render person(RX - 16, realBase, realTip - realBase, 'img')}
    <!-- Étiquettes de part et d'autre du trou (pas centrées) : elles ne se chevauchent pas sur téléphone, où le texte est agrandi. -->
    <text class="label ciel" x={RX - 8} y={O.y - H - 22} text-anchor="end">{tx.real}</text>
    <text class="dim" x={RX - 8} y={O.y - H - 8} text-anchor="end">{tx.realSub}</text>

    <!-- Capteur d'un moteur de rendu 3D, devant le trou : l'image y est à l'endroit -->
    <line class="sensor" x1={BX} y1={O.y - H} x2={BX} y2={O.y + H} />
    {@render person(BX + 16, bookBase, bookTip - bookBase, 'img')}
    <text class="label ciel" x={BX + 8} y={O.y - H - 22}>{tx.book}</text>
    <text class="dim" x={BX + 8} y={O.y - H - 8}>{tx.bookSub}</text>

    <!-- Le trou / l'œil -->
    <circle class="eye" cx={O.x} cy={O.y} r="6" />
    <text class="label or" x={O.x} y={O.y + 26} text-anchor="middle">{tx.eye}</text>

    <!-- Les deux focales, égales -->
    <line class="bracket" x1={RX} y1={O.y + H + 14} x2={O.x} y2={O.y + H + 14} />
    <line class="bracket" x1={O.x} y1={O.y + H + 14} x2={BX} y2={O.y + H + 14} />
    {#each [RX, O.x, BX] as x (x)}<line class="bracket" x1={x} y1={O.y + H + 8} x2={x} y2={O.y + H + 20} />{/each}
    <text class="dim" x={(RX + O.x) / 2} y={O.y + H + 34} text-anchor="middle">{tx.focal}</text>
    <text class="dim" x={(O.x + BX) / 2} y={O.y + H + 34} text-anchor="middle">{tx.focal2}</text>
  </svg>
  <figcaption>{tx.caption}</figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 720px; }
  svg { width: 100%; height: auto; display: block; }
  .axis { stroke: var(--border); stroke-dasharray: 4 6; }
  .ray { stroke: var(--rouge); stroke-width: 1.6; opacity: 0.9; }
  .sensor { stroke: var(--ciel); stroke-width: 5; stroke-linecap: round; }
  .person circle { fill: var(--text); }
  .person path { fill: none; stroke: var(--text); stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
  .person.obj path { stroke-width: 3.5; }
  .person.img path { stroke-width: 2.5; }
  .eye { fill: var(--or); }
  .bracket { stroke: var(--text-dim); }
  text { font-family: var(--font); font-size: 12px; fill: var(--text); }
  .label { font-size: 13px; font-weight: 700; }
  .ciel { fill: var(--ciel); }
  .or { fill: var(--or); }
  .dim { fill: var(--text-dim); font-size: 11px; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  /* Téléphone : le schéma est réduit de moitié, les étiquettes grossissent pour rester lisibles (Victor, PR 55). */
  @media (max-width: 800px) {
    text { font-size: 17px; }
    .label { font-size: 18px; }
    .dim { font-size: 15px; }
  }
</style>
