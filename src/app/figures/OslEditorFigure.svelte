<script lang="ts">
  /**
   * L'éditeur OSL : la source est lue à chaque frappe par le lecteur du moteur (src/engine/osl/), les erreurs
   * s'affichent avec leur ligne et leur colonne, les paramètres deviennent des réglages (bornes et aide tirées
   * des métadonnées), et l'image est rendue par le moteur de l'app avec ce shader, une fois la frappe posée.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';
  import { compileOsl, OslError, type OslShader } from '../../engine/osl/compile';
  import { RTWEEKEND_H } from '../../engine/shaders';
  import type { Vec3Tuple } from '../../engine/scene';
  import { EDITOR_PRESETS, previewScene } from './osl';
  import ShaderPreview from './ShaderPreview.svelte';

  let { locale }: { locale: Locale } = $props();

  const L = {
    fr: {
      label: 'Source OSL du shader',
      reset: 'Rétablir',
      ok: 'lu',
      params: (n: number) => (n === 0 ? 'aucun paramètre' : n === 1 ? '1 paramètre' : `${n} paramètres`),
      table: 'ne lit que ses paramètres : le GPU reçoit une table de lobes',
      backfacing: 'lit backfacing() : une table vue de face, une vue de dos',
      varying: 'lit P, I ou N : exécuté à chaque impact, traduit en WGSL sur le GPU',
      line: 'ligne',
      col: 'colonne',
      waiting: 'rendu…',
      render: 'rendu par le moteur de l’app avec ce shader',
      header: 'déclare les closures du livre',
      stale: 'l’image montre le dernier shader lu sans erreur',
    },
    en: {
      label: 'OSL source of the shader',
      reset: 'Reset',
      ok: 'read',
      params: (n: number) => (n === 0 ? 'no parameter' : n === 1 ? '1 parameter' : `${n} parameters`),
      table: 'only reads its parameters: the GPU gets a table of lobes',
      backfacing: 'reads backfacing(): one table seen from the front, one from the back',
      varying: 'reads P, I or N: run at every hit, translated to WGSL on the GPU',
      line: 'line',
      col: 'column',
      waiting: 'rendering…',
      render: 'rendered by the app’s engine with this shader',
      header: 'declares the book’s closures',
      stale: 'the image shows the last shader read without errors',
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  let picked = $state(1);
  let source = $state(EDITOR_PRESETS[1].source);
  let values: Record<string, number | Vec3Tuple> = $state({ ...EDITOR_PRESETS[1].params });

  function pick(k: number) {
    picked = k;
    source = EDITOR_PRESETS[k].source;
    values = { ...EDITOR_PRESETS[k].params };
  }

  /** La lecture de la source : le shader, ou l'erreur avec sa position. */
  const read = $derived.by((): { shader: OslShader; error: null } | { shader: null; error: OslError | Error } => {
    try {
      return { shader: compileOsl(source), error: null };
    } catch (e) {
      return { shader: null, error: e instanceof Error ? e : new Error(String(e)) };
    }
  });

  // Le dernier shader lu sans erreur : c'est lui que l'image montre pendant qu'on tape.
  let good: OslShader | null = $state(null);
  $effect(() => {
    if (read.shader) good = read.shader;
  });

  /** La valeur d'un paramètre : celle réglée si elle a encore le bon type, sinon le défaut du shader. */
  const valueOf = (s: OslShader, id: string): number | Vec3Tuple => {
    const p = s.params.find((q) => q.id === id)!;
    const v = values[id];
    if (p.type === 'float' && typeof v === 'number') return v;
    if (p.type === 'color' && Array.isArray(v)) return v;
    return p.default;
  };

  // L'image attend que la frappe se pose (300 ms) : chaque source lue relance un rendu.
  interface Shown {
    source: string;
    params: Record<string, number | Vec3Tuple>;
  }
  let shown = $state<Shown | null>(null);
  let first = true;
  $effect(() => {
    const s = good;
    if (!s) return;
    const params = Object.fromEntries(s.params.map((p) => [p.id, valueOf(s, p.id)]));
    const next = { source: s.osl, params };
    const id = setTimeout(() => (shown = next), first ? 0 : 300);
    first = false;
    return () => clearTimeout(id);
  });
  const scene = $derived(shown ? previewScene({ type: 'shader', shader: 'edited', osl: shown.source, params: shown.params }, 240, 32) : null);

  const lines = $derived(source.split('\n').length);
  // Le champ prend la largeur de la plus longue ligne : le cadre défile alors en entier (numéros compris).
  const cols = $derived(Math.max(...source.split('\n').map((l) => l.replace(/\t/g, '    ').length)) + 2);
  const errorPos = $derived(read.error instanceof OslError ? read.error.pos : null);
  const errorText = $derived(read.error ? read.error.message.replace(/^\d+:\d+ : /, '') : '');

  const kind = $derived(read.shader ? (read.shader.varying ? tx.varying : read.shader.uniform ? tx.table : tx.backfacing) : '');

  // Réglages : un nombre = un curseur entre min et max ; une couleur = un nuancier (valeurs 0..1 telles quelles).
  const hex = (c: Vec3Tuple) => '#' + c.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, '0')).join('');
  const fromHex = (h: string): Vec3Tuple => [1, 3, 5].map((k) => Math.round((parseInt(h.slice(k, k + 2), 16) / 255) * 1000) / 1000) as Vec3Tuple;
  const fmt = (x: number) => x.toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-US', { maximumFractionDigits: 2 });

  // Tab insère deux espaces au lieu de quitter le champ (Échap puis Tab pour en sortir).
  function onKey(ev: KeyboardEvent) {
    if (ev.key !== 'Tab' || ev.shiftKey) return;
    const el = ev.currentTarget as HTMLTextAreaElement;
    ev.preventDefault();
    const { selectionStart: a, selectionEnd: b } = el;
    source = source.slice(0, a) + '    ' + source.slice(b);
    requestAnimationFrame(() => el.setSelectionRange(a + 4, a + 4));
  }
</script>

<figure class="editor">
  <div class="picker" role="tablist">
    {#each EDITOR_PRESETS as p, k (p.name)}
      <button role="tab" aria-selected={k === picked} class:on={k === picked} onclick={() => pick(k)}>{p.name}.osl</button>
    {/each}
    <button class="reset" onclick={() => pick(picked)} disabled={source === EDITOR_PRESETS[picked].source}>{tx.reset}</button>
  </div>
  <div class="pair">
    <div class="code">
      <div class="area" class:bad={!!read.error}>
        <div class="gutter" aria-hidden="true">
          {#each { length: lines } as _, k (k)}
            <span class:err={errorPos?.line === k + 1}>{k + 1}</span>
          {/each}
        </div>
        <textarea
          aria-label={tx.label}
          spellcheck="false"
          autocomplete="off"
          autocapitalize="off"
          wrap="off"
          rows={lines}
          style:width="{cols}ch"
          bind:value={source}
          onkeydown={onKey}
        ></textarea>
      </div>
      <p class="status" class:bad={!!read.error} role="status">
        {#if read.shader}
          <span class="mark">✓</span> {tx.ok} · {tx.params(read.shader.params.length)} · {kind}
        {:else if errorPos}
          <span class="mark">✗</span> {tx.line} {errorPos.line}, {tx.col} {errorPos.col} : {errorText}
        {:else}
          <span class="mark">✗</span> {errorText}
        {/if}
      </p>
      {#if source.includes('#include')}
        <p class="file">rtweekend.h · {tx.header}</p>
        <pre class="header"><code>{RTWEEKEND_H}</code></pre>
      {/if}
    </div>
    <div class="side">
      {#if scene}
        <ShaderPreview {scene} alt={`${good?.name ?? ''}.osl`} waiting={tx.waiting} />
      {/if}
      <p class="file">{read.error && good ? tx.stale : tx.render}</p>
      {#if good}
        <div class="params">
          {#each good.params as p (p.id + p.type)}
            {@const v = valueOf(good, p.id)}
            <label class="param" title={p.help}>
              <code>{p.id}</code>
              {#if p.type === 'color'}
                <input type="color" value={hex(v as Vec3Tuple)} oninput={(e) => (values[p.id] = fromHex((e.currentTarget as HTMLInputElement).value))} />
                <span class="val">{(v as Vec3Tuple).map(fmt).join(' · ')}</span>
              {:else}
                <input
                  type="range"
                  min={p.min}
                  max={p.max}
                  step={(p.max - p.min) / 100}
                  value={v as number}
                  oninput={(e) => (values[p.id] = Number((e.currentTarget as HTMLInputElement).value))}
                />
                <span class="val">{fmt(v as number)}</span>
              {/if}
            </label>
          {/each}
        </div>
      {/if}
    </div>
  </div>
</figure>

<style>
  .editor { margin: 0; display: flex; flex-direction: column; gap: 10px; }
  .picker { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
  .picker button { font: 600 0.85rem var(--font-mono); padding: 5px 12px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--sourd); cursor: pointer; }
  .picker button.on { border-color: var(--or); color: var(--or); }
  .picker .reset { margin-left: auto; font-family: inherit; font-weight: 600; }
  .picker .reset:disabled { opacity: 0.4; cursor: default; }
  .pair { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 14px; align-items: start; }
  .area { display: flex; background: var(--surface-2); border-radius: 6px; border: 1px solid transparent; overflow-x: auto; font: 0.82rem/1.5 var(--font-mono); }
  .area:focus-within { border-color: color-mix(in srgb, var(--or) 60%, transparent); }
  .area.bad { border-color: color-mix(in srgb, var(--rouge) 60%, transparent); }
  .gutter { display: flex; flex-direction: column; padding: 12px 8px 12px 10px; color: var(--pale); text-align: right; user-select: none; min-width: 2.2em; }
  .gutter .err { color: var(--rouge); font-weight: 700; }
  textarea { flex: 1 0 auto; min-width: 0; resize: none; box-sizing: content-box; border: none; outline: none; background: transparent; color: var(--text); font: inherit; padding: 12px 14px 12px 4px; white-space: pre; overflow: hidden; tab-size: 4; }
  .status { margin: 8px 0 0; font-size: 0.82rem; color: var(--sourd); }
  .status .mark { color: var(--vert); font-weight: 700; }
  .status.bad { color: var(--text); }
  .status.bad .mark { color: var(--rouge); }
  pre.header { margin: 6px 0 0; padding: 12px 14px; background: var(--surface-2); border-radius: 6px; overflow-x: auto; font: 0.76rem/1.5 var(--font-mono); color: var(--sourd); }
  .file { margin: 8px 0 0; font-size: 0.78rem; color: var(--pale); }
  .params { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
  .param { display: grid; grid-template-columns: 7em 1fr auto; gap: 10px; align-items: center; font-size: 0.85rem; }
  .param code { font-family: var(--font-mono); color: var(--ciel); overflow: hidden; text-overflow: ellipsis; }
  .param input[type='range'] { width: 100%; accent-color: var(--or); }
  .param input[type='color'] { width: 100%; height: 26px; padding: 0; border: 1px solid var(--border); border-radius: 4px; background: none; }
  .val { font: 0.78rem var(--font-mono); color: var(--sourd); min-width: 4.5em; text-align: right; }
  .code, .side { min-width: 0; }
  @media (max-width: 800px) {
    .pair { display: flex; flex-direction: column; align-items: stretch; }
    .side { order: -1; }
    /* 16 px : en dessous, Safari zoome la page quand on touche le champ. */
    .area { font-size: 16px; }
  }
</style>
