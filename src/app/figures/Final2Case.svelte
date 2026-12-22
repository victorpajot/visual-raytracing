<script lang="ts">
  /**
   * Étape 21, les trois cas pratiques :
   *  - path : le chemin d'un sample, de matériau en matériau jusqu'à la lampe ;
   *  - noise : l'écart type des samples du pixel, et le bruit qu'il laisse après N samples ;
   *  - cost : le nombre de tests de l'image, mesuré dans l'arbre et comparé à la liste.
   */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import { compileScene } from '../../engine/cpu/tracer';
  import { FINAL2 } from '../../scenes/final2';
  import { step } from '../../steps/21-scene-finale/index';
  import Sketch from './Sketch.svelte';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { final2Visit, keepPick, pick } from './pick.svelte';
  import { add, mul, n, v3, type V } from './rayPixel';
  import { around, ballFit, type Cls, type VecItem, type VecScene } from './vecScene';
  import { walkOf, type Bounce } from './walk';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'path' | 'noise' | 'cost' } = $props();
  const T = {
    fr: {
      start: ['Le {{rouge:rayon}} de la caméra', "Il reçoit un instant, tiré pendant la pose : tout le chemin verra la scène à cet instant. Le poids de départ est 1 sur chaque canal."],
      bounce: (k: number, name: string) => `Rebond ${k} : ${name}`,
      names: { box: 'une boîte du sol', s: "une sphère de l'amas", moving: 'la sphère orange', glass: 'la sphère de verre', metal: 'la sphère de métal', blue_ball: 'le verre de la boule bleue', earth: 'la Terre', marble: 'le marbre', blue_volume: "une particule dans la boule bleue", mist: 'une particule de la brume' } as Record<string, string>,
      does: { matte: "La surface renvoie une part de chaque canal, dans une direction tirée autour de la {{turquoise:normale}}.", metal: 'Le reflet, étalé par le fuzz et teinté par le métal.', glass: "Reflet ou réfraction, au tirage. Le verre n'absorbe rien.", fog: "La distance tirée est plus courte que celle de la prochaine surface : le {{rouge:rayon}} rencontre une particule, et repart dans n'importe quelle direction." } as Record<string, string>,
      texture: { earth: "L'albedo est lu dans la carte, à la place du point. ", marble: "L'albedo est calculé par le bruit, au point touché. " } as Record<string, string>,
      lamp: ['La lampe', "Elle émet : le chemin s'arrête. Sa lumière est multipliée par le poids accumulé."],
      lost: ['Dehors', "Plus rien sur le trajet, et le fond est noir : ce chemin ne rapporte rien."],
      absorbed: ['Absorbé', 'Le fuzz a envoyé la direction sous la surface : ce chemin ne rapporte rien.'],
      max: ['Trop de rebonds', "La profondeur maximale est atteinte avant d'avoir trouvé la lampe : ce chemin ne rapporte rien."],
      more: (k: number) => `… et ${k} rebonds de plus`, keys: ['point touché', 'dernier segment', 'segments précédents', 'la lampe'],
      noise: [
        ['Ce que rapportent les samples', "On rejoue les chemins du pixel et on garde leur lumière, moyenne des trois canaux. Beaucoup rapportent zéro, quelques-uns beaucoup."],
        ["L'écart type", "La distance typique entre un sample et la moyenne. Il dépend du pixel et de la scène, pas du nombre de samples."],
        ['Le bruit du pixel', "L'écart type divisé par la racine du nombre de samples : de combien le pixel peut s'éloigner de sa vraie valeur."],
        ['Diviser le bruit par deux', 'Il faut quatre fois plus de samples, donc quatre fois plus de temps.'],
        ['Avec les 10 000 samples du livre', "Le rapport des temps, puis le gain en bruit : la racine de ce rapport."],
      ],
      replayed: 'samples_replayed', zero: 'chemins sans lumière', ofMean: 'de la moyenne', chart: "La moyenne du pixel, sample après sample. En {{or:jaune}}, la zone moyenne ± bruit : elle se resserre de plus en plus lentement.", dark: "Aucun chemin de ce pixel n'a trouvé la lampe. Choisis un pixel plus clair.",
      cost: [
        ['Les {{rouge:rayons}} de la caméra', 'Un par sample, dans chaque pixel.'],
        ['Les segments', "Chaque rebond relance un {{rouge:rayon}}. La moyenne est mesurée sur des chemins répartis dans l'image."],
        ['Les tests, avec une liste', 'Chaque segment serait comparé à tous les objets.'],
        ["Les tests, avec l'arbre", "Les boîtes ouvertes et les objets testés, comptés sur les mêmes chemins. Les deux volumes viennent après l'arbre, chacun avec sa boîte."],
      ],
      samples: 'samples', times: 'fois moins de tests',
    },
    en: {
      start: ['The camera {{rouge:ray}}', 'It is given an instant, drawn during the exposure: the whole path will see the scene at that instant. The starting weight is 1 on each channel.'],
      bounce: (k: number, name: string) => `Bounce ${k}: ${name}`,
      names: { box: 'a box of the ground', s: 'a sphere of the cluster', moving: 'the orange sphere', glass: 'the glass sphere', metal: 'the metal sphere', blue_ball: 'the glass of the blue ball', earth: 'the Earth', marble: 'the marble', blue_volume: 'a particle inside the blue ball', mist: 'a particle of the mist' } as Record<string, string>,
      does: { matte: 'The surface sends back a share of each channel, in a direction drawn around the {{turquoise:normal}}.', metal: 'The reflection, spread by the fuzz and tinted by the metal.', glass: 'Reflection or refraction, by a draw. Glass absorbs nothing.', fog: 'The distance drawn is shorter than that of the next surface: the {{rouge:ray}} meets a particle, and leaves in any direction.' } as Record<string, string>,
      texture: { earth: 'The albedo is read in the map, at the place of the point. ', marble: 'The albedo is computed by the noise, at the hit point. ' } as Record<string, string>,
      lamp: ['The lamp', 'It emits: the path stops. Its light is multiplied by the accumulated weight.'],
      lost: ['Outside', 'Nothing left on the way, and the background is black: this path brings nothing.'],
      absorbed: ['Absorbed', 'The fuzz sent the direction under the surface: this path brings nothing.'],
      max: ['Too many bounces', 'The maximum depth is reached before finding the lamp: this path brings nothing.'],
      more: (k: number) => `… and ${k} more bounces`, keys: ['hit point', 'last segment', 'previous segments', 'the lamp'],
      noise: [
        ['What the samples bring', 'We replay the paths of the pixel and keep their light, the mean of the three channels. Many bring zero, a few bring a lot.'],
        ['The standard deviation', 'The typical distance between a sample and the mean. It depends on the pixel and the scene, not on the number of samples.'],
        ['The noise of the pixel', 'The standard deviation divided by the root of the number of samples: how far the pixel can be from its true value.'],
        ['Half the noise', 'It takes four times more samples, so four times longer.'],
        ["With the book's 10,000 samples", 'The ratio of the times, then the gain in noise: the root of that ratio.'],
      ],
      replayed: 'samples_replayed', zero: 'paths without light', ofMean: 'of the mean', chart: 'The mean of the pixel, sample after sample. In {{or:yellow}}, the zone mean ± noise: it narrows more and more slowly.', dark: 'No path of this pixel found the lamp. Pick a brighter pixel.',
      cost: [
        ['The camera {{rouge:rays}}', 'One per sample, in every pixel.'],
        ['The segments', 'Each bounce sends a new {{rouge:ray}}. The mean is measured on paths spread over the image.'],
        ['The tests, with a list', 'Each segment would be compared with every object.'],
        ['The tests, with the tree', 'The boxes opened and the objects tested, counted on the same paths. The two volumes come after the tree, each with its own box.'],
      ],
      samples: 'samples', times: 'times fewer tests',
    },
  };
  const tx = $derived(T[locale]);
  const big = (x: number) => Math.round(x).toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-US');
  const cs = $derived(compileScene(step.scene(values)));
  /** Le dernier morceau du chemin de prim, sans le numéro des boîtes du sol et des sphères de l'amas. */
  const keyOf = (b: Bounce) => cs.scene.prims[b.prim].path.split('/').pop()!.replace(/^(box|s)_\d+.*/, '$1');
  const SHOWN = 6;

  $effect.pre(() => {
    keepPick(cs.camera.imageWidth, cs.camera.imageHeight);
    untrack(() => {
      if (final2Visit.done) return;
      final2Visit.done = true;
      // Le chemin qui passe par le plus d'éléments différents en peu de rebonds, et finit dans la lampe.
      const { imageWidth: W, imageHeight: H } = cs.camera;
      let score = -1;
      for (let b = 8; b < 40; b++)
        for (let a = 1; a < 40; a++) {
          const at = { i: Math.floor((a * W) / 40), j: Math.floor((b * H) / 40) }, w = walkOf(cs, at.i, at.j, 0);
          if (w.end !== 'light' || w.bounces.length < 3 || w.bounces.length > 5 || w.bounces.some((x) => Math.hypot(...x.p) > 900)) continue;
          const s = 10 * new Set(w.bounces.map(keyOf)).size - w.bounces.length;
          if (s > score) { score = s; Object.assign(pick, at); }
        }
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));

  const { lamp } = FINAL2;
  const BALLS: { c: V; r: number; cls: Cls }[] = [
    { c: FINAL2.moving.center, r: FINAL2.moving.radius, cls: 'orange' },
    { c: FINAL2.glass.center, r: FINAL2.glass.radius, cls: 'ciel' },
    { c: FINAL2.metal.center, r: FINAL2.metal.radius, cls: 'texte' },
    { c: FINAL2.blue.center, r: FINAL2.blue.radius, cls: 'ciel' },
    { c: FINAL2.earth.center, r: FINAL2.earth.radius, cls: 'texte' },
    { c: FINAL2.marble.center, r: FINAL2.marble.radius, cls: 'texte' },
  ];
  const LAMP: V[] = [lamp.corner, add(lamp.corner, lamp.u), add(add(lamp.corner, lamp.u), lamp.v), add(lamp.corner, lamp.v)];
  const DECOR: VecItem[] = [{ kind: 'poly', pts: LAMP, cls: 'or' }, ...BALLS.map((b): VecItem => ({ kind: 'ball', c: b.c, r: b.r, cls: b.cls }))];

  const path = $derived.by<CaseStep[]>(() => {
    if (part !== 'path') return [];
    const w = walkOf(cs, i, j, 0), pts = w.bounces.map((b) => b.p);
    /** Le point du rayon de caméra au niveau du premier objet : la caméra est loin, on ne dessine que la fin de ce segment. */
    const enter = pts.length ? add(pts[0], mul(w.dir, -350 / Math.hypot(...w.dir))) : w.origin, stops: V[] = [enter, ...pts];
    const draw = (k: number): VecScene => {
      const items = [...DECOR];
      for (let q = 1; q <= k + 1; q++) items.push({ kind: 'vec', a: stops[q - 1], b: stops[q], cls: q === k + 1 ? 'red' : 'pale', thick: q === k + 1 });
      items.push({ kind: 'dot', p: pts[k], cls: 'rose', label: `P_${k}` });
      return { items, fit: [...LAMP, ...BALLS.flatMap((b) => ballFit(b.c, b.r)), ...around([stops[k], pts[k]], 10)], home: { yaw: Math.PI - 0.35, pitch: 0.2 }, legend: [['rose', `P_${k} = ${v3(pts[k])}`]] };
    };
    let through: V = [1, 1, 1];
    const out: CaseStep[] = [{ title: tx.start[0], text: tx.start[1], rows: [{ code: 'time', value: n(w.time) }, { code: 'direction_0', value: v3(w.dir) }, { code: 'throughput', value: v3(through) }] }];
    w.bounces.forEach((b, k) => {
      const a = b.attenuation ?? [0, 0, 0], before = through;
      through = [before[0] * a[0], before[1] * a[1], before[2] * a[2]];
      if (b.kind === 'light' || k >= SHOWN) return;
      const key = keyOf(b);
      out.push({ title: tx.bounce(k + 1, tx.names[key]), text: (tx.texture[key] ?? '') + tx.does[b.kind], rows: [{ code: `P_${k}`, value: v3(b.p) }, { code: 'albedo', value: v3(a), sw: a }, { code: `throughput = ${v3(before)} × albedo`, value: v3(through) }], scene: draw(k) });
    });
    const more = w.bounces.length - (w.end === 'light' ? 1 : 0) - SHOWN, skipped = more > 0 ? [{ code: tx.more(more), detail: true }] : [];
    if (w.end === 'light') {
      const e = w.bounces.at(-1)!, before = through.map((x, c) => x / e.attenuation![c]) as V;
      out.push({ title: tx.lamp[0], text: tx.lamp[1], rows: [...skipped, { code: 'emitted', value: v3(e.attenuation!), sw: e.attenuation! }, { code: `color_0 = ${v3(before)} × emitted`, value: v3(w.color), sw: w.color }], scene: draw(w.bounces.length - 1) });
    } else {
      const end = w.end === 'background' ? tx.lost : w.end === 'absorbed' ? tx.absorbed : tx.max;
      out.push({ title: end[0], text: end[1], rows: [...skipped, { code: 'color_0', value: v3([0, 0, 0]), sw: [0, 0, 0] }] });
    }
    return out;
  });

  /** Assez de chemins pour mesurer l'écart type, sans geler la page. */
  const REPLAY = 2000, BOOK = 10000;
  const stats = $derived.by(() => {
    if (part !== 'noise') return null;
    const level = Array.from({ length: REPLAY }, (_, s) => walkOf(cs, i, j, s).color.reduce((a, c) => a + c, 0) / 3);
    const mean = level.reduce((a, b) => a + b, 0) / REPLAY;
    const running: number[] = [];
    let sum = 0;
    level.forEach((x, k) => { sum += x; running.push(sum / (k + 1)); });
    return { mean, running, zero: level.filter((x) => x === 0).length, spread: Math.sqrt(level.reduce((a, x) => a + (x - mean) ** 2, 0) / REPLAY) };
  });
  const noise = $derived.by<CaseStep[]>(() => {
    if (!stats || stats.mean === 0) return [];
    const { mean, zero, spread } = stats, N = cs.scene.render.samplesPerPixel, at = (k: number) => spread / Math.sqrt(k), s = tx.noise;
    const share = (k: number) => ({ code: `noise / mean`, value: `${n((100 * at(k)) / mean)} % ${tx.ofMean}` });
    const line = (k: number, rows: CaseStep['rows']): CaseStep => ({ title: s[k][0], text: s[k][1], rows });
    return [
      line(0, [{ code: tx.replayed, value: big(REPLAY) }, { code: tx.zero, value: `${big(zero)} (${n((100 * zero) / REPLAY)} %)` }, { code: 'mean', value: n(mean) }]),
      line(1, [{ code: 'spread = √mean((color − mean)²)', value: n(spread) }]),
      line(2, [{ code: 'samples_per_pixel', value: String(N) }, { code: `noise = spread / √${N}`, value: n(at(N)) }, share(N)]),
      line(3, [{ code: `noise = spread / √${4 * N}`, value: n(at(4 * N)) }, share(4 * N)]),
      line(4, [{ code: `noise = spread / √${BOOK}`, value: n(at(BOOK)) }, share(BOOK), { code: `${BOOK} / ${N}`, value: n(BOOK / N) }, { code: `√(${BOOK} / ${N})`, value: n(Math.sqrt(BOOK / N)) }]),
    ];
  });

  const cost = $derived.by<CaseStep[]>(() => {
    if (part !== 'cost') return [];
    const { imageWidth: W, imageHeight: H } = cs.camera, N = cs.scene.render.samplesPerPixel, S = cs.objects.length, G = 24;
    const counted = { ...cs, stats: { boxes: 0, objects: 0 } };
    let seg = 0;
    for (let b = 0; b < G; b++)
      for (let a = 0; a < G; a++) {
        const w = walkOf(counted, Math.floor(((a + 0.5) * W) / G), Math.floor(((b + 0.5) * H) / G), 0);
        // Un segment par point touché, plus celui qui sort de la scène.
        seg += w.bounces.length + (w.end === 'background' ? 1 : 0);
      }
    const one = (x: number) => Number(x.toFixed(1)), perRay = Number((seg / (G * G)).toFixed(2)), boxes = one(counted.stats.boxes / seg), objects = one(counted.stats.objects / seg);
    const rays = W * H * N, segments = rays * perRay, c = tx.cost;
    return [
      { title: c[0][0], text: c[0][1], rows: [{ code: 'image_width × image_height', value: `${W} × ${H} = ${big(W * H)}` }, { code: 'samples_per_pixel', value: String(N) }, { code: 'camera_rays = pixels × samples_per_pixel', value: big(rays) }] },
      { title: c[1][0], text: c[1][1], rows: [{ code: 'segments_per_ray', value: n(perRay) }, { code: 'segments = camera_rays × segments_per_ray', value: big(segments) }] },
      { title: c[2][0], text: c[2][1], rows: [{ code: 'objects', value: String(S) }, { code: 'tests_list = segments × objects', value: big(segments * S) }] },
      { title: c[3][0], text: c[3][1], rows: [{ code: 'boxes_per_segment', value: n(boxes) }, { code: 'objects_per_segment', value: n(objects) }, { code: 'tests_tree = segments × (boxes_per_segment + objects_per_segment)', value: big(segments * (boxes + objects)) }, { code: 'tests_list / tests_tree', value: `${Math.round(S / (boxes + objects))} ${tx.times}` }] },
    ];
  });
  const KEYS: Cls[] = ['rose', 'red', 'pale', 'or'];
  /** La courbe, en log : du premier sample au dernier rejoué. */
  const X = (k: number) => 20 + (600 * Math.log(k)) / Math.log(REPLAY);
</script>

{#snippet samples()}
  <span class="lbl">{tx.samples}{locale === 'fr' ? ' :' : ':'}</span>
  {#each [16, 100, 250, 1000] as s (s)}<button class:on={values.spp === s} onclick={() => (values.spp = s)}>{s}</button>{/each}
{/snippet}

{#if part === 'path'}
  <StepCase {locale} id="f2-path" {cs} steps={path} definedAt={{ throughput: 0 }} keys={KEYS.map((c, k): [Cls, string] => [c, tx.keys[k]])} />
{:else if part === 'noise'}
  <StepCase {locale} id="f2-noise" {cs} steps={noise} none={stats?.mean === 0 ? tx.dark : undefined} definedAt={{ mean: 0, spread: 1, samples_per_pixel: 2 }} keys={[]} controls={samples}>
    {#snippet extra(k)}
      {#if k === 0 && stats}
        {@const top = Math.max(2.2 * stats.mean, ...stats.running.slice(7))}
        {@const Y = (v: number) => 190 - (170 * Math.min(top, Math.max(0, v))) / top}
        {@const ks = Array.from({ length: 61 }, (_, q) => Math.exp((q / 60) * Math.log(REPLAY)))}
        <Sketch height={222} caption={tx.chart} max={460}>
          <polygon class="or soft thin" points={[...ks.map((x) => `${X(x)},${Y(stats.mean + stats.spread / Math.sqrt(x))}`), ...[...ks].reverse().map((x) => `${X(x)},${Y(stats.mean - stats.spread / Math.sqrt(x))}`)].join(' ')} />
          <polyline class="rouge" points={stats.running.flatMap((v, q) => (q < 60 || q % 10 === 9 ? [`${X(q + 1)},${Y(v)}`] : [])).join(' ')} />
          <line class="dim thin" x1="20" y1="190" x2="620" y2="190" />
          {#each [1, 10, 100, 1000] as q (q)}<text class="code dim" x={X(q)} y="212" text-anchor={q === 1 ? 'start' : 'middle'}>{q}</text>{/each}
          <text class="code rouge" x="620" y={Y(stats.mean) - 10} text-anchor="end">{n(stats.mean)}</text>
        </Sketch>
      {/if}
    {/snippet}
  </StepCase>
{:else}
  <StepCase {locale} id="f2-cost" {cs} steps={cost} definedAt={{ camera_rays: 0, samples_per_pixel: 0, segments_per_ray: 1, segments: 1, objects: 2, boxes_per_segment: 3, objects_per_segment: 3 }} keys={[]} image={false} controls={samples} />
{/if}
