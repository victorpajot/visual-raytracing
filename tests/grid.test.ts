import { describe, expect, it } from 'vitest';
import { imageGrid, thumbHeight } from '../src/app/figures/grid';

describe('la grille des vignettes de cas pratique', () => {
  it('donne une case par pixel tant que l’image tient dans la grille', () => {
    const g = imageGrid(32, 16);
    expect(g.whole).toBe(true);
    expect([g.cols, g.rows, g.step]).toEqual([32, 16, 1]);
    expect(g.at(5, 3)).toEqual({ i: 5, j: 3 });
    expect(g.cellIndex(5, 3)).toEqual({ k: 5, r: 3 });
  });

  it('rééchantillonne au-delà, en peignant le pixel du milieu de chaque case', () => {
    const g = imageGrid(400, 225);
    expect(g.whole).toBe(false);
    expect(g.step).toBe(13);
    expect(g.cols).toBeLessThanOrEqual(32);
    // La case 0 peint un pixel du premier bloc, la dernière reste dans l'image.
    expect(g.at(0, 0).i).toBeGreaterThanOrEqual(0);
    expect(g.at(g.cols - 1, g.rows - 1).i).toBeLessThan(400);
    expect(g.at(g.cols - 1, g.rows - 1).j).toBeLessThan(225);
  });

  it('retrouve la case qui contient le pixel choisi', () => {
    const g = imageGrid(400, 225);
    const { k, r } = g.cellIndex(206, 56);
    expect(k).toBe(Math.floor(206 / g.step));
    expect(r).toBe(Math.floor(56 / g.step));
    expect(k).toBeLessThan(g.cols);
    expect(r).toBeLessThan(g.rows);
  });

  it('garde le format de l’image pour la hauteur dessinée', () => {
    // En cases : des cases carrées, donc la hauteur suit le nombre de lignes.
    expect(thumbHeight(32, 16, 448)).toBeCloseTo(224, 6);
    // En image : le format exact, pour que le rendu ne soit pas déformé.
    expect(thumbHeight(400, 225, 448)).toBeCloseTo((448 * 225) / 400, 6);
    expect(thumbHeight(1, 1, 448)).toBeCloseTo(448, 6);
  });
});
