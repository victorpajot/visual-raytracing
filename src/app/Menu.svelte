<script lang="ts">
  /** Menu déroulant de l'en-tête : un intitulé (« Chapitre », « Étape »), la valeur courante, et la liste au clic. */
  export type MenuItem = { id: string; label: string; hint?: string; disabled?: boolean; /** Un intertitre (le tome), pas un choix. */ heading?: boolean };
  let {
    kicker,
    label,
    items,
    current,
    onpick,
    align = 'left',
  }: { kicker: string; label: string; items: MenuItem[]; current: string; onpick: (id: string) => void; align?: 'left' | 'right' } = $props();
  let open = $state(false);
  let root: HTMLElement;
  $effect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (!root.contains(e.target as Node)) open = false;
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') open = false;
    };
    addEventListener('pointerdown', down);
    addEventListener('keydown', key);
    return () => {
      removeEventListener('pointerdown', down);
      removeEventListener('keydown', key);
    };
  });
</script>

<div class="menu" bind:this={root}>
  <button class="trigger" aria-haspopup="listbox" aria-expanded={open} onclick={() => (open = !open)}>
    <span class="kicker">{kicker}</span>
    <span class="label">{label}<span class="chev" aria-hidden="true">▾</span></span>
  </button>
  {#if open}
    <ul role="listbox" aria-label={kicker} class:right={align === 'right'}>
      {#each items as it (it.id)}
        {#if it.heading}<li class="heading" role="presentation">{it.label}</li>{:else}
        <li>
          <button role="option" aria-selected={it.id === current} class:current={it.id === current} disabled={it.disabled} onclick={() => { open = false; onpick(it.id); }}>
            {it.label}{#if it.hint}<em>{it.hint}</em>{/if}
          </button>
        </li>
        {/if}
      {/each}
    </ul>
  {/if}
</div>

<style>
  .menu { position: relative; min-width: 0; }
  .trigger { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; max-width: 100%; padding: 4px 8px; background: none; border: 1px solid transparent; border-radius: var(--radius); cursor: pointer; color: var(--text); text-align: left; font: inherit; }
  .trigger:hover, .trigger[aria-expanded='true'] { background: var(--cadre-2); border-color: var(--cadre-trait); }
  .kicker { font-size: 0.68rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--text-dim); }
  .label { display: block; max-width: 100%; font: 700 1.05rem/1.2 var(--font-display); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .chev { margin-left: 6px; color: var(--or); font-size: 0.8em; }
  ul { position: absolute; top: calc(100% + 4px); left: 0; z-index: 20; min-width: 260px; max-width: min(92vw, 360px); max-height: 70vh; overflow-y: auto; margin: 0; padding: 6px; list-style: none; background: var(--cadre); border: 1px solid var(--cadre-trait); border-radius: var(--radius); box-shadow: 0 12px 32px rgb(0 0 0 / 0.45); }
  ul.right { left: auto; right: 0; }
  li button { display: flex; justify-content: space-between; gap: 10px; width: 100%; padding: 9px 10px; background: none; border: none; border-radius: var(--radius); cursor: pointer; color: var(--text); text-align: left; font: inherit; font-size: 0.95rem; }
  li button:hover:not(:disabled) { background: var(--cadre-2); }
  li button.current { color: var(--accent); background: var(--cadre-2); }
  li button:disabled { color: var(--text-dim); opacity: 0.55; cursor: default; }
  .heading { padding: 10px 10px 4px; color: var(--or); font-size: 0.72rem; letter-spacing: 0.08em; text-transform: uppercase; }
  li em { color: var(--text-dim); font-style: normal; font-size: 0.8rem; white-space: nowrap; }
  @media (max-width: 800px) {
    .label { font-size: 0.95rem; }
    .trigger { padding: 3px 6px; }
  }
</style>
