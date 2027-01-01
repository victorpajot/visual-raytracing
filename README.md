# Visual raytracing

Comprendre visuellement, étape par étape, le raytracer de
[_Ray Tracing in One Weekend_](https://raytracing.github.io/books/RayTracingInOneWeekend.html)
et de ses suites, [_The Next Week_](https://raytracing.github.io/books/RayTracingTheNextWeek.html)
et [_The Rest of Your Life_](https://raytracing.github.io/books/RayTracingTheRestOfYourLife.html).

Une web app pour les graphistes : la grille de pixels, les rayons qui partent de la caméra,
les intersections, les rebonds, le tout synchronisé avec un vrai raytracer qui tourne dans le navigateur.

Site prévu : https://raytracing.victorpajot.com

## Le livre

La source de ce projet, citée dans la forme demandée par ses auteurs (chapitre « Citing This Book ») :

- **Titre (série)** : [Ray Tracing in One Weekend Series](https://raytracing.github.io)
- **Titre (tome 1)** : [_Ray Tracing in One Weekend_](https://raytracing.github.io/books/RayTracingInOneWeekend.html)
- **Titre (tome 2)** : [_Ray Tracing: The Next Week_](https://raytracing.github.io/books/RayTracingTheNextWeek.html)
- **Titre (tome 3)** : [_Ray Tracing: The Rest of Your Life_](https://raytracing.github.io/books/RayTracingTheRestOfYourLife.html)
- **Auteurs** : Peter Shirley, Trevor David Black, Steve Hollasch
- **Version** : v4.0.2 du 2025-04-25

Et la forme BibTeX, telle que le livre la donne :

```bibtex
@misc{Shirley2025RTW1,
   title = {Ray Tracing in One Weekend},
   author = {Peter Shirley, Trevor David Black, Steve Hollasch},
   year = {2025},
   month = {April},
   note = {\small \texttt{https://raytracing.github.io/books/RayTracingInOneWeekend.html}},
   url = {https://raytracing.github.io/books/RayTracingInOneWeekend.html}
}

@misc{Shirley2025RTW2,
   title = {Ray Tracing: The Next Week},
   author = {Peter Shirley, Trevor David Black, Steve Hollasch},
   year = {2025},
   month = {April},
   note = {\small \texttt{https://raytracing.github.io/books/RayTracingTheNextWeek.html}},
   url = {https://raytracing.github.io/books/RayTracingTheNextWeek.html}
}
```

## Licence

[CC0 1.0](LICENSE), comme le livre. Aucun crédit requis.

## Développement

```sh
npm install
npm run dev        # app sur http://localhost:5173, banc d'essai sur /bench.html
npm test           # tests unitaires (Vitest)
npm run test:gpu   # parité CPU / GPU dans Chrome headless (WebGPU via SwiftShader)
node scripts/home-images.mjs   # refait les images de l'accueil (public/home) avec le moteur CPU
```

## La page d'accueil

Le bouton de la bannière dit « Commencer la leçon 1 » à la première visite. Dès qu'une leçon a été ouverte, il devient
« Continuer » et rouvre la dernière leçon à la dernière étape lue ; la ligne dessous dit où il mène et propose
« Reprendre au début ». La valeur est gardée dans le navigateur, sous la clé `visual-raytracing:last` de `localStorage`
(`{"lesson": "<id>", "tab": "<étape>"}`, voir `src/app/lastRead.ts`). La leçon bonus OSL compte ; l'accueil, les pages de
livre, les annexes, les opérations, les flottants et la méthode ne comptent pas.

## Organisation

- `src/engine/` : le raytracer du livre.
  - `rng.ts` : PRNG PCG partagé CPU / GPU, une graine par sample.
  - `scene.ts` : description de scène au vocabulaire USD (prims `Sphere`, `xformOp:translate`, `material:binding`).
  - `camera.ts` : caméra du livre (vfov, lookfrom/lookat, défocus).
  - `closures.ts` et `shaders.ts` : les matériaux à la manière d'OSL : un shader rend un arbre de closures (`Ci`), un adaptateur en tire un rebond ([docs/materials.md](docs/materials.md)).
  - `osl/` : le lecteur d'un sous-ensemble d'OSL : la source d'un shader devient un shader du moteur, interprété sur le CPU et traduit en WGSL quand il lit P, I ou N ([docs/materials.md](docs/materials.md)).
  - `cpu/` : moteur de référence TypeScript (calqué sur le livre) et son pool de workers.
  - `gpu/` : moteur WebGPU (compute shader WGSL).
- `src/app/` : le shell (Svelte 5) : navigation, langues FR/EN, mise en page desktop / mobile, rendu progressif.
- `src/app/backstage/` : vue coulisses 3D (Three.js, chargée à la demande) et panneau de l'inspecteur de pixel.
- `src/steps/` : une étape = un dossier `src/steps/<id>/index.ts` (contrat dans `types.ts`), découvert automatiquement. Une leçon `bonus: true` (ex. `osl/`, « OSL dans ce moteur ») a le même gabarit mais reste hors du parcours : pas de numéro, pas de leçon voisine, un retour vers la leçon d'où l'on vient.
- `src/scenes/` : scènes du livre.
- `python/` : le même raytracer en Python (numpy), code affiché dans l'app, vérifié en CI contre le moteur TS.
- `fixtures/` : valeurs de référence partagées entre TS et Python.
- `bench/` : banc d'essai et mesure de parité.
- `docs/` : notes techniques ([spike de parité](docs/spike-parite.md)).
