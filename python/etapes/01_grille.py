#fr Étape 1 : l'image est une grille. Python pur, aucune bibliothèque.
#en Step 1: an image is a grid. Plain Python, no library.

#fr Une petite image, pour voir chaque pixel (le livre utilise 256 × 256).
#en A small image, to see every pixel (the book uses 256 × 256).
image_width = 8
image_height = 8

#fr Ici, chaque pixel est décrit par sa couleur : [rouge, vert, bleu], de 0 à 1.
#fr L'image est vue comme une grille : une liste de lignes (l'axe vertical, j),
#fr chaque ligne étant une liste de pixels (l'axe horizontal, i).
#en Here, each pixel is described by its colour: [red, green, blue], from 0 to 1.
#en The image is seen as a grid: a list of rows (the vertical axis, j),
#en each row being a list of pixels (the horizontal axis, i).
image = [[[0.0, 0.0, 0.0] for i in range(image_width)] for j in range(image_height)]

#fr Remplir la grille : deux boucles imbriquées, ligne par ligne, puis pixel par pixel.
#fr Le rouge augmente de gauche à droite, le vert de haut en bas, le bleu reste à 0.
#en Fill the grid: two nested loops, row by row, then pixel by pixel.
#en Red grows from left to right, green from top to bottom, blue stays at 0.
for j in range(image_height):
    for i in range(image_width):
        r = i / (image_width - 1)
        g = j / (image_height - 1)
        b = 0.0
        image[j][i] = [r, g, b]

#fr Lire un pixel : la ligne j d'abord, puis la colonne i.
#fr En haut à droite (j = 0, i = 7) : rouge pur, [1.0, 0.0, 0.0].
#en Read a pixel: row j first, then column i.
#en Top right (j = 0, i = 7): pure red, [1.0, 0.0, 0.0].
print(image[0][image_width - 1])

#fr Écrire l'image dans un fichier texte PPM : un en-tête, puis un pixel par ligne,
#fr chaque canal converti en entier de 0 à 255.
#en Write the image to a PPM text file: a header, then one pixel per line,
#en each channel converted to an integer from 0 to 255.
with open("image.ppm", "w") as f:
    f.write(f"P3\n{image_width} {image_height}\n255\n")
    for row in image:
        for pixel in row:
            f.write(" ".join(str(int(255.999 * c)) for c in pixel) + "\n")
