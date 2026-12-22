<script lang="ts">
  /**
   * Étape 19, les quatre idées :
   *  - place : la boîte à l'origine, puis la même placée par son instance ;
   *  - ray : vu du dessus, le même rayon dans la scène et dans le repère de l'objet ;
   *  - normal : le point touché et la normale reviennent dans la scène, en deux temps ;
   *  - many : 1, 25 ou 400 instances de la même boîte.
   */
  import type { Locale } from '../../steps/types';
  import { boxNormal, boxSpan, compileBox, rotateToObject, rotateToWorld, toObject, toWorld } from '../../engine/cpu/tracer';
  import { Rng } from '../../engine/rng';
  import { box, sphere, type Scene, type Vec3Tuple } from '../../engine/scene';
  import { Vec3 } from '../../engine/vec3';
  import { bookCamera } from '../../scenes/book2';
  import ImageChoice from './ImageChoice.svelte';
  import Sketch from './Sketch.svelte';
  import { n, v3 } from './rayPixel';
  import { instanceItems } from './room';
  import type { VecScene } from './vecScene';
  import { tup } from './walk';

  let { locale, mode }: { locale: Locale; mode: 'place' | 'ray' | 'normal' | 'many' } = $props();
  const id = $props.id();
  const T = {
    fr: {
      angle: 'angle', move: 'translation en x', at: "à l'origine", inst: "l'instance", place: "En pointillé, la boîte telle qu'elle est décrite. En {{rouge:rouge}}, la même, placée par son instance. Le coin posé à l'origine arrive exactement sur `translate`.",
      world: 'dans la scène', object: "dans le repère de l'objet", aim: 'visée', miss: 'raté des deux côtés', ray: "Vu du dessus. À gauche la boîte est tournée, à droite elle est droite et c'est le {{rouge:rayon}} qui a tourné. L'un des dessins est l'autre, tourné et déplacé.",
      steps: ['1. repère de l’objet', '2. tourner', '3. déplacer'], normal: ["Le test se fait sur la boîte droite : la {{turquoise:normale}} suit un axe.", "La rotation s'applique aux deux : le {{rose:point}} et la {{turquoise:normale}}.", "La translation ne s'applique qu'au {{rose:point}}. La {{turquoise:normale}} garde la même valeur."],
      many: 'instances', say: (k: number) => (k === 1 ? 'Une boîte, une transformation.' : `Une boîte, ${k} transformations. Ici un angle et une position tirés au hasard ; en production, une matrice par instance.`),
    },
    en: {
      angle: 'angle', move: 'translation in x', at: 'at the origin', inst: 'the instance', place: 'Dashed, the box as it is described. In {{rouge:red}}, the same one, placed by its instance. The corner sitting at the origin ends up exactly on `translate`.',
      world: 'in the scene', object: 'in object space', aim: 'aim', miss: 'missed on both sides', ray: 'Seen from above. On the left the box is turned, on the right it is straight and the {{rouge:ray}} has turned. One drawing is the other, turned and moved.',
      steps: ['1. object space', '2. turn', '3. move'], normal: ['The test is done on the straight box: the {{turquoise:normal}} follows an axis.', 'The rotation applies to both: the {{rose:point}} and the {{turquoise:normal}}.', 'The translation only applies to the {{rose:point}}. The {{turquoise:normal}} keeps the same value.'],
      many: 'instances', say: (k: number) => (k === 1 ? 'One box, one transform.' : `One box, ${k} transforms. Here a random angle and position; in production, one matrix per instance.`),
    },
  };
  const t = $derived(T[locale]);

  // place
  // svelte-ignore state_referenced_locally
  let angle = $state(mode === 'ray' ? 25 : 30), move = $state(4);
  const placed = $derived.by((): VecScene => {
    const at = (rotateY: number, translate: Vec3Tuple) => compileBox(box('/b', [0, 0, 0], [2, 3, 2], '', { rotateY, translate }));
    return {
      items: [
        ...instanceItems(at(0, [0, 0, 0]), 'pale', true), ...instanceItems(at(angle, [move, 0, 1]), 'red'),
        { kind: 'vec', a: [0, 0, 0], b: [move, 0, 1], cls: 'vert', label: 'translate', at: 'mid' }, { kind: 'dot', p: [0, 0, 0], cls: 'or' }, { kind: 'dot', p: [move, 0, 1], cls: 'or' },
      ],
      fit: [[-1, 0, -2], [8, 0, -2], [-1, 3, 3], [8, 3, 3]], home: { yaw: 0.35, pitch: 0.45 },
      legend: [['pale', t.at], ['red', `${t.inst} : angle ${angle}°, translate ${v3([move, 0, 1])}`]],
    };
  });

  // ray et normal : la même boîte, vue du dessus (x vers la droite, z vers le bas).
  let aim = $state(0.5);
  const b = $derived(compileBox(box('/b', [0, 0, 0], [3, 2, 2], '', { rotateY: angle, translate: [1.2, 0, -1] })));
  const view = $derived.by(() => {
    const origin = new Vec3(-4, 1, -2.6), target = toWorld(b, new Vec3(0, 1, -0.7 + 3 * aim));
    const direction = target.sub(origin).scale(1 / 4), s = boxSpan(b, toObject(b, origin), rotateToObject(b, direction));
    return { origin, direction, t: s ? s.enter : null };
  });
  const S = 27;
  const top = (p: Vec3, x0: number, y0: number) => ({ x: x0 + p.x * S, y: y0 + p.z * S });
  const outline = (world: boolean, x0: number, y0: number) =>
    [[0, 0], [3, 0], [3, 2], [0, 2]].map(([x, z]) => new Vec3(x, 1, z)).map((p) => top(world ? toWorld(b, p) : p, x0, y0)).map((q) => `${q.x},${q.y}`).join(' ');
  const panels = $derived([
    { x0: 150, name: t.world, world: true, o: view.origin, d: view.direction },
    { x0: 480, name: t.object, world: false, o: toObject(b, view.origin), d: rotateToObject(b, view.direction) },
  ]);

  let k = $state(0);
  const nb = compileBox(box('/b', [0, 0, 0], [3, 2, 2], '', { rotateY: 30, translate: [3, 0, -1] }));
  const spun = { ...nb, translate: Vec3.zero }, flat = { ...spun, cos: 1, sin: 0 };
  const hitAt = new Vec3(1.2, 1, 2), up = boxNormal(flat, { origin: new Vec3(1.2, 1, 5), direction: new Vec3(0, 0, -1) }, 3);
  const stage = $derived([flat, spun, nb][k]);
  const poly = (q: typeof nb) => [[0, 0], [3, 0], [3, 2], [0, 2]].map(([x, z]) => top(toWorld(q, new Vec3(x, 1, z)), 190, 130)).map((p) => `${p.x},${p.y}`).join(' ');
  const P = $derived(toWorld(stage, hitAt)), N = $derived(rotateToWorld(stage, up));

  // many
  function field(count: number): Scene {
    const rng = new Rng(7), side = Math.round(Math.sqrt(count)), look = '/World/Looks/box', ground = '/World/Looks/ground';
    return {
      camera: bookCamera({ width: 320 }, { lookfrom: [13, 9, 16], lookat: [0, 0, -1], vfov: 32 }),
      render: { samplesPerPixel: 48, maxDepth: 6, seed: 0, tMin: 0.001, accel: 'bvh' },
      materials: { [look]: { type: 'lambertian', albedo: [0.75, 0.35, 0.2] }, [ground]: { type: 'lambertian', albedo: [0.5, 0.5, 0.5] } },
      prims: [
        sphere('/World/ground', [0, -1000, 0], 1000, ground),
        ...Array.from({ length: count }, (_, q) => {
          const step = side > 1 ? (side > 9 ? 40 : 14) / side : 0, at = (r: number) => (r - (side - 1) / 2) * step + (side > 1 ? (rng.random() - 0.5) * 0.3 * step : 0);
          return box(`/World/box_${q}`, [-0.4, 0, -0.4], [0.4, 1.6, 0.4], look, { rotateY: count === 1 ? 30 : rng.random() * 90, translate: [at(q % side), 0, at(Math.floor(q / side)) - 3] });
        }),
      ],
    };
  }
</script>

{#snippet dial()}<label><span class="lbl">{t.angle}</span><input type="range" min="-45" max="60" step="1" bind:value={angle} /><span class="val">{angle}°</span></label>{/snippet}

{#if mode === 'place'}
  <Sketch space={{ scene: placed, locale, id }} caption={t.place} max={460}>
    {#snippet controls()}{@render dial()}<label><span class="lbl">{t.move}</span><input type="range" min="0" max="6" step="0.5" bind:value={move} /><span class="val">{n(move)}</span></label>{/snippet}
  </Sketch>
{:else if mode === 'ray'}
  <Sketch height={300} caption={t.ray}>
    <line class="dim thin" x1="320" y1="10" x2="320" y2="290" />
    {#each panels as p (p.name)}
      {@const y0 = 165}
      {@const a = top(p.o, p.x0, y0)}
      {@const P1 = top(p.o.add(p.d.scale(view.t ?? 5)), p.x0, y0)}
      {@const far = top(p.o.add(p.d.scale(6.5)), p.x0, y0)}
      <text x={p.world ? 160 : 480} y="24" text-anchor="middle">{p.name}</text>
      <circle class="fill pale" cx={p.x0} cy={y0} r="3" /><text class="code pale" x={p.x0 - 8} y={y0 + 18} text-anchor="end">0</text>
      <polygon class="texte soft" points={outline(p.world, p.x0, y0)} />
      <line class="pale dash" x1={P1.x} y1={P1.y} x2={far.x} y2={far.y} />
      <line class="rouge thick" x1={a.x} y1={a.y} x2={P1.x} y2={P1.y} />
      <circle class="fill or" cx={a.x} cy={a.y} r="5" />
      {#if view.t !== null}<circle class="fill rose" cx={P1.x} cy={P1.y} r="6" />{/if}
      <text class="code {view.t === null ? 'pale' : 'lime'}" x={p.world ? 160 : 480} y="288" text-anchor="middle">{view.t === null ? t.miss : `t = ${n(view.t)}`}</text>
    {/each}
    {#snippet controls()}{@render dial()}<label><span class="lbl">{t.aim}</span><input type="range" min="0" max="1" step="0.01" bind:value={aim} /></label>{/snippet}
  </Sketch>
{:else if mode === 'normal'}
  {@const q = top(P, 190, 130)}
  {@const e = top(P.add(N.scale(1.8)), 190, 130)}
  <Sketch height={270} caption={t.normal[k]}>
    {#each [flat, spun].slice(0, k) as g, z (z)}<polygon class="pale dash ghost" points={poly(g)} />{/each}
    <circle class="fill pale" cx="190" cy="130" r="3" /><text class="code pale" x="182" y="126" text-anchor="end">0</text>
    <polygon class="texte soft" points={poly(stage)} />
    <line class="turquoise thick" x1={q.x} y1={q.y} x2={e.x} y2={e.y} /><circle class="fill turquoise" cx={e.x} cy={e.y} r="5" />
    <circle class="fill rose" cx={q.x} cy={q.y} r="6" />
    <text class="code rose" x="400" y="30">P = {v3(tup(P))}</text>
    <text class="code turquoise" x="400" y="54">n = {v3(tup(N))}</text>
    {#snippet controls()}{#each t.steps as name, z (z)}<button class:on={k === z} onclick={() => (k = z)}>{name}</button>{/each}{/snippet}
  </Sketch>
{:else}
  <ImageChoice {locale} label={t.many} start={1} options={[1, 25, 400].map((c) => ({ name: String(c), say: t.say(c), scene: field(c) }))} />
{/if}
