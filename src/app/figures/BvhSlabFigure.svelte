<script lang="ts">
  /** Étape 14, sous la formule : la méthode des slabs en 2D, et les intervalles de t sur un axe commun. */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import Sketch from './Sketch.svelte';

  let { locale }: { locale: Locale } = $props();
  const L = {
    fr: {
      angle: 'direction du rayon', both: 'commun', hit: 'les intervalles se recouvrent : la boîte est touchée', miss: 'aucun t en commun : la boîte est ratée',
      cap: "En orange, le morceau du {{rouge:rayon}} compris entre les deux plans verticaux ; en violet, entre les deux plans horizontaux. Le {{rouge:rayon}} est dans la boîte là où il est dans les deux à la fois.",
    },
    en: {
      angle: 'direction of the ray', both: 'shared', hit: 'the intervals overlap: the box is hit', miss: 'no t in common: the box is missed',
      cap: 'In orange, the part of the {{rouge:ray}} between the two vertical planes; in purple, between the two horizontal planes. The {{rouge:ray}} is inside the box where it is in both at once.',
    },
  };
  const tx = $derived(locale === 'fr' ? typoDeep(L.fr) : L.en);
  const B = { x0: 280, x1: 410, y0: 60, y1: 140 }, O = { x: 40, y: 176 };
  let angle = $state(14);
  const d = $derived({ x: 100 * Math.cos((angle * Math.PI) / 180), y: -100 * Math.sin((angle * Math.PI) / 180) });
  const span = (a: number, b: number, o: number, v: number): [number, number] => {
    const p = (a - o) / v, q = (b - o) / v;
    return [Math.min(p, q), Math.max(p, q)];
  };
  const tx01 = $derived(span(B.x0, B.x1, O.x, d.x));
  const ty01 = $derived(span(B.y0, B.y1, O.y, d.y));
  const lo = $derived(Math.max(tx01[0], ty01[0], 0));
  const hi = $derived(Math.min(tx01[1], ty01[1]));
  const at = (t: number) => ({ x: O.x + d.x * t, y: O.y + d.y * t });
  const T1 = 7, X = (t: number) => 60 + (Math.min(Math.max(t, 0), T1) * 540) / T1;
  const seg = (a: number, b: number) => ({ p: at(Math.max(0, a)), q: at(Math.min(b, 6)) });
</script>

<Sketch height={330} caption={tx.cap}>
  {#each [B.x0, B.x1] as x (x)}<line class="orange dash thin" x1={x} y1="14" x2={x} y2="200" />{/each}
  {#each [B.y0, B.y1] as y (y)}<line class="violet dash thin" x1="14" y1={y} x2="626" y2={y} />{/each}
  <rect class="ciel" class:soft={lo < hi} x={B.x0} y={B.y0} width={B.x1 - B.x0} height={B.y1 - B.y0} />
  <line class="rouge ghost" x1={O.x} y1={O.y} x2={at(6).x} y2={at(6).y} />
  {#each [{ s: seg(...tx01), c: 'orange', o: -3 }, { s: seg(...ty01), c: 'violet', o: 3 }] as { s, c, o } (c)}
    <line class="{c} thick" x1={s.p.x} y1={s.p.y + o} x2={s.q.x} y2={s.q.y + o} />
  {/each}
  <circle class="or fill" cx={O.x} cy={O.y} r="6" />
  <line class="dim thin" x1="60" y1="292" x2="606" y2="292" />
  {#each [0, 1, 2, 3, 4, 5, 6, 7] as t (t)}<line class="dim thin" x1={X(t)} y1="288" x2={X(t)} y2="296" /><text class="lime code" x={X(t)} y="312" text-anchor="middle">{t}</text>{/each}
  <text class="orange code" x="14" y="236">x</text><rect class="orange fill" x={X(tx01[0])} y="225" width={Math.max(1, X(tx01[1]) - X(tx01[0]))} height="12" />
  <text class="violet code" x="14" y="256">y</text><rect class="violet fill" x={X(ty01[0])} y="245" width={Math.max(1, X(ty01[1]) - X(ty01[0]))} height="12" />
  {#if lo < hi}<rect class="rouge fill" x={X(lo)} y="265" width={Math.max(1, X(hi) - X(lo))} height="12" />{/if}
  <text class="code" x="14" y="28">{lo < hi ? tx.hit : tx.miss}</text>
  {#snippet controls()}
    <label><span class="lbl">{tx.angle}</span><input type="range" min="2" max="40" step="0.5" bind:value={angle} aria-label={tx.angle} /></label>
  {/snippet}
</Sketch>
