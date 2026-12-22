<script lang="ts">
  /**
   * Étape 8, idée 3 : la formule du reflet, dessinée. Le {{rouge:rayon}} arrivé en {{rose:P}} est reposé
   * en {{rose:P}} (en pointillé), puis on lui retire deux fois sa part le long de la {{turquoise:normale}} :
   * le bout glisse jusqu'au reflet. Le curseur fait varier l'angle d'arrivée ; les nombres sont ceux de
   * `reflect` du moteur (engine/vec3.ts), pour une direction d'arrivée de longueur 1.
   */
  import { plainText } from '../proseText';
  import { typoDeep } from '../typo';
  import Prose from '../Prose.svelte';
  import Tspans from './Tspans.svelte';
  import type { Locale } from '../../steps/types';
  import { Vec3, dot, reflect } from '../../engine/vec3';
  import { n as num } from './rayPixel';

  let { locale }: { locale: Locale } = $props();

  const L = {
    fr: {
      angle: "angle d'incidence",
      ray: '{{rouge:direction}}',
      normal: '{{turquoise:n}}',
      point: '{{rose:P}}',
      refl: 'reflect',
      slide: 'le bout glisse',
      surface: 'surface',
      readout: (d: Vec3, dn: number) => `direction = [${num(d.x)}, ${num(d.y)}, 0] · direction · n = ${num(dn)}`,
      readout2: (r: Vec3) => `reflect = [${num(r.x)}, ${num(r.y)}, 0]`,
      readout3: (d: Vec3, r: Vec3) => `− 2 · (direction · n) · n = [${num(r.x - d.x)}, ${num(r.y - d.y)}, 0]`,
      caption:
        "La même {{rouge:direction}}, reposée en {{rose:P}} : en lui retirant deux fois sa part le long de la {{turquoise:normale}}, son bout remonte de l'autre côté de la surface. La part le long de la surface, elle, n'a pas bougé.",
    },
    en: {
      angle: 'angle of incidence',
      ray: '{{rouge:direction}}',
      normal: '{{turquoise:n}}',
      point: '{{rose:P}}',
      refl: 'reflect',
      slide: 'the tip slides',
      surface: 'surface',
      readout: (d: Vec3, dn: number) => `direction = [${num(d.x)}, ${num(d.y)}, 0] · direction · n = ${num(dn)}`,
      readout2: (r: Vec3) => `reflect = [${num(r.x)}, ${num(r.y)}, 0]`,
      readout3: (d: Vec3, r: Vec3) => `− 2 · (direction · n) · n = [${num(r.x - d.x)}, ${num(r.y - d.y)}, 0]`,
      caption:
        'The same {{rouge:direction}}, placed back at {{rose:P}}: subtracting twice its part along the {{turquoise:normal}} brings its tip up on the other side of the surface. The part along the surface has not moved.',
    },
  };
  const tx = $derived(typoDeep(L[locale]));

  let angle = $state(35);
  const normal = new Vec3(0, 1, 0);
  const rad = $derived((angle * Math.PI) / 180);
  /** La direction d'arrivée, de longueur 1 : les nombres du relevé se lisent sans échelle. */
  const dirIn = $derived(new Vec3(Math.sin(rad), -Math.cos(rad), 0));
  const dn = $derived(dot(dirIn, normal));
  const refl = $derived(reflect(dirIn, normal));

  // Le repère du dessin : P au milieu, 1 unité = R pixels.
  const PX = 320, PY = 150, R = 110;
  const at = (v: Vec3, k = 1) => ({ x: PX + R * v.x * k, y: PY - R * v.y * k });
  const tip = $derived(at(dirIn));
  const top = $derived(at(refl));
  const nEnd = $derived(at(normal, 0.9));
  const inFrom = $derived({ x: PX - 1.35 * R * dirIn.x, y: PY + 1.35 * R * dirIn.y });
  const uid = 'mir';
</script>

<figure>
  <svg viewBox="0 0 640 300" role="img" aria-label={plainText(tx.caption)}>
    <defs>
      <marker id="{uid}-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--rouge)" /></marker>
      <marker id="{uid}-turq" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--turquoise)" /></marker>
      <marker id="{uid}-or" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--orange)" /></marker>
      <marker id="{uid}-pale" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--pale)" /></marker>
    </defs>

    <rect class="matter" x="40" y={PY} width="560" height={300 - PY} />
    <line class="surface" x1="40" y1={PY} x2="600" y2={PY} />
    <text class="dim" x="46" y={PY + 18}>{tx.surface}</text>

    <!-- Le rayon qui arrive, puis la même direction reposée en P (pointillé). -->
    <line class="in" x1={inFrom.x} y1={inFrom.y} x2={PX} y2={PY} marker-end="url(#{uid}-red)" />
    <line class="ghost" x1={PX} y1={PY} x2={tip.x} y2={tip.y} marker-end="url(#{uid}-pale)" />
    <text class="code pale" x={tip.x + 8} y={tip.y + 14}><Tspans text={tx.ray} /></text>

    <!-- Deux fois la part le long de la normale, retirée : le bout remonte. -->
    <line class="along" x1={tip.x} y1={tip.y} x2={top.x} y2={top.y} marker-end="url(#{uid}-pale)" />
    <path class="slide" d="M {tip.x},{tip.y} Q {tip.x + 46},{(tip.y + top.y) / 2} {top.x},{top.y}" />
    <text class="dim small" x={tip.x + 52} y={(tip.y + top.y) / 2 + 16}>{tx.slide}</text>

    <!-- Le reflet, résultat de la ligne. -->
    <line class="out" x1={PX} y1={PY} x2={top.x} y2={top.y} marker-end="url(#{uid}-or)" />
    <text class="code or" x={top.x + 8} y={top.y - 8}>{tx.refl}</text>

    <line class="normal" x1={PX} y1={PY} x2={nEnd.x} y2={nEnd.y} marker-end="url(#{uid}-turq)" />
    <text class="code" x={PX - 10} y={PY - 92} text-anchor="end"><Tspans text={tx.normal} /></text>

    <circle class="p" cx={PX} cy={PY} r="6" />
    <text class="code" x={PX - 12} y={PY + 20} text-anchor="end"><Tspans text={tx.point} /></text>

    <text class="code small" x="12" y="260">{tx.readout(dirIn, dn)}</text>
    <text class="code small pale" x="12" y="276">{tx.readout3(dirIn, refl)}</text>
    <text class="code small or" x="12" y="292">{tx.readout2(refl)}</text>
  </svg>
  <div class="controls">
    <label class="slider">
      <span class="lbl">{tx.angle}</span>
      <input type="range" min="0" max="80" step="1" bind:value={angle} aria-label={tx.angle} />
      <span class="code">{angle}°</span>
    </label>
  </div>
  <figcaption><Prose text={tx.caption} inline /></figcaption>
</figure>

<style>
  figure { margin: 0; max-width: 72ch; }
  svg { width: 100%; max-width: 640px; height: auto; display: block; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; user-select: none; }
  .matter { fill: color-mix(in srgb, var(--texte) 10%, transparent); }
  .surface { stroke: var(--texte); stroke-width: 2; }
  .in { stroke: var(--rouge); stroke-width: 3; }
  .ghost { stroke: var(--pale); stroke-width: 2; stroke-dasharray: 5 4; }
  .along { stroke: var(--pale); stroke-width: 2.5; }
  .slide { fill: none; stroke: var(--sourd); stroke-width: 1.2; stroke-dasharray: 3 4; }
  .out { stroke: var(--orange); stroke-width: 3.5; }
  .normal { stroke: var(--turquoise); stroke-width: 3; }
  .p { fill: var(--rose); stroke: var(--encre); stroke-width: 1.5; }
  text { font-family: var(--font); font-size: 12px; fill: var(--texte); }
  .code { font-family: var(--font-mono); font-size: 12px; font-weight: 600; }
  .code.pale { fill: var(--pale); }
  .code.or { fill: var(--orange); }
  .code.small, .small { font-weight: 500; font-size: 11px; fill: var(--sourd); }
  .code.small.or { fill: var(--orange); }
  .code.small.pale { fill: var(--pale); }
  .dim { fill: var(--sourd); }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 8px; }
  .slider { display: flex; align-items: center; gap: 8px; flex: 1 1 100%; }
  .slider input { flex: 1; min-width: 120px; accent-color: var(--rouge); }
  .slider .code { min-width: 3ch; font-size: 0.85rem; }
  .lbl { color: var(--text-dim); font-size: 0.9rem; }
  figcaption { margin-top: 6px; color: var(--text-dim); font-size: 0.85rem; }
  @media (max-width: 800px) {
    text { font-size: 15px; }
    .code { font-size: 14px; }
    .code.small, .small { font-size: 12.5px; }
  }
</style>
