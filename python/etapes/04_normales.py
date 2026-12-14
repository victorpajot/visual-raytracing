#fr Étape 4 : les normales, et deux sphères. Où le rayon touche-t-il, et de quel côté regarde la surface ?
#en Step 4: normals, and two spheres. Where does the ray hit, and which way does the surface face?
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


#fr Les objets : la sphère de l'étape 3, et le sol. Le sol est lui aussi une sphère, énorme
#fr (rayon 1000), posée juste sous la première : vu de si près, son dessus paraît plat.
#fr Une liste de (center, radius) : la même formule servira pour tous.
#en The objects: the sphere from step 3, and the ground. The ground is a sphere too, a huge one
#en (radius 1000), resting just under the first: seen this close, its top looks flat.
#en A list of (center, radius): the same formula will serve for all of them.
spheres = [
    (np.array([0.0, 0.0, -10.0]), 5.0),
    (np.array([0.0, -1005.0, -10.0]), 1000.0),
]


#fr Le produit scalaire, écrit à la main : les trois produits, additionnés dans l'ordre. np.dot ferait
#fr pareil en théorie, mais arrondit parfois autrement selon la machine ; écrit ainsi, le script retrouve
#fr exactement les nombres de l'app, même tout près d'une surface.
#en The dot product, written by hand: the three products, added in order. np.dot would do the same
#en in theory, but sometimes rounds differently depending on the machine; written this way, the script
#en reproduces exactly the numbers of the app, even right next to a surface.
def dot(u, v):
    return u[0] * v[0] + u[1] * v[1] + u[2] * v[2]


#fr hit_sphere ne répond plus oui ou non : il rend t, le nombre de pas jusqu'au point touché,
#fr ou None si le rayon rate. Même équation qu'à l'étape 3, écrite avec h = direction · oc
#fr (c'est -b / 2) : t = (h ± √(h² - a·c)) / a. On garde la plus petite solution qui est
#fr devant l'œil, entre t_min et t_max ; sinon la plus grande (l'œil est dans la sphère) ; sinon rien.
#en hit_sphere no longer answers yes or no: it returns t, the number of steps to the hit point,
#en or None if the ray misses. Same equation as in step 3, written with h = direction · oc
#en (that is -b / 2): t = (h ± √(h² - a·c)) / a. We keep the smaller solution that lies
#en ahead of the eye, between t_min and t_max; else the larger one (the eye is inside the sphere); else nothing.
def hit_sphere(center, radius, origin, direction, t_min, t_max):
    oc = center - origin
    a = dot(direction, direction)
    h = dot(direction, oc)
    c = dot(oc, oc) - radius * radius
    discriminant = h * h - a * c
    if discriminant < 0:
        return None
    sqrtd = np.sqrt(discriminant)
    t = (h - sqrtd) / a
    if t <= t_min or t_max <= t:
        t = (h + sqrtd) / a
        if t <= t_min or t_max <= t:
            return None
    return t


#fr La normale au point touché : du centre vers le point, divisé par radius pour avoir la longueur 1
#fr (écrit « × (1 / radius) », comme le livre : la même suite d'opérations que l'app).
#fr Elle pointe vers l'extérieur. Si le rayon arrive de l'intérieur (face arrière), on la retourne
#fr vers lui : la normale regarde toujours le rayon, ce qui servira pour le verre.
#en The normal at the hit point: from the centre to the point, divided by radius to get length 1
#en (written “× (1 / radius)”, like the book: the same sequence of operations as the app).
#en It points outwards. If the ray comes from inside (back face), we flip it towards the ray:
#en the normal always faces the ray, which will matter for glass.
def normal_at(point, center, radius, direction):
    outward = (point - center) * (1.0 / radius)
    front_face = dot(direction, outward) < 0
    return outward if front_face else -outward


#fr Pour voir une normale, on la peint : ses trois composantes vont de -1 à 1, et (n + 1) / 2
#fr les ramène entre 0 et 1 (le fit de l'étape 2, composante par composante). C'est la passe de normales.
#en To see a normal, we paint it: its three components go from -1 to 1, and (n + 1) / 2
#en brings them between 0 and 1 (the fit from step 2, component by component). That is the normal pass.
def normal_color(normal):
    return (normal + 1) / 2


#fr La boucle : pour chaque objet, t ; le plus proche gagne (le plus petit t positif, en resserrant
#fr t_max à chaque objet touché). Sa normale fait la couleur du pixel ; sinon, le fond.
#en The loop: for each object, t; the closest wins (the smallest positive t, tightening t_max
#en at each object hit). Its normal makes the colour of the pixel; otherwise, the background.
image = [[[0.0, 0.0, 0.0] for i in range(image_width)] for j in range(image_height)]
for j in range(image_height):
    for i in range(image_width):
        pixel_center = pixel00 + i * pixel_delta_u + j * pixel_delta_v
        direction = pixel_center - eye
        closest_t = np.inf
        closest = None
        for center, radius in spheres:
            t = hit_sphere(center, radius, eye, direction, 0.0, closest_t)
            if t is not None:
                closest_t = t
                closest = (center, radius)
        if closest is None:
            image[j][i] = ray_color(direction).tolist()
        else:
            center, radius = closest
            point = eye + closest_t * direction
            normal = normal_at(point, center, radius, direction)
            image[j][i] = normal_color(normal).tolist()

# @reprise 1
with open("image.ppm", "w") as f:
    f.write(f"P3\n{image_width} {image_height}\n255\n")
    for row in image:
        for pixel in row:
            f.write(" ".join(str(int(255.999 * c)) for c in pixel) + "\n")
# @fin
