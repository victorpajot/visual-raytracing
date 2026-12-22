<script lang="ts">
  /** Étape 14, idée 3 : le nombre de tests par pixel pour les rayons de caméra, avec la liste puis avec l'arbre. */
  import type { Locale } from '../../steps/types';
  import { defaultValues } from '../../steps/types';
  import { compileScene, getRay, hitWorld } from '../../engine/cpu/tracer';
  import { Rng, sampleSeed } from '../../engine/rng';
  import { step } from '../../steps/14-bvh/index';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: {
      list: 'liste', tree: 'arbre', mean: 'tests par rayon, en moyenne', tests: 'tests',
      say: {
        list: "Chaque pixel coûte autant que les autres : son {{rouge:rayon}} est comparé à toute la scène, même s'il part dans le ciel.",
        tree: "Le ciel ne coûte presque rien. Les pixels chers sont ceux dont le {{rouge:rayon}} rase beaucoup de petites sphères, vers l'horizon.",
      },
    },
    en: {
      list: 'list', tree: 'tree', mean: 'tests per ray, on average', tests: 'tests',
      say: {
        list: 'Every pixel costs the same: its {{rouge:ray}} is compared with the whole scene, even when it goes off into the sky.',
        tree: 'The sky costs almost nothing. The expensive pixels are those whose {{rouge:ray}} skims many small spheres, towards the horizon.',
      },
    },
  };
  const tx = $derived(locale === 'fr' ? typoDeep(L.fr) : L.en);
  let kind = $state<'list' | 'tree'>('tree');
  let canvas: HTMLCanvasElement | undefined = $state();
  const W = 240;

  /** Boîtes et objets testés par le rayon de caméra de chaque pixel. */
  function count(bvh: boolean) {
    const cs = compileScene(step.scene({ ...defaultValues(step), width: W, bvh }));
    const { imageHeight: H } = cs.camera;
    const stats = (cs.stats = { boxes: 0, objects: 0 });
    const tests = new Float32Array(W * H);
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        stats.boxes = stats.objects = 0;
        hitWorld(cs, getRay(cs.camera, i, j, new Rng(sampleSeed(0, j * W + i, 0))), 0.001, Infinity);
        tests[j * W + i] = stats.boxes + stats.objects;
      }
    return { H, tests, all: cs.spheres.length, mean: tests.reduce((a, b) => a + b, 0) / tests.length };
  }
  const maps = { list: count(false), tree: count(true) };
  const m = $derived(maps[kind]);
  // Du fond de la page (aucun test) à l'or (autant que la liste), en racine carrée : le milieu de la barre vaut un quart.
  const LOW = [14, 16, 32], HIGH = [242, 201, 76];
  $effect(() => {
    if (!canvas) return;
    canvas.width = W;
    canvas.height = m.H;
    const ctx = canvas.getContext('2d')!, img = ctx.createImageData(W, m.H);
    m.tests.forEach((v, k) => {
      const f = Math.sqrt(Math.min(1, v / m.all));
      for (let c = 0; c < 3; c++) img.data[4 * k + c] = LOW[c] + (HIGH[c] - LOW[c]) * f;
      img.data[4 * k + 3] = 255;
    });
    ctx.putImageData(img, 0, 0);
  });
</script>

<figure>
  <!-- svelte-ignore a11y_no_interactive_element_to_noninteractive_role -->
  <canvas bind:this={canvas} role="img" aria-label="{tx[kind]} : {tx.mean} {Math.round(m.mean)}"></canvas>
  <div class="scale"><span>0</span><i></i><span>{m.all / 4}</span><i class="up"></i><span>{m.all} {tx.tests}</span></div>
  <div class="controls">
    {#each ['list', 'tree'] as const as k (k)}<button class:on={kind === k} onclick={() => (kind = k)}>{tx[k]}</button>{/each}
    <span class="val">{Math.round(m.mean)} {tx.mean}</span>
  </div>
  <figcaption><Prose text={tx.say[kind]} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 480px; }
  canvas { width: 100%; height: auto; display: block; border: 1px solid var(--border); border-radius: 8px; image-rendering: pixelated; }
  .scale { display: flex; align-items: center; gap: 8px; margin-top: 6px; color: var(--text-dim); font-size: 0.8rem; }
  .scale i { flex: 1; height: 8px; border-radius: 4px; background: linear-gradient(90deg, rgb(14 16 32), rgb(128 109 54)); border: 1px solid var(--border); }
  .scale i.up { background: linear-gradient(90deg, rgb(128 109 54), var(--or)); }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 8px 0; }
  .val { font: 600 0.82rem var(--font-mono); margin-left: 6px; }
  button { font: inherit; font-size: 0.85rem; padding: 6px 14px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  button.on { background: var(--rouge); color: var(--encre); border-color: var(--rouge); font-weight: 700; }
  figcaption { color: var(--text-dim); font-size: 0.85rem; min-height: 3em; }
  @media (max-width: 800px) { button { min-height: 44px; } }
</style>
