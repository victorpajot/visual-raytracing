# Spike : parité moteur CPU / moteur GPU

Objectif : vérifier que le moteur de référence (TypeScript, Web Workers) et le moteur rapide
(WebGPU, WGSL) calculent la même image à graine égale, pour que l'inspecteur de pixel
montre exactement les chemins qui ont produit l'image.

## Ce qui garantit la parité

- **Même PRNG** : PCG 32 bits (`src/engine/rng.ts` et `pathtracer.wgsl`), entiers 32 bits des deux côtés.
- **Une graine par sample** : `sampleSeed(graine, pixel, sample)`. Un sample se rejoue seul, sans rendre l'image.
- **Même ordre des tirages** : jitter x, jitter y, disque de défocus, puis les tirages des matériaux
  dans l'ordre du livre (rejet compris).
- **Même structure** : `ray_color` en boucle des deux côtés (le WGSL ne récurse pas), même scène compactée.

## Écart attendu

Le CPU calcule en float64, le GPU en float32. Quelques chemins divergent : un tirage de rejet
accepté d'un côté et refusé de l'autre, un rayon rasant, et surtout le sol (sphère de rayon 1000)
dont l'intersection perd de la précision en float32. On mesure donc des statistiques.

Mesure du 2026-12-10, scène finale, graine 0, profondeur 50, Chrome headless + SwiftShader :

| Résolution | spp | Écart moyen (niveaux /255) | Pixels à ±1 niveau | Pixels > 8 niveaux | PSNR | Biais linéaire |
| --- | --- | --- | --- | --- | --- | --- |
| 160×90 | 16 | 0,24 | 93,5 % | 0,42 % | 47,1 dB | −0,0009 |
| 320×180 | 16 | 0,23 | 93,9 % | 0,52 % | 47,0 dB | −0,0009 |

Les écarts sont des pixels isolés, répartis surtout sur le sol, sans motif visible. Le GPU est
très légèrement plus sombre (−0,1 % en linéaire), cohérent avec quelques auto-intersections
supplémentaires du sol en float32. Pistes si besoin : formule d'intersection plus stable
(Ray Tracing Gems, chap. 7) côté GPU uniquement, ou décalage du point d'impact le long de la normale.

Divergence mesurée sample par sample (640×360, 1 spp, un pixel sur 9) : **0,86 % des samples**
prennent un chemin différent entre CPU et GPU. Conséquence pour l'inspecteur de pixel, qui rejoue
sur CPU : sur un pixel touché, la moyenne rejouée peut s'écarter de la couleur affichée. Le panneau
le signale alors (« écart float32 ») au lieu de le cacher.

Seuils du test CI (`scripts/parity-gpu.mjs`) : écart moyen < 1 niveau, ≥ 90 % des pixels à ±1 niveau,
biais global < 0,01.

## Performances

SwiftShader émule le GPU sur CPU : ses chiffres ne disent rien des performances réelles.
Les mesures se font sur le banc d'essai (`npm run dev`, puis la page d'accueil) :

1. « Rendre GPU » à 1200 px, 100 spp : c'est le critère du PRD (< 30 s).
2. Même chose sur téléphone (iPhone, Android milieu de gamme).
3. « Rendre CPU » à 400 px, 16 spp pour estimer le repli sans WebGPU.

Repère CPU mesuré ici (3 workers, conteneur cloud) : ~290 000 samples/s, soit ~4,5 min pour
1200×675 à 100 spp. Le repli CPU devra donc baisser résolution et samples, comme prévu au PRD.
