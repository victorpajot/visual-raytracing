<script lang="ts">
  /** Étape 24, premier cas : le premier rebond du sample 0, et le poids que lui donne le rapport des deux densités. */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import { compileScene } from '../../engine/cpu/tracer';
  import { step } from '../../steps/24-lumiere-renvoyee/index';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { keepPick, pick, scatterVisit } from './pick.svelte';
  import { dot, mul, n, v3, type V } from './rayPixel';
  import { ROOM_NAMES } from './room';
  import { unitV } from './solidAngle';
  import { around, crossV, facing, type VecItem } from './vecScene';
  import { angleBetween, walkOf } from './walk';

  let { locale, values = $bindable() }: { locale: Locale; values: ParamValues; part: string } = $props();
  const T = {
    fr: {
      none: 'Ce {{rouge:rayon}} touche la {{or:lampe}} ou sort de la pièce : il ne rebondit pas. Choisis un autre pixel.',
      m: (name: string, d: string) => [
        ['Le rebond', `Le {{rouge:rayon}} touche ${name}. Une {{rouge:direction}} est tirée au hasard : ${d}.`],
        ["L'angle à la {{turquoise:normale}}", "Le cosinus est le produit scalaire de la {{turquoise:normale}} et de la {{rouge:direction}}, ramenée à la longueur 1."],
        ['Ce que renvoie la surface', "`scattering_pdf` est la part de lumière que la surface renvoie autour de cette {{rouge:direction}}."],
        ['À quelle fréquence on la tire', "`pdf_value` est la {{orange:densité}} du tirage dans cette même {{rouge:direction}}."],
        ['Le poids', "Au-dessus de 1, la {{rouge:direction}} est tirée trop rarement et compte plus ; en dessous, elle est tirée trop souvent et compte moins."],
        ['La couleur', "`color_in` est ce que le reste du chemin rapporte. L'albedo de la surface et le poids la multiplient."],
      ],
      how: { cosine: 'plus souvent près de la {{turquoise:normale}}', uniform: "sans préférence dans l'hémisphère", material: "sans préférence, comme cette surface renvoie la lumière" },
      names: { cosine: 'cosinus', uniform: 'uniforme, corrigé', material: 'surface uniforme' }, draw: 'Tirage', keys: ['direction tirée', 'normale', 'point touché'], angle: 'angle',
    },
    en: {
      none: 'This {{rouge:ray}} hits the {{or:lamp}} or leaves the room: it does not bounce. Pick another pixel.',
      m: (name: string, d: string) => [
        ['The bounce', `The {{rouge:ray}} hits ${name}. A {{rouge:direction}} is drawn at random: ${d}.`],
        ['The angle to the {{turquoise:normal}}', 'The cosine is the dot product of the {{turquoise:normal}} and the {{rouge:direction}}, brought to length 1.'],
        ['What the surface sends back', '`scattering_pdf` is the share of light that the surface sends back around this {{rouge:direction}}.'],
        ['How often we draw it', '`pdf_value` is the {{orange:density}} of the draw in this same {{rouge:direction}}.'],
        ['The weight', 'Above 1, the {{rouge:direction}} is drawn too rarely and counts more; below, it is drawn too often and counts less.'],
        ['The colour', '`color_in` is what the rest of the path brings. The albedo of the surface and the weight multiply it.'],
      ],
      how: { cosine: 'more often near the {{turquoise:normal}}', uniform: 'with no preference in the hemisphere', material: 'with no preference, the way this surface sends light back' },
      names: { cosine: 'cosine', uniform: 'uniform, corrected', material: 'uniform surface' }, draw: 'Draw', keys: ['drawn direction', 'normal', 'hit point'], angle: 'angle',
    },
  };
  const tx = $derived(T[locale]);
  const KINDS = ['cosine', 'uniform', 'material'] as const;
  const kind = $derived(values.draw as (typeof KINDS)[number]);
  const cs = $derived(compileScene(step.scene(values)));
  $effect.pre(() => {
    keepPick(cs.camera.imageWidth, cs.camera.imageHeight);
    untrack(() => {
      if (scatterVisit.done) return;
      scatterVisit.done = true;
      // Un pixel du sol dont le sample 0 finit par trouver la lampe : le poids multiplie alors une vraie lumière.
      const { imageWidth: W, imageHeight: H } = cs.camera;
      for (let k = 0; k < 400; k++) {
        const at = { i: Math.floor(W * (0.15 + 0.018 * (k % 20))), j: Math.floor(H * (0.93 - 0.004 * Math.floor(k / 20))) }, w = walkOf(cs, at.i, at.j, 0);
        if (w.end === 'light' && w.bounces.length > 1 && w.bounces.length < 5) return void Object.assign(pick, at);
      }
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));
  const w = $derived(walkOf(cs, i, j, 0));
  const ok = $derived(!!w.bounces[0]?.out && w.bounces[0].kind !== 'light');
  const steps = $derived.by<CaseStep[]>(() => {
    if (!ok) return [];
    const b = w.bounces[0], m = tx.m(ROOM_NAMES[locale][cs.scene.prims[b.prim].path.split('/').pop()!], tx.how[kind]);
    const mat = cs.scene.materials[cs.scene.prims[b.prim]['material:binding']], albedo: V = mat.type === 'lambertian' ? mat.albedo : [0, 0, 0];
    const d = unitV(b.out!), cos = dot(b.normal, d), lambert = cos / Math.PI, U = 1 / (2 * Math.PI);
    const scattering = kind === 'material' ? U : lambert, pdf = kind === 'cosine' ? lambert : U, weight = scattering / pdf;
    const color = w.color, colorIn = color.map((c, k) => (albedo[k] ? c / (albedo[k] * weight) : 0)) as V;
    const O: V = [0, 0, 0], frame = { fit: around([O, b.normal, d], 0.25), home: facing(crossV(b.normal, d)) };
    const base: VecItem[] = [{ kind: 'vec', a: O, b: b.normal, cls: 'turq', label: 'n' }, { kind: 'dot', p: O, cls: 'rose', label: 'P' }];
    const line = (k: number, rows: CaseStep['rows'], items?: VecItem[], legend: string[] = []): CaseStep => ({ title: m[k][0], text: m[k][1], rows, scene: items && { items: [...base, ...items], ...frame, legend: legend.map((l) => ['red', l]) } });
    const out: VecItem = { kind: 'vec', a: O, b: d, cls: 'red', thick: true, label: 'direction' };
    return [
      line(0, [{ code: 'P', value: v3(b.p) }, { code: 'n', value: v3(b.normal) }, { code: 'direction', value: v3(b.out!) }], [out], [`direction = ${v3(d)}`]),
      line(1, [{ code: 'cos_theta = dot(n, unit(direction))', value: n(cos) }, { code: tx.angle, value: `${n(angleBetween(b.normal, d))}°` }], [out, { kind: 'vec', a: O, b: mul(b.normal, cos), cls: 'orange', thick: true, label: 'cos_theta' }, { kind: 'vec', a: d, b: mul(b.normal, cos), cls: 'pale', tip: false, dashed: true }], [`cos_theta = ${n(cos)}`]),
      line(2, [{ code: kind === 'material' ? 'scattering_pdf = 1 / 2π' : 'scattering_pdf = cos_theta / π', value: n(scattering) }]),
      line(3, [{ code: kind === 'cosine' ? 'pdf_value = cos_theta / π' : 'pdf_value = 1 / 2π', value: n(pdf) }]),
      line(4, [{ code: 'weight = scattering_pdf / pdf_value', value: n(weight) }]),
      line(5, [{ code: 'albedo', value: v3(albedo), sw: albedo }, { code: 'color_in', value: v3(colorIn), sw: colorIn }, { code: 'color_0 = albedo · weight · color_in', value: v3(color), sw: color }]),
    ];
  });
</script>

{#snippet draws()}
  <span class="lbl">{tx.draw}{locale === 'fr' ? ' :' : ':'}</span>
  {#each KINDS as k (k)}<button class:on={kind === k} onclick={() => (values.draw = k)}>{tx.names[k]}</button>{/each}
{/snippet}

<StepCase {locale} id="scatter-bounce" {cs} {steps} none={ok ? undefined : tx.none} controls={draws} definedAt={{ cos_theta: 1, scattering_pdf: 2, pdf_value: 3, weight: 4 }} keys={[['red', tx.keys[0]], ['turq', tx.keys[1]], ['rose', tx.keys[2]]]} />
