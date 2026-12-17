<script lang="ts" module>
  /** Une boîte du schéma : un titre (mono), une ligne d'explication, une teinte. Jetons de couleur autorisés. */
  export interface FlowNode {
    title: string;
    sub?: string;
    tone?: 'or' | 'ciel' | 'rouge' | 'rose' | 'turquoise' | 'pale';
  }
  export interface FlowPhase {
    /** Le moment de la phase (« une fois, au chargement »), en petites capitales au-dessus. */
    label?: string;
    nodes: FlowNode[];
  }
  export interface Flow {
    phases: FlowPhase[];
    /** L'éventail final : la liste des destinations (moteurs, langages). */
    fan?: { label?: string; chips: string[] };
    /** Une remarque chiffrée sous le schéma (« ≈ 25 % plus rapide… »). */
    badge?: string;
    caption?: string;
  }
</script>

<script lang="ts">
  /**
   * Un schéma en chaîne : des boîtes reliées par des flèches, regroupées en phases, et un éventail final.
   * En ligne sur desktop, en colonne sur téléphone (flèches vers le bas). Leçon bonus OSL, onglet Idée.
   */
  import Prose from '../Prose.svelte';
  import { plainText } from '../proseText';

  let { flow }: { flow: Flow } = $props();
</script>

<figure class="flow" aria-label={flow.caption ? plainText(flow.caption) : undefined}>
  {#each flow.phases as ph, p (p)}
    <div class="phase">
      {#if ph.label}<p class="plabel"><Prose text={ph.label} inline /></p>{/if}
      <div class="row">
        {#each ph.nodes as nd, k (k)}
          {#if k > 0}<span class="arrow" aria-hidden="true"></span>{/if}
          <div class="node {nd.tone ?? 'pale'}">
            <span class="t"><Prose text={nd.title} inline /></span>
            {#if nd.sub}<span class="s"><Prose text={nd.sub} inline /></span>{/if}
          </div>
        {/each}
      </div>
    </div>
  {/each}
  {#if flow.fan}
    <div class="phase">
      {#if flow.fan.label}<p class="plabel"><Prose text={flow.fan.label} inline /></p>{/if}
      <div class="chips">
        {#each flow.fan.chips as c (c)}<span class="chip"><Prose text={c} inline /></span>{/each}
      </div>
    </div>
  {/if}
  {#if flow.badge}<p class="badge"><Prose text={flow.badge} inline /></p>{/if}
  {#if flow.caption}<figcaption><Prose text={flow.caption} inline /></figcaption>{/if}
</figure>

<style>
  .flow { margin: 0; display: flex; flex-direction: column; gap: 12px; max-width: 72ch; }
  .phase { display: flex; flex-direction: column; gap: 6px; }
  .plabel { margin: 0; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.07em; color: var(--pale); }
  .row { display: flex; align-items: stretch; gap: 6px; flex-wrap: wrap; }
  .arrow { align-self: center; width: 22px; height: 2px; background: var(--pale); position: relative; flex: none; }
  .arrow::after { content: ''; position: absolute; right: -1px; top: -4px; border: 5px solid transparent; border-left: 7px solid var(--pale); border-right: none; }
  .node { flex: 1 1 0; min-width: 120px; display: flex; flex-direction: column; gap: 3px; padding: 9px 12px; border-radius: 8px; border: 1px solid color-mix(in srgb, var(--c) 55%, transparent); background: color-mix(in srgb, var(--c) 8%, var(--surface)); }
  .node.or { --c: var(--or); }
  .node.ciel { --c: var(--ciel); }
  .node.rouge { --c: var(--rouge); }
  .node.rose { --c: var(--rose); }
  .node.turquoise { --c: var(--turquoise); }
  .node.pale { --c: var(--pale); }
  .t { font: 600 0.86rem/1.3 var(--font-mono); color: var(--text); }
  .s { font-size: 0.8rem; line-height: 1.35; color: var(--sourd); overflow-wrap: anywhere; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { padding: 5px 12px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface-2); font-size: 0.85rem; color: var(--text); }
  .badge { margin: 0; align-self: flex-start; padding: 6px 12px; border-radius: 8px; border: 1px solid color-mix(in srgb, var(--or) 60%, transparent); color: var(--or); font-size: 0.88rem; }
  figcaption { color: var(--text-dim); font-size: 0.85rem; }
  .flow :global(p) { margin: 0; }
  @media (max-width: 600px) {
    .row { flex-direction: column; }
    .node { min-width: 0; }
    .arrow { width: 2px; height: 16px; margin-left: 24px; align-self: flex-start; }
    .arrow::after { right: auto; left: -4px; top: auto; bottom: -1px; border: 5px solid transparent; border-top: 7px solid var(--pale); border-bottom: none; }
  }
</style>
