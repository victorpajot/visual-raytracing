<script lang="ts">
  /** Étape 23, les deux cas : un tirage suivi du nombre au hasard à ce qu'il rapporte ; puis le bruit des trois densités, à tirages égaux. */
  import type { Locale, ParamValues } from '../../steps/types';
  import { compileScene } from '../../engine/cpu/tracer';
  import { DENSITIES, DENSITY_IDS, draws1D, EXACT, meanAndSpread, type Density } from '../../engine/estimates';
  import { step } from '../../steps/23-densites/index';
  import StepCase, { type CaseStep } from './StepCase.svelte';
  import { n } from './rayPixel';

  let { locale, values = $bindable(), part }: { locale: Locale; values: ParamValues; part: 'draw' | 'noise' } = $props();
  const T = {
    fr: {
      names: { uniform: 'uniforme', linear: 'linéaire', quadratic: 'quadratique' }, density: 'Densité', draw: 'Tirage', N: 'Tirages',
      one: [
        ['Le nombre au hasard', 'random() rend un nombre entre 0 et 1, sans préférence.'],
        ['La place du tirage', '`icd` le transforme en un x entre 0 et 2, plus ou moins souvent près de 2 selon la densité.'],
        ['La fonction', 'La hauteur de la courbe à cet endroit.'],
        ['La {{orange:densité}}', "À quel point cet endroit est fréquent. Avec un tirage uniforme sur un intervalle de largeur 2, elle vaut 1/2 partout."],
        ['Ce que rapporte le tirage', 'On divise par la densité : un endroit souvent tiré compte moins à chaque fois. Le résultat est une estimation de la surface entière, à partir de ce seul point.'],
      ],
      exact: 'la valeur exacte',
      noise: (N: number) => [
        ['Les trois estimations', `La moyenne de ${N} tirages, avec les mêmes nombres au hasard. Les trois approchent 8/3.`],
        ["L'écart type", "De combien un tirage s'éloigne de la moyenne. Plus la densité ressemble à x², plus il est petit."],
        ["L'erreur attendue", "L'écart type divisé par la racine du nombre de tirages, comme à la leçon {{lecon:monte-carlo:Monte-Carlo}}."],
        ['Les tirages économisés', "Le nombre de tirages uniformes qu'il faudrait pour la même erreur. Il dépend du carré du rapport des écarts types."],
      ], none: 'une infinité',
    },
    en: {
      names: { uniform: 'uniform', linear: 'linear', quadratic: 'quadratic' }, density: 'Density', draw: 'Draw', N: 'Draws',
      one: [
        ['The random number', 'random() returns a number between 0 and 1, with no preference.'],
        ['The place of the draw', '`icd` turns it into an x between 0 and 2, more or less often near 2 depending on the density.'],
        ['The function', 'The height of the curve at this place.'],
        ['The {{orange:density}}', 'How frequent this place is. With a uniform draw over an interval of width 2, it is 1/2 everywhere.'],
        ['What the draw brings', 'We divide by the density: a place drawn often counts less each time. The result is an estimate of the whole area, from this single point.'],
      ],
      exact: 'the exact value',
      noise: (N: number) => [
        ['The three estimates', `The mean of ${N} draws, with the same random numbers. All three approach 8/3.`],
        ['The standard deviation', 'How far a draw is from the mean. The more the density looks like x², the smaller it is.'],
        ['The expected error', 'The standard deviation divided by the root of the number of draws, as in the {{lecon:monte-carlo:Monte Carlo}} lesson.'],
        ['The draws saved', 'The number of uniform draws it would take for the same error. It depends on the square of the ratio of the standard deviations.'],
      ], none: 'an infinity',
    },
  };
  const FORMULA: Record<Density, [string, string]> = { uniform: ['2 · d', '1 / 2'], linear: ['√(4 · d)', 'x / 2'], quadratic: ['2 · d^(1/3)', '(3 / 8) · x²'] };
  const tx = $derived(T[locale]);
  const cs = $derived(compileScene(step.scene(values)));
  const kind = $derived(values.density as Density);
  let k = $state(0);
  const line = (m: string[], rows: CaseStep['rows']): CaseStep => ({ title: m[0], text: m[1], rows });
  const tiny = (x: number) => (Math.abs(x) < 1e-9 ? '0' : n(x));
  const steps = $derived.by<CaseStep[]>(() => {
    if (part === 'draw') {
      const q = draws1D(kind, 8)[k], m = tx.one, [icd, pdf] = FORMULA[kind];
      return [
        line(m[0], [{ code: 'd = random()', value: n(q.d) }]),
        line(m[1], [{ code: `x = icd(d) = ${icd}`, value: n(q.x) }]),
        line(m[2], [{ code: 'f(x) = x²', value: n(q.f) }]),
        line(m[3], [{ code: `pdf(x) = ${pdf}`, value: n(DENSITIES[kind].pdf(q.x)) }]),
        line(m[4], [{ code: `f(x) / pdf(x) = ${n(q.f)} / ${n(q.pdf)}`, value: n(q.value) }, { code: tx.exact, value: n(EXACT) }]),
      ];
    }
    const N = Number(values.draws), m = tx.noise(N), all = DENSITY_IDS.map((id) => ({ id, ...meanAndSpread(draws1D(id, N).map((q) => q.value)) }));
    const row = (f: (a: (typeof all)[number]) => string) => all.map((a) => ({ code: tx.names[a.id], value: f(a) }));
    return [
      line(m[0], [...row((a) => n(a.mean)), { code: tx.exact, value: n(EXACT) }]),
      line(m[1], row((a) => tiny(a.spread))),
      line(m[2], row((a) => tiny(a.spread / Math.sqrt(N)))),
      line(m[3], row((a) => (a.spread < 1e-9 ? tx.none : String(Math.round(N * (all[0].spread / a.spread) ** 2))))),
    ];
  });
</script>

{#snippet dial()}
  <span class="lbl">{tx.density}{locale === 'fr' ? ' :' : ':'}</span>
  {#each DENSITY_IDS as id (id)}<button class:on={kind === id} onclick={() => (values.density = id)}>{tx.names[id]}</button>{/each}
  <button onclick={() => (k = (k + 1) % 8)}>{tx.draw} {k + 1} / 8 →</button>
{/snippet}
{#snippet counts()}
  <span class="lbl">{tx.N}{locale === 'fr' ? ' :' : ':'}</span>
  {#each [10, 100, 1000, 10000] as c (c)}<button class:on={values.draws === c} onclick={() => (values.draws = c)}>{c}</button>{/each}
{/snippet}

<StepCase {locale} id="density-{part}" {cs} {steps} keys={[]} image={false} controls={part === 'draw' ? dial : counts} definedAt={part === 'draw' ? { d: 0, x: 1, f: 2, pdf: 3 } : {}} />
