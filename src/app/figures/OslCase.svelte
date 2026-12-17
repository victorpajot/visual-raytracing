<script lang="ts">
  /**
   * Leçon bonus OSL, les trois cas pratiques, pour le pixel choisi sur la sphère du cas :
   *  - mix   : matte_metal rend deux lobes ; poids, probabilités, le nombre tiré, l'atténuation wₖ / pₖ ;
   *  - glass : glass lit backfacing() ; eta = 1 / ior en entrant, ior en sortant ;
   *  - tiles : tiles lit P ; le motif choisit la branche, donc les lobes, à chaque impact.
   * Les nombres viennent de la marche du sample 0 (oslCase.ts), la même que le rendu.
   */
  import { untrack } from 'svelte';
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import type { Locale, ParamValues } from '../../steps/types';
  import { TILES_CS, TILES_SCALE, MIX_CS, MIX_CM, PRIM } from '../../steps/osl/index';
  import { n, v3, cssColor, mul, type V } from './rayPixel';
  import { compiled, oslWalk, pickOslPixel, PART_PRIM, type OslBounce, type OslPart } from './oslCase';
  import Prose from '../Prose.svelte';
  import { thumbHeight } from './grid';
  import PixelImage from './PixelImage.svelte';
  import { oslPicks } from './pick.svelte';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: OslPart } = $props();

  const cs = $derived(compiled(values));
  const W_ = $derived(cs.camera.imageWidth);
  const H_ = $derived(cs.camera.imageHeight);
  const N = $derived(cs.scene.render.samplesPerPixel);
  // svelte-ignore state_referenced_locally
  const pk = oslPicks[part];

  // À la première visite : un pixel de la sphère du cas qui montre ce que le cas explique.
  // Ensuite, changer la largeur de l'image ramène le pixel au même endroit de la scène.
  $effect.pre(() => {
    const w = W_, h = H_;
    untrack(() => {
      if (!pk.done) {
        pk.done = true;
        const p = pickOslPixel(cs, part);
        pk.i = p.i;
        pk.j = p.j;
      } else if (pk.width && pk.width !== w) {
        const f = w / pk.width;
        const at = (v: number, max: number) => Math.min(max - 1, Math.max(0, Math.round((v + 0.5) * f - 0.5)));
        pk.i = at(pk.i, w);
        pk.j = at(pk.j, h);
      }
      pk.width = w;
    });
  });

  const i = $derived(Math.min(W_ - 1, Math.max(0, Math.round(pk.i || 0))));
  const j = $derived(Math.min(H_ - 1, Math.max(0, Math.round(pk.j || 0))));
  const walk = $derived(oslWalk(cs, i, j, 0));
  const b = $derived<OslBounce | undefined>(walk.bounces[0]);
  const onPrim = $derived(!!b && b.prim === PART_PRIM[part]);
  /** Le rebond suivant (le verre : la sortie de la sphère). */
  const b2 = $derived<OslBounce | undefined>(walk.bounces[1]);
  /** La couleur du pixel : la moyenne de ses N samples (jusqu'à 256), comme le rendu. */
  const mean = $derived.by<V>(() => {
    let sum: V = [0, 0, 0];
    for (let s = 0; s < N; s++) {
      const c = s === 0 ? walk.color : oslWalk(cs, i, j, s).color;
      sum = [sum[0] + c[0], sum[1] + c[1], sum[2] + c[2]];
    }
    return [sum[0] / N, sum[1] / N, sum[2] / N];
  });
  /** Matte_metal : combien des N samples suivent chaque lobe au premier impact. */
  const draws = $derived.by(() => {
    const out = [0, 0];
    if (part !== 'mix') return out;
    for (let s = 0; s < Math.min(N, 64); s++) {
      const f = (s === 0 ? walk : oslWalk(cs, i, j, s)).bounces[0];
      if (f && f.prim === PRIM.mix && f.lobes.length > 1) out[f.chosen]++;
    }
    return out;
  });
  const show = (x: V) => cssColor(x.map((v) => (v > 0 ? Math.sqrt(v) : 0)) as V);

  const T = {
    fr: {
      intro: (w: number, h: number, N: number) => `Image de ${w} × ${h} pixels, ${N} ${N > 1 ? 'samples' : 'sample'} par pixel. Clique une case pour choisir le pixel ; les lignes suivent le sample 0.`,
      col: 'i (colonne)', row: 'j (ligne)', chosen: 'pixel choisi',
      key: 'Code couleur', keys: ['œil', 'point touché', 'normale', 'rayon et résultat'],
      caption: "Le {{ciel:capteur}} vu de face, depuis l'{{or:œil}} : à gauche le verre, au milieu le mat + métal, à droite les carreaux.",
      wrong: { mix: 'Le sample 0 de ce pixel ne touche pas la sphère du milieu : choisis un pixel sur elle.', glass: 'Le sample 0 de ce pixel ne touche pas le verre : choisis un pixel sur la sphère de gauche.', tiles: 'Le sample 0 de ce pixel ne touche pas les carreaux : choisis un pixel sur la sphère de droite.' },
      names: ['le verre', 'le mat + métal', 'les carreaux', 'le sol'],
      lobeName: { diffuse: 'le diffus', reflection: 'le reflet', dielectric: 'le verre' } as Record<string, string>,
      hit: ['Le point touché', "Le {{rouge:rayon}} du sample 0 touche l'objet le plus proche : {{rose:P}} = {{or:œil}} + {{lime:t}} · {{rouge:direction}}."],
      sg: ['Les variables du shader', "L'adaptateur remplit ce que le shader peut lire : le point, la {{turquoise:normale}} tournée vers le {{rouge:rayon}}, la direction d'arrivée et la face touchée."],
      mixCi: ['Le shader écrit Ci', 'Deux lobes, chacun avec son poids. Aucune couleur finale : le poids dit seulement combien compte chaque lobe.'],
      probs: ['Les probabilités', 'Chaque poids devient un nombre, la moyenne de ses trois canaux ; la chance de suivre un lobe est sa part du total.'],
      draw: ['Le tirage', "Un nombre au hasard place un point sur la longueur totale ; le lobe choisi est celui où il tombe."],
      att: ['L’atténuation', "Le poids du lobe tiré, divisé par sa probabilité : c'est tout ce que l'intégrateur reçoit, avec la direction."],
      many: ['Sur les N samples', 'Chaque sample refait son tirage : les lobes se partagent les samples au prorata de leur probabilité.'],
      glassIn: ['En entrant : backfacing() est faux', 'Le {{rouge:rayon}} touche la face avant : le shader rend eta = 1 / ior, le rapport des indices de l’air vers le verre.'],
      glassPick: ['Réfraction ou reflet', 'Un seul lobe, donc aucun tirage pour le choisir ; la closure dielectric tire ensuite entre réfraction et reflet (Schlick).'],
      glassOut: ['En sortant : backfacing() est vrai', 'Le rebond suivant touche la même sphère par l’intérieur : le même shader rend eta = ior, du verre vers l’air.'],
      glassNoOut: 'Le sample 0 ne ressort pas par cette sphère (reflet sur la face avant) : choisis un autre pixel du verre.',
      pixel: ['La couleur du pixel', 'La moyenne des N samples, telle qu’elle s’affiche.'],
      pattern: ['Le motif lit P', 'Le shader découpe la sphère en carreaux à partir de la position du point : s vaut 0 ou 1, un carreau sur deux.'],
      branch: ['La branche, donc les lobes', 'Selon s, le shader rend un lobe (carreau sombre) ou deux (carreau clair avec un reflet). Le fuzz du reflet lit aussi I et N.'],
      tilesPick: ['Le choix du lobe', 'Avec deux lobes, le moteur tire comme pour matte_metal. Avec un seul, il ne tire rien.'],
      tilesAtt: ['L’atténuation', 'Le diffus est bleu, le reflet gris : wₖ / pₖ change de teinte et de niveau selon le lobe tiré. En moyenne, les deux se compensent.'],
      noDraw: 'un seul lobe : aucun nombre tiré, p_0 = 1',
      inside: 'le rayon entre dans la sphère : réfraction',
      outside: 'le rayon repart vers l’extérieur : reflet',
      absorbed: 'absorbé : le sample rend du noir',
      other: (k: number, a: string) => `l'autre lobe aurait rapporté w_${k} / p_${k} = ${a}`,
      drawn: (a: number, b: number) => `lobe 0 : ${a} samples · lobe 1 : ${b} samples`,
      verdict: (k: number, name: string) => `→ lobe ${k}, ${name}`,
      dark: 's > 0.5 : carreau sombre, un lobe',
      light: 's ≤ 0.5 : carreau clair, deux lobes',
    },
    en: {
      intro: (w: number, h: number, N: number) => `Image of ${w} × ${h} pixels, ${N} ${N > 1 ? 'samples' : 'sample'} per pixel. Click a cell to pick the pixel; the lines follow sample 0.`,
      col: 'i (column)', row: 'j (row)', chosen: 'chosen pixel',
      key: 'Colour code', keys: ['eye', 'hit point', 'normal', 'ray and result'],
      caption: 'The {{ciel:sensor}} seen from the front, from the {{or:eye}}: glass on the left, matte + metal in the middle, tiles on the right.',
      wrong: { mix: 'Sample 0 of this pixel does not hit the middle sphere: pick a pixel on it.', glass: 'Sample 0 of this pixel does not hit the glass: pick a pixel on the left sphere.', tiles: 'Sample 0 of this pixel does not hit the tiles: pick a pixel on the right sphere.' },
      names: ['the glass', 'the matte + metal', 'the tiles', 'the ground'],
      lobeName: { diffuse: 'the diffuse', reflection: 'the reflection', dielectric: 'the glass' } as Record<string, string>,
      hit: ['The hit point', 'The {{rouge:ray}} of sample 0 hits the closest object: {{rose:P}} = {{or:eye}} + {{lime:t}} · {{rouge:direction}}.'],
      sg: ['The shader’s variables', 'The adapter fills what the shader can read: the point, the {{turquoise:normal}} facing the {{rouge:ray}}, the incoming direction and the face hit.'],
      mixCi: ['The shader writes Ci', 'Two lobes, each with its weight. No final colour: the weight only says how much each lobe counts.'],
      probs: ['The probabilities', 'Each weight becomes one number, the mean of its three channels; the chance of following a lobe is its share of the total.'],
      draw: ['The draw', 'A random number places a point along the total length; the chosen lobe is the one it falls into.'],
      att: ['The attenuation', 'The weight of the drawn lobe, divided by its probability: that is all the integrator receives, with the direction.'],
      many: ['Over the N samples', 'Each sample draws again: the lobes share the samples in proportion to their probability.'],
      glassIn: ['Going in: backfacing() is false', 'The {{rouge:ray}} hits the front face: the shader returns eta = 1 / ior, the ratio of indices from air to glass.'],
      glassPick: ['Refraction or reflection', 'A single lobe, so no draw to choose it; the dielectric closure then draws between refraction and reflection (Schlick).'],
      glassOut: ['Going out: backfacing() is true', 'The next bounce hits the same sphere from inside: the same shader returns eta = ior, from glass to air.'],
      glassNoOut: 'Sample 0 does not leave through this sphere (reflection off the front face): pick another pixel of the glass.',
      pixel: ['The colour of the pixel', 'The mean of the N samples, as it is displayed.'],
      pattern: ['The pattern reads P', 'The shader cuts the sphere into tiles from the position of the point: s is 0 or 1, every other tile.'],
      branch: ['The branch, hence the lobes', 'Depending on s, the shader returns one lobe (dark tile) or two (light tile with a reflection). The reflection’s fuzz also reads I and N.'],
      tilesPick: ['The choice of the lobe', 'With two lobes, the engine draws as for matte_metal. With one, it draws nothing.'],
      tilesAtt: ['The attenuation', 'The diffuse is blue, the reflection grey: wₖ / pₖ changes hue and level with the lobe drawn. On average, the two balance out.'],
      noDraw: 'a single lobe: no number drawn, p_0 = 1',
      inside: 'the ray enters the sphere: refraction',
      outside: 'the ray leaves outwards: reflection',
      absorbed: 'absorbed: the sample returns black',
      other: (k: number, a: string) => `the other lobe would have brought back w_${k} / p_${k} = ${a}`,
      drawn: (a: number, b: number) => `lobe 0: ${a} samples · lobe 1: ${b} samples`,
      verdict: (k: number, name: string) => `→ lobe ${k}, ${name}`,
      dark: 's > 0.5: dark tile, one lobe',
      light: 's ≤ 0.5: light tile, two lobes',
    },
  };
  const tx = $derived(typoDeep(T[locale]));
  const nameOf = (prim: number) => tx.names[prim] ?? `#${prim}`;
  const div = (a: V, p: number): V => mul(a, p > 0 ? 1 / p : 0);

  type Row = { code: string; value?: string; detail?: boolean; sw?: V };
  type Step = { title: string; text: string; rows: Row[]; bar?: OslBounce };

  function hitRows(x: OslBounce, suffix = ''): Row[] {
    return [
      { code: `direction${suffix}`, value: v3(x.dir) },
      { code: `t${suffix}`, value: `${n(x.t)}  (${nameOf(x.prim)})` },
      { code: suffix ? `P${suffix} = P + t${suffix} × direction${suffix}` : 'P = eye + t × direction', value: v3(x.p) },
    ];
  }
  function sgRows(x: OslBounce): Row[] {
    return [
      { code: 'P', value: v3(x.p) },
      { code: 'N = n', value: v3(x.normal) },
      { code: 'I = direction', value: v3(x.dir) },
      { code: 'backfacing()', value: String(x.backfacing) },
    ];
  }
  function probRows(x: OslBounce): Row[] {
    const [l0, l1] = x.lobes;
    return [
      { code: 'mean(w_0)', value: n(l0.mean) },
      { code: 'mean(w_1)', value: n(l1.mean) },
      { code: 'total = mean(w_0) + mean(w_1)', value: n(x.total) },
      { code: 'p_0 = mean(w_0) / total', value: n(l0.p) },
      { code: 'p_1 = mean(w_1) / total', value: n(l1.p) },
    ];
  }
  function drawRows(x: OslBounce): Row[] {
    if (x.u === null) return [{ code: tx.noDraw, detail: true }];
    const point = x.u * x.total;
    return [
      { code: 'u = random()', value: n(x.u) },
      { code: 'point = u × total', value: n(point) },
      { code: point < x.lobes[0].mean ? `point < mean(w_0) = ${n(x.lobes[0].mean)}` : `point ≥ mean(w_0) = ${n(x.lobes[0].mean)}`, detail: true },
      { code: tx.verdict(x.chosen, tx.lobeName[x.lobes[x.chosen].id] ?? x.lobes[x.chosen].id), detail: true },
    ];
  }
  function attRows(x: OslBounce): Row[] {
    const k = x.chosen;
    const l = x.lobes[k];
    const rows: Row[] = [];
    if (x.lobes.length > 1) {
      rows.push({ code: `attenuation = w_${k} / p_${k}`, value: x.attenuation ? v3(x.attenuation) : '—', sw: x.attenuation ?? undefined });
      const o = 1 - k;
      if (x.lobes[o]) rows.push({ code: tx.other(o, v3(div(x.lobes[o].weight, x.lobes[o].p))), detail: true });
    } else {
      rows.push({ code: 'attenuation = w_0', value: x.attenuation ? v3(x.attenuation) : v3(l.weight), sw: x.attenuation ?? l.weight });
    }
    rows.push(x.out ? { code: 'direction_1', value: v3(x.out) } : { code: tx.absorbed, detail: true });
    return rows;
  }
  const pixelRow = (): Row[] => [{ code: 'pixel_color = sum × (1 / samples_per_pixel)', value: v3(mean), sw: mean }];

  const steps = $derived.by<Step[]>(() => {
    if (!b || !onPrim) return [];
    if (part === 'mix') {
      const mw = Number(values.metal ?? 0.3);
      return [
        { title: tx.hit[0], text: tx.hit[1], rows: hitRows(b) },
        { title: tx.sg[0], text: tx.sg[1], rows: sgRows(b) },
        {
          title: tx.mixCi[0],
          text: tx.mixCi[1],
          rows: [
            { code: 'Ci = (1 − metal_weight) × Cs × diffuse(N) + metal_weight × Cm × reflection(N, fuzz)', detail: true },
            { code: 'metal_weight', value: n(mw) },
            { code: 'Cs', value: v3(MIX_CS) },
            { code: 'Cm', value: v3(MIX_CM) },
            { code: 'w_0 = (1 − metal_weight) × Cs', value: v3(b.lobes[0].weight) },
            ...(b.lobes[1] ? [{ code: 'w_1 = metal_weight × Cm', value: v3(b.lobes[1].weight) }] : []),
          ],
        },
        ...(b.lobes.length > 1
          ? [
              { title: tx.probs[0], text: tx.probs[1], rows: probRows(b) },
              { title: tx.draw[0], text: tx.draw[1], rows: drawRows(b), bar: b },
            ]
          : [{ title: tx.draw[0], text: tx.draw[1], rows: drawRows(b) }]),
        { title: tx.att[0], text: tx.att[1], rows: attRows(b) },
        { title: tx.many[0], text: tx.many[1], rows: [{ code: tx.drawn(draws[0], draws[1]), detail: true }, ...pixelRow()] },
      ];
    }
    if (part === 'glass') {
      const ior = Number(values.ior ?? 1.5);
      const l = b.lobes[0];
      const out: Step[] = [
        { title: tx.hit[0], text: tx.hit[1], rows: hitRows(b) },
        {
          title: tx.glassIn[0],
          text: tx.glassIn[1],
          rows: [
            { code: 'backfacing()', value: String(b.backfacing) },
            { code: 'ior', value: n(ior) },
            { code: b.backfacing ? 'eta = ior' : 'eta = 1 / ior', value: n(l.value ?? 0) },
            { code: 'Ci = Cs × dielectric(N, eta)', detail: true },
          ],
        },
        {
          title: tx.glassPick[0],
          text: tx.glassPick[1],
          rows: [{ code: tx.noDraw, detail: true }, ...attRows(b), { code: b.out ? (b.inside ? tx.inside : tx.outside) : tx.absorbed, detail: true }],
        },
      ];
      if (b2 && b2.prim === PRIM.glass && b2.backfacing) {
        out.push({
          title: tx.glassOut[0],
          text: tx.glassOut[1],
          rows: [
            ...hitRows(b2, '_1'),
            { code: 'backfacing()', value: String(b2.backfacing) },
            { code: 'N = −(P_1 − center) / radius', value: v3(b2.normal) },
            { code: 'eta = ior', value: n(b2.lobes[0].value ?? 0) },
            b2.out ? { code: 'direction_2', value: v3(b2.out) } : { code: tx.absorbed, detail: true },
            { code: b2.out ? (b2.inside ? tx.outside : tx.inside) : '', detail: true },
          ].filter((r) => r.code),
        });
      } else {
        out.push({ title: tx.glassOut[0], text: tx.glassNoOut, rows: [] });
      }
      out.push({ title: tx.pixel[0], text: tx.pixel[1], rows: pixelRow() });
      return out;
    }
    // tiles
    const fx = Math.floor(TILES_SCALE * b.p[0]);
    const fz = Math.floor(TILES_SCALE * b.p[2]);
    const sum = fx + fz;
    const s = sum - 2 * Math.floor(sum / 2);
    const c = s > 0.5 ? mul(TILES_CS, 0.5) : TILES_CS;
    const nI = Math.hypot(...b.dir);
    const fuzz = 0.1 + 0.1 * Math.abs((b.dir[0] * b.normal[0] + b.dir[1] * b.normal[1] + b.dir[2] * b.normal[2]) / nI);
    const two = b.lobes.length > 1;
    return [
      { title: tx.hit[0], text: tx.hit[1], rows: hitRows(b) },
      {
        title: tx.pattern[0],
        text: tx.pattern[1],
        rows: [
          { code: 'scale', value: n(TILES_SCALE) },
          { code: 'floor(scale × P[0])', value: n(fx) },
          { code: 'floor(scale × P[2])', value: n(fz) },
          { code: 's = mod(floor(scale × P[0]) + floor(scale × P[2]), 2)', value: n(s) },
        ],
      },
      {
        title: tx.branch[0],
        text: tx.branch[1],
        rows: [
          { code: s > 0.5 ? tx.dark : tx.light, detail: true },
          { code: 'c = mix(Cs, 0.5 × Cs, s)', value: v3(c) },
          ...(two
            ? [
                { code: 'Ci = 0.7 × c × diffuse(N) + 0.3 × reflection(N, fuzz)', detail: true },
                { code: 'fuzz = 0.1 + 0.1 × abs(dot(normalize(I), N))', value: n(fuzz) },
                { code: 'w_0 = 0.7 × c', value: v3(b.lobes[0].weight) },
                { code: 'w_1 = 0.3', value: v3(b.lobes[1].weight) },
              ]
            : [
                { code: 'Ci = c × diffuse(N)', detail: true },
                { code: 'w_0 = c', value: v3(b.lobes[0].weight) },
              ]),
        ],
      },
      two
        ? { title: tx.tilesPick[0], text: tx.tilesPick[1], rows: [...probRows(b), ...drawRows(b)], bar: b }
        : { title: tx.tilesPick[0], text: tx.tilesPick[1], rows: drawRows(b) },
      { title: tx.tilesAtt[0], text: tx.tilesAtt[1], rows: attRows(b) },
      { title: tx.pixel[0], text: tx.pixel[1], rows: pixelRow() },
    ];
  });

  /** Les noms colorés dans les lignes de calcul : œil or, direction rouge, P rose, n / N turquoise, t lime. */
  const NAMED: Record<string, string> = { eye: 'eye', direction: 'direction', P: 'P', n: 'n', N: 'n', t: 't', center: 'center', radius: 'radius' };
  function parts(code: string): { text: string; name?: string }[] {
    const out: { text: string; name?: string }[] = [];
    let last = 0;
    for (const m of code.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) {
      const base = m[0].replace(/_\d+$/, '');
      const name = NAMED[base];
      if (!name) continue;
      if (m.index! > last) out.push({ text: code.slice(last, m.index) });
      out.push({ text: m[0], name });
      last = m.index! + m[0].length;
    }
    if (last < code.length) out.push({ text: code.slice(last) });
    return out;
  }

  // La vignette : des cases tant qu'on voit les pixels, la vraie image rendue au-delà.
  const X0 = 120, Y0 = 50, W = 448;
  const H = $derived(thumbHeight(W_, H_, W));
  const cellColor = $derived.by(() => {
    const s = cs;
    return (ii: number, jj: number) => {
      let sum: V = [0, 0, 0];
      const m = Math.min(s.scene.render.samplesPerPixel, 16);
      for (let k = 0; k < m; k++) {
        const x = oslWalk(s, ii, jj, k).color;
        sum = [sum[0] + x[0], sum[1] + x[1], sum[2] + x[2]];
      }
      return show([sum[0] / m, sum[1] / m, sum[2] / m]);
    };
  });

  // La barre du tirage : les lobes bout à bout, à la longueur de leur poids ; le point tiré en rouge.
  const BX = 20, BW = 600;
  const segs = (x: OslBounce) => {
    let at = 0;
    return x.lobes.map((l, k) => {
      const w = x.total > 0 ? (l.mean / x.total) * BW : 0;
      const seg = { k, x: BX + at, w, l };
      at += w;
      return seg;
    });
  };
</script>

<div class="worked">
  <p class="intro">{tx.intro(W_, H_, N)}</p>
  <p class="key"><span class="kt">{tx.key}{locale === 'fr' ? ' : ' : ': '}</span><i class="or"></i>{tx.keys[0]} · <i class="rose"></i>{tx.keys[1]} · <i class="turquoise"></i>{tx.keys[2]} · <i class="rouge"></i>{tx.keys[3]}</p>

  <div class="pick">
    <label>{tx.col} <input type="number" min="0" max={W_ - 1} bind:value={pk.i} /></label>
    <label>{tx.row} <input type="number" min="0" max={H_ - 1} bind:value={pk.j} /></label>
  </div>

  <figure>
    <svg viewBox="0 0 640 {Y0 + H + 40}" role="img" aria-label={plainText(tx.caption)}>
      <PixelImage
        {locale}
        width={W_}
        height={H_}
        {i}
        {j}
        color={cellColor}
        scene={cs.scene}
        x={X0}
        y={Y0}
        w={W}
        onpick={(ii, jj) => { pk.i = ii; pk.j = jj; }}
      />
      <rect class="frame" x={X0} y={Y0} width={W} height={H} />
      <text class="code r" x={X0 + W} y={Y0 + H + 26} text-anchor="end">{tx.chosen} ({i}, {j})</text>
    </svg>
    <figcaption><Prose text={tx.caption} inline /></figcaption>
  </figure>

  {#if !onPrim}
    <p class="none">{tx.wrong[part]}</p>
  {:else}
    <ol>
      {#each steps as st, k (k)}
        <li>
          <div class="txt"><Prose text={`**${st.title}.** ${st.text}`} /></div>
          {#if st.bar && st.bar.u !== null}
            {@const x = st.bar}
            {@const point = BX + (x.u! * BW)}
            <svg class="bar" viewBox="0 0 640 72" role="img" aria-label={`${tx.draw[0]} : u = ${n(x.u!)}`}>
              {#each segs(x) as sg (sg.k)}
                <rect class="seg" class:on={sg.k === x.chosen} x={sg.x} y="36" width={Math.max(0, sg.w)} height="30" style:fill={show(sg.l.weight)} />
              {/each}
              <line class="pt" x1={point} x2={point} y1="30" y2="70" />
              <text class="pl" x={Math.min(Math.max(point, 130), 510)} y="28" text-anchor="middle">point = {n(x.u! * x.total)}</text>
            </svg>
            <p class="legend">
              {#each x.lobes as l, k (k)}
                <span class:on={k === x.chosen}><i style:background={show(l.weight)}></i>{k} · {l.id} · p = {n(l.p)}</span>
              {/each}
            </p>
          {/if}
          {#if st.rows.length}
            <table>
              <tbody>
                {#each st.rows as row, r (r)}
                  <tr class:detail={!!row.detail}>
                    {#if row.detail}
                      <td class="f" colspan="2">{row.code}</td>
                    {:else}
                      <td class="f">{#each parts(row.code) as pt, p (p)}{#if pt.name}<span class="self {pt.name}">{pt.text}</span>{:else}{pt.text}{/if}{/each}</td>
                      <td class="v">{#if row.sw}<i class="sw" style:background={show(row.sw)}></i>{/if}{row.value ?? ''}</td>
                    {/if}
                  </tr>
                {/each}
              </tbody>
            </table>
          {/if}
        </li>
      {/each}
    </ol>
  {/if}
</div>

<style>
  .worked { display: flex; flex-direction: column; gap: 10px; max-width: 72ch; }
  .intro { margin: 0; }
  .none { margin: 0; color: var(--text-dim); }
  .key { margin: 0; color: var(--text-dim); font-size: 0.85rem; }
  .key .kt { color: var(--text); }
  .key i { display: inline-block; width: 0.7em; height: 0.7em; border-radius: 50%; margin: 0 4px 0 2px; vertical-align: -1px; }
  .key i.or { background: var(--or); }
  .key i.rose { background: var(--rose); }
  .key i.turquoise { background: var(--turquoise); }
  .key i.rouge { background: var(--rouge); }
  .txt :global(p) { margin: 0 0 4px; }
  figure { margin: 0; max-width: 640px; }
  svg { width: 100%; height: auto; display: block; }
  figcaption { margin-top: 4px; color: var(--text-dim); font-size: 0.85rem; }
  .frame { fill: none; stroke: var(--ciel); stroke-width: 2.5; }
  .pick { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
  .pick label { display: flex; align-items: center; gap: 6px; font-family: var(--font-mono); font-size: 0.85rem; color: var(--text-dim); }
  .pick input { width: 4.5em; background: var(--surface-2); color: var(--text); border: 1px solid var(--border); border-radius: 6px; padding: 4px 6px; font: inherit; }
  .code { font: 500 13px var(--font-mono); }
  .code.r { fill: var(--rouge); }
  .bar { max-width: 640px; margin: 4px 0 6px; }
  .seg { stroke: var(--border); stroke-width: 1; }
  .seg.on { stroke: var(--rouge); stroke-width: 3; }
  .pl { font: 600 20px var(--font-mono); fill: var(--rouge); }
  .legend { margin: 0 0 6px; display: flex; flex-wrap: wrap; gap: 4px 16px; font: 0.78rem var(--font-mono); color: var(--text-dim); }
  .legend span.on { color: var(--rouge-texte); }
  .legend i { display: inline-block; width: 0.8em; height: 0.8em; border-radius: 2px; margin-right: 5px; vertical-align: -1px; border: 1px solid var(--border); }
  .pt { stroke: var(--rouge); stroke-width: 2.5; }
  ol { margin: 0; padding: 0 0 0 1.6em; display: flex; flex-direction: column; gap: 14px; }
  .self.eye { color: var(--or); }
  .self.direction { color: var(--rouge-texte); }
  .self.P { color: var(--rose); }
  .self.n { color: var(--turquoise); }
  .self.center { color: var(--violet); }
  .self.radius { color: var(--vert); }
  .self.t { color: var(--lime); }
  table { border-collapse: collapse; font-family: var(--font-mono); font-size: 0.82rem; width: 100%; }
  td { padding: 3px 8px; background: var(--surface-2); border-bottom: 1px solid var(--bg); vertical-align: top; }
  td.f { color: var(--text); word-break: break-word; }
  td.v { color: var(--ciel); white-space: nowrap; text-align: right; width: 1%; }
  tr.detail td { color: var(--pale); font-size: 0.76rem; padding: 0 8px 4px 20px; }
  .sw { display: inline-block; width: 0.9em; height: 0.9em; border-radius: 3px; border: 1px solid var(--border); margin-right: 6px; vertical-align: -2px; }
  @media (max-width: 800px) {
    .pl { font-size: 34px; }
    .code { font-size: 17px; }
  }
  @media (max-width: 640px) {
    table, tbody, tr, td { display: block; width: auto; }
    td.v { text-align: left; border-bottom: 6px solid var(--bg); width: auto; }
  }
</style>
