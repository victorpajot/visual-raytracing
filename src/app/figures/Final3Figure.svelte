<script lang="ts">
  /**
   * Étape 28, les quatre idées :
   *  - targets : ce que l'on vise, avec les mêmes samples ;
   *  - cone : la sphère vue d'un point, et des directions tirées dans son cône ;
   *  - metal : un miroir garde sa direction ;
   *  - nan : un seul sample impossible dans un pixel.
   */
  import type { Locale } from '../../steps/types';
  import { startValues } from '../../steps/types';
  import { step } from '../../steps/28-scene-finale/index';
  import { GLASS_BALL } from '../../scenes/book3';
  import { Rng } from '../../engine/rng';
  import { coneDirection, cosThetaMax, fromOnb, onb, sphereSolidAngle } from '../../engine/sampling';
  import { Vec3 } from '../../engine/vec3';
  import ImageChoice from './ImageChoice.svelte';
  import Sketch from './Sketch.svelte';
  import { add, mul, n, type V } from './rayPixel';
  import type { VecItem, VecScene } from './vecScene';
  import { tup } from './walk';

  let { locale, mode }: { locale: Locale; mode: 'targets' | 'cone' | 'metal' | 'nan' } = $props();
  const id = $props.id();
  const T = {
    fr: {
      aim: 'cibles', targets: [['aucune', 'Les rebonds suivent la surface : du bruit partout.'], ['la lampe', 'Les murs et le sol sont plus propres. Des points très clairs restent, venus du verre.'], ['la sphère', 'Seule la lumière qui passe par le verre est bien trouvée : la pièce est bruitée.'], ['les deux', 'Les points très clairs sont plus rares et moins forts, sous la sphère comme sur les murs.']],
      far: 'distance de P', cone: "Quarante {{rouge:directions}} depuis {{rose:P}}, toutes dans le cône qui touche le bord de la {{ciel:sphère}}. En vert, son rayon au bord.", sr: 'angle solide',
      metal: [['aucune', "Le grand bloc est un miroir. Les rebonds des murs suivent la surface."], ['la lampe', "La pièce est plus propre, mais pas la tache claire du plafond : elle vient du miroir, que rien ne vise."]],
      nan: 'Seize samples d’un pixel, et leur moyenne à droite. Un seul résultat impossible suffit.', what: 'le sample impossible', keep: 'le compter', drop: "l'écarter", mean: 'pixel',
    },
    en: {
      aim: 'targets', targets: [['none', 'The bounces follow the surface: noise everywhere.'], ['the lamp', 'The walls and the floor are cleaner. Very bright dots remain, coming from the glass.'], ['the sphere', 'Only the light that goes through the glass is found well: the room is noisy.'], ['both', 'The very bright dots are rarer and weaker, under the sphere as well as on the walls.']],
      far: 'distance of P', cone: 'Forty {{rouge:directions}} from {{rose:P}}, all inside the cone that touches the edge of the {{ciel:sphere}}. In green, its radius at the edge.', sr: 'solid angle',
      metal: [['none', 'The tall block is a mirror. The bounces of the walls follow the surface.'], ['the lamp', 'The room is cleaner, but not the bright patch on the ceiling: it comes from the mirror, which nothing aims at.']],
      nan: 'Sixteen samples of one pixel, and their mean on the right. A single impossible result is enough.', what: 'the impossible sample', keep: 'count it', drop: 'drop it', mean: 'pixel',
    },
  };
  const t = $derived(T[locale]);
  let far = $state(200), keep = $state(true);
  const seeds = (() => { const r = new Rng(8); return Array.from({ length: 40 }, () => [r.random(), r.random()] as const); })();
  const C: V = GLASS_BALL.center, R = GLASS_BALL.radius;
  const cone = $derived.by((): VecScene => {
    // P au sol, devant la sphère : la distance au centre règle la largeur du cône.
    const P: V = [C[0] - Math.sqrt(far * far - C[1] * C[1]), 0, C[2]], axis = Vec3.fromArray(C).sub(Vec3.fromArray(P)), cosMax = cosThetaMax(R, axis.lengthSquared()), b = onb(axis), L = Math.sqrt(far * far - R * R);
    const edge = (k: number): V => add(P, mul(tup(fromOnb(b, coneDirection(k / 32, 1, cosMax))), L));
    return {
      items: [
        { kind: 'ball', c: C, r: R, cls: 'ciel' },
        ...seeds.map(([r1, r2]): VecItem => ({ kind: 'vec', a: P, b: add(P, mul(tup(fromOnb(b, coneDirection(r1, r2, cosMax))), L)), cls: 'red', tip: false })),
        ...Array.from({ length: 32 }, (_, k): VecItem => ({ kind: 'vec', a: edge(k), b: edge(k + 1), cls: 'orange', tip: false })),
        ...[0, 8, 16, 24].map((k): VecItem => ({ kind: 'vec', a: P, b: edge(k), cls: 'orange', tip: false })),
        { kind: 'vec', a: C, b: edge(8), cls: 'vert', tip: false, thick: true },
        { kind: 'dot', p: P, cls: 'rose', label: 'P' },
      ],
      fit: [[C[0] - 390, 0, C[2] - R], [C[0] + R, 2 * R, C[2] + R], [C[0] + R, 0, C[2] - R], [C[0] - 390, 0, C[2] + R]], home: { yaw: 0.25, pitch: 0.2 },
      legend: [['orange', `cos_max = ${n(cosMax)}`], ['orange', `${t.sr} = ${n(sphereSolidAngle(cosMax))} sr`]],
    };
  });
  const VALUES = [0.2, 0.35, 0, 0.5, 0.1, 0.3, 0.45, 0.25, 0, NaN, 0.4, 0.15, 0.3, 0.2, 0.55, 0.35];
  const kept = $derived(keep ? VALUES : VALUES.filter((x) => x === x));
  const mean = $derived(kept.reduce((a, b) => a + b, 0) / kept.length);
  const grey = (x: number) => { const g = x === x ? Math.round(255 * Math.sqrt(x)) : 0; return `rgb(${g},${g},${g})`; };
  const scene = (v: object) => step.scene({ ...startValues(step), width: 240, spp: 200, ...v });
</script>

{#if mode === 'targets'}
  <ImageChoice {locale} label={t.aim} start={3} options={(['none', 'lamp', 'ball', 'both'] as const).map((k, q) => ({ name: t.targets[q][0], say: t.targets[q][1], scene: scene({ content: 'glass', aim: k }) }))} />
{:else if mode === 'cone'}
  <Sketch space={{ scene: cone, locale, id }} caption={t.cone} max={420}>
    {#snippet controls()}<label><span class="lbl">{t.far}</span><input type="range" min="100" max="380" step="1" bind:value={far} /><span class="val">{far}</span></label>{/snippet}
  </Sketch>
{:else if mode === 'metal'}
  <ImageChoice {locale} label={t.aim} start={1} options={(['none', 'lamp'] as const).map((k, q) => ({ name: t.metal[q][0], say: t.metal[q][1], scene: scene({ content: 'metal', aim: k }) }))} />
{:else}
  <Sketch height={235} caption={t.nan}>
    {#each VALUES as x, k (k)}
      {@const cx = 40 + (k % 4) * 76}
      {@const cy = 16 + Math.floor(k / 4) * 50}
      <rect x={cx} y={cy} width="68" height="42" style:fill={x === x ? grey(x) : 'none'} class={x === x ? 'dim' : 'rouge'} opacity={x !== x && !keep ? 0.35 : 1} />
      {#if x !== x}<text class="code rouge" x={cx + 34} y={cy + 28} text-anchor="middle" opacity={keep ? 1 : 0.35}>NaN</text>{/if}
    {/each}
    <line class="pale" x1="356" y1="112" x2="410" y2="112" /><polygon class="fill pale" points="420,112 408,106 408,118" />
    <rect class="dim" x="440" y="52" width="120" height="120" style:fill={grey(mean)} />
    <text class="code" x="500" y="200" text-anchor="middle">{t.mean} = {mean === mean ? n(mean) : 'NaN'}</text>
    {#snippet controls()}<span class="lbl">{t.what}{locale === 'fr' ? ' :' : ':'}</span><button class:on={keep} onclick={() => (keep = true)}>{t.keep}</button><button class:on={!keep} onclick={() => (keep = false)}>{t.drop}</button>{/snippet}
  </Sketch>
{/if}
