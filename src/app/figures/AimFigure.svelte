<script lang="ts">
  /**
   * Étape 26, les quatre idées :
   *  - rays : quarante rebonds au hasard, ou vers la lampe ;
   *  - density : la distance, l'inclinaison et la surface, vues en coupe ;
   *  - noise : la même pièce avec dix samples ;
   *  - missing : beaucoup de samples, et ce que la lampe seule ne donne pas.
   */
  import type { Locale } from '../../steps/types';
  import { startValues } from '../../steps/types';
  import { step } from '../../steps/26-viser-lampe/index';
  import { Rng } from '../../engine/rng';
  import { cosineDirection } from '../../engine/sampling';
  import ImageChoice from './ImageChoice.svelte';
  import Sketch from './Sketch.svelte';
  import { add, mul, n, type V } from './rayPixel';
  import { roomItems, ROOM_FIT, ROOM_HOME } from './room';
  import type { VecItem, VecScene } from './vecScene';

  let { locale, mode }: { locale: Locale; mode: 'rays' | 'density' | 'noise' | 'missing' } = $props();
  const id = $props.id();
  const T = {
    fr: {
      x: 'place de P', draw: 'rebonds', lamp: 'lampe', d: ['selon le cosinus', 'vers la lampe'], hits: (k: number) => `${k} rebonds sur 1000 touchent la lampe`,
      rays: "Quarante {{rouge:rebonds}} depuis {{rose:P}}, dans la pièce vide. En pâle, ceux qui manquent la {{or:lampe}}.",
      density: "La pièce en coupe. Éloigne {{rose:P}} ou réduis la {{or:lampe}} : elle occupe moins de directions, donc la {{orange:densité}} de chacune monte et chaque {{rouge:rayon}} compte moins.",
      noise: ['10 samples. La plupart des pixels ne trouvent pas la lampe.', '10 samples aussi. Chaque pixel la vise, le grain qui reste vient surtout des ombres.'],
      missing: ["1000 samples, tous les chemins. Le plafond est éclairé par les murs et les blocs.", "1000 samples, tous vers la lampe. Le plafond est noir et les ombres sont trop sombres : la lumière qui passe d'un mur à l'autre manque."],
    },
    en: {
      x: 'place of P', draw: 'bounces', lamp: 'lamp', d: ['following the cosine', 'to the lamp'], hits: (k: number) => `${k} bounces in 1000 hit the lamp`,
      rays: 'Forty {{rouge:bounces}} from {{rose:P}}, in the empty room. The pale ones miss the {{or:lamp}}.',
      density: 'The room in cross-section. Move {{rose:P}} away or shrink the {{or:lamp}}: it covers fewer directions, so the {{orange:density}} of each one goes up and each {{rouge:ray}} counts less.',
      noise: ['10 samples. Most pixels do not find the lamp.', '10 samples too. Every pixel aims at it, and the remaining grain comes mostly from the shadows.'],
      missing: ['1000 samples, all the paths. The ceiling is lit by the walls and the blocks.', '1000 samples, all to the lamp. The ceiling is black and the shadows are too dark: the light that goes from one wall to another is missing.'],
    },
  };
  const t = $derived(T[locale]);
  let px = $state(180), kind = $state<0 | 1>(1), size = $state(1);
  const S = 555, seeds = (() => { const r = new Rng(3); return Array.from({ length: 1000 }, () => [r.random(), r.random()] as const); })();
  /** Le bout du rebond dans la pièce vide, et s'il touche la lampe. */
  function cast(P: V, [r1, r2]: readonly [number, number]): { end: V; hit: boolean } {
    if (kind) return { end: [343 - 130 * r1, 554, 332 - 105 * r2], hit: true };
    const c = cosineDirection(r1, r2), d: V = [c.x, c.z, c.y], k = Math.min(...d.map((q, a) => (q > 0 ? (S - P[a]) / q : q < 0 ? -P[a] / q : Infinity))), end = add(P, mul(d, k));
    return { end, hit: end[1] > 554 && Math.abs(end[0] - 278) < 65 && Math.abs(end[2] - 279.5) < 52.5 };
  }
  const rays = $derived.by((): VecScene => {
    const P: V = [px, 0, 279.5], all = seeds.map((s) => cast(P, s)), hits = all.filter((r) => r.hit).length;
    return {
      items: [...roomItems(), ...all.slice(0, 40).map((r): VecItem => ({ kind: 'vec', a: P, b: r.end, cls: r.hit ? 'red' : 'pale', tip: false })), { kind: 'dot', p: P, cls: 'rose', label: 'P' }],
      fit: ROOM_FIT, home: ROOM_HOME, legend: [['red', t.hits(hits)]],
    };
  });
  // La coupe : la lampe à l'horizontale, P au sol.
  const X = (x: number) => 150 + x * 0.42, Y = (y: number) => 250 - y * 0.4;
  const W = $derived(65 * size), dx = $derived(278 - px), d2 = $derived(dx * dx + 554 * 554), cos = $derived(554 / Math.sqrt(d2)), area = $derived(130 * 105 * size * size), pdf = $derived(d2 / (cos * area));
  const scene = (v: object) => step.scene({ ...startValues(step), width: 240, sides: 'one', ...v });
  const kinds = ['cosine', 'lights'] as const;
</script>

{#snippet place(min: number)}<label><span class="lbl">{t.x}</span><input type="range" {min} max="540" step="1" bind:value={px} /></label>{/snippet}

{#if mode === 'rays'}
  <Sketch space={{ scene: rays, locale, id }} caption={t.rays} max={420}>
    {#snippet controls()}{@render place(20)}<span class="lbl">{t.draw}{locale === 'fr' ? ' :' : ':'}</span>{#each t.d as name, k (k)}<button class:on={kind === k} onclick={() => (kind = k as 0 | 1)}>{name}</button>{/each}{/snippet}
  </Sketch>
{:else if mode === 'density'}
  <Sketch height={275} caption={t.density}>
    <rect class="dim" x={X(0)} y={Y(S)} width={X(S) - X(0)} height={Y(0) - Y(S)} fill="none" />
    <polygon class="fill rouge" opacity="0.25" points="{X(px)},{Y(0)} {X(278 - W)},{Y(554)} {X(278 + W)},{Y(554)}" />
    <line class="rouge" x1={X(px)} y1={Y(0)} x2={X(278)} y2={Y(554)} />
    <line class="or thick" x1={X(278 - W)} y1={Y(554)} x2={X(278 + W)} y2={Y(554)} />
    <line class="pale dash" x1={X(278)} y1={Y(554)} x2={X(278)} y2={Y(330)} />
    <circle class="fill rose" cx={X(px)} cy={Y(0)} r="5" /><text class="code rose" x={X(px)} y={Y(0) + 21} text-anchor="middle">P</text>
    <text class="code" x="400" y="60">distance = {n(Math.sqrt(d2))}</text>
    <text class="code" x="400" y="90">cos_lamp = {n(cos)}</text>
    <text class="code or" x="400" y="120">area = {n(area)}</text>
    <text class="code orange" x="400" y="150">pdf_value = {n(pdf)}</text>
    {#snippet controls()}{@render place(20)}<span class="lbl">{t.lamp}{locale === 'fr' ? ' :' : ':'}</span>{#each [0.5, 1, 2] as s (s)}<button class:on={size === s} onclick={() => (size = s)}>× {s}</button>{/each}{/snippet}
  </Sketch>
{:else}
  <ImageChoice {locale} label={t.draw} start={1} options={kinds.map((k, q) => ({ name: t.d[q], say: mode === 'noise' ? t.noise[q] : t.missing[q], scene: scene({ draw: k, spp: mode === 'noise' ? 10 : 1000 }) }))} />
{/if}
