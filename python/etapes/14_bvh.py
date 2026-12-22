#fr Étape 14 : le BVH (tome 2, chapitre 3). La même scène et la même image qu'à l'étape 13. Seule la
#fr recherche de la sphère la plus proche change : au lieu de les tester toutes, on descend dans un
#fr arbre de boîtes, et on ignore d'un coup tout ce que contient une boîte ratée.
#en Step 14: the BVH (book 2, chapter 3). The same scene and the same image as in step 13. Only the
#en search for the closest sphere changes: instead of testing them all, we go down a tree of boxes,
#en and skip at once everything inside a box that is missed.
import math

import numpy as np
# @reprise 13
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


#fr Plus de rayons par pixel qu'à l'étape 5 : les rebonds au hasard ajoutent du bruit, la moyenne
#fr de 16 samples le calme un peu (le livre en prend 100).
#en More rays per pixel than in step 5: the random bounces add noise, averaging 16 samples
#en calms it a little (the book takes 100).
samples_per_pixel = 16
pixel_samples_scale = 1.0 / samples_per_pixel


#fr max_depth : le nombre de rebonds qu'on s'autorise avant d'abandonner (le livre prend 50). Un rayon
#fr coincé entre la sphère et le sol pourrait rebondir sans fin ; au bout de max_depth, il renvoie du noir.
#en max_depth: the number of bounces we allow before giving up (the book takes 50). A ray stuck
#en between the sphere and the ground could bounce forever; after max_depth, it returns black.
max_depth = 10


#fr random_unit_vector : une direction au hasard, de longueur 1, sans direction préférée. On tire un point
#fr au hasard dans le cube de -1 à 1 ; on le garde s'il tombe dans la sphère de rayon 1 (sinon les coins
#fr du cube seraient favorisés), puis on le ramène à la longueur 1 : multiplié par 1 / sa longueur, comme
#fr le livre. Chaque essai consomme trois tirages.
#en random_unit_vector: a random direction of length 1, with no preferred direction. We draw a random point
#en in the cube from -1 to 1; we keep it if it falls inside the sphere of radius 1 (otherwise the corners
#en of the cube would be favoured), then bring it to length 1: multiplied by 1 / its length, like
#en the book. Each try uses three draws.
def random_unit_vector():
    while True:
        p = np.array([random_double() * 2 - 1, random_double() * 2 - 1, random_double() * 2 - 1])
        lensq = dot(p, p)
        if 1e-160 < lensq <= 1:
            return p * (1.0 / np.sqrt(lensq))


#fr Chapitre 9.3, l'acné. Le point touché n'est jamais exactement sur la sphère : les nombres
#fr flottants arrondissent, et le point tombe un cheveu au-dessus ou un cheveu en dessous. Quand il
#fr tombe en dessous, le rayon du rebond retouche aussitôt sa propre surface, à un t minuscule :
#fr la chaîne s'arrête là et le pixel perd sa lumière, d'où les points noirs. On ignore donc les
#fr touches sous t_min : le livre prend 0.001, et c'est le ray bias des moteurs de production.
#en Chapter 9.3, shadow acne. The hit point is never exactly on the sphere: floating-point numbers
#en round, and the point lands a hair above or a hair below. When it lands below, the bounce ray
#en immediately hits its own surface again, at a tiny t: the chain stops there and the pixel loses
#en its light, hence the black dots. So we ignore hits below t_min: the book takes 0.001, and that
#en is the ray bias of production renderers.
t_min = 0.001


#fr Chapitre 9.4, Lambert. Au lieu de tirer n'importe où dans l'hémisphère, on ajoute un vecteur
#fr unitaire au hasard à la normale. Imagine la sphère de rayon 1 posée sur la surface, tangente au
#fr point touché : on tire un point au hasard dessus. Vu du point touché, ces directions se serrent
#fr autour de la normale — leur densité suit le cosinus de l'angle à la normale. La somme n'est pas
#fr de longueur 1, et ce n'est pas grave : seule sa direction compte.
#en Chapter 9.4, Lambert. Instead of drawing anywhere in the hemisphere, we add a random unit vector
#en to the normal. Picture the sphere of radius 1 resting on the surface, tangent at the hit point:
#en we draw a random point on it. Seen from the hit point, those directions gather around the
#en normal — their density follows the cosine of the angle to the normal. The sum is not of length
#en 1, and that is fine: only its direction matters.
def random_on_cosine(normal):
    return normal + random_unit_vector()


#fr Chapitre 10.4, la réflexion miroir. On retire au vecteur d'arrivée deux fois sa part le long de
#fr la normale : ce qui allait contre la surface repart dans l'autre sens, ce qui glissait le long
#fr de la surface ne bouge pas. direction · normal est négatif (le rayon arrive vers la surface),
#fr donc on ajoute bel et bien quelque chose.
#en Chapter 10.4, mirrored reflection. We subtract from the incoming vector twice its part along the
#en normal: what was heading into the surface leaves the other way, what was sliding along the
#en surface does not move. direction · normal is negative (the ray arrives towards the surface),
#en so we are really adding something.
def reflect(direction, normal):
    return direction - normal * (2 * dot(direction, normal))


#fr Chapitre 10.5, le fuzz. On ramène la direction réfléchie à la longueur 1, puis on lui ajoute un
#fr vecteur au hasard de longueur fuzz : la direction tirée tombe dans une petite sphère autour du
#fr reflet parfait. fuzz = 0 : un miroir. fuzz = 1 : la sphère est aussi grosse que le vecteur, le
#fr reflet part dans tous les sens. C'est pour ça qu'on ramène le reflet à la longueur 1 d'abord :
#fr sinon le fuzz compterait plus ou moins selon la longueur du rayon.
#en Chapter 10.5, fuzz. We bring the reflected direction to length 1, then add a random vector of
#en length fuzz: the drawn direction falls inside a small sphere around the perfect reflection.
#en fuzz = 0: a mirror. fuzz = 1: the sphere is as big as the vector, the reflection goes anywhere.
#en That is why the reflection is brought to length 1 first: otherwise fuzz would count more or less
#en depending on the length of the ray.
def random_on_mirror(direction, normal, fuzz):
    reflected = reflect(direction, normal)
    return unit_vector(reflected) + random_unit_vector() * fuzz


#fr unit_vector : le vecteur ramené à la longueur 1, écrit « × (1 / longueur) » comme le livre.
#en unit_vector: the vector brought to length 1, written “× (1 / length)” like the book.
def unit_vector(v):
    return v * (1.0 / np.sqrt(dot(v, v)))


#fr Chapitre 11.2, la réfraction (loi de Snell). unit est la direction du rayon ramenée à la longueur 1,
#fr index_ratio l'indice du milieu que le rayon quitte, divisé par celui du milieu où il entre. La
#fr direction de sortie a deux morceaux : out_perp, le long de la surface, réduit ou agrandi par le
#fr rapport des indices ; out_parallel, le long de la normale, qui complète la longueur à 1.
#en Chapter 11.2, refraction (Snell's law). unit is the direction of the ray brought to length 1,
#en index_ratio the index of the medium the ray leaves, divided by that of the medium it enters. The
#en outgoing direction has two pieces: out_perp, along the surface, scaled by the ratio of the
#en indices; out_parallel, along the normal, which brings the length to 1.
def refract(unit, normal, index_ratio):
    cos_theta = min(dot(-unit, normal), 1.0)
    out_perp = (unit + normal * cos_theta) * index_ratio
    out_parallel = normal * -np.sqrt(abs(1.0 - dot(out_perp, out_perp)))
    return out_perp + out_parallel


#fr Chapitre 11.4, la part reflétée, par la formule de Schlick : r0 de face, 1 à ras de la surface.
#en Chapter 11.4, the share reflected, with Schlick's formula: r0 head on, 1 at a grazing angle.
def reflectance(cos_theta, index_ratio):
    r0 = (1 - index_ratio) / (1 + index_ratio)
    r0 = r0 * r0
    return r0 + (1 - r0) * (1 - cos_theta) ** 5


#fr Le rebond sur du verre. Si le rayon entre (front_face), il passe de l'air (indice 1) au verre ;
#fr s'il ressort, c'est l'inverse. Quand index_ratio * sin_theta dépasse 1, aucune direction de sortie
#fr n'existe : tout se reflète. Sinon, un tirage choisit : reflet si le nombre tombe sous la part reflétée.
#en The bounce on glass. If the ray goes in (front_face), it passes from air (index 1) to glass; if it
#en comes out, the other way round. When index_ratio * sin_theta exceeds 1, no outgoing direction exists:
#en everything is reflected. Otherwise a draw decides: reflection if the number falls below the share reflected.
def bounce_on_glass(direction, normal, front_face, glass_index):
    index_ratio = 1.0 / glass_index if front_face else glass_index
    unit = unit_vector(direction)
    cos_theta = min(dot(-unit, normal), 1.0)
    sin_theta = np.sqrt(1.0 - cos_theta * cos_theta)
    cannot_refract = index_ratio * sin_theta > 1.0
    if cannot_refract or reflectance(cos_theta, index_ratio) > random_double():
        return reflect(unit, normal)
    return refract(unit, normal, index_ratio)


white = np.array([1.0, 1.0, 1.0])


#fr scatter reçoit maintenant front_face : le verre doit savoir si le rayon entre ou s'il sort.
#en scatter now receives front_face: glass has to know whether the ray goes in or comes out.
def scatter(material, direction, normal, front_face):
    if material[0] == "matte":
        return material[1], random_on_cosine(normal)
    if material[0] == "glass":
        return white, bounce_on_glass(direction, normal, front_face, material[1])
    albedo, fuzz = material[1], material[2]
    bounce = random_on_mirror(direction, normal, fuzz)
    if dot(bounce, normal) <= 0:
        return None
    return albedo, bounce


#fr Un nombre au hasard entre lo et hi, et une couleur dont les trois canaux sont tirés ainsi.
#en A random number between lo and hi, and a colour whose three channels are drawn that way.
def random_range(lo, hi):
    return lo + (hi - lo) * random_double()


def random_color(lo=0.0, hi=1.0):
    return np.array([random_range(lo, hi), random_range(lo, hi), random_range(lo, hi)])


#fr La scène : chaque sphère a maintenant un déplacement, center2 - center1, le chemin qu'elle ferait
#fr entre l'image et la suivante. Seules les petites sphères mates bougent : vers le haut, d'une
#fr hauteur tirée entre 0 et 0.5.
#en The scene: each sphere now has a displacement, center2 - center1, the path it would travel between
#en this frame and the next. Only the small matte spheres move: upwards, by a height drawn between
#en 0 and 0.5.
still = np.array([0.0, 0.0, 0.0])
rng_state = 1
spheres = [(np.array([0.0, -1000.0, 0.0]), still, 1000.0, ("matte", np.array([0.5, 0.5, 0.5])))]
for a in range(-11, 11):
    for b in range(-11, 11):
        choose_material = random_double()
        center = np.array([a + 0.9 * random_double(), 0.2, b + 0.9 * random_double()])
        motion = still
        away = center - np.array([4.0, 0.2, 0.0])
        if np.sqrt(dot(away, away)) <= 0.9:
            continue
        if choose_material < 0.8:
            material = ("matte", random_color() * random_color())
            center2 = center + np.array([0.0, random_range(0.0, 0.5), 0.0])
            motion = center2 - center
        elif choose_material < 0.95:
            material = ("metal", random_color(0.5, 1.0), random_range(0.0, 0.5))
        else:
            material = ("glass", 1.5)
        spheres.append((center, motion, 0.2, material))

spheres.append((np.array([0.0, 1.0, 0.0]), still, 1.0, ("glass", 1.5)))
spheres.append((np.array([-4.0, 1.0, 0.0]), still, 1.0, ("matte", np.array([0.4, 0.2, 0.1]))))
spheres.append((np.array([4.0, 1.0, 0.0]), still, 1.0, ("metal", np.array([0.7, 0.6, 0.5]), 0.0)))
# @fin


#fr La boîte d'une sphère : ses deux coins, le centre moins et plus le rayon. Si la sphère bouge, la
#fr boîte couvre la position de départ et celle d'arrivée.
#en The box of a sphere: its two corners, the centre minus and plus the radius. If the sphere moves,
#en the box covers both the starting position and the final one.
def sphere_box(center, motion, radius):
    end = center + motion
    return np.minimum(center, end) - radius, np.maximum(center, end) + radius


boxes = [sphere_box(center, motion, radius) for center, motion, radius, material in spheres]


#fr build_bvh : la boîte de tout le groupe, puis on coupe en deux. On trie les objets le long du plus
#fr grand côté de la boîte, et chaque moitié devient un nœud à son tour. À deux objets, on s'arrête.
#en build_bvh: the box of the whole group, then we split in two. We sort the objects along the longest
#en side of the box, and each half becomes a node in turn. At two objects, we stop.
def build_bvh(objects):
    box_min = np.min([boxes[k][0] for k in objects], axis=0)
    box_max = np.max([boxes[k][1] for k in objects], axis=0)
    node = {"min": box_min.tolist(), "max": box_max.tolist()}
    if len(objects) <= 2:
        node["objects"] = objects
        return node
    axis = longest_axis(box_max - box_min)
    objects = sorted(objects, key=lambda k: boxes[k][0][axis])
    middle = len(objects) // 2
    node["left"] = build_bvh(objects[:middle])
    node["right"] = build_bvh(objects[middle:])
    return node


def longest_axis(size):
    if size[0] > size[1]:
        return 0 if size[0] > size[2] else 2
    return 1 if size[1] > size[2] else 2


#fr hit_box : sur chaque axe, les deux t où le rayon passe les plans de la boîte. On garde la dernière
#fr entrée et la première sortie ; si la sortie vient avant l'entrée, la boîte est ratée. Le livre
#fr calcule 1 / direction une seule fois : la multiplication est plus rapide que la division.
#en hit_box: on each axis, the two t at which the ray crosses the planes of the box. We keep the last
#en entry and the first exit; if the exit comes before the entry, the box is missed. The book computes
#en 1 / direction only once: multiplying is faster than dividing.
def hit_box(node, origin, inverse, t_enter, t_exit):
    for axis in range(3):
        t0 = (node["min"][axis] - origin[axis]) * inverse[axis]
        t1 = (node["max"][axis] - origin[axis]) * inverse[axis]
        t_enter = max(t_enter, min(t0, t1))
        t_exit = min(t_exit, max(t0, t1))
        if t_exit <= t_enter:
            return False
    return True


#fr hit_node : si la boîte est ratée, rien à faire. Sinon, une feuille teste ses sphères, et un nœud
#fr interroge ses deux moitiés. t_max est la distance du plus proche déjà trouvé : la moitié droite ne
#fr cherche que ce qui serait encore plus près.
#en hit_node: if the box is missed, nothing to do. Otherwise a leaf tests its spheres, and a node asks
#en its two halves. t_max is the distance of the closest found so far: the right half only looks for
#en something even closer.
def hit_node(node, ray, t_max):
    origin, direction, time, start, inverse = ray
    if not hit_box(node, start, inverse, t_min, t_max):
        return None, t_max
    closest = None
    if "objects" in node:
        for k in node["objects"]:
            center, motion, radius, material = spheres[k]
            t = hit_sphere(center + time * motion, radius, origin, direction, t_min, t_max)
            if t is not None:
                closest, t_max = k, t
        return closest, t_max
    for half in (node["left"], node["right"]):
        found, t = hit_node(half, ray, t_max)
        if found is not None:
            closest, t_max = found, t
    return closest, t_max


#fr L'arbre est construit une fois, avant le premier rayon.
#en The tree is built once, before the first ray.
bvh = build_bvh(list(range(len(spheres))))


def hit_closest(origin, direction, time):
    ray = (origin, direction, time, origin.tolist(), (1.0 / direction).tolist())
    closest, t = hit_node(bvh, ray, np.inf)
    if closest is None:
        return None, None, np.inf
    center, motion, radius, material = spheres[closest]
    return closest, center + time * motion, t


# @reprise 13
#fr color_seen transmet le même instant à tous les rebonds : un sample voit une scène immobile.
#en color_seen hands the same instant to all the bounces: a sample sees a still scene.
def color_seen(origin, direction, time, depth):
    if depth <= 0:
        return np.array([0.0, 0.0, 0.0])
    closest, center, t = hit_closest(origin, direction, time)
    if t == np.inf:
        return ray_color(direction)
    _, _, radius, material = spheres[closest]
    point = origin + t * direction
    front_face = dot(direction, (point - center) * (1.0 / radius)) < 0
    normal = normal_at(point, center, radius, direction)
    result = scatter(material, direction, normal, front_face)
    if result is None:
        return np.array([0.0, 0.0, 0.0])
    albedo, bounce = result
    return albedo * color_seen(point, bounce, time, depth - 1)


sensor_width = 16.0
sensor_height = 9.0
image_width = 32
image_height = max(1, int(image_width / (sensor_width / sensor_height)))

lookfrom = np.array([13.0, 2.0, 3.0])
lookat = np.array([0.0, 0.0, 0.0])
vup = np.array([0.0, 1.0, 0.0])
vfov = 20.0
defocus_angle = 0.6
focus_dist = 10.0


#fr Le produit vectoriel : un vecteur perpendiculaire aux deux autres (np.cross fait la même chose).
#en The cross product: a vector perpendicular to the other two (np.cross does the same).
def cross(a, b):
    return np.array([
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ])


#fr Les trois axes de la caméra : w vers l'arrière, u vers la droite de l'image, v vers le haut.
#en The three axes of the camera: w backwards, u to the right of the image, v up.
w = unit_vector(lookfrom - lookat)
u = unit_vector(cross(vup, w))
v = cross(w, u)

#fr La focale qui donne ce champ de vision sur ce capteur. math.tan attend des radians.
#en The focal length that gives this field of view on this sensor. math.tan expects radians.
half_angle = vfov * math.pi / 180 / 2
focal_length = (sensor_height / 2) / math.tan(half_angle)

#fr L'image n'est plus posée sur le capteur, mais sur le plan de netteté : même pyramide de vision,
#fr coupée plus loin, donc agrandie dans le rapport focus_dist / focal_length.
#en The image is no longer laid on the sensor, but on the focus plane: same viewing pyramid, cut
#en further away, so enlarged by the ratio focus_dist / focal_length.
eye = lookfrom
plane_height = sensor_height * focus_dist / focal_length
plane_width = plane_height * (image_width / image_height)
plane_u = u * plane_width
plane_v = -v * plane_height
pixel_delta_u = plane_u / image_width
pixel_delta_v = plane_v / image_height
upper_left = eye - w * focus_dist - plane_u / 2 - plane_v / 2
pixel00 = upper_left + 0.5 * (pixel_delta_u + pixel_delta_v)

#fr Le disque d'où partent les rayons : centré sur l'œil, dans le plan de u et v. Son rayon est celui
#fr d'un cône d'angle defocus_angle dont la pointe est sur le plan de netteté.
#en The disk the rays leave from: centred on the eye, in the plane of u and v. Its radius is that of
#en a cone of angle defocus_angle whose tip is on the focus plane.
disk_radius = focus_dist * math.tan(defocus_angle / 2 * math.pi / 180)
disk_u = u * disk_radius
disk_v = v * disk_radius


#fr Un point au hasard dans le disque de rayon 1 : on tire dans le carré, on garde ce qui est dedans.
#en A random point in the disk of radius 1: draw in the square, keep what falls inside.
def random_in_unit_disk():
    while True:
        x = random_double() * 2 - 1
        y = random_double() * 2 - 1
        if x * x + y * y < 1:
            return x, y


#fr L'obturateur : il s'ouvre à l'instant 0 et se ferme à l'instant 1, celui de l'image suivante.
#fr 0.5 donnerait l'obturateur à 180° du cinéma.
#en The shutter: it opens at instant 0 and closes at instant 1, that of the next frame. 0.5 would
#en give the 180° shutter of cinema.
shutter_open = 0.0
shutter_close = 1.0


#fr get_ray rend une troisième chose : l'instant du sample, tiré pendant que l'obturateur est ouvert.
#en get_ray returns a third thing: the instant of the sample, drawn while the shutter is open.
def get_ray(i, j):
    offset_x, offset_y = sample_square()
    pixel_sample = pixel00 + (i + offset_x) * pixel_delta_u + (j + offset_y) * pixel_delta_v
    origin = eye
    if defocus_angle > 0:
        x, y = random_in_unit_disk()
        origin = eye + disk_u * x + disk_v * y
    time = shutter_open + (shutter_close - shutter_open) * random_double()
    return origin, pixel_sample - origin, time


image = [[[0.0, 0.0, 0.0] for i in range(image_width)] for j in range(image_height)]
for j in range(image_height):
    for i in range(image_width):
        pixel_color = np.array([0.0, 0.0, 0.0])
        for s in range(samples_per_pixel):
            rng_state = sample_seed(j * image_width + i, s)
            origin, direction, time = get_ray(i, j)
            pixel_color += color_seen(origin, direction, time, max_depth)
        pixel_color *= pixel_samples_scale
        image[j][i] = np.clip(pixel_color, 0.0, 1.0).tolist()


#fr Chapitre 9.5, le gamma. Les nombres de l'image sont linéaires : deux fois plus de lumière, deux
#fr fois plus grands. L'écran, lui, attend des valeurs encodées ; écrites telles quelles, elles
#fr paraissent bien plus sombres qu'elles ne sont. Le livre prend un gamma 2 : la racine carrée.
#fr L'image reste linéaire en mémoire (c'est elle qu'on stockerait dans un EXR) ; seul le fichier
#fr affichable est encodé, juste avant l'écriture.
#en Chapter 9.5, gamma. The numbers of the image are linear: twice the light, twice the value. The
#en screen expects encoded values; written as they are, they look far darker than they are. The
#en book takes a gamma of 2: the square root. The image stays linear in memory (that is what we
#en would store in an EXR); only the displayable file is encoded, just before writing. The dark
#en values are lifted, and the screen brings them back down.
def linear_to_gamma(x):
    return np.sqrt(x) if x > 0 else 0.0


#fr L'écriture du PPM de l'étape 1, avec le gamma et le clamp du livre : 256 × une valeur ramenée
#fr sous 0.999 donne un octet de 0 à 255.
#en The PPM writing of step 1, with the book's gamma and clamp: 256 × a value brought below 0.999
#en gives a byte from 0 to 255.
with open("image.ppm", "w") as f:
    f.write(f"P3\n{image_width} {image_height}\n255\n")
    for row in image:
        for pixel in row:
            f.write(" ".join(str(int(256 * min(max(linear_to_gamma(c), 0.0), 0.999))) for c in pixel) + "\n")
# @fin
