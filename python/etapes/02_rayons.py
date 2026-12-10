#fr Étape 2 : des rayons qui partent de la caméra.
#fr Un point ou une direction, comme un pixel, n'est qu'un triplet de nombres (x, y, z).
#fr numpy sert seulement à additionner ces triplets d'un coup.
#en Step 2: rays leaving the camera.
#en A point or a direction, like a pixel, is just three numbers (x, y, z).
#en numpy is only used to add these triplets in one go.
import numpy as np

#fr L'image : 400 pixels de large, hauteur déduite du format 16/9.
#en The image: 400 pixels wide, height from the 16:9 aspect ratio.
width = 400
height = int(width / (16 / 9))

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


#fr Le fond : sa couleur ne dépend que de la direction du rayon,
#fr du blanc (vers le bas) au bleu (vers le haut).
#en The background: its colour only depends on the ray direction,
#en from white (downwards) to blue (upwards).
def ray_color(direction):
    unit = direction / np.linalg.norm(direction)
    a = 0.5 * (unit[1] + 1.0)
    return (1.0 - a) * np.array([1.0, 1.0, 1.0]) + a * np.array([0.5, 0.7, 1.0])


#fr La même grille qu'à l'étape 1. Pour chaque pixel, un rayon :
#fr il part de l'œil et passe par le centre du pixel.
#en The same grid as in step 1. For each pixel, a ray:
#en it leaves the eye and goes through the centre of the pixel.
image = [[[0.0, 0.0, 0.0] for i in range(width)] for j in range(height)]
for j in range(height):
    for i in range(width):
        pixel_center = pixel00 + i * pixel_delta_u + j * pixel_delta_v
        direction = pixel_center - eye
        image[j][i] = ray_color(direction).tolist()

# @reprise 1
with open("image.ppm", "w") as f:
    f.write(f"P3\n{width} {height}\n255\n")
    for row in image:
        for pixel in row:
            f.write(" ".join(str(int(255.999 * c)) for c in pixel) + "\n")
# @fin
