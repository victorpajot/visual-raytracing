<script lang="ts">
  /**
   * Étape 18, les quatre idées, toutes rendues ou rejouées par le moteur :
   *  - emit : la même scène éclairée par le ciel, sans aucune lumière, puis par une lampe ;
   *  - walk : les chemins d'un pixel du sol, l'un après l'autre ;
   *  - size : la même quantité de lumière, d'une lampe petite ou grande ;
   *  - depth : la Cornell box, un rebond de plus à chaque fois.
   */
  import type { Locale } from '../../steps/types';
  import { startValues } from '../../steps/types';
  import type { Scene } from '../../engine/scene';
  import { compileScene } from '../../engine/cpu/tracer';
  import { step } from '../../steps/18-lampes/index';
  import ImageChoice from './ImageChoice.svelte';
  import Sketch from './Sketch.svelte';
  import { roomItems, ROOM_FIT, ROOM_HOME } from './room';
  import type { VecItem, VecScene } from './vecScene';
  import { walkOf } from './walk';

  let { locale, mode }: { locale: Locale; mode: 'emit' | 'walk' | 'size' | 'depth' } = $props();
  const id = $props.id();
  const T = {
    fr: {
      emit: 'lumière', sky: ['ciel', "Le fond du premier tome : chaque {{rouge:rayon}} qui s'échappe rapporte de la lumière."], none: ['aucune', 'Le fond est noir et rien n’émet : aucun chemin ne rapporte quoi que ce soit.'], lamp: ['une lampe', "La même scène, avec un quad qui émet. Le reste de la lumière est ce que les surfaces en renvoient."],
      size: 'lampe', small: ['petite', 'Peu de chemins la touchent, et ceux-là rapportent beaucoup : le bruit est fort.'], mid: ['celle du livre', "Quatre fois la surface de la précédente, et quatre fois moins de lumière en chaque point : la pièce reçoit autant."], big: ['grande', 'La même quantité de lumière encore, et bien plus de chemins qui la trouvent. Les ombres deviennent aussi plus douces.'],
      depth: 'segments par chemin', d: ["Le {{rouge:rayon}} de la caméra seul : on ne voit que la lampe.", "Un rebond : l'éclairage direct. Le plafond reste noir, aucun de ses points ne voit la lampe.", "Deux rebonds : le plafond s'éclaire, avec ce que le sol et les murs lui renvoient.", 'Tous les rebonds : les surfaces blanches prennent la teinte des murs voisins.'],
      next: 'chemin suivant', jump: 'prochain chemin utile', drawn: 'chemins tirés', found: 'ont touché la lampe', lit: 'touche la lampe', lost: "sort de la pièce : noir", max: 'trop de rebonds : noir',
      walk: "Un point du sol, vu d'un {{rouge:rayon}} de la caméra. Ses rebonds partent au hasard : la plupart des chemins sortent par le côté ouvert.",
    },
    en: {
      emit: 'light', sky: ['sky', 'The background of the first book: each {{rouge:ray}} that escapes brings light.'], none: ['none', 'The background is black and nothing emits: no path brings anything.'], lamp: ['a lamp', 'The same scene, with a quad that emits. The rest of the light is what the surfaces send back of it.'],
      size: 'lamp', small: ['small', 'Few paths hit it, and those bring a lot: the noise is strong.'], mid: ["the book's", 'Four times the area of the previous one, and four times less light at each point: the room receives as much.'], big: ['large', 'The same amount of light again, and many more paths that find it. The shadows also become softer.'],
      depth: 'segments per path', d: ['The {{rouge:ray}} of the camera alone: we only see the lamp.', 'One bounce: direct lighting. The ceiling stays black, none of its points sees the lamp.', 'Two bounces: the ceiling lights up, with what the floor and the walls send to it.', 'All the bounces: the white surfaces take the tint of the walls beside them.'],
      next: 'next path', jump: 'next useful path', drawn: 'paths drawn', found: 'hit the lamp', lit: 'hits the lamp', lost: 'leaves the room: black', max: 'too many bounces: black',
      walk: 'A point on the floor, seen by a {{rouge:ray}} of the camera. Its bounces leave at random: most paths go out through the open side.',
    },
  };
  const t = $derived(T[locale]);
  const base = { ...startValues(step), width: 240 };
  const lit = step.scene({ ...base, width: 400, spp: 64, scene: 'lamp' });
  const without = (s: Scene, background?: [number, number, number]): Scene => ({ ...s, prims: s.prims.filter((p) => s.materials[p['material:binding']].type !== 'light'), render: { ...s.render, background } });
  const opt = ([name, say]: string[], scene: Scene) => ({ name, say, scene });
  const cornell = (v: object) => step.scene({ ...base, scene: 'cornell', ...v });

  // Le pixel suivi : un point du sol, devant.
  // svelte-ignore state_referenced_locally
  const cs = mode === 'walk' ? compileScene(cornell({ width: 100, depth: 12 })) : null;
  const AT = { i: 58, j: 88 }, FAR = 400;
  // svelte-ignore state_referenced_locally
  const ends = cs ? Array.from({ length: FAR }, (_, s) => walkOf(cs, AT.i, AT.j, s).end) : [];
  let s = $state(0);
  const found = $derived(ends.slice(0, s + 1).filter((e) => e === 'light').length);
  const jump = () => { const k = ends.indexOf('light', s + 1); s = k < 0 ? ends.indexOf('light') : k; };
  const space = $derived.by((): VecScene => {
    const w = walkOf(cs!, AT.i, AT.j, s), pts = w.bounces.map((b) => b.p), good = w.end === 'light';
    const last = w.bounces.at(-1)!, items: VecItem[] = [...roomItems(), { kind: 'dot', p: pts[0], cls: 'rose', label: 'P' }];
    for (let k = 1; k < pts.length; k++) items.push({ kind: 'vec', a: pts[k - 1], b: pts[k], cls: good ? 'red' : 'pale', thick: good });
    if (w.end === 'background' && last.out) {
      const l = Math.hypot(...last.out), d = last.out.map((x) => (x / l) * 260) as typeof last.out;
      items.push({ kind: 'vec', a: last.p, b: [last.p[0] + d[0], last.p[1] + d[1], last.p[2] + d[2]], cls: 'pale', dashed: true });
    }
    return { items, fit: ROOM_FIT, home: ROOM_HOME, legend: [[good ? 'red' : 'pale', good ? t.lit : w.end === 'background' ? t.lost : t.max], ['texte', `${t.drawn} : ${s + 1} · ${t.found} : ${found}`]] };
  });
</script>

{#if mode === 'emit'}
  <ImageChoice {locale} label={t.emit} start={2} options={[opt(t.sky, without(lit)), opt(t.none, without(lit, [0, 0, 0])), opt(t.lamp, lit)]} />
{:else if mode === 'size'}
  <ImageChoice {locale} label={t.size} start={1} options={[opt(t.small, cornell({ spp: 64, lampSize: 0.5 })), opt(t.mid, cornell({ spp: 64, lampSize: 1 })), opt(t.big, cornell({ spp: 64, lampSize: 3 }))]} />
{:else if mode === 'depth'}
  <ImageChoice {locale} label={t.depth} start={1} options={[1, 2, 3, 50].map((d, k) => ({ name: String(d), say: t.d[k], scene: cornell({ width: 200, spp: 400, depth: d, lampSize: 2 }) }))} />
{:else}
  <Sketch space={{ scene: space, locale, id }} caption={t.walk} max={420}>
    {#snippet controls()}<button onclick={() => (s = (s + 1) % FAR)}>{t.next}</button><button onclick={jump}>{t.jump}</button>{/snippet}
  </Sketch>
{/if}
