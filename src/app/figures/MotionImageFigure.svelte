<script lang="ts">
  /** Étape 13, idée 3 : la même scène avec trois durées de pose, puis avec un seul sample. */
  import type { Locale } from '../../steps/types';
  import { defaultValues } from '../../steps/types';
  import { step } from '../../steps/13-mouvement/index';
  import ImageChoice from './ImageChoice.svelte';

  let { locale }: { locale: Locale } = $props();
  const at = (shutter: number, spp = 48) => step.scene({ ...defaultValues(step), width: 480, shutter, spp });
  const L = {
    fr: {
      label: 'durée de pose',
      options: [
        { name: '0', say: 'Un instant : tout est net, chaque sphère est à son point de départ.' },
        { name: '0,5', say: "L'obturateur 180° du cinéma : les sphères ont le temps de faire la moitié de leur trajet." },
        { name: '1', say: "Tout l'intervalle : les traînées sont deux fois plus longues et plus transparentes, puisque chaque sphère reste moins longtemps au même endroit." },
        { name: '1, un sample', say: "Même pose, un seul rayon par pixel : chaque pixel montre la sphère à son propre instant. C'est la moyenne qui en fait un flou." },
      ],
    },
    en: {
      label: 'exposure',
      options: [
        { name: '0', say: 'An instant: everything is sharp, each sphere is at its starting point.' },
        { name: '0.5', say: 'The 180° shutter of cinema: the spheres have time to cover half of their path.' },
        { name: '1', say: 'The whole interval: the trails are twice as long and more transparent, since each sphere stays less time in the same place.' },
        { name: '1, one sample', say: 'Same exposure, a single ray per pixel: each pixel shows the sphere at its own instant. The mean is what turns it into blur.' },
      ],
    },
  };
  const scenes = [at(0), at(0.5), at(1), at(1, 1)];
  const options = $derived(L[locale].options.map((o, k) => ({ ...o, scene: scenes[k] })));
</script>

<ImageChoice {locale} label={L[locale].label} {options} start={2} />
