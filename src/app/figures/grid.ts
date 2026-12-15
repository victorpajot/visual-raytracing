/**
 * La grille de l'image des cas pratiques (la vignette cliquable qui montre le pixel choisi).
 *
 * Jusqu'à `maxCols` colonnes, une case = un pixel. Au-delà, on ne peint qu'un pixel sur `step`
 * (celui du milieu de la case) : la vignette reste juste et le calcul reste court — peindre
 * 400 × 200 pixels à 16 samples dans un schéma bloquerait la page. Avant, la grille passait à
 * un gris plat dès 33 pixels de large, ce qui donnait l'impression d'un rendu raté (Victor,
 * 2026-12-15).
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
