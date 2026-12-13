#fr Étape 2 : des rayons qui partent de la caméra.
#fr Un point ou une direction se décrit, comme un pixel, par trois nombres (x, y, z).
#fr numpy sert à additionner ces triplets d'un coup.
#en Step 2: rays leaving the camera.
#en A point or a direction is described, like a pixel, by three numbers (x, y, z).
#en numpy is used to add these triplets in one go.
import numpy as np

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

#fr L'image : 8 pixels de large (le livre en utilise 400) ; sa hauteur suit le format du capteur.
#en The image: 8 pixels wide (the book uses 400); its height follows the sensor's format.
image_width = 8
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


#fr La même grille qu'à l'étape 1. Pour chaque pixel, un rayon :
#fr il part de l'œil et passe par le centre du pixel.
#en The same grid as in step 1. For each pixel, a ray:
#en it leaves the eye and goes through the centre of the pixel.
image = [[[0.0, 0.0, 0.0] for i in range(image_width)] for j in range(image_height)]
for j in range(image_height):
    for i in range(image_width):
        pixel_center = pixel00 + i * pixel_delta_u + j * pixel_delta_v
        direction = pixel_center - eye
        image[j][i] = ray_color(direction).tolist()

# @reprise 1
with open("image.ppm", "w") as f:
    f.write(f"P3\n{image_width} {image_height}\n255\n")
    for row in image:
        for pixel in row:
            f.write(" ".join(str(int(255.999 * c)) for c in pixel) + "\n")
# @fin
