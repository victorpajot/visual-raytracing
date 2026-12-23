<script lang="ts">
  /** Étape 26, premier cas : le premier rebond du sample 0, tiré vers un point de la lampe. */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import { compileScene } from '../../engine/cpu/tracer';
  import { step } from '../../steps/26-viser-lampe/index';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { aimVisit, keepPick, pick } from './pick.svelte';
  import { add, dot, mul, n, sub, v3, type V } from './rayPixel';
  import { ROOM_FIT, ROOM_HOME, ROOM_NAMES, roomItems } from './room';
  import { unitV } from './solidAngle';
  import type { VecItem } from './vecScene';
  import { walkOf } from './walk';

  let { locale, values = $bindable() }: { locale: Locale; values: ParamValues; part: string } = $props();
  const T = {
    fr: {
      none: "Ce {{rouge:rayon}} touche la {{or:lampe}}, sort de la pièce, ou touche une surface qui tourne le dos à la {{or:lampe}}. Choisis un autre pixel.",
      m: (name: string, seen: string) => [
        ['Un point de la {{or:lampe}}', `Le {{rouge:rayon}} touche ${name}, en {{rose:P}}. Deux nombres au hasard placent un point sur la {{or:lampe}}, le long de ses deux côtés.`],
        ['La {{rouge:direction}}', "Du point touché vers ce point de la {{or:lampe}}."],
        ['La distance', "Le carré de la longueur de la {{rouge:direction}}. Plus la {{or:lampe}} est loin, moins elle occupe de directions."],
        ["L'inclinaison de la {{or:lampe}}", "Le cosinus de l'angle entre la {{rouge:direction}} et la normale de la {{or:lampe}}. Vue de biais, elle occupe moins de directions."],
        ['La {{orange:densité}}', "Plus la {{or:lampe}} occupe de directions, plus le tirage se partage entre elles."],
        ['Le poids', "Ce que la surface renvoie dans cette {{rouge:direction}}, divisé par la {{orange:densité}} du tirage."],
        ['La couleur', `Le rebond ${seen}. Sa lumière est multipliée par l'albedo et par le poids.`],
      ],
      seen: { lamp: 'touche bien la lampe', block: "est arrêté par un bloc avant la lampe, et continue de là vers un autre de ses points" }, keys: ['direction tirée', 'lampe', 'point touché'],
      same: 'Ici, `cos_theta` a la même valeur que `cos_lamp` : la surface touchée est parallèle à la {{or:lampe}}.',
    },
    en: {
      none: 'This {{rouge:ray}} hits the {{or:lamp}}, leaves the room, or hits a surface that has its back to the {{or:lamp}}. Pick another pixel.',
      m: (name: string, seen: string) => [
        ['A point of the {{or:lamp}}', `The {{rouge:ray}} hits ${name}, at {{rose:P}}. Two random numbers place a point on the {{or:lamp}}, along its two sides.`],
        ['The {{rouge:direction}}', 'From the hit point to this point of the {{or:lamp}}.'],
        ['The distance', 'The square of the length of the {{rouge:direction}}. The further the {{or:lamp}}, the fewer directions it covers.'],
        ['The tilt of the {{or:lamp}}', 'The cosine of the angle between the {{rouge:direction}} and the normal of the {{or:lamp}}. Seen at an angle, it covers fewer directions.'],
        ['The {{orange:density}}', 'The more directions the {{or:lamp}} covers, the more the draw is shared between them.'],
        ['The weight', 'What the surface sends back in this {{rouge:direction}}, divided by the {{orange:density}} of the draw.'],
        ['The colour', `The bounce ${seen}. Its light is multiplied by the albedo and by the weight.`],
      ],
      seen: { lamp: 'does hit the lamp', block: 'is stopped by a block before the lamp, and goes on from there to another of its points' }, keys: ['drawn direction', 'lamp', 'hit point'],
      same: 'Here, `cos_theta` has the same value as `cos_lamp`: the surface that is hit is parallel to the {{or:lamp}}.',
    },
  };
  const tx = $derived(T[locale]);
  const cs = $derived(compileScene(step.scene({ ...values, draw: 'lights' })));
  $effect.pre(() => {
    keepPick(cs.camera.imageWidth, cs.camera.imageHeight);
    untrack(() => {
      if (aimVisit.done) return;
      aimVisit.done = true;
      // Le sol, à gauche des blocs : il voit la lampe.
      Object.assign(pick, { i: Math.floor(cs.camera.imageWidth * 0.3), j: Math.floor(cs.camera.imageHeight * 0.92) });
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));
  const w = $derived(walkOf(cs, i, j, 0));
  const ok = $derived(!!w.bounces[0]?.draw);
  const Q: V = [343, 554, 332], U: V = [-130, 0, 0], VV: V = [0, 0, -105], AREA = 130 * 105;
  const steps = $derived.by<CaseStep[]>(() => {
    const b = w.bounces[0];
    if (!b?.draw) return [];
    const direct = w.end === 'light' && w.bounces.length === 2, m = tx.m(ROOM_NAMES[locale][cs.scene.prims[b.prim].path.split('/').pop()!], direct ? tx.seen.lamp : tx.seen.block);
    const mat = cs.scene.materials[cs.scene.prims[b.prim]['material:binding']], albedo: V = mat.type === 'lambertian' ? mat.albedo : [0, 0, 0];
    const d = b.out!, q = add(b.p, d), r1 = (Q[0] - q[0]) / 130, r2 = (Q[2] - q[2]) / 105, d2 = dot(d, d), u = unitV(d), cosL = Math.abs(u[1]), cos = dot(b.normal, u), weight = b.draw.scattering / b.draw.pdf;
    const color = w.color, colorIn = color.map((c, k) => (albedo[k] ? c / (albedo[k] * weight) : 0)) as V;
    const P: VecItem = { kind: 'dot', p: b.p, cls: 'rose', label: 'P' }, view = { fit: ROOM_FIT, home: ROOM_HOME };
    /** Sol et lampe parallèles : les deux cosinus ont la même valeur, ce qui surprend si on ne le dit pas. */
    const same = Math.abs(cos - cosL) < 1e-9 ? ` ${tx.same}` : '';
    const line = (k: number, rows: CaseStep['rows'], items?: VecItem[], legend: string[] = []): CaseStep => ({ title: m[k][0], text: k === 5 ? m[k][1] + same : m[k][1], rows, scene: items && { ...view, items: [...roomItems(), P, ...items], legend: legend.map((l) => ['red', l]) } });
    const on: VecItem = { kind: 'dot', p: q, cls: 'red', label: 'on_lamp' }, out: VecItem = { kind: 'vec', a: b.p, b: q, cls: 'red', thick: true };
    return [
      line(0, [{ code: 'P', value: v3(b.p) }, { code: 'r1 = random()', value: n(r1) }, { code: 'r2 = random()', value: n(r2) }, { code: 'lamp_corner', value: v3(Q) }, { code: 'lamp_u', value: v3(U) }, { code: 'lamp_v', value: v3(VV) }, { code: 'on_lamp = lamp_corner + r1 · lamp_u + r2 · lamp_v', value: v3(q) }], [on], [`on_lamp = ${v3(q)}`]),
      line(1, [{ code: 'direction = on_lamp − P', value: v3(sub(q, b.p)) }], [out, on], [`direction = ${v3(d)}`]),
      line(2, [{ code: 'distance² = dot(direction, direction)', value: n(d2) }]),
      line(3, [{ code: 'cos_lamp = |dot(unit(direction), lamp_normal)|', value: n(cosL) }], [out, { kind: 'vec', a: q, b: add(q, mul([0, -1, 0], 180)), cls: 'or', label: 'lamp_normal' }], [`cos_lamp = ${n(cosL)}`]),
      line(4, [{ code: 'area = length(cross(lamp_u, lamp_v))', value: n(AREA) }, { code: 'pdf_value = distance² / (cos_lamp · area)', value: n(b.draw.pdf) }]),
      line(5, [{ code: 'cos_theta = dot(n, unit(direction))', value: n(cos) }, { code: 'scattering_pdf = cos_theta / π', value: n(b.draw.scattering) }, { code: 'weight = scattering_pdf / pdf_value', value: n(weight) }]),
      line(6, [{ code: 'albedo', value: v3(albedo), sw: albedo }, { code: 'color_in', value: v3(colorIn), sw: colorIn }, { code: 'color_0 = albedo · weight · color_in', value: v3(color), sw: color }]),
    ];
  });
</script>

<StepCase {locale} id="aim-bounce" {cs} {steps} none={ok ? undefined : tx.none} definedAt={{ P: 0, r1: 0, r2: 0, lamp_corner: 0, lamp_u: 0, lamp_v: 0, on_lamp: 0, 'distance²': 2, cos_lamp: 3, area: 4, pdf_value: 4, scattering_pdf: 5, cos_theta: 5, weight: 5 }} keys={[['red', tx.keys[0]], ['or', tx.keys[1]], ['rose', tx.keys[2]]]} />
