<script lang="ts">
  /**
   * Une petite image qui suit un curseur : rendue sur place par le tracer de référence, sample après
   * sample, par tranches courtes pour ne jamais bloquer le geste. Pour les schémas d'idée, où l'image
   * change à chaque mouvement ; un cas pratique, lui, montre l'image du moteur (PixelImage).
   */
  import type { Scene } from '../../engine/scene';
  import { compileScene, traceSample } from '../../engine/cpu/tracer';
  import { linearToGamma } from '../../engine/output';

  let { scene, label, width = 160, samples = 16 }: { scene: Scene; label: string; width?: number; samples?: number } = $props();
  let canvas: HTMLCanvasElement | undefined = $state();
  const cs = $derived(compileScene({ ...scene, camera: { ...scene.camera, imageWidth: width } }));

  $effect(() => {
    const el = canvas;
    if (!el) return;
    const c = cs;
    const w = c.camera.imageWidth, h = c.camera.imageHeight;
    el.width = w;
    el.height = h;
    const ctx = el.getContext('2d')!;
    const img = ctx.createImageData(w, h);
    const sum = new Float64Array(w * h * 3);
    const gamma = c.scene.render.gamma ?? true;
    let s = 0, j = 0, raf = 0;
    /** Le premier passage lance un rayon tous les 2 pixels : une image complète, tout de suite. */
    let step = 2;
    const put = (x: number, y: number, k: number, n: number) => {
      const o = 4 * (y * w + x);
      for (let a = 0; a < 3; a++) {
        const v = sum[k + a] / n;
        img.data[o + a] = 256 * Math.min(0.999, Math.max(0, gamma ? linearToGamma(v) : v));
      }
      img.data[o + 3] = 255;
    };
    const loop = () => {
      const t0 = performance.now();
      while (s < samples && performance.now() - t0 < 12) {
        for (let i = 0; i < w; i += step) {
          const k = 3 * (j * w + i);
          const { color } = traceSample(c, i, j, s);
          if (step === 2) { sum[k] = color.x; sum[k + 1] = color.y; sum[k + 2] = color.z; }
          else { sum[k] += color.x; sum[k + 1] += color.y; sum[k + 2] += color.z; }
          for (let b = 0; b < step && j + b < h; b++) for (let a = 0; a < step && i + a < w; a++) put(i + a, j + b, k, s + 1);
        }
        j += step;
        if (j >= h) {
          j = 0;
          if (step === 2) { step = 1; sum.fill(0); } else s++;
        }
      }
      ctx.putImageData(img, 0, 0);
      if (s < samples) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  });
</script>

<!-- svelte-ignore a11y_no_interactive_element_to_noninteractive_role -->
<canvas bind:this={canvas} role="img" aria-label={label}></canvas>

<style>
  canvas { width: 100%; height: auto; display: block; border: 2px solid var(--ciel); border-radius: 6px; }
</style>
