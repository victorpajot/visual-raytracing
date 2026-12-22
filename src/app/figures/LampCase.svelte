<script lang="ts">
  /**
   * Étape 18, les deux cas pratiques, dans la Cornell box :
   *  - path : le chemin du sample 0, de mur en mur jusqu'à la lampe ;
   *  - mean : ce que rapportent tous les samples du pixel, et leur moyenne.
   */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import { compileScene } from '../../engine/cpu/tracer';
  import { step } from '../../steps/18-lampes/index';
  import Sketch from './Sketch.svelte';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { keepPick, lampVisit, pick } from './pick.svelte';
  import { add, mul, n, v3, type V } from './rayPixel';
  import { roomItems, ROOM_FIT, ROOM_HOME, ROOM_NAMES } from './room';
  import type { Cls, VecItem } from './vecScene';
  import { walkOf } from './walk';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'path' | 'mean' } = $props();
  const T = {
    fr: {
      start: ['Départ', "Le chemin commence avec un poids de 1 sur chaque canal. Chaque surface le multipliera par ce qu'elle renvoie."],
      bounce: (k: number, name: string) => `Rebond ${k} : ${name}`, does: "La surface n'émet rien. Elle renvoie une part de chaque canal, et le chemin repart au hasard.",
      lamp: ['La lampe', "Elle émet, et ne renvoie rien : le chemin s'arrête. Sa couleur est la lumière de la lampe, réduite par toutes les surfaces rencontrées."],
      lost: ['Dehors', "Le {{rouge:rayon}} sort par le côté ouvert. Le fond est noir : ce chemin ne rapporte rien."],
      max: ['Trop de rebonds', "La profondeur maximale est atteinte avant d'avoir trouvé la lampe : ce chemin ne rapporte rien."],
      more: (k: number) => `… et ${k} rebonds de plus`, keys: ['point touché', 'dernier segment', 'segments précédents'], start0: "le côté ouvert",
      mean: [
        ['Combien touchent la lampe', "On rejoue tous les chemins du pixel. Les autres sont sortis de la pièce, ou ont rebondi trop longtemps."],
        ['Ce que chacun rapporte', "Une barre par chemin, dans l'ordre des tirages. Quelques barres très hautes et beaucoup de vides : c'est ce mélange qui fait le bruit."],
        ['La moyenne', "La couleur du pixel est la somme divisée par le nombre de samples, y compris ceux qui n'ont rien rapporté."],
        ['Avec moins de samples', "La même moyenne sur les premiers chemins seulement. Tant qu'il y en a peu, un seul chemin de plus la déplace beaucoup."],
      ],
      found: 'touchent la lampe', out: 'sortent de la pièce', deep: 'dépassent la profondeur max', best: 'le chemin le plus lumineux', chart: 'La lumière de chaque chemin (moyenne des trois canaux). En {{rouge:rouge}}, la moyenne de tous.', first: 'premiers samples',
      lampSize: 'Taille de la lampe',
    },
    en: {
      start: ['Start', 'The path begins with a weight of 1 on each channel. Each surface will multiply it by what it sends back.'],
      bounce: (k: number, name: string) => `Bounce ${k}: ${name}`, does: 'The surface emits nothing. It sends back a share of each channel, and the path leaves again at random.',
      lamp: ['The lamp', 'It emits, and sends nothing back: the path stops. Its colour is the light of the lamp, reduced by all the surfaces met on the way.'],
      lost: ['Outside', 'The {{rouge:ray}} leaves through the open side. The background is black: this path brings nothing.'],
      max: ['Too many bounces', 'The maximum depth is reached before finding the lamp: this path brings nothing.'],
      more: (k: number) => `… and ${k} more bounces`, keys: ['hit point', 'last segment', 'previous segments'], start0: 'the open side',
      mean: [
        ['How many hit the lamp', 'We replay all the paths of the pixel. The others left the room, or bounced for too long.'],
        ['What each one brings', 'One bar per path, in the order of the draws. A few very tall bars and many empty ones: this mix is what makes the noise.'],
        ['The mean', 'The colour of the pixel is the sum divided by the number of samples, including those that brought nothing.'],
        ['With fewer samples', 'The same mean over the first paths only. As long as there are few, one more path moves it a lot.'],
      ],
      found: 'hit the lamp', out: 'leave the room', deep: 'exceed the max depth', best: 'the brightest path', chart: 'The light of each path (mean of the three channels). In {{rouge:red}}, the mean of them all.', first: 'first samples',
      lampSize: 'Size of the lamp',
    },
  };
  const tx = $derived(T[locale]);
  const cs = $derived(compileScene(step.scene({ ...values, scene: 'cornell' })));
  const names = $derived(ROOM_NAMES[locale]);
  const nameOf = (prim: number) => names[cs.scene.prims[prim].path.split('/').pop()!];
  $effect.pre(() => {
    keepPick(cs.camera.imageWidth, cs.camera.imageHeight);
    untrack(() => {
      if (lampVisit.done) return;
      lampVisit.done = true;
      // Un pixel du sol ou du fond dont le sample 0 passe par un mur de couleur avant la lampe.
      const { imageWidth: W, imageHeight: H } = cs.camera;
      for (let b = 26; b > 8; b--)
        for (let a = 6; a < 26; a++) {
          const at = { i: Math.floor((a * W) / 32), j: Math.floor((b * H) / 32) }, w = walkOf(cs, at.i, at.j, 0);
          if (w.end === 'light' && w.bounces.length === 3 && w.bounces[0].prim > 2 && w.bounces[1].prim < 2) return void Object.assign(pick, at);
        }
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));
  const SHOWN = 5;

  const path = $derived.by<CaseStep[]>(() => {
    if (part !== 'path') return [];
    const w = walkOf(cs, i, j, 0), pts = w.bounces.map((b) => b.p);
    const draw = (k: number): CaseStep['scene'] => {
      const items: VecItem[] = roomItems(Number(values.lampSize));
      // Le rayon de la caméra entre par le côté ouvert (z = 0) : on ne dessine que sa part dans la pièce.
      const enter = pts.length ? add(w.origin, mul(w.dir, -w.origin[2] / w.dir[2])) : null, stops: V[] = enter ? [enter, ...pts] : [];
      for (let q = 1; q <= Math.min(k + 1, stops.length - 1); q++) items.push({ kind: 'vec', a: stops[q - 1], b: stops[q], cls: q === k + 1 ? 'red' : 'pale', thick: q === k + 1 });
      if (pts[k]) items.push({ kind: 'dot', p: pts[k], cls: 'rose', label: `P_${k}` });
      return { items, fit: ROOM_FIT, home: ROOM_HOME, legend: [['rose', pts[k] ? `P_${k} = ${v3(pts[k])}` : '']] };
    };
    let through: V = [1, 1, 1];
    const out: CaseStep[] = [{ title: tx.start[0], text: tx.start[1], rows: [{ code: 'throughput', value: v3(through) }] }];
    w.bounces.forEach((b, k) => {
      const a = b.attenuation ?? [0, 0, 0], before = through;
      through = [before[0] * a[0], before[1] * a[1], before[2] * a[2]];
      if (b.kind === 'light' || k >= SHOWN) return;
      out.push({ title: tx.bounce(k + 1, nameOf(b.prim)), text: tx.does, rows: [{ code: `P_${k}`, value: v3(b.p) }, { code: 'albedo', value: v3(a), sw: a }, { code: `throughput = ${v3(before)} × albedo`, value: v3(through) }], scene: draw(k) });
    });
    const more = w.bounces.length - SHOWN, skipped = more > 0 ? [{ code: tx.more(more), detail: true }] : [];
    if (w.end === 'light') {
      const lamp = w.bounces.at(-1)!, before = through.map((x, c) => x / lamp.attenuation![c]) as V;
      out.push({ title: tx.lamp[0], text: tx.lamp[1], rows: [...skipped, { code: 'emitted', value: v3(lamp.attenuation!), sw: lamp.attenuation! }, { code: `color_0 = ${v3(before)} × emitted`, value: v3(w.color), sw: w.color }], scene: draw(w.bounces.length - 1) });
    } else {
      const end = w.end === 'background' ? tx.lost : tx.max;
      out.push({ title: end[0], text: end[1], rows: [...skipped, { code: 'color_0', value: v3([0, 0, 0]), sw: [0, 0, 0] }] });
    }
    return out;
  });

  const all = $derived.by(() => {
    if (part !== 'mean') return null;
    const N = cs.scene.render.samplesPerPixel, walks = Array.from({ length: N }, (_, s) => walkOf(cs, i, j, s));
    const meanOf = (k: number): V => mul(walks.slice(0, k).reduce((s, w): V => add(s, w.color), [0, 0, 0]), 1 / k);
    return { N, walks, meanOf, level: walks.map((w) => (w.color[0] + w.color[1] + w.color[2]) / 3) };
  });
  const mean = $derived.by<CaseStep[]>(() => {
    if (!all) return [];
    const { N, walks, meanOf, level } = all, m = tx.mean, count = (e: string) => String(walks.filter((w) => w.end === e).length), sum = mul(meanOf(N), N), top = Math.max(...level);
    const line = (k: number, rows: CaseStep['rows']): CaseStep => ({ title: m[k][0], text: m[k][1], rows });
    return [
      line(0, [{ code: 'samples_per_pixel', value: String(N) }, { code: tx.found, value: count('light') }, { code: tx.out, value: count('background') }, { code: tx.deep, value: count('maxDepth') }]),
      line(1, [{ code: tx.best, value: v3(walks[level.indexOf(top)].color) }]),
      line(2, [{ code: 'sum = color_0 + color_1 + …', value: v3(sum) }, { code: `pixel_color = sum / ${N}`, value: v3(meanOf(N)), sw: meanOf(N) }]),
      line(3, [10, 25, 50, 100, 200, 400].filter((k) => k <= N).map((k) => ({ code: `${k} ${tx.first}`, value: v3(meanOf(k)), sw: meanOf(k) }))),
    ];
  });
  const KEYS: Cls[] = ['rose', 'red', 'pale'];
</script>

{#snippet size()}
  <span class="lbl">{tx.lampSize}{locale === 'fr' ? ' :' : ':'}</span>
  {#each [0.5, 1, 2, 4] as s (s)}<button class:on={values.lampSize === s} onclick={() => (values.lampSize = s)}>× {n(s)}</button>{/each}
{/snippet}

{#if part === 'path'}
  <StepCase {locale} id="lamp-path" {cs} steps={path} definedAt={{ throughput: 0 }} keys={KEYS.map((c, k): [Cls, string] => [c, tx.keys[k]])} />
{:else}
  <StepCase {locale} id="lamp-mean" {cs} steps={mean} start={0} keys={[]} controls={size}>
    {#snippet extra(k)}
      {#if k === 1 && all}
        {@const top = Math.max(1e-6, ...all.level)}
        {@const avg = all.level.reduce((a, b) => a + b, 0) / all.N}
        <Sketch height={170} caption={tx.chart} max={420}>
          <line class="dim thin" x1="20" y1="150" x2="620" y2="150" />
          {#each all.level as v, q (q)}{#if v > 0}<rect class="fill texte" x={20 + (600 * q) / all.N} y={150 - (130 * v) / top} width={Math.max(1.2, 480 / all.N)} height={(130 * v) / top} />{/if}{/each}
          <line class="rouge" x1="20" y1={150 - (130 * avg) / top} x2="620" y2={150 - (130 * avg) / top} />
          <text class="code" x="620" y="18" text-anchor="end">{n(top)}</text>
          <text class="code rouge" x="620" y={142 - (130 * avg) / top} text-anchor="end">{n(avg)}</text>
        </Sketch>
      {/if}
    {/snippet}
  </StepCase>
{/if}
