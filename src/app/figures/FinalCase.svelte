<script lang="ts">
  /**
   * Étape 12, les deux cas pratiques :
   *  - path : le chemin du sample 0 du pixel choisi, surface après surface, jusqu'au ciel ;
   *  - cost : le nombre de tests rayon-sphère de l'image, compté à partir de chemins rejoués.
   */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import { compileScene } from '../../engine/cpu/tracer';
  import { step } from '../../steps/12-final/index';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { finalVisit, keepPick, pick } from './pick.svelte';
  import { add, mul, n, v3, type V } from './rayPixel';
  import { around, ballFit, crossV, facing, type Cls, type VecItem, type VecScene } from './vecScene';
  import { pixelMean, walkOf, type Bounce, type Walk } from './walk';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'path' | 'cost' } = $props();

  const T = {
    fr: {
      start: ["Le {{rouge:rayon}} de la caméra", "Il part d'un point du petit disque de défocus et passe par le pixel. On commence avec toute la lumière : throughput = 1 dans chaque canal."],
      bounce: (k: number) => `Rebond ${k}`,
      kinds: { ground: 'le sol', big: { matte: 'la grosse sphère mate', metal: 'la grosse sphère de métal', glass: 'la grosse sphère de verre' }, small: { matte: 'une petite sphère mate', metal: 'une petite sphère de métal', glass: 'une petite sphère de verre' } } as Kinds,
      does: { matte: "La direction est tirée autour de la {{turquoise:normale}}, et l'albedo dit quelle part de chaque canal repart.", metal: "La direction est celle du reflet, brouillée par le fuzz. L'albedo teinte le reflet.", glass: "Reflet ou réfraction, au tirage. Le verre n'absorbe rien : son albedo vaut 1." } as Record<string, string>,
      sky: ['Le ciel', "Plus rien sur le chemin : le {{rouge:rayon}} rapporte la couleur du fond, multipliée par la part que chaque surface a renvoyée."],
      absorbed: ['Absorbé', 'Le fuzz a envoyé la direction sous la surface : ce sample rapporte du noir.'],
      max: ['Trop de rebonds', 'Le chemin a atteint max_depth sans trouver le ciel : il rapporte du noir.'],
      pixel: ['Le pixel', "On recommence pour chaque sample, avec d'autres tirages, et on fait la moyenne."],
      more: (k: number) => `et ${k} autres rebonds, non affichés`,
      cost: [
        ['Les {{rouge:rayons}} de la caméra', "Un par sample, dans chaque pixel."],
        ['Les segments', "Chaque rebond relance un {{rouge:rayon}}. La moyenne est mesurée sur des chemins répartis dans l'image."],
        ['Les tests', "Chaque segment est comparé à toutes les sphères, pour garder la plus proche."],
        ['Avec un arbre', "Le tome 2 range les sphères dans un arbre, le BVH, et n'ouvre que les branches que le {{rouge:rayon}} traverse. Un arbre qui divise en deux à chaque étage a log2(spheres) étages. C'est un ordre de grandeur, pas une mesure : un rayon visite souvent plusieurs branches."],
      ],
      keys: ['point touché', 'normale', 'chemin du rayon', 'arrivée'], samples: 'samples', times: 'fois moins de tests',
    },
    en: {
      start: ['The camera {{rouge:ray}}', 'It leaves from a point of the small defocus disk and goes through the pixel. We start with all the light: throughput = 1 in each channel.'],
      bounce: (k: number) => `Bounce ${k}`,
      kinds: { ground: 'the ground', big: { matte: 'the large matte sphere', metal: 'the large metal sphere', glass: 'the large glass sphere' }, small: { matte: 'a small matte sphere', metal: 'a small metal sphere', glass: 'a small glass sphere' } } as Kinds,
      does: { matte: 'The direction is drawn around the {{turquoise:normal}}, and the albedo says which share of each channel leaves.', metal: 'The direction is that of the reflection, blurred by the fuzz. The albedo tints the reflection.', glass: 'Reflection or refraction, by a draw. Glass absorbs nothing: its albedo is 1.' } as Record<string, string>,
      sky: ['The sky', 'Nothing left on the way: the {{rouge:ray}} brings back the background colour, multiplied by the share each surface sent back.'],
      absorbed: ['Absorbed', 'The fuzz sent the direction under the surface: this sample brings back black.'],
      max: ['Too many bounces', 'The path reached max_depth without finding the sky: it brings back black.'],
      pixel: ['The pixel', 'We start again for each sample, with other draws, and take the mean.'],
      more: (k: number) => `and ${k} more bounces, not shown`,
      cost: [
        ['The camera {{rouge:rays}}', 'One per sample, in every pixel.'],
        ['The segments', 'Each bounce sends a new {{rouge:ray}}. The mean is measured on paths spread over the image.'],
        ['The tests', 'Each segment is compared with every sphere, to keep the closest one.'],
        ['With a tree', 'Book 2 sorts the spheres into a tree, the BVH, and only opens the branches the {{rouge:ray}} goes through. A tree that splits in two at each level has log2(spheres) levels. This is an order of magnitude, not a measurement: a ray often visits several branches.'],
      ],
      keys: ['hit point', 'normal', 'path of the ray', 'incoming'], samples: 'samples', times: 'times fewer tests',
    },
  };
  type Kinds = { ground: string; big: Record<string, string>; small: Record<string, string> };
  const tx = $derived(T[locale]);
  const big = (x: number) => Math.round(x).toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-US');
  const SHOWN = 6;

  const cs = $derived(compileScene(step.scene(values)));

  /** Un pixel dont le chemin raconte quelque chose : le plus de matériaux différents en peu de rebonds. */
  function interesting(): { i: number; j: number } {
    const { imageWidth: W, imageHeight: H } = cs.camera;
    let best = { i: W >> 1, j: H >> 1 }, score = -1;
    for (let b = 1; b < 18; b++)
      for (let a = 1; a < 32; a++) {
        const i = Math.floor((a * W) / 32), j = Math.floor((b * H) / 18);
        const w = walkOf(cs, i, j, 0);
        if (w.end !== 'background' || w.bounces.length > 5) continue;
        const v = new Set(w.bounces.map((x) => x.kind)).size * 10 - w.bounces.length;
        if (v > score) { score = v; best = { i, j }; }
      }
    return best;
  }
  $effect.pre(() => {
    keepPick(cs.camera.imageWidth, cs.camera.imageHeight);
    untrack(() => {
      if (finalVisit.done) return;
      finalVisit.done = true;
      Object.assign(pick, interesting());
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));

  const nameOf = (b: Bounce) => (b.radius > 100 ? tx.kinds.ground : (b.radius > 0.5 ? tx.kinds.big : tx.kinds.small)[b.kind]);
  const unit = (d: V): V => mul(d, 1 / Math.hypot(...d));

  /** La surface touchée vue de près : la sphère, ou un morceau de sol. */
  function closeUp(b: Bounce): VecScene {
    const size = b.radius > 100 ? 0.6 : b.radius * 1.4;
    const flat = b.radius > 100;
    const from = add(b.p, mul(unit(b.dir), -size)), to = b.out ? add(b.p, mul(unit(b.out), size)) : b.p;
    const nEnd = add(b.p, mul(b.normal, size * 0.7));
    const s = size * 1.3;
    const ground: V[] = [[-s, 0, -s], [s, 0, -s], [s, 0, s], [-s, 0, s]].map((o) => add(b.p, o as V));
    const items: VecItem[] = [
      flat ? { kind: 'poly', pts: ground, cls: 'texte' } : { kind: 'ball', c: b.center, r: b.radius, cls: b.kind === 'glass' ? 'ciel' : 'texte' },
      { kind: 'vec', a: from, b: b.p, cls: 'pale', label: `direction_${b.k}`, at: 'mid' },
      { kind: 'vec', a: b.p, b: nEnd, cls: 'turq', label: 'n' },
      ...(b.out ? [{ kind: 'vec', a: b.p, b: to, cls: 'red', thick: true, label: `direction_${b.k + 1}` } as VecItem] : []),
      { kind: 'dot', p: b.p, cls: 'rose', label: `P_${b.k}` },
    ];
    const side = facing(crossV(unit(b.dir), b.normal));
    return {
      items,
      fit: flat ? [...ground, from, to, nEnd] : [...ballFit(b.center, b.radius), from, to, nEnd],
      legend: [['rose', `P_${b.k} = ${v3(b.p)}`], ['red', b.out ? `direction_${b.k + 1} = ${v3(b.out)}` : '–']],
      home: flat ? { yaw: side.yaw, pitch: Math.min(side.pitch, 0.35) } : side,
    };
  }

  function overview(w: Walk): VecScene {
    const bigs = cs.spheres.filter((s) => s.radius > 0.5 && s.radius < 100);
    const c = (s: (typeof bigs)[number]): V => [s.center.x, s.center.y, s.center.z];
    const pts = w.bounces.map((b) => b.p);
    const end = w.bounces[0]?.p ?? add(w.origin, mul(w.dir, 1.2));
    return {
      items: [
        ...bigs.map((s): VecItem => ({ kind: 'ball', c: c(s), r: s.radius, cls: s.material.type === 'dielectric' ? 'ciel' : 'texte' })),
        { kind: 'vec', a: w.origin, b: end, cls: 'red', thick: true, label: 'direction_0', at: 'mid' },
        ...(pts.length ? [{ kind: 'dot', p: pts[0], cls: 'rose', label: 'P_0' } as VecItem] : []),
        { kind: 'dot', p: w.origin, cls: 'or', label: 'origin_0' },
      ],
      fit: [...bigs.flatMap((s) => ballFit(c(s), s.radius)), ...around([w.origin, end], 0.2)],
      legend: [['red', `direction_0 = ${v3(w.dir)}`]],
      home: { yaw: 0.35, pitch: 0.3 },
    };
  }

  const steps = $derived.by<CaseStep[]>(() => {
    if (part === 'cost') return [];
    const w = walkOf(cs, i, j, 0);
    let through: V = [1, 1, 1];
    const out: CaseStep[] = [
      { title: tx.start[0], text: tx.start[1], rows: [{ code: 'origin_0', value: v3(w.origin) }, { code: 'direction_0', value: v3(w.dir) }], scene: overview(w) },
    ];
    for (const b of w.bounces) {
      const before = through;
      const a = b.attenuation ?? [0, 0, 0];
      through = [before[0] * a[0], before[1] * a[1], before[2] * a[2]];
      if (b.k >= SHOWN) continue;
      out.push({
        title: `${tx.bounce(b.k + 1)}${locale === 'fr' ? ' :' : ':'} ${nameOf(b)}`,
        text: tx.does[b.kind],
        rows: [
          { code: `t_${b.k}`, value: n(b.t) },
          { code: `P_${b.k}`, value: v3(b.p) },
          { code: 'albedo', value: v3(a), sw: a },
          { code: `throughput = ${v3(before)} × albedo`, value: v3(through) },
        ],
        scene: closeUp(b),
      });
    }
    const end = w.end === 'background' ? tx.sky : w.end === 'absorbed' ? tx.absorbed : tx.max;
    out.push({
      title: end[0], text: end[1],
      rows: [
        ...(w.bounces.length > SHOWN ? [{ code: tx.more(w.bounces.length - SHOWN), detail: true }] : []),
        ...(w.bg ? [{ code: 'sky', value: v3(w.bg), sw: w.bg }, { code: 'color_0 = throughput × sky', value: v3(w.color), sw: w.color }] : [{ code: 'color_0', value: v3(w.color), sw: w.color }]),
      ],
    });
    const mean = pixelMean(cs, i, j);
    out.push({ title: tx.pixel[0], text: tx.pixel[1], rows: [{ code: `pixel_color = (color_0 + … + color_${cs.scene.render.samplesPerPixel - 1}) / ${cs.scene.render.samplesPerPixel}`, value: v3(mean), sw: mean }] });
    return out;
  });

  const cost = $derived.by<CaseStep[]>(() => {
    if (part === 'path') return [];
    const { imageWidth: W, imageHeight: H } = cs.camera;
    const N = cs.scene.render.samplesPerPixel, S = cs.spheres.length;
    let seg = 0, paths = 0;
    for (let b = 0; b < 18; b++)
      for (let a = 0; a < 32; a++) {
        const w = walkOf(cs, Math.floor(((a + 0.5) * W) / 32), Math.floor(((b + 0.5) * H) / 18), 0);
        // Un segment par surface touchée, plus celui qui part vers le ciel.
        seg += w.bounces.length + (w.end === 'background' ? 1 : 0);
        paths++;
      }
    const mean = Number((seg / paths).toFixed(2));
    const rays = W * H * N, segments = rays * mean, tests = segments * S, levels = Math.log2(S);
    const c = tx.cost;
    return [
      { title: c[0][0], text: c[0][1], rows: [{ code: 'image_width × image_height', value: `${W} × ${H} = ${big(W * H)}` }, { code: 'samples_per_pixel', value: String(N) }, { code: 'camera_rays = pixels × samples_per_pixel', value: big(rays) }] },
      { title: c[1][0], text: c[1][1], rows: [{ code: 'segments_per_ray', value: n(mean) }, { code: 'segments = camera_rays × segments_per_ray', value: big(segments) }] },
      { title: c[2][0], text: c[2][1], rows: [{ code: 'spheres', value: String(S) }, { code: 'tests = segments × spheres', value: big(tests) }] },
      { title: c[3][0], text: c[3][1], rows: [{ code: 'log2(spheres)', value: n(levels) }, { code: 'spheres / log2(spheres)', value: `${n(Number((S / levels).toPrecision(2)))} ${tx.times}` }] },
    ];
  });

  const DEFINED = { camera_rays: 0, samples_per_pixel: 0, segments_per_ray: 1, segments: 1, spheres: 2 };
  const KEYS: Cls[] = ['rose', 'turq', 'red', 'pale'];
  const keys = $derived(KEYS.map((c, k): [Cls, string] => [c, tx.keys[k]]));
</script>

{#if part === 'path'}
  <StepCase {locale} id="fin-path" {cs} {steps} {keys} />
{:else}
  <StepCase {locale} id="fin-cost" {cs} steps={cost} definedAt={DEFINED} keys={[]} image={false}>
    {#snippet controls()}
      <span class="lbl">{tx.samples}{locale === 'fr' ? ' :' : ':'}</span>
      {#each [1, 16, 100, 500] as s (s)}<button class:on={values.spp === s} onclick={() => (values.spp = s)}>{s}</button>{/each}
    {/snippet}
  </StepCase>
{/if}
