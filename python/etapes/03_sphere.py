#fr Étape 3 : une sphère. Un rayon la touche-t-il, oui ou non ?
#en Step 3: a sphere. Does a ray hit it, yes or no?
import numpy as np

# @reprise 2
#fr L'image : 32 pixels de large (le livre en utilise 400), hauteur déduite du format 16/9.
#en The image: 32 pixels wide (the book uses 400), height from the 16:9 aspect ratio.
width = 32
height = max(1, int(width / (16 / 9)))

#fr La caméra : un œil à l'origine, et devant lui un rectangle, le viewport,
#fr à une distance focal_length. L'image est posée sur ce rectangle.
#en The camera: an eye at the origin, and in front of it a rectangle, the viewport,
#en at a distance focal_length. The image is laid on that rectangle.
focal_length = 1.0
viewport_height = 2.0
viewport_width = viewport_height * width / height
eye = np.array([0.0, 0.0, 0.0])

#fr Les deux bords du viewport (vers la droite, vers le bas) et le pas d'un pixel au suivant.
#en The two edges of the viewport (rightwards, downwards) and the step from one pixel to the next.
viewport_u = np.array([viewport_width, 0.0, 0.0])
viewport_v = np.array([0.0, -viewport_height, 0.0])
pixel_delta_u = viewport_u / width
pixel_delta_v = viewport_v / height

#fr Le centre du pixel en haut à gauche, d'où partent les deux boucles.
#en The centre of the top-left pixel, where both loops start.
upper_left = eye - np.array([0.0, 0.0, focal_length]) - viewport_u / 2 - viewport_v / 2
pixel00 = upper_left + 0.5 * (pixel_delta_u + pixel_delta_v)


#fr Le fond : le rayon ne touche rien, on lui donne quand même une couleur.
#fr Choix arbitraire du livre : un dégradé selon la hauteur (y) de la direction,
#fr ramenée entre -1 (vers le bas) et 1 (vers le haut), puis convertie en a entre 0 et 1.
#fr a = 0 : blanc, a = 1 : bleu, entre les deux : un mélange des deux.
#en The background: the ray hits nothing, but we still give it a colour.
#en The book's arbitrary choice: a gradient based on the height (y) of the direction,
#en brought between -1 (downwards) and 1 (upwards), then turned into a between 0 and 1.
#en a = 0: white, a = 1: blue, in between: a mix of both.
def ray_color(direction):
    unit = direction / np.linalg.norm(direction)
    a = 0.5 * (unit[1] + 1.0)
    return (1.0 - a) * np.array([1.0, 1.0, 1.0]) + a * np.array([0.5, 0.7, 1.0])
# @fin


#fr La sphère : un centre (un triplet de plus) et un rayon, au sens du cercle (radius).
#en The sphere: a centre (one more triplet) and a radius.
center = np.array([0.0, 0.0, -1.0])
radius = 0.5


#fr Un point du rayon : P(t) = œil + t · direction. Il est sur la sphère si sa distance
#fr au centre vaut radius. Ça donne une équation du second degré en t : a·t² + b·t + c = 0.
#fr Le discriminant b² − 4ac dit tout : négatif, le rayon rate ; sinon, il touche.
#en A point on the ray: P(t) = eye + t · direction. It is on the sphere if its distance
#en to the centre equals radius. That gives a quadratic equation in t: a·t² + b·t + c = 0.
#en The discriminant b² − 4ac says it all: negative, the ray misses; otherwise, it hits.
def hit_sphere(center, radius, origin, direction):
    oc = center - origin
    a = np.dot(direction, direction)
    b = -2.0 * np.dot(direction, oc)
    c = np.dot(oc, oc) - radius * radius
    discriminant = b * b - 4 * a * c
    return discriminant >= 0


#fr Même boucle qu'à l'étape 2 : si le rayon touche la sphère, le pixel est rouge.
#en Same loop as in step 2: if the ray hits the sphere, the pixel is red.
image = [[[0.0, 0.0, 0.0] for i in range(width)] for j in range(height)]
for j in range(height):
    for i in range(width):
        pixel_center = pixel00 + i * pixel_delta_u + j * pixel_delta_v
        direction = pixel_center - eye
        if hit_sphere(center, radius, eye, direction):
            image[j][i] = [1.0, 0.0, 0.0]
        else:
            image[j][i] = ray_color(direction).tolist()

# @reprise 1
with open("image.ppm", "w") as f:
    f.write(f"P3\n{width} {height}\n255\n")
    for row in image:
        for pixel in row:
            f.write(" ".join(str(int(255.999 * c)) for c in pixel) + "\n")
# @fin
