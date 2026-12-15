/**
 * La grille de l'image des cas pratiques (la vignette cliquable qui montre le pixel choisi).
 *
 * Jusqu'à `maxCols` colonnes, une case = un pixel, peinte par la leçon : on voit les pixels, et
 * un clic en choisit un. Au-delà, la vignette n'est plus une grille de cases : PixelImage affiche
 * la VRAIE image rendue par le moteur (voir thumb.svelte.ts), qui gagne en finesse avec la
 * largeur — peindre 400 × 225 pixels à la main, 16 samples chacun, bloquerait la page (Victor,
 * 2026-12-15 : « au-dessus de 32 la résolution de l'image ne s'améliore pas »).
 *
 * Les fonctions ci-dessous servent les deux modes : `at` donne le pixel d'une case, `cellOf` et
 * `cellIndex` situent le pixel choisi, et `whole` dit si on est encore en cases.
 */
export interface ImageGrid {
  /** Nombre de cases dessinées. */
  cols: number;
  rows: number;
  /** Pixels de l'image par case (1 = une case par pixel). */
  step: number;
  /** Vrai quand chaque pixel a sa case. */
  whole: boolean;
  /** Le pixel de l'image que peint la case (k, r), et que choisit un clic dessus. */
  at(k: number, r: number): { i: number; j: number };
  /** La case du pixel (i, j), en coordonnées de cases : `X0 + (k + 0.5) × CW` tombe sur le pixel. */
  cellOf(i: number, j: number): { k: number; r: number };
  /** La case qui CONTIENT le pixel (i, j), en indices entiers (pour la surligner). */
  cellIndex(i: number, j: number): { k: number; r: number };
}

export function imageGrid(width: number, height: number, maxCols = 32): ImageGrid {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const step = Math.max(1, Math.ceil(w / maxCols));
  const cols = Math.ceil(w / step);
  const rows = Math.ceil(h / step);
  const half = (step - 1) / 2;
  return {
    cols,
    rows,
    step,
    whole: step === 1,
    at: (k, r) => ({
      i: Math.min(w - 1, Math.round(k * step + half)),
      j: Math.min(h - 1, Math.round(r * step + half)),
    }),
    cellOf: (i, j) => ({ k: (i + 0.5) / step - 0.5, r: (j + 0.5) / step - 0.5 }),
    cellIndex: (i, j) => ({ k: Math.min(cols - 1, Math.floor(i / step)), r: Math.min(rows - 1, Math.floor(j / step)) }),
  };
}

/**
 * Hauteur de la vignette, dans le repère du SVG, pour une largeur de dessin `w`.
 * En cases : le nombre de lignes × la taille d'une case. En image : le format exact de l'image.
 */
export function thumbHeight(width: number, height: number, w = 448, maxCols = 32): number {
  const g = imageGrid(width, height, maxCols);
  if (g.whole) return g.rows * (w / g.cols);
  return (w * Math.max(1, Math.round(height))) / Math.max(1, Math.round(width));
}
