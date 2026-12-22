<script lang="ts">
  /**
   * Étape 10, les deux cas pratiques :
   *  - build : les trois axes, la focale et le capteur, à partir des quatre réglages ;
   *  - ray : le rayon du pixel choisi, sur le capteur tourné.
   * Les axes et le capteur viennent du moteur (cameraGeometry) ; seuls les produits intermédiaires
   * (lookfrom − lookat, vup × w) sont refaits ici, avec ses fonctions.
   */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import { compileScene } from '../../engine/cpu/tracer';
  import { step } from '../../steps/10-camera/index';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { CAMERA_VIEW, ballsOf, camFrame, sensorItems } from './cameraDraw';
  import { cameraVisit, keepPick, pick } from './pick.svelte';
  import { add, mul, n, sub, v3, type V } from './rayPixel';
  import { around, crossV, facing, type Cls, type VecItem, type VecScene } from './vecScene';
  import { tup, walkOf } from './walk';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'build' | 'ray' } = $props();

  const T = {
    fr: {
      steps: [
        ["L'axe arrière", "De la cible vers l'{{or:œil}}, ramené à la longueur 1. {{turquoise:w}} pointe derrière la caméra, comme +z dans les leçons précédentes."],
        ["La droite de l'image", "Le produit vectoriel donne un vecteur perpendiculaire à vup et à {{turquoise:w}}. On le ramène à la longueur 1."],
        ["Le haut de l'image", "Perpendiculaire à {{turquoise:w}} et à {{ciel:u}}. Ce n'est pas vup : quand la caméra plonge, {{ciel:v}} bascule avec elle."],
        ['La focale', "La moitié du {{ciel:capteur}} est vue sous la moitié du champ. La tangente de cet angle relie les deux longueurs."],
        ['Le {{ciel:capteur}}', "Ses deux bords suivent {{ciel:u}} et {{ciel:v}} au lieu de x et y. Son centre est à une focale devant l'{{or:œil}}, du côté opposé à {{turquoise:w}}."],
        ['Le point du {{ciel:capteur}}', "Le même calcul qu'avec une caméra droite : partir du premier pixel, avancer de i pas à droite et de j pas en bas, plus le décalage tiré par le sample."],
        ['La {{rouge:direction}}', "Du point de l'{{or:œil}} à ce point du {{ciel:capteur}}. L'{{or:œil}} n'est plus à l'origine : la soustraction change maintenant quelque chose."],
        ['Ce que touche le {{rouge:rayon}}', "La suite est celle des leçons précédentes : rien, dans les rebonds, ne sait où se trouve la caméra."],
      ],
      keys: ['œil', 'point visé', 'u, v et capteur', 'w', 'résultat de la ligne', 'pas intermédiaires'],
      vfov: 'champ', sky: 'le rayon ne touche rien : la couleur du fond', kinds: { matte: 'mate', metal: 'métal', glass: 'verre' } as Record<string, string>,
      hit: (k: string) => `surface touchée : ${k}`, bounces: (k: number) => `couleur du sample 0, après ${k} rebond${k > 1 ? 's' : ''}`,
    },
    en: {
      steps: [
        ['The backward axis', 'From the target to the {{or:eye}}, brought to length 1. {{turquoise:w}} points behind the camera, like +z in the previous lessons.'],
        ['The right of the image', 'The cross product gives a vector perpendicular to vup and to {{turquoise:w}}. We bring it to length 1.'],
        ['The top of the image', 'Perpendicular to {{turquoise:w}} and to {{ciel:u}}. It is not vup: when the camera looks down, {{ciel:v}} tips over with it.'],
        ['The focal length', 'Half the {{ciel:sensor}} is seen under half the field of view. The tangent of that angle links the two lengths.'],
        ['The {{ciel:sensor}}', 'Its two edges follow {{ciel:u}} and {{ciel:v}} instead of x and y. Its centre is one focal length in front of the {{or:eye}}, on the side opposite to {{turquoise:w}}.'],
        ['The point on the {{ciel:sensor}}', 'The same computation as with a level camera: start from the first pixel, move i steps right and j steps down, plus the offset drawn by the sample.'],
        ['The {{rouge:direction}}', 'From the {{or:eye}} to that point on the {{ciel:sensor}}. The {{or:eye}} is no longer at the origin: the subtraction now changes something.'],
        ['What the {{rouge:ray}} hits', 'The rest is that of the previous lessons: nothing in the bounces knows where the camera is.'],
      ],
      keys: ['eye', 'point aimed at', 'u, v and sensor', 'w', 'result of the line', 'intermediate steps'],
      vfov: 'field of view', sky: 'the ray hits nothing: the background colour', kinds: { matte: 'matte', metal: 'metal', glass: 'glass' } as Record<string, string>,
      hit: (k: string) => `surface hit: ${k}`, bounces: (k: number) => `colour of sample 0, after ${k} bounce${k > 1 ? 's' : ''}`,
    },
  };
  const tx = $derived(T[locale]);

  const cs = $derived(compileScene(step.scene(values)));
  $effect.pre(() => {
    const { imageWidth, imageHeight } = cs.camera;
    keepPick(imageWidth, imageHeight);
    untrack(() => {
      if (cameraVisit.done) return;
      cameraVisit.done = true;
      Object.assign(pick, { i: Math.floor(0.66 * imageWidth), j: Math.floor(0.25 * imageHeight) });
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));
  const w0 = $derived(walkOf(cs, i, j, 0));

  const steps = $derived.by<CaseStep[]>(() => {
    const s = tx.steps;
    const f = camFrame(cs), cam = cs.scene.camera, g = cs.camera;
    const vup = cam.vup as V;
    const back = sub(f.eye, f.at);
    const c = crossV(vup, f.w);
    const balls = ballsOf(cs);
    const O: V = [0, 0, 0];
    const eyeDot: VecItem = { kind: 'dot', p: f.eye, cls: 'or', label: 'eye' };
    const unitAxes = (items: VecItem[], legend: VecScene['legend']): VecScene => ({
      items: [...items, { kind: 'dot', p: O, cls: 'or', r: 4 }],
      fit: around([O, vup, f.w, f.u, f.v], 0.05),
      legend,
      home: { yaw: -0.5, pitch: 0.42 },
    });
    const ax = (d: V, cls: Cls, label: string, thick = false): VecItem => ({ kind: 'vec', a: O, b: d, cls, label, thick });
    const half = cam.vfov / 2;
    const top = add(f.center, mul(f.v, 4));
    const su = mul(f.u, g.viewportWidth), sv = mul(f.v, -g.viewportHeight);
    const ul = f.corners[0];

    const build: CaseStep[] = [
      {
        title: s[0][0], text: s[0][1],
        rows: [
          { code: 'lookfrom', value: v3(f.eye) },
          { code: 'lookat', value: v3(f.at) },
          { code: 'lookfrom − lookat', value: v3(back) },
          { code: '|lookfrom − lookat|', value: n(Math.hypot(...back)) },
          { code: 'w = unit_vector(lookfrom − lookat)', value: v3(f.w) },
        ],
        scene: {
          items: [...balls.items, { kind: 'vec', a: f.at, b: f.eye, cls: 'pale', dashed: true, label: 'lookfrom − lookat', at: 'mid' }, { kind: 'vec', a: f.eye, b: add(f.eye, mul(f.w, 8)), cls: 'red', thick: true, label: 'w' }, { kind: 'dot', p: f.at, cls: 'violet', label: 'lookat' }, { ...eyeDot, label: 'lookfrom' } as VecItem],
          fit: [...balls.fit, f.eye, add(f.eye, mul(f.w, 8))],
          legend: [['red', `w = ${v3(f.w)}`]],
          home: CAMERA_VIEW,
        },
      },
      {
        title: s[1][0], text: s[1][1],
        rows: [
          { code: 'vup', value: v3(vup) },
          { code: 'cross(vup, w)', value: v3(c) },
          { code: `|cross(vup, w)| = ${n(Math.hypot(...c))}`, detail: true },
          { code: 'u = unit_vector(cross(vup, w))', value: v3(f.u) },
        ],
        scene: unitAxes([ax(vup, 'orange', 'vup'), ax(f.w, 'turq', 'w'), ax(f.u, 'red', 'u', true)], [['orange', `vup = ${v3(vup)}`], ['red', `u = ${v3(f.u)}`]]),
      },
      {
        title: s[2][0], text: s[2][1],
        rows: [{ code: 'v = cross(w, u)', value: v3(f.v) }],
        scene: unitAxes([{ kind: 'vec', a: O, b: vup, cls: 'orange', dashed: true, label: 'vup' }, ax(f.w, 'turq', 'w'), ax(f.u, 'ciel', 'u'), ax(f.v, 'red', 'v', true)], [['red', `v = ${v3(f.v)}`]]),
      },
      {
        title: s[3][0], text: s[3][1],
        rows: [
          { code: 'vfov / 2', value: `${n(half)}°` },
          { code: 'tan(vfov / 2)', value: n(Math.tan((half * Math.PI) / 180)) },
          { code: 'sensor_height / 2', value: n((cam.verticalAperture ?? 0) / 2) },
          { code: 'focal_length = (sensor_height / 2) / tan(vfov / 2)', value: n(f.focal) },
        ],
        scene: {
          items: [
            { kind: 'vec', a: f.eye, b: f.center, cls: 'red', thick: true, tip: false, label: 'focal_length', at: 'mid' },
            { kind: 'vec', a: f.center, b: top, cls: 'ciel', thick: true, tip: false, label: 'sensor_height / 2', at: 'mid' },
            { kind: 'vec', a: f.center, b: add(f.center, mul(f.v, -4)), cls: 'ciel', tip: false },
            { kind: 'vec', a: f.eye, b: top, cls: 'pale', dashed: true, tip: false },
            { kind: 'vec', a: f.eye, b: add(f.center, mul(f.v, -4)), cls: 'pale', dashed: true, tip: false },
            eyeDot,
          ],
          fit: [f.eye, top, add(f.center, mul(f.v, -4))],
          legend: [['pale', `vfov / 2 = ${n(half)}°`], ['red', `focal_length = ${n(f.focal)}`]],
          // De profil, l'image vers la droite : u pointe vers le lecteur ou s'en éloigne selon la caméra.
          home: facing(f.u),
        },
      },
      {
        title: s[4][0], text: s[4][1],
        rows: [
          { code: 'sensor_u = sensor_width × u', value: v3(su) },
          { code: 'sensor_v = −sensor_height × v', value: v3(sv) },
          { code: 'upper_left = lookfrom − focal_length × w − sensor_u / 2 − sensor_v / 2', value: v3(ul) },
        ],
        scene: {
          items: [...balls.items, ...sensorItems(f), { kind: 'vec', a: ul, b: add(ul, su), cls: 'ciel', thick: true, label: 'sensor_u', at: 'mid' }, { kind: 'vec', a: ul, b: add(ul, sv), cls: 'ciel', thick: true, label: 'sensor_v', at: 'mid' }, { kind: 'dot', p: ul, cls: 'red', label: 'upper_left' }, eyeDot],
          fit: [...balls.fit, f.eye, ...f.corners],
          legend: [['red', `upper_left = ${v3(ul)}`]],
          home: CAMERA_VIEW,
        },
      },
    ];

    const du = tup(g.pixelDeltaU), dv = tup(g.pixelDeltaV), p00 = tup(g.pixel00);
    const center = add(add(p00, mul(du, i)), mul(dv, j));
    const point = add(w0.origin, w0.dir);
    const hit = w0.bounces[0];
    const P = hit?.p;
    const reach = P ?? add(f.eye, mul(w0.dir, 60 / Math.hypot(...w0.dir)));
    const ray: CaseStep[] = [
      {
        title: s[5][0], text: s[5][1],
        rows: [
          { code: 'pixel_delta_u = sensor_u / image_width', value: v3(du) },
          { code: 'pixel_delta_v = sensor_v / image_height', value: v3(dv) },
          { code: 'pixel00 = upper_left + 0.5 × (pixel_delta_u + pixel_delta_v)', value: v3(p00) },
          { code: `pixel_center = pixel00 + ${i} × pixel_delta_u + ${j} × pixel_delta_v`, value: v3(center) },
          { code: 'pixel_sample = pixel_center + offset', value: v3(point) },
        ],
        scene: {
          items: [{ kind: 'poly', pts: f.corners, cls: 'ciel' }, { kind: 'vec', a: p00, b: add(p00, mul(du, i)), cls: 'pale', label: `${i} × delta_u`, at: 'mid' }, { kind: 'vec', a: add(p00, mul(du, i)), b: center, cls: 'pale', label: `${j} × delta_v`, at: 'mid' }, { kind: 'dot', p: p00, cls: 'ciel', r: 4, label: 'pixel00' }, { kind: 'dot', p: point, cls: 'red', label: 'pixel_sample' }],
          fit: f.corners,
          legend: [['red', `pixel_sample = ${v3(point)}`]],
          // Le capteur vu de face, depuis l'œil.
          home: { yaw: Math.atan2(-f.w[0], f.w[2]), pitch: Math.asin(Math.max(-1, Math.min(1, f.w[1]))) },
        },
      },
      {
        title: s[6][0], text: s[6][1],
        rows: [{ code: 'direction = pixel_sample − lookfrom', value: v3(w0.dir) }],
        scene: {
          items: [...sensorItems(f), { kind: 'vec', a: f.eye, b: point, cls: 'red', thick: true, label: 'direction', at: 'mid' }, { kind: 'dot', p: point, cls: 'ciel', r: 4 }, eyeDot],
          fit: [f.eye, ...f.corners],
          legend: [['red', `direction = ${v3(w0.dir)}`]],
          home: CAMERA_VIEW,
        },
      },
      {
        title: s[7][0], text: s[7][1],
        rows: hit
          ? [
              { code: 't', value: n(hit.t) },
              { code: 'P = lookfrom + t × direction', value: v3(hit.p) },
              { code: tx.hit(tx.kinds[hit.kind] ?? hit.kind), detail: true },
              { code: tx.bounces(w0.bounces.length), detail: true },
              { code: 'color', value: v3(w0.color), sw: w0.color },
            ]
          : [{ code: tx.sky, detail: true }, { code: 'color', value: v3(w0.color), sw: w0.color }],
        scene: {
          items: [...balls.items, ...sensorItems(f), { kind: 'vec', a: f.eye, b: reach, cls: 'red', thick: true }, ...(P ? [{ kind: 'dot', p: P, cls: 'rose', label: 'P' } as VecItem] : []), eyeDot],
          fit: [...balls.fit, f.eye, ...f.corners, ...(P ? [P] : [])],
          legend: hit ? [['lime', `t = ${n(hit.t)}`], ['rose', `P = ${v3(hit.p)}`]] : [['pale', tx.sky]],
          home: CAMERA_VIEW,
        },
      },
    ];
    return part === 'build' ? build : ray;
  });

  const DEFINED = {
    build: { lookfrom: 0, lookat: 0, w: 0, vup: 1, u: 1, v: 2, focal_length: 3, sensor_u: 4, sensor_v: 4, upper_left: 4 } as Record<string, number>,
    ray: { pixel_delta_u: 0, pixel_delta_v: 0, pixel00: 0, pixel_center: 0, pixel_sample: 0, direction: 1, t: 2, P: 2 } as Record<string, number>,
  };
  const KEYS: Cls[] = ['or', 'violet', 'ciel', 'turq', 'red', 'pale'];
  const keys = $derived(KEYS.map((c, k): [Cls, string] => [c, tx.keys[k]]));
</script>

<StepCase {locale} id="cam-{part}" {cs} {steps} start={part === 'build' ? 0 : 5} definedAt={DEFINED[part]} {keys}>
  {#snippet controls()}
    {#if part === 'build'}
      <span class="lbl">{tx.vfov}{locale === 'fr' ? ' :' : ':'}</span>
      {#each [20, 30, 60, 90] as a (a)}<button class:on={values.vfov === a} onclick={() => (values.vfov = a)}>{a}°</button>{/each}
    {/if}
  {/snippet}
</StepCase>
