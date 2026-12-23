#fr Étape 23 : les densités de probabilité (tome 3, chapitre 3). La surface sous la courbe x² entre 0 et 2, estimée
#fr avec trois façons de tirer x. Toutes donnent 8/3 ; elles n'ont pas le même bruit.
#en Step 23: probability densities (book 3, chapter 3). The area under the curve x² between 0 and 2, estimated with
#en three ways of drawing x. They all give 8/3; they do not have the same noise.
import math

# @reprise 22
#fr random_double() : un réel au hasard entre 0 (compris) et 1 (exclu), avec le générateur de l'app (PCG).
#fr Une graine fixe redonne la même suite : les cas pratiques rejouent exactement ces tirages.
#en random_double(): a real number at random between 0 (included) and 1 (excluded), with the generator of
#en the app (PCG). A fixed seed gives the same sequence: the worked examples replay exactly these draws.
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


#fr L'estimation est la moyenne. L'écart type dit de combien un seul tirage s'éloigne de la moyenne.
#en The estimate is the mean. The standard deviation says how far a single draw is from the mean.
def average(values):
    return sum(values) / len(values)


def spread(values):
    mean = average(values)
    return math.sqrt(sum((value - mean) ** 2 for value in values) / len(values))
# @fin


#fr La fonction dont on cherche la surface.
#en The function whose area we are looking for.
def f(x):
    return x * x


#fr Chaque densité a deux fonctions. icd transforme un nombre au hasard entre 0 et 1 en un x entre 0 et 2 ; pdf dit à
#fr quel point cet x est fréquent. La surface sous pdf, de 0 à 2, vaut toujours 1.
#en Each density has two functions. icd turns a random number between 0 and 1 into an x between 0 and 2; pdf says how
#en frequent this x is. The area under pdf, from 0 to 2, is always 1.
def uniform_icd(d):
    return 2 * d


def uniform_pdf(x):
    return 0.5


def linear_icd(d):
    return math.sqrt(4 * d)


def linear_pdf(x):
    return x / 2


def quadratic_icd(d):
    return 2 * d ** (1 / 3)


def quadratic_pdf(x):
    return (3 / 8) * x * x


#fr L'estimation : tirer x avec icd, puis diviser f(x) par la densité. Un endroit tiré deux fois plus souvent compte
#fr deux fois moins à chaque fois.
#en The estimate: draw x with icd, then divide f(x) by the density. A place drawn twice as often counts half as much
#en each time.
def draw_values(icd, pdf, n):
    values = []
    for _ in range(n):
        x = icd(random_double())
        values.append(f(x) / pdf(x))
    return values


#fr La dernière densité a la même forme que f : f(x) / pdf(x) vaut 8/3 à chaque tirage. Il n'y a plus de bruit.
#en The last density has the same shape as f: f(x) / pdf(x) is 8/3 at every draw. There is no noise left.
densities = {
    "uniform": (uniform_icd, uniform_pdf),
    "linear": (linear_icd, linear_pdf),
    "quadratic": (quadratic_icd, quadratic_pdf),
}
results = {}
for name, (icd, pdf) in densities.items():
    rng_state = sample_seed(0, 0)
    values = draw_values(icd, pdf, 1000)
    results[f"{name} estimate"] = average(values)
    results[f"{name} spread"] = spread(values)
    print(f"{name:10s} {average(values):.4f}   spread {spread(values):.4f}")
