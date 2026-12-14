#fr Étape 5 : l'antialiasing. Plusieurs rayons par pixel, tirés au hasard dans son carré, et la moyenne.
#en Step 5: antialiasing. Several rays per pixel, drawn at random inside its square, and their mean.
import numpy as np

# @reprise 4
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
# @fin


#fr Plusieurs rayons par pixel : samples_per_pixel, ou N (le livre en prend 100). La couleur du pixel
#fr sera la moyenne de ce qu'ils voient : la somme multipliée par pixel_samples_scale = 1 / N.
#en Several rays per pixel: samples_per_pixel, or N (the book takes 100). The colour of the pixel
#en will be the mean of what they see: the sum multiplied by pixel_samples_scale = 1 / N.
samples_per_pixel = 4
pixel_samples_scale = 1.0 / samples_per_pixel


#fr random_double() : un réel au hasard entre 0 (compris) et 1 (exclu), différent à chaque appel.
#fr Le livre prend rand() ; ici, un petit générateur maison (PCG), le même que l'app : chaque rayon
#fr reçoit sa propre graine, calculée à partir du pixel et de son numéro (sample_seed), pour que
#fr les cas pratiques et les coulisses rejouent exactement les tirages du rendu.
#en random_double(): a real number at random between 0 (included) and 1 (excluded), different on every call.
#en The book takes rand(); here, a small home-made generator (PCG), the same as the app: each ray
#en gets its own seed, computed from the pixel and its number (sample_seed), so that the worked
#en examples and the backstage replay exactly the draws of the render.
MASK32 = 0xFFFFFFFF
rng_state = 0


def pcg_hash(x):
    x = (x * 747796405 + 2891336453) & MASK32
    word = (((x >> ((x >> 28) + 4)) ^ x) * 277803737) & MASK32
    return (word >> 22) ^ word


def sample_seed(pixel_index, sample_index):
    return pcg_hash((pixel_index + pcg_hash((sample_index + pcg_hash(0)) & MASK32)) & MASK32)


def random_double():
    global rng_state
    rng_state = (rng_state * 747796405 + 2891336453) & MASK32
    word = (((rng_state >> ((rng_state >> 28) + 4)) ^ rng_state) * 277803737) & MASK32
    return (((word >> 22) ^ word) >> 8) / 16777216.0


#fr sample_square : un point au hasard dans le carré du pixel. random_double() - 0.5 tombe entre
#fr -0.5 et 0.5 : un décalage en pas de pixel, 0 au centre, ±0.5 sur les bords, dans chaque sens.
#en sample_square: a point at random inside the pixel's square. random_double() - 0.5 lands between
#en -0.5 and 0.5: an offset in pixel steps, 0 at the centre, ±0.5 on the edges, in each direction.
def sample_square():
    offset_x = random_double() - 0.5
    offset_y = random_double() - 0.5
    return offset_x, offset_y


#fr get_ray : un rayon du pixel (i, j), vers un point au hasard de son carré au lieu de son centre :
#fr depuis pixel00, (i + offset_x) pas vers la droite et (j + offset_y) pas vers le bas, écrit comme
#fr le livre (la même suite d'opérations que l'app).
#en get_ray: a ray of pixel (i, j), towards a random point of its square instead of its centre:
#en from pixel00, (i + offset_x) steps to the right and (j + offset_y) steps down, written like
#en the book (the same sequence of operations as the app).
def get_ray(i, j):
    offset_x, offset_y = sample_square()
    pixel_sample = pixel00 + (i + offset_x) * pixel_delta_u + (j + offset_y) * pixel_delta_v
    return pixel_sample - eye


#fr color_seen : ce que voit un rayon, la boucle de l'étape 4 rangée dans une fonction (le livre
#fr l'appelle ray_color ; ici ray_color est déjà le fond, depuis l'étape 2) : l'objet le plus proche
#fr et sa normale peinte, ou le fond.
#en color_seen: what a ray sees, the loop of step 4 moved into a function (the book calls it
#en ray_color; here ray_color is already the background, since step 2): the closest object
#en and its painted normal, or the background.
def color_seen(direction):
    closest_t = np.inf
    closest = None
    for center, radius in spheres:
        t = hit_sphere(center, radius, eye, direction, 0.0, closest_t)
        if t is not None:
            closest_t = t
            closest = (center, radius)
    if closest is None:
        return ray_color(direction)
    center, radius = closest
    point = eye + closest_t * direction
    normal = normal_at(point, center, radius, direction)
    return normal_color(normal)


#fr La boucle : N rayons par pixel, la somme de ce qu'ils voient, multipliée par 1 / N : la moyenne.
#fr Avant d'écrire les octets, chaque composante est ramenée entre 0 et 1 (un clamp) : sans effet ici,
#fr une moyenne de couleurs entre 0 et 1 y reste ; il servira quand une couleur pourra dépasser 1.
#en The loop: N rays per pixel, the sum of what they see, multiplied by 1 / N: the mean.
#en Before writing the bytes, each component is brought back between 0 and 1 (a clamp): no effect here,
#en a mean of colours between 0 and 1 stays there; it will matter once a colour can exceed 1.
image = [[[0.0, 0.0, 0.0] for i in range(image_width)] for j in range(image_height)]
for j in range(image_height):
    for i in range(image_width):
        pixel_color = np.array([0.0, 0.0, 0.0])
        for s in range(samples_per_pixel):
            rng_state = sample_seed(j * image_width + i, s)
            direction = get_ray(i, j)
            pixel_color += color_seen(direction)
        pixel_color *= pixel_samples_scale
        image[j][i] = np.clip(pixel_color, 0.0, 1.0).tolist()

# @reprise 1
with open("image.ppm", "w") as f:
    f.write(f"P3\n{image_width} {image_height}\n255\n")
    for row in image:
        for pixel in row:
            f.write(" ".join(str(int(255.999 * c)) for c in pixel) + "\n")
# @fin
