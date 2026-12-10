"""Ray Tracing in One Weekend (v4.0.2) en Python.

Le code suit la structure du livre : vec3, ray, hittable, material, camera.
numpy remplace la classe vec3 maison ; la boucle sur les pixels, les rebonds et les
tirages aléatoires restent écrits en clair, rayon par rayon.

Ce paquet est la source des extraits « code » affichés dans l'app. La CI vérifie qu'il
donne les mêmes valeurs que le moteur de référence TypeScript (même scène, même PRNG).
"""
