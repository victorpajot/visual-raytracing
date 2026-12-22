<script lang="ts">
  /**
   * Étape 11, les deux cas pratiques, pour le pixel choisi :
   *  - rays : deux samples, deux origines sur le disque, le même point du plan de netteté ;
   *  - blur : la largeur de la tache là où se trouve l'objet, en pixels.
   */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import { compileScene } from '../../engine/cpu/tracer';
  import { Rng, sampleSeed } from '../../engine/rng';
  import { randomInUnitDisk } from '../../engine/vec3';
  import { fStop, lensRadius, step } from '../../steps/11-defocus/index';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { CAMERA_VIEW, ballsOf, camFrame } from './cameraDraw';
  import { defocusVisit, keepPick, pick } from './pick.svelte';
  import { add, dot, mul, n, sub, v3, type V } from './rayPixel';
  import { facing, type Cls, type VecItem, type VecScene } from './vecScene';
  import { tup, walkOf } from './walk';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'rays' | 'blur' } = $props();

  const T = {
    fr: {
      steps: [
        ['Le disque', "Un cône d'angle defocus_angle, la pointe sur le plan de netteté : sa base, autour de l'{{or:œil}}, est le disque."],
        ['Le point du plan de netteté', "Le calcul de la leçon précédente, mais l'image est posée sur le plan de netteté : à la distance focus_dist, et agrandie d'autant."],
        ['Le {{rouge:rayon}} du sample 0', "Un point tiré dans le disque donne l'origine. La {{rouge:direction}} va de cette origine au point du plan de netteté."],
        ['Le {{rouge:rayon}} du sample 1', "Autre tirage, autre origine. La {{rouge:direction}} change aussi, pour viser le même pixel."],
        ['Là où ils se croisent', "À {{lime:t}} = 1, les deux {{rouge:rayons}} sont sur le plan de netteté, dans le même pixel. Avant et après ce plan, ils sont écartés, et touchent des points différents."],
        ["La profondeur de l'objet", "La distance qui compte se mesure le long de l'axe de visée, pas le long du {{rouge:rayon}} : le plan de netteté est perpendiculaire à cet axe."],
        ['La largeur de la tache', "Par triangles semblables : la tache a la taille du disque contre l'{{or:œil}}, zéro sur le plan de netteté, et s'élargit de nouveau derrière."],
        ['En pixels', "On ramène la tache sur le plan de netteté, où l'on connaît la taille d'un pixel. En dessous d'un pixel, l'objet paraît net."],
      ],
      keys: ['œil et disque', 'image sur le plan de netteté', 'résultat de la ligne', 'pas intermédiaires'],
      off: "Avec un angle de défocus nul, le disque est un point : tous les rayons partent de l'œil. Ouvre l'angle pour suivre le calcul.",
      miss: 'le rayon ne touche rien : la profondeur est infinie, choisis un pixel sur un objet',
      gap: (a: number, b: number) => `écart au plan de netteté : ${n(a)} ; écart aux points touchés : ${n(b)}`,
      stop: (N: number) => `soit f/${n(Number(N.toPrecision(2)))} pour cette focale (focale / diamètre du disque)`,
      front: "l'objet est devant le plan de netteté", behind: "l'objet est derrière le plan de netteté", angle: 'angle',
    },
    en: {
      steps: [
        ['The disk', 'A cone of angle defocus_angle, its tip on the focus plane: its base, around the {{or:eye}}, is the disk.'],
        ['The point on the focus plane', 'The computation of the previous lesson, but the image is laid on the focus plane: at the distance focus_dist, and enlarged to match.'],
        ['The {{rouge:ray}} of sample 0', 'A point drawn in the disk gives the origin. The {{rouge:direction}} goes from that origin to the point on the focus plane.'],
        ['The {{rouge:ray}} of sample 1', 'Another draw, another origin. The {{rouge:direction}} changes too, to aim at the same pixel.'],
        ['Where they cross', 'At {{lime:t}} = 1, both {{rouge:rays}} are on the focus plane, in the same pixel. Before and after that plane, they are apart, and hit different points.'],
        ['The depth of the object', 'The distance that matters is measured along the line of sight, not along the {{rouge:ray}}: the focus plane is perpendicular to that axis.'],
        ['The width of the spot', 'By similar triangles: the spot is as large as the disk next to the {{or:eye}}, zero on the focus plane, and widens again behind it.'],
        ['In pixels', 'We bring the spot back to the focus plane, where the size of a pixel is known. Below one pixel, the object looks sharp.'],
      ],
      keys: ['eye and disk', 'image on the focus plane', 'result of the line', 'intermediate steps'],
      off: 'With a zero defocus angle, the disk is a point: all the rays leave from the eye. Open the angle to follow the computation.',
      miss: 'the ray hits nothing: the depth is infinite, pick a pixel on an object',
      gap: (a: number, b: number) => `gap on the focus plane: ${n(a)}; gap between the hit points: ${n(b)}`,
      stop: (N: number) => `that is f/${n(Number(N.toPrecision(2)))} for this focal length (focal length / disk diameter)`,
      front: 'the object is in front of the focus plane', behind: 'the object is behind the focus plane', angle: 'angle',
    },
  };
  const tx = $derived(T[locale]);

  const cs = $derived(compileScene(step.scene(values)));
  $effect.pre(() => {
    const { imageWidth, imageHeight } = cs.camera;
    keepPick(imageWidth, imageHeight);
    untrack(() => {
      if (defocusVisit.done) return;
      defocusVisit.done = true;
      Object.assign(pick, { i: Math.floor(0.24 * imageWidth), j: Math.floor(0.68 * imageHeight) });
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));

  /** Le tirage dans le disque du sample s : le troisième appel au hasard, après le décalage dans le pixel. */
  function diskDraw(s: number): [number, number] {
    const rng = new Rng(sampleSeed(cs.scene.render.seed, j * cs.camera.imageWidth + i, s));
    rng.random();
    rng.random();
    const p = randomInUnitDisk(rng);
    return [p.x, p.y];
  }

  const steps = $derived.by<CaseStep[]>(() => {
    const s = tx.steps;
    const g = cs.camera, cam = cs.scene.camera;
    const f = camFrame(cs);
    const F = cam.focusDist, R = lensRadius(values);
    if (!(R > 0)) return [];
    const balls = ballsOf(cs);
    const du = tup(g.pixelDeltaU), dv = tup(g.pixelDeltaV), p00 = tup(g.pixel00);
    const at = (a: number, b: number): V => add(tup(g.viewportUpperLeft), add(mul(du, a * g.imageWidth), mul(dv, b * g.imageHeight)));
    const plane = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];
    const focusCenter = add(f.eye, mul(f.w, -F));
    const disk = Array.from({ length: 40 }, (_, k): V => {
      const a = (k * Math.PI) / 20;
      return add(f.eye, add(mul(f.u, R * Math.cos(a)), mul(f.v, R * Math.sin(a))));
    });
    const diskItem: VecItem = { kind: 'poly', pts: disk, cls: 'or' };
    const planeItem: VecItem = { kind: 'poly', pts: plane, cls: 'ciel' };
    const eyeDot: VecItem = { kind: 'dot', p: f.eye, cls: 'or', r: 3.5 };
    const w0 = walkOf(cs, i, j, 0), w1 = walkOf(cs, i, j, 1);
    const p0 = add(w0.origin, w0.dir), p1 = add(w1.origin, w1.dir);
    const hit0 = w0.bounces[0], hit1 = w1.bounces[0];
    const side = facing(f.u);
    const center = add(add(p00, mul(du, i)), mul(dv, j));

    const one = (k: 0 | 1): CaseStep => {
      const w = k ? w1 : w0, [x, y] = diskDraw(k), p = k ? p1 : p0;
      const items: VecItem[] = [diskItem, eyeDot, { kind: 'vec', a: f.eye, b: w.origin, cls: 'pale' }];
      if (k) items.push({ kind: 'dot', p: w0.origin, cls: 'pale', r: 4, label: 'origin_0' });
      items.push({ kind: 'vec', a: w.origin, b: add(w.origin, mul(w.dir, (3 * R) / Math.hypot(...w.dir))), cls: 'red', thick: true, label: `direction_${k}` }, { kind: 'dot', p: w.origin, cls: 'red', label: `origin_${k}` });
      return {
        title: s[2 + k][0], text: s[2 + k][1],
        rows: [
          { code: 'x, y = random_in_unit_disk()', value: `${n(x)}, ${n(y)}` },
          { code: `origin_${k} = lookfrom + x × disk_radius × u + y × disk_radius × v`, value: v3(w.origin) },
          ...(k ? [{ code: 'pixel_sample_1', value: v3(p) }] : []),
          { code: `direction_${k} = pixel_sample${k ? '_1' : ''} − origin_${k}`, value: v3(w.dir) },
        ],
        scene: { items, fit: [...disk, add(w.origin, mul(w.dir, (3 * R) / Math.hypot(...w.dir)))], legend: [['pale', `x, y = ${n(x)}, ${n(y)}`], ['red', `origin_${k} = ${v3(w.origin)}`], ['red', `direction_${k} = ${v3(w.dir)}`]], home: { yaw: side.yaw + 0.7, pitch: 0.3 } },
      };
    };

    const end0 = hit0?.p ?? add(w0.origin, mul(w0.dir, 1.6)), end1 = hit1?.p ?? add(w1.origin, mul(w1.dir, 1.6));
    const beyond = (w: typeof w0, e: V) => (dot(sub(e, w.origin), mul(f.w, -1)) < F ? add(w.origin, w.dir) : e);
    const rays: CaseStep[] = [
      {
        title: s[0][0], text: s[0][1],
        rows: [
          { code: 'defocus_angle / 2', value: `${n(cam.defocusAngle / 2)}°` },
          { code: 'focus_dist', value: n(F) },
          { code: 'disk_radius = focus_dist × tan(defocus_angle / 2)', value: n(R) },
          { code: tx.stop(fStop(values)), detail: true },
        ],
        scene: {
          items: [
            { kind: 'vec', a: focusCenter, b: add(f.eye, mul(f.v, R)), cls: 'pale', tip: false, dashed: true },
            { kind: 'vec', a: focusCenter, b: add(f.eye, mul(f.v, -R)), cls: 'pale', tip: false, dashed: true },
            { kind: 'vec', a: f.eye, b: focusCenter, cls: 'pale', tip: false, label: 'focus_dist', at: 'mid' },
            { kind: 'vec', a: at(0.5, 0), b: at(0.5, 1), cls: 'ciel', tip: false },
            diskItem,
            { kind: 'vec', a: f.eye, b: add(f.eye, mul(f.v, R)), cls: 'red', thick: true, tip: false, label: 'disk_radius' },
            eyeDot,
          ],
          fit: [...disk, focusCenter, at(0.5, 0), at(0.5, 1)],
          legend: [['red', `disk_radius = ${n(R)}`]],
          home: { yaw: side.yaw + 0.12, pitch: side.pitch },
        },
      },
      {
        title: s[1][0], text: s[1][1],
        rows: [
          { code: 'plane_height = sensor_height × focus_dist / focal_length', value: n(g.viewportHeight) },
          { code: 'pixel_delta_u', value: v3(du) },
          { code: 'pixel_delta_v', value: v3(dv) },
          { code: `pixel_center = pixel00 + ${i} × pixel_delta_u + ${j} × pixel_delta_v`, value: v3(center) },
          { code: 'pixel_sample = pixel_center + offset', value: v3(p0) },
        ],
        scene: {
          items: [...balls.items, ...plane.map((c): VecItem => ({ kind: 'vec', a: f.eye, b: c, cls: 'pale', tip: false, dashed: true })), planeItem, { kind: 'poly', pts: f.corners, cls: 'ciel', dashed: true }, { kind: 'dot', p: p0, cls: 'red', label: 'pixel_sample' }, { ...eyeDot, label: 'eye' } as VecItem],
          fit: [...balls.fit, ...plane, f.eye],
          legend: [['red', `pixel_sample = ${v3(p0)}`]],
          home: CAMERA_VIEW,
        },
      },
      one(0),
      one(1),
      {
        title: s[4][0], text: s[4][1],
        rows: [
          { code: 'origin_0 + 1 × direction_0', value: v3(p0) },
          { code: 'origin_1 + 1 × direction_1', value: v3(p1) },
          ...(hit0 ? [{ code: 't_0', value: n(hit0.t) }, { code: 'P_0', value: v3(hit0.p) }] : []),
          ...(hit1 ? [{ code: 't_1', value: n(hit1.t) }, { code: 'P_1', value: v3(hit1.p) }] : []),
          ...(hit0 && hit1 ? [{ code: tx.gap(Math.hypot(...sub(p0, p1)), Math.hypot(...sub(hit0.p, hit1.p))), detail: true }] : []),
        ],
        scene: {
          items: [...balls.items, planeItem, diskItem, { kind: 'vec', a: w0.origin, b: beyond(w0, end0), cls: 'red' }, { kind: 'vec', a: w1.origin, b: beyond(w1, end1), cls: 'red', dashed: true }, { kind: 'dot', p: p0, cls: 'ciel', r: 4, label: 't = 1' }, ...(hit0 ? [{ kind: 'dot', p: hit0.p, cls: 'rose', label: 'P_0' } as VecItem] : []), ...(hit1 ? [{ kind: 'dot', p: hit1.p, cls: 'rose', label: 'P_1' } as VecItem] : [])],
          fit: [...disk, ...balls.fit, ...plane],
          legend: [['rose', `P_0 = ${hit0 ? v3(hit0.p) : '–'}`], ['rose', `P_1 = ${hit1 ? v3(hit1.p) : '–'}`]],
          home: CAMERA_VIEW,
        },
      },
    ];
    if (part === 'rays') return rays;

    if (!hit0) return [];
    const z = dot(sub(hit0.p, f.eye), mul(f.w, -1));
    const width = 2 * R * (Math.abs(z - F) / F);
    const onPlane = (width * F) / z;
    const px = Math.hypot(...du);
    const axisP = add(f.eye, mul(f.w, -z));
    const edge = (k: number): V => add(f.eye, mul(f.v, k * R));
    // Le bord du cône à la profondeur z : il va du bord du disque à la pointe, puis s'ouvre de l'autre côté.
    const coneAt = (k: number, d: number): V => add(add(f.eye, mul(f.w, -d)), mul(f.v, k * R * (1 - d / F)));
    const far = Math.max(z, F) * 1.08;
    const profile = (items: VecItem[], legend: VecScene['legend'], full = true): VecScene => ({
      items: [
        ...[1, -1].map((k): VecItem => ({ kind: 'vec', a: edge(k), b: coneAt(k, far), cls: 'pale', tip: false, dashed: true })),
        { kind: 'vec', a: edge(1), b: edge(-1), cls: 'or', thick: true, tip: false },
        { kind: 'vec', a: add(focusCenter, mul(f.v, 5)), b: add(focusCenter, mul(f.v, -5)), cls: 'ciel', tip: false, label: 'focus_dist' },
        ...items,
      ],
      fit: full ? [edge(1.6), edge(-1.6), add(axisP, mul(f.w, -3)), add(focusCenter, mul(f.w, -3)), add(focusCenter, mul(f.v, 5))] : [coneAt(1, z), coneAt(-1, z), focusCenter],
      legend,
      home: side,
    });
    return [
      {
        title: s[5][0], text: s[5][1],
        rows: [
          { code: 'P', value: v3(hit0.p) },
          { code: 'depth = −(P − lookfrom) · w', value: n(z) },
          { code: 'focus_dist', value: n(F) },
          { code: z < F ? tx.front : tx.behind, detail: true },
        ],
        scene: profile([{ kind: 'vec', a: f.eye, b: axisP, cls: 'red', thick: true, label: 'depth' }, { ...eyeDot, label: 'eye' } as VecItem], [['ciel', `focus_dist = ${n(F)}`], ['red', `depth = ${n(z)}`]]),
      },
      {
        title: s[6][0], text: s[6][1],
        rows: [
          { code: 'disk_diameter = 2 × disk_radius', value: n(2 * R) },
          { code: 'spot = disk_diameter × |depth − focus_dist| / focus_dist', value: n(width) },
        ],
        scene: profile([{ kind: 'vec', a: coneAt(1, z), b: coneAt(-1, z), cls: 'red', thick: true, tip: false, label: 'spot' }, eyeDot], [['or', `disk_diameter = ${n(2 * R)}`], ['red', `spot = ${n(width)}`]]),
      },
      {
        title: s[7][0], text: s[7][1],
        rows: [
          { code: 'spot_on_plane = spot × focus_dist / depth', value: n(onPlane) },
          { code: 'pixel_size = |pixel_delta_u|', value: n(px) },
          { code: 'blur = spot_on_plane / pixel_size', value: `${n(onPlane / px)} px` },
        ],
        scene: {
          items: [planeItem, { kind: 'poly', pts: Array.from({ length: 32 }, (_, k): V => { const a = (k * Math.PI) / 16; return add(center, add(mul(f.u, (onPlane / 2) * Math.cos(a)), mul(f.v, (onPlane / 2) * Math.sin(a)))); }), cls: 'red' }, { kind: 'dot', p: center, cls: 'red', r: 3, label: `${n(onPlane / px)} px` }],
          fit: plane,
          legend: [['ciel', `image${locale === 'fr' ? ' :' : ':'} ${g.imageWidth} × ${g.imageHeight} px`], ['red', `blur = ${n(onPlane / px)} px`]],
          home: { yaw: Math.atan2(-f.w[0], f.w[2]), pitch: Math.asin(Math.max(-1, Math.min(1, f.w[1]))) },
        },
      },
    ];
  });

  const DEFINED = {
    rays: { disk_radius: 0, focus_dist: 0, pixel_sample: 1, pixel_delta_u: 1, pixel_delta_v: 1, origin_0: 2, direction_0: 2, origin_1: 3, direction_1: 3 } as Record<string, number>,
    blur: { P: 0, depth: 0, disk_diameter: 1, spot: 1, spot_on_plane: 2 } as Record<string, number>,
  };
  const KEYS: Cls[] = ['or', 'ciel', 'red', 'pale'];
  const keys = $derived(KEYS.map((c, k): [Cls, string] => [c, tx.keys[k]]));
  const none = $derived(steps.length ? undefined : cs.camera.defocusAngle > 0 ? tx.miss : tx.off);
</script>

<StepCase {locale} id="dof-{part}" {cs} {steps} start={part === 'rays' ? 0 : 5} definedAt={DEFINED[part]} {keys} {none}>
  {#snippet controls()}
    <span class="lbl">{tx.angle}{locale === 'fr' ? ' :' : ':'}</span>
    {#each [0, 2, 10, 20] as a (a)}<button class:on={values.defocus === a} onclick={() => (values.defocus = a)}>{a}°</button>{/each}
  {/snippet}
</StepCase>
