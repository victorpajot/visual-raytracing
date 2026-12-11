<script lang="ts">
  import { defaultValues, type Locale, type ParamValues, type StepModule } from '../steps/types';
  import { uiText } from './i18n.svelte';

  let { step, locale, values = $bindable() }: { step: StepModule; locale: Locale; values: ParamValues } = $props();
  const labels = $derived(step.texts[locale].params);
  // Contrôle principal en premier.
  const ordered = $derived([...step.params].sort((a, b) => Number(!!b.primary) - Number(!!a.primary)));

  /** Curseur log : position 0..1000 ↔ valeur. */
  const toPos = (v: number, min: number, max: number) => (1000 * Math.log(v / min)) / Math.log(max / min);
  const fromPos = (p: number, min: number, max: number) => Math.round(min * Math.pow(max / min, p / 1000));
</script>

<div class="controls">
  <h3>{uiText(locale, 'controls')}</h3>
  {#each ordered as p (p.id)}
    <label class:primary={p.primary}>
      <span class="name">{labels[p.id] ?? p.id}</span>
      {#if p.kind === 'range'}
        {#if p.scale === 'log'}
          <input type="range" min="0" max="1000" value={toPos(Number(values[p.id]), p.min, p.max)} oninput={(e) => (values[p.id] = fromPos(+e.currentTarget.value, p.min, p.max))} />
        {:else}
          <input type="range" min={p.min} max={p.max} step={p.step} bind:value={values[p.id]} />
        {/if}
        <output>{values[p.id]}</output>
      {:else if p.kind === 'toggle'}
        <input type="checkbox" checked={!!values[p.id]} onchange={(e) => (values[p.id] = e.currentTarget.checked)} />
      {:else}
        <select bind:value={values[p.id]}>
          {#each p.options as o (o)}<option value={o}>{o}</option>{/each}
        </select>
      {/if}
    </label>
  {/each}
  <div class="presets">
    {#if step.bookValues}
      <button class="reset" onclick={() => (values = defaultValues(step))}>{uiText(locale, 'defaults')}</button>
      <button class="reset" class:on={Object.entries(step.bookValues).every(([k, v]) => values[k] === v)} onclick={() => (values = { ...values, ...step.bookValues })}>{uiText(locale, 'reset')}</button>
    {:else}
      <button class="reset" onclick={() => (values = defaultValues(step))}>{uiText(locale, 'reset')}</button>
    {/if}
    {#each step.presets ?? [] as p (p.label)}
      <button class="reset" class:on={Object.entries(p.values).every(([k, v]) => values[k] === v)} onclick={() => (values = { ...values, ...p.values })}>{p.label}</button>
    {/each}
  </div>
</div>

<style>
  .controls { display: flex; flex-direction: column; gap: 10px; }
  h3 { margin: 0; font-size: 0.9rem; color: var(--text-dim); font-weight: 600; }
  label { display: grid; grid-template-columns: 9rem 1fr 3.5rem; align-items: center; gap: 8px; font-size: 0.85rem; }
  label.primary .name { color: var(--accent); font-weight: 600; }
  output { font-family: var(--font-mono); text-align: right; }
  input[type='range'] { width: 100%; accent-color: var(--accent); min-height: 32px; }
  .presets { display: flex; flex-wrap: wrap; gap: 6px; }
  .reset.on { border-color: var(--accent); color: var(--accent); }
  .reset { align-self: start; background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--radius); padding: 6px 10px; cursor: pointer; font-size: 0.8rem; }
  @media (max-width: 800px) {
    label { grid-template-columns: 1fr 3.5rem; }
    label .name { grid-column: 1 / -1; }
    input[type='range'] { min-height: 44px; }
  }
</style>
