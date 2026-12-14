#fr Étape 3 : une sphère. Un rayon la touche-t-il, oui ou non ?
#en Step 3: a sphere. Does a ray hit it, yes or no?
import numpy as np

# @reprise 2
#fr La caméra : un œil à l'origine et, devant lui, un rectangle : le capteur (le livre
#fr l'appelle viewport), à une distance focal_length. L'image est posée sur ce rectangle.
#fr Tout se mesure en unités de scène ; pour simplifier, ici 1 unité = 1 mm.
#fr Capteur 16 × 8 à la focale 4 : un pixel mesure 2 et les calculs tombent juste.
#fr Le livre prend un viewport de 2 de haut (format 16/9) à la focale 1 : même rapport,
#fr donc même champ de vision et même image.
#en The camera: an eye at the origin and, in front of it, a rectangle: the sensor (the book
#en calls it the viewport), at a distance focal_length. The image is laid on that rectangle.
#en Everything is measured in scene units; to keep it simple, here 1 unit = 1 mm.
#en A 16 × 8 sensor at a focal length of 4: a pixel measures 2 and the numbers stay whole.
#en The book takes a viewport 2 high (16:9) at a focal length of 1: same ratio,
#en so same field of view and same image.
sensor_width = 16.0
sensor_height = 8.0
focal_length = 4.0

#fr L'image : 32 pixels de large (le livre en utilise 400) ; sa hauteur suit le format du capteur.
#en The image: 32 pixels wide (the book uses 400); its height follows the sensor's format.
image_width = 32
ratio = sensor_height / sensor_width
image_height = max(1, int(image_width * ratio))

eye = np.array([0.0, 0.0, 0.0])

#fr Les deux bords du capteur (vers la droite, vers le bas ; le livre les appelle viewport_u
#fr et viewport_v) et le pas d'un pixel au suivant.
#en The two edges of the sensor (rightwards, downwards; the book calls them viewport_u
#en and viewport_v) and the step from one pixel to the next.
sensor_u = np.array([sensor_width, 0.0, 0.0])
sensor_v = np.array([0.0, -sensor_height, 0.0])
pixel_delta_u = sensor_u / image_width
pixel_delta_v = sensor_v / image_height

#fr Le centre du pixel en haut à gauche, d'où partent les deux boucles.
#en The centre of the top-left pixel, where both loops start.
upper_left = eye - np.array([0.0, 0.0, focal_length]) - sensor_u / 2 - sensor_v / 2
pixel00 = upper_left + 0.5 * (pixel_delta_u + pixel_delta_v)


#fr Le fond : le rayon ne touche rien, on lui donne quand même une couleur.
#fr Choix arbitraire du livre : un dégradé selon la hauteur y de la direction ramenée
#fr à la longueur 1. y va de -1 (vers le bas) à 1 (vers le haut) ; a = (y + 1) / 2 le ramène
#fr entre 0 et 1 (un fit range). Puis a dose le mélange : (1 - a) parts de blanc, a parts de bleu.
#en The background: the ray hits nothing, but we still give it a colour.
#en The book's arbitrary choice: a gradient based on the height y of the direction scaled
#en to length 1. y goes from -1 (downwards) to 1 (upwards); a = (y + 1) / 2 brings it
#en between 0 and 1 (a fit range). Then a sets the mix: (1 - a) parts of white, a parts of blue.
def ray_color(direction):
    unit = direction / np.linalg.norm(direction)
    y = unit[1]
    a = (y + 1) / 2
    white = np.array([1.0, 1.0, 1.0])
    blue = np.array([0.5, 0.7, 1.0])
    return (1 - a) * white + a * blue
# @fin


#fr La sphère : un centre (un triplet de plus) et un rayon, au sens du cercle (radius).
#fr Ici à 10 devant l'œil, rayon 5 : plus loin que le capteur. Le livre prend 1 et 0,5 :
#fr mêmes proportions, donc même image.
#en The sphere: a centre (one more triplet) and a radius.
#en Here 10 in front of the eye, radius 5: farther than the sensor. The book takes 1 and 0.5:
#en same proportions, so same image.
center = np.array([0.0, 0.0, -10.0])
radius = 5.0


#fr Le produit scalaire, écrit à la main : les trois produits, additionnés dans l'ordre. np.dot ferait
#fr pareil en théorie, mais arrondit parfois autrement selon la machine ; écrit ainsi, le script retrouve
#fr exactement les nombres de l'app, même tout près d'une surface.
#en The dot product, written by hand: the three products, added in order. np.dot would do the same
#en in theory, but sometimes rounds differently depending on the machine; written this way, the script
#en reproduces exactly the numbers of the app, even right next to a surface.
def dot(u, v):
    return u[0] * v[0] + u[1] * v[1] + u[2] * v[2]


#fr Un point du rayon : P(t) = œil + t · direction. Il est sur la sphère si sa distance
#fr au centre vaut radius. Ça donne une équation du second degré en t : a·t² + b·t + c = 0.
#fr Le discriminant b² − 4ac dit tout : négatif, le rayon rate ; sinon, il touche.
#en A point on the ray: P(t) = eye + t · direction. It is on the sphere if its distance
#en to the centre equals radius. That gives a quadratic equation in t: a·t² + b·t + c = 0.
#en The discriminant b² − 4ac says it all: negative, the ray misses; otherwise, it hits.
def hit_sphere(center, radius, origin, direction):
    oc = center - origin
    a = dot(direction, direction)
    b = -2.0 * dot(direction, oc)
    c = dot(oc, oc) - radius * radius
    discriminant = b * b - 4 * a * c
    return discriminant >= 0


#fr Même boucle qu'à l'étape 2 : si le rayon touche la sphère, le pixel est rouge.
#en Same loop as in step 2: if the ray hits the sphere, the pixel is red.
image = [[[0.0, 0.0, 0.0] for i in range(image_width)] for j in range(image_height)]
for j in range(image_height):
    for i in range(image_width):
        pixel_center = pixel00 + i * pixel_delta_u + j * pixel_delta_v
        direction = pixel_center - eye
        if hit_sphere(center, radius, eye, direction):
            image[j][i] = [1.0, 0.0, 0.0]
        else:
            image[j][i] = ray_color(direction).tolist()

# @reprise 1
with open("image.ppm", "w") as f:
    f.write(f"P3\n{image_width} {image_height}\n255\n")
    for row in image:
        for pixel in row:
            f.write(" ".join(str(int(255.999 * c)) for c in pixel) + "\n")
# @fin
