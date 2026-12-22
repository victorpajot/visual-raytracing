<script lang="ts">
  /**
   * Étape 13, les deux cas pratiques, pour le pixel choisi et la sphère mobile qu'il voit :
   *  - instant : l'instant de deux samples, la sphère placée à cet instant, touchée ou non ;
   *  - length : la longueur du flou en pixels, et la part des samples qui voient la sphère.
   */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import { centerAt, compileScene, getRay, hitWorld, type CompiledScene } from '../../engine/cpu/tracer';
  import { Rng, sampleSeed } from '../../engine/rng';
  import { step } from '../../steps/13-mouvement/index';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { keepPick, motionVisit, pick } from './pick.svelte';
  import { add, dot, mul, n, sub, v3, type V } from './rayPixel';
  import { ballFit, facing, crossV, type Cls, type VecItem } from './vecScene';
  import { pixelMean, tup, walkOf } from './walk';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'instant' | 'length' } = $props();

  const T = {
    fr: {
      steps: [
        ["L'instant du sample 0", "Un nombre au hasard, ramené entre l'ouverture et la fermeture de l'obturateur."],
        ['La sphère à cet instant', "Elle a fait cette fraction du trajet entre ses deux positions."],
        ['Touchée ou non', "Le calcul de la leçon sur la sphère, avec ce centre. Un discriminant négatif veut dire que le {{rouge:rayon}} passe à côté."],
        ['Le sample 1', "Même pixel, autre instant : la sphère n'est plus au même endroit."],
        ['Le pixel', "La moyenne de tous les samples mélange la couleur de la sphère et celle de ce qu'il y a derrière."],
        ['Le trajet pendant la pose', "La sphère n'est filmée que pendant la durée de pose : on ne garde que cette part du déplacement."],
        ["La taille d'un pixel, à cette distance", "Un pixel couvre une surface d'autant plus grande qu'on regarde loin. On connaît sa taille sur le plan de netteté, on l'agrandit dans le rapport des distances."],
        ['La longueur du flou', "Le trajet, compté en pixels."],
        ['La part des samples', "On compte les samples dont le {{rouge:rayon}} touche cette sphère en premier : c'est la part de la pose pendant laquelle elle cache le fond."],
      ],
      keys: ['positions de la sphère', 'rayon', 'point touché'], hit: 'la sphère est touchée', miss: 'le rayon passe à côté de la sphère', hidden: 'autre chose est touché avant',
      none: "Aucun sample de ce pixel ne voit une sphère mobile. Choisis un pixel sur une petite sphère floue.",
      shutter: 'durée de pose', count: (a: number, b: number) => `${a} sur ${b}`,
    },
    en: {
      steps: [
        ['The instant of sample 0', 'A random number, brought between the opening and the closing of the shutter.'],
        ['The sphere at that instant', 'It has covered that fraction of the path between its two positions.'],
        ['Hit or not', 'The computation of the sphere lesson, with this centre. A negative discriminant means that the {{rouge:ray}} passes beside it.'],
        ['Sample 1', 'Same pixel, another instant: the sphere is no longer in the same place.'],
        ['The pixel', 'The mean of all the samples mixes the colour of the sphere with that of what lies behind.'],
        ['The path during the exposure', 'The sphere is only filmed during the exposure: we keep that share of the displacement.'],
        ['The size of a pixel, at that distance', 'The further we look, the larger the area a pixel covers. We know its size on the focus plane, and enlarge it by the ratio of the distances.'],
        ['The length of the blur', 'The path, counted in pixels.'],
        ['The share of the samples', 'We count the samples whose {{rouge:ray}} hits this sphere first: it is the share of the exposure during which it hides the background.'],
      ],
      keys: ['positions of the sphere', 'ray', 'hit point'], hit: 'the sphere is hit', miss: 'the ray passes beside the sphere', hidden: 'something else is hit first',
      none: 'No sample of this pixel sees a moving sphere. Pick a pixel on a small blurred sphere.',
      shutter: 'exposure', count: (a: number, b: number) => `${a} of ${b}`,
    },
  };
  const tx = $derived(T[locale]);
  const cs = $derived(compileScene(step.scene(values)));

  /** Le rayon de caméra du sample s, et l'objet qu'il touche en premier. */
  function first(c: CompiledScene, a: number, b: number, s: number) {
    const ray = getRay(c.camera, a, b, new Rng(sampleSeed(c.scene.render.seed, b * c.camera.imageWidth + a, s)));
    return { ray, prim: hitWorld(c, ray, c.scene.render.tMin, Infinity)?.primIndex ?? -1 };
  }
  /** La sphère mobile que voient le plus de samples, et combien. */
  function mover(c: CompiledScene, a: number, b: number, N: number) {
    const seen = new Map<number, number>();
    for (let s = 0; s < N; s++) {
      const { prim } = first(c, a, b, s);
      if (prim >= 0 && c.objects[prim].motion) seen.set(prim, (seen.get(prim) ?? 0) + 1);
    }
    let best = -1, hits = 0;
    for (const [p, k] of seen) if (k > hits) { best = p; hits = k; }
    return { best, hits };
  }
  /** Un pixel du premier plan que la sphère couvre environ la moitié du temps : le sample 0 la touche, pas le sample 1. */
  function halfCovered(c: CompiledScene) {
    const { imageWidth: W, imageHeight: H } = c.camera;
    let best = { i: W >> 1, j: (H * 3) >> 2 }, low = Infinity;
    for (let b = 16; b < 31; b++)
      for (let a = 2; a < 62; a++) {
        const i = Math.floor((a * W) / 64), j = Math.floor((b * H) / 36);
        const p0 = first(c, i, j, 0).prim;
        if (p0 < 0 || !c.objects[p0].motion || first(c, i, j, 1).prim === p0) continue;
        const { best: m, hits } = mover(c, i, j, 16);
        const cost = m === p0 ? Math.abs(hits - 8) - 3 * c.objects[m].motion!.length() : Infinity;
        if (cost < low) { low = cost; best = { i, j }; }
      }
    return best;
  }
  $effect.pre(() => {
    keepPick(cs.camera.imageWidth, cs.camera.imageHeight);
    untrack(() => {
      if (motionVisit.done) return;
      motionVisit.done = true;
      Object.assign(pick, halfCovered(cs));
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));
  const N = $derived(cs.scene.render.samplesPerPixel);
  const seen = $derived(mover(cs, i, j, Math.max(N, 32)));

  const steps = $derived.by<CaseStep[]>(() => {
    if (seen.best < 0) return [];
    const s = tx.steps, ball = cs.objects[seen.best], R = ball.radius;
    const motion = tup(ball.motion!), c1 = tup(ball.center), c2 = add(c1, motion);
    const close = cs.scene.camera.shutterClose!;
    const line = (k: number, rows: CaseStep['rows'], scene?: CaseStep['scene']): CaseStep => ({ title: s[k][0], text: s[k][1], rows, scene });

    /** Le rayon d'un sample face à la sphère, à son instant. */
    const shot = (k: number) => {
      const { ray, prim } = first(cs, i, j, k);
      const o = tup(ray.origin), d = tup(ray.direction), time = ray.time ?? 0;
      const c = tup(centerAt(ball, time)), oc = sub(c, o);
      const a = dot(d, d), h = dot(d, oc), cc = dot(oc, oc) - R * R, disc = h * h - a * cc;
      const t = disc < 0 ? h / a : (h - Math.sqrt(disc)) / a;
      return { o, d, time, c, a, h, cc, disc, t, p: add(o, mul(d, t)), verdict: disc < 0 ? tx.miss : prim === seen.best ? tx.hit : tx.hidden, prim };
    };
    const ghosts: VecItem[] = [{ kind: 'ball', c: c1, r: R, cls: 'violet', dashed: true }, { kind: 'ball', c: c2, r: R, cls: 'violet', dashed: true }];
    const track: VecItem = { kind: 'vec', a: c1, b: c2, cls: 'violet' };
    const fit = [...ballFit(c1, R), ...ballFit(c2, R)];
    const front = (d: V) => { const f = facing(crossV(d, [0, 1, 0])); return { yaw: f.yaw + 0.35, pitch: 0.12 }; };
    const seenBall = (q: ReturnType<typeof shot>, k: number): VecItem[] => {
      const dir = mul(q.d, 1 / Math.hypot(...q.d));
      return [
        ...ghosts, { kind: 'ball', c: q.c, r: R, cls: 'texte' }, { kind: 'dot', p: q.c, cls: 'violet', label: 'center' },
        { kind: 'vec', a: add(q.p, mul(dir, -2.4 * R)), b: q.disc < 0 ? add(q.p, mul(dir, 2 * R)) : q.p, cls: 'red', thick: true, label: { text: `direction_${k}` }, at: 'mid' },
        ...(q.disc < 0 ? [] : [{ kind: 'dot', p: q.p, cls: 'rose', label: 'P' } as VecItem]),
      ];
    };
    const q0 = shot(0), q1 = shot(1);
    if (part === 'instant') {
      const mean = pixelMean(cs, i, j), w0 = walkOf(cs, i, j, 0), w1 = walkOf(cs, i, j, 1);
      return [
        line(0, [
          { code: 'shutter_open, shutter_close', value: `0, ${n(close)}` },
          { code: 'random_double()', value: close ? n(q0.time / close) : '–' },
          { code: 'time = shutter_open + (shutter_close − shutter_open) × random_double()', value: n(q0.time) },
        ]),
        line(1, [
          { code: 'center1', value: v3(c1) }, { code: 'center2', value: v3(c2) },
          { code: 'center2 − center1', value: v3(motion) },
          { code: 'center = center1 + time × (center2 − center1)', value: v3(q0.c) },
        ], {
          items: [...ghosts, track, { kind: 'dot', p: c1, cls: 'violet', label: 'center1' }, { kind: 'dot', p: c2, cls: 'violet', label: 'center2' }, { kind: 'ball', c: q0.c, r: R, cls: 'texte' }, { kind: 'dot', p: q0.c, cls: 'red', label: 'center' }],
          fit, legend: [['red', `center = ${v3(q0.c)}`]], home: front(q0.d),
        }),
        line(2, [
          { code: 'oc = center − origin_0', value: v3(sub(q0.c, q0.o)) },
          { code: 'a = direction_0 · direction_0', value: n(q0.a) }, { code: 'h = direction_0 · oc', value: n(q0.h) }, { code: 'c = oc · oc − radius²', value: n(q0.cc) },
          { code: 'discriminant = h² − a × c', value: n(q0.disc) },
          ...(q0.disc < 0 ? [] : [{ code: 't = (h − √discriminant) / a', value: n(q0.t) }]),
          { code: q0.verdict, detail: true },
        ], { items: seenBall(q0, 0), fit, legend: [['violet', `center = ${v3(q0.c)}`]], home: front(q0.d) }),
        line(3, [
          { code: 'time', value: n(q1.time) }, { code: 'center', value: v3(q1.c) }, { code: 'discriminant', value: n(q1.disc) }, { code: q1.verdict, detail: true },
        ], { items: seenBall(q1, 1), fit, legend: [['violet', `center = ${v3(q1.c)}`]], home: front(q1.d) }),
        line(4, [
          { code: 'color_0', value: v3(w0.color), sw: w0.color }, { code: 'color_1', value: v3(w1.color), sw: w1.color },
          { code: `pixel_color = (color_0 + … + color_${N - 1}) / ${N}`, value: v3(mean), sw: mean },
        ]),
      ];
    }
    const travel = Math.hypot(...motion) * close, g = cs.camera;
    const depth = -dot(sub(c1, tup(g.center)), tup(g.w)), F = cs.scene.camera.focusDist, px = Math.hypot(...tup(g.pixelDeltaV));
    const size = (px * depth) / F, hits = N >= 32 ? seen.hits : mover(cs, i, j, N).hits;
    return [
      line(5, [
        { code: 'shutter_close − shutter_open', value: n(close) },
        { code: 'path = (shutter_close − shutter_open) × |center2 − center1|', value: n(travel) },
      ], { items: [...ghosts, track, { kind: 'vec', a: c1, b: add(c1, mul(motion, close)), cls: 'red', thick: true, label: 'path' }], fit, legend: [['red', `path = ${n(travel)}`]], home: front(q0.d) }),
      line(6, [
        { code: 'depth = −(center1 − lookfrom) · w', value: n(depth) }, { code: 'focus_dist', value: n(F) }, { code: '|pixel_delta_v|', value: n(px) },
        { code: 'pixel_size = |pixel_delta_v| × depth / focus_dist', value: n(size) },
      ]),
      line(7, [{ code: 'blur = path / pixel_size', value: `${n(travel / size)} px` }]),
      line(8, [{ code: 'hits', value: tx.count(hits, N) }, { code: 'share = hits / samples_per_pixel', value: n(hits / N) }]),
    ];
  });
  const DEFINED = {
    instant: { time: 0, center1: 1, center2: 1, center: 1, discriminant: 2, color_0: 4 } as Record<string, number>,
    length: { path: 0, depth: 1, pixel_size: 1 } as Record<string, number>,
  };
  const KEYS: Cls[] = ['violet', 'red', 'rose'];
  const keys = $derived(KEYS.map((c, k): [Cls, string] => [c, tx.keys[k]]));
</script>

<StepCase {locale} id="mot-{part}" {cs} {steps} start={part === 'instant' ? 0 : 5} definedAt={DEFINED[part]} {keys} none={steps.length ? undefined : tx.none}>
  {#snippet controls()}
    <span class="lbl">{tx.shutter}{locale === 'fr' ? ' :' : ':'}</span>
    {#each [0, 0.25, 0.5, 1] as a (a)}<button class:on={values.shutter === a} onclick={() => (values.shutter = a)}>{a}</button>{/each}
  {/snippet}
</StepCase>
