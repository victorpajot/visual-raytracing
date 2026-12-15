/**
 * Les vignettes d'image des cas pratiques, rendues par le MOTEUR (le même rendu que l'onglet
 * Rendu : WebGPU si la machine en a, sinon le CPU en mode dégradé). Au-delà de 32 pixels de
 * large, une grille de cases ne peut plus montrer l'image : peindre chaque pixel à la main, 16
 * samples chacun, prendrait des dizaines de secondes dans la page. La vignette devient donc la
 * vraie image, et sa finesse suit la largeur réglée (Victor, 2026-12-15).
 *
 * Une leçon affiche plusieurs cas pratiques à la suite (trois à l'étape 7), tous sur la même
 * scène : le rendu est partagé par clé (scène + largeur) pour n'ouvrir qu'un seul moteur, et
 * gardé en mémoire (LRU) pour que revenir sur l'onglet réaffiche l'image aussitôt.
 */
import type { Scene } from '../../engine/scene';
import { ProgressiveRender } from '../progressive';

export interface Thumb {
  /** L'image rendue, en data URL ; vide tant que le premier passage n'est pas arrivé. */
  url: string;
  samples: number;
  target: number;
  /** Taille vraiment rendue (le mode dégradé CPU plafonne la largeur). */
  width: number;
  height: number;
  engine: 'gpu' | 'cpu' | '';
}

/** Ce que lisent les schémas, par clé. */
export const thumbs: Record<string, Thumb> = $state({});

interface Entry {
  canvas: HTMLCanvasElement;
  render: ProgressiveRender;
  users: number;
  touched: number;
  done: boolean;
}

const live = new Map<string, Entry>();
/** Vignettes gardées en mémoire une fois finies (chacune est une image de quelques dizaines de ko). */
const KEEP = 6;
/** Une image intermédiaire au plus toutes les 400 ms : convertir le canvas coûte quelques ms. */
const TICK_MS = 400;
/**
 * La vignette fait 448 unités de large dans un schéma de 640 : au-delà de cette largeur, rendre
 * plus de pixels ne se verrait pas à l'écran et coûterait cher sur un portable sans WebGPU.
 * L'onglet Rendu, lui, va jusqu'à la largeur réglée.
 */
const MAX_W = 640;

/** La largeur vraiment rendue pour une image de `width` pixels de large. */
export function renderWidth(width: number): number {
  return Math.min(Math.max(1, Math.round(width)), MAX_W);
}

export function thumbKey(scene: Scene, width: number): string {
  return `${renderWidth(width)}|${JSON.stringify(scene)}`;
}

function forget(key: string): void {
  const e = live.get(key);
  if (!e) return;
  e.render.cancel();
  live.delete(key);
  delete thumbs[key];
}

/** Oublie les vignettes finies que plus personne n'affiche, au-delà de KEEP. */
function sweep(): void {
  const idle = [...live.entries()].filter(([, e]) => e.users === 0);
  if (idle.length <= KEEP) return;
  idle.sort((a, b) => a[1].touched - b[1].touched);
  for (const [key] of idle.slice(0, idle.length - KEEP)) forget(key);
}

/**
 * Demande la vignette de `scene` à `width` pixels de large, et rend la fonction à appeler quand
 * le schéma disparaît (changement d'onglet, de leçon) : un rendu que plus personne n'attend est
 * arrêté, un rendu fini reste en mémoire.
 */
export function useThumb(key: string, scene: Scene, width: number): () => void {
  let e = live.get(key);
  if (!e) {
    const canvas = document.createElement('canvas');
    thumbs[key] = { url: '', samples: 0, target: scene.render.samplesPerPixel, width: 0, height: 0, engine: '' };
    let last = 0;
    const entry: Entry = { canvas, render: null as unknown as ProgressiveRender, users: 0, touched: Date.now(), done: false };
    entry.render = new ProgressiveRender(canvas, (p) => {
      const done = p.samples >= p.target;
      const now = performance.now();
      if (!done && now - last < TICK_MS) return;
      last = now;
      if (done) entry.done = true;
      const t = thumbs[key];
      if (!t) return;
      t.url = canvas.toDataURL();
      t.samples = p.samples;
      t.target = p.target;
      t.width = p.width;
      t.height = p.height;
      t.engine = p.engine;
    });
    live.set(key, entry);
    void entry.render.render(scene, renderWidth(width));
    e = entry;
  }
  e.users++;
  e.touched = Date.now();
  return () => {
    const cur = live.get(key);
    if (!cur) return;
    cur.users = Math.max(0, cur.users - 1);
    cur.touched = Date.now();
    if (cur.users > 0) return;
    // Un rendu encore en cours n'a plus personne pour le regarder : on le coupe.
    if (!cur.done) forget(key);
    else sweep();
  };
}

/** Pour les tests : vide le cache. */
export function resetThumbs(): void {
  for (const key of [...live.keys()]) forget(key);
}
