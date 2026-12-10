<script lang="ts">
  import type { Locale, StepModule } from '../steps/types';
  import { uiText } from './i18n.svelte';

  let { step, locale }: { step: StepModule; locale: Locale } = $props();
  const tx = $derived(step.texts[locale]);
  const bookUrl = $derived(
    `https://raytracing.github.io/books/RayTracingInOneWeekend.html${step.book.anchor ? '#' + step.book.anchor : ''}`,
  );
</script>

<div class="explain">
  <h2>{tx.title}</h2>
  <p>{tx.summary}</p>
  {#if tx.bridge}
    <p class="bridge"><strong>{uiText(locale, 'bridge')}{uiText(locale, 'colon')}</strong> {tx.bridge}</p>
  {/if}
  {#if tx.formula}
    <details><summary>{uiText(locale, 'formula')}</summary><pre>{tx.formula}</pre></details>
  {/if}
  <p class="book">
    {uiText(locale, 'book')}{uiText(locale, 'colon')} <a href={bookUrl} target="_blank" rel="noopener">{uiText(locale, 'chapter')} {step.book.chapter}</a>
    (v{step.book.version})
  </p>
</div>

<style>
  h2 { margin: 0 0 8px; font-size: 1.1rem; }
  p { margin: 0 0 8px; line-height: 1.45; font-size: 0.92rem; }
  .bridge, .book { color: var(--text-dim); font-size: 0.85rem; }
  details { margin: 8px 0; }
  pre { font-family: var(--font-mono); background: var(--bg); padding: 8px; border-radius: 6px; overflow: auto; }
</style>
