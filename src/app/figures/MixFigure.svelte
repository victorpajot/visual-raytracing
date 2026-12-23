<script lang="ts">
  /**
   * Étape 27, les quatre idées :
   *  - split : les rebonds se partagent entre la lampe et la surface ;
   *  - sum : les deux densités et leur mélange, selon l'angle ;
   *  - three : les trois façons de tirer, avec les mêmes samples ;
   *  - share : la part envoyée vers la lampe.
   */
  import type { Locale } from '../../steps/types';
  import { startValues } from '../../steps/types';
  import { step } from '../../steps/27-melange/index';
  import { Rng } from '../../engine/rng';
  import { cosineDirection } from '../../engine/sampling';
  import ImageChoice from './ImageChoice.svelte';
  import Sketch from './Sketch.svelte';
  import { add, mul, n, type V } from './rayPixel';
  import { roomItems, ROOM_FIT, ROOM_HOME } from './room';
  import type { VecItem, VecScene } from './vecScene';

  let { locale, mode }: { locale: Locale; mode: 'split' | 'sum' | 'three' | 'share' } = $props();
  const id = $props.id();
  const T = {
    fr: {
      share: 'part vers la lampe', angle: 'angle à la normale', draw: 'rebonds',
      split: 'Soixante rebonds depuis {{rose:P}}. En {{rouge:rouge}}, ceux qui visent la {{or:lampe}} ; en {{ciel:bleu}}, ceux qui suivent la surface.',
      legend: (a: number, b: number) => [`${a} vers la lampe`, `${b} selon la surface`],
      sum: "Un point du sol sous la {{or:lampe}}, dans un plan de coupe. En pâle, les deux densités ; en {{orange:orange}}, leur mélange à parts égales. L'échelle verticale est multipliée par 10 à chaque trait.",
      lampD: 'lampe', surfD: 'surface', mixD: 'mélange', weight: 'poids',
      three: [['selon le cosinus', '100 samples. Toute la lumière est là, avec beaucoup de bruit.'], ['vers la lampe', '100 samples. Image propre, mais la lumière renvoyée par les murs manque.'], ['mélange', '100 samples. Toute la lumière, et nettement moins de bruit : regarde le plafond et les ombres.']],
      shares: ['Peu de rayons vers la lampe : la lumière directe garde du grain.', 'Le partage du livre.', 'Peu de rebonds selon la surface : le grain passe dans le plafond et les ombres.'],
    },
    en: {
      share: 'share to the lamp', angle: 'angle to the normal', draw: 'bounces',
      split: 'Sixty bounces from {{rose:P}}. In {{rouge:red}}, those that aim at the {{or:lamp}}; in {{ciel:blue}}, those that follow the surface.',
      legend: (a: number, b: number) => [`${a} to the lamp`, `${b} following the surface`],
      sum: 'A point of the floor under the {{or:lamp}}, in a cross-section. The two densities are pale; in {{orange:orange}}, their mixture in equal shares. The vertical scale is multiplied by 10 at each line.',
      lampD: 'lamp', surfD: 'surface', mixD: 'mixture', weight: 'weight',
      three: [['following the cosine', '100 samples. All the light is there, with a lot of noise.'], ['to the lamp', '100 samples. A clean image, but the light sent back by the walls is missing.'], ['mixture', '100 samples. All the light, and clearly less noise: look at the ceiling and the shadows.']],
      shares: ['Few rays to the lamp: direct light keeps some grain.', 'The split of the book.', 'Few bounces following the surface: the grain moves to the ceiling and the shadows.'],
    },
  };
  const t = $derived(T[locale]);
  let share = $state(0.5), theta = $state(3);
  const seeds = (() => { const r = new Rng(3); return Array.from({ length: 60 }, () => [r.random(), r.random(), r.random()] as const); })();
  const P: V = [400, 0, 279.5];
  const split = $derived.by((): VecScene => {
    const items = seeds.map(([c, r1, r2]): VecItem => {
      if (c < share) return { kind: 'vec', a: P, b: [343 - 130 * r1, 554, 332 - 105 * r2], cls: 'red', tip: false };
      const q = cosineDirection(r1, r2);
      return { kind: 'vec', a: P, b: add(P, mul([q.x, q.z, q.y], 190)), cls: 'ciel', tip: false };
    });
    const aimed = seeds.filter(([c]) => c < share).length, l = t.legend(aimed, 60 - aimed);
    return { items: [...roomItems(), ...items, { kind: 'dot', p: P, cls: 'rose', label: 'P' }], fit: ROOM_FIT, home: ROOM_HOME, legend: [['red', l[0]], ['ciel', l[1]]] };
  });
  // La coupe : l'angle de −90° à 90° en abscisse, la densité en échelle logarithmique de 0,01 à 100.
  const X = (a: number) => 320 + a * 2.9, Y = (p: number) => 205 - 45 * (Math.log10(Math.max(0.01, p)) + 2);
  const rad = (a: number) => (a * Math.PI) / 180, EDGE = (Math.atan(65 / 554) * 180) / Math.PI;
  const surf = (a: number) => Math.cos(rad(a)) / Math.PI, lampP = (a: number) => (Math.abs(a) <= EDGE ? 554 ** 2 / (Math.cos(rad(a)) ** 3 * 130 * 105) : 0), mixP = (a: number) => 0.5 * surf(a) + 0.5 * lampP(a);
  const line = (f: (a: number) => number, from: number, to: number) => Array.from({ length: 61 }, (_, k) => from + ((to - from) * k) / 60).map((a) => `${X(a)},${Y(f(a))}`).join(' ');
  const scene = (v: object) => step.scene({ ...startValues(step), width: 240, ...v });
</script>

{#if mode === 'split'}
  <Sketch space={{ scene: split, locale, id }} caption={t.split} max={420}>
    {#snippet controls()}<label><span class="lbl">{t.share}</span><input type="range" min="0" max="1" step="0.05" bind:value={share} /><span class="val">{share.toFixed(2)}</span></label>{/snippet}
  </Sketch>
{:else if mode === 'sum'}
  <Sketch height={240} caption={t.sum}>
    {#each [0.01, 0.1, 1, 10, 100] as p (p)}<line class="dim thin" x1="60" y1={Y(p)} x2="580" y2={Y(p)} /><text class="code dim" x="52" y={Y(p) + 5} text-anchor="end">{p}</text>{/each}
    <polyline class="pale dash" points={line(surf, -88, 88)} />
    <polyline class="pale dash" points="{X(-EDGE)},{Y(0.01)} {line(lampP, -EDGE, EDGE)} {X(EDGE)},{Y(0.01)}" />
    <polyline class="orange thick" points="{line(mixP, -88, -EDGE - 0.01)} {line(mixP, -EDGE, EDGE)} {line(mixP, EDGE + 0.01, 88)}" />
    <line class="rouge" x1={X(theta)} y1={Y(0.01)} x2={X(theta)} y2={Y(100)} /><circle class="fill orange" cx={X(theta)} cy={Y(mixP(theta))} r="5" />
    <text class="code" x="70" y="43">{t.lampD} : {n(lampP(theta))}</text><text class="code" x="70" y="63">{t.surfD} : {n(surf(theta))}</text>
    <text class="code orange" x="400" y="43">{t.mixD} : {n(mixP(theta))}</text><text class="code" x="400" y="63">{t.weight} : {n(surf(theta) / mixP(theta))}</text>
    <text class="code dim" x={X(-88)} y="230" text-anchor="middle">−90°</text><text class="code dim" x={X(0)} y="230" text-anchor="middle">0°</text><text class="code dim" x={X(88)} y="230" text-anchor="middle">90°</text>
    {#snippet controls()}<label><span class="lbl">{t.angle}</span><input type="range" min="-85" max="85" step="1" bind:value={theta} /><span class="val">{theta}°</span></label>{/snippet}
  </Sketch>
{:else if mode === 'three'}
  <ImageChoice {locale} label={t.draw} start={2} options={(['cosine', 'lights', 'mixture'] as const).map((k, q) => ({ name: t.three[q][0], say: t.three[q][1], scene: scene({ draw: k, spp: 100 }) }))} />
{:else}
  <ImageChoice {locale} label={t.share} start={1} options={[0.1, 0.5, 0.9].map((s, q) => ({ name: `${100 * s} %`, say: t.shares[q], scene: scene({ share: s, spp: 32 }) }))} />
{/if}
