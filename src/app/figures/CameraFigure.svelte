<script lang="ts">
  /**
   * Étape 10, les trois premières idées, sur la scène de la leçon : la caméra dans l'espace d'un côté,
   * l'image qu'elle donne de l'autre.
   *  - aim : tourner autour des sphères, viser l'une ou l'autre ;
   *  - up : le roulis, donné par vup ;
   *  - axes : u, v, w, qui suivent la caméra.
   */
  import type { Locale } from '../../steps/types';
  import { defaultValues } from '../../steps/types';
  import { compileScene } from '../../engine/cpu/tracer';
  import { BOOK_FROM, step } from '../../steps/10-camera/index';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import MiniImage from './MiniImage.svelte';
  import VecFigure from './VecFigure.svelte';
  import { CAMERA_VIEW, ballsOf, camFrame, sensorItems } from './cameraDraw';
  import { add, mul, v3 } from './rayPixel';
  import type { VecItem, VecScene } from './vecScene';

  let { locale, mode }: { locale: Locale; mode: 'aim' | 'up' | 'axes' } = $props();

  const L = {
    fr: {
      orbit: "tour de l'œil", at: 'viser', targets: ['le verre', 'la mate', 'le métal'], roll: 'roulis', image: "L'image que donne cette caméra",
      aim: "La caméra dans la scène, et l'image qu'elle donne. L'{{or:œil}} tourne autour des sphères, et la sphère visée reste au centre.",
      up: "La position et la visée ne bougent pas. Quand vup penche, le {{ciel:capteur}} tourne autour de l'axe de visée, et l'horizon penche dans l'autre sens.",
      axes: '{{ciel:u}} et {{ciel:v}} suivent les bords du {{ciel:capteur}}, {{turquoise:w}} pointe derrière la caméra. Ils restent perpendiculaires entre eux.',
    },
    en: {
      orbit: 'orbit of the eye', at: 'aim at', targets: ['the glass', 'the matte', 'the metal'], roll: 'roll', image: 'The image this camera gives',
      aim: 'The camera in the scene, and the image it gives. The {{or:eye}} orbits the spheres, and the sphere aimed at stays at the centre.',
      up: 'Position and aim stay put. When vup tilts, the {{ciel:sensor}} spins around the line of sight, and the horizon tilts the other way.',
      axes: '{{ciel:u}} and {{ciel:v}} follow the edges of the {{ciel:sensor}}, {{turquoise:w}} points behind the camera. They stay perpendicular to one another.',
    },
  };
  const tx = $derived(locale === 'fr' ? typoDeep(L.fr) : L.en);

  // Le point de vue du livre, à −45° autour des sphères : l'œil garde sa distance et sa hauteur.
  const START = -45;
  const R = Math.hypot(BOOK_FROM[0], BOOK_FROM[2] + 10);
  let orbit = $state(START);
  let atX = $state(0);
  // svelte-ignore state_referenced_locally
  let roll = $state(mode === 'up' ? 20 : 0);

  const scene = $derived.by(() => {
    const a = (orbit * Math.PI) / 180;
    return step.scene({ ...defaultValues(step), fromX: R * Math.sin(a), fromZ: -10 + R * Math.cos(a), atX, roll, vfov: mode === 'aim' ? 40 : 30, depth: 8, spp: 16 });
  });
  const cs = $derived(compileScene(scene));
  const drawing = $derived.by((): VecScene => {
    const f = camFrame(cs);
    const balls = ballsOf(cs);
    const vup = scene.camera.vup;
    const axis = (d: typeof f.u, cls: 'ciel' | 'turq', label: string, k = 9): VecItem => ({ kind: 'vec', a: f.eye, b: add(f.eye, mul(d, k)), cls, thick: mode === 'axes', label });
    const items: VecItem[] = [
      ...balls.items,
      ...sensorItems(f),
      { kind: 'vec', a: f.eye, b: f.at, cls: 'red', label: mode === 'aim' ? 'lookat' : undefined },
      ...(mode === 'up' ? [{ kind: 'vec', a: f.eye, b: add(f.eye, mul(vup, 12)), cls: 'orange', thick: true, label: 'vup' } as VecItem] : []),
      ...(mode === 'axes' ? [axis(f.u, 'ciel', 'u'), axis(f.v, 'ciel', 'v'), axis(f.w, 'turq', 'w')] : []),
      { kind: 'dot', p: f.eye, cls: 'or', label: mode === 'aim' ? 'lookfrom' : 'eye' },
    ];
    // Un cadrage qui ne dépend pas du curseur : sinon tout le schéma respire quand on le déplace.
    const ring: VecScene['fit'] = [0, 90, 180, 270].map((d) => [R * Math.sin((d * Math.PI) / 180), BOOK_FROM[1], -10 + R * Math.cos((d * Math.PI) / 180)]);
    const near = [f.eye, ...f.corners, add(f.eye, [0, 12, 0]), add(f.eye, mul(f.w, 9)), add(f.eye, mul(f.u, 9))] as VecScene['fit'];
    return {
      items,
      fit: mode === 'aim' ? [...balls.fit, ...ring] : [...balls.fit, ...near],
      legend:
        mode === 'aim' ? [['or', `lookfrom = ${v3(f.eye)}`], ['red', `lookat = ${v3(f.at)}`]]
        : mode === 'up' ? [['orange', `vup = ${v3(vup)}`]]
        : [['ciel', `u = ${v3(f.u)}`], ['ciel', `v = ${v3(f.v)}`], ['turq', `w = ${v3(f.w)}`]],
      home: CAMERA_VIEW,
    };
  });
</script>

<figure>
  <div class="pair" class:solo={mode === 'axes'}>
    <VecFigure scene={drawing} {locale} id="cam-{mode}" />
    {#if mode !== 'axes'}<MiniImage {scene} label={tx.image} />{/if}
  </div>
  <div class="controls">
    {#if mode === 'up'}
      <label><span class="lbl">{tx.roll}</span><input type="range" min="-180" max="180" step="5" bind:value={roll} aria-label={tx.roll} /><span class="code">{roll}°</span></label>
    {:else}
      <label><span class="lbl">{tx.orbit}</span><input type="range" min="-180" max="180" step="3" bind:value={orbit} aria-label={tx.orbit} /><span class="code">{orbit}°</span></label>
    {/if}
    {#if mode === 'aim'}
      <span class="lbl">{tx.at}{locale === 'fr' ? ' :' : ':'}</span>
      {#each [-10, 0, 10] as x, k (x)}<button class:on={atX === x} onclick={() => (atX = x)}>{tx.targets[k]}</button>{/each}
    {/if}
  </div>
  <figcaption><Prose text={tx[mode]} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 640px; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; align-items: center; }
  .pair.solo { grid-template-columns: minmax(0, 420px); }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 8px 0; }
  label { flex: 1 1 100%; display: flex; align-items: center; gap: 10px; }
  input { flex: 1; accent-color: var(--rouge); min-height: 32px; }
  .lbl { color: var(--text-dim); font-size: 0.9rem; }
  .code { font: 600 0.8rem var(--font-mono); min-width: 3.4em; text-align: right; }
  button { font: inherit; font-size: 0.85rem; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  button.on { background: var(--rouge); color: var(--encre); border-color: var(--rouge); font-weight: 700; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) { button { min-height: 44px; } }
  @media (max-width: 560px) { .pair { grid-template-columns: 1fr; } }
</style>
