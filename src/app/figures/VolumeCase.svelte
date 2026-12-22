<script lang="ts">
  /**
   * Étape 20, les deux cas pratiques, sur le premier segment du chemin (de la caméra au bloc) :
   *  - hit : l'entrée, la sortie, la distance tirée, et ce qui se passe ensuite ;
   *  - share : la part des samples qui traverse, prédite puis comptée.
   */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import { compileScene, getRay, hitObject, volumeSpan, type CompiledScene } from '../../engine/cpu/tracer';
  import { Rng, sampleSeed } from '../../engine/rng';
  import { step } from '../../steps/20-volumes/index';
  import Sketch from './Sketch.svelte';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { keepPick, pick, volumeVisit } from './pick.svelte';
  import { add, mul, n, v3, type V } from './rayPixel';
  import { instanceItems, ROOM_HOME, ROOM_NAMES } from './room';
  import { crossV, facing, type Cls, type VecItem } from './vecScene';
  import { tup, walkOf } from './walk';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'hit' | 'share' } = $props();
  const T = {
    fr: {
      none: 'Ce {{rouge:rayon}} ne traverse aucun bloc. Choisis un pixel sur le brouillard ou sur la suie.',
      hit: (name: string) => [
        ["L'entrée et la sortie", `Le {{rouge:rayon}} traverse ${name}. On mesure la longueur qu'il parcourt à l'intérieur.`],
        ['La distance tirée', 'Un nombre au hasard, transformé en distance. C’est là que se trouve la prochaine particule, si le volume va jusque-là.'],
        ['Collision', "La distance est plus courte que l'épaisseur : le {{rouge:rayon}} s'arrête sur une particule, à l'intérieur du bloc."],
        ['Le rebond', "La direction suivante est tirée sur toute la sphère, sans {{turquoise:normale}}. La lumière est multipliée par l'albedo de la particule."],
      ],
      cross: ['Traversée', "La distance dépasse l'épaisseur : le {{rouge:rayon}} ressort, et continue comme si le bloc n'était pas là."],
      share: [
        ["L'épaisseur traversée", 'La même que dans le premier cas, pour le sample 0. Elle varie à peine d’un sample à l’autre.'],
        ['La part prévue', "L'exponentielle donne la probabilité de ne rencontrer aucune particule sur cette épaisseur."],
        ['La part comptée', "On rejoue la distance tirée par chaque sample du pixel, et on compte ceux qui ressortent. Plus il y a de samples, plus on se rapproche de la prévision."],
        ['Deux fois plus épais', "Un second bloc identique laisse passer la même part de ce qui reste : les parts se multiplient."],
      ],
      keys: ['résultat de la ligne', 'point de collision', 'reste du trajet'], density: 'Densité', crossed: 'ressortent', met: 'rencontrent une particule', double: "l'épaisseur doublée",
      chart: "La part qui traverse, selon l'épaisseur. En {{rouge:rouge}}, la part prévue pour ce pixel.", twice: 'part · part',
    },
    en: {
      none: 'This {{rouge:ray}} does not go through any block. Pick a pixel on the fog or on the soot.',
      hit: (name: string) => [
        ['The entry and the exit', `The {{rouge:ray}} goes through ${name}. We measure the length it travels inside.`],
        ['The distance drawn', 'A random number, turned into a distance. This is where the next particle is, if the volume goes that far.'],
        ['Collision', 'The distance is shorter than the thickness: the {{rouge:ray}} stops on a particle, inside the block.'],
        ['The bounce', 'The next direction is drawn over the whole sphere, without a {{turquoise:normal}}. The light is multiplied by the albedo of the particle.'],
      ],
      cross: ['Going through', 'The distance goes past the thickness: the {{rouge:ray}} leaves, and carries on as if the block were not there.'],
      share: [
        ['The thickness crossed', 'The same as in the first case, for sample 0. It barely changes from one sample to the next.'],
        ['The expected share', 'The exponential gives the probability of meeting no particle over this thickness.'],
        ['The counted share', 'We replay the distance drawn by each sample of the pixel, and count those that leave. The more samples, the closer we get to the expected value.'],
        ['Twice as thick', 'A second identical block lets through the same share of what is left: the shares multiply.'],
      ],
      keys: ['result of the line', 'collision point', 'rest of the path'], density: 'Density', crossed: 'leave the block', met: 'meet a particle', double: 'twice the thickness',
      chart: 'The share that goes through, depending on the thickness. In {{rouge:red}}, the expected share for this pixel.', twice: 'share · share',
    },
  };
  const tx = $derived(T[locale]);
  const cs = $derived(compileScene(step.scene(values)));

  interface Leg { prim: number; enter: number; exit: number; random: number; length: number; inside: number; distance: number; hit: boolean; origin: V; dir: V }
  /** Le premier segment d'un sample, objet par objet et dans l'ordre du moteur : ce que chaque volume a tiré. */
  function firstLeg(c: CompiledScene, i: number, j: number, s: number): Leg[] {
    const { render } = c.scene, rng = new Rng(sampleSeed(render.seed, j * c.camera.imageWidth + i, s)), r = getRay(c.camera, i, j, rng), out: Leg[] = [];
    const length = r.direction.length();
    let closest = Infinity;
    c.objects.forEach((o, prim) => {
      const span = o.density ? volumeSpan(o, r, render.tMin, closest) : null, random = span ? new Rng(rng.state).random() : 0;
      const h = hitObject(o, r, render.tMin, closest, rng);
      if (h) closest = h.t;
      if (span) out.push({ prim, ...span, random, length, inside: (span.exit - span.enter) * length, distance: -Math.log(random) / o.density, hit: !!h, origin: tup(r.origin), dir: tup(r.direction) });
    });
    return out;
  }

  $effect.pre(() => {
    keepPick(cs.camera.imageWidth, cs.camera.imageHeight);
    untrack(() => {
      if (volumeVisit.done) return;
      volumeVisit.done = true;
      const { imageWidth: W, imageHeight: H } = cs.camera;
      for (let k = 0; k < 40; k++) {
        const at = { i: Math.floor(W * (0.62 + 0.002 * k)), j: Math.floor(H * 0.76) }, legs = firstLeg(cs, at.i, at.j, 0);
        // Une collision au milieu du bloc : l'entrée, le point et la sortie se distinguent sur le schéma.
        if (legs.length === 1 && legs[0].distance > 0.3 * legs[0].inside && legs[0].distance < 0.7 * legs[0].inside) return void Object.assign(pick, at);
      }
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));
  const legs = $derived(firstLeg(cs, i, j, 0));
  const leg = $derived(legs.find((l) => l.hit) ?? legs[0]);
  const density = $derived(Number(values.density));

  const hit = $derived.by<CaseStep[]>(() => {
    if (part !== 'hit' || !leg) return [];
    const m = tx.hit(ROOM_NAMES[locale][cs.scene.prims[leg.prim].path.split('/').pop()!]), at = (t: number) => add(leg.origin, mul(leg.dir, t));
    const first = walkOf(cs, i, j, 0).bounces[0], t = leg.enter + leg.distance / leg.length, P = at(t);
    // Le schéma ne montre que le bloc : le rayon arrive de 160 unités avant et, s'il ressort, continue d'autant.
    const wall = leg.exit + 160 / leg.length, door = leg.enter - 160 / leg.length, block = instanceItems(cs.objects[leg.prim].box!, 'texte');
    const fit = [...block.flatMap((it) => (it.kind === 'vec' ? [it.a, it.b] : [])), at(door), at(wall)];
    const draw = (items: VecItem[], legend: [Cls, string][]): CaseStep['scene'] => ({ items: [...block, ...items], fit, home: { ...ROOM_HOME, yaw: Math.PI - 0.8 }, legend });
    const seg = (a: number, b: number, cls: Cls): VecItem => ({ kind: 'vec', a: at(a), b: at(b), cls, thick: cls === 'red', tip: false });
    const rows0 = [{ code: 't_enter', value: n(leg.enter) }, { code: 't_exit', value: n(leg.exit) }, { code: 'length(direction)', value: n(leg.length) }, { code: 'distance_inside = (t_exit − t_enter) · length(direction)', value: n(leg.inside) }];
    const steps: CaseStep[] = [
      { title: m[0][0], text: m[0][1], rows: rows0, scene: draw([seg(door, leg.enter, 'pale'), seg(leg.enter, leg.exit, 'red')], [['red', `distance_inside = ${n(leg.inside)}`]]) },
      { title: m[1][0], text: m[1][1], rows: [{ code: 'random', value: n(leg.random) }, { code: 'log(random)', value: n(Math.log(leg.random)) }, { code: 'density', value: n(density) }, { code: 'distance = −log(random) / density', value: n(leg.distance) }], scene: draw([seg(door, leg.enter, 'pale'), seg(leg.enter, Math.min(t, wall), 'red')], [['red', `distance = ${n(leg.distance)}`]]) },
    ];
    if (!leg.hit) return [...steps, { title: tx.cross[0], text: tx.cross[1], rows: [{ code: `${n(leg.distance)} > ${n(leg.inside)}`, value: tx.cross[0].toLowerCase() }], scene: draw([seg(door, wall, 'pale')], []) }];
    const dot: VecItem = { kind: 'dot', p: P, cls: 'rose', label: 'P' };
    steps.push({ title: m[2][0], text: m[2][1], rows: [{ code: `${n(leg.distance)} < ${n(leg.inside)}`, value: m[2][0].toLowerCase() }, { code: 't = t_enter + distance / length(direction)', value: n(t) }, { code: 'P = origin + t · direction', value: v3(P) }], scene: draw([seg(door, t, 'pale'), dot], [['rose', `P = ${v3(P)}`]]) });
    if (first?.prim === leg.prim && first.out && first.attenuation)
      steps.push({ title: m[3][0], text: m[3][1], rows: [{ code: 'direction = random_unit_vector()', value: v3(first.out) }, { code: 'albedo', value: v3(first.attenuation), sw: first.attenuation }], // Vu de face au plan des deux directions, pour que l'angle soit vrai.
        scene: { ...draw([seg(door, t, 'pale'), dot, { kind: 'vec', a: P, b: add(P, mul(first.out, 90)), cls: 'red', thick: true }], [])!, home: facing(crossV(leg.dir, first.out)) } });
    return steps;
  });

  const counted = $derived.by(() => {
    if (part !== 'share' || !leg) return null;
    const N = cs.scene.render.samplesPerPixel;
    let through = 0, total = 0;
    for (let s = 0; s < N; s++) {
      const l = firstLeg(cs, i, j, s).find((q) => q.prim === leg.prim);
      if (!l) continue;
      total++;
      if (l.distance > l.inside) through++;
    }
    return { through, total, share: Math.exp(-density * leg.inside) };
  });
  const share = $derived.by<CaseStep[]>(() => {
    if (!counted || !leg) return [];
    const m = tx.share, line = (k: number, rows: CaseStep['rows']): CaseStep => ({ title: m[k][0], text: m[k][1], rows }), f = locale === 'fr' ? 'part' : 'share';
    return [
      line(0, [{ code: 'distance_inside', value: n(leg.inside) }]),
      line(1, [{ code: 'density · distance_inside', value: n(density * leg.inside) }, { code: `${f} = exp(−density · distance_inside)`, value: n(counted.share) }]),
      line(2, [{ code: 'samples_per_pixel', value: String(counted.total) }, { code: tx.crossed, value: String(counted.through) }, { code: tx.met, value: String(counted.total - counted.through) }, { code: `${counted.through} / ${counted.total}`, value: n(counted.through / counted.total) }]),
      line(3, [{ code: 'exp(−density · 2 · distance_inside)', value: n(counted.share ** 2) }, { code: tx.twice, value: `${n(counted.share)} · ${n(counted.share)} = ${n(counted.share ** 2)}` }]),
    ];
  });
  const MAX = 500, X = (d: number) => 40 + (580 * d) / MAX, Y = (s: number) => 170 - 145 * s;
  const curve = $derived(Array.from({ length: 101 }, (_, k) => `${X(k * 5)},${Y(Math.exp(-density * k * 5))}`).join(' '));
</script>

{#snippet dens()}
  <span class="lbl">{tx.density}{locale === 'fr' ? ' :' : ':'}</span>
  {#each [0.002, 0.005, 0.01, 0.05] as d (d)}<button class:on={values.density === d} onclick={() => (values.density = d)}>{d}</button>{/each}
{/snippet}

{#if part === 'hit'}
  <StepCase {locale} id="volume-hit" {cs} steps={hit} none={leg ? undefined : tx.none} definedAt={{ t_enter: 0, t_exit: 0, distance_inside: 0, distance: 1, density: 1, random: 1 }} keys={(['red', 'rose', 'pale'] as Cls[]).map((c, k): [Cls, string] => [c, tx.keys[k]])} controls={dens} />
{:else}
  <StepCase {locale} id="volume-share" {cs} steps={share} none={leg ? undefined : tx.none} definedAt={{ distance_inside: 0 }} keys={[]} controls={dens}>
    {#snippet extra(k)}
      {#if k === 1 && counted && leg}
        <Sketch height={200} caption={tx.chart} max={420}>
          <line class="dim thin" x1="40" y1="170" x2="620" y2="170" /><line class="dim thin" x1="40" y1="25" x2="40" y2="170" />
          <text class="code dim" x="32" y="30" text-anchor="end">1</text><text class="code dim" x="32" y="174" text-anchor="end">0</text>
          <polyline class="texte" points={curve} />
          <line class="rouge dash" x1={X(leg.inside)} y1="170" x2={X(leg.inside)} y2={Y(counted.share)} /><circle class="fill rouge" cx={X(leg.inside)} cy={Y(counted.share)} r="6" />
          <text class="code rouge" x={X(leg.inside) + 10} y={Y(counted.share) - 10}>{n(counted.share)}</text>
          <text class="code dim" x={X(leg.inside)} y="190" text-anchor="middle">{n(leg.inside)}</text><text class="code dim" x="620" y="190" text-anchor="end">{MAX}</text>
        </Sketch>
      {/if}
    {/snippet}
  </StepCase>
{/if}
