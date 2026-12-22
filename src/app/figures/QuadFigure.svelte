<script lang="ts">
  /**
   * Étape 17, les trois idées :
   *  - sides : le quad, son coin et ses deux côtés, dont l'angle est libre ;
   *  - plane : le rayon coupe le plan, dans le quad ou à côté ;
   *  - coords : le plan compté en côtés du quad, et le test qui garde un quad, un triangle ou un disque.
   */
  import type { Locale } from '../../steps/types';
  import { isInterior } from '../../engine/cpu/tracer';
  import { QUAD_SHAPES, type QuadShape } from '../../engine/scene';
  import Sketch from './Sketch.svelte';
  import { add, mul, n, type V } from './rayPixel';
  import type { VecScene } from './vecScene';

  let { locale, mode }: { locale: Locale; mode: 'sides' | 'plane' | 'coords' } = $props();
  const T = {
    fr: {
      sides: "Quatre coins, donnés par trois vecteurs. Les côtés opposés restent parallèles quel que soit l'angle : c'est un parallélogramme.",
      angle: 'angle entre les côtés', eye: 'œil', aim: 'visée', in: 'dans le quad', out: 'à côté du quad', plane: 'plan',
      planeCap: "En pointillé, un morceau du plan, qui continue sans fin. Le {{rouge:rayon}} le coupe en un seul {{rose:point}}, que ce soit dans le quad ou non.",
      coords: "Tout le plan, quadrillé par les deux côtés. Un seul test change d'une forme à l'autre.", shapes: { quad: 'quad', triangle: 'triangle', disk: 'disque' }, hit: 'touché', miss: 'raté',
    },
    en: {
      sides: 'Four corners, given by three vectors. Opposite sides stay parallel whatever the angle: it is a parallelogram.',
      angle: 'angle between the sides', eye: 'eye', aim: 'aim', in: 'inside the quad', out: 'beside the quad', plane: 'plane',
      planeCap: 'Dashed, a piece of the plane, which goes on forever. The {{rouge:ray}} crosses it at a single {{rose:point}}, whether inside the quad or not.',
      coords: 'The whole plane, gridded by the two sides. A single test changes from one shape to the next.', shapes: { quad: 'quad', triangle: 'triangle', disk: 'disk' }, hit: 'hit', miss: 'missed',
    },
  };
  const t = $derived(T[locale]);
  const id = $props.id();

  let angle = $state(70);
  const sides = $derived.by((): VecScene => {
    const Q: V = [0, 0, 0], u: V = [4, 0, 0], a = (angle * Math.PI) / 180, v: V = [3 * Math.cos(a), 3 * Math.sin(a), 0];
    const far = add(u, v);
    return {
      items: [
        { kind: 'poly', pts: [Q, u, far, v], cls: 'texte' },
        { kind: 'vec', a: Q, b: u, cls: 'ciel', label: 'u', at: 'mid', thick: true },
        { kind: 'vec', a: Q, b: v, cls: 'vert', label: 'v', at: 'mid', thick: true },
        { kind: 'dot', p: Q, cls: 'or', label: 'Q' }, { kind: 'dot', p: u, cls: 'texte', label: 'Q + u', r: 3 },
        { kind: 'dot', p: v, cls: 'texte', label: 'Q + v', r: 3 }, { kind: 'dot', p: far, cls: 'texte', label: 'Q + u + v', r: 3 },
      ],
      fit: [[-2, 0, 0], [6, 0, 0], [0, 3, 0], [4, 3, 0]],
      legend: [], home: { yaw: 0.35, pitch: 0.3 },
    };
  });

  let aim = $state(0.35);
  const planeScene = $derived.by((): { scene: VecScene; inside: boolean } => {
    const Q: V = [-1.5, -1, 0], u: V = [3, 0, 0], v: V = [0.6, 2, 0], eye: V = [-1, 1.2, 6];
    const alpha = -0.7 + 2.4 * aim, beta = 0.5, P = add(add(Q, mul(u, alpha)), mul(v, beta));
    const at = (a: number, b: number) => add(add(Q, mul(u, a)), mul(v, b));
    const inside = isInterior('quad', alpha, beta);
    return {
      inside,
      scene: {
        items: [
          { kind: 'poly', pts: [at(-0.9, -0.5), at(1.9, -0.5), at(1.9, 1.5), at(-0.9, 1.5)], cls: 'pale', dashed: true },
          { kind: 'poly', pts: [at(0, 0), at(1, 0), at(1, 1), at(0, 1)], cls: 'texte' },
          { kind: 'vec', a: eye, b: P, cls: 'red', thick: true },
          { kind: 'dot', p: eye, cls: 'or', label: t.eye }, { kind: 'dot', p: P, cls: inside ? 'rose' : 'pale', label: 'P' },
        ],
        fit: [eye, at(-0.9, -0.5), at(1.9, -0.5), at(1.9, 1.5), at(-0.9, 1.5)],
        legend: [[inside ? 'rose' : 'pale', `P : ${inside ? t.in : t.out}`]], home: { yaw: 0.75, pitch: 0.3 },
      },
    };
  });

  let shape = $state<QuadShape>('quad');
  let alpha = $state(0.65), beta = $state(0.55);
  const X0 = 215, Y0 = 200, U = [170, 0], VV = [45, -120];
  const X = (a: number, b: number) => X0 + a * U[0] + b * VV[0];
  const Y = (a: number, b: number) => Y0 + a * U[1] + b * VV[1];
  const pts = (l: [number, number][]) => l.map(([a, b]) => `${X(a, b)},${Y(a, b)}`).join(' ');
  const outline = $derived(
    shape === 'quad' ? pts([[0, 0], [1, 0], [1, 1], [0, 1]])
      : shape === 'triangle' ? pts([[0, 0], [1, 0], [0, 1]])
        : pts(Array.from({ length: 48 }, (_, k) => [0.5 + 0.5 * Math.cos((k * Math.PI) / 24), 0.5 + 0.5 * Math.sin((k * Math.PI) / 24)])),
  );
  const test = $derived(shape === 'quad' ? '0 ≤ alpha ≤ 1, 0 ≤ beta ≤ 1' : shape === 'triangle' ? 'alpha ≥ 0, beta ≥ 0, alpha + beta ≤ 1' : '(alpha − 0.5)² + (beta − 0.5)² ≤ 0.25');
  const inside = $derived(isInterior(shape, alpha, beta));
</script>

{#if mode === 'sides'}
  <Sketch space={{ scene: sides, locale, id }} caption={t.sides} max={420}>
    {#snippet controls()}<label><span class="lbl">{t.angle}</span><input type="range" min="30" max="150" step="5" bind:value={angle} /><span class="val">{angle}°</span></label>{/snippet}
  </Sketch>
{:else if mode === 'plane'}
  <Sketch space={{ scene: planeScene.scene, locale, id }} caption={t.planeCap} max={420}>
    {#snippet controls()}<label><span class="lbl">{t.aim}</span><input type="range" min="0" max="1" step="0.01" bind:value={aim} /></label>{/snippet}
  </Sketch>
{:else}
  <Sketch height={270} caption={t.coords}>
    {#each [-1, 0, 1, 2] as k (k)}
      <line class="dim thin ghost" x1={X(k, -0.45)} y1={Y(k, -0.45)} x2={X(k, 1.5)} y2={Y(k, 1.5)} />
      {#if k >= 0 && k < 2}<line class="dim thin ghost" x1={X(-1.2, k)} y1={Y(-1.2, k)} x2={X(2.2, k)} y2={Y(2.2, k)} />{/if}
    {/each}
    <polygon class="soft texte" points={outline} />
    <line class="ciel thick" x1={X(0, 0)} y1={Y(0, 0)} x2={X(1, 0)} y2={Y(1, 0)} /><line class="vert thick" x1={X(0, 0)} y1={Y(0, 0)} x2={X(0, 1)} y2={Y(0, 1)} />
    <line class="ciel dash" x1={X(0, beta)} y1={Y(0, beta)} x2={X(alpha, beta)} y2={Y(alpha, beta)} /><line class="vert dash" x1={X(alpha, 0)} y1={Y(alpha, 0)} x2={X(alpha, beta)} y2={Y(alpha, beta)} />
    <text class="code or" x={X(0, 0) - 14} y={Y(0, 0) + 20}>Q</text><text class="code ciel" x={X(1, 0) - 4} y={Y(1, 0) + 20}>u</text><text class="code vert" x={X(0, 1) - 20} y={Y(0, 1) - 4}>v</text>
    <circle class="fill or" cx={X0} cy={Y0} r="5" />
    <circle class="fill {inside ? 'rose' : 'dim'}" cx={X(alpha, beta)} cy={Y(alpha, beta)} r="7" />
    <text class="code {inside ? 'rose' : 'dim'}" x="16" y="26">P = Q + {n(alpha)} · u + {n(beta)} · v</text>
    <text class="code" x="16" y="256">{test}</text>
    <text class={inside ? 'rose' : 'dim'} x="624" y="256" text-anchor="end">{inside ? t.hit : t.miss}</text>
    {#snippet controls()}
      {#each QUAD_SHAPES as k (k)}<button class:on={shape === k} onclick={() => (shape = k)}>{t.shapes[k]}</button>{/each}
      <label><span class="lbl">alpha</span><input type="range" min="-1" max="2" step="0.05" bind:value={alpha} /><span class="val">{n(alpha)}</span></label>
      <label><span class="lbl">beta</span><input type="range" min="-0.4" max="1.4" step="0.05" bind:value={beta} /><span class="val">{n(beta)}</span></label>
    {/snippet}
  </Sketch>
{/if}
