<script lang="ts">
  /** Étape 12, idée 1 : la couverture, et la leçon qui explique chaque élément de l'image. */
  import type { Locale } from '../../steps/types';
  import { cameraGeometry } from '../../engine/camera';
  import { step } from '../../steps/12-final/index';
  import { defaultValues } from '../../steps/types';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import ThumbImage from './ThumbImage.svelte';
  import { dot, sub, type V } from './rayPixel';
  import { tup } from './walk';

  let { locale }: { locale: Locale } = $props();

  // Un endroit de l'image : une sphère de la scène, ou un point en fractions de l'image.
  type Spot = { c: V; r: number } | { x: number; y: number; r: number };
  const SPOTS: Spot[] = [
    { x: 0.2, y: 0.12, r: 0.09 },
    { c: [-4, 1, 0], r: 1 },
    { c: [4, 1, 0], r: 1 },
    { c: [0, 1, 0], r: 1 },
    { x: 0.686, y: 0.69, r: 0.055 },
    { c: [-4, 1.95, 0], r: 0.3 },
    { x: 0.5, y: 0.5, r: 0.46 },
    { x: 0.1, y: 0.42, r: 0.08 },
  ];
  const L = {
    fr: {
      image: 'La scène finale du livre',
      items: [
        ['le ciel', "Un {{rouge:rayon}} qui ne touche plus rien prend la couleur du fond, un dégradé selon sa hauteur. C'est la seule lumière de l'image. Leçon {{lecon:rayons:Caméra et rayons}}."],
        ['la sphère mate', "La lumière entre un peu dans la matière et ressort dans une direction au hasard, plutôt autour de la {{turquoise:normale}}. Leçons {{lecon:diffus:Matériau diffus}} et {{lecon:lambert:Acné, Lambert, gamma}}."],
        ['la sphère de métal', "La lumière est renvoyée à la surface, dans une seule direction. Le fuzz est nul : le décor s'y lit nettement. Leçon {{lecon:metal:Métal}}."],
        ['la sphère de verre', "La lumière la traverse en changeant deux fois de direction, d'où le décor à l'envers. Leçon {{lecon:verre:Verre}}."],
        ['les petites sphères', "Pour chaque {{rouge:rayon}}, on garde la sphère touchée la plus proche : c'est ce qui les fait passer l'une devant l'autre. Leçon {{lecon:normales:Normales et deux sphères}}."],
        ['les bords lisses', "Un pixel au bord mélange des samples qui touchent la sphère et d'autres qui la ratent. Leçon {{lecon:antialiasing:Antialiasing}}."],
        ['le point de vue', "La caméra est posée en un point, en vise un autre, avec un champ serré. Leçon {{lecon:camera:Caméra positionnable}}."],
        ['le flou du fond', "Les {{rouge:rayons}} partent d'un petit disque et se croisent sur le plan de netteté. Les sphères lointaines s'étalent. Leçon {{lecon:defocus:Profondeur de champ}}."],
      ],
    },
    en: {
      image: 'The final scene of the book',
      items: [
        ['the sky', 'A {{rouge:ray}} that no longer hits anything takes the background colour, a gradient based on its height. It is the only light in the image. Lesson {{lecon:rayons:Camera and rays}}.'],
        ['the matte sphere', 'Light goes a little way into the material and comes out in a random direction, mostly around the {{turquoise:normal}}. Lessons {{lecon:diffus:Diffuse material}} and {{lecon:lambert:Acne, Lambert, gamma}}.'],
        ['the metal sphere', 'Light is sent back at the surface, in a single direction. Fuzz is zero: the surroundings read clearly. Lesson {{lecon:metal:Metal}}.'],
        ['the glass sphere', 'Light goes through it and changes direction twice, hence the upside-down surroundings. Lesson {{lecon:verre:Glass}}.'],
        ['the small spheres', 'For each {{rouge:ray}}, we keep the closest sphere hit: that is what puts them in front of one another. Lesson {{lecon:normales:Normals and two spheres}}.'],
        ['the smooth edges', 'A pixel on the edge mixes samples that hit the sphere and others that miss it. Lesson {{lecon:antialiasing:Antialiasing}}.'],
        ['the point of view', 'The camera sits at one point and aims at another, with a narrow field. Lesson {{lecon:camera:Positionable camera}}.'],
        ['the background blur', 'The {{rouge:rays}} leave from a small disk and cross on the focus plane. Distant spheres spread out. Lesson {{lecon:defocus:Depth of field}}.'],
      ],
    },
  };
  const tx = $derived(locale === 'fr' ? typoDeep(L.fr) : L.en);
  let on = $state(3);

  const scene = step.scene({ ...defaultValues(step), width: 640, spp: 48, depth: 20 });
  const cam = cameraGeometry(scene.camera);
  /** Centre et rayon d'un repère, en fractions de la largeur et de la hauteur. */
  const marks = SPOTS.map((s) => {
    if ('x' in s) return s;
    const d = sub(s.c, tup(cam.center));
    const z = -dot(d, tup(cam.w));
    const k = scene.camera.focusDist / z;
    return { x: 0.5 + (dot(d, tup(cam.u)) * k) / cam.viewportWidth, y: 0.5 - (dot(d, tup(cam.v)) * k) / cam.viewportHeight, r: (s.r * 1.08 * k) / cam.viewportWidth };
  });
  const A = scene.camera.aspectRatio;
</script>

<figure>
  <ThumbImage {scene} {locale} label={tx.image}>
    <svg viewBox="0 0 {A * 100} 100" aria-hidden="true">
      {#each marks as m, k (k)}
        {#if k === on}
          <ellipse class="mark" cx={m.x * A * 100} cy={m.y * 100} rx={m.r * A * 100} ry={Math.min(m.r * A * 100, 48)} />
        {/if}
      {/each}
    </svg>
  </ThumbImage>
  <div class="controls">
    {#each tx.items as it, k (k)}<button class:on={k === on} onclick={() => (on = k)}>{it[0]}</button>{/each}
  </div>
  <figcaption aria-live="polite"><Prose text={tx.items[on][1]} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 640px; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .mark { fill: none; stroke: var(--rouge); stroke-width: 1; }
  .controls { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
  button { font: inherit; font-size: 0.85rem; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); cursor: pointer; min-height: 32px; }
  button.on { background: var(--rouge); color: var(--encre); border-color: var(--rouge); font-weight: 700; }
  figcaption { color: var(--text); font-size: 0.95rem; min-height: 4.6em; }
  @media (max-width: 800px) { button { min-height: 44px; } figcaption { min-height: 6.2em; } }
</style>
