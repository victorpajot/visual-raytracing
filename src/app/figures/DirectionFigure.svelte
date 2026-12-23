<script lang="ts">
  /**
   * Étape 25, les quatre idées :
   *  - two : deux nombres, une direction de l'hémisphère ;
   *  - disk : les points d'un disque remontés sur l'hémisphère, à côté d'un tirage uniforme ;
   *  - frame : la même direction, dans un repère qui suit la normale ;
   *  - count : combien de nombres au hasard consomme chaque méthode.
   */
  import type { Locale } from '../../steps/types';
  import { Rng } from '../../engine/rng';
  import { cosineDirection, fromOnb, hemisphereDirection, onb } from '../../engine/sampling';
  import { Vec3 } from '../../engine/vec3';
  import Sketch from './Sketch.svelte';
  import { n, v3, type V } from './rayPixel';
  import type { VecItem, VecScene } from './vecScene';
  import { tup } from './walk';

  let { locale, mode }: { locale: Locale; mode: 'two' | 'disk' | 'frame' | 'count' } = $props();
  const id = $props.id();
  const T = {
    fr: {
      two: "`r1` fait tourner la {{rouge:direction}} autour de la {{turquoise:normale}} ; `r2` l'incline, de la verticale jusqu'à la surface.",
      disk: "300 tirages. Le disque est rempli également ; chaque point est ensuite remonté jusqu'à la sphère.", diskU: '300 tirages uniformes : autant de points partout sur l’hémisphère, donc davantage près du bord du disque.',
      cosine: 'cosinus', uniform: 'uniforme', draw: 'tirage', ground: 'au sol', tilt: 'inclinaison de la surface',
      frame: "La {{rouge:direction}} garde les mêmes coordonnées x, y, z ; ce sont les trois axes qui suivent la {{turquoise:normale}}.",
      count: "Nombres au hasard consommés par direction, sur 10 000 tirages. La méthode du premier tome recommence tant que son point tombe hors de la sphère.",
      reject: 'par rejet (tome 1)', direct: 'disque et repère', numbers: 'nombres', average: 'en moyenne',
    },
    en: {
      two: '`r1` turns the {{rouge:direction}} around the {{turquoise:normal}}; `r2` tilts it, from the vertical down to the surface.',
      disk: '300 draws. The disk is filled evenly; each point is then raised up to the sphere.', diskU: '300 uniform draws: as many points everywhere on the hemisphere, so more of them near the edge of the disk.',
      cosine: 'cosine', uniform: 'uniform', draw: 'draw', ground: 'on the floor', tilt: 'tilt of the surface',
      frame: 'The {{rouge:direction}} keeps the same x, y, z coordinates; it is the three axes that follow the {{turquoise:normal}}.',
      count: 'Random numbers used per direction, over 10,000 draws. The method of the first book starts again as long as its point falls outside the sphere.',
      reject: 'by rejection (book 1)', direct: 'disk and frame', numbers: 'numbers', average: 'on average',
    },
  };
  const t = $derived(T[locale]);
  let r1 = $state(0.12), r2 = $state(0.4), kind = $state<'cosine' | 'uniform'>('cosine'), tilt = $state(35);
  /** L'axe z des formules est dessiné vers le haut : la surface est à plat. */
  const up = (p: Vec3): V => [p.x, p.z, -p.y];
  const O: V = [0, 0, 0];
  const circle = (f: (a: number) => V, turn = 2): VecItem[] => Array.from({ length: 32 }, (_, k) => { const s = (turn * Math.PI) / 32; return { kind: 'vec', a: f(k * s), b: f((k + 1) * s), cls: 'pale', tip: false }; });
  const dome: VecItem[] = [...circle((a) => [Math.cos(a), 0, Math.sin(a)]), ...circle((a) => [Math.cos(a), Math.sin(a), 0], 1), ...circle((a) => [0, Math.sin(a), Math.cos(a)], 1)];
  const FIT: V[] = [[-1, 0, -1], [1, 0, 1], [-1, 1.15, 1], [1, 1.15, -1], [-1, -0.55, 1], [1, -0.55, 1]], HOME = { yaw: 0.5, pitch: 0.42 };
  /** Le repère vu de trois quarts : u, v et w partent dans trois directions distinctes à l'écran, quelle que soit l'inclinaison. */
  const FRAME_HOME = { yaw: -0.5, pitch: 0.3 };
  const d = $derived(cosineDirection(r1, r2));
  const two = $derived.by((): VecScene => {
    const p = up(d), foot: V = [p[0], 0, p[2]];
    return {
      items: [...dome, { kind: 'vec', a: O, b: [0, 1, 0], cls: 'turq', label: 'n' }, { kind: 'vec', a: O, b: foot, cls: 'ciel', label: '√r2', at: 'mid', tip: false }, { kind: 'vec', a: foot, b: p, cls: 'pale', dashed: true, tip: false }, { kind: 'vec', a: O, b: p, cls: 'red', thick: true }],
      fit: FIT, home: HOME, legend: [['red', `x, y, z = ${v3(tup(d))}`]],
    };
  });
  const cloud = (() => { const rng = new Rng(11); return Array.from({ length: 300 }, () => [rng.random(), rng.random()] as const); })();
  const disk = $derived.by((): VecScene => {
    const pts = cloud.map(([a, b]) => up((kind === 'cosine' ? cosineDirection : hemisphereDirection)(a, b)));
    return { items: [...dome, ...pts.flatMap((p): VecItem[] => [{ kind: 'dot', p: [p[0], 0, p[2]], cls: 'ciel', r: 1.6 }, { kind: 'dot', p, cls: 'red', r: 2 }])], fit: FIT, home: { yaw: 0.5, pitch: 0.6 }, legend: [['ciel', t.ground]] };
  });
  const frame = $derived.by((): VecScene => {
    const a = (tilt * Math.PI) / 180, normal = new Vec3(Math.sin(a), Math.cos(a), 0), b = onb(normal), c = fromOnb(b, d);
    const plane = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]): V => tup(b.u.scale(p).add(b.v.scale(q))));
    return {
      items: [{ kind: 'poly', pts: plane, cls: 'pale' }, { kind: 'vec', a: O, b: tup(b.u), cls: 'ciel', label: 'u' }, { kind: 'vec', a: O, b: tup(b.v), cls: 'ciel', label: 'v' }, { kind: 'vec', a: O, b: tup(b.w), cls: 'turq', label: 'w = n' }, { kind: 'vec', a: O, b: tup(c), cls: 'red', thick: true, label: 'direction' }],
      fit: [[-1.2, -0.8, -1.2], [1.2, 1.2, 1.2], [-1.2, 1.2, 1.2], [1.2, -0.8, -1.2]], home: FRAME_HOME,
      legend: [['texte', `x, y, z = ${v3(tup(d))}`], ['red', `direction = ${v3(tup(c))}`]],
    };
  });
  const counts = (() => {
    const rng = new Rng(5), out = [0, 0, 0, 0, 0];
    let total = 0;
    for (let k = 0; k < 10000; k++) {
      let tries = 0;
      for (;;) { tries++; const x = 2 * rng.random() - 1, y = 2 * rng.random() - 1, z = 2 * rng.random() - 1; if (x * x + y * y + z * z <= 1) break; }
      out[Math.min(4, tries - 1)]++;
      total += 3 * tries;
    }
    return { share: out.map((c) => c / 10000), mean: total / 10000 };
  })();
</script>

{#snippet numbers()}
  <label><span class="lbl">r1</span><input type="range" min="0" max="1" step="0.01" bind:value={r1} /><span class="val">{r1.toFixed(2)}</span></label>
  <label><span class="lbl">r2</span><input type="range" min="0" max="1" step="0.01" bind:value={r2} /><span class="val">{r2.toFixed(2)}</span></label>
{/snippet}

{#if mode === 'two'}
  <Sketch space={{ scene: two, locale, id }} caption={t.two} max={420}>{#snippet controls()}{@render numbers()}{/snippet}</Sketch>
{:else if mode === 'disk'}
  <Sketch space={{ scene: disk, locale, id }} caption={kind === 'cosine' ? t.disk : t.diskU} max={420}>
    {#snippet controls()}<span class="lbl">{t.draw}{locale === 'fr' ? ' :' : ':'}</span>{#each ['cosine', 'uniform'] as const as k (k)}<button class:on={kind === k} onclick={() => (kind = k)}>{t[k]}</button>{/each}{/snippet}
  </Sketch>
{:else if mode === 'frame'}
  <Sketch space={{ scene: frame, locale, id }} caption={t.frame} max={420}>
    {#snippet controls()}<label><span class="lbl">{t.tilt}</span><input type="range" min="-80" max="80" step="1" bind:value={tilt} /><span class="val">{tilt}°</span></label>{/snippet}
  </Sketch>
{:else}
  <Sketch height={225} caption={t.count}>
    <line class="dim thin" x1="20" y1="185" x2="620" y2="185" />
    <rect class="fill rouge" x="30" y="45" width="70" height="140" />
    {#each counts.share as c, k (k)}<rect class="fill pale" x={150 + k * 95} y={185 - 140 * c} width="70" height={140 * c} /><text class="code" x={185 + k * 95} y={177 - 140 * c} text-anchor="middle">{n(100 * c)} %</text><text class="code dim" x={185 + k * 95} y="208" text-anchor="middle">{3 * (k + 1)}{k === 4 ? '+' : ''}</text>{/each}
    <text class="code rouge" x="65" y="37" text-anchor="middle">100 %</text><text class="code dim" x="65" y="208" text-anchor="middle">2</text>
    <text class="rouge" x="20" y="20">{t.direct}</text>
    <text class="pale" x="620" y="20" text-anchor="end">{t.reject}</text>
    <text class="pale" x="620" y="44" text-anchor="end">{t.average} : {n(counts.mean)}</text>
  </Sketch>
{/if}
