#fr Étape 28 : la scène finale du tome 3 (chapitres 12 et 13). Une sphère de verre remplace le petit bloc, et les rebonds
#fr des surfaces mates visent la lampe ou la sphère.
#en Step 28: the final scene of book 3 (chapters 12 and 13). A glass sphere replaces the small block, and the bounces of
#en the matte surfaces aim at the lamp or at the sphere.
import math

import numpy as np
# @reprise 27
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


#fr Le produit vectoriel : un vecteur perpendiculaire aux deux autres (np.cross fait la même chose).
#en The cross product: a vector perpendicular to the other two (np.cross does the same).
def cross(a, b):
    return np.array([
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ])


#fr make_quad : ce qui ne dépend pas du rayon, calculé une seule fois. La normale et d décrivent le plan :
#fr tous ses points p vérifient dot(normal, p) = d. w sert à situer un point dans le quad.
#en make_quad: what does not depend on the ray, computed only once. The normal and d describe the plane:
#en all its points p satisfy dot(normal, p) = d. w is used to place a point inside the quad.
def make_quad(corner, u, v):
    corner, u, v = np.array(corner), np.array(u), np.array(v)
    n = cross(u, v)
    normal = unit_vector(n)
    return corner, u, v, normal, dot(normal, corner), n / dot(n, n)


#fr hit_quad : d'abord le plan. Un rayon parallèle au plan ne le touche pas ; sinon, une division donne t.
#fr Puis la place du point, comptée en côtés du quad : dedans si alpha et beta sont entre 0 et 1.
#fr Pour un triangle, le test serait alpha >= 0, beta >= 0 et alpha + beta <= 1.
#en hit_quad: first the plane. A ray parallel to the plane does not hit it; otherwise, one division gives t.
#en Then the place of the point, counted in sides of the quad: inside if alpha and beta are between 0 and 1.
#en For a triangle, the test would be alpha >= 0, beta >= 0 and alpha + beta <= 1.
def hit_quad(quad, origin, direction, t_min, t_max):
    corner, u, v, normal, d, w = quad
    denom = dot(normal, direction)
    if abs(denom) < 1e-8:
        return None
    t = (d - dot(normal, origin)) / denom
    if t <= t_min or t >= t_max:
        return None
    p = origin + t * direction - corner
    alpha = dot(w, cross(p, v))
    beta = dot(w, cross(u, p))
    if alpha < 0 or alpha > 1 or beta < 0 or beta > 1:
        return None
    return t


#fr Les matériaux : leur nature, puis une couleur. Pour une surface mate, ce qu'elle renvoie, entre 0 et 1 ;
#fr pour une lampe, ce qu'elle émet, sans limite.
#en The materials: their nature, then a colour. For a matte surface, what it sends back, between 0 and 1;
#en for a lamp, what it emits, without a limit.
red = ("matte", np.array([0.65, 0.05, 0.05]))
white = ("matte", np.array([0.73, 0.73, 0.73]))
green = ("matte", np.array([0.12, 0.45, 0.15]))
lamp = ("light", np.array([15.0, 15.0, 15.0]))

#fr La Cornell box : cinq murs et une lampe juste sous le plafond. Le côté de la caméra est ouvert.
#en The Cornell box: five walls and a lamp just under the ceiling. The side of the camera is open.
quads = [
    (make_quad([555.0, 0.0, 0.0], [0.0, 555.0, 0.0], [0.0, 0.0, 555.0]), green),
    (make_quad([0.0, 0.0, 0.0], [0.0, 555.0, 0.0], [0.0, 0.0, 555.0]), red),
    (make_quad([343.0, 554.0, 332.0], [-130.0, 0.0, 0.0], [0.0, 0.0, -105.0]), lamp),
    (make_quad([0.0, 0.0, 0.0], [555.0, 0.0, 0.0], [0.0, 0.0, 555.0]), white),
    (make_quad([555.0, 555.0, 555.0], [-555.0, 0.0, 0.0], [0.0, 0.0, -555.0]), white),
    (make_quad([0.0, 0.0, 555.0], [555.0, 0.0, 0.0], [0.0, 555.0, 0.0]), white),
]


#fr rotate_y : tourner un vecteur autour de l'axe vertical, avec un angle en degrés. x et z se mélangent, y reste.
#en rotate_y: turn a vector around the vertical axis, with an angle in degrees. x and z mix, y stays.
def rotate_y(p, angle):
    c, s = math.cos(math.radians(angle)), math.sin(math.radians(angle))
    return np.array([c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]])


#fr box_span : le test de la leçon BVH, sur une boîte donnée par deux coins. Entre quels t le rayon est-il
#fr dans la boîte, et par quel axe y entre-t-il et en sort-il ? None s'il passe à côté.
#en box_span: the test of the BVH lesson, on a box given by two corners. Between which t is the ray inside
#en the box, and through which axis does it enter and leave? None if it misses.
def box_span(lo, hi, origin, direction):
    enter, leave, axis_in, axis_out = -np.inf, np.inf, 0, 0
    for axis in range(3):
        t0 = (lo[axis] - origin[axis]) / direction[axis]
        t1 = (hi[axis] - origin[axis]) / direction[axis]
        if min(t0, t1) > enter:
            enter, axis_in = min(t0, t1), axis
        if max(t0, t1) < leave:
            leave, axis_out = max(t0, t1), axis
    return (enter, leave, axis_in, axis_out) if enter < leave else None


#fr hit_box : l'entrée dans la boîte, ou la sortie si le rayon part de l'intérieur. La normale suit l'axe de la
#fr face touchée, à l'opposé de la direction : elle est donc déjà tournée vers le rayon.
#en hit_box: the entry into the box, or the exit if the ray starts inside. The normal follows the axis of the
#en face that is hit, opposite to the direction: so it already faces the ray.
def hit_box(lo, hi, origin, direction, t_min, t_max):
    span = box_span(lo, hi, origin, direction)
    if span is None:
        return None
    enter, leave, axis_in, axis_out = span
    for t, axis in ((enter, axis_in), (leave, axis_out)):
        if t_min < t < t_max:
            normal = np.array([0.0, 0.0, 0.0])
            normal[axis] = -1.0 if direction[axis] > 0 else 1.0
            return t, normal
    return None


#fr hit_instance : le rayon passe dans le repère de la boîte (retirer la translation, puis tourner de l'angle
#fr opposé), où la boîte est droite. Le t trouvé vaut aussi dans la scène ; seule la normale doit revenir.
#en hit_instance: the ray goes into the space of the box (remove the translation, then turn by the opposite
#en angle), where the box is straight. The t found also holds in the scene; only the normal must come back.
def hit_instance(block, origin, direction, t_min, t_max):
    lo, hi, angle, translate = block
    origin_object = rotate_y(origin - translate, -angle)
    direction_object = rotate_y(direction, -angle)
    hit = hit_box(lo, hi, origin_object, direction_object, t_min, t_max)
    if hit is None:
        return None
    t, normal_object = hit
    return t, rotate_y(normal_object, angle)


#fr Les deux blocs : deux coins, un angle, une translation, un matériau.
#en The two blocks: two corners, an angle, a translation, a material.
blocks = [
    (([0.0, 0.0, 0.0], [165.0, 330.0, 165.0], 15.0, np.array([265.0, 0.0, 295.0])), white),
    (([0.0, 0.0, 0.0], [165.0, 165.0, 165.0], -18.0, np.array([130.0, 0.0, 65.0])), white),
]


#fr hit_closest cherche parmi les quads, puis parmi les blocs. Elle rend le t, la normale et le matériau.
#en hit_closest searches among the quads, then among the blocks. It returns the t, the normal and the material.
def hit_closest(origin, direction):
    t_closest, normal, material = np.inf, None, None
    for quad, quad_material in quads:
        t = hit_quad(quad, origin, direction, t_min, t_closest)
        if t is not None:
            t_closest, normal, material = t, quad[3], quad_material
    for block, block_material in blocks:
        hit = hit_instance(block, origin, direction, t_min, t_closest)
        if hit is not None:
            t_closest, normal, material = hit[0], hit[1], block_material
    return t_closest, normal, material


#fr La surface : la part de la lumière qu'une surface mate renvoie autour de cette direction. Diviser par π rend la
#fr somme sur tout l'hémisphère égale à 1.
#en The surface: the share of the light that a matte surface sends back around this direction. Dividing by π makes the
#en sum over the whole hemisphere equal to 1.
def scattering_pdf(normal, direction):
    cos_theta = dot(normal, unit_vector(direction))
    return max(0.0, cos_theta / math.pi)


#fr La lampe, telle que make_quad l'a rangée : un coin, deux côtés, une normale. area est la longueur du produit
#fr vectoriel de ses deux côtés.
#en The lamp, as make_quad stored it: a corner, two sides, a normal. area is the length of the cross product of its
#en two sides.
lamp_quad = quads[2][0]
lamp_corner, lamp_u, lamp_v, lamp_normal = lamp_quad[:4]
lamp_side = cross(lamp_u, lamp_v)
area = math.sqrt(dot(lamp_side, lamp_side))


#fr random_to_lamp : un point au hasard sur la lampe, et le vecteur qui y mène depuis point.
#en random_to_lamp: a random point on the lamp, and the vector that leads to it from point.
def random_to_lamp(point):
    r1 = random_double()
    r2 = random_double()
    on_lamp = lamp_corner + lamp_u * r1 + lamp_v * r2
    return on_lamp - point


#fr lamp_pdf : la densité de cette direction, par stéradian. Elle vaut 0 si la direction passe à côté de la lampe. Ce qui
#fr se trouve en chemin ne compte pas : un bloc peut arrêter le rayon, il ne change pas la façon dont on l'a tiré.
#en lamp_pdf: the density of this direction, per steradian. It is 0 if the direction misses the lamp. What lies on the way
#en does not count: a block may stop the ray, it does not change the way it was drawn.
def lamp_pdf(point, direction):
    t = hit_quad(lamp_quad, point, direction, t_min, np.inf)
    if t is None:
        return 0.0
    distance_squared = t * t * dot(direction, direction)
    cos_lamp = abs(dot(direction, lamp_normal)) / math.sqrt(dot(direction, direction))
    return distance_squared / (cos_lamp * area)


#fr random_cosine_direction : un point au hasard dans le disque de rayon 1, remonté à la verticale jusqu'à la sphère.
#fr La racine de r2 répartit les points également sur toute la surface du disque.
#en random_cosine_direction: a random point in the disk of radius 1, raised vertically up to the sphere. The root of r2
#en spreads the points evenly over the whole area of the disk.
def random_cosine_direction():
    r1 = random_double()
    r2 = random_double()
    phi = 2 * math.pi * r1
    x = math.cos(phi) * math.sqrt(r2)
    y = math.sin(phi) * math.sqrt(r2)
    z = math.sqrt(1 - r2)
    return x, y, z


#fr make_onb : trois axes de longueur 1, perpendiculaires entre eux, dont le troisième suit la normale. a est un axe
#fr quelconque, pourvu qu'il ne soit pas aligné avec elle : le produit vectoriel de deux vecteurs alignés est nul.
#en make_onb: three axes of length 1, perpendicular to each other, the third one following the normal. a is any axis,
#en as long as it is not aligned with it: the cross product of two aligned vectors is zero.
def make_onb(normal):
    w = unit_vector(normal)
    a = np.array([0.0, 1.0, 0.0]) if abs(w[0]) > 0.9 else np.array([1.0, 0.0, 0.0])
    v = unit_vector(cross(w, a))
    u = cross(w, v)
    return u, v, w


#fr Le rebond : x pas le long de u, y le long de v, z le long de la normale.
#en The bounce: x steps along u, y along v, z along the normal.
def random_on_cosine(normal):
    u, v, w = make_onb(normal)
    x, y, z = random_cosine_direction()
    return u * x + v * y + w * z


black = np.array([0.0, 0.0, 0.0])


#fr La part des rebonds envoyés vers la lampe. Les autres suivent le cosinus.
#en The share of the bounces sent to the lamp. The others follow the cosine.
# @fin


share = 0.5

#fr La scène : le grand bloc, et une sphère de verre d'indice 1.5 à la place du petit.
#en The scene: the tall block, and a glass sphere of index 1.5 in place of the small one.
blocks = blocks[:1]
ball_center, ball_radius = np.array([190.0, 90.0, 190.0]), 90.0
glass = ("glass", 1.5)


#fr hit_scene : la recherche des leçons précédentes, puis la sphère. Le dernier résultat dit si le rayon entre.
#en hit_scene: the search of the previous lessons, then the sphere. The last result says whether the ray goes in.
def hit_scene(origin, direction):
    t_closest, normal, material = hit_closest(origin, direction)
    t = hit_sphere(ball_center, ball_radius, origin, direction, t_min, t_closest)
    if t is None:
        return t_closest, normal, material, True
    outward = (origin + t * direction - ball_center) * (1.0 / ball_radius)
    front_face = dot(direction, outward) < 0
    return t, outward if front_face else -outward, glass, front_face


#fr ball_cone : le cosinus au bord du cône qui contient la sphère, vue de point. max évite la racine d'un nombre négatif,
#fr quand un arrondi place le point juste sous la surface de la sphère.
#en ball_cone: the cosine at the edge of the cone that contains the sphere, seen from point. max avoids the root of a
#en negative number, when rounding puts the point just under the surface of the sphere.
def ball_cone(point):
    axis = ball_center - point
    distance_squared = dot(axis, axis)
    return axis, math.sqrt(max(0.0, 1 - ball_radius * ball_radius / distance_squared))


#fr random_to_ball : une direction au hasard dans ce cône. La hauteur cos_theta est tirée entre cos_max et 1.
#en random_to_ball: a random direction in this cone. The height cos_theta is drawn between cos_max and 1.
def random_to_ball(point):
    axis, cos_max = ball_cone(point)
    r1 = random_double()
    r2 = random_double()
    phi = 2 * math.pi * r1
    cos_theta = 1 + r2 * (cos_max - 1)
    sin_theta = math.sqrt(max(0.0, 1 - cos_theta * cos_theta))
    u, v, w = make_onb(axis)
    return u * (math.cos(phi) * sin_theta) + v * (math.sin(phi) * sin_theta) + w * cos_theta


#fr ball_pdf : la même densité dans tout le cône, 0 en dehors.
#en ball_pdf: the same density in the whole cone, 0 outside.
def ball_pdf(point, direction):
    if hit_sphere(ball_center, ball_radius, point, direction, t_min, np.inf) is None:
        return 0.0
    axis, cos_max = ball_cone(point)
    return 1 / (2 * math.pi * (1 - cos_max))


#fr Deux cibles : un tirage choisit laquelle, et leur densité est la moyenne des deux.
#en Two targets: one draw chooses which one, and their density is the average of the two.
def random_mixture(point, normal):
    if random_double() < share:
        if int(random_double() * 2) == 0:
            return random_to_lamp(point)
        return random_to_ball(point)
    return random_on_cosine(normal)


def mixture_pdf(point, normal, direction):
    cosine_pdf = max(0.0, dot(normal, unit_vector(direction)) / math.pi)
    targets_pdf = (lamp_pdf(point, direction) + ball_pdf(point, direction)) / 2
    return (1 - share) * cosine_pdf + share * targets_pdf


#fr Le verre garde la direction de sa réflexion ou de sa réfraction : ni densité, ni division.
#en Glass keeps the direction of its reflection or refraction: no density, no division.
def color_seen(origin, direction, depth):
    if depth <= 0:
        return black
    t, normal, material, front_face = hit_scene(origin, direction)
    if material is None:
        return black
    kind, color = material
    if kind == "light":
        return color if dot(direction, normal) < 0 else black
    point = origin + t * direction
    if kind == "glass":
        bounce = bounce_on_glass(direction, normal, front_face, color)
        return color_seen(point, bounce, depth - 1)
    if dot(direction, normal) >= 0:
        normal = -normal
    bounce = random_mixture(point, normal)
    pdf_value = mixture_pdf(point, normal, bounce)
    scattering = scattering_pdf(normal, bounce)
    if scattering <= 0 or pdf_value <= 0:
        return black
    weight = scattering / pdf_value
    return color * weight * color_seen(point, bounce, depth - 1)


# @reprise 27
sensor_width = 9.0
sensor_height = 9.0
image_width = 32
image_height = max(1, int(image_width / (sensor_width / sensor_height)))

lookfrom = np.array([278.0, 278.0, -800.0])
lookat = np.array([278.0, 278.0, 0.0])
vup = np.array([0.0, 1.0, 0.0])
vfov = 40.0
defocus_angle = 0.0
focus_dist = 800.0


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


#fr get_ray rend maintenant deux choses : une origine sur le disque, et la direction qui va de cette
#fr origine au point du pixel sur le plan de netteté.
#en get_ray now returns two things: an origin on the disk, and the direction from that origin to the
#en point of the pixel on the focus plane.
def get_ray(i, j):
    offset_x, offset_y = sample_square()
    pixel_sample = pixel00 + (i + offset_x) * pixel_delta_u + (j + offset_y) * pixel_delta_v
    origin = eye
    if defocus_angle > 0:
        x, y = random_in_unit_disk()
        origin = eye + disk_u * x + disk_v * y
    return origin, pixel_sample - origin


#fr La boucle de rendu : chaque rayon part de sa propre origine.
#en The render loop: each ray leaves from its own origin.
image = [[[0.0, 0.0, 0.0] for i in range(image_width)] for j in range(image_height)]
for j in range(image_height):
    for i in range(image_width):
        pixel_color = np.array([0.0, 0.0, 0.0])
        for s in range(samples_per_pixel):
            rng_state = sample_seed(j * image_width + i, s)
            origin, direction = get_ray(i, j)
            pixel_color += color_seen(origin, direction, max_depth)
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
