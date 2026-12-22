<script lang="ts">
  /**
   * Étape 9, les deux cas pratiques, pour le pixel choisi :
   *  - cross : le rayon entre dans la sphère de verre, puis en ressort ;
   *  - share : la part reflétée, le tirage qui choisit, et ce qu'en font les N samples.
   */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import FresnelCurve from './FresnelCurve.svelte';
  import { glassHit, glassHits, compiled, pickGlassPixel, type GlassHit } from './glass';
  import { glassVisit, keepPick, pick } from './pick.svelte';
  import { add, dot, mul, n, v3, type V } from './rayPixel';
  import { around, ballFit, crossV, facing, type Cls, type VecItem, type VecScene } from './vecScene';
  import { pixelMean, shownColor, walkOf } from './walk';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'cross' | 'share' } = $props();

  const cs = $derived(compiled(values));
  $effect.pre(() => {
    keepPick(cs.camera.imageWidth, cs.camera.imageHeight);
    untrack(() => {
      if (glassVisit.done) return;
      glassVisit.done = true;
      Object.assign(pick, pickGlassPixel(cs));
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));
  const w = $derived(walkOf(cs, i, j, 0));
  const hits = $derived(glassHits(cs, w));
  const N = $derived(cs.scene.render.samplesPerPixel);
  /** Ce qu'a fait chaque sample à son premier impact sur le verre, et la couleur qu'il rapporte. */
  const draws = $derived(
    Array.from({ length: Math.min(N, 64) }, (_, s) => {
      const x = walkOf(cs, i, j, s);
      const b = x.bounces.find((q) => q.kind === 'glass');
      return { took: b ? glassHit(cs, b).took : null, color: x.color };
    }),
  );
  const nReflect = $derived(draws.filter((d) => d.took === 'reflect').length);
  const nGlass = $derived(draws.filter((d) => d.took).length);

  const T = {
    fr: {
      steps: [
        ['Le point touché', 'Le {{rouge:rayon}} du sample 0 atteint la sphère de verre en {{rose:P}}.'],
        ['Entrer ou sortir', "La {{turquoise:normale}} regarde toujours le {{rouge:rayon}}. Face avant : il passe de l'air au verre, le rapport des indices vaut 1 / indice. Face arrière : il ressort, c'est l'inverse."],
        ['Les angles', "Le cosinus de l'angle d'arrivée est un produit scalaire ; le sinus s'en déduit. Multiplié par le rapport, il donne le sinus de l'angle de l'autre côté."],
        ['La {{rouge:direction}} réfractée', "Un morceau le long de la surface, réduit par le rapport, et un morceau le long de la {{turquoise:normale}}, qui complète la longueur à 1."],
        ['La sortie', "Le {{rouge:rayon}} traverse et touche la sphère de l'intérieur : même calcul, avec le rapport inversé."],
        ['La part reflétée', "De face, le verre reflète r0. La formule de Schlick fait monter cette part jusqu'à 1 quand l'angle devient rasant."],
        ['Le tirage', "Un {{rouge:rayon}} ne peut pas se couper en deux. On tire un nombre entre 0 et 1 : sous la part reflétée, il se reflète ; au-dessus, il entre."],
        ['Les N samples', 'Chaque sample tire son nombre. Avec assez de samples, la proportion de reflets rejoint la part calculée.'],
      ],
      keys: ['œil', 'point touché', 'normale', 'résultat de la ligne', 'pas intermédiaires'],
      none: 'Le sample 0 de ce pixel ne touche pas de verre : choisis un pixel sur la sphère de gauche.',
      front: 'face avant : le rayon entre', back: 'face arrière : le rayon sort',
      total: 'rapport × sinus > 1 : aucune direction de sortie, réflexion totale',
      angles: (a: number, b: number) => `angle d'arrivée ${n(a)}°, angle de sortie ${n(b)}°`,
      tookReflect: 'dans ce sample, le tirage a choisi le reflet (cas pratique 2) ; la réfraction aurait donné ceci',
      noExit: "ce sample ne touche pas de seconde surface de verre : choisis un pixel plus au centre de la sphère",
      under: 'tirage < part : le rayon se reflète', over: 'tirage ≥ part : le rayon entre', sure: 'réflexion totale : pas de tirage',
      count: (a: number, b: number) => `${a} sur ${b}`, expected: (a: number, b: number) => `${n(a)}, pour une part calculée de ${n(b)} au sample 0`,
      reflected: 'reflet', refracted: 'réfraction', other: 'pas de verre', index: 'indice',
    },
    en: {
      steps: [
        ['The hit point', 'The {{rouge:ray}} of sample 0 reaches the glass sphere at {{rose:P}}.'],
        ['In or out', 'The {{turquoise:normal}} always faces the {{rouge:ray}}. Front face: it goes from air to glass, the ratio of the indices is 1 / index. Back face: it leaves, and the ratio is inverted.'],
        ['The angles', 'The cosine of the angle of incidence is a dot product; the sine follows from it. Multiplied by the ratio, it gives the sine of the angle on the other side.'],
        ['The refracted {{rouge:direction}}', 'One piece along the surface, scaled by the ratio, and one piece along the {{turquoise:normal}}, which brings the length to 1.'],
        ['The way out', 'The {{rouge:ray}} goes through and hits the sphere from inside: same computation, with the ratio inverted.'],
        ['The share reflected', 'Head on, glass reflects r0. Schlick’s formula raises that share up to 1 as the angle gets grazing.'],
        ['The draw', 'A {{rouge:ray}} cannot be cut in two. We draw a number between 0 and 1: below the share reflected, it reflects; above, it goes in.'],
        ['The N samples', 'Each sample draws its own number. With enough samples, the proportion of reflections meets the computed share.'],
      ],
      keys: ['eye', 'hit point', 'normal', 'result of the line', 'intermediate steps'],
      none: 'Sample 0 of this pixel does not hit glass: pick a pixel on the left sphere.',
      front: 'front face: the ray goes in', back: 'back face: the ray goes out',
      total: 'ratio × sine > 1: no outgoing direction, total reflection',
      angles: (a: number, b: number) => `angle of incidence ${n(a)}°, outgoing angle ${n(b)}°`,
      tookReflect: 'in this sample, the draw picked the reflection (worked example 2); refraction would have given this',
      noExit: 'this sample does not hit a second glass surface: pick a pixel closer to the centre of the sphere',
      under: 'draw < share: the ray reflects', over: 'draw ≥ share: the ray goes in', sure: 'total reflection: no draw',
      count: (a: number, b: number) => `${a} out of ${b}`, expected: (a: number, b: number) => `${n(a)}, against a computed share of ${n(b)} at sample 0`,
      reflected: 'reflection', refracted: 'refraction', other: 'no glass', index: 'index',
    },
  };
  const tx = $derived(T[locale]);

  const balls = $derived<VecItem[]>(cs.spheres.filter((s) => s.radius < 100).map((s) => ({ kind: 'ball', c: [s.center.x, s.center.y, s.center.z] as V, r: s.radius, cls: s.material.type === 'dielectric' ? ('ciel' as Cls) : ('texte' as Cls) })));
  const allBalls = $derived(cs.spheres.filter((s) => s.radius < 100).flatMap((s) => ballFit([s.center.x, s.center.y, s.center.z], s.radius)));
  const suffix = (k: number) => (k ? '_1' : '');

  /** Le point touché, vu de près : la normale, le rayon qui arrive, et ce qu'on y ajoute. */
  function close(h: GlassHit, items: VecItem[], fit: V[], legend: VecScene['legend']): VecScene {
    const P = h.b.p;
    return {
      items: [
        { kind: 'vec', a: add(P, mul(h.unit, -1)), b: P, cls: 'pale', label: { text: 'unit', dy: 14 }, at: 'mid' },
        { kind: 'vec', a: P, b: add(P, h.b.normal), cls: 'turq', label: 'n' },
        ...items,
        { kind: 'dot', p: P, cls: 'rose', label: { text: h.b.k ? 'P_1' : 'P', dx: -8, dy: 16, anchor: 'end' } },
      ],
      fit: around([P, add(P, mul(h.unit, -1)), add(P, h.b.normal), ...fit], 0.1),
      legend,
      home: facing(crossV(h.unit, h.b.normal)),
    };
  }

  const steps = $derived.by<CaseStep[]>(() => {
    const h = hits.first;
    if (!h) return [];
    const { b } = h;
    const P = b.p;
    const x = hits.next;
    const eye = w.origin;
    const s = tx.steps;
    const outward = b.frontFace ? b.normal : mul(b.normal, -1);
    const refr = (g: GlassHit): VecScene =>
      g.total
        ? close(g, [{ kind: 'vec', a: g.b.p, b: add(g.b.p, g.reflected), cls: 'red', thick: true, label: 'reflect' }], [add(g.b.p, g.reflected)], [['pale', `index_ratio × sin_theta = ${n(g.sinOut)}`], ['red', `reflect = ${v3(g.reflected)}`]])
        : close(
            g,
            [
              { kind: 'vec', a: g.b.p, b: add(g.b.p, g.perp), cls: 'pale', dashed: true, label: { text: 'out_perp', dy: -8 } },
              { kind: 'vec', a: add(g.b.p, g.perp), b: add(g.b.p, g.refracted), cls: 'pale', dashed: true, label: { text: 'out_parallel', dx: 10 }, at: 'mid' },
              { kind: 'vec', a: g.b.p, b: add(g.b.p, g.refracted), cls: 'red', thick: true, label: { text: g.b.k ? 'direction_2' : 'direction_1', dy: 14 } },
            ],
            [add(g.b.p, g.refracted), add(g.b.p, g.perp)],
            [['pale', `out_perp = ${v3(g.perp)}`], ['pale', `out_parallel = ${v3(g.parallel)}`], ['red', `out = ${v3(g.refracted)}`]],
          );
    const overview = (items: VecItem[], fit: V[], legend: VecScene['legend']): VecScene => ({
      items: [...balls, ...items], fit: [eye, ...allBalls, ...fit], legend, axes: true,
    });
    const crossing: CaseStep[] = [
      {
        title: s[0][0], text: s[0][1],
        rows: [
          { code: 'direction', value: v3(b.dir) },
          { code: 't', value: n(b.t) },
          { code: `P = ${b.k ? 'origin' : 'eye'} + t × direction`, value: v3(P) },
        ],
        scene: overview([{ kind: 'vec', a: b.origin, b: P, cls: 'red', thick: true }, { kind: 'dot', p: P, cls: 'red', label: 'P' }, { kind: 'dot', p: eye, cls: 'or', label: { text: 'eye', dy: 18 } }], [], [['lime', `t = ${n(b.t)}`], ['red', `P = ${v3(P)}`]]),
      },
      {
        title: s[1][0], text: s[1][1],
        rows: [
          { code: 'outward = (P − center) × (1 / radius)', value: v3(outward) },
          { code: 'direction · outward', value: n(dot(b.dir, outward)) },
          { code: b.frontFace ? tx.front : tx.back, detail: true },
          { code: 'n', value: v3(b.normal) },
          { code: b.frontFace ? 'index_ratio = 1 / glass_index' : 'index_ratio = glass_index', value: n(h.ratio) },
        ],
        scene: {
          items: [
            { kind: 'ball', c: b.center, r: b.radius, cls: 'ciel' },
            { kind: 'vec', a: b.center, b: P, cls: 'vert', label: 'P − center', at: 'mid' },
            { kind: 'vec', a: add(P, mul(h.unit, -4)), b: P, cls: 'pale', label: 'direction', at: 'mid' },
            { kind: 'vec', a: P, b: add(P, mul(b.normal, 2.5)), cls: 'red', thick: true, label: 'n' },
            { kind: 'dot', p: P, cls: 'rose', label: { text: 'P', dy: 18 } },
            { kind: 'dot', p: b.center, cls: 'violet', r: 3.5 },
          ],
          fit: [...ballFit(b.center, b.radius), add(P, mul(h.unit, -4)), add(P, mul(b.normal, 2.5))],
          legend: [['pale', b.frontFace ? tx.front : tx.back], ['red', `n = ${v3(b.normal)}`]],
          home: facing(crossV(h.unit, b.normal)),
        },
      },
      {
        title: s[2][0], text: s[2][1],
        rows: [
          { code: 'unit = unit_vector(direction)', value: v3(h.unit) },
          { code: 'cos_theta = −unit · n', value: n(h.cos) },
          { code: 'sin_theta = √(1 − cos_theta²)', value: n(h.sin) },
          { code: 'index_ratio × sin_theta', value: n(h.sinOut) },
          { code: h.total ? tx.total : tx.angles(h.degIn, h.degOut), detail: true },
        ],
        scene: close(h, [{ kind: 'vec', a: P, b: add(P, mul(b.normal, h.cos)), cls: 'red', thick: true, label: { text: 'cos_theta', dx: 12, anchor: 'start', dy: 6 } }, { kind: 'vec', a: add(P, mul(b.normal, h.cos)), b: add(P, mul(h.unit, -1)), cls: 'red', dashed: true, tip: false, label: 'sin_theta', at: 'mid' }], [], [['red', `cos_theta = ${n(h.cos)}   sin_theta = ${n(h.sin)}`]]),
      },
      {
        title: s[3][0], text: s[3][1],
        rows: h.total
          ? [{ code: tx.total, detail: true }, { code: 'direction_1 = reflect(unit, n)', value: v3(h.reflected) }]
          : [
              ...(h.took === 'reflect' ? [{ code: tx.tookReflect, detail: true }] : []),
              { code: 'out_perp = index_ratio × (unit + cos_theta × n)', value: v3(h.perp) },
              { code: 'out_parallel = −√(1 − |out_perp|²) × n', value: v3(h.parallel) },
              { code: 'direction_1 = out_perp + out_parallel', value: v3(h.refracted) },
            ],
        scene: refr(h),
      },
      {
        title: s[4][0], text: s[4][1],
        rows: x
          ? [
              { code: 't_1', value: n(x.b.t) },
              { code: 'P_1', value: v3(x.b.p) },
              { code: x.b.frontFace ? tx.front : tx.back, detail: true },
              { code: 'index_ratio_1', value: n(x.ratio) },
              { code: x.total ? tx.total : tx.angles(x.degIn, x.degOut), detail: true },
              { code: 'direction_2', value: v3(x.b.out ?? x.refracted) },
            ]
          : [{ code: tx.noExit, detail: true }],
        scene: x
          ? {
              items: [
                { kind: 'ball', c: x.b.center, r: x.b.radius, cls: 'ciel' },
                { kind: 'vec', a: add(P, mul(h.unit, -5)), b: P, cls: 'pale' },
                { kind: 'vec', a: P, b: x.b.p, cls: 'red', label: { text: 'direction_1', dy: 14 }, at: 'mid' },
                { kind: 'vec', a: x.b.p, b: add(x.b.p, mul(x.b.out ?? x.refracted, 5)), cls: 'red', thick: true, label: 'direction_2' },
                { kind: 'vec', a: x.b.p, b: add(x.b.p, mul(x.b.normal, 2.5)), cls: 'turq', label: 'n_1' },
                { kind: 'dot', p: P, cls: 'rose', label: { text: 'P', dy: 18 } },
                { kind: 'dot', p: x.b.p, cls: 'rose', label: { text: 'P_1', dy: 18 } },
              ],
              fit: [...ballFit(x.b.center, x.b.radius), add(P, mul(h.unit, -5)), add(x.b.p, mul(x.b.out ?? x.refracted, 5))],
              home: facing(crossV(h.unit, b.normal)),
              legend: [['lime', `t${suffix(1)} = ${n(x.b.t)}`], ['red', `direction_2 = ${v3(x.b.out ?? x.refracted)}`]],
            }
          : undefined,
      },
    ];
    const reflectTaken = h.took === 'reflect';
    const mean = pixelMean(cs, i, j);
    const share: CaseStep[] = [
      {
        title: s[5][0], text: s[5][1],
        rows: [
          { code: 'cos_theta = −unit · n', value: n(h.cos) },
          { code: 'index_ratio', value: n(h.ratio) },
          { code: 'r0 = ((1 − index_ratio) / (1 + index_ratio))²', value: n(h.r0) },
          ...(h.total ? [{ code: tx.total, detail: true }] : []),
          { code: h.total ? 'share' : 'share = r0 + (1 − r0) × (1 − cos_theta)⁵', value: n(h.share) },
        ],
      },
      {
        title: s[6][0], text: s[6][1],
        rows: h.total
          ? [{ code: tx.sure, detail: true }, { code: 'direction_1 = reflect(unit, n)', value: v3(h.reflected) }]
          : [
              { code: 'share', value: n(h.share) },
              { code: 'draw = random_double()', value: n(b.nextRandom) },
              { code: reflectTaken ? tx.under : tx.over, detail: true },
              { code: `direction_1 = ${reflectTaken ? 'reflect' : 'refract'}(…)`, value: v3(reflectTaken ? h.reflected : h.refracted) },
            ],
        scene: close(
          h,
          h.total
            ? [{ kind: 'vec', a: P, b: add(P, h.reflected), cls: 'red', thick: true, label: 'reflect' }]
            : [
                { kind: 'vec', a: P, b: add(P, h.reflected), cls: reflectTaken ? 'red' : 'pale', thick: reflectTaken, dashed: !reflectTaken, label: 'reflect' },
                { kind: 'vec', a: P, b: add(P, h.refracted), cls: reflectTaken ? 'pale' : 'red', thick: !reflectTaken, dashed: reflectTaken, label: { text: 'refract', dy: 14 } },
              ],
          [add(P, h.reflected), ...(h.total ? [] : [add(P, h.refracted)])],
          [['pale', `share = ${n(h.share)}   draw = ${h.total ? '—' : n(b.nextRandom)}`], ['red', h.total ? tx.sure : reflectTaken ? tx.under : tx.over]],
        ),
      },
      {
        title: s[7][0], text: s[7][1],
        rows: [
          { code: tx.reflected, value: tx.count(nReflect, nGlass) },
          { code: tx.expected(nReflect / Math.max(1, nGlass), h.share), detail: true },
          { code: 'pixel_color', value: v3(mean), sw: mean },
        ],
      },
    ];
    return part === 'cross' ? crossing : share;
  });
  const keys = $derived<[Cls, string][]>((['or', 'rose', 'turq', 'red', 'pale'] as Cls[]).map((c, k) => [c, tx.keys[k]]));
  const DEFINED = {
    cross: { direction: 0, t: 0, P: 0, outward: 1, n: 1, index_ratio: 1, unit: 2, cos_theta: 2, sin_theta: 2, out_perp: 3, out_parallel: 3, direction_1: 3, t_1: 4, P_1: 4, index_ratio_1: 4 },
    share: { cos_theta: 0, index_ratio: 0, r0: 0, share: 0, draw: 1, direction_1: 1 },
  };
  const indexNow = $derived(Number(values.index));
</script>

<StepCase {locale} id="glass-{part}" {cs} {steps} start={part === 'cross' ? 0 : 5} definedAt={DEFINED[part]} {keys} none={hits.first ? undefined : tx.none}>
  {#snippet controls()}
    <span class="lbl">{tx.index}{locale === 'fr' ? ' :' : ':'}</span>
    {#each [0.75, 1.33, 1.5, 2.4] as v (v)}
      <button class:on={Math.abs(indexNow - v) < 0.001} onclick={() => (values = { ...values, index: v })}>{locale === 'fr' ? String(v).replace('.', ',') : v}</button>
    {/each}
  {/snippet}
  {#snippet extra(k)}
    {#if part === 'share' && k === 0 && hits.first}
      <FresnelCurve {locale} framed deg={hits.first.degIn} ratio={hits.first.ratio} />
    {:else if part === 'share' && k === 2}
      <div class="draws">
        {#each draws as d, s (s)}
          <span class="d" class:reflect={d.took === 'reflect'} title="sample {s} : {d.took === 'reflect' ? tx.reflected : d.took ? tx.refracted : tx.other}"><i style:background={shownColor(cs, d.color)}></i>{d.took === 'reflect' ? '↗' : d.took ? '↘' : '·'}</span>
        {/each}
      </div>
      <p class="how"><b>↗</b> {tx.reflected} · ↘ {tx.refracted}</p>
    {/if}
  {/snippet}
</StepCase>

<style>
  .draws { display: flex; flex-wrap: wrap; gap: 5px; max-width: 420px; padding: 10px; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; margin: 4px 0; }
  .d { display: inline-flex; flex-direction: column; align-items: center; width: 34px; font: 600 14px var(--font-mono); color: var(--pale); }
  .d i { width: 28px; height: 28px; border-radius: 5px; border: 1px solid var(--border); }
  .d.reflect { color: var(--rouge); }
  .d.reflect i { outline: 2px solid var(--rouge); }
  .how { margin: 0 0 6px; color: var(--text-dim); font-size: 0.8rem; }
  .how b { color: var(--rouge); }
</style>
