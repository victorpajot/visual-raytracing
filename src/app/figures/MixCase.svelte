<script lang="ts">
  /** Étape 27, premier cas : le premier rebond du sample 0, d'où il vient, et sa densité dans les deux tirages. */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import { compileScene, lightsPdf } from '../../engine/cpu/tracer';
  import { Vec3 } from '../../engine/vec3';
  import { step } from '../../steps/27-melange/index';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { keepPick, mixVisit, pick } from './pick.svelte';
  import { add, dot, mul, n, v3, type V } from './rayPixel';
  import { ROOM_FIT, ROOM_HOME, ROOM_NAMES, roomItems } from './room';
  import { unitV } from './solidAngle';
  import type { VecItem } from './vecScene';
  import { walkOf } from './walk';

  let { locale, values = $bindable() }: { locale: Locale; values: ParamValues; part: string } = $props();
  const T = {
    fr: {
      none: 'Ce {{rouge:rayon}} touche la {{or:lampe}}, sort de la pièce, ou son rebond part sous la surface. Choisis un autre pixel.',
      m: (name: string, aimed: boolean, onLamp: boolean) => [
        ["D'où vient la {{rouge:direction}}", `Le {{rouge:rayon}} touche ${name}. Le premier nombre est ${aimed ? 'sous' : 'au-dessus de'} \`share\` : le rebond ${aimed ? 'vise la {{or:lampe}}' : 'suit la surface'}.`],
        ['La {{rouge:direction}}', aimed ? 'Vers un point de la {{or:lampe}}, tiré au hasard.' : 'Tirée selon le cosinus, autour de la {{turquoise:normale}}.'],
        ['Sa {{orange:densité}} selon la surface', "La première façon de tirer cette {{rouge:direction}}. On la calcule même si le rebond vise la {{or:lampe}}."],
        ['Sa {{orange:densité}} selon la {{or:lampe}}', onLamp ? "La seconde façon. Elle est positive, car la {{rouge:direction}} mène à la {{or:lampe}}." : "La seconde façon. Elle vaut 0 : cette {{rouge:direction}} passe à côté de la {{or:lampe}}."],
        ['Le mélange', 'Chaque densité compte selon la part des rebonds qui lui revient.'],
        ['Le poids', 'Il ne dépasse jamais 1 / (1 − `share`), donc aucun rebond ne peut peser beaucoup plus que les autres.'],
        ['La couleur', "La lumière rapportée par la suite du chemin, multipliée par l'albedo et par le poids."],
      ],
      share: 'Part vers la lampe', keys: ['direction tirée', 'normale', 'point touché'],
    },
    en: {
      none: 'This {{rouge:ray}} hits the {{or:lamp}}, leaves the room, or its bounce goes below the surface. Pick another pixel.',
      m: (name: string, aimed: boolean, onLamp: boolean) => [
        ['Where the {{rouge:direction}} comes from', `The {{rouge:ray}} hits ${name}. The first number is ${aimed ? 'below' : 'above'} \`share\`: the bounce ${aimed ? 'aims at the {{or:lamp}}' : 'follows the surface'}.`],
        ['The {{rouge:direction}}', aimed ? 'To a point of the {{or:lamp}}, drawn at random.' : 'Drawn following the cosine, around the {{turquoise:normal}}.'],
        ['Its {{orange:density}} for the surface', 'The first way of drawing this {{rouge:direction}}. We compute it even if the bounce aims at the {{or:lamp}}.'],
        ['Its {{orange:density}} for the {{or:lamp}}', onLamp ? 'The second way. It is positive, because the {{rouge:direction}} leads to the {{or:lamp}}.' : 'The second way. It is 0: this {{rouge:direction}} misses the {{or:lamp}}.'],
        ['The mixture', 'Each density counts according to its share of the bounces.'],
        ['The weight', 'It never exceeds 1 / (1 − `share`), so no bounce can weigh much more than the others.'],
        ['The colour', 'The light brought by the rest of the path, multiplied by the albedo and by the weight.'],
      ],
      share: 'Share to the lamp', keys: ['drawn direction', 'normal', 'hit point'],
    },
  };
  const tx = $derived(T[locale]);
  const share = $derived(Number(values.share));
  const cs = $derived(compileScene(step.scene({ ...values, draw: 'mixture' })));
  $effect.pre(() => {
    keepPick(cs.camera.imageWidth, cs.camera.imageHeight);
    untrack(() => {
      if (mixVisit.done) return;
      mixVisit.done = true;
      // Un pixel du sol dont le rebond suit la surface et finit par trouver la lampe : les deux densités se lisent.
      const { imageWidth: W, imageHeight: H } = cs.camera;
      Object.assign(pick, { i: Math.floor(W * 0.3), j: Math.floor(H * 0.92) });
      for (let k = 0; k < 1500; k++) {
        const at = { i: Math.floor(W * (0.2 + 0.01 * (k % 30))), j: Math.floor(H * (0.95 - 0.003 * Math.floor(k / 30))) }, q = walkOf(cs, at.i, at.j, 0);
        if (q.end === 'light' && q.bounces.length === 2 && q.bounces[0].draw?.aimed === null) return void Object.assign(pick, at);
      }
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));
  const w = $derived(walkOf(cs, i, j, 0));
  const ok = $derived(!!w.bounces[0]?.draw);
  const steps = $derived.by<CaseStep[]>(() => {
    const b = w.bounces[0];
    if (!b?.draw) return [];
    const d = b.out!, u = unitV(d), aimed = b.draw.aimed !== null, lamp = lightsPdf(cs, cs.sampler!.targets, Vec3.fromArray(b.p), Vec3.fromArray(d)), surface = b.draw.scattering, pdf = b.draw.pdf, weight = surface / pdf;
    const m = tx.m(ROOM_NAMES[locale][cs.scene.prims[b.prim].path.split('/').pop()!], aimed, lamp > 0);
    const mat = cs.scene.materials[cs.scene.prims[b.prim]['material:binding']], albedo: V = mat.type === 'lambertian' ? mat.albedo : [0, 0, 0];
    const color = w.color, colorIn = color.map((c, k) => (albedo[k] ? c / (albedo[k] * weight) : 0)) as V;
    const line = (k: number, rows: CaseStep['rows'], items?: VecItem[], legend: string[] = []): CaseStep => ({ title: m[k][0], text: m[k][1], rows, scene: items && { items: [...roomItems(), { kind: 'dot', p: b.p, cls: 'rose', label: 'P' }, ...items], fit: ROOM_FIT, home: ROOM_HOME, legend: legend.map((l) => ['red', l]) } });
    return [
      line(0, [{ code: 'share', value: n(share) }, { code: 'random()', value: n(b.nextRandom) }, { code: 'random() < share', value: aimed ? 'True' : 'False' }]),
      line(1, [{ code: 'direction', value: v3(d) }], [{ kind: 'vec', a: b.p, b: add(b.p, mul(b.normal, 160)), cls: 'turq', label: 'n' }, { kind: 'vec', a: b.p, b: add(b.p, aimed ? d : mul(u, 260)), cls: 'red', thick: true }], [`direction = ${v3(d)}`]),
      line(2, [{ code: 'cosine_pdf = dot(n, unit(direction)) / π', value: `${n(dot(b.normal, u))} / π = ${n(surface)}` }]),
      line(3, [{ code: 'lamp_pdf(P, direction)', value: n(lamp) }]),
      line(4, [{ code: 'pdf_value = (1 − share) · cosine_pdf + share · lamp_pdf', value: n(pdf) }]),
      line(5, [{ code: 'scattering_pdf = cosine_pdf', value: n(surface) }, { code: 'weight = scattering_pdf / pdf_value', value: n(weight) }]),
      line(6, [{ code: 'albedo', value: v3(albedo), sw: albedo }, { code: 'color_in', value: v3(colorIn), sw: colorIn }, { code: 'color_0 = albedo · weight · color_in', value: v3(color), sw: color }]),
    ];
  });
</script>

{#snippet shares()}
  <span class="lbl">{tx.share}{locale === 'fr' ? ' :' : ':'}</span>
  {#each [0.1, 0.5, 0.9] as s (s)}<button class:on={share === s} onclick={() => (values.share = s)}>{100 * s} %</button>{/each}
{/snippet}

<StepCase {locale} id="mix-bounce" {cs} {steps} none={ok ? undefined : tx.none} controls={shares} definedAt={{ share: 0, cosine_pdf: 2, lamp_pdf: 3, pdf_value: 4, scattering_pdf: 5, weight: 5 }} keys={[['red', tx.keys[0]], ['turq', tx.keys[1]], ['rose', tx.keys[2]]]} />
