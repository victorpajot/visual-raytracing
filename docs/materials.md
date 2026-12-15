# Matériaux : du livre aux closures, à OSL et à MaterialX

Objectif : garder une seule brique « matériau » dans le moteur, nommée comme les moteurs de
production la nomment, pour que les leçons du tome 1 préparent la suite (lecture de graphes
MaterialX et de shaders OSL, objectif long terme) sans réécrire le moteur.

## La brique : des closures

Dans OSL, un shader ne calcule pas une couleur : il renvoie une **closure**, une combinaison
pondérée de lobes (`diffuse(N)`, `microfacet(...)`, `reflection(N)`, `refraction(N, eta)`…) que
le moteur échantillonne ensuite. Le moteur de l'app suit ce découpage dès l'étape 6 :

- `src/engine/closures.ts` : une closure = `{ id, params, sample(), lobe() }`.
  - `id` : le nom OSL de la closure.
  - `params` : ses paramètres, au format des réglages de l'app (`id`, `min`, `max`, `step`, `default`).
  - `sample(dirIn, n, rng, p)` : tire une direction de rebond et le poids du rebond ; c'est ce que
    le moteur CPU appelle (`scatter` dans `cpu/tracer.ts`).
  - `lobe(dirIn, n, dirOut, p)` : la forme du lobe (densité relative 0..1 autour de `dirOut`) ;
    c'est ce que dessinent les schémas (`LobeFigure.svelte`). Le schéma et le rendu partagent le
    code : pas de dérive entre les deux.
- Le WGSL (`gpu/pathtracer.wgsl`) et le Python (`python/rtweekend/material.py`) gardent un code
  miroir, vérifié par les tests de parité (`tests/`, `python/tests/`).

Les matériaux du livre (`lambertian`, `metal`, `dielectric`, dans `scene.ts`) restent les noms des
scènes ; chacun se traduit par une closure, étape par étape, à mesure que les leçons avancent.

## Correspondances

| Étape | Livre (chap.) | Closure du moteur | OSL | MaterialX | UsdPreviewSurface |
| --- | --- | --- | --- | --- | --- |
| 6 | Diffus, rebond uniforme sur l'hémisphère (9.1-9.2) | `diffuse`, variante `hemisphere` | `diffuse(N)` (lobe en cosinus : voir l'écart ci-dessous) | `oren_nayar_diffuse_bsdf` (roughness 0) | `diffuseColor` |
| 7 | Diffus, Lambert (9.4) : `n + random_unit_vector()` | `diffuse`, variante `lambert` | `diffuse(N)` | `oren_nayar_diffuse_bsdf` (roughness 0) | `diffuseColor` |
| 8 | Métal, `reflect` + `fuzz` (10) | `reflection` (fuzz = rayon de la sphère de tirage) | `reflection(N)` ; fuzz ≈ `microfacet("ggx", N, roughness, ...)` | `conductor_bsdf` (roughness ≈ fuzz) | `metallic` 1, `roughness` |
| 9 | Diélectrique, `refract` + Schlick (11) | `refraction` + `reflection` pondérées par Fresnel (à venir) | `refraction(N, eta)` + `reflection(N)` × Fresnel | `dielectric_bsdf` | `opacity`, `ior` |

Vocabulaire :

- la **réflectance** du livre (albedo) = la couleur diffuse (`Kd`, `diffuseColor`, `base_color`) ;
- la **profondeur max** (`max_depth`) = *diffuse depth* (Arnold), *max path length* (RenderMan),
  *ray depth* dans la plupart des moteurs ;
- le **fond** (dégradé du ciel) = la seule lumière du tome 1 : un *environment light* uniforme en
  production ; les segments qui l'atteignent sont l'« illumination directe » des coulisses ;
- le **seuil `t_min`** de l'étape 7 (`0.001`) = le *ray bias* / *shadow bias* des moteurs (Arnold
  `shadow_terminator_fix` mis à part, c'est le même réglage : décoller l'origine du rayon de la
  surface pour éviter l'auto-intersection, l'« acné ») ;
- le **gamma 2** de l'étape 7 = une *display transform*, en sortie du rendu : elle ne fait pas
  partie du matériau. Dans l'app, `src/engine/output.ts` (`linearToGamma`) ; en production, l'OCIO
  qui transforme le linéaire de l'EXR vers l'affichage (sRGB, ACES…). Les closures travaillent
  toujours en linéaire.

## Écarts avec le livre (volontaires)

- **Étape 6, rebond uniforme (9.1)** : `diffuse(N)` en OSL est un lobe de Lambert (en cosinus) ;
  le rebond uniforme du chapitre 9.1 n'a pas d'équivalent de production. On le garde une étape,
  comme le livre, pour montrer le lobe « plat » avant le lobe en cosinus (étape 7) ; le moteur le
  porte comme une variante de la closure `diffuse`, choisie par `render.diffuse` dans la scène.
- **Pas de gamma, pas de t_min à l'étape 6** : fidèle aux images 7 et 8 du chapitre 9 (image sombre
  et acné) ; corrigé à l'étape 7, qui ajoute `tMin = 0.001` (le *ray bias*) et le gamma 2. Les deux
  sont réglables par un interrupteur à l'étape 7, pour comparer avec l'étape 6.
- **Lambert du livre (9.4)** : `n + random_unit_vector()` tire bien selon un cosinus ; c'est
  exactement `diffuse(N)`. Pas d'écart.
- **Fuzz (10)** : le fuzz du livre (une sphère de rayon `fuzz` autour du reflet) n'est pas un modèle
  à microfacettes ; la correspondance avec `microfacet` / `conductor_bsdf` est qualitative. Deux
  écarts concrets avec un métal de production : le fuzz ne dépend pas de l'angle d'incidence (pas de
  reflet qui s'étire sur les bords, que donne GGX), et un tirage qui repart sous la surface est
  **absorbé** au lieu d'être redistribué — au-delà de `fuzz` ≈ 0,5 le métal s'assombrit donc, ce qui
  ne conserve pas l'énergie. La closure `reflection` du moteur garde ce comportement, parce que
  l'étape doit donner les images du livre ; le passage à `microfacet("ggx", …)` est une étape
  ultérieure, hors tome 1.
- **Pas de Fresnel sur le métal (10)** : le livre renvoie `albedo` quel que soit l'angle. Un
  conducteur réel réfléchit presque tout en incidence rasante (Fresnel avec les indices n et k) ;
  `conductor_bsdf` de MaterialX le fait, `reflection(N)` d'OSL non.
- **Schlick (11)** : approximation de Fresnel, la même que `dielectric_bsdf` à ior donné.

## Ce que la brique n'est pas (encore)

Pas de lecture de `.osl` ni de `.mtlx`, pas de compilation OSL, pas de graphe de nœuds, pas de
textures ni d'UV, pas de BRDF mesurées (MERL). Les paramètres d'une closure sont des nombres ou des
couleurs constants par objet, comme dans le livre. L'explorateur de lobes (`LobeFigure`, inspiré du
[BRDF Explorer de Disney](https://github.com/wdas/brdf), idées seulement : licence Ms-PL, le projet
est en CC0) trace le lobe d'une closure et ses tirages, dans le plan d'incidence ou en 3D.
