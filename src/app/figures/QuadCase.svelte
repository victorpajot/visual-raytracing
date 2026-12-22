<script lang="ts">
  /**
   * Étape 17, les deux cas pratiques, pour le quad que touche le sample 0 du pixel choisi :
   *  - plane : le plan du quad, et où le rayon le coupe ;
   *  - inside : la place du point dans le quad, puis le même calcul sur les cinq quads.
   */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import { compileScene, getRay, hitWorld, isInterior, quadCoords, rayAt, type CompiledObject } from '../../engine/cpu/tracer';
  import { Rng, sampleSeed } from '../../engine/rng';
  import { step } from '../../steps/17-quads/index';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { keepPick, pick, quadVisit } from './pick.svelte';
  import { add, dot, mul, n, sub, v3 } from './rayPixel';
  import { crossV, type Cls, type VecItem } from './vecScene';
  import { tup } from './walk';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'plane' | 'inside' } = $props();
  const T = {
    fr: {
      steps: [
        ['Le plan du quad', "Le produit vectoriel des deux côtés est perpendiculaire aux deux : ramené à la longueur 1, c'est la {{turquoise:normale}}. `D` situe le plan, avec n'importe lequel de ses points ; on prend le coin `Q`."],
        ['Le moment où le {{rouge:rayon}} coupe le plan', "Une soustraction et une division. Si `denom` valait 0, le {{rouge:rayon}} serait parallèle au plan et ne le toucherait jamais."],
        ['Le point du plan', "On avance de {{lime:t}} pas le long du {{rouge:rayon}}. On ne sait pas encore si ce {{rose:point}} est dans le quad."],
        ['Du coin au point', "On repart du coin `Q`. `w` ne dépend pas du {{rouge:rayon}} : il se calcule une fois par quad."],
        ['La place dans le quad', "`alpha` compte les côtés `u`, `beta` les côtés `v`, pour aller de `Q` au {{rose:point}}."],
        ['Dedans ou dehors', "Entre 0 et 1 dans les deux sens, le {{rose:point}} est dans le quad."],
        ['Les cinq quads', "Le même calcul sur toute la scène : le {{rouge:rayon}} coupe presque tous les plans, mais ne garde que les points placés dans leur quad."],
      ],
      keys: ['côté u', 'côté v', 'rayon', 'normale', 'point P'], none: 'Ce rayon passe entre les quads et part dans le ciel. Choisis un pixel de couleur.',
      hit: 'touché', out: 'à côté', behind: 'derrière', keep: 'gardé',
      names: ['rouge', 'vert', 'bleu', 'orange', 'turquoise'],
    },
    en: {
      steps: [
        ['The plane of the quad', 'The cross product of the two sides is perpendicular to both: brought to length 1, it is the {{turquoise:normal}}. `D` places the plane, using any of its points; we take the corner `Q`.'],
        ['When the {{rouge:ray}} crosses the plane', 'One subtraction and one division. If `denom` were 0, the {{rouge:ray}} would be parallel to the plane and never touch it.'],
        ['The point on the plane', 'We move {{lime:t}} steps along the {{rouge:ray}}. We do not know yet whether this {{rose:point}} is inside the quad.'],
        ['From the corner to the point', 'We start again from the corner `Q`. `w` does not depend on the {{rouge:ray}}: it is computed once per quad.'],
        ['The place inside the quad', '`alpha` counts the sides `u`, `beta` the sides `v`, needed to go from `Q` to the {{rose:point}}.'],
        ['Inside or outside', 'Between 0 and 1 in both directions, the {{rose:point}} is inside the quad.'],
        ['The five quads', 'The same computation over the whole scene: the {{rouge:ray}} crosses almost every plane, but only keeps the points that fall inside their quad.'],
      ],
      keys: ['side u', 'side v', 'ray', 'normal', 'point P'], none: 'This ray goes between the quads and off into the sky. Pick a coloured pixel.',
      hit: 'hit', out: 'beside', behind: 'behind', keep: 'kept',
      names: ['red', 'green', 'blue', 'orange', 'teal'],
    },
  };
  const tx = $derived(T[locale]);
  const cs = $derived(compileScene(step.scene(values)));
  $effect.pre(() => {
    keepPick(cs.camera.imageWidth, cs.camera.imageHeight);
    untrack(() => {
      if (quadVisit.done) return;
      quadVisit.done = true;
      Object.assign(pick, { i: Math.floor(cs.camera.imageWidth * 0.17), j: Math.floor(cs.camera.imageHeight * 0.42) });
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));
  const ray = $derived(getRay(cs.camera, i, j, new Rng(sampleSeed(0, j * cs.camera.imageWidth + i, 0))));
  const hit = $derived(hitWorld(cs, ray, 0.001, Infinity));

  /** Ce que donne un quad pour ce rayon : t, alpha, beta. */
  const trial = (o: CompiledObject) => {
    const q = o.quad!, t = (q.D - dot(tup(q.normal), tup(ray.origin))) / dot(tup(q.normal), tup(ray.direction));
    return { t, ab: quadCoords(q, rayAt(ray, t)) };
  };
  const steps = $derived.by<CaseStep[]>(() => {
    if (!hit) return [];
    const q = cs.objects[hit.primIndex].quad!, Q = tup(q.Q), u = tup(q.u), v = tup(q.v), normal = tup(q.normal), eye = tup(ray.origin), dir = tup(ray.direction), P = tup(hit.p);
    const s = tx.steps, line = (k: number, rows: CaseStep['rows'], scene?: CaseStep['scene']): CaseStep => ({ title: s[k][0], text: s[k][1], rows, scene });
    const cross = crossV(u, v), denom = dot(normal, dir), p = sub(P, Q), w = tup(q.w), pv = crossV(p, v), up = crossV(u, p), [alpha, beta] = quadCoords(q, hit.p);
    const poly: VecItem = { kind: 'poly', pts: [Q, add(Q, u), add(add(Q, u), v), add(Q, v)], cls: 'texte' };
    const corner: VecItem = { kind: 'dot', p: Q, cls: 'or', label: 'Q' }, point: VecItem = { kind: 'dot', p: P, cls: 'rose', label: 'P' };
    const sideU: VecItem = { kind: 'vec', a: Q, b: add(Q, u), cls: 'ciel', label: 'u', at: 'mid' }, sideV: VecItem = { kind: 'vec', a: Q, b: add(Q, v), cls: 'vert', label: 'v', at: 'mid' };
    const fit = [Q, add(Q, u), add(Q, v), add(add(Q, u), v)], mid = add(Q, mul(add(u, v), 0.5)), home = { yaw: 0.6, pitch: 0.35 };
    if (part === 'plane')
      return [
        line(0, [{ code: 'Q', value: v3(Q) }, { code: 'u', value: v3(u) }, { code: 'v', value: v3(v) }, { code: 'cross = u × v', value: v3(cross) }, { code: 'n = cross / |cross|', value: v3(normal) }, { code: 'D = n · Q', value: n(q.D) }],
          { items: [poly, sideU, sideV, corner, { kind: 'vec', a: mid, b: add(mid, mul(normal, 1.6)), cls: 'red', label: 'n' }], fit: [...fit, add(mid, mul(normal, 1.6))], legend: [['red', `n = ${v3(normal)}`]], home }),
        line(1, [{ code: 'origin', value: v3(eye) }, { code: 'direction', value: v3(dir) }, { code: 'denom = n · direction', value: n(denom) }, { code: 't = (D − n · origin) / denom', value: n(hit.t) }]),
        line(2, [{ code: 'P = origin + t · direction', value: v3(P) }],
          { items: [poly, { kind: 'vec', a: eye, b: P, cls: 'pale' }, { kind: 'dot', p: eye, cls: 'or', label: 'origin' }, { kind: 'dot', p: P, cls: 'red', label: 'P' }], fit: [...fit, eye], legend: [['red', `P = ${v3(P)}`]], home }),
      ];
    return [
      line(3, [{ code: 'p = P − Q', value: v3(p) }, { code: 'cross = u × v', value: v3(cross) }, { code: 'w = cross / (cross · cross)', value: v3(w) }],
        { items: [poly, corner, point, { kind: 'vec', a: Q, b: P, cls: 'red', label: 'p', at: 'mid' }], fit, legend: [['red', `p = ${v3(p)}`]], home }),
      line(4, [{ code: 'p × v', value: v3(pv) }, { code: 'alpha = w · (p × v)', value: n(alpha) }, { code: 'u × p', value: v3(up) }, { code: 'beta = w · (u × p)', value: n(beta) }],
        { items: [poly, corner, point, { kind: 'vec', a: Q, b: add(Q, mul(u, alpha)), cls: 'ciel', label: `${n(alpha)} · u`, at: 'mid', thick: true }, { kind: 'vec', a: add(Q, mul(u, alpha)), b: P, cls: 'vert', label: `${n(beta)} · v`, at: 'mid', thick: true }], fit, legend: [['red', `P = Q + ${n(alpha)} · u + ${n(beta)} · v`]], home }),
      line(5, [{ code: '0 ≤ alpha ≤ 1', value: n(alpha) }, { code: '0 ≤ beta ≤ 1', value: n(beta) }]),
      line(6, cs.objects.flatMap((o, k) => {
        const { t, ab } = trial(o), ok = t > 0.001 && isInterior(o.quad!.shape, ...ab);
        return [{ code: tx.names[k], value: `t = ${n(t)}, alpha = ${n(ab[0])}, beta = ${n(ab[1])}`, sw: tup(o.shading.flat) }, { code: k === hit.primIndex ? `${tx.hit}, ${tx.keep}` : ok ? tx.hit : t <= 0.001 ? tx.behind : tx.out, detail: true }];
      })),
    ];
  });
  const DEFINED = { plane: { n: 0, D: 0, t: 1, P: 2 } as Record<string, number>, inside: { p: 0, w: 0, alpha: 1, beta: 1 } as Record<string, number> };
  const KEYS: Cls[] = ['ciel', 'vert', 'red', 'turq', 'rose'];
</script>

<StepCase {locale} id="quad-{part}" {cs} {steps} start={part === 'plane' ? 0 : 3} definedAt={DEFINED[part]} keys={KEYS.map((c, k): [Cls, string] => [c, tx.keys[k]]).filter((_, k) => part === 'plane' || k !== 3)} none={steps.length ? undefined : tx.none} />
