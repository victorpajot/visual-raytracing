<script lang="ts">
  /**
   * Étape 19, les deux cas pratiques :
   *  - hit : le rayon du pixel contre un bloc tourné, dans le repère du bloc, puis retour dans la scène ;
   *  - order : le même coin du grand bloc, tourné puis déplacé, ou déplacé puis tourné.
   */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import { boxNormal, boxSpan, compileBox, compileScene, rotateToObject, rotateToWorld, toObject } from '../../engine/cpu/tracer';
  import { Vec3 } from '../../engine/vec3';
  import { BLOCKS } from '../../scenes/book2';
  import { step } from '../../steps/19-instances/index';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { instanceVisit, keepPick, pick } from './pick.svelte';
  import { n, v3, type V } from './rayPixel';
  import { instanceItems, roomItems, ROOM_FIT, ROOM_HOME, ROOM_NAMES } from './room';
  import { around, boxItems, type Cls, type VecItem } from './vecScene';
  import { tup, walkOf } from './walk';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'hit' | 'order' } = $props();
  const T = {
    fr: {
      none: "Ce {{rouge:rayon}} ne touche pas un bloc en premier. Choisis un pixel sur l'un des deux blocs.",
      hit: (name: string) => [
        ['Retirer la translation', `Le {{rouge:rayon}} touche ${name}. On déplace son origine de l'opposé de \`translate\` ; sa {{rouge:direction}} ne change pas.`],
        ["Tourner de l'angle opposé", "L'origine et la {{rouge:direction}} tournent toutes les deux. Le bloc est maintenant droit, avec un coin à l'origine."],
        ['Tester la boîte droite', "Sur chaque axe, l'entrée et la sortie entre les deux faces. La boîte est touchée à la dernière entrée, si elle vient avant la première sortie."],
        ["Le {{rose:point}} et la {{turquoise:normale}}, dans le repère de l'objet", "La face touchée est celle de l'axe retenu : la {{turquoise:normale}} suit cet axe, du côté d'où vient le {{rouge:rayon}}."],
        ['Le retour dans la scène', "On tourne de l'angle du bloc, puis on ajoute la translation, au {{rose:point}} seulement. Le {{rose:point}} obtenu est bien sur le {{rouge:rayon}} de départ, au même {{lime:t}}."],
      ],
      keys: ['résultat de la ligne', 'point touché', 'normale'], entry: 'entrée', exit: 'sortie', check: 'vérification',
      order: [
        ['Le point suivi', "On suit le centre de la base du grand bloc, dans son repère."],
        ['Tourner, puis déplacer', "La rotation se fait autour de l'origine, qui est un coin du bloc : il tourne sur place. La translation l'amène ensuite à sa position."],
        ['Déplacer, puis tourner', "Le bloc est déjà loin de l'origine quand il tourne : il se déplace le long d'un arc de cercle autour d'elle, en plus de changer d'orientation."],
        ["L'écart", "Les deux blocs ont la même orientation, mais pas la même place. Seul un angle de 0 donne le même résultat."],
      ],
      right: 'tourner, déplacer', wrong: 'déplacer, tourner', gap: 'écart', angle: 'Angle', unit: 'unités',
    },
    en: {
      none: 'This {{rouge:ray}} does not hit a block first. Pick a pixel on one of the two blocks.',
      hit: (name: string) => [
        ['Remove the translation', `The {{rouge:ray}} hits ${name}. We move its origin by the opposite of \`translate\`; its {{rouge:direction}} does not change.`],
        ['Turn by the opposite angle', 'The origin and the {{rouge:direction}} both turn. The block is now straight, with one corner at the origin.'],
        ['Test the straight box', 'On each axis, the entry and the exit between the two faces. The box is hit at the last entry, if it comes before the first exit.'],
        ['The {{rose:point}} and the {{turquoise:normal}}, in object space', 'The face that is hit is the one of the retained axis: the {{turquoise:normal}} follows that axis, on the side the {{rouge:ray}} comes from.'],
        ['Back to the scene', 'We turn by the angle of the block, then add the translation, to the {{rose:point}} only. The {{rose:point}} we get is indeed on the original {{rouge:ray}}, at the same {{lime:t}}.'],
      ],
      keys: ['result of the line', 'hit point', 'normal'], entry: 'entry', exit: 'exit', check: 'check',
      order: [
        ['The point we follow', 'We follow the centre of the base of the tall block, in its own space.'],
        ['Turn, then move', 'The rotation is around the origin, which is a corner of the block: it turns on the spot. The translation then brings it to its position.'],
        ['Move, then turn', 'The block is already far from the origin when it turns: it moves along an arc of a circle around it, on top of changing orientation.'],
        ['The gap', 'The two blocks have the same orientation, but not the same place. Only an angle of 0 gives the same result.'],
      ],
      right: 'turn, move', wrong: 'move, turn', gap: 'gap', angle: 'Angle', unit: 'units',
    },
  };
  const tx = $derived(T[locale]);
  const cs = $derived(compileScene(step.scene(values)));
  $effect.pre(() => {
    keepPick(cs.camera.imageWidth, cs.camera.imageHeight);
    untrack(() => {
      if (instanceVisit.done) return;
      instanceVisit.done = true;
      const { imageWidth: W, imageHeight: H } = cs.camera;
      Object.assign(pick, { i: Math.floor(W * 0.36), j: Math.floor(H * 0.55) });
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));

  const first = $derived(walkOf(cs, i, j, 0).bounces[0]);
  const block = $derived(first ? cs.objects[first.prim].box : null);
  const hit = $derived.by<CaseStep[]>(() => {
    if (part !== 'hit' || !block || !first) return [];
    const m = tx.hit(ROOM_NAMES[locale][cs.scene.prims[first.prim].path.split('/').pop()!]), t = first.t, prim = cs.scene.prims[first.prim];
    const angle = prim.type === 'Box' ? (prim['xformOp:rotateY'] ?? 0) : 0;
    const O = Vec3.fromArray(first.origin), D = Vec3.fromArray(first.dir);
    const moved = O.sub(block.translate), oo = toObject(block, O), od = rotateToObject(block, D), s = boxSpan(block, oo, od)!;
    const po = oo.add(od.scale(t)), nw = boxNormal(block, { origin: O, direction: D }, t), no = rotateToObject(block, nw), turned = rotateToWorld(block, po);
    const axes = (['x', 'y', 'z'] as const).map((a) => ({ a, t0: (block.min[a] - oo[a]) / od[a], t1: (block.max[a] - oo[a]) / od[a] }));
    // Le rayon n'est dessiné que près du bloc : la caméra est dix fois plus loin que sa taille.
    const LEN = 330, along = D.scale(1 / D.length());
    const ray = (p: Vec3, d: Vec3, cls: Cls): VecItem => ({ kind: 'vec', a: tup(p.sub(d.scale(LEN))), b: tup(p), cls, thick: cls === 'red' });
    const dot = (p: Vec3, label: string): VecItem => ({ kind: 'dot', p: tup(p), cls: 'rose', label });
    const size: V = tup(block.max), straight = boxItems([0, 0, 0], size, 'texte');
    const local = { fit: around([[0, 0, 0], size, tup(po.sub(od.scale(LEN / od.length())))], 20), home: ROOM_HOME };
    const shifted = { ...block, translate: Vec3.zero }, dObj = od.scale(1 / od.length()), pMoved = O.add(D.scale(t)).sub(block.translate);
    const origin: VecItem = { kind: 'dot', p: [0, 0, 0], cls: 'or', label: '0', r: 3 };
    return [
      { title: m[0][0], text: m[0][1], rows: [{ code: 'origin', value: v3(first.origin) }, { code: 'direction', value: v3(first.dir) }, { code: 'translate', value: v3(tup(block.translate)) }, { code: 'origin − translate', value: v3(tup(moved)) }],
        scene: { items: [...instanceItems(shifted, 'texte'), origin, ray(pMoved, along, 'red')], fit: around([...ballCorners(size), tup(pMoved.sub(along.scale(LEN)))], 20), home: ROOM_HOME, legend: [] } },
      { title: m[1][0], text: m[1][1], rows: [{ code: 'angle', value: `${angle}°` }, { code: 'cos(angle), sin(angle)', value: `${n(block.cos)}, ${n(block.sin)}` }, { code: 'origin_object = rotate_y(origin − translate, −angle)', value: v3(tup(oo)) }, { code: 'direction_object = rotate_y(direction, −angle)', value: v3(tup(od)) }],
        scene: { items: [...straight, origin, ray(po, dObj, 'red')], ...local, legend: [] } },
      { title: m[2][0], text: m[2][1], rows: [...axes.map((q) => ({ code: `${q.a} : ${tx.entry}, ${tx.exit}`, value: `${n(Math.min(q.t0, q.t1))}, ${n(Math.max(q.t0, q.t1))}` })), { code: tx.entry, value: n(s.enter) }, { code: tx.exit, value: n(s.exit) }, { code: 't', value: n(t) }],
        scene: { items: [...straight, ray(po, dObj, 'pale'), { kind: 'vec', a: tup(po), b: tup(oo.add(od.scale(s.exit))), cls: 'red', thick: true, tip: false }], ...local, legend: [['red', `t : ${n(s.enter)} → ${n(s.exit)}`]] } },
      { title: m[3][0], text: m[3][1], rows: [{ code: 'P_object = origin_object + t · direction_object', value: v3(tup(po)) }, { code: 'n_object', value: v3(tup(no)) }],
        scene: { items: [...straight, ray(po, dObj, 'pale'), dot(po, 'P_object'), { kind: 'vec', a: tup(po), b: tup(po.add(no.scale(120))), cls: 'turq', thick: true, label: 'n_object' }], ...local, legend: [['rose', `P_object = ${v3(tup(po))}`]] } },
      { title: m[4][0], text: m[4][1], rows: [{ code: 'rotate_y(P_object, angle)', value: v3(tup(turned)) }, { code: 'P = rotate_y(P_object, angle) + translate', value: v3(tup(turned.add(block.translate))) }, { code: 'n = rotate_y(n_object, angle)', value: v3(tup(nw)) }, { code: `${tx.check}${locale === 'fr' ? ' :' : ':'} origin + t · direction`, value: v3(first.p) }],
        scene: { items: [...roomItems(), ...instanceItems(block, 'texte'), { kind: 'vec', a: tup(O.add(D.scale(-O.z / D.z))), b: first.p, cls: 'pale' }, dot(Vec3.fromArray(first.p), 'P'), { kind: 'vec', a: first.p, b: tup(Vec3.fromArray(first.p).add(nw.scale(130))), cls: 'turq', thick: true, label: 'n' }], fit: ROOM_FIT, home: ROOM_HOME, legend: [['rose', `P = ${v3(first.p)}`]] } },
    ];
  });
  const ballCorners = (s: V): V[] => [[-s[0], 0, -s[2]], [s[0] * 1.3, s[1], s[2] * 1.3]];

  const order = $derived.by<CaseStep[]>(() => {
    if (part !== 'order') return [];
    const angle = Number(values.tall), B = BLOCKS.tall, m = tx.order;
    const right = compileBox({ path: '/b', type: 'Box', min: B.min, max: B.max, 'material:binding': '', 'xformOp:rotateY': angle, 'xformOp:translate': B.translate });
    const move = right.translate, wrong = { ...right, translate: rotateToWorld(right, move) };
    const c = new Vec3(B.max[0] / 2, 0, B.max[2] / 2), spun = rotateToWorld(right, c), a = spun.add(move), pushed = c.add(move), z = rotateToWorld(right, pushed), gap = z.sub(a);
    const floor: V[] = [[0, 0, 0], [555, 0, 0], [555, 0, 555], [0, 0, 555]];
    const view = { fit: [[-60, 0, -60], [620, 0, -60], [620, 330, 640], [-60, 330, 640]] as V[], home: { yaw: Math.PI - 0.45, pitch: 0.75 } };
    const base: VecItem[] = [{ kind: 'poly', pts: floor, cls: 'pale' }, { kind: 'dot', p: [0, 0, 0], cls: 'or', label: '0' }];
    const vec = (p: Vec3, q: Vec3, cls: Cls): VecItem => ({ kind: 'vec', a: tup(p), b: tup(q), cls, thick: cls === 'red' }), dot = (p: Vec3, cls: Cls): VecItem => ({ kind: 'dot', p: tup(p), cls });
    const home0 = { ...right, cos: 1, sin: 0, translate: Vec3.zero };
    return [
      { title: m[0][0], text: m[0][1], rows: [{ code: 'P_object', value: v3(tup(c)) }, { code: 'angle', value: `${angle}°` }, { code: 'translate', value: v3(tup(move)) }], scene: { ...view, items: [...base, ...instanceItems(home0, 'texte'), dot(c, 'red')], legend: [['red', `P_object = ${v3(tup(c))}`]] } },
      { title: m[1][0], text: m[1][1], rows: [{ code: 'rotate_y(P_object, angle)', value: v3(tup(spun)) }, { code: 'P = rotate_y(P_object, angle) + translate', value: v3(tup(a)) }], scene: { ...view, items: [...base, ...instanceItems({ ...right, translate: Vec3.zero }, 'pale', true), ...instanceItems(right, 'texte'), vec(spun, a, 'red'), dot(a, 'red')], legend: [['red', `P = ${v3(tup(a))}`]] } },
      { title: m[2][0], text: m[2][1], rows: [{ code: 'P_object + translate', value: v3(tup(pushed)) }, { code: 'rotate_y(P_object + translate, angle)', value: v3(tup(z)) }], scene: { ...view, items: [...base, ...instanceItems({ ...home0, translate: move }, 'pale', true), ...instanceItems(wrong, 'texte'), ...Array.from({ length: 12 }, (_, q): VecItem => { const at = (f: number) => { const w = (angle * f * Math.PI) / 180; return tup(rotateToWorld({ ...right, cos: Math.cos(w), sin: Math.sin(w) }, pushed)); }; return { kind: 'vec', a: at(q / 12), b: at((q + 1) / 12), cls: 'red', thick: true, tip: q === 11 && angle !== 0 }; }), dot(z, 'red')], legend: [['red', v3(tup(z))]] } },
      { title: m[3][0], text: m[3][1], rows: [{ code: tx.right, value: v3(tup(a)) }, { code: tx.wrong, value: v3(tup(z)) }, { code: tx.gap, value: `${n(gap.length())} ${tx.unit}` }], scene: { ...view, items: [...base, ...instanceItems(right, 'texte'), ...instanceItems(wrong, 'pale', true), vec(a, z, 'red')], legend: [['texte', tx.right], ['pale', tx.wrong]] } },
    ];
  });
</script>

{#snippet turn()}
  <span class="lbl">{tx.angle}{locale === 'fr' ? ' :' : ':'}</span>
  {#each [-30, 0, 15, 45] as a (a)}<button class:on={values.tall === a} onclick={() => (values.tall = a)}>{a}°</button>{/each}
{/snippet}

{#if part === 'hit'}
  <StepCase {locale} id="instance-hit" {cs} steps={hit} none={block ? undefined : tx.none} definedAt={{ origin_object: 1, direction_object: 1, P_object: 3, n_object: 3, translate: 0, angle: 1 }} keys={(['red', 'rose', 'turq'] as Cls[]).map((c, k): [Cls, string] => [c, tx.keys[k]])} controls={turn} />
{:else}
  <StepCase {locale} id="instance-order" {cs} steps={order} keys={[]} controls={turn} image={false} />
{/if}
