#fr Étape 1, cas pratique 2 : la même grille, mais chaque pixel reçoit trois nombres tirés au hasard.
#en Step 1, case 2: the same grid, but each pixel gets three random numbers.
import random

#fr Une petite image, pour voir chaque pixel (le livre utilise 256 × 256).
#en A small image, to see every pixel (the book uses 256 × 256).
image_width = 8
image_height = 8

#fr La grille ne change pas : une liste de lignes, chaque ligne une liste de pixels [r, g, b].
#en The grid does not change: a list of rows, each row a list of [r, g, b] pixels.
image = [[[0.0, 0.0, 0.0] for i in range(image_width)] for j in range(image_height)]

#fr Même double boucle ; seule la règle change : trois tirages entre 0 et 1.
#fr (L'app tire ses nombres avec son propre générateur : même aspect, pas les mêmes valeurs.)
#en Same double loop; only the rule changes: three draws between 0 and 1.
#en (The app draws its numbers with its own generator: same look, not the same values.)
for j in range(image_height):
    for i in range(image_width):
        r = random.random()
        g = random.random()
        b = random.random()
        image[j][i] = [r, g, b]

# @reprise 1
with open("image.ppm", "w") as f:
    f.write(f"P3\n{image_width} {image_height}\n255\n")
    for row in image:
        for pixel in row:
            f.write(" ".join(str(int(255.999 * c)) for c in pixel) + "\n")
# @fin
