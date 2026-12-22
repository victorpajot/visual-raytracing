<script lang="ts">
  /**
   * Étape 14, en deux dimensions :
   *  - box : un groupe de disques dans une seule boîte ; le rayon la rate, et rien d'autre n'est testé ;
   *  - tree : l'arbre du livre (axe le plus long, tri, moitié-moitié) et ce que le rayon en visite.
   */
  import type { Locale } from '../../steps/types';
  import { buildBvh, hitBox, type Aabb } from '../../engine/bvh';
  import { Vec3 } from '../../engine/vec3';
  import { typoDeep } from '../typo';
  import Sketch from './Sketch.svelte';

  let { locale, mode }: { locale: Locale; mode: 'box' | 'tree' } = $props();
  const L = {
    fr: {
      angle: 'direction du rayon', boxes: 'boîtes testées', discs: 'objets testés', of: 'sur',
      box: "Tant que le {{rouge:rayon}} passe à côté de la boîte, un seul test suffit. S'il la touche, il faut tester ce qu'elle contient.",
      tree: "En bleu, les boîtes que le {{rouge:rayon}} traverse ; en pointillé, celles qu'il teste et rate, avec tout ce qu'elles contiennent. Les objets clairs sont les seuls comparés au rayon.",
    },
    en: {
      angle: 'direction of the ray', boxes: 'boxes tested', discs: 'objects tested', of: 'of',
      box: 'As long as the {{rouge:ray}} passes beside the box, a single test is enough. If it hits the box, what is inside has to be tested.',
      tree: 'In blue, the boxes the {{rouge:ray}} goes through; dashed, those it tests and misses, along with everything they contain. The light objects are the only ones compared with the ray.',
    },
  };
  const tx = $derived(locale === 'fr' ? typoDeep(L.fr) : L.en);

  type Disc = { x: number; y: number; r: number };
  const GROUP: Disc[] = [[390, 70, 16], [440, 60, 12], [500, 78, 18], [410, 118, 14], [462, 108, 17], [540, 122, 14], [392, 168, 17], [446, 160, 13], [496, 156, 15], [548, 176, 12]].map(([x, y, r]) => ({ x, y, r }));
  const FIELD: Disc[] = [[170, 48], [214, 110], [160, 176], [236, 222], [262, 62], [300, 150], [286, 214], [334, 40], [352, 104], [372, 186], [404, 60], [424, 138], [440, 220], [470, 88], [488, 170], [520, 38], [540, 126], [552, 212], [588, 74], [600, 168]].map(([x, y], k) => ({ x, y, r: 9 + ((k * 7) % 6) }));
  // svelte-ignore state_referenced_locally
  const discs = mode === 'box' ? GROUP : FIELD;
  const boxes: Aabb[] = discs.map((d) => ({ min: new Vec3(d.x - d.r, d.y - d.r, -1), max: new Vec3(d.x + d.r, d.y + d.r, 1) }));
  // Une seule boîte pour le premier schéma : la racine de l'arbre, avec tous les disques dedans.
  const tree = buildBvh(boxes);
  // svelte-ignore state_referenced_locally
  const nodes = mode === 'box' ? [{ ...tree[0], skip: 1, objects: discs.map((_, k) => k) }] : tree;

  const EYE = { x: 40, y: 130 };
  // svelte-ignore state_referenced_locally
  let angle = $state(mode === 'box' ? 24 : 9);
  const dir = $derived(new Vec3(Math.cos((angle * Math.PI) / 180), -Math.sin((angle * Math.PI) / 180), 0));
  /** Le parcours du moteur, avec la trace de ce qu'il visite. */
  const visit = $derived.by(() => {
    const o = new Vec3(EYE.x, EYE.y, 0);
    let t = 1000, hit = -1;
    const seen: { k: number; ok: boolean }[] = [], tested = new Set<number>();
    for (let k = 0; k < nodes.length; ) {
      const node = nodes[k], ok = hitBox(node.box, o, dir, 0, t);
      seen.push({ k, ok });
      if (!ok) { k = node.skip; continue; }
      for (const i of node.objects ?? []) {
        tested.add(i);
        const d = discs[i], ox = d.x - o.x, oy = d.y - o.y;
        const h = ox * dir.x + oy * dir.y, disc = h * h - (ox * ox + oy * oy - d.r * d.r);
        if (disc >= 0 && h - Math.sqrt(disc) < t && h > 0) { t = h - Math.sqrt(disc); hit = i; }
      }
      k++;
    }
    return { t, hit, seen, tested };
  });
</script>

<Sketch height={284} caption={mode === 'box' ? tx.box : tx.tree}>
  {#each visit.seen as { k, ok } (k)}
    {@const b = nodes[k].box}
    {@const m = Math.max(1, 7 - nodes[k].depth * 1.6)}
    <rect class={ok ? 'ciel' : 'dim dash thin'} class:soft={ok && nodes[k].objects} x={b.min.x - m} y={b.min.y - m} width={b.max.x - b.min.x + 2 * m} height={b.max.y - b.min.y + 2 * m} />
  {/each}
  {#each discs as d, i (i)}
    <circle class={visit.hit === i ? 'rose fill' : 'texte soft'} class:ghost={!visit.tested.has(i)} cx={d.x} cy={d.y} r={d.r} />
  {/each}
  <line class="rouge thick" x1={EYE.x} y1={EYE.y} x2={EYE.x + dir.x * Math.min(visit.t, 720)} y2={EYE.y + dir.y * Math.min(visit.t, 720)} />
  <circle class="or fill" cx={EYE.x} cy={EYE.y} r="6" />
  <text class="code" x="14" y="272">{tx.boxes}{locale === 'fr' ? ' :' : ':'} {visit.seen.length} · {tx.discs}{locale === 'fr' ? ' :' : ':'} {visit.tested.size} {tx.of} {discs.length}</text>
  {#snippet controls()}
    <label><span class="lbl">{tx.angle}</span><input type="range" min="-26" max="26" step="0.5" bind:value={angle} aria-label={tx.angle} /></label>
  {/snippet}
</Sketch>
