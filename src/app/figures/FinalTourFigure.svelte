<script lang="ts">
  /** Étape 12, idée 1 : la couverture, et la leçon qui explique chaque élément de l'image. */
  import type { Locale } from '../../steps/types';
  import { step } from '../../steps/12-final/index';
  import { defaultValues } from '../../steps/types';
  import TourFigure, { type Spot } from './TourFigure.svelte';

  let { locale }: { locale: Locale } = $props();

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
  const scene = step.scene({ ...defaultValues(step), width: 640, spp: 48, depth: 20 });
</script>

<TourFigure {locale} {scene} spots={SPOTS} image={L[locale].image} items={L[locale].items} start={3} />
