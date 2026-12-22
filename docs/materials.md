# Matériaux : du livre aux closures, à OSL et à MaterialX

Objectif : garder une seule brique « matériau » dans le moteur, nommée comme les moteurs de
production la nomment, pour que les leçons du tome 1 préparent la suite (lecture de graphes
MaterialX et de shaders OSL, objectif long terme) sans réécrire le moteur.

## La brique : des shaders qui rendent des closures

Dans OSL, un shader ne calcule pas une couleur : il renvoie une **closure**, une combinaison
pondérée de lobes (`diffuse(N)`, `microfacet(...)`, `reflection(N)`, `refraction(N, eta)`…) que
le moteur échantillonne ensuite. Le moteur de l'app suit ce découpage, sur le modèle de
[Path-Tracer](https://github.com/jinhgkim/Path-Tracer), qui branche OSL sur le raytracer du livre
sans toucher à l'intégrateur :

```text
matériau de la scène ─> shader + paramètres       (bindShader, shaders.ts)
impact d'un rayon    ─> ShaderGlobals              (P, I, N, Ng, backfacing)
                     ─> le shader écrit Ci         (arbre : closures, sommes, produits)
                     ─> flatten : liste de lobes   (poids accumulé, 8 au plus)
                     ─> sampleLobes : un lobe au prorata de son poids, puis son tirage
                     ─> (atténuation, rayon diffusé), le seul couple que voit l'intégrateur
```

- `src/engine/shaders.ts` : les shaders et l'adaptateur.
  - Un shader = `{ name, osl, params, uniform, surface(sg, params, opts) }`. `surface` rend l'arbre
    `Ci`, construit avec `closure()`, `mul()` et `add()`. `osl` garde la source OSL équivalente, à titre
    de référence (OSL ne tourne pas dans un navigateur : il compile en code machine avec LLVM).
  - Les shaders du tome 1, aux noms de Path-Tracer : `matte` (`Kd * Cs * diffuse(N)`),
    `metal` (`Cs * reflection(N, fuzz)`), `glass` (`Cs * dielectric(N, eta)`, eta choisi selon
    `backfacing()`), plus `matte_metal` (70 % diffus + 30 % reflet par défaut) pour tester le choix
    entre plusieurs lobes.
  - Les matériaux du livre (`lambertian`, `metal`, `dielectric`, dans `scene.ts`) restent les noms
    des scènes : `bindShader` les traduit en `matte`, `metal`, `glass`. Une scène peut aussi nommer
    un shader directement : `{ type: 'shader', shader: 'matte_metal', params: { … } }`.
  - `uniform: true` = `Ci` ne dépend pas de l'impact : il est aplati une fois au chargement de la
    scène. `glass` lit `backfacing` : il est exécuté à chaque impact.
  - `sampleLobes` choisit un lobe au prorata de la moyenne RVB de son poids et divise le poids par la
    probabilité du choix (estimateur sans biais). **Écart avec Path-Tracer** : avec un seul lobe,
    aucun nombre n'est tiré pour le choix. Les matériaux du livre gardent ainsi exactement la suite
    de tirages du livre, et les images des étapes 1 à 8 sont identiques au bit près.
  - `evalLobes` : BSDF × cos de tout l'arbre et pdf du mélange, pour une direction donnée. Inutile
    au tome 1 (pas de lampe), prévu pour les lampes du tome 2 et l'échantillonnage préférentiel du tome 3.
- `src/engine/closures.ts` : une closure = `{ id, params, singular, sample(), eval(), pdf(), lobe() }`.
  - `id` : le nom OSL de la closure (`diffuse`, `reflection`, `dielectric`).
  - Comme en OSL, la couleur n'est pas un paramètre de la closure : c'est le poids que le shader met
    devant. `sample(dirIn, n, rng, p)` rend la direction et le poids propre du lobe (1, 1, 1 pour les
    trois closures du tome 1, qui tirent exactement selon leur BSDF).
  - `eval` (BSDF × cos) et `pdf` : Lambert vaut cos/π pour les deux. Les lobes à pic (`singular` :
    miroir, verre) rendent 0. Le fuzz a une densité, mais sans forme simple : traité comme un pic.
  - `lobe(dirIn, n, dirOut, p)` : la forme du lobe (densité relative 0..1 autour de `dirOut`) ;
    c'est ce que dessinent les schémas (`LobeFigure.svelte`). Le schéma et le rendu partagent le
    code : pas de dérive entre les deux.
- GPU (`gpu/pack.ts`, `gpu/pathtracer.wgsl`) : un shader qui ne lit que ses paramètres (et
  `backfacing`) n'est pas exécuté par le WGSL. Il reçoit l'arbre déjà aplati en une table de lobes
  par matériau (poids, paramètre, id de closure), une fois vu de face et une fois vu de dos, et refait
  le choix du lobe et le tirage. Un shader OSL qui lit P, I, N ou Ng est traduit en WGSL (voir plus bas).
- Lecteur OSL (`src/engine/osl/`) : `compileOsl(source)` lit un sous-ensemble d'OSL et rend un
  `Shader` du moteur. Une scène peut porter la source dans le matériau :
  `{ type: 'shader', shader: 'tiles', osl: '…', params: { … } }` (la source voyage avec la scène
  jusqu'aux workers).
  - `parser.ts` : un seul `surface`, paramètres avec métadonnées (`min`, `max`, `help`), types
    `int float color point vector normal`, locales, `= += -= *= /=`, composantes `c[0]`, `if / else`,
    ternaire, opérateurs, `#include` et déclarations de closures ignorés. Erreurs avec ligne:colonne.
  - `compile.ts` : vérification des types, puis traduction en fonctions JS (l'interpréteur CPU).
    Fonctions : `abs sqrt floor ceil sin cos exp log min max pow mod clamp mix step smoothstep dot
    cross length distance normalize backfacing`, constructeurs `color() point() vector() normal()
    float() int()`. Closures : `diffuse(N)`, `reflection(N, fuzz)`, `dielectric(N, eta)`, avec la
    normale N telle quelle (pas de normale modifiée). Ci s'écrit (`=`, `+=`), ne se lit pas ; pas de
    variable closure, pas de boucle, pas de string, matrix, texture ni fonction utilisateur.
    Les sources de `matte`, `metal`, `glass`, `matte_metal` lues ici donnent les mêmes lobes au bit
    près que les shaders écrits à la main (`tests/osl.test.ts`).
  - `wgsl.ts` : une fonction WGSL par shader qui lit P, I, N ou Ng. Les valeurs des paramètres de
    chaque matériau sont dans le buffer `oslParams` (binding 4) ; chaque écriture dans Ci pousse ses
    lobes dans un tableau privé que l'adaptateur lit comme la table. Le code généré remplace le bloc
    `@osl-begin … @osl-end` de `pathtracer.wgsl` ; sans shader de ce genre, le WGSL est inchangé.
    `npm run test:gpu` compare 512 impacts lobe par lobe à l'interpréteur CPU (`bench/osl.ts`) et
    rend une scène à motif OSL (`withOslTiles`, `src/scenes/mixed.ts`) sur les deux moteurs.
- Python (`python/rtweekend/shading.py`) : le même découpage, vérifié au bit près contre le moteur TS
  (`fixtures/reference-pixels.json` pour la scène du livre, `fixtures/reference-shaders.json` pour la
  même scène en `matte_metal`). La parité CPU / GPU (`npm run test:gpu`) couvre les deux scènes.

## Correspondances

| Étape | Livre (chap.) | Closure du moteur | OSL | MaterialX | UsdPreviewSurface |
| --- | --- | --- | --- | --- | --- |
| 6 | Diffus, rebond uniforme sur l'hémisphère (9.1-9.2) | `diffuse` (shader `matte`), variante `hemisphere` | `diffuse(N)` (lobe en cosinus : voir l'écart ci-dessous) | `oren_nayar_diffuse_bsdf` (roughness 0) | `diffuseColor` |
| 7 | Diffus, Lambert (9.4) : `n + random_unit_vector()` | `diffuse` (shader `matte`), variante `lambert` | `diffuse(N)` | `oren_nayar_diffuse_bsdf` (roughness 0) | `diffuseColor` |
| 8 | Métal, `reflect` + `fuzz` (10) | `reflection` (shader `metal`, fuzz = rayon de la sphère de tirage) | `reflection(N)` ; fuzz ≈ `microfacet("ggx", N, roughness, ...)` | `conductor_bsdf` (roughness ≈ fuzz) | `metallic` 1, `roughness` |
| 9 | Diélectrique, `refract` + Schlick (11) | `dielectric` (shader `glass`) : réflexion ou réfraction, tirées selon Schlick (le `rtiow_dielectric` de Path-Tracer) | `refraction(N, eta)` + `reflection(N)` × Fresnel | `dielectric_bsdf` | `opacity`, `ior` |
| 18 | Lampe, `emitted()` (tome 2, chap. 7) | `emission` (shader `light`) : aucun tirage, l'intégrateur arrête le chemin et lui donne le poids du lobe | `Le * emission()` | `uniform_edf` | `emissiveColor` |
| 20 | Particules d'un volume, `isotropic` (tome 2, chap. 9) | `isotropic` (shader `fog`) : une direction uniforme sur la sphère, sans normale ni cosinus. La distance avant la collision est tirée par l'intersection (`density` sur la prim), pas par la closure | `volume` : `Cs * isotropic()`, ou `henyey_greenstein(g)` avec g = 0 | `anisotropic_vdf` (anisotropy 0) | — (volume : `UsdVol`) |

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
- **Schlick (11)** : approximation de Fresnel. `dielectric_bsdf` calcule le Fresnel exact. Le livre applique
  Schlick aussi à la sortie du verre, avec le cosinus de l'angle intérieur : la part reflétée y est
  sous-estimée juste avant l'angle critique, puis passe d'un coup à 1 (réflexion totale). La closure
  `dielectric` du moteur garde ce comportement, pour rendre l'image du livre.

## Ce que la brique n'est pas (encore)

Pas d'OSL complet (seulement le sous-ensemble ci-dessus, et pas côté Python), pas de `.mtlx`, pas de
graphe de nœuds, pas de BRDF mesurées (MERL). Les textures du tome 2 (`src/engine/textures.ts` : damier, image, bruit de Perlin, évaluées en CPU et en WGSL) multiplient le poids
des lobes d'un matériau `lambertian` ; elles ne sont pas encore accessibles depuis un shader OSL. Les paramètres d'une closure
sont des nombres, constants ou calculés par le shader à partir de P, I, N. L'explorateur de lobes (`LobeFigure`, inspiré du
[BRDF Explorer de Disney](https://github.com/wdas/brdf), idées seulement : licence Ms-PL, le projet
est en CC0) trace le lobe d'une closure et ses tirages, dans le plan d'incidence ou en 3D.
