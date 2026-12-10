# rtweekend : le raytracer du livre en Python

Le code « niveau 3 » affiché dans l'app : *Ray Tracing in One Weekend* (v4.0.2) en Python,
écrit rayon par rayon avec la structure du livre (`vec3`, `ray`, `hittable`, `material`, `camera`).
numpy sert pour les vecteurs, Pillow pour écrire l'image.

```sh
cd python
pip install -e '.[image,test]'
python -m rtweekend 200 10   # scène finale, 200 px de large, 10 samples par pixel → image.png
pytest                       # parité avec le moteur TypeScript de l'app
```

Ce code est volontairement lent (un rayon à la fois) : il est fait pour être lu.
Compter quelques minutes pour 200 px à 10 samples.

## Pourquoi les mêmes valeurs que l'app

Python et TypeScript partagent le même générateur pseudo-aléatoire (PCG, `rng.py`) avec une
graine par sample, et les mêmes opérations dans le même ordre. La CI compare les deux sur des
pixels de test (`fixtures/reference-pixels.json`, produit par `tests/reference.test.ts`) :
mêmes chemins, mêmes couleurs à 10⁻⁹ près.
