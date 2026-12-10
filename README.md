# Visual raytracing

Comprendre visuellement, étape par étape, le raytracer de
[Ray Tracing in One Weekend](https://raytracing.github.io/books/RayTracingInOneWeekend.html)
(Peter Shirley, Trevor David Black, Steve Hollasch, v4.0.2).

Une web app pour les graphistes : la grille de pixels, les rayons qui partent de la caméra,
les intersections, les rebonds, le tout synchronisé avec un vrai raytracer qui tourne dans le navigateur.

Site prévu : https://raytracing.victorpajot.com

## Licence

[CC0 1.0](LICENSE), comme le livre. Aucun crédit requis.

## Développement

```sh
npm install
npm run dev        # banc d'essai CPU / GPU sur http://localhost:5173
npm test           # tests unitaires (Vitest)
npm run test:gpu   # parité CPU / GPU dans Chrome headless (WebGPU via SwiftShader)
```

## Organisation

- `src/engine/` : le raytracer du livre.
  - `rng.ts` : PRNG PCG partagé CPU / GPU, une graine par sample.
  - `scene.ts` : description de scène au vocabulaire USD (prims `Sphere`, `xformOp:translate`, `material:binding`).
  - `camera.ts` : caméra du livre (vfov, lookfrom/lookat, défocus).
  - `cpu/` : moteur de référence TypeScript (calqué sur le livre) et son pool de workers.
  - `gpu/` : moteur WebGPU (compute shader WGSL).
- `src/scenes/` : scènes du livre.
- `bench/` : banc d'essai et mesure de parité.
- `docs/` : notes techniques ([spike de parité](docs/spike-parite.md)).
