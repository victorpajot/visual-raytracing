# rtweekend : le raytracer du livre en Python

Le code « niveau 3 » affiché dans l'app : *Ray Tracing in One Weekend* (v4.0.2) en Python,
écrit rayon par rayon avec la structure du livre (`vec3`, `ray`, `hittable`, `camera`) ; les matériaux passent par des shaders et des closures à la manière d'OSL (`shading`), comme le moteur de l'app.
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

## Les extraits des étapes (`etapes/`)

Chaque étape de l'app affiche un extrait autonome, au plus près du concept : `etapes/01_grille.py`
en Python pur (une liste de lignes, chaque pixel une liste de 3 nombres), puis numpy pour les
vecteurs à partir de l'étape 2. Ils s'exécutent tels quels (`python etapes/01_grille.py` écrit
`image.ppm`) et `tests/test_etapes.py` vérifie qu'ils donnent les mêmes pixels que le moteur de
l'app (`fixtures/etapes-pixels.json`).

Conventions : `#fr …` / `#en …` sont les commentaires dans chaque langue (l'app n'affiche que
ceux de la langue courante) ; `# @reprise N` … `# @fin` encadrent les lignes reprises de l'étape N,
repliées dans l'app.
