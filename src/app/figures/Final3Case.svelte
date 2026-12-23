<script lang="ts">
  /**
   * Étape 28 :
   *  - ball : le premier sample du pixel dont le rebond vise la sphère, et sa densité ;
   *  - nan : le calcul qui échoue au point de contact, et ce qu'il fait au pixel.
   */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import { compileScene, lightsPdf } from '../../engine/cpu/tracer';
  import { cosThetaMax, sphereSolidAngle } from '../../engine/sampling';
  import { Vec3 } from '../../engine/vec3';
  import { GLASS_BALL } from '../../scenes/book3';
  import { step } from '../../steps/28-scene-finale/index';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { FINAL3_FLOOR, final3Visit, keepPick, pick } from './pick.svelte';
  import { add, dot, mul, n, sub, v3, type V } from './rayPixel';
  import { ROOM_NAMES } from './room';
  import { unitV } from './solidAngle';
  import { ballFit, crossV, facing, type VecItem } from './vecScene';
  import { walkOf } from './walk';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'ball' | 'nan' } = $props();
  const T = {
    fr: {
      none: "Aucun rebond de ce pixel ne vise la {{ciel:sphère}} : le {{rouge:rayon}} touche la {{or:lampe}}, le verre, ou une surface qui leur tourne le dos. Choisis un autre pixel.",
      m: (name: string, s: number) => [
        ['La cible', `On suit le sample ${s}, le premier de ce pixel qui vise la {{ciel:sphère}}. Le {{rouge:rayon}} touche ${name}, en {{rose:P}}.`],
        ['La distance au {{violet:centre}}', "`axis` va de {{rose:P}} au {{violet:centre}} de la {{ciel:sphère}} : c'est l'axe du cône."],
        ['Le bord du cône', "Un {{rouge:rayon}} qui frôle la {{ciel:sphère}} forme un angle droit avec son {{vert:rayon}}. Le sinus de l'angle au bord vaut donc {{vert:radius}} / distance."],
        ['La {{rouge:direction}} tirée', "`r2` place la direction entre l'axe (1) et le bord (`cos_max`), `r1` la fait tourner autour de l'axe."],
        ['Sa {{orange:densité}} vers la {{ciel:sphère}}', "La même pour toutes les directions du cône : 1 divisé par son angle solide."],
        ['Les deux cibles', "On choisit l'une ou l'autre une fois sur deux, donc on fait la moyenne des deux densités."],
        ['Le poids', "Le mélange avec la densité de la surface, comme à la leçon précédente, puis la division."],
      ],
      nan: [
        ['Le point de contact', "La {{ciel:sphère}} est posée sur le sol. Au contact, la distance au {{violet:centre}} vaut le {{vert:rayon}} ; un arrondi peut la rendre un peu plus petite."],
        ['La racine', "On cherche alors la racine d'un nombre négatif. Elle n'existe pas : l'ordinateur répond `NaN`, « not a number »."],
        ['La contagion', "Toute opération avec `NaN` donne `NaN`. Un seul sample suffit à effacer les autres."],
        ['Le reconnaître', "`NaN` est la seule valeur différente d'elle-même. C'est le test le plus court.{{livre:La solution du livre : remplacer par zéro les canaux qui échouent à ce test. Le pixel devient noir au lieu de NaN, donc les autres samples restent perdus si on teste après la moyenne.}}"],
        ["L'éviter", "Ici, la racine est limitée à zéro avant le calcul, et un chemin dont la densité est nulle s'arrête."],
      ],
      keys: ['résultat de la ligne', 'point touché', 'sphère'], mean: 'moyenne de 1000 samples',
    },
    en: {
      none: 'No bounce of this pixel aims at the {{ciel:sphere}}: the {{rouge:ray}} hits the {{or:lamp}}, the glass, or a surface that has its back to them. Pick another pixel.',
      m: (name: string, s: number) => [
        ['The target', `We follow sample ${s}, the first one of this pixel that aims at the {{ciel:sphere}}. The {{rouge:ray}} hits ${name}, at {{rose:P}}.`],
        ['The distance to the {{violet:centre}}', '`axis` goes from {{rose:P}} to the {{violet:centre}} of the {{ciel:sphere}}: it is the axis of the cone.'],
        ['The edge of the cone', 'A {{rouge:ray}} that grazes the {{ciel:sphere}} makes a right angle with its {{vert:radius}}. So the sine of the angle at the edge is {{vert:radius}} / distance.'],
        ['The drawn {{rouge:direction}}', '`r2` places the direction between the axis (1) and the edge (`cos_max`), `r1` turns it around the axis.'],
        ['Its {{orange:density}} to the {{ciel:sphere}}', 'The same for all the directions of the cone: 1 divided by its solid angle.'],
        ['The two targets', 'We choose one or the other one time in two, so we average the two densities.'],
        ['The weight', 'The mixture with the density of the surface, as in the previous lesson, then the division.'],
      ],
      nan: [
        ['The contact point', 'The {{ciel:sphere}} rests on the floor. At the contact, the distance to the {{violet:centre}} is the {{vert:radius}}; rounding can make it a little smaller.'],
        ['The root', 'We then look for the root of a negative number. It does not exist: the computer answers `NaN`, “not a number”.'],
        ['The contagion', 'Any operation with `NaN` gives `NaN`. A single sample is enough to erase the others.'],
        ['Recognising it', "`NaN` is the only value that differs from itself. This is the shortest test.{{livre:The book's solution: replace with zero the channels that fail this test. The pixel becomes black instead of NaN, so the other samples stay lost if we test after the mean.}}"],
        ['Avoiding it', 'Here, the root is limited to zero before the computation, and a path whose density is zero stops.'],
      ],
      keys: ['result of the line', 'hit point', 'sphere'], mean: 'mean of 1000 samples',
    },
  };
  const tx = $derived(T[locale]);
  const cs = $derived(compileScene(step.scene({ ...values, content: 'glass', aim: 'both' })));
  $effect.pre(() => {
    keepPick(cs.camera.imageWidth, cs.camera.imageHeight);
    untrack(() => {
      if (final3Visit.done) return;
      final3Visit.done = true;
      Object.assign(pick, { i: Math.floor(cs.camera.imageWidth * FINAL3_FLOOR[0]), j: Math.floor(cs.camera.imageHeight * FINAL3_FLOOR[1]) });
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));
  /** Le premier sample du pixel qui vise la sphère (un sur quatre, en moyenne). */
  const w = $derived.by(() => {
    if (part !== 'ball') return null;
    for (let s = 0; s < 64; s++) { const q = walkOf(cs, i, j, s); if (q.bounces[0]?.draw?.aimed === 1) return q; }
    return null;
  });
  const C: V = GLASS_BALL.center, R = GLASS_BALL.radius;
  const ball = $derived.by<CaseStep[]>(() => {
    const b = w?.bounces[0];
    if (!w || !b?.draw) return [];
    const m = tx.m(ROOM_NAMES[locale][cs.scene.prims[b.prim].path.split('/').pop()!], w.s), axis = sub(C, b.p), d2 = dot(axis, axis), cosMax = cosThetaMax(R, d2), sr = sphereSolidAngle(cosMax), d = unitV(b.out!), cos = dot(d, unitV(axis));
    const targets = lightsPdf(cs, cs.sampler!.targets, Vec3.fromArray(b.p), Vec3.fromArray(b.out!)), lamp = Math.max(0, 2 * targets - 1 / sr), surface = b.draw.scattering;
    const P: VecItem = { kind: 'dot', p: b.p, cls: 'rose', label: 'P' }, S: VecItem = { kind: 'ball', c: C, r: R, cls: 'ciel' };
    const line = (k: number, rows: CaseStep['rows'], items?: VecItem[], legend: string[] = []): CaseStep => ({ title: m[k][0], text: m[k][1], rows, scene: items && { items: [S, P, ...items], fit: [...ballFit(C, R), b.p], home: facing(crossV(d, axis)), legend: legend.map((l) => ['red', l]) } });
    return [
      line(0, [{ code: 'P', value: v3(b.p) }, { code: 'center', value: v3(C) }, { code: 'radius', value: n(R) }]),
      line(1, [{ code: 'axis = center − P', value: v3(axis) }, { code: 'distance² = dot(axis, axis)', value: n(d2) }], [{ kind: 'vec', a: b.p, b: C, cls: 'red', thick: true, label: 'axis' }], [`distance = ${n(Math.sqrt(d2))}`]),
      line(2, [{ code: 'sin_max = radius / distance', value: n(R / Math.sqrt(d2)) }, { code: 'cos_max = √(1 − radius² / distance²)', value: n(cosMax) }]),
      line(3, [{ code: 'cos_theta = 1 + r2 · (cos_max − 1)', value: n(cos) }, { code: 'direction', value: v3(d) }], [{ kind: 'vec', a: b.p, b: C, cls: 'pale' }, { kind: 'vec', a: b.p, b: add(b.p, mul(d, 1.3 * Math.sqrt(d2))), cls: 'red', thick: true }], [`direction = ${v3(d)}`]),
      line(4, [{ code: 'solid_angle = 2π · (1 − cos_max)', value: n(sr) }, { code: 'ball_pdf = 1 / solid_angle', value: n(1 / sr) }]),
      line(5, [{ code: 'lamp_pdf', value: n(lamp < 1e-9 ? 0 : lamp) }, { code: 'targets_pdf = (lamp_pdf + ball_pdf) / 2', value: n(targets) }]),
      line(6, [{ code: 'cosine_pdf', value: n(surface) }, { code: 'pdf_value = 0.5 · cosine_pdf + 0.5 · targets_pdf', value: n(b.draw.pdf) }, { code: 'weight = cosine_pdf / pdf_value', value: n(surface / b.draw.pdf) }]),
    ];
  });
  const NEAR = 8099.999;
  const nan = $derived.by<CaseStep[]>(() => {
    const m = tx.nan, line = (k: number, rows: CaseStep['rows']): CaseStep => ({ title: m[k][0], text: m[k][1], rows });
    return [
      line(0, [{ code: 'radius²', value: '8100' }, { code: 'distance²', value: String(NEAR) }]),
      line(1, [{ code: '1 − radius² / distance²', value: (1 - 8100 / NEAR).toExponential(2) }, { code: 'cos_max = √(1 − radius² / distance²)', value: String(Math.sqrt(1 - 8100 / NEAR)) }]),
      line(2, [{ code: 'pdf_value', value: 'NaN' }, { code: 'color_0 = albedo · weight · color_in', value: 'NaN' }, { code: tx.mean, value: 'NaN' }]),
      line(3, [{ code: '0.5 != 0.5', value: 'False' }, { code: 'NaN != NaN', value: 'True' }]),
      line(4, [{ code: 'cos_max = √max(0, 1 − radius² / distance²)', value: '0' }, { code: 'solid_angle = 2π · (1 − 0)', value: n(2 * Math.PI) }, { code: 'ball_pdf = 1 / solid_angle', value: n(1 / (2 * Math.PI)) }]),
    ];
  });
</script>

{#if part === 'ball'}
  <StepCase {locale} id="final3-ball" {cs} steps={ball} none={w ? undefined : tx.none} follow={false} definedAt={{ P: 0, center: 0, radius: 0, axis: 1, 'distance²': 1, cos_max: 2, solid_angle: 4, ball_pdf: 4, lamp_pdf: 5, targets_pdf: 5, pdf_value: 6, cosine_pdf: 6 }} keys={[['red', tx.keys[0]], ['rose', tx.keys[1]], ['ciel', tx.keys[2]]]} />
{:else}
  <StepCase {locale} id="final3-nan" {cs} steps={nan} keys={[]} image={false} />
{/if}
