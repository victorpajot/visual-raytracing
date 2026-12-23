<script lang="ts">
  /**
   * Le cas « bruit » des étapes 24 à 28 : un même pixel, les mêmes samples, plusieurs façons de tirer les rebonds. La
   * moyenne dit que l'image est la même, l'écart type dit laquelle a le moins de bruit. `part` = la leçon.
   */
  import { untrack } from 'svelte';
  import type { Locale, ParamValues, StepModule } from '../../steps/types';
  import { compileScene, traceSample } from '../../engine/cpu/tracer';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { DRAW_CASES, type DrawCase } from './drawCases';
  import { keepPick, pick } from './pick.svelte';
  import { n } from './rayPixel';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: string } = $props();
  const T = {
    fr: {
      N: (N: number) => `${N} samples pour chaque ligne, avec les mêmes graines. Les valeurs sont la moyenne des trois canaux.`,
      mean: 'La même lumière', spread: ["L'écart type", 'De combien un sample s’éloigne de la moyenne. C’est la taille du grain.'],
      cost: ['Les samples nécessaires', "Pour la même erreur, il faut un nombre de samples proportionnel au carré de l'écart type. La première ligne sert de référence."], ref: 'samples', at: 'Pixel', zero: 'ce pixel ne reçoit aucune lumière',
    },
    en: {
      N: (N: number) => `${N} samples for each line, with the same seeds. The values are the mean of the three channels.`,
      mean: 'The same light', spread: ['The standard deviation', 'How far a sample is from the mean. This is the size of the grain.'],
      cost: ['The samples needed', 'For the same error, it takes a number of samples proportional to the square of the standard deviation. The first line is the reference.'], ref: 'samples', at: 'Pixel', zero: 'this pixel receives no light',
    },
  };
  const tx = $derived(T[locale]);
  const def = $derived<DrawCase>(DRAW_CASES[part]);
  const step = $derived<StepModule>(def.step);
  const cs = $derived(compileScene(step.scene(values)));
  $effect.pre(() => {
    keepPick(cs.camera.imageWidth, cs.camera.imageHeight);
    untrack(() => {
      if (def.visit.done) return;
      def.visit.done = true;
      Object.assign(pick, { i: Math.floor(cs.camera.imageWidth * def.at[0]), j: Math.floor(cs.camera.imageHeight * def.at[1]) });
    });
  });
  const i = $derived(Math.min(cs.camera.imageWidth - 1, Math.max(0, pick.i)));
  const j = $derived(Math.min(cs.camera.imageHeight - 1, Math.max(0, pick.j)));
  /** Assez de samples pour que l'écart entre deux tirages dépasse l'erreur de mesure ; calculés par petits paquets, sans figer la page. */
  const TARGET = 16000, SLICE_MS = 12;
  let done = $state(0), rows = $state.raw<{ name: Record<Locale, string>; other: boolean; mean: number; spread: number }[]>([]);
  $effect(() => {
    const at = { i, j }, run = def.options.map((o) => ({ name: o.name, other: Boolean(o.other), cs: compileScene(step.scene({ ...values, ...o.values })), sum: 0, sq: 0 }));
    let s = 0, timer: ReturnType<typeof setTimeout>, shown = 0;
    const slice = () => {
      const t0 = performance.now();
      while (s < TARGET && performance.now() - t0 < SLICE_MS) {
        for (const r of run) { const q = traceSample(r.cs, at.i, at.j, s).color, v = (q.x + q.y + q.z) / 3; r.sum += v; r.sq += v * v; }
        s++;
      }
      if (!shown || s === TARGET || t0 - shown > 250) {
        shown = t0;
        rows = run.map((r) => ({ name: r.name, other: r.other, mean: r.sum / s, spread: Math.sqrt(Math.max(0, r.sq / s - (r.sum / s) ** 2)) }));
        done = s;
      }
      if (s < TARGET) timer = setTimeout(slice, 8);
    };
    slice();
    return () => clearTimeout(timer);
  });
  const steps = $derived.by<CaseStep[]>(() => {
    if (!rows.length) return [];
    const base = rows[0].spread, name = (r: (typeof rows)[number]) => r.name[locale];
    if (!(base > 0)) return [{ title: tx.mean, text: tx.zero, rows: [] }];
    return [
      { title: def.title?.[locale] ?? tx.mean, text: `${tx.N(done)} ${def.mean[locale]}`, rows: rows.map((r) => ({ code: name(r), value: `${n(r.mean)} ± ${n(r.spread / Math.sqrt(done))}` })) },
      { title: tx.spread[0], text: tx.spread[1], rows: rows.map((r) => ({ code: name(r), value: n(r.spread) })) },
      { title: tx.cost[0], text: `${tx.cost[1]} ${def.cost?.[locale] ?? ''}`, rows: rows.filter((r) => !r.other).map((r) => { const N = Math.max(1, Math.round(1000 * (r.spread / base) ** 2)); return { code: name(r), value: `${N} ${N > 1 ? tx.ref : 'sample'}` }; }) },
    ];
  });
</script>

{#snippet spots()}
  <span class="lbl">{tx.at}{locale === 'fr' ? ' :' : ':'}</span>
  {#each def.spots ?? [] as s (s.name.fr)}
    {@const a = Math.floor(cs.camera.imageWidth * s.at[0])}
    {@const b = Math.floor(cs.camera.imageHeight * s.at[1])}
    <button class:on={i === a && j === b} onclick={() => Object.assign(pick, { i: a, j: b })}>{s.name[locale]}</button>
  {/each}
{/snippet}

<StepCase {locale} id="noise-{part}" {cs} {steps} keys={[]} follow={false} controls={def.spots ? spots : undefined} />
