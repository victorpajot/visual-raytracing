<script lang="ts">
  /**
   * Étape 15, les deux cas pratiques, pour le point touché par le sample 0 du pixel choisi :
   *  - uv : du point à la normale, aux deux angles, à (u, v), au pixel de l'image, à la couleur linéaire ;
   *  - checker : du point à sa case de l'espace, à la parité, à la couleur.
   */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues } from '../../steps/types';
  import { compileScene, getRay, hitWorld } from '../../engine/cpu/tracer';
  import { Rng, sampleSeed } from '../../engine/rng';
  import { earthImage, sphereUv, texel, toLinear } from '../../engine/textures';
  import { step } from '../../steps/15-textures/index';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { keepPick, pick, textureVisit } from './pick.svelte';
  import { mul, n, v3, type V } from './rayPixel';
  import { ballFit, type Cls, type VecItem } from './vecScene';
  import { tup, walkOf } from './walk';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'uv' | 'checker' } = $props();
  const T = {
    fr: {
      steps: [
        ['Le point sur une sphère de rayon 1', "C'est la {{turquoise:normale}} vers l'extérieur : le {{vert:rayon}} et la position de la sphère ne comptent plus."],
        ['Les deux angles', "theta monte depuis le pôle sud, phi tourne autour de l'axe vertical."],
        ['Les coordonnées u et v', "Chaque angle divisé par son maximum : les deux vont de 0 à 1, quelle que soit la taille de l'image."],
        ["Le pixel de l'image", "u compte les colonnes depuis la gauche. v part du bas, les lignes d'une image partent du haut : d'où le 1 − v."],
        ['La couleur en linéaire', "Le fichier est encodé pour l'affichage. On défait cet encodage avant tout calcul de lumière ; ici, c'est le gamma 2 de la leçon {{lecon:lambert:Acné, Lambert et gamma}}."],
        ['La case du point', "On divise par la taille d'une case, puis on garde l'entier juste en dessous sur chaque axe."],
        ['Paire ou impaire', "D'une case à sa voisine, un seul de ces entiers change de 1 : la somme change de parité, donc la couleur change."],
      ],
      keys: ['normale', 'centre', 'point touché', 'theta', 'phi'], none: 'Ce rayon ne touche pas le globe. Choisis un pixel sur la sphère.', none2: "Ce chemin n'atteint pas le sol. Choisis un pixel sur le sol, ou dans le bas du globe.", off: "Le globe ne porte pas l'image : choisis « Carte de la Terre » dans les réglages.",
      even: 'paire : couleur even', odd: 'impaire : couleur odd', after: 'le point touché après le rebond sur le globe',
    },
    en: {
      steps: [
        ['The point on a sphere of radius 1', 'It is the outward {{turquoise:normal}}: the {{vert:radius}} and the position of the sphere no longer matter.'],
        ['The two angles', 'theta climbs from the south pole, phi turns around the vertical axis.'],
        ['The coordinates u and v', 'Each angle divided by its maximum: both go from 0 to 1, whatever the size of the image.'],
        ['The pixel of the image', 'u counts the columns from the left. v starts from the bottom, the rows of an image start from the top: hence the 1 − v.'],
        ['The colour in linear', 'The file is encoded for display. We undo that encoding before any light computation; here it is the gamma 2 of the lesson {{lecon:lambert:Acne, Lambert and gamma}}.'],
        ['The cell of the point', 'We divide by the size of a cell, then keep the integer just below on each axis.'],
        ['Even or odd', 'From one cell to its neighbour, only one of these integers changes by 1: the sum changes parity, so the colour changes.'],
      ],
      keys: ['normal', 'centre', 'hit point', 'theta', 'phi'], none: 'This ray does not hit the globe. Pick a pixel on the sphere.', none2: 'This path does not reach the ground. Pick a pixel on the ground, or on the lower part of the globe.', off: 'The globe does not wear the image: choose “Map of the Earth” in the controls.',
      even: 'even: colour even', odd: 'odd: colour odd', after: 'the point hit after the bounce on the globe',
    },
  };
  const tx = $derived(T[locale]);
  const cs = $derived(compileScene(step.scene(values)));
  $effect.pre(() => {
    keepPick(cs.camera.imageWidth, cs.camera.imageHeight);
    untrack(() => {
      if (textureVisit.done) return;
      textureVisit.done = true;
      // Une terre du bas du globe, dont le premier rebond touche le sol : le même pixel sert aux deux cas.
      const { imageWidth: W, imageHeight: H } = cs.camera;
      for (let b = 38; b < 60; b++)
        for (let a = 30; a < 66; a++) {
          const at = { i: Math.floor((a * W) / 96), j: Math.floor((b * H) / 72) }, w = walkOf(cs, at.i, at.j, 0).bounces;
          if (w[0]?.prim === 1 && w[1]?.prim === 0 && w[0].attenuation && w[0].attenuation[1] > 0.25) { Object.assign(pick, at); return; }
        }
      Object.assign(pick, { i: W >> 1, j: H >> 1 });
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));
  const ray = $derived(getRay(cs.camera, i, j, new Rng(sampleSeed(0, j * cs.camera.imageWidth + i, 0))));
  const hit = $derived(hitWorld(cs, ray, cs.scene.render.tMin, Infinity));

  const steps = $derived.by<CaseStep[]>(() => {
    if (!hit) return [];
    const s = tx.steps;
    if (part === 'checker') {
      // Le premier point du chemin qui est sur le damier : le rayon de caméra, ou un rebond.
      const w = walkOf(cs, i, j, 0).bounces, k = w.findIndex((b) => b.prim === 0 || values.texture === 'checker'), p = w[k]?.p;
      const m = cs.scene.materials['/World/Looks/ground'];
      if (!p) return [];
      if (!('texture' in m) || m.texture?.type !== 'checker') return [];
      const { scale, even, odd } = m.texture, q = p.map((x) => x * (1 / scale)) as V, c = q.map(Math.floor) as V, sum = c[0] + c[1] + c[2], isEven = sum % 2 === 0;
      return [
        { title: s[5][0], text: s[5][1], rows: [{ code: 'P', value: v3(p) }, ...(k > 0 ? [{ code: tx.after, detail: true }] : []), { code: 'scale', value: n(scale) }, { code: 'P / scale', value: v3(q) }, { code: 'cell = floor(P / scale)', value: v3(c) }] },
        { title: s[6][0], text: s[6][1], rows: [{ code: 'sum = cell[0] + cell[1] + cell[2]', value: String(sum) }, { code: 'sum mod 2', value: String(Math.abs(sum % 2)) }, { code: isEven ? tx.even : tx.odd, detail: true }, { code: 'color', value: v3(isEven ? even : odd), sw: isEven ? even : odd }] },
      ];
    }
    const ball = cs.objects[hit.primIndex], p = tup(hit.p), nn = tup(hit.normal);
    if (hit.primIndex !== 1 || values.texture !== 'earth') return [];
    const { u, v } = sphereUv(hit.normal), theta = v * Math.PI, phi = u * 2 * Math.PI, img = earthImage(), at = texel(img, u, v);
    const px = img.pixels[at.j * img.width + at.i], bytes: V = [px & 255, (px >> 8) & 255, px >> 16], lin = bytes.map(toLinear) as V;
    const C: V = [0, 0, 0], fit = ballFit(C, 1.15), home = { yaw: -1.1, pitch: 0.35 };
    // Les deux angles, dessinés comme des arcs : phi autour de l'axe vertical depuis −x, theta depuis le pôle sud.
    const on = (th: number, ph: number): V => [-Math.cos(ph) * Math.sin(th), -Math.cos(th), Math.sin(ph) * Math.sin(th)];
    const arc = (f: (k: number) => V, cls: Cls): VecItem[] => Array.from({ length: 24 }, (_, k) => ({ kind: 'vec', a: f(k / 24), b: f((k + 1) / 24), cls, tip: false, thick: true }));
    const globe: VecItem[] = [{ kind: 'ball', c: C, r: 1, cls: 'pale' }, { kind: 'dot', p: C, cls: 'violet' }, { kind: 'vec', a: [0, -1.12, 0], b: [0, 1.12, 0], cls: 'pale', tip: false, dashed: true }];
    const nVec: VecItem = { kind: 'vec', a: C, b: nn, cls: 'turq', label: 'n' };
    return [
      { title: s[0][0], text: s[0][1], rows: [{ code: 'P', value: v3(p) }, { code: 'center', value: v3(tup(ball.center)) }, { code: 'radius', value: n(ball.radius) }, { code: 'n = (P − center) / radius', value: v3(nn) }], scene: { items: [...globe, { ...nVec, cls: 'red', thick: true } as VecItem], fit, legend: [['red', `n = ${v3(nn)}`]], home } },
      {
        title: s[1][0], text: s[1][1],
        rows: [{ code: 'theta = acos(−n[1])', value: n(theta) }, { code: 'phi = atan2(−n[2], n[0]) + π', value: n(phi) }],
        scene: { items: [...globe, nVec, ...arc((k) => on(k * theta, phi), 'lime'), ...arc((k) => mul(on(Math.PI / 2, k * phi), 1), 'orange')], fit, legend: [['lime', `theta = ${n(theta)}`], ['orange', `phi = ${n(phi)}`]], home },
      },
      { title: s[2][0], text: s[2][1], rows: [{ code: 'u = phi / (2 × π)', value: n(u) }, { code: 'v = theta / π', value: n(v) }] },
      { title: s[3][0], text: s[3][1], rows: [{ code: 'texture_width, texture_height', value: `${img.width}, ${img.height}` }, { code: 'column = floor(u × texture_width)', value: String(at.i) }, { code: 'row = floor((1 − v) × texture_height)', value: String(at.j) }] },
      { title: s[4][0], text: s[4][1], rows: [{ code: 'bytes', value: v3(bytes) }, { code: 'encoded = bytes / 255', value: v3(bytes.map((b) => b / 255) as V) }, { code: 'color = encoded²', value: v3(lin), sw: lin }] },
    ];
  });
  const DEFINED = { uv: { n: 0, theta: 1, phi: 1, u: 2, v: 2, encoded: 4 } as Record<string, number>, checker: { cell: 5, sum: 6 } as Record<string, number> };
  const KEYS: Cls[] = ['turq', 'violet', 'rose', 'lime', 'orange'];
  const keys = $derived(part === 'uv' ? KEYS.map((c, k): [Cls, string] => [c, tx.keys[k]]).filter((_, k) => k !== 2) : []);
  const none = $derived(steps.length ? undefined : part === 'checker' ? tx.none2 : hit?.primIndex === 1 && values.texture !== 'earth' ? tx.off : tx.none);
</script>

<StepCase {locale} id="tex-{part}" {cs} {steps} start={part === 'uv' ? 0 : 5} definedAt={DEFINED[part]} {keys} {none} />
