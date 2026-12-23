#fr Étape 22 : Monte-Carlo (tome 3, chapitre 2). Estimer une valeur avec des tirages au hasard, mesurer
#fr de combien on se trompe, puis répartir les mêmes tirages dans une grille pour se tromper moins.
#en Step 22: Monte Carlo (book 3, chapter 2). Estimate a value with random draws, measure how far off
#en we are, then spread the same draws over a grid to be less wrong.
import math

# @reprise 5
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
# @fin


#fr Une liste de valeurs, une par point tiré : 4 s'il tombe dans le cercle, 0 sinon. Le carré va de -1 à 1,
#fr sa surface est 4 ; celle du cercle est π. La moyenne des valeurs approche donc π.
#en A list of values, one per point drawn: 4 if it falls inside the circle, 0 otherwise. The square goes
#en from -1 to 1, its area is 4; that of the circle is π. So the mean of the values approaches π.
def draw_plain(n):
    values = []
    for _ in range(n):
        x = 2 * random_double() - 1
        y = 2 * random_double() - 1
        values.append(4 if x * x + y * y < 1 else 0)
    return values


#fr Les mêmes tirages, un par case d'une grille side × side : i et j choisissent la case, random_double()
#fr la place dans la case. Aucun coin du carré n'est oublié, aucun n'est surchargé.
#en The same draws, one per cell of a side × side grid: i and j choose the cell, random_double() the place
#en in the cell. No corner of the square is forgotten, none is overcrowded.
def draw_stratified(side):
    values = []
    for j in range(side):
        for i in range(side):
            x = 2 * (i + random_double()) / side - 1
            y = 2 * (j + random_double()) / side - 1
            values.append(4 if x * x + y * y < 1 else 0)
    return values


#fr L'estimation est la moyenne. L'écart type dit de combien un seul tirage s'éloigne de la moyenne.
#en The estimate is the mean. The standard deviation says how far a single draw is from the mean.
def average(values):
    return sum(values) / len(values)


def spread(values):
    mean = average(values)
    return math.sqrt(sum((value - mean) ** 2 for value in values) / len(values))


#fr Seize fois plus de tirages à chaque ligne : sans grille, l'erreur attendue est divisée par quatre.
#en Sixteen times more draws on each line: without a grid, the expected error is divided by four.
results = {}
for side in (4, 16, 64):
    n = side * side
    rng_state = sample_seed(0, 0)
    values = draw_plain(n)
    rng_state = sample_seed(0, 0)
    values_grid = draw_stratified(side)
    results[f"plain {n}"] = average(values)
    results[f"stratified {n}"] = average(values_grid)
    results["spread"] = spread(values)
    expected_error = spread(values) / math.sqrt(n)
    print(f"{n:5d}  {average(values):.4f}  ±{expected_error:.4f}   {average(values_grid):.4f}   π = {math.pi:.4f}")
