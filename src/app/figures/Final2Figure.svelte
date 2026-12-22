<script lang="ts">
  /**
   * Étape 21, les quatre idées :
   *  - tour : l'image, et la leçon qui explique chaque élément ;
   *  - blue : la boule bleue, avec et sans le volume qu'elle contient ;
   *  - mist : la même scène, sans brume ou avec une brume plus dense ;
   *  - noise : le même calcul avec de plus en plus de samples.
   */
  import type { Locale } from '../../steps/types';
  import { startValues } from '../../steps/types';
  import { FINAL2, finalScene2 } from '../../scenes/final2';
  import { step } from '../../steps/21-scene-finale/index';
  import ImageChoice from './ImageChoice.svelte';
  import TourFigure, { type Spot } from './TourFigure.svelte';

  let { locale, mode }: { locale: Locale; mode: 'tour' | 'blue' | 'mist' | 'noise' } = $props();
  const T = {
    fr: {
      image: 'La scène finale du tome 2',
      items: [
        ['la lampe', "Un quad qui émet de la lumière, la seule source de la scène. Leçons {{lecon:quads:Quads}} et {{lecon:lampes:Lampes et Cornell box}}."],
        ['le sol', "Des boîtes de hauteurs tirées au hasard. Un arbre évite de les tester toutes pour chaque {{rouge:rayon}}. Leçons {{lecon:instances:Instances}} et {{lecon:bvh:BVH}}."],
        ['la sphère orange', "Elle avance pendant la pose : chaque {{rouge:rayon}} la voit à son instant, et ses bords s'étalent. Leçon {{lecon:mouvement:Flou de mouvement}}."],
        ['la Terre', "Une image plaquée sur la sphère : la {{turquoise:normale}} donne la place du point dans la carte. Leçon {{lecon:textures:Textures}}."],
        ['le marbre', "Une couleur calculée au point touché, un bruit qui déforme des bandes. Leçon {{lecon:perlin:Bruit de Perlin}}."],
        ['la boule bleue', "Une sphère de verre remplie d'un volume bleu et dense. Leçons {{lecon:verre:Verre}} et {{lecon:volumes:Volumes}}."],
        ['le verre', "La lumière de la lampe le traverse et se concentre en dessous, sur le sol : c'est une caustique. Leçon {{lecon:verre:Verre}}."],
        ['le métal', "Son fuzz est au maximum : le reflet est si étalé qu'on n'y reconnaît plus rien. Leçon {{lecon:metal:Métal}}."],
        ["l'amas", "Mille petites sphères tirées dans un cube, puis tournées et déplacées ensemble. Leçons {{lecon:instances:Instances}} et {{lecon:bvh:BVH}}."],
        ['la brume', "Un volume très peu dense contient toute la scène, caméra comprise. Leçon {{lecon:volumes:Volumes}}."],
      ],
      blue: 'boule', b: [['verre seul', "La lumière est déviée en entrant et en sortant, et rien ne l'arrête entre les deux : on voit la scène à travers, à l'envers."], ['verre et volume', "Les {{rouge:rayons}} qui entrent rencontrent vite une particule et repartent dans tous les sens. Ils ressortent bleus, un peu plus loin. Le reflet, lui, reste à la surface."]],
      mist: 'brume', m: [['aucune', "Entre les objets, l'image est noire : aucun de ces {{rouge:rayons}} ne rencontre quoi que ce soit."], ['celle du livre', 'La lumière de la lampe rencontre quelques particules : un voile léger couvre toute l’image.'], ['cinq fois plus', "Le voile cache les objets les plus éloignés, et la lampe éclaire l'air autour d'elle."]],
      noise: 'samples', n: [['4', "La plupart des chemins n'ont pas trouvé la lampe : leur pixel est noir."], ['40', 'On reconnaît les objets, sous un bruit encore fort.'], ['400', 'Le bruit est environ dix fois plus faible qu’avec 4 samples, pour cent fois plus de calcul.']],
    },
    en: {
      image: 'The final scene of book 2',
      items: [
        ['the lamp', 'A quad that emits light, the only source in the scene. Lessons {{lecon:quads:Quads}} and {{lecon:lampes:Lights and Cornell box}}.'],
        ['the ground', 'Boxes with random heights. A tree avoids testing all of them for each {{rouge:ray}}. Lessons {{lecon:instances:Instances}} and {{lecon:bvh:BVH}}.'],
        ['the orange sphere', 'It moves during the exposure: each {{rouge:ray}} sees it at its own instant, and its edges spread out. Lesson {{lecon:mouvement:Motion blur}}.'],
        ['the Earth', 'An image wrapped on the sphere: the {{turquoise:normal}} gives the place of the point in the map. Lesson {{lecon:textures:Textures}}.'],
        ['the marble', 'A colour computed at the hit point, a noise that distorts stripes. Lesson {{lecon:perlin:Perlin noise}}.'],
        ['the blue ball', 'A glass sphere filled with a dense blue volume. Lessons {{lecon:verre:Glass}} and {{lecon:volumes:Volumes}}.'],
        ['the glass', 'The light of the lamp goes through it and gathers below it, on the ground: this is a caustic. Lesson {{lecon:verre:Glass}}.'],
        ['the metal', 'Its fuzz is at the maximum: the reflection is so spread out that nothing can be recognised in it. Lesson {{lecon:metal:Metal}}.'],
        ['the cluster', 'A thousand small spheres drawn in a cube, then turned and moved together. Lessons {{lecon:instances:Instances}} and {{lecon:bvh:BVH}}.'],
        ['the mist', 'A very thin volume contains the whole scene, camera included. Lesson {{lecon:volumes:Volumes}}.'],
      ],
      blue: 'ball', b: [['glass only', 'Light bends on the way in and on the way out, and nothing stops it in between: we see the scene through it, upside down.'], ['glass and volume', 'The {{rouge:rays}} that enter soon meet a particle and leave in all directions. They come out blue, a little further away. The reflection stays on the surface.']],
      mist: 'mist', m: [['none', 'Between the objects, the image is black: none of those {{rouge:rays}} meets anything.'], ["the book's", 'The light of the lamp meets a few particles: a light veil covers the whole image.'], ['five times more', 'The veil hides the most distant objects, and the lamp lights the air around it.']],
      noise: 'samples', n: [['4', 'Most paths did not find the lamp: their pixel is black.'], ['40', 'The objects can be recognised, under noise that is still strong.'], ['400', 'The noise is about ten times lower than with 4 samples, for a hundred times more computation.']],
    },
  };
  const t = $derived(T[locale]);
  const base = { ...startValues(step), width: 240, spp: 128, depth: 20 };
  const F = FINAL2;
  const SPOTS: Spot[] = [
    { x: 0.4, y: 0.07, r: 0.29 },
    { x: 0.7, y: 0.86, r: 0.13 },
    { c: [415, 400, 200], r: 62 },
    { c: F.earth.center, r: F.earth.radius },
    { c: F.marble.center, r: F.marble.radius },
    { c: F.blue.center, r: F.blue.radius },
    { c: F.glass.center, r: F.glass.radius },
    { c: F.metal.center, r: F.metal.radius },
    { c: [0, 352, 456], r: 118 },
    { x: 0.5, y: 0.5, r: 0.47 },
  ];
  /** La même caméra, tournée vers la boule bleue, avec un champ serré. */
  const close = (blue: number) => {
    const s = finalScene2(base, { blue }), vfov = 14, h = s.camera.verticalAperture!;
    return { ...s, camera: { ...s.camera, lookat: F.blue.center, vfov, focalLength: h / 2 / Math.tan((vfov * Math.PI) / 360) } };
  };
</script>

{#if mode === 'tour'}
  <TourFigure {locale} scene={finalScene2({ ...base, width: 480 })} spots={SPOTS} image={t.image} items={t.items} start={5} max={480} />
{:else if mode === 'blue'}
  <ImageChoice {locale} label={t.blue} start={1} options={t.b.map(([name, say], k) => ({ name, say, scene: close(k ? 0.2 : 0) }))} />
{:else if mode === 'mist'}
  <ImageChoice {locale} label={t.mist} start={1} options={t.m.map(([name, say], k) => ({ name, say, scene: finalScene2(base, { mist: [0, 0.0001, 0.0005][k] }) }))} />
{:else}
  <ImageChoice {locale} label={t.noise} start={1} options={t.n.map(([name, say]) => ({ name, say, scene: finalScene2({ ...base, spp: Number(name) }) }))} />
{/if}
