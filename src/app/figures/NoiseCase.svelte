<script lang="ts">
  /**
   * Étape 16, les deux cas pratiques, pour le point touché par le sample 0 du pixel choisi :
   *  - corners : le bruit de Perlin en ce point, coin par coin ;
   *  - marble : les sept échelles, la turbulence, puis la couleur du marbre.
   */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import { compileScene, getRay, hitWorld } from '../../engine/cpu/tracer';
  import { noiseCorners, noiseTables, OCTAVES, perlin, turbulence } from '../../engine/perlin';
  import { Rng, sampleSeed } from '../../engine/rng';
  import { step } from '../../steps/16-perlin/index';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { keepPick, noiseVisit, pick } from './pick.svelte';
  import { add, mul, n, sub, v3, type V } from './rayPixel';
  import { boxItems, type Cls, type VecItem } from './vecScene';
  import { tup } from './walk';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'corners' | 'marble' } = $props();
  const T = {
    fr: {
      steps: [
        ['La case et la place dedans', "L'entier juste en dessous donne la case, le reste dit où l'on est dedans, entre 0 et 1."],
        ['Le vecteur du premier coin', "Trois tables mélangées transforment les trois numéros de la case en un seul, toujours le même pour cette case. Il choisit un {{turquoise:vecteur}} parmi 256."],
        ['Ce que vaut ce coin', "Le produit scalaire du {{turquoise:vecteur}} avec le trajet du coin au {{rose:point}} : positif si le {{rose:point}} est du côté où pointe le vecteur."],
        ['Le poids de ce coin', "Plus le {{rose:point}} est proche du coin, plus il compte. L'adoucissement évite une cassure au passage d'une case à l'autre."],
        ['Les huit coins', "Chacun donne sa valeur fois son poids. Leur somme est le bruit en ce {{rose:point}}."],
        ['Sept échelles', "Le même bruit, sur un point deux fois plus loin à chaque fois : des détails deux fois plus fins, comptés deux fois moins."],
        ['La turbulence', "La somme des sept, sans son signe."],
        ['La couleur du marbre', "Un sinus le long de z fait les bandes, la turbulence décale chacune. On ramène le résultat entre 0 et 1."],
      ],
      keys: ['case', 'vecteurs', 'point touché'], none: 'Ce rayon part dans le ciel. Choisis un pixel sur la boule ou sur le sol.', corner: 'coin', scale: 'échelle', other: "L'image affiche une autre étape du bruit : ce calcul est celui du marbre.",
    },
    en: {
      steps: [
        ['The cell and the place inside it', 'The integer just below gives the cell, the remainder says where we are inside it, between 0 and 1.'],
        ['The vector of the first corner', 'Three shuffled tables turn the three numbers of the cell into a single one, always the same for that cell. It picks one {{turquoise:vector}} among 256.'],
        ['What this corner is worth', 'The dot product of the {{turquoise:vector}} with the path from the corner to the {{rose:point}}: positive if the {{rose:point}} lies on the side the vector points to.'],
        ['The weight of this corner', 'The closer the {{rose:point}} is to the corner, the more it counts. The easing avoids a break when going from one cell to the next.'],
        ['The eight corners', 'Each gives its value times its weight. Their sum is the noise at this {{rose:point}}.'],
        ['Seven scales', 'The same noise, at a point twice as far each time: details twice as fine, counted half as much.'],
        ['The turbulence', 'The sum of the seven, without its sign.'],
        ['The colour of the marble', 'A sine along z makes the stripes, the turbulence shifts each of them. We bring the result between 0 and 1.'],
      ],
      keys: ['cell', 'vectors', 'hit point'], none: 'This ray goes off into the sky. Pick a pixel on the ball or on the ground.', corner: 'corner', scale: 'scale', other: 'The image shows another stage of the noise: this computation is that of the marble.',
    },
  };
  const tx = $derived(T[locale]);
  const cs = $derived(compileScene(step.scene(values)));
  $effect.pre(() => {
    keepPick(cs.camera.imageWidth, cs.camera.imageHeight);
    untrack(() => {
      if (noiseVisit.done) return;
      noiseVisit.done = true;
      // Un pixel de la boule dont le point tombe vers le milieu de sa case : les huit coins comptent.
      const { imageWidth: W, imageHeight: H } = cs.camera;
      let low = Infinity;
      for (let b = 14; b < 34; b++)
        for (let a = 32; a < 64; a++) {
          const at = { i: Math.floor((a * W) / 96), j: Math.floor((b * H) / 48) };
          const h = hitWorld(cs, getRay(cs.camera, at.i, at.j, new Rng(sampleSeed(0, at.j * W + at.i, 0))), 0.001, Infinity);
          if (h?.primIndex !== 1) continue;
          const off = Math.max(...tup(h.p).map((x) => Math.abs(x - Math.floor(x) - 0.5)));
          if (off < low) { low = off; Object.assign(pick, at); }
        }
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));
  const hit = $derived(hitWorld(cs, getRay(cs.camera, i, j, new Rng(sampleSeed(0, j * cs.camera.imageWidth + i, 0))), 0.001, Infinity));

  const steps = $derived.by<CaseStep[]>(() => {
    if (!hit) return [];
    const s = tx.steps, p = tup(hit.p), line = (k: number, rows: CaseStep['rows'], scene?: CaseStep['scene']): CaseStep => ({ title: s[k][0], text: s[k][1], rows, scene });
    if (part === 'marble') {
      const scale = Number(values.scale), turb = turbulence(hit.p), wave = Math.sin(scale * p[2] + 10 * turb), g = 0.5 * (1 + wave);
      return [
        line(5, Array.from({ length: OCTAVES }, (_, k) => ({ code: `noise(${2 ** k} × P) / ${2 ** k}`, value: n(perlin(hit.p.scale(2 ** k)) / 2 ** k) }))),
        line(6, [{ code: 'turb = |sum|', value: n(turb) }]),
        line(7, [{ code: 'scale, P[2]', value: `${n(scale)}, ${n(p[2])}` }, { code: 'wave = sin(scale × P[2] + 10 × turb)', value: n(wave) }, { code: 'gray = 0.5 × (1 + wave)', value: n(g), sw: [g, g, g] }, ...(values.noise === 'marble' ? [] : [{ code: tx.other, detail: true }])]),
      ];
    }
    const cell = p.map(Math.floor) as V, f = sub(p, cell), all = noiseCorners(hit.p, true, true), c0 = all[0], g0 = tup(noiseTables().vectors[c0.index]);
    const soft = f.map((x) => x * x * (3 - 2 * x)) as V, { perm } = noiseTables();
    const box = boxItems(cell, add(cell, [1, 1, 1]), 'ciel'), P: VecItem = { kind: 'dot', p, cls: 'rose', label: 'P' };
    const fit = [cell, add(cell, [1, 1, 1]), ...all.map((c) => add(add(cell, c.d), mul(tup(noiseTables().vectors[c.index]), 0.5)))];
    const g = (c: (typeof all)[number], cls: Cls, label?: string): VecItem => ({ kind: 'vec', a: add(cell, c.d), b: add(add(cell, c.d), mul(tup(noiseTables().vectors[c.index]), 0.5)), cls, label });
    const home = { yaw: 0.6, pitch: 0.35 };
    return [
      line(0, [{ code: 'P', value: v3(p) }, { code: 'cell = floor(P)', value: v3(cell) }, { code: '[u, v, w] = P − cell', value: v3(f) }], { items: [...box, P, { kind: 'dot', p: cell, cls: 'ciel', label: 'cell' }], fit, legend: [['ciel', `cell = ${v3(cell)}`]], home }),
      line(1, [
        ...['x', 'y', 'z'].map((a, k) => ({ code: `perm_${a}[cell[${k}] mod 256]`, value: String(perm[k][cell[k] & 255]) })),
        { code: 'index = perm_x ^ perm_y ^ perm_z', value: String(c0.index) }, { code: 'vector = random_vectors[index]', value: v3(g0) },
      ], { items: [...box, P, g(c0, 'red', 'vector')], fit, legend: [['red', `vector = ${v3(g0)}`]], home }),
      line(2, [{ code: 'offset = P − cell', value: v3(f) }, { code: 'value = vector · offset', value: n(c0.value) }], { items: [...box, P, g(c0, 'turq', 'vector'), { kind: 'vec', a: cell, b: p, cls: 'red', label: 'offset' }], fit, legend: [['red', `offset = ${v3(f)}`]], home }),
      line(3, [{ code: '[su, sv, sw] = smoothstep([u, v, w])', value: v3(soft) }, { code: 'weight = (1 − su) × (1 − sv) × (1 − sw)', value: n(c0.weight) }]),
      line(4, [...all.map((c) => ({ code: `${tx.corner} [${c.d.join(', ')}]`, value: `${n(c.value)} × ${n(c.weight)} = ${n(c.value * c.weight)}` })), { code: 'noise = sum', value: n(perlin(hit.p)) }], { items: [...box, P, ...all.map((c) => g(c, 'turq'))], fit, legend: [['turq', `noise = ${n(perlin(hit.p))}`]], home }),
    ];
  });
  const DEFINED = { corners: { cell: 0, vector: 1, offset: 2, su: 3, sv: 3, sw: 3 } as Record<string, number>, marble: { turb: 6 } as Record<string, number> };
  const KEYS: Cls[] = ['ciel', 'turq', 'rose'];
  const keys = $derived(part === 'corners' ? KEYS.map((c, k): [Cls, string] => [c, tx.keys[k]]) : []);
</script>

<StepCase {locale} id="noise-{part}" {cs} {steps} start={part === 'corners' ? 0 : 5} definedAt={DEFINED[part]} {keys} none={steps.length ? undefined : tx.none} />
