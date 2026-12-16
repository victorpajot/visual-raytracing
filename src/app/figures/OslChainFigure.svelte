<script lang="ts">
  /**
   * La chaîne de Path-Tracer, reprise par ce moteur : en haut ce qui se fait une fois par scène, en bas ce qui
   * se fait à chaque impact de rayon. Seule la dernière case parle à l'intégrateur.
   */
  import type { Locale } from '../../steps/types';
  import { typoDeep } from '../typo';

  let { locale }: { locale: Locale } = $props();

  const L = {
    fr: {
      once: 'une fois par scène',
      hit: 'à chaque impact',
      boxes: [
        ['matte.osl, metal.osl…', 'la source du shader'],
        ['shader + paramètres', 'un par matériau (Cs, fuzz)'],
        ['ShaderGlobals', 'P, I, N, backfacing'],
        ['le shader s’exécute', 'il écrit Ci, un arbre'],
        ['choix d’un lobe', 'au prorata de son poids'],
        ['intégrateur', 'direction + atténuation'],
      ],
    },
    en: {
      once: 'once per scene',
      hit: 'at every hit',
      boxes: [
        ['matte.osl, metal.osl…', 'the shader source'],
        ['shader + parameters', 'one per material (Cs, fuzz)'],
        ['ShaderGlobals', 'P, I, N, backfacing'],
        ['the shader runs', 'it writes Ci, a tree'],
        ['pick one lobe', 'in proportion to its weight'],
        ['integrator', 'direction + attenuation'],
      ],
    },
  };
  const tx = $derived(typoDeep(L[locale]));
  const W = 190, H = 60, C = [110, 320, 530], R = [62, 182];
  const at = (k: number) => ({ x: C[k % 3], y: R[Math.floor(k / 3)] });
  // Téléphone : la même chaîne en une colonne, pour que les textes restent lisibles.
  const VW = 260, VH = 54, VX = 150;
  const vy = (k: number) => 58 + k * 72 + (k >= 3 ? 34 : 0);
</script>

<figure class="chain">
  <svg viewBox="0 0 640 240" role="img" aria-label={tx.boxes.map((b) => b[0]).join(' → ')}>
    <defs>
      <marker id="osl-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0 0L10 5L0 10z" fill="var(--pale)" />
      </marker>
    </defs>
    <text class="row" x="8" y="22">{tx.once}</text>
    <text class="row" x="8" y="142">{tx.hit}</text>
    <g fill="none" stroke="var(--pale)" stroke-width="1.25">
      <path d="M{C[0] + W / 2} {R[0]}H{C[1] - W / 2}" marker-end="url(#osl-arrow)" />
      <path d="M{C[1] + W / 2} {R[0]}H{C[2] - W / 2}" marker-end="url(#osl-arrow)" />
      <path d="M{C[2]} {R[0] + H / 2}V122H{C[0]}V{R[1] - H / 2}" marker-end="url(#osl-arrow)" />
      <path d="M{C[0] + W / 2} {R[1]}H{C[1] - W / 2}" marker-end="url(#osl-arrow)" />
      <path d="M{C[1] + W / 2} {R[1]}H{C[2] - W / 2}" marker-end="url(#osl-arrow)" />
    </g>
    {#each tx.boxes as b, k (k)}
      {@const p = at(k)}
      <g class:last={k === 5}>
        <rect x={p.x - W / 2} y={p.y - H / 2} width={W} height={H} rx="8" />
        <text class="name" x={p.x} y={p.y - 5}>{b[0]}</text>
        <text class="sub" x={p.x} y={p.y + 15}>{b[1]}</text>
      </g>
    {/each}
  </svg>
  <svg class="tall" viewBox="0 0 300 {vy(5) + VH / 2 + 4}" role="img" aria-label={tx.boxes.map((b) => b[0]).join(' → ')}>
    <defs>
      <marker id="osl-arrow-v" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0 0L10 5L0 10z" fill="var(--pale)" />
      </marker>
    </defs>
    <text class="row" x={VX - VW / 2} y="18">{tx.once}</text>
    <text class="row" x={VX - VW / 2} y={vy(3) - VH / 2 - 14}>{tx.hit}</text>
    <g fill="none" stroke="var(--pale)" stroke-width="1.25">
      {#each [0, 1, 2, 3, 4] as k (k)}
        <path d="M{VX} {vy(k) + VH / 2}V{vy(k + 1) - VH / 2}" marker-end="url(#osl-arrow-v)" />
      {/each}
    </g>
    {#each tx.boxes as b, k (k)}
      <g class:last={k === 5}>
        <rect x={VX - VW / 2} y={vy(k) - VH / 2} width={VW} height={VH} rx="8" />
        <text class="name" x={VX} y={vy(k) - 4}>{b[0]}</text>
        <text class="sub" x={VX} y={vy(k) + 15}>{b[1]}</text>
      </g>
    {/each}
  </svg>
</figure>

<style>
  .chain { margin: 0; }
  svg { width: 100%; height: auto; display: block; }
  .tall { display: none; max-width: 420px; margin: 0 auto; }
  @media (max-width: 600px) {
    svg { display: none; }
    .tall { display: block; }
  }
  rect { fill: var(--surface); stroke: var(--border); stroke-width: 1.25; }
  .last rect { fill: color-mix(in srgb, var(--or) 12%, var(--surface)); stroke: var(--or); stroke-width: 2; }
  .row { fill: var(--pale); font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; }
  .name { fill: var(--text); font: 600 13px var(--font-mono); text-anchor: middle; }
  .sub { fill: var(--sourd); font-size: 11.5px; text-anchor: middle; }
</style>
