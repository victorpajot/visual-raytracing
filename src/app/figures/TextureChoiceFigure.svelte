<script lang="ts">
  /** Étape 15, idée 1 : la même sphère, avec une couleur unie, un damier dans l'espace, puis une image plaquée. */
  import type { Locale } from '../../steps/types';
  import { startValues } from '../../steps/types';
  import { step } from '../../steps/15-textures/index';
  import ImageChoice from './ImageChoice.svelte';

  let { locale }: { locale: Locale } = $props();
  const T = {
    fr: { label: 'couleur de la sphère', plain: ['unie', "Une seule valeur pour tout l'objet, comme dans toutes les leçons précédentes."], checker: ['damier', "La couleur dépend de la position du point dans l'espace."], earth: ['image', "La couleur est lue dans une image, à l'endroit donné par deux coordonnées."] },
    en: { label: 'colour of the sphere', plain: ['plain', 'A single value for the whole object, as in all the previous lessons.'], checker: ['checker', 'The colour depends on the position of the point in space.'], earth: ['image', 'The colour is read in an image, at the place given by two coordinates.'] },
  };
  const t = $derived(T[locale]);
  const options = $derived((['plain', 'checker', 'earth'] as const).map((k) => ({ name: t[k][0], say: t[k][1], scene: step.scene({ ...startValues(step), width: 400, spp: 64, texture: k }) })));
</script>

<ImageChoice {locale} label={t.label} {options} start={2} />
