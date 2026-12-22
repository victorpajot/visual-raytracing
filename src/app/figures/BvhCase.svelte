<script lang="ts">
  /**
   * Étape 14, les deux cas pratiques, pour le rayon du sample 0 du pixel choisi :
   *  - slabs : le rayon et la boîte de la sphère touchée, axe par axe ;
   *  - count : ce que le rayon visite dans l'arbre, étage par étage, puis la moyenne sur l'image.
   */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import { hitBox, type Aabb } from '../../engine/bvh';
  import { compileScene, getRay, hitWorld, primBox } from '../../engine/cpu/tracer';
  import { Rng, sampleSeed } from '../../engine/rng';
  import { step } from '../../steps/14-bvh/index';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { bvhVisit, keepPick, pick } from './pick.svelte';
  import { add, mul, n, v3, type V } from './rayPixel';
  import { boxItems, type Cls, type VecItem, type VecScene } from './vecScene';
  import { tup, walkOf } from './walk';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'slabs' | 'count' } = $props();

  const T = {
    fr: {
      steps: [
        ['La boîte de la sphère', "Le {{violet:centre}} moins le {{vert:rayon}} donne un coin, plus le {{vert:rayon}} donne l'autre. Pour une sphère qui bouge, la boîte couvre ses deux positions."],
        ['Entre les plans en x', "Le {{rouge:rayon}} passe les deux plans à deux {{lime:t}} ; entre les deux, son x est dans la boîte."],
        ['Entre les plans en y', 'Même calcul avec y.'],
        ['Entre les plans en z', 'Même calcul avec z.'],
        ['Les trois à la fois', "La dernière entrée et la première sortie. Si l'entrée vient avant la sortie, il existe un moment où le {{rouge:rayon}} est entre les plans des trois axes : il est dans la boîte."],
        ['Étage par étage', "Une boîte touchée ouvre ses deux moitiés à l'étage suivant ; une boîte ratée s'arrête là."],
        ['Le total pour ce {{rouge:rayon}}', "Les boîtes, plus les sphères des feuilles atteintes."],
        ['Avec la liste', "Le même {{rouge:rayon}}, comparé à toutes les sphères."],
        ["Sur toute l'image", "Les rebonds comptent aussi. On mesure la moyenne par segment sur des chemins répartis dans l'image."],
      ],
      keys: ['boîte', 'entre les deux plans', 'rayon', 'point touché'],
      none: 'Ce rayon part dans le ciel. Choisis un pixel sur une petite sphère pour suivre le test de sa boîte.',
      ground: "Ce rayon touche le sol, dont la boîte est trop grande pour se dessiner. Choisis un pixel sur une sphère.",
      level: 'étage', tested: 'testées', hit: 'touchées', yes: 'la boîte est touchée', times: 'fois moins de tests', moves: 'la sphère bouge : la boîte va de center1 − radius à center2 + radius',
    },
    en: {
      steps: [
        ['The box of the sphere', 'The {{violet:centre}} minus the {{vert:radius}} gives one corner, plus the {{vert:radius}} gives the other. For a moving sphere, the box covers both positions.'],
        ['Between the x planes', 'The {{rouge:ray}} crosses the two planes at two values of {{lime:t}}; between them, its x is inside the box.'],
        ['Between the y planes', 'Same computation with y.'],
        ['Between the z planes', 'Same computation with z.'],
        ['All three at once', 'The last entry and the first exit. If the entry comes before the exit, there is a moment when the {{rouge:ray}} is between the planes of all three axes: it is inside the box.'],
        ['Level by level', 'A box that is hit opens its two halves at the next level; a box that is missed stops there.'],
        ['The total for this {{rouge:ray}}', 'The boxes, plus the spheres of the leaves reached.'],
        ['With the list', 'The same {{rouge:ray}}, compared with every sphere.'],
        ['Over the whole image', 'Bounces count too. We measure the mean per segment on paths spread over the image.'],
      ],
      keys: ['box', 'between the two planes', 'ray', 'hit point'],
      none: 'This ray goes off into the sky. Pick a pixel on a small sphere to follow the test of its box.',
      ground: 'This ray hits the ground, whose box is too large to draw. Pick a pixel on a sphere.',
      level: 'level', tested: 'tested', hit: 'hit', yes: 'the box is hit', times: 'times fewer tests', moves: 'the sphere moves: the box goes from center1 − radius to center2 + radius',
    },
  };
  const tx = $derived(T[locale]);
  // Les cas suivent toujours l'arbre, même quand le rendu passe par la liste.
  const cs = $derived(compileScene(step.scene({ ...values, bvh: true })));
  const rayOf = (a: number, b: number) => getRay(cs.camera, a, b, new Rng(sampleSeed(cs.scene.render.seed, b * cs.camera.imageWidth + a, 0)));

  /** Une petite sphère du premier plan. */
  function small(): { i: number; j: number } {
    const { imageWidth: W, imageHeight: H } = cs.camera;
    for (let b = 24; b < 34; b++)
      for (let a = 20; a < 60; a++) {
        const i = Math.floor((a * W) / 64), j = Math.floor((b * H) / 36);
        const h = hitWorld(cs, rayOf(i, j), 0.001, Infinity);
        if (h && cs.objects[h.primIndex].radius < 1 && cs.objects[h.primIndex].motion) return { i, j };
      }
    return { i: W >> 1, j: H >> 1 };
  }
  $effect.pre(() => {
    keepPick(cs.camera.imageWidth, cs.camera.imageHeight);
    untrack(() => {
      if (bvhVisit.done) return;
      bvhVisit.done = true;
      Object.assign(pick, small());
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));
  const ray = $derived(rayOf(i, j));
  const hit = $derived(hitWorld(cs, ray, 0.001, Infinity));

  const slabs = $derived.by<CaseStep[]>(() => {
    if (part !== 'slabs' || !hit || cs.objects[hit.primIndex].radius > 100) return [];
    const s = tx.steps, prim = cs.scene.prims[hit.primIndex], ball = cs.objects[hit.primIndex], box: Aabb = primBox(prim);
    const o = tup(ray.origin), d = tup(ray.direction), lo = tup(box.min), hi = tup(box.max);
    const at = (t: number): V => add(o, mul(d, t));
    const t0 = lo.map((x, k) => (x - o[k]) / d[k]), t1 = hi.map((x, k) => (x - o[k]) / d[k]);
    const enter = Math.max(...t0.map((x, k) => Math.min(x, t1[k]))), exit = Math.min(...t0.map((x, k) => Math.max(x, t1[k])));
    // Le rayon dépasse un peu de la boîte, de la moitié de sa diagonale.
    const pad = (0.7 * Math.hypot(...hi.map((x, k) => x - lo[k]))) / Math.hypot(...d);
    const from = at(enter - pad), to = at(exit + pad);
    const clampT = (t: number) => Math.min(exit + pad, Math.max(enter - pad, t));
    const base = boxItems(lo, hi, 'ciel');
    const fit = [lo, hi, [lo[0], lo[1], hi[2]], [hi[0], lo[1], lo[2]], [lo[0], hi[1], hi[2]], [hi[0], hi[1], lo[2]], from, to] as V[];
    const home = { yaw: 0.65, pitch: 0.35 };
    const rayItem: VecItem = { kind: 'vec', a: from, b: to, cls: 'red', label: 'direction_0' };
    const draw = (extra: VecItem[], legend: VecScene['legend']): VecScene => ({ items: [...base, rayItem, ...extra], fit, legend, home });
    const axis = (k: 0 | 1 | 2, name: string): CaseStep => {
      const a = Math.min(t0[k], t1[k]), b = Math.max(t0[k], t1[k]);
      return {
        title: s[1 + k][0], text: s[1 + k][1],
        rows: [
          { code: `origin.${name}, direction.${name}`, value: `${n(o[k])}, ${n(d[k])}` },
          { code: `t0_${name} = (box_min.${name} − origin.${name}) / direction.${name}`, value: n(t0[k]) },
          { code: `t1_${name} = (box_max.${name} − origin.${name}) / direction.${name}`, value: n(t1[k]) },
        ],
        scene: draw([{ kind: 'vec', a: at(clampT(a)), b: at(clampT(b)), cls: 'orange', thick: true, tip: false }], [['orange', `t : ${n(a)} → ${n(b)}`]]),
      };
    };
    return [
      {
        title: s[0][0], text: s[0][1],
        rows: [{ code: 'center1', value: v3(tup(ball.center)) }, { code: 'radius', value: n(ball.radius) }, { code: 'box_min', value: v3(lo) }, { code: 'box_max', value: v3(hi) }, ...(ball.motion ? [{ code: tx.moves, detail: true }] : [])],
        scene: draw([{ kind: 'ball', c: tup(ball.center), r: ball.radius, cls: 'violet', dashed: !!ball.motion }, ...(ball.motion ? [{ kind: 'ball', c: tup(ball.center.add(ball.motion)), r: ball.radius, cls: 'violet', dashed: true } as VecItem] : []), { kind: 'dot', p: lo, cls: 'ciel', label: 'box_min' }, { kind: 'dot', p: hi, cls: 'ciel', label: 'box_max' }], [['ciel', `box_min = ${v3(lo)}`], ['ciel', `box_max = ${v3(hi)}`]]),
      },
      axis(0, 'x'), axis(1, 'y'), axis(2, 'z'),
      {
        title: s[4][0], text: s[4][1],
        rows: [
          { code: 't_enter = max(min(t0_x, t1_x), min(t0_y, t1_y), min(t0_z, t1_z))', value: n(enter) },
          { code: 't_exit = min(max(t0_x, t1_x), max(t0_y, t1_y), max(t0_z, t1_z))', value: n(exit) },
          { code: `${n(enter)} < ${n(exit)}${locale === 'fr' ? ' :' : ':'} ${tx.yes}`, detail: true },
          { code: 't', value: n(hit.t) },
        ],
        scene: draw([{ kind: 'vec', a: at(enter), b: at(exit), cls: 'orange', thick: true, tip: false }, { kind: 'dot', p: at(enter), cls: 'orange', label: 't_enter' }, { kind: 'dot', p: at(exit), cls: 'orange', label: 't_exit' }, { kind: 'dot', p: tup(hit.p), cls: 'rose', label: 'P' }], [['orange', `t : ${n(enter)} → ${n(exit)}`], ['rose', `t = ${n(hit.t)}`]]),
      },
    ];
  });

  const count = $derived.by<CaseStep[]>(() => {
    if (part !== 'count') return [];
    const s = tx.steps, nodes = cs.bvh!;
    // Le parcours du moteur, rejoué pour noter les étages.
    const levels: { tested: number; hit: number }[] = [];
    let boxes = 0, objects = 0, closest = Infinity;
    for (let k = 0; k < nodes.length; ) {
      const node = nodes[k], ok = hitBox(node.box, ray.origin, ray.direction, 0.001, closest);
      const l = (levels[node.depth] ??= { tested: 0, hit: 0 });
      l.tested++;
      boxes++;
      if (!ok) { k = node.skip; continue; }
      l.hit++;
      if (node.objects) {
        objects += node.objects.length;
        for (const o of node.objects) {
          const only = hitWorld({ ...cs, bvh: null, objects: [cs.objects[o]] }, ray, 0.001, closest);
          if (only) closest = only.t;
        }
      }
      k++;
    }
    // Des chemins entiers, un pixel sur une grille de 16 × 9.
    const counted = { ...cs, stats: { boxes: 0, objects: 0 } };
    let segments = 0;
    for (let b = 0; b < 9; b++)
      for (let a = 0; a < 16; a++) {
        const w = walkOf(counted, Math.floor(((a + 0.5) * cs.camera.imageWidth) / 16), Math.floor(((b + 0.5) * cs.camera.imageHeight) / 9), 0);
        segments += w.bounces.length + (w.end === 'background' ? 1 : 0);
      }
    const all = cs.objects.length, mb = counted.stats.boxes / segments, mo = counted.stats.objects / segments;
    const two = (x: number) => n(Number(x.toPrecision(2)));
    return [
      { title: s[5][0], text: s[5][1], rows: levels.map((l, k) => ({ code: `${tx.level} ${k}`, value: `${tx.tested} ${l.tested} · ${tx.hit} ${l.hit}` })) },
      { title: s[6][0], text: s[6][1], rows: [{ code: 'boxes_tested', value: String(boxes) }, { code: 'spheres_tested', value: String(objects) }, { code: 'tests = boxes_tested + spheres_tested', value: String(boxes + objects) }] },
      { title: s[7][0], text: s[7][1], rows: [{ code: 'spheres', value: String(all) }, { code: 'spheres / tests', value: `${two(all / (boxes + objects))} ${tx.times}` }] },
      { title: s[8][0], text: s[8][1], rows: [{ code: 'boxes_per_segment', value: n(Number(mb.toFixed(1))) }, { code: 'spheres_per_segment', value: n(Number(mo.toFixed(1))) }, { code: 'spheres / (boxes_per_segment + spheres_per_segment)', value: `${two(all / (mb + mo))} ${tx.times}` }] },
    ];
  });
  const DEFINED = {
    slabs: { box_min: 0, box_max: 0, t0_x: 1, t1_x: 1, t0_y: 2, t1_y: 2, t0_z: 3, t1_z: 3 } as Record<string, number>,
    count: { boxes_tested: 1, spheres_tested: 1, tests: 1, spheres: 2 } as Record<string, number>,
  };
  const KEYS: Cls[] = ['ciel', 'orange', 'red', 'rose'];
  const keys = $derived(part === 'slabs' ? KEYS.map((c, k): [Cls, string] => [c, tx.keys[k]]) : []);
  const none = $derived(part === 'count' || slabs.length ? undefined : hit ? tx.ground : tx.none);
</script>

<StepCase {locale} id="bvh-{part}" {cs} steps={part === 'slabs' ? slabs : count} start={part === 'slabs' ? 0 : 5} definedAt={DEFINED[part]} {keys} {none} />
