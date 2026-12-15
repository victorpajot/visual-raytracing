<script lang="ts">
  import type { Locale } from '../../steps/types';
  import type { Inspection } from '../inspector';
  import type { PathVertex } from '../../engine/cpu/tracer';
  import { toByte } from '../../engine/output';
  import { uiText } from '../i18n.svelte';
  import Prose from '../Prose.svelte';

  let {
    inspection,
    displayed,
    locale,
    simple = false,
    oneRay = false,
    kinds = [],
  }: {
    inspection: Inspection;
    displayed: [number, number, number] | null;
    locale: Locale;
    /** Avant l'antialiasing (un sample, pas de rebond) : un rayon, un verdict, une couleur, sans le vocabulaire du path tracing. */
    simple?: boolean;
    /** Un seul rayon par sample (normales peintes, pas de rebond) : chaque ligne dit ce que le rayon a vu, sans compter les segments. */
    oneRay?: boolean;
    /** Nature de chaque objet de la scène : « touche la sphère », « touche le sol », sinon « touche un objet ». */
    kinds?: ('sphere' | 'ground')[];
  } = $props();
  const t = (k: Parameters<typeof uiText>[1]) => uiText(locale, k);
  const b8 = (x: number) => toByte(x, inspection.gamma);
  const css = (c: readonly number[]) => `rgb(${b8(c[0])} ${b8(c[1])} ${b8(c[2])})`;
  const bytes = (c: readonly number[]) => c.map(b8).join(', ');
  const mismatch = $derived(
    !!displayed && inspection.mean.some((c, n) => Math.abs(b8(c) - displayed![n]) > 1),
  );
  const eventLabel = (e: string) => t(`event_${e}` as Parameters<typeof uiText>[1]);
  // Mode simple : le dernier événement du seul rayon, dit avec les mots de la leçon.
  const spheres = $derived(kinds.filter((k) => k === 'sphere').length);
  const simpleLabel = (v: PathVertex) =>
    v.event === 'background' ? t('rayBackground') : kinds[v.hit?.primIndex ?? -1] === 'ground' ? t('rayHitsGround') : spheres === 1 ? t('rayHitsSphere') : t('rayHitsObject');
  const first = $derived(inspection.samples[0]);
  // À un rayon par sample : « voit la sphère / le sol / le fond ».
  const seesLabel = (v: PathVertex) =>
    v.hit === null ? t('seesBackground') : kinds[v.hit.primIndex] === 'ground' ? t('seesGround') : spheres === 1 ? t('seesSphere') : t('seesObject');
</script>

{#if simple && first}
  <div class="panel simple">
    <strong>{t('pixel')} ({inspection.pixel.i}, {inspection.pixel.j})</strong>
    <span class="verdict">
      <i style:background={css(first.color)}></i>
      {first.path.length ? simpleLabel(first.path[first.path.length - 1]) : t('noRay')} → <code>{bytes(first.color)}</code>
    </span>
  </div>
{:else}
<div class="panel">
  <header>
    <strong>{t('pixel')} ({inspection.pixel.i}, {inspection.pixel.j})</strong>
    <span>{inspection.samples.length} {inspection.samples.length > 1 ? t('samples') : 'sample'}{inspection.totalSamples > inspection.samples.length ? ` / ${inspection.totalSamples}` : ''}</span>
  </header>
  <div class="means">
    <span><i style:background={css(inspection.mean)}></i>{t('replayedMean')}{t('colon')} {bytes(inspection.mean)}</span>
    {#if displayed}<span><i style:background={`rgb(${displayed.join(' ')})`}></i>{t('displayed')}{t('colon')} {displayed.join(', ')}</span>{/if}
  </div>
  {#if mismatch}<p class="note"><Prose text={t('precisionNote')} inline /></p>{/if}
  <ol>
    {#each inspection.samples as s (s.index)}
      <li>
        <i style:background={css(s.color)}></i>
        <span class="idx">#{s.index}</span>
        {#if s.path.length && oneRay}
          <span class="ev wide">{seesLabel(s.path[s.path.length - 1])}</span>
        {:else if s.path.length}
          <span>{s.path.length} {s.path.length > 1 ? t('segments') : t('segment')}</span>
          <span class="ev">{eventLabel(s.path[s.path.length - 1].event)}</span>
        {:else}
          <span>—</span><span class="ev">{t('noRay')}</span>
        {/if}
        <span class="rgb">{bytes(s.color)}</span>
      </li>
    {/each}
  </ol>
</div>
{/if}

<style>
  .simple { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 6px 18px; font-size: 0.85rem; }
  .verdict code { font-family: var(--font-mono); color: var(--text-dim); }
  .panel { font-size: 0.78rem; display: flex; flex-direction: column; gap: 6px; max-height: 100%; }
  header { display: flex; justify-content: space-between; }
  .means { display: flex; flex-wrap: wrap; gap: 4px 16px; color: var(--text-dim); }
  .note { margin: 0; color: var(--text-dim); font-style: italic; }
  ol { list-style: none; margin: 0; padding: 0; overflow: auto; max-height: 9rem; font-family: var(--font-mono); }
  li { display: grid; grid-template-columns: 14px 3rem 6.5rem 1fr auto; gap: 6px; align-items: center; padding: 1px 0; }
  i { display: inline-block; width: 12px; height: 12px; border-radius: 3px; margin-right: 4px; vertical-align: -2px; border: 1px solid #0006; }
  .idx, .rgb { color: var(--text-dim); }
  .ev { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ev.wide { grid-column: 3 / 5; }
</style>
