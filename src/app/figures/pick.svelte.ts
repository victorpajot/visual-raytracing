/**
 * Le pixel choisi dans les cas pratiques, partagé entre « Lancer un rayon », « La couleur du fond » (étape 2)
 * et « Touché ou raté » (étape 3). Par défaut (2, 1), et non (0, 0) : la ligne « le centre du pixel choisi »
 * fait alors vraiment i pas à droite et j pas en bas (Victor, PR 58).
 */
export const pick = $state({ i: 2, j: 1 });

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
