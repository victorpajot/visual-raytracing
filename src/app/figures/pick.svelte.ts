/**
 * Le pixel choisi dans les cas pratiques, partagé entre « Lancer un rayon », « La couleur du fond » (étape 2)
 * et « Touché ou raté » (étape 3). Par défaut (2, 1), et non (0, 0) : la ligne « le centre du pixel choisi »
 * fait alors vraiment i pas à droite et j pas en bas (Victor, PR 58).
 */
export const pick = $state({ i: 2, j: 1 });

/**
 * La largeur d'image pour laquelle le pixel a été choisi. Quand on change la largeur dans les
 * réglages, `keepPick` ramène le pixel au même endroit de l'image : sinon un pixel au bord de la
 * sphère à 32 pixels de large se retrouve dans le ciel à 400 (Victor, 2026-12-15).
 */
let pickWidth = 0;

export function keepPick(width: number, height: number): void {
  if (width === pickWidth) return;
  if (pickWidth > 0) {
    const f = width / pickWidth;
    const at = (v: number, max: number) => Math.min(max - 1, Math.max(0, Math.round((v + 0.5) * f - 0.5)));
    pick.i = at(pick.i, width);
    pick.j = at(pick.j, height);
  }
  pickWidth = width;
}

/** L'étape 3 recentre le pixel à sa première visite (un pixel qui touche la sphère), une seule fois. */
export const sphereVisit = { done: false };

/** L'étape 4 choisit à sa première visite un pixel qui touche la sphère ET dont le rayon atteindrait le sol (bas de la sphère), une seule fois. */
export const normalsVisit = { done: false };

/** L'étape 5 choisit à sa première visite un pixel à cheval sur le bord de la sphère (des rayons voient la sphère, d'autres le fond), une seule fois. */
export const antialiasVisit = { done: false };

/** L'étape 6 choisit à sa première visite un pixel dont le premier sample rebondit au moins deux fois avant le fond (sphère puis sol), une seule fois. */
export const diffuseVisit = { done: false };
/** Étape 7 : la première ligne dont le sample 0 montre l'acné sans seuil. */
export const lambertVisit = { done: false };
/** Étape 8 : un pixel de la sphère de métal doré dont le sample 0 rebondit encore après le métal. */
export const metalVisit = { done: false };
/** Étape 9 : un pixel près du bord de la sphère de verre, dont le sample 0 entre, ressort et touche autre chose. */
export const glassVisit = { done: false };
/** Étape 10 : un pixel sur le métal doré, vu depuis le point de vue du livre. */
export const cameraVisit = { done: false };
/** Étape 11 : un pixel sur la sphère de verre, devant le plan de netteté. */
export const defocusVisit = { done: false };
/** Étape 12 : un pixel dont le sample 0 passe par plusieurs matériaux avant le ciel. */
export const finalVisit = { done: false };
/** Étape 13 : un pixel que la sphère en mouvement ne couvre qu'une partie du temps. */
export const motionVisit = { done: false };
/** Étape 14 : un pixel sur une petite sphère, dont le rayon évite la plupart des boîtes. */
export const bvhVisit = { done: false };
/** Étape 15 : un pixel du globe, puis (cas 2) il suffit d'en choisir un sur le sol. */
export const textureVisit = { done: false };
/** Étape 16 : un pixel de la boule de marbre. */
export const noiseVisit = { done: false };
/** Étape 17 : un pixel du quad de gauche. */
export const quadVisit = { done: false };
/** Étape 18 : un pixel dont le sample 0 passe par un mur de couleur puis touche la lampe. */
export const lampVisit = { done: false };
/** Étape 19 : un pixel sur la face avant du grand bloc. */
export const instanceVisit = { done: false };
/** Étape 20 : un pixel du brouillard clair, dont le sample 0 rencontre une particule. */
export const volumeVisit = { done: false };
/** Étape 21 : un pixel dont le chemin passe par plusieurs matériaux avant la lampe. */
export const final2Visit = { done: false };
/** Étape 22 : un pixel à cheval sur le bord de la lampe. */
export const monteCarloVisit = { done: false };
/** Étape 24 : un pixel du sol dont le chemin trouve la lampe. */
export const scatterVisit = { done: false };
/** Étape 25 : un pixel du mur du fond. */
export const directionVisit = { done: false };
/** Étape 26 : un pixel du sol qui voit la lampe. */
export const aimVisit = { done: false };
/** Étape 27 : un pixel du sol dont le rebond suit la surface et trouve la lampe. */
export const mixVisit = { done: false };
/** Étape 28 : un pixel du sol loin de la sphère de verre, où viser la lampe est indispensable ; la caustique reste à un clic. */
export const final3Visit = { done: false };
export const FINAL3_FLOOR: [number, number] = [0.3, 0.92], FINAL3_CAUSTIC: [number, number] = [0.655, 0.9];
/**
 * Leçon bonus OSL : chaque cas suit sa propre sphère (verre, mat + métal, carreaux), donc son propre pixel,
 * choisi à la première visite (done) et ramené au même endroit quand la largeur change (width).
 */
export const oslPicks = $state({
  mix: { i: 0, j: 0, done: false, width: 0 },
  glass: { i: 0, j: 0, done: false, width: 0 },
  tiles: { i: 0, j: 0, done: false, width: 0 },
});
