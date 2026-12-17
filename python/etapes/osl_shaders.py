#fr Leçon bonus : OSL dans ce moteur. Un shader ne rend pas une couleur, il rend Ci : un arbre de
#fr closures pondérées. L'adaptateur l'aplatit en lobes, en choisit un au prorata de son poids, le
#fr tire, et divise par la probabilité du choix. L'intégrateur ne voit que (direction, atténuation).
#en Bonus lesson: OSL in this engine. A shader does not return a colour, it returns Ci: a tree of
#en weighted closures. The adapter flattens it into lobes, picks one in proportion to its weight,
#en samples it, and divides by the probability of the choice. The integrator only sees (direction, attenuation).
import numpy as np

#fr Les closures du livre (chapitres 9 à 11), déjà écrites dans le paquet : chacune rend une
#fr direction de sortie et son poids propre, ou None si le rayon est absorbé.
#en The book's closures (chapters 9 to 11), already written in the package: each returns an
#en outgoing direction and its own weight, or None when the ray is absorbed.
from rtweekend.rng import Rng
from rtweekend.shading import SAMPLERS

ONE = np.array([1.0, 1.0, 1.0])


#fr L'arbre Ci, en tuples : une closure (nom, paramètre), un produit (poids × arbre), une somme.
#fr Comme en OSL, la couleur n'est pas un paramètre de la closure : c'est le poids posé devant.
#en The Ci tree, as tuples: a closure (name, parameter), a product (weight × tree), a sum.
#en As in OSL, the colour is not a parameter of the closure: it is the weight in front of it.
def closure(name, param):
    return ("closure", name, param, ONE)


def mul(w, c):
    return ("mul", w if isinstance(w, np.ndarray) else np.array([w, w, w]), c)


def add(a, b):
    return ("add", a, b)


#fr Deux shaders. matte_metal additionne un diffus et un reflet ; glass lit backfacing pour savoir
#fr si le rayon entre dans le verre (eta = 1 / ior) ou en sort (eta = ior).
#en Two shaders. matte_metal adds a diffuse and a reflection; glass reads backfacing to know
#en whether the ray enters the glass (eta = 1 / ior) or leaves it (eta = ior).
def matte_metal(sg, Cs, Cm, fuzz, metal_weight):
    return add(
        mul(1 - metal_weight, mul(Cs, closure("diffuse", "lambert"))),
        mul(metal_weight, mul(Cm, closure("reflection", fuzz))),
    )


def glass(sg, Cs, ior):
    eta = ior if sg["backfacing"] else 1.0 / ior
    return mul(Cs, closure("dielectric", eta))


#fr Aplatir l'arbre : un produit multiplie le poids accumulé, une somme juxtapose ses deux branches.
#fr Il reste une liste de lobes (nom, paramètre, poids w_k).
#en Flatten the tree: a product multiplies the accumulated weight, a sum lays its two branches side by side.
#en What is left is a list of lobes (name, parameter, weight w_k).
def flatten(c, weight=ONE, out=None):
    if out is None:
        out = []
    if c[0] == "mul":
        return flatten(c[2], weight * c[1], out)
    if c[0] == "add":
        flatten(c[1], weight, out)
        return flatten(c[2], weight, out)
    out.append((c[1], c[2], weight * c[3]))
    return out


#fr La moyenne des trois canaux : un seul nombre pour comparer des poids colorés.
#en The mean of the three channels: a single number to compare coloured weights.
def mean(c):
    return float((c[0] + c[1] + c[2]) / 3)


#fr Choisir un lobe au prorata de son poids : p_k = moyenne(w_k) / total. Avec un seul lobe, aucun
#fr tirage : les matériaux du livre gardent ainsi exactement la suite de tirages du livre.
#en Pick a lobe in proportion to its weight: p_k = mean(w_k) / total. With a single lobe, no draw:
#en the book's materials keep the book's exact sequence of random numbers.
def sample_lobes(lobes, dir_in, n, rng):
    if not lobes:
        return None
    chosen, probability = 0, 1.0
    if len(lobes) > 1:
        total = 0.0
        for lobe in lobes:
            total += max(0.0, mean(lobe[2]))
        if total <= 0:
            return None
        #fr Un point au hasard sur la longueur totale ; le lobe choisi est celui où il tombe.
        #en A random point along the total length; the chosen lobe is the one it falls into.
        point = rng.random() * total
        chosen = len(lobes) - 1
        cumulative = 0.0
        for k, lobe in enumerate(lobes):
            cumulative += max(0.0, mean(lobe[2]))
            if point < cumulative:
                chosen = k
                break
        probability = max(0.0, mean(lobes[chosen][2])) / total
        if probability <= 0:
            return None
    #fr Tirer le lobe choisi, puis diviser son poids par la probabilité : l'atténuation w_k / p_k.
    #en Sample the chosen lobe, then divide its weight by the probability: the attenuation w_k / p_k.
    name, param, weight = lobes[chosen]
    s = SAMPLERS[name](dir_in, n, rng, param)
    if s is None:
        return None
    direction, own = s
    w = weight * own
    return direction, (w if probability == 1.0 else w * (1.0 / probability)), chosen


#fr L'exemple de l'onglet Formule : metal_weight = 0.3, un gris mat et un métal clair.
#en The example of the Formula tab: metal_weight = 0.3, a matte grey and a light metal.
Cs = np.array([0.5, 0.5, 0.5])
Cm = np.array([0.8, 0.8, 0.8])
lobes = flatten(matte_metal({"backfacing": False}, Cs, Cm, 0.0, 0.3))
total = sum(mean(w) for _, _, w in lobes)
for k, (name, param, w) in enumerate(lobes):
    print(f"lobe {k} {name}: w = {w}, p = {mean(w) / total:.4f}")

#fr Beaucoup de tirages : chaque lobe est suivi au prorata de p_k, et l'atténuation moyenne vaut la
#fr somme des poids (0.59), comme si on avait suivi les deux lobes à la fois.
#en Many draws: each lobe is followed in proportion to p_k, and the mean attenuation equals the
#en sum of the weights (0.59), as if both lobes had been followed at once.
n = np.array([0.0, 1.0, 0.0])
dir_in = np.array([0.6, -0.8, 0.0])
draws = [0, 0]
attenuation = np.zeros(3)
N = 10000
for s in range(N):
    result = sample_lobes(lobes, dir_in, n, Rng(s + 1))
    if result is None:
        continue
    direction, att, k = result
    draws[k] += 1
    attenuation = attenuation + att
print("tirages / draws:", draws)
print("atténuation moyenne / mean attenuation:", attenuation / N)

#fr Le verre : le même shader rend deux eta, selon la face touchée.
#en Glass: the same shader returns two etas, depending on the face hit.
for backfacing in (False, True):
    (name, eta, w), = flatten(glass({"backfacing": backfacing}, ONE, 1.5))
    print(f"backfacing = {backfacing}: {name}, eta = {eta:.4f}")
