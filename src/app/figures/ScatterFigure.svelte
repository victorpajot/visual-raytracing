<script lang="ts">
  /**
   * Étape 24, les quatre idées :
   *  - angle : l'angle solide de la lampe, vue d'un point du sol ;
   *  - lobe : la densité de la surface dans chaque direction, à côté d'une densité uniforme ;
   *  - draw : deux façons de tirer, la même image ;
   *  - material : une autre surface, une autre image.
   */
  import type { Locale } from '../../steps/types';
  import { startValues } from '../../steps/types';
  import { step } from '../../steps/24-lumiere-renvoyee/index';
  import ImageChoice from './ImageChoice.svelte';
  import Sketch from './Sketch.svelte';
  import { add, mul, n, type V } from './rayPixel';
  import { roomItems, ROOM_FIT, ROOM_HOME } from './room';
  import { lampCorners, projected, quadSolidAngle } from './solidAngle';
  import type { VecItem, VecScene } from './vecScene';

  let { locale, mode }: { locale: Locale; mode: 'angle' | 'lobe' | 'draw' | 'material' } = $props();
  const id = $props.id();
  const T = {
    fr: {
      x: 'place de P', size: 'lampe', sr: 'angle solide', part: "part de l'hémisphère",
      angle: "Le contour {{rouge:rouge}} est la {{or:lampe}}, ramenée sur une demi-sphère autour de {{rose:P}}. Sa surface, pour une demi-sphère de rayon 1, est l'angle solide.",
      theta: 'angle à la normale', cos: 'la surface renvoie', uni: 'tirage uniforme', ratio: 'rapport',
      lobe: "La longueur du trait est la densité dans cette direction. En {{orange:orange}}, ce que la surface renvoie, selon le cosinus ; en gris, un tirage uniforme.",
      draw: 'tirage', d: [['cosinus', 'Les directions sont tirées comme la surface renvoie la lumière : la correction vaut 1.'], ['uniforme, corrigé', 'Autant de {{rouge:rayons}} dans toutes les directions, chacun corrigé par sa densité. Même image, plus de bruit.']],
      mat: 'surface', m: [['Lambert', 'Elle renvoie plus de lumière près de la {{turquoise:normale}}, selon le cosinus.'], ['uniforme', "Elle renvoie autant dans toutes les directions. L'éclairage change, même avec une infinité de samples : regarde la face avant du grand bloc."]],
    },
    en: {
      x: 'place of P', size: 'lamp', sr: 'solid angle', part: 'share of the hemisphere',
      angle: 'The {{rouge:red}} outline is the {{or:lamp}}, brought onto a half sphere around {{rose:P}}. Its area, for a half sphere of radius 1, is the solid angle.',
      theta: 'angle to the normal', cos: 'the surface sends back', uni: 'uniform draw', ratio: 'ratio',
      lobe: 'The length of the line is the density in this direction. In {{orange:orange}}, what the surface sends back, following the cosine; in grey, a uniform draw.',
      draw: 'draw', d: [['cosine', 'The directions are drawn the way the surface sends light back: the correction is 1.'], ['uniform, corrected', 'As many {{rouge:rays}} in all directions, each corrected by its density. Same image, more noise.']],
      mat: 'surface', m: [['Lambert', 'It sends back more light near the {{turquoise:normal}}, following the cosine.'], ['uniform', 'It sends back as much in all directions. The lighting changes, even with an infinity of samples: look at the front face of the tall block.']],
    },
  };
  const t = $derived(T[locale]);
  let px = $state(278), size = $state(1), theta = $state(50);
  const R = 170;
  const space = $derived.by((): VecScene => {
    const P: V = [px, 0, 279.5], q = lampCorners(size), sr = quadSolidAngle(P, q);
    const ring = (f: (a: number) => V, half = false): VecItem[] => Array.from({ length: 24 }, (_, k) => { const s = ((half ? 1 : 2) * Math.PI) / 24; return { kind: 'vec', a: add(P, mul(f(k * s), R)), b: add(P, mul(f((k + 1) * s), R)), cls: 'pale', tip: false }; });
    return {
      items: [
        ...roomItems(size),
        ...ring((a) => [Math.cos(a), 0, Math.sin(a)]), ...ring((a) => [Math.cos(a), Math.sin(a), 0], true), ...ring((a) => [0, Math.sin(a), Math.cos(a)], true),
        ...q.map((c): VecItem => ({ kind: 'vec', a: P, b: c, cls: 'or', tip: false, dashed: true })),
        { kind: 'poly', pts: projected(P, q, R), cls: 'red' },
        { kind: 'dot', p: P, cls: 'rose', label: 'P' },
      ],
      fit: ROOM_FIT, home: ROOM_HOME, legend: [['red', `${t.sr} = ${n(sr)} sr`], ['texte', `${t.part} : ${n((100 * sr) / (2 * Math.PI))} %`]],
    };
  });
  const L = 480, C = { x: 320, y: 205 };
  const at = (deg: number, r: number) => ({ x: C.x + Math.sin((deg * Math.PI) / 180) * r * L, y: C.y - Math.cos((deg * Math.PI) / 180) * r * L });
  const cosine = (deg: number) => Math.max(0, Math.cos((deg * Math.PI) / 180)) / Math.PI;
  const U = 1 / (2 * Math.PI);
  const curve = (f: (a: number) => number) => Array.from({ length: 61 }, (_, k) => at(3 * k - 90, f(3 * k - 90))).map((p) => `${p.x},${p.y}`).join(' ');
  const scene = (v: object) => step.scene({ ...startValues(step), width: 240, ...v });
</script>

{#if mode === 'angle'}
  <Sketch space={{ scene: space, locale, id }} caption={t.angle} max={420}>
    {#snippet controls()}<label><span class="lbl">{t.x}</span><input type="range" min="180" max="380" step="1" bind:value={px} /></label><span class="lbl">{t.size}{locale === 'fr' ? ' :' : ':'}</span>{#each [0.5, 1, 2] as s (s)}<button class:on={size === s} onclick={() => (size = s)}>× {s}</button>{/each}{/snippet}
  </Sketch>
{:else if mode === 'lobe'}
  {@const a = at(theta, cosine(theta))}
  {@const b = at(theta, U)}
  <Sketch height={250} caption={t.lobe}>
    <line class="dim" x1="60" y1={C.y} x2="580" y2={C.y} />
    <polyline class="pale dash" points={curve(() => U)} />
    <polyline class="orange thick" points={curve(cosine)} />
    <line class="turquoise" x1={C.x} y1={C.y} x2={C.x} y2="24" /><text class="code turquoise" x={C.x - 8} y="28" text-anchor="end">n</text>
    <line class="pale thick" x1={C.x} y1={C.y} x2={b.x} y2={b.y} /><line class="rouge" x1={C.x} y1={C.y} x2={a.x} y2={a.y} />
    <circle class="fill orange" cx={a.x} cy={a.y} r="5" /><circle class="fill pale" cx={b.x} cy={b.y} r="5" />
    <text class="code orange" x="16" y="30">cos θ / π = {n(cosine(theta))}</text>
    <text class="code pale" x="16" y="56">1 / 2π = {n(U)}</text>
    <text class="code" x="16" y="82">{t.ratio} = {n(cosine(theta) / U)}</text>
    {#snippet controls()}<label><span class="lbl">{t.theta}</span><input type="range" min="0" max="88" step="1" bind:value={theta} /><span class="val">{theta}°</span></label>{/snippet}
  </Sketch>
{:else if mode === 'draw'}
  <ImageChoice {locale} label={t.draw} options={(['cosine', 'uniform'] as const).map((k, q) => ({ name: t.d[q][0], say: t.d[q][1], scene: scene({ draw: k, spp: 200 }) }))} />
{:else}
  <ImageChoice {locale} label={t.mat} options={(['cosine', 'material'] as const).map((k, q) => ({ name: t.m[q][0], say: t.m[q][1], scene: scene({ draw: k, spp: 1000 }) }))} />
{/if}
