<script lang="ts">
  /**
   * Coupe 2D dans le plan vertical de la caméra (x = 0) : œil, capteur, les objets de la scène
   * (chaque sphère coupée par ce plan est un cercle de rayon √(r² − cx²) ; une sphère que le plan
   * ne traverse pas n'y apparaît pas ; le sol du livre, une sphère énorme, passe comme une ligne
   * d'horizon) et un rayon dont on résout l'équation d'intersection pour chacun.
   * Le calcul est celui du livre (chapitre 5) ; avec plusieurs objets, le plus petit t devant
   * la caméra gagne (chapitre 6), et sa normale est dessinée de la couleur qu'elle donne au pixel.
   */
  import type { Scene } from '../../engine/scene';
  import type { Locale } from '../../steps/types';
  import { cameraGeometry } from '../../engine/camera';
  import { Rng, sampleSeed } from '../../engine/rng';
  import { compileScene, rayColor, type PathVertex } from '../../engine/cpu/tracer';
  import { Vec3 } from '../../engine/vec3';
  import { uiText } from '../i18n.svelte';

  let { scene, angle, locale }: { scene: Scene; angle: number; locale: Locale } = $props();
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);

  /**
   * Un rayon (0, dy, dz) depuis l'œil contre chaque objet coupé par le plan x = 0 : les a, b, c du
   * chapitre 5 (b = −2 · d·oc), comme dans les cas pratiques des étapes 3 et 4, puis la première
   * solution devant la caméra (t > tMin) ; le gagnant est le plus petit t ; sa normale (n.x = 0),
   * retournée si l'on voit la face arrière, et la couleur que le rayon rapporte (normale peinte ou fond).
   */
  function traceRay(dy: number, dz: number) {
    const tMin = scene.render.tMin;
    // Une sphère hors du plan x = 0 y est coupée en un cercle PLUS PETIT (r² − cx²), et celles que le
    // plan ne traverse pas (|cx| ≥ r, les sphères de métal de l'étape 8) n'y sont pas du tout.
    const objects = scene.prims.flatMap((prim) => {
      if (prim.type !== 'Sphere') return [];
      const [cx, cy, cz] = prim['xformOp:translate'];
      const rr = prim.radius * prim.radius - cx * cx;
      if (rr <= 0) return [];
      const r = Math.sqrt(rr);
      const a = dy * dy + dz * dz;
      const b = -2 * (dy * cy + dz * cz);
      const c = cy * cy + cz * cz - r * r;
      const disc = b * b - 4 * a * c;
      const roots = disc >= 0 ? [(-b - Math.sqrt(disc)) / (2 * a), (-b + Math.sqrt(disc)) / (2 * a)] : [];
      const hit = roots.find((x) => x > tMin) ?? null;
      return [{ cy, cz, r, ground: r > 100, disc, roots, hit }];
    });
    // Le gagnant : le plus petit t parmi les objets touchés.
    let winner = -1;
    objects.forEach((o, k) => {
      if (o.hit !== null && (winner < 0 || o.hit < objects[winner].hit!)) winner = k;
    });
    let normal: { py: number; pz: number; ny: number; nz: number } | null = null;
    if (winner >= 0 && scene.render.integrator === 'normals') {
      const o = objects[winner];
      const py = dy * o.hit!, pz = dz * o.hit!;
      let ny = (py - o.cy) / o.r, nz = (pz - o.cz) / o.r;
      if (dy * ny + dz * nz > 0) { ny = -ny; nz = -nz; }
      normal = { py, pz, ny, nz };
    }
    // La couleur rapportée : la normale peinte (n + 1) / 2, ou le dégradé du fond selon la hauteur.
    let color: string;
    if (normal) color = `rgb(${Math.round(127.5)}, ${Math.round((255 * (normal.ny + 1)) / 2)}, ${Math.round((255 * (normal.nz + 1)) / 2)})`;
    else {
      const k = 0.5 * (dy / Math.hypot(dy, dz) + 1);
      color = `rgb(${Math.round(255 * (1 - 0.5 * k))}, ${Math.round(255 * (1 - 0.3 * k))}, 255)`;
    }
    return { dy, dz, tMin, objects, winner, normal, color };
  }

  const geo = $derived.by(() => {
    const cam = cameraGeometry(scene.camera);
    // Rayon dans le plan (y, z) : origine à l'œil, direction (0, focale · tan(angle), −focale).
    // Même convention que la leçon : la direction va de l'œil au capteur, donc t = 1 sur le capteur
    // (et non une direction de longueur 1, qui donnerait t en unités de scène) (Victor, PR 55).
    const focus = scene.camera.focusDist;
    const dy = Math.tan((angle * Math.PI) / 180) * focus;
    const dz = -focus;
    const ray = traceRay(dy, dz);
    const spheres = ray.objects.filter((o) => !o.ground).length;
    // Le premier objet garde l'affichage historique (discriminant, entrée / sortie) quand il est seul.
    const first = ray.objects[0];
    return { focus, vh: cam.viewportHeight, ...ray, spheres, first };
  });

  /**
   * Étape 5 : à plusieurs rayons par pixel, les N rayons du pixel que le rayon étudié traverse sur le
   * capteur (la ligne j de la colonne du milieu), tirés avec les mêmes graines que le rendu (la hauteur
   * du point visé vient du second tirage, offset_y) ; chacun de la couleur de ce qu'il voit.
   */
  const samples = $derived.by(() => {
    const N = scene.render.samplesPerPixel;
    if (N <= 1 || scene.render.jitter === false) return null;
    const cam = cameraGeometry(scene.camera);
    const H = cam.imageHeight, W = cam.imageWidth;
    const ph = cam.viewportHeight / H;
    const j = Math.min(H - 1, Math.max(0, Math.floor((cam.viewportHeight / 2 - geo.dy) / ph)));
    const i = Math.floor(W / 2);
    const yTop = cam.viewportHeight / 2 - j * ph;
    const yCenter = yTop - ph / 2;
    const rays = [];
    const counts = new Map<number, number>();
    for (let s = 0; s < Math.min(N, 64); s++) {
      const rng = new Rng(sampleSeed(scene.render.seed, j * W + i, s));
      rng.random();
      const oy = rng.random() - 0.5;
      const r = traceRay(yCenter - oy * ph, geo.dz);
      const tEnd = r.winner >= 0 ? r.objects[r.winner].hit! : far;
      rays.push({ s, dy: r.dy, tEnd, hit: r.winner >= 0, color: r.color });
      counts.set(r.winner, (counts.get(r.winner) ?? 0) + 1);
    }
    return { N, j, yTop, yBottom: yTop - ph, rays, counts };
  });
  /**
   * Étape 6 : en path tracing, la marche au hasard du rayon étudié, rejouée par le moteur
   * (rayColor enregistre son chemin). Les rebonds sortent du plan de coupe : ils sont projetés
   * dessus, en pointillé, car ce qu'on voit est leur ombre sur le plan, plus courte que le segment.
   */
  const walk = $derived.by(() => {
    if ((scene.render.integrator ?? 'path') !== 'path' || !scene.prims.length) return null;
    const cs = compileScene(scene);
    const path: PathVertex[] = [];
    // Une marche par angle : bouger le curseur, c'est aussi retirer les directions au hasard.
    const rng = new Rng(sampleSeed(scene.render.seed, Math.round((angle + 90) * 4), 1));
    const color = rayColor(cs, { origin: new Vec3(0, 0, 0), direction: new Vec3(0, geo.dy, geo.dz) }, scene.render.maxDepth, rng, path);
    const hits = path.filter((v) => v.hit).length;
    // Les rebonds d'acné : le rayon repart juste sous la surface qu'il vient de quitter (t_min = 0).
    const acne = path.filter((v) => v.hit && v.hit.t < 1e-3).length;
    const end = path.length ? path[path.length - 1].event : 'background';
    const OUT = 1e-6;
    const segs = path.map((v, k) => {
      const len = Math.hypot(v.direction.x, v.direction.y, v.direction.z) || 1;
      const tEnd = v.hit ? v.hit.t : (k === 0 ? far : Math.max(14, 3 * Math.max(geo.focus, 1)) / len);
      const b = { x: v.origin.x + v.direction.x * tEnd, y: v.origin.y + v.direction.y * tEnd, z: v.origin.z + v.direction.z * tEnd };
      return {
        k,
        a: v.origin,
        b,
        hit: !!v.hit,
        kind: k === 0 ? 'camera' : v.hit ? 'bounce' : 'sky',
        // Hors du plan x = 0 : le segment n'est qu'une projection.
        flat: Math.abs(v.origin.x) < OUT && Math.abs(b.x) < OUT,
      };
    });
    return { segs, hits, acne, end, color: color.toArray(), out: segs.some((g) => !g.flat) };
  });
  const css = (c: readonly number[]) => `rgb(${c.map((x) => Math.round(255 * Math.min(1, Math.max(0, Math.sqrt(x))))).join(' ')})`;
  /** Une couleur rapportée peut être très sombre (0.5 à chaque rebond) : 3 chiffres significatifs, pas 2 décimales. */
  const sig = (x: number) => (x === 0 ? '0' : String(Number(x.toPrecision(3)))).replace('-', '−');
  const countLabel = (k: number) => (k < 0 ? t('sectionBackground') : geo.objects[k].ground ? t('sectionGround') : t('sectionSphere'));

  // Repère SVG : z vers la gauche (la caméra regarde vers −z, dessinée vers la droite), y vers le haut.
  // Échelle : 60 px par unité avec la caméra du livre ; réduite pour que le capteur et les objets
  // (hors sol) restent dans le cadre en largeur (le capteur peut dépasser en hauteur).
  const S = $derived(Math.min(60, 190 / Math.max(geo.focus, ...geo.objects.filter((o) => !o.ground).map((o) => Math.abs(o.cz) + o.r), 1)));
  // Longueur du rayon dessiné (en t) : au-delà des objets.
  const far = $derived(Math.max(8, ...geo.objects.filter((o) => !o.ground).map((o) => Math.abs(o.cz) + o.r + 2)) / geo.focus);
  const X = (z: number) => -z * S;
  const Y = (y: number) => -y * S;
  const name = (k: number) => {
    const o = geo.objects[k];
    if (o.ground) return t('sectionGround');
    return geo.spheres > 1 ? `${t('sectionSphere')} ${geo.objects.slice(0, k + 1).filter((x) => !x.ground).length}` : t('sectionSphere');
  };
  const fmt = (x: number) => x.toFixed(2).replace('-', '−');
  // La normale dessinée : 30 px dans sa direction, pointe en triangle, couleur (n + 1) / 2.
  const NL = 30;
  const arrow = $derived.by(() => {
    const nm = geo.normal;
    if (!nm) return null;
    const x0 = X(nm.pz), y0 = Y(nm.py);
    const ux = -nm.nz, uy = -nm.ny; // direction à l'écran
    const x1 = x0 + ux * NL, y1 = y0 + uy * NL;
    const bx = x0 + ux * (NL - 8), by = y0 + uy * (NL - 8);
    const px = -uy * 4, py = ux * 4;
    const color = `rgb(${Math.round(127.5)}, ${Math.round(255 * (nm.ny + 1) / 2)}, ${Math.round(255 * (nm.nz + 1) / 2)})`;
    return { x0, y0, x1, y1, head: `${x1},${y1} ${bx + px},${by + py} ${bx - px},${by - py}`, color, ny: nm.ny, nz: nm.nz };
  });
</script>

<div class="section">
  <svg viewBox="-200 -150 460 300" role="img" aria-label={t('sectionTitle')}>
    <line x1="-200" y1="0" x2="260" y2="0" class="axis" />
    <!-- les objets : le sol d'abord, pour que les sphères passent devant -->
    {#each geo.objects as o, k (k)}
      {#if o.ground}<circle cx={X(o.cz)} cy={Y(o.cy)} r={o.r * S} class="ground" />{/if}
    {/each}
    <!-- rayon prolongé vers l'arrière (t < 0) -->
    <line x1={X(0)} y1={Y(0)} x2={X(-geo.dz * far)} y2={Y(-geo.dy * far)} class="ray back" />
    <line x1={X(0)} y1={Y(0)} x2={X(geo.dz * far)} y2={Y(geo.dy * far)} class="ray" />
    <!-- le capteur -->
    <line x1={X(-geo.focus)} y1={Y(-geo.vh / 2)} x2={X(-geo.focus)} y2={Y(geo.vh / 2)} class="viewport" />
    {#if samples}
      <!-- étape 5 : le pixel traversé, et ses N rayons tirés au hasard, chacun de la couleur de ce qu'il voit -->
      {#each samples.rays as r (r.s)}
        <line x1={X(0)} y1={Y(0)} x2={X(geo.dz * r.tEnd)} y2={Y(r.dy * r.tEnd)} class="sample" style:stroke={r.color} />
        {#if r.hit}<circle cx={X(geo.dz * r.tEnd)} cy={Y(r.dy * r.tEnd)} r="2.5" class="sample-hit" style:fill={r.color} />{/if}
      {/each}
      <line x1={X(-geo.focus)} y1={Y(samples.yTop)} x2={X(-geo.focus)} y2={Y(samples.yBottom)} class="pixel" />
    {/if}
    {#each geo.objects as o, k (k)}
      {#if !o.ground}
        <circle cx={X(o.cz)} cy={Y(o.cy)} r={o.r * S} class="sphere" />
        <circle cx={X(o.cz)} cy={Y(o.cy)} r="3" class="center" />
      {/if}
    {/each}
    {#if walk}
      <!-- étape 6 : la marche au hasard du rayon étudié, projetée sur le plan de coupe -->
      {#each walk.segs as g (g.k)}
        <line x1={X(g.a.z)} y1={Y(g.a.y)} x2={X(g.b.z)} y2={Y(g.b.y)} class="walk {g.kind}" class:projected={!g.flat} />
      {/each}
      {#each walk.segs as g (g.k)}
        {#if g.hit}<circle cx={X(g.b.z)} cy={Y(g.b.y)} r="3.5" class="walk-hit" />{/if}
      {/each}
    {/if}
    <!-- œil -->
    <circle cx="0" cy="0" r="4" class="eye" />
    {#each geo.objects as o, k (k)}
      {#each o.roots as tr, n (n)}
        <!-- Le sol n'a qu'une sortie lointaine : on ne dessine que son entrée. -->
        {#if !(o.ground && n === 1)}
          <circle cx={X(geo.dz * tr)} cy={Y(geo.dy * tr)} r="5" class:behind={tr <= geo.tMin || tr < 0} class:win={geo.winner === k && o.hit === tr} class="hit" />
          <!-- Étiquettes : entrée au-dessus à droite, sortie en dessous à gauche (au-dessus à droite si le rayon monte : la sortie est alors plus haut que l'entrée), entrée dans le sol en dessous à droite : jamais l'une sur l'autre, ni sur le capteur. -->
          {@const left = n === 1 && geo.dy <= 0}
          <text
            x={X(geo.dz * tr) + (left ? -9 : 9)}
            y={Y(geo.dy * tr) + (left || o.ground ? 19 : -11)}
            text-anchor={left ? 'end' : 'start'}
            class="label"
            class:red={geo.winner === k && o.hit === tr && geo.objects.length > 1}>t = {fmt(tr)}</text>
        {/if}
      {/each}
    {/each}
    {#if arrow}
      <line x1={arrow.x0} y1={arrow.y0} x2={arrow.x1} y2={arrow.y1} class="normal" style:stroke={arrow.color} />
      <polygon points={arrow.head} style:fill={arrow.color} />
    {/if}
  </svg>
  <div class="readout">
    {#if geo.objects.length > 1}
      <!-- Plusieurs objets : t pour chacun, le gagnant, et sa normale. -->
      <span class="many">
        {#each geo.objects as o, k (k)}
          <span>{name(k)}{t('colon')} <strong class:red={geo.winner === k}>{o.hit === null ? t('misses') : `t = ${fmt(o.hit)}`}</strong></span>
        {/each}
        <span>→ <strong class="red">{geo.winner < 0 ? t('missAll') : `${name(geo.winner)} ${t('wins')}`}</strong></span>
      </span>
      {#if arrow}<span>{t('normal')}{t('colon')} <strong style:color={arrow.color}>[0, {fmt(arrow.ny)}, {fmt(arrow.nz)}]</strong></span>{/if}
      {#if samples && !walk}
        <span class="many">
          <span>{samples.N} {t('sectionSamples')} (j = {samples.j}){t('colon')}</span>
          {#each [...samples.counts] as [k, n] (k)}<span><strong>{n} × {countLabel(k)}</strong></span>{/each}
        </span>
      {/if}
      {#if walk}
        <span class="many">
          <span><strong class="orange">{walk.hits} {walk.hits > 1 ? t('sectionBounces') : t('sectionBounce')}</strong>{#if walk.acne} <span class="dim">({walk.acne} {t('sectionAcne')})</span>{/if} → <strong>{walk.end === 'background' ? t('sectionReachesSky') : t('sectionMaxDepth')}</strong></span>
          <span>{t('sectionBrings')}{t('colon')} <i class="sw" style:background={css(walk.color)}></i><strong>[{walk.color.map(sig).join(', ')}]</strong></span>
          {#if walk.out}<span class="dim">{t('sectionOutOfPlane')}</span>{/if}
        </span>
      {/if}
    {:else}
      <span>{t('discriminant')}{t('colon')} <strong>{geo.first.disc.toFixed(3)}</strong></span>
      <span>
        {geo.first.disc < 0 ? t('miss') : geo.first.disc === 0 ? t('graze') : t('twoHits')}
        {#if geo.first.roots.some((x) => x < 0)} · <em>{t('behindCamera')}</em>{/if}
      </span>
    {/if}
  </div>
</div>

<style>
  .section { height: 100%; display: grid; grid-template-rows: minmax(0, 1fr) auto; }
  svg { width: 100%; height: 100%; }
  .axis { stroke: var(--border); stroke-dasharray: 2 4; }
  /* Code couleur des leçons : œil en or, capteur en ciel, rayon en rouge, centre en violet, sol en vert. */
  .ray { stroke: var(--rouge); stroke-width: 1.5; }
  .ray.back { stroke-dasharray: 4 4; opacity: 0.5; }
  .viewport { stroke: var(--ciel); stroke-width: 3; }
  .sphere { fill: color-mix(in srgb, var(--texte) 12%, transparent); stroke: var(--texte); stroke-width: 1.5; }
  .ground { fill: color-mix(in srgb, var(--vert) 10%, transparent); stroke: var(--vert); stroke-width: 1.5; }
  .eye { fill: var(--or); }
  .hit { fill: #fff; stroke: #000; }
  .hit.win { fill: var(--rouge); }
  .hit.behind { fill: var(--danger); }
  .center { fill: var(--violet); }
  .normal { stroke-width: 3; stroke-linecap: round; }
  .sample { stroke-width: 1.2; opacity: 0.9; }
  /* La marche au hasard (étape 6) : rayon caméra rouge, rebonds orange, segment vers le ciel en ciel. */
  .walk { stroke-width: 2.5; stroke-linecap: round; fill: none; }
  .walk.camera { stroke: var(--rouge); }
  .walk.bounce { stroke: var(--orange); }
  .walk.sky { stroke: var(--ciel); stroke-dasharray: 7 5; }
  .walk.projected { stroke-dasharray: 6 5; opacity: 0.9; }
  .walk-hit { fill: var(--rose); stroke: var(--encre); stroke-width: 1; }
  .sw { display: inline-block; width: 0.8em; height: 0.8em; border-radius: 3px; border: 1px solid var(--border); margin-right: 5px; vertical-align: -1px; }
  .readout .dim { color: var(--text-dim); }
  .readout strong.orange { color: var(--orange); }
  .sample-hit { stroke: var(--encre); stroke-width: 0.6; }
  .pixel { stroke: var(--rouge); stroke-width: 5; stroke-linecap: butt; }
  /* Halo couleur du fond : l’étiquette reste lisible sur le capteur ou le contour de la sphère. */
  .label { fill: var(--text); font-size: 11px; font-family: var(--font-mono); paint-order: stroke; stroke: var(--surface); stroke-width: 4px; stroke-linejoin: round; }
  .label.red { fill: var(--rouge-texte); }
  .readout { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 4px 16px; padding: 6px 12px; font-size: 0.85rem; }
  .many { display: flex; flex-wrap: wrap; gap: 4px 14px; }
  .readout strong.red { color: var(--rouge-texte); }
  em { color: var(--danger); font-style: normal; }
</style>
