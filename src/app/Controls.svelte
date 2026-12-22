<script lang="ts" module>
  import type { ParamDef, StepModule, Tab } from '../steps/types';
  /** Les réglages proposés sur un onglet (`tabs` absent = partout), le principal en premier. */
  export function visibleParams(step: StepModule, tab: Tab): ParamDef[] {
    return step.params
      .filter((p) => !p.tabs || p.tabs.includes(tab))
      .sort((a, b) => Number(!!b.primary) - Number(!!a.primary));
  }
</script>

<script lang="ts">
  import { startValues, type Locale, type ParamValues } from '../steps/types';
  import { uiText } from './i18n.svelte';

  let { step, locale, tab, values = $bindable() }: { step: StepModule; locale: Locale; tab: Tab; values: ParamValues } = $props();
  const labels = $derived(step.texts[locale].params);
  // Les réglages de cet onglet (un réglage des coulisses n'encombre pas le concept), le principal en premier.
  const ordered = $derived(visibleParams(step, tab));

  /** Curseur log : position 0..1000 ↔ valeur. */
  const toPos = (v: number, min: number, max: number) => (1000 * Math.log(v / min)) / Math.log(max / min);
  const fromPos = (p: number, min: number, max: number) => Math.round(min * Math.pow(max / min, p / 1000));
  /** Une valeur hors grille (ex. « Valeurs du livre » : 32/9) s'affiche avec deux décimales. */
  const fmt = (v: unknown) => (typeof v === 'number' && !Number.isInteger(v) ? String(+v.toFixed(2)) : String(v));
</script>

<div class="controls">
  {#each ordered as p (p.id)}
    <label class:primary={p.primary}>
      <span class="name">{labels[p.id] ?? p.id}</span>
      {#if p.kind === 'range'}
        {#if p.scale === 'log'}
          <input type="range" min="0" max="1000" value={toPos(Number(values[p.id]), p.min, p.max)} oninput={(e) => (values[p.id] = fromPos(+e.currentTarget.value, p.min, p.max))} />
        {:else}
          <!-- value + oninput plutôt que bind : une valeur hors grille ne doit pas être ramenée au pas par le navigateur. -->
          <input type="range" min={p.min} max={p.max} step={p.step} value={values[p.id]} oninput={(e) => (values[p.id] = +e.currentTarget.value)} />
        {/if}
        <output>{fmt(values[p.id])}</output>
      {:else if p.kind === 'toggle'}
        <input type="checkbox" checked={!!values[p.id]} onchange={(e) => (values[p.id] = e.currentTarget.checked)} />
      {:else}
        <select bind:value={values[p.id]}>
          {#each p.options as o (o)}<option value={o}>{labels[`${p.id}.${o}`] ?? o}</option>{/each}
        </select>
      {/if}
    </label>
  {/each}
  <div class="presets">
    {#if step.bookValues}
      <button class="reset" onclick={() => (values = startValues(step))}>{uiText(locale, 'defaults')}</button>
      <button class="reset" class:on={Object.entries(step.bookValues).every(([k, v]) => values[k] === v)} onclick={() => (values = { ...values, ...step.bookValues })}>{uiText(locale, 'reset')}</button>
    {:else}
      <button class="reset" onclick={() => (values = startValues(step))}>{uiText(locale, 'reset')}</button>
    {/if}
    {#each step.presets ?? [] as p, n (n)}
      <button class="reset" class:on={Object.entries(p.values).every(([k, v]) => values[k] === v)} onclick={() => (values = { ...values, ...p.values })}>{typeof p.label === 'string' ? p.label : p.label[locale]}</button>
    {/each}
  </div>
</div>

<style>
  .controls { display: flex; flex-direction: column; gap: 10px; }
  label { display: grid; grid-template-columns: 9rem 1fr 3.5rem; align-items: center; gap: 8px; font-size: 0.85rem; }
  label.primary .name { color: var(--accent); font-weight: 600; }
  select { grid-column: 2 / -1; font: inherit; min-height: 34px; padding: 4px 8px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); }
  output { font-family: var(--font-mono); text-align: right; }
  input[type='range'] { width: 100%; accent-color: var(--accent); min-height: 32px; }
  .presets { display: flex; flex-wrap: wrap; gap: 6px; }
  .reset.on { border-color: var(--accent); color: var(--accent); }
  .reset { align-self: start; background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--radius); padding: 6px 10px; cursor: pointer; font-size: 0.8rem; }
  @media (max-width: 800px) {
    label { grid-template-columns: 1fr 3.5rem; }
    label .name { grid-column: 1 / -1; }
    select { grid-column: 1 / -1; min-height: 44px; }
    input[type='range'] { min-height: 44px; }
  }
</style>
