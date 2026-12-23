<script lang="ts">
  /**
   * Étape 25, les deux cas :
   *  - draw : le premier rebond du sample 0, des deux nombres au hasard à la direction dans la scène ;
   *  - compare : trois méthodes, ce que valent leurs directions en moyenne.
   */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import { compileScene } from '../../engine/cpu/tracer';
  import { Rng } from '../../engine/rng';
  import { cosineDirection, hemisphereDirection, onb } from '../../engine/sampling';
  import { Vec3, randomUnitVector, unitVector } from '../../engine/vec3';
  import { step } from '../../steps/25-directions/index';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { directionVisit, keepPick, pick } from './pick.svelte';
  import { dot, n, v3, type V } from './rayPixel';
  import { ROOM_NAMES } from './room';
  import { around, facing, type Cls, type VecItem } from './vecScene';
  import { tup, walkOf } from './walk';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'draw' | 'compare' } = $props();
  const T = {
    fr: {
      none: 'Ce {{rouge:rayon}} touche la {{or:lampe}} ou sort de la pièce : il ne rebondit pas. Choisis un autre pixel.',
      m: (name: string) => [
        ['Les deux nombres', `Le {{rouge:rayon}} touche ${name}. Deux nombres au hasard suffisent pour son rebond.`],
        ['Un point dans le disque', '`phi` est la place autour du cercle, en radians. La racine de `r2` est la distance au centre : elle répartit les points également sur le disque.'],
        ['La hauteur', "On remonte jusqu'à la sphère de rayon 1. La direction est de longueur 1, sans avoir à la normaliser."],
        ['Le repère de la surface', "`w` suit la {{turquoise:normale}}. `a` est un axe de la scène qui n'est pas aligné avec elle ; deux produits vectoriels donnent les deux autres."],
        ['La direction dans la scène', 'x pas le long de `u`, y le long de `v`, z le long de `w`.'],
        ['Sa {{orange:densité}}', "z est aussi le cosinus de l'angle à la {{turquoise:normale}}. La densité est celle de la surface mate, donc le poids vaut 1."],
      ],
      cmp: [
        ['Le cosinus moyen', "La moyenne de z sur 40 000 directions. Les deux premières méthodes doivent donner 2/3, un tirage uniforme 1/2."],
        ['La part près de la normale', "La part des directions à moins de 30° de la {{turquoise:normale}}. Pour le cosinus, elle vaut sin²(30°), soit 25 %."],
        ['Le nombre de tirages', 'Combien de fois `random()` est appelée pour une direction, en moyenne.'],
      ],
      names: ['disque et repère', 'normale + vecteur au hasard (tome 1)', 'uniforme'], keys: ['résultat de la ligne', 'normale', 'axes du repère'],
    },
    en: {
      none: 'This {{rouge:ray}} hits the {{or:lamp}} or leaves the room: it does not bounce. Pick another pixel.',
      m: (name: string) => [
        ['The two numbers', `The {{rouge:ray}} hits ${name}. Two random numbers are enough for its bounce.`],
        ['A point in the disk', '`phi` is the place around the circle, in radians. The root of `r2` is the distance to the centre: it spreads the points evenly over the disk.'],
        ['The height', 'We go up to the sphere of radius 1. The direction has length 1, with no need to normalise it.'],
        ['The frame of the surface', '`w` follows the {{turquoise:normal}}. `a` is an axis of the scene that is not aligned with it; two cross products give the other two.'],
        ['The direction in the scene', 'x steps along `u`, y along `v`, z along `w`.'],
        ['Its {{orange:density}}', 'z is also the cosine of the angle to the {{turquoise:normal}}. The density is that of the matte surface, so the weight is 1.'],
      ],
      cmp: [
        ['The mean cosine', 'The mean of z over 40,000 directions. The first two methods should give 2/3, a uniform draw 1/2.'],
        ['The share near the normal', 'The share of the directions within 30° of the {{turquoise:normal}}. For the cosine, it is sin²(30°), that is 25%.'],
        ['The number of draws', 'How many times `random()` is called for one direction, on average.'],
      ],
      names: ['disk and frame', 'normal + random vector (book 1)', 'uniform'], keys: ['result of the line', 'normal', 'axes of the frame'],
    },
  };
  const tx = $derived(T[locale]);
  const cs = $derived(compileScene(step.scene({ ...values, method: 'onb' })));
  $effect.pre(() => {
    keepPick(cs.camera.imageWidth, cs.camera.imageHeight);
    untrack(() => {
      if (directionVisit.done) return;
      directionVisit.done = true;
      // Le mur du fond, au-dessus des blocs : la normale n'est pas verticale, le repère se voit.
      Object.assign(pick, { i: Math.floor(cs.camera.imageWidth * 0.72), j: Math.floor(cs.camera.imageHeight * 0.4) });
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));
  const b = $derived(walkOf(cs, i, j, 0).bounces[0]);
  const ok = $derived(!!b?.draw);
  const O: V = [0, 0, 0];
  const draw = $derived.by<CaseStep[]>(() => {
    if (part !== 'draw' || !b?.draw) return [];
    const f = onb(Vec3.fromArray(b.normal)), d = tup(b.draw.direction), U = tup(f.u), v = tup(f.v), w = tup(f.w);
    const x = dot(d, U), y = dot(d, v), z = dot(d, w), r1 = b.nextRandom, r2 = 1 - z * z, m = tx.m(ROOM_NAMES[locale][cs.scene.prims[b.prim].path.split('/').pop()!]);
    const a: V = Math.abs(w[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0];
    // Lignes 2 et 3 : à plat, l'axe z vers le haut. Lignes 4 et 5 : dans la scène, vue le long de la diagonale du repère
    // pour que u, v et w restent trois traits distincts (de face, deux d'entre eux se superposent).
    const flat = { fit: [[-1, 0, -1], [1, 0, 1], [-1, 1, 1], [1, 1, -1], [-1, -0.6, 1], [1, -0.6, 1]] as V[], home: { yaw: 0.5, pitch: 0.5 } }, foot: V = [x, 0, -y], top: V = [x, z, -y];
    const ring = Array.from({ length: 32 }, (_, k): VecItem => { const p = (q: number): V => [Math.cos((q * Math.PI) / 16), 0, Math.sin((q * Math.PI) / 16)]; return { kind: 'vec', a: p(k), b: p(k + 1), cls: 'pale', tip: false }; });
    const world = { fit: around([O, U, v, w, d], 0.15), home: facing([U[0] + v[0] + w[0], U[1] + v[1] + w[1], U[2] + v[2] + w[2]]) }, vec = (q: V, cls: Cls, label: string, thick = false): VecItem => ({ kind: 'vec', a: O, b: q, cls, label, thick });
    const line = (k: number, rows: CaseStep['rows'], scene?: CaseStep['scene']): CaseStep => ({ title: m[k][0], text: m[k][1], rows, scene });
    return [
      line(0, [{ code: 'r1 = random()', value: n(r1) }, { code: 'r2 = random()', value: n(r2) }]),
      line(1, [{ code: 'phi = 2 · π · r1', value: n(2 * Math.PI * r1) }, { code: 'x = cos(phi) · √r2', value: n(x) }, { code: 'y = sin(phi) · √r2', value: n(y) }], { ...flat, items: [...ring, vec(foot, 'red', 'x, y', true)], legend: [['red', `x, y = ${n(x)}, ${n(y)}`]] }),
      line(2, [{ code: 'z = √(1 − r2)', value: n(z) }], { ...flat, items: [...ring, { kind: 'vec', a: O, b: foot, cls: 'pale' }, { kind: 'vec', a: foot, b: top, cls: 'red', thick: true, label: 'z', at: 'mid' }, { kind: 'dot', p: top, cls: 'red' }], legend: [['red', `z = ${n(z)}`]] }),
      line(3, [{ code: 'w = unit(n)', value: v3(w) }, { code: 'a', value: v3(a) }, { code: 'v = unit(cross(w, a))', value: v3(v) }, { code: 'u = cross(w, v)', value: v3(U) }], { ...world, items: [vec(w, 'turq', 'w'), vec(U, 'ciel', 'u'), vec(v, 'ciel', 'v')], legend: [['turq', `w = ${v3(w)}`], ['ciel', `u = ${v3(U)}`], ['ciel', `v = ${v3(v)}`]] }),
      line(4, [{ code: 'direction = x · u + y · v + z · w', value: v3(d) }], { ...world, items: [vec(w, 'turq', 'w'), vec(U, 'ciel', 'u'), vec(v, 'ciel', 'v'), vec(d, 'red', 'direction', true)], legend: [['red', `direction = ${v3(d)}`]] }),
      line(5, [{ code: 'cos_theta = dot(n, direction)', value: n(z) }, { code: 'pdf_value = cos_theta / π', value: n(b.draw.pdf) }, { code: 'weight = scattering_pdf / pdf_value', value: n(b.draw.scattering / b.draw.pdf) }]),
    ];
  });
  const compare = $derived.by<CaseStep[]>(() => {
    if (part !== 'compare') return [];
    const N = 40000, up = new Vec3(0, 0, 1), cut = Math.cos(Math.PI / 6);
    const of = [(r: Rng) => cosineDirection(r.random(), r.random()), (r: Rng) => unitVector(up.add(randomUnitVector(r))), (r: Rng) => hemisphereDirection(r.random(), r.random())].map((f) => {
      const rng = new Rng(21);
      let sum = 0, near = 0;
      for (let k = 0; k < N; k++) { const z = f(rng).z; sum += z; if (z > cut) near++; }
      return [n(sum / N), `${n((100 * near) / N)} %`, n(rng.count / N)];
    });
    return tx.cmp.map((m, k) => ({ title: m[0], text: m[1], rows: of.map((r, q) => ({ code: tx.names[q], value: r[k] })) }));
  });
</script>

{#if part === 'draw'}
  <StepCase {locale} id="direction-draw" {cs} steps={draw} none={ok ? undefined : tx.none} definedAt={{ r1: 0, r2: 0, phi: 1, x: 1, y: 1, z: 2, u: 3, v: 3, w: 3, a: 3 }} keys={[['red', tx.keys[0]], ['turq', tx.keys[1]], ['ciel', tx.keys[2]]]} />
{:else}
  <StepCase {locale} id="direction-compare" {cs} steps={compare} keys={[]} image={false} />
{/if}
