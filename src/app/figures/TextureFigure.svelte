<script lang="ts">
  /**
   * Étape 15 :
   *  - solid (idée 2) : le damier remplit l'espace, l'objet le coupe ; on déplace l'objet ;
   *  - uv (idée 3) : le même point sur le globe et sur la carte, repéré par u et v.
   */
  import type { Locale } from '../../steps/types';
  import { earthImage, sphereUv, texel } from '../../engine/textures';
  import { Vec3 } from '../../engine/vec3';
  import Sketch from './Sketch.svelte';

  let { locale, mode }: { locale: Locale; mode: 'solid' | 'uv' } = $props();
  const T = {
    fr: { move: "position de l'objet", solid: "En coupe : le damier existe partout, même là où il n'y a rien. L'objet prend la couleur de la case où tombe chaque point de sa surface ; s'il se déplace, son motif change.", uv: "u fait le tour du globe d'ouest en est, v monte du pôle sud au pôle nord. Le {{rose:point}} de la carte donne sa couleur au {{rose:point}} de la sphère.", u: 'u (longitude)', v: 'v (latitude)', map: "l'image", globe: 'la sphère' },
    en: { move: 'position of the object', solid: 'In section: the checker exists everywhere, even where there is nothing. The object takes the colour of the cell in which each point of its surface lands; if it moves, its pattern changes.', uv: 'u goes around the globe from west to east, v climbs from the south pole to the north pole. The {{rose:point}} on the map gives its colour to the {{rose:point}} on the sphere.', u: 'u (longitude)', v: 'v (latitude)', map: 'the image', globe: 'the sphere' },
  };
  const t = $derived(T[locale]);

  // ---- Le damier dans l'espace
  const S = 40, R = 86;
  let x = $state(320);
  const even = (px: number, py: number) => (Math.floor(px / S) + Math.floor(py / S)) % 2 === 0;
  const arcs = $derived.by(() => {
    const out: { d: string; on: boolean }[] = [], N = 720, at = (k: number) => [x + R * Math.cos((k * 2 * Math.PI) / N), 130 + R * Math.sin((k * 2 * Math.PI) / N)];
    let from = 0;
    const cell = (k: number) => { const [a, b] = at(k + 0.5); return even(a, b); };
    for (let k = 1; k <= N; k++)
      if (k === N || cell(k) !== cell(from)) {
        const [a, b] = at(from), [c, d] = at(k);
        out.push({ d: `M${a},${b}A${R},${R},0,0,1,${c},${d}`, on: cell(from) });
        from = k;
      }
    return out;
  });

  // ---- Le globe et la carte, dessinés une fois dans deux images
  let u = $state(0.505), v = $state(0.77);
  const css = (c: number, k: number) => [c & 255, (c >> 8) & 255, (c >> 16) & 255].map((b) => b * k);
  function paint(w: number, h: number, at: (i: number, j: number) => number[] | null): string {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d')!, img = ctx.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = at(i, j); if (c) img.data.set([...c, 255], 4 * (j * w + i)); }
    ctx.putImageData(img, 0, 0);
    return cv.toDataURL();
  }
  const img = earthImage();
  const look = (a: number, b: number) => { const q = texel(img, a, b); return img.pixels[q.j * img.width + q.i]; };
  // svelte-ignore state_referenced_locally
  const map = mode === 'uv' ? paint(512, 256, (i, j) => css(look((i + 0.5) / 512, 1 - (j + 0.5) / 256), 1)) : '';
  // La sphère tourne avec u : on la regarde depuis la longitude choisie, un peu sur le côté.
  const TILT = 0.35;
  const cam = $derived((u - 0.08) * 2 * Math.PI);
  /** Du repère de l'écran (droite, haut, vers nous) à la normale dans la scène. */
  function normalOf(a: number, b: number, c: number): Vec3 {
    const y = b * Math.cos(TILT) + c * Math.sin(TILT), f = c * Math.cos(TILT) - b * Math.sin(TILT);
    const F = [-Math.cos(cam), Math.sin(cam)], E = [Math.sin(cam), Math.cos(cam)];
    return new Vec3(F[0] * f + E[0] * a, y, F[1] * f + E[1] * a);
  }
  const globe = $derived(
    mode === 'uv'
      ? paint(220, 220, (i, j) => {
          const a = (i - 109.5) / 110, b = (109.5 - j) / 110, rr = a * a + b * b;
          if (rr >= 1) return null;
          const c = Math.sqrt(1 - rr), q = sphereUv(normalOf(a, b, c));
          return css(look(q.u, q.v), 0.45 + 0.55 * c);
        })
      : '',
  );
  const dot = $derived.by(() => {
    const th = v * Math.PI, ph = u * 2 * Math.PI, nx = -Math.cos(ph) * Math.sin(th), ny = -Math.cos(th), nz = Math.sin(ph) * Math.sin(th);
    const a = Math.sin(cam) * nx + Math.cos(cam) * nz, f = -Math.cos(cam) * nx + Math.sin(cam) * nz;
    return { x: 525 + 100 * a, y: 130 - 100 * (ny * Math.cos(TILT) - f * Math.sin(TILT)) };
  });
  const M = { x: 20, y: 38, w: 368, h: 184 };
</script>

{#if mode === 'solid'}
  <Sketch height={260} caption={t.solid}>
    {#each { length: 7 } as _, j (j)}{#each { length: 16 } as _, i (i)}
      {#if even((i + 0.5) * S, (j + 0.5) * S)}<rect class="fill vert" style:opacity="0.16" x={i * S} y={j * S} width={S} height={S} />{:else}<rect class="fill texte" style:opacity="0.07" x={i * S} y={j * S} width={S} height={S} />{/if}
    {/each}{/each}
    {#each arcs as a (a.d)}<path class={a.on ? 'vert' : 'texte'} style:stroke-width="7" d={a.d} />{/each}
    {#snippet controls()}<label><span class="lbl">{t.move}</span><input type="range" min="100" max="540" bind:value={x} /></label>{/snippet}
  </Sketch>
{:else}
  <Sketch height={260} caption={t.uv}>
    <image href={map} x={M.x} y={M.y} width={M.w} height={M.h} />
    <image href={globe} x="425" y="30" width="200" height="200" />
    <line class="rouge" x1={M.x} y1={M.y + M.h} x2={M.x + u * M.w} y2={M.y + M.h} />
    <line class="turquoise" x1={M.x + u * M.w} y1={M.y + M.h} x2={M.x + u * M.w} y2={M.y + (1 - v) * M.h} />
    <circle class="fill rose" cx={M.x + u * M.w} cy={M.y + (1 - v) * M.h} r="6" />
    <circle class="fill rose" cx={dot.x} cy={dot.y} r="6" />
    <text class="dim" x={M.x} y="26">{t.map}</text><text class="dim" x="425" y="26">{t.globe}</text>
    <text class="code rouge" x={M.x} y="246">u = {u.toFixed(2)}</text><text class="code turquoise" x="160" y="246">v = {v.toFixed(2)}</text>
    {#snippet controls()}
      <label><span class="lbl">{t.u}</span><input type="range" min="0" max="1" step="0.005" bind:value={u} /><span class="val">{u.toFixed(2)}</span></label>
      <label><span class="lbl">{t.v}</span><input type="range" min="0.02" max="0.98" step="0.005" bind:value={v} /><span class="val">{v.toFixed(2)}</span></label>
    {/snippet}
  </Sketch>
{/if}
