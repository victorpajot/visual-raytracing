/**
 * Les opérations du parcours, déclarées une seule fois (FR / EN) et citées par id depuis les leçons
 * (`FormulaSection.ops`). La page /<langue>/operations les présente toutes : ce que fait chacune,
 * sa règle, un exemple chiffré et le mot employé en production. Une leçon n'en garde qu'une ligne,
 * avec un lien vers l'entrée (Victor, 2026-12-14).
 *
 * Ajouter une opération = ajouter une entrée ici ; la citer dans une leçon = `{ op: '<id>' }`.
 */
import type { Locale } from './types';

/** Famille de l'opération, pour grouper la page. */
export type OpGroup = 'vector' | 'number' | 'range';

export interface OperationText {
  /** Le symbole, tel qu'il apparaît dans les formules (en police mono). */
  sym: string;
  /** Le nom, en minuscules (« le produit scalaire »). */
  name: string;
  /** Ce qu'elle fait, en une phrase : la ligne reprise dans les leçons. */
  what: string;
  /** La règle, en mono ; les morceaux séparés par trois espaces passent à la ligne un par un. */
  rule: string;
  /** Un exemple chiffré, une ligne par calcul (lignes séparées par une ligne vide). */
  example: string;
  /** Le mot de production (Houdini, Nuke, numpy) et ce qu'il faut savoir. */
  prod: string;
}

export interface Operation {
  /** Identifiant stable, utilisé dans l'ancre (#op-<id>) et dans les leçons. */
  id: string;
  group: OpGroup;
  texts: Record<Locale, OperationText>;
  /** Étapes qui l'emploient sans la citer dans « Les opérations » (ex. le fit dans un cas pratique de l'étape 2). */
  usedIn?: string[];
}

export const operations = [
  {
    id: 'scale',
    group: 'vector',
    usedIn: ['normales'],
    texts: {
      fr: {
        sym: 't · v',
        name: 'multiplier un vecteur par un nombre',
        what: 'Chaque composante est multipliée par {{lime:t}} : le vecteur garde sa direction, sa longueur est multipliée par {{lime:t}}.',
        rule: 't · [x, y, z] = [t·x, t·y, t·z]',
        example: '2 · [−3, 1, −4] = [−6, 2, −8]\n\n0.5 · [−6, 2, −8] = [−3, 1, −4]',
        prod: "numpy et VEX écrivent `t * v` et font les trois multiplications d'un coup. À ne pas confondre avec le produit scalaire : même point « · », mais deux vecteurs et un nombre en sortie.",
      },
      en: {
        sym: 't · v',
        name: 'multiply a vector by a number',
        what: 'Each component is multiplied by {{lime:t}}: the vector keeps its direction, its length is multiplied by {{lime:t}}.',
        rule: 't · [x, y, z] = [t·x, t·y, t·z]',
        example: '2 · [−3, 1, −4] = [−6, 2, −8]\n\n0.5 · [−6, 2, −8] = [−3, 1, −4]',
        prod: 'numpy and VEX write `t * v` and do the three multiplications at once. Not to be confused with the dot product: same dot “·”, but two vectors in and a number out.',
      },
    },
  },
  {
    id: 'add',
    group: 'vector',
    usedIn: ['normales'],
    texts: {
      fr: {
        sym: 'P + v',
        name: 'ajouter un vecteur à un point',
        what: 'Composante par composante : un point plus un déplacement, on arrive à un autre point.',
        rule: '[x, y, z] + [x′, y′, z′] = [x + x′, y + y′, z + z′]',
        example: '[2, 1, 0] + [−6, 2, −8] = [−4, 3, −8]',
        prod: '`p + v` en numpy comme en VEX. Même règle pour additionner deux couleurs, canal par canal : le Merge « plus » de Nuke.',
      },
      en: {
        sym: 'P + v',
        name: 'add a vector to a point',
        what: 'Component by component: a point plus a move, we land on another point.',
        rule: '[x, y, z] + [x′, y′, z′] = [x + x′, y + y′, z + z′]',
        example: '[2, 1, 0] + [−6, 2, −8] = [−4, 3, −8]',
        prod: '`p + v` in numpy as in VEX. Same rule to add two colours, channel by channel: the “plus” Merge in Nuke.',
      },
    },
  },
  {
    id: 'sub',
    group: 'vector',
    usedIn: ['rayons', 'normales'],
    texts: {
      fr: {
        sym: 'B − A',
        name: 'soustraire deux points',
        what: 'Composante par composante : le résultat est le vecteur qui va de A à B.',
        rule: '[x, y, z] − [x′, y′, z′] = [x − x′, y − y′, z − z′]',
        example: "pixel_center − {{or:œil}} = [−3, 1, −4] − [0, 0, 0] = [−3, 1, −4] : la {{rouge:direction}} du {{rouge:rayon}}\n\n[−3, 1, −4] − [2, 1, 0] = [−5, 0, −4] : le vecteur de [2, 1, 0] à [−3, 1, −4]",
        prod: "`b - a` partout. L'ordre compte : A − B est le vecteur opposé.",
      },
      en: {
        sym: 'B − A',
        name: 'subtract two points',
        what: 'Component by component: the result is the vector that goes from A to B.',
        rule: '[x, y, z] − [x′, y′, z′] = [x − x′, y − y′, z − z′]',
        example: 'pixel_center − {{or:eye}} = [−3, 1, −4] − [0, 0, 0] = [−3, 1, −4]: the {{rouge:ray}} {{rouge:direction}}\n\n[−3, 1, −4] − [2, 1, 0] = [−5, 0, −4]: the vector from [2, 1, 0] to [−3, 1, −4]',
        prod: '`b - a` everywhere. Order matters: A − B is the opposite vector.',
      },
    },
  },
  {
    id: 'dot',
    group: 'vector',
    usedIn: ['normales'],
    texts: {
      fr: {
        sym: 'u·v',
        name: 'le produit scalaire',
        what: "Deux vecteurs → un seul nombre, qui mesure à quel point ils vont dans le même sens : positif s'ils se suivent, nul s'ils sont perpendiculaires, négatif s'ils s'opposent.",
        rule: '[x, y, z]·[x′, y′, z′] = x·x′ + y·y′ + z·z′',
        example: '[0, 2, −4]·[0, 0, −10] = 0 × 0 + 2 × 0 + (−4) × (−10) = 40\n\n[1, 0, 0]·[0, 1, 0] = 0 : perpendiculaires',
        prod: "`dot(u, v)` en VEX et en OSL, `np.dot(u, v)` en numpy. Entre deux vecteurs de longueur 1, il vaut le cosinus de leur angle : c'est le N·L de tout éclairage.",
      },
      en: {
        sym: 'u·v',
        name: 'the dot product',
        what: 'Two vectors → a single number, which measures how much they point the same way: positive if they agree, zero if perpendicular, negative if they oppose.',
        rule: '[x, y, z]·[x′, y′, z′] = x·x′ + y·y′ + z·z′',
        example: '[0, 2, −4]·[0, 0, −10] = 0 × 0 + 2 × 0 + (−4) × (−10) = 40\n\n[1, 0, 0]·[0, 1, 0] = 0: perpendicular',
        prod: '`dot(u, v)` in VEX and OSL, `np.dot(u, v)` in numpy. Between two vectors of length 1 it is the cosine of their angle: the N·L of every lighting model.',
      },
    },
  },
  {
    id: 'length',
    group: 'vector',
    usedIn: ['rayons'],
    texts: {
      fr: {
        sym: 'length(v)',
        name: "la longueur d'un vecteur",
        what: 'Pythagore en 3D : la racine carrée de la somme des carrés des composantes ; son carré, v·v, suffit souvent et évite la racine.',
        rule: 'length(v) = √(x² + y² + z²)   v·v = x² + y² + z²',
        example: 'length([2, 3, 6]) = √(4 + 9 + 36) = √49 = 7\n\n[2, 3, 6]·[2, 3, 6] = 49 : la longueur au carré',
        prod: '`length(v)` en VEX, `np.linalg.norm(v)` en numpy. Pour comparer deux distances, on compare les longueurs au carré (`length2`), sans racine.',
      },
      en: {
        sym: 'length(v)',
        name: 'the length of a vector',
        what: 'Pythagoras in 3D: the square root of the sum of the squared components; its square, v·v, is often enough and avoids the root.',
        rule: 'length(v) = √(x² + y² + z²)   v·v = x² + y² + z²',
        example: 'length([2, 3, 6]) = √(4 + 9 + 36) = √49 = 7\n\n[2, 3, 6]·[2, 3, 6] = 49: the squared length',
        prod: '`length(v)` in VEX, `np.linalg.norm(v)` in numpy. To compare two distances, compare the squared lengths (`length2`), no root needed.',
      },
    },
  },
  {
    id: 'normalize',
    group: 'vector',
    usedIn: ['rayons'],
    texts: {
      fr: {
        sym: 'v / length(v)',
        name: 'normaliser un vecteur',
        what: 'On divise chaque composante par la longueur : même direction, longueur 1 (un vecteur unitaire).',
        rule: 'unit = [x, y, z] / L = [x / L, y / L, z / L]   avec   L = length(v)',
        example: '[2, 3, 6] / 7 = [0.2857, 0.4286, 0.8571]\n\nlength([0.2857, 0.4286, 0.8571]) = 1',
        prod: "`normalize(v)` en VEX comme en OSL, `v / np.linalg.norm(v)` en numpy. Une normale est toujours de longueur 1 ; un vecteur de longueur nulle ne peut pas être normalisé (division par zéro).",
      },
      en: {
        sym: 'v / length(v)',
        name: 'normalize a vector',
        what: 'Divide each component by the length: same direction, length 1 (a unit vector).',
        rule: 'unit = [x, y, z] / L = [x / L, y / L, z / L]   with   L = length(v)',
        example: '[2, 3, 6] / 7 = [0.2857, 0.4286, 0.8571]\n\nlength([0.2857, 0.4286, 0.8571]) = 1',
        prod: '`normalize(v)` in VEX as in OSL, `v / np.linalg.norm(v)` in numpy. A normal always has length 1; a vector of length zero cannot be normalized (division by zero).',
      },
    },
  },
  {
    id: 'sqrt',
    group: 'number',
    usedIn: ['rayons'],
    texts: {
      fr: {
        sym: '√x',
        name: 'la racine carrée',
        what: "Le nombre positif dont le carré vaut x ; elle n'existe que si x ≥ 0.",
        rule: '√x = y   tel que   y² = x   (x ≥ 0)',
        example: "√49 = 7\n\n√20 = 4.472\n\n√(−4) : n'existe pas",
        prod: "`sqrt(x)` partout (VEX, numpy, `math.sqrt` en Python). Un moteur l'évite quand il peut : elle coûte plus cher qu'une multiplication.",
      },
      en: {
        sym: '√x',
        name: 'the square root',
        what: 'The positive number whose square is x; it only exists if x ≥ 0.',
        rule: '√x = y   such that   y² = x   (x ≥ 0)',
        example: '√49 = 7\n\n√20 = 4.472\n\n√(−4): does not exist',
        prod: '`sqrt(x)` everywhere (VEX, numpy, `math.sqrt` in Python). A renderer avoids it when it can: it costs more than a multiplication.',
      },
    },
  },
  {
    id: 'discriminant',
    group: 'number',
    usedIn: ['normales'],
    texts: {
      fr: {
        sym: 'b² − 4ac',
        name: 'le discriminant',
        what: "Un seul nombre dont le signe dit combien de solutions a l'équation a·{{lime:t}}² + b·{{lime:t}} + c = 0 : négatif aucune, nul une, positif deux.",
        rule: 'Δ = b² − 4·a·c   avec h = −b/2 :   h² − a·c, même signe',
        example: '{{lime:t}}² − 6·{{lime:t}} + 5 = 0 : 36 − 20 = 16 > 0 → deux solutions, {{lime:t}} = 1 et {{lime:t}} = 5\n\n{{lime:t}}² − 6·{{lime:t}} + 9 = 0 : 36 − 36 = 0 → une solution, {{lime:t}} = 3\n\n{{lime:t}}² − 6·{{lime:t}} + 13 = 0 : 36 − 52 = −16 < 0 → aucune',
        prod: "Pas de nœud pour lui : c'est le test « touché ou raté » de tout intersecteur de sphère, dans le code de n'importe quel moteur.",
      },
      en: {
        sym: 'b² − 4ac',
        name: 'the discriminant',
        what: 'A single number whose sign says how many solutions the equation a·{{lime:t}}² + b·{{lime:t}} + c = 0 has: negative none, zero one, positive two.',
        rule: 'Δ = b² − 4·a·c   with h = −b/2:   h² − a·c, same sign',
        example: '{{lime:t}}² − 6·{{lime:t}} + 5 = 0: 36 − 20 = 16 > 0 → two solutions, {{lime:t}} = 1 and {{lime:t}} = 5\n\n{{lime:t}}² − 6·{{lime:t}} + 9 = 0: 36 − 36 = 0 → one solution, {{lime:t}} = 3\n\n{{lime:t}}² − 6·{{lime:t}} + 13 = 0: 36 − 52 = −16 < 0 → none',
        prod: 'No node for it: it is the “hit or miss” test of every sphere intersector, in the code of any renderer.',
      },
    },
  },
  {
    id: 'fit',
    group: 'range',
    texts: {
      fr: {
        sym: '(y + 1) / 2',
        name: 'le fit range (remap)',
        what: "Ramène un nombre d'une plage à une autre, ici de −1..1 vers 0..1 : on décale, puis on divise.",
        rule: 'a = (y − min) / (max − min)   ici min = −1 et max = 1 :   a = (y + 1) / 2',
        example: 'y = −1 → a = (−1 + 1) / 2 = 0\n\ny = 0 → a = (0 + 1) / 2 = 0.5\n\ny = 1 → a = (1 + 1) / 2 = 1\n\ny = 0.2 → a = (0.2 + 1) / 2 = 0.6',
        prod: "`fit(y, -1, 1, 0, 1)` en VEX, le nœud Fit Range de Houdini, un Grade ou une Expression dans Nuke, `np.interp` en numpy. Sur une normale, composante par composante : c'est la couleur de l'AOV N.",
      },
      en: {
        sym: '(y + 1) / 2',
        name: 'the fit range (remap)',
        what: 'Brings a number from one range to another, here from −1..1 to 0..1: shift, then divide.',
        rule: 'a = (y − min) / (max − min)   here min = −1 and max = 1:   a = (y + 1) / 2',
        example: 'y = −1 → a = (−1 + 1) / 2 = 0\n\ny = 0 → a = (0 + 1) / 2 = 0.5\n\ny = 1 → a = (1 + 1) / 2 = 1\n\ny = 0.2 → a = (0.2 + 1) / 2 = 0.6',
        prod: '`fit(y, -1, 1, 0, 1)` in VEX, the Fit Range node in Houdini, a Grade or an Expression in Nuke, `np.interp` in numpy. On a normal, component by component: that is the colour of the N AOV.',
      },
    },
  },
  {
    id: 'mix',
    group: 'range',
    usedIn: ['rayons'],
    texts: {
      fr: {
        sym: '(1 − a) · A + a · B',
        name: 'le mélange (lerp)',
        what: 'Un dosage entre deux valeurs : a = 0 donne A, a = 1 donne B, entre les deux un dégradé, composante par composante pour des couleurs.',
        rule: 'mix(A, B, a) = (1 − a) · A + a · B',
        example: 'a = 0.25, blanc = [1, 1, 1], bleu = [0.5, 0.7, 1]\n\n0.75 · [1, 1, 1] + 0.25 · [0.5, 0.7, 1] = [0.875, 0.925, 1]',
        prod: "`lerp(A, B, a)` en VEX, `mix` en OSL et en GLSL, le nœud Mix d'un shader ; dans Nuke, un Dissolve ou le curseur mix d'un Merge.",
      },
      en: {
        sym: '(1 − a) · A + a · B',
        name: 'the mix (lerp)',
        what: 'A blend between two values: a = 0 gives A, a = 1 gives B, in between a gradient, component by component for colours.',
        rule: 'mix(A, B, a) = (1 − a) · A + a · B',
        example: 'a = 0.25, white = [1, 1, 1], blue = [0.5, 0.7, 1]\n\n0.75 · [1, 1, 1] + 0.25 · [0.5, 0.7, 1] = [0.875, 0.925, 1]',
        prod: '`lerp(A, B, a)` in VEX, `mix` in OSL and GLSL, the Mix node of a shader; in Nuke, a Dissolve or the mix slider of a Merge.',
      },
    },
  },
  {
    id: 'random',
    group: 'number',
    texts: {
      fr: {
        sym: 'random()',
        name: 'un nombre au hasard',
        what: 'Rend un réel au hasard entre 0 (compris) et 1 (exclu), différent à chaque appel ; pour une plage min..max : min + (max − min) · random().',
        rule: '0 ≤ random() < 1   random_double(min, max) = min + (max − min) · random()',
        example: 'random() = 0.6699\n\nrandom() − 0.5 = 0.1699 (entre −0.5 et 0.5)\n\n−1 + 2 · random() = 0.3398 (entre −1 et 1)',
        prod: "`rand()` en VEX, `random.random()` ou `np.random.random()` en Python, le nœud Random de Nuke. Une graine (seed) fixe redonne la même suite à chaque rendu : c'est ce que fait l'app, pour pouvoir rejouer un {{rouge:rayon}}.",
      },
      en: {
        sym: 'random()',
        name: 'a random number',
        what: 'Returns a real number at random between 0 (included) and 1 (excluded), different on every call; for a range min..max: min + (max − min) · random().',
        rule: '0 ≤ random() < 1   random_double(min, max) = min + (max − min) · random()',
        example: 'random() = 0.6699\n\nrandom() − 0.5 = 0.1699 (between −0.5 and 0.5)\n\n−1 + 2 · random() = 0.3398 (between −1 and 1)',
        prod: '`rand()` in VEX, `random.random()` or `np.random.random()` in Python, the Random node in Nuke. A fixed seed gives the same sequence on every render: that is what the app does, so that a {{rouge:ray}} can be replayed.',
      },
    },
  },
  {
    id: 'mul_color',
    group: 'number',
    texts: {
      fr: {
        sym: 'couleur · couleur',
        name: 'multiplier deux couleurs',
        what: "Canal par canal : le rouge par le rouge, le vert par le vert, le bleu par le bleu. C'est ainsi qu'un albedo réduit la lumière reçue.",
        rule: '[r, g, b] · [r′, g′, b′] = [r · r′, g · g′, b · b′]',
        example: 'le ciel [0.6, 0.8, 1] sur un albedo [0.5, 0.5, 0.1]\n\n[0.6 · 0.5, 0.8 · 0.5, 1 · 0.1] = [0.3, 0.4, 0.1]\n\nle bleu est presque entièrement absorbé',
        prod: "Un Merge en mode multiply dans Nuke, ou un node multiply dans un shader.",
      },
      en: {
        sym: 'colour · colour',
        name: 'multiply two colours',
        what: 'Channel by channel: red by red, green by green, blue by blue. This is how an albedo reduces the light received.',
        rule: '[r, g, b] · [r′, g′, b′] = [r · r′, g · g′, b · b′]',
        example: 'the sky [0.6, 0.8, 1] on an albedo [0.5, 0.5, 0.1]\n\n[0.6 · 0.5, 0.8 · 0.5, 1 · 0.1] = [0.3, 0.4, 0.1]\n\nblue is almost entirely absorbed',
        prod: 'A Merge set to multiply in Nuke, or a multiply node in a shader.',
      },
    },
  },
  {
    id: 'average',
    group: 'vector',
    texts: {
      fr: {
        sym: '(c_0 + … + c_N−1) / N',
        name: 'la moyenne',
        what: 'La somme des N valeurs, divisée par N ; pour des couleurs, composante par composante.',
        rule: 'moyenne = (c_0 + c_1 + … + c_N−1) / N   = somme · (1 / N)',
        example: 'N = 4\n\n[0.6231, 0.7738, 1] + [0.622, 0.7732, 1] + [0.5805, 0.9126, 0.7706] + [0.5298, 0.8427, 0.8628] = [2.355, 3.302, 3.633]\n\n[2.355, 3.302, 3.633] / 4 = [0.5888, 0.8256, 0.9084]',
        prod: "`np.mean(colors, axis=0)` en numpy, `avg` en VEX. C'est le cœur du Monte Carlo : une moyenne de tirages au hasard, dont le bruit baisse avec N (quatre fois plus de samples, deux fois moins de bruit).",
      },
      en: {
        sym: '(c_0 + … + c_N−1) / N',
        name: 'the mean',
        what: 'The sum of the N values, divided by N; for colours, component by component.',
        rule: 'mean = (c_0 + c_1 + … + c_N−1) / N   = sum · (1 / N)',
        example: 'N = 4\n\n[0.6231, 0.7738, 1] + [0.622, 0.7732, 1] + [0.5805, 0.9126, 0.7706] + [0.5298, 0.8427, 0.8628] = [2.355, 3.302, 3.633]\n\n[2.355, 3.302, 3.633] / 4 = [0.5888, 0.8256, 0.9084]',
        prod: '`np.mean(colors, axis=0)` in numpy, `avg` in VEX. This is the heart of Monte Carlo: a mean of random draws, whose noise drops with N (four times more samples, half the noise).',
      },
    },
  },
  {
    id: 'clamp',
    group: 'range',
    texts: {
      fr: {
        sym: 'clamp(x, 0, 1)',
        name: 'le clamp',
        what: "Ramène un nombre dans une plage : en dessous du minimum il prend le minimum, au-dessus du maximum il prend le maximum, entre les deux il ne change pas.",
        rule: 'clamp(x, min, max) = min si x < min   max si x > max   x sinon',
        example: 'clamp(0.5888, 0, 1) = 0.5888\n\nclamp(1.3, 0, 1) = 1\n\nclamp(−0.2, 0, 1) = 0',
        prod: "`clamp` en VEX et en OSL, `np.clip` en numpy, le nœud Clamp de Nuke. Un clamp avant d'écrire un fichier 8 bits ; en EXR flottant, on garde les valeurs au-dessus de 1.",
      },
      en: {
        sym: 'clamp(x, 0, 1)',
        name: 'the clamp',
        what: 'Brings a number into a range: below the minimum it takes the minimum, above the maximum it takes the maximum, in between it is unchanged.',
        rule: 'clamp(x, min, max) = min if x < min   max if x > max   x otherwise',
        example: 'clamp(0.5888, 0, 1) = 0.5888\n\nclamp(1.3, 0, 1) = 1\n\nclamp(−0.2, 0, 1) = 0',
        prod: '`clamp` in VEX and OSL, `np.clip` in numpy, the Clamp node in Nuke. A clamp before writing an 8-bit file; in floating-point EXR, values above 1 are kept.',
      },
    },
  },
  {
    id: 'random_in_unit_disk',
    group: 'vector',
    texts: {
      fr: {
        sym: 'random_in_unit_disk()',
        name: 'un point au hasard dans un disque',
        what: 'Donne deux nombres x et y : un point tiré dans un disque de rayon 1, avec la même chance partout.',
        rule: 'tirer x et y entre −1 et 1 ; recommencer tant que x² + y² ≥ 1',
        example: '[0.9, −0.7] : 0.81 + 0.49 = 1.3, hors du disque, on recommence\n\n[0.5, −0.6] : 0.25 + 0.36 = 0.61, dans le disque, on le garde',
        prod: "`sample_circle_uniform()` en VEX. Les moteurs de production tirent dans un polygone quand le diaphragme a des lamelles, et c'est la forme du bokeh.",
      },
      en: {
        sym: 'random_in_unit_disk()',
        name: 'a random point in a disk',
        what: 'Gives two numbers x and y: a point drawn in a disk of radius 1, with the same chance everywhere.',
        rule: 'draw x and y between −1 and 1; start again as long as x² + y² ≥ 1',
        example: '[0.9, −0.7]: 0.81 + 0.49 = 1.3, outside the disk, start again\n\n[0.5, −0.6]: 0.25 + 0.36 = 0.61, inside the disk, keep it',
        prod: '`sample_circle_uniform()` in VEX. Production renderers draw in a polygon when the aperture has blades, and that is the shape of the bokeh.',
      },
    },
  },
  {
    id: 'random_unit_vector',
    group: 'vector',
    texts: {
      fr: {
        sym: 'random_unit_vector()',
        name: 'une direction au hasard',
        what: "Un vecteur de longueur 1 tiré au hasard, sans direction préférée : toutes les directions de l'espace sont aussi probables.",
        rule: 'p = [random(−1, 1), random(−1, 1), random(−1, 1)]   gardé si 0 < |p|² ≤ 1, sinon on retire   résultat = p / |p|',
        example: 'p = [0.9, −0.8, 0.5] : |p|² = 0.81 + 0.64 + 0.25 = 1.7 > 1, rejeté\n\np = [0.6, −0.6, 0.3] : |p|² = 0.36 + 0.36 + 0.09 = 0.81, gardé\n\n|p| = √0.81 = 0.9\n\nrandom_unit_vector = [0.6, −0.6, 0.3] / 0.9 = [0.6667, −0.6667, 0.3333]',
        prod: "Le tirage par rejet du livre : un point dans le cube, gardé s'il est dans la boule, puis normalisé (sans le rejet, les coins du cube seraient favorisés). `sample_sphere` en VEX, `random_unit_vector` en numpy maison ; en OSL, les closures tirent elles-mêmes leurs directions.",
      },
      en: {
        sym: 'random_unit_vector()',
        name: 'a random direction',
        what: 'A vector of length 1 drawn at random, with no preferred direction: every direction in space is equally likely.',
        rule: 'p = [random(−1, 1), random(−1, 1), random(−1, 1)]   kept if 0 < |p|² ≤ 1, else draw again   result = p / |p|',
        example: 'p = [0.9, −0.8, 0.5]: |p|² = 0.81 + 0.64 + 0.25 = 1.7 > 1, rejected\n\np = [0.6, −0.6, 0.3]: |p|² = 0.36 + 0.36 + 0.09 = 0.81, kept\n\n|p| = √0.81 = 0.9\n\nrandom_unit_vector = [0.6, −0.6, 0.3] / 0.9 = [0.6667, −0.6667, 0.3333]',
        prod: 'The book’s rejection sampling: a point in the cube, kept if it lies inside the ball, then normalised (without the rejection, the corners of the cube would be favoured). `sample_sphere` in VEX, a home-made `random_unit_vector` in numpy; in OSL, closures draw their own directions.',
      },
    },
  },
  {
    id: 'random_on_hemisphere',
    group: 'vector',
    texts: {
      fr: {
        sym: 'random_on_hemisphere(n)',
        name: 'une direction au hasard du côté de la normale',
        what: "Une direction au hasard, retournée si elle part sous la surface : le produit scalaire avec la {{turquoise:normale}} dit de quel côté elle est.",
        rule: 'u = random_unit_vector()   u · n > 0 → u   sinon → −u',
        example: 'n = [0, 1, 0], u = [0.6, −0.8, 0]\n\nu · n = 0.6 × 0 + (−0.8) × 1 + 0 × 0 = −0.8 < 0\n\nrandom_on_hemisphere = −u = [−0.6, 0.8, 0]',
        prod: "Le rebond diffus du chapitre 9.1, uniforme sur l'hémisphère. Le chapitre 9.4 le remplace par Lambert (normale + vecteur unitaire au hasard, lobe en cosinus) : la closure `diffuse` d'OSL, le BSDF diffus de MaterialX.",
      },
      en: {
        sym: 'random_on_hemisphere(n)',
        name: 'a random direction on the side of the normal',
        what: 'A random direction, flipped if it heads below the surface: the dot product with the {{turquoise:normal}} says which side it is on.',
        rule: 'u = random_unit_vector()   u · n > 0 → u   otherwise → −u',
        example: 'n = [0, 1, 0], u = [0.6, −0.8, 0]\n\nu · n = 0.6 × 0 + (−0.8) × 1 + 0 × 0 = −0.8 < 0\n\nrandom_on_hemisphere = −u = [−0.6, 0.8, 0]',
        prod: 'The diffuse bounce of chapter 9.1, uniform over the hemisphere. Chapter 9.4 replaces it with Lambert (normal + random unit vector, cosine lobe): OSL’s `diffuse` closure, MaterialX’s diffuse BSDF.',
      },
    },
  },
  {
    id: 'random_on_cosine',
    group: 'vector',
    texts: {
      fr: {
        sym: 'random_on_cosine(n)',
        name: 'une direction au hasard serrée autour de la normale',
        what: "Le rebond d'une surface mate selon Lambert : on ajoute une direction au hasard à la {{turquoise:normale}}, ce qui rapproche le résultat de la {{turquoise:normale}}.",
        rule: 'u = random_unit_vector()   random_on_cosine(n) = n + u   (si la somme s’annule, on garde n)',
        example: 'n = [0, 1, 0], u = [0.6, −0.8, 0]\n\ndirection = [0 + 0.6, 1 + (−0.8), 0 + 0] = [0.6, 0.2, 0]\n\nu = [0.6, 0.8, 0] donnerait [0.6, 1.8, 0] : presque la normale, bien plus probable',
        prod: "Le lobe en cosinus : la densité des directions suit le cosinus de l'angle à la {{turquoise:normale}}. C'est ce que fait la closure `diffuse(N)` d'OSL, le nœud `oren_nayar_diffuse_bsdf` de MaterialX à rugosité nulle, et la `diffuseColor` d'un `UsdPreviewSurface`.",
      },
      en: {
        sym: 'random_on_cosine(n)',
        name: 'a random direction gathered around the normal',
        what: 'The bounce of a matte surface according to Lambert: a random direction is added to the {{turquoise:normal}}, which pulls the result towards the {{turquoise:normal}}.',
        rule: 'u = random_unit_vector()   random_on_cosine(n) = n + u   (if the sum vanishes, keep n)',
        example: 'n = [0, 1, 0], u = [0.6, −0.8, 0]\n\ndirection = [0 + 0.6, 1 + (−0.8), 0 + 0] = [0.6, 0.2, 0]\n\nu = [0.6, 0.8, 0] would give [0.6, 1.8, 0]: almost the normal, and far more likely',
        prod: 'The cosine lobe: the density of directions follows the cosine of the angle to the {{turquoise:normal}}. That is what OSL’s `diffuse(N)` closure does, MaterialX’s `oren_nayar_diffuse_bsdf` node at zero roughness, and the `diffuseColor` of a `UsdPreviewSurface`.',
      },
    },
  },
  {
    id: 'linear_to_gamma',
    group: 'range',
    texts: {
      fr: {
        sym: 'linear_to_gamma(x)',
        name: 'le passage en gamma',
        what: "Encode une valeur linéaire pour l'affichage : la racine carrée éclaircit les valeurs sombres, que l'écran assombrit ensuite.",
        rule: 'linear_to_gamma(x) = √x si x > 0   0 sinon   (gamma 2)',
        example: 'linear_to_gamma(0.25) = √0.25 = 0.5\n\nlinear_to_gamma(0.5) = √0.5 = 0.7071\n\nlinear_to_gamma(1) = 1 : le blanc et le noir ne bougent pas',
        prod: "Le workflow linéaire : on calcule en linéaire, on stocke en linéaire (EXR), on encode à l'affichage. Le livre prend gamma 2 (une racine carrée) ; sRGB est une courbe voisine, et en production la conversion passe par une display transform OCIO (sRGB, ACES).",
      },
      en: {
        sym: 'linear_to_gamma(x)',
        name: 'the gamma encoding',
        what: 'Encodes a linear value for display: the square root brightens the dark values, which the screen then darkens back.',
        rule: 'linear_to_gamma(x) = √x if x > 0   0 otherwise   (gamma 2)',
        example: 'linear_to_gamma(0.25) = √0.25 = 0.5\n\nlinear_to_gamma(0.5) = √0.5 = 0.7071\n\nlinear_to_gamma(1) = 1: white and black do not move',
        prod: 'The linear workflow: compute in linear, store in linear (EXR), encode at display time. The book takes gamma 2 (a square root); sRGB is a nearby curve, and in production the conversion goes through an OCIO display transform (sRGB, ACES).',
      },
    },
  },
  {
    id: 'reflect',
    group: 'vector',
    texts: {
      fr: {
        sym: 'reflect(v, {{turquoise:n}})',
        name: 'le reflet sur une surface',
        what: "Renvoie le vecteur de l'autre côté de la {{turquoise:normale}} : on lui retire deux fois sa part le long de {{turquoise:n}}. Ce qui glissait le long de la surface ne bouge pas.",
        rule: 'reflect(v, n) = v − 2 · (v · n) · n   (n de longueur 1)',
        example: 'v = [0, −1, 0], n = [0, 1, 0]\n\nv · n = −1\n\n2 · (v · n) · n = [0, −2, 0]\n\nreflect = [0, −1, 0] − [0, −2, 0] = [0, 1, 0] : le rayon repart d’où il venait',
        prod: "C'est le reflet spéculaire parfait : `reflect()` en GLSL et en VEX, la closure `reflection(N)` d'OSL. Un vrai métal y ajoute une rugosité, qui étale ce reflet autour de cette direction.",
      },
      en: {
        sym: 'reflect(v, {{turquoise:n}})',
        name: 'the reflection off a surface',
        what: 'Sends the vector back on the other side of the {{turquoise:normal}}: twice its part along {{turquoise:n}} is subtracted. What was sliding along the surface does not move.',
        rule: 'reflect(v, n) = v − 2 · (v · n) · n   (n of length 1)',
        example: 'v = [0, −1, 0], n = [0, 1, 0]\n\nv · n = −1\n\n2 · (v · n) · n = [0, −2, 0]\n\nreflect = [0, −1, 0] − [0, −2, 0] = [0, 1, 0]: the ray leaves the way it came',
        prod: 'This is the perfect specular reflection: `reflect()` in GLSL and VEX, OSL’s `reflection(N)` closure. A real metal adds a roughness, which spreads that reflection around this direction.',
      },
    },
  },
  {
    id: 'refract',
    group: 'vector',
    texts: {
      fr: {
        sym: 'refract(v, {{turquoise:n}}, ratio)',
        name: 'la réfraction, au passage d’une surface',
        what: 'Donne la direction du {{rouge:rayon}} de l’autre côté : sa part le long de la surface est multipliée par le rapport des indices, le reste suit la {{turquoise:normale}}.',
        rule: 'out_perp = ratio · (v + cos θ · n)   out_parallel = −√(1 − |out_perp|²) · n   refract = out_perp + out_parallel   (v et n de longueur 1)',
        example: 'v = [0.6, −0.8, 0], n = [0, 1, 0], ratio = 1 / 1.5 = 0.6667\n\ncos θ = −v · n = 0.8\n\nout_perp = 0.6667 · [0.6, −0.8 + 0.8, 0] = [0.4, 0, 0]\n\nout_parallel = −√(1 − 0.16) · n = [0, −0.9165, 0]\n\nrefract = [0.4, −0.9165, 0] : le rayon se redresse vers la normale',
        prod: "`refract()` en GLSL et en VEX, la closure `refraction(N, eta)` d'OSL. L'indice, c'est l'IOR des shaders : 1.33 pour l'eau, 1.5 pour le verre, 2.4 pour le diamant.",
      },
      en: {
        sym: 'refract(v, {{turquoise:n}}, ratio)',
        name: 'refraction, when crossing a surface',
        what: 'Gives the direction of the {{rouge:ray}} on the other side: its part along the surface is multiplied by the ratio of the indices, the rest follows the {{turquoise:normal}}.',
        rule: 'out_perp = ratio · (v + cos θ · n)   out_parallel = −√(1 − |out_perp|²) · n   refract = out_perp + out_parallel   (v and n of length 1)',
        example: 'v = [0.6, −0.8, 0], n = [0, 1, 0], ratio = 1 / 1.5 = 0.6667\n\ncos θ = −v · n = 0.8\n\nout_perp = 0.6667 · [0.6, −0.8 + 0.8, 0] = [0.4, 0, 0]\n\nout_parallel = −√(1 − 0.16) · n = [0, −0.9165, 0]\n\nrefract = [0.4, −0.9165, 0]: the ray straightens towards the normal',
        prod: '`refract()` in GLSL and VEX, OSL’s `refraction(N, eta)` closure. The index is the IOR of your shaders: 1.33 for water, 1.5 for glass, 2.4 for diamond.',
      },
    },
  },
  {
    id: 'reflectance',
    group: 'number',
    texts: {
      fr: {
        sym: 'reflectance(cos θ, ratio)',
        name: 'la part reflétée (Schlick)',
        what: "La part de lumière qu'une surface transparente reflète : faible de face, elle monte jusqu'à 1 quand le {{rouge:rayon}} arrive à ras.",
        rule: 'r0 = ((1 − ratio) / (1 + ratio))²   reflectance = r0 + (1 − r0) · (1 − cos θ)⁵',
        example: 'ratio = 1 / 1.5 → r0 = (0.3333 / 1.667)² = 0.04\n\nde face, cos θ = 1 : 0.04 + 0.96 · 0⁵ = 0.04, soit 4 %\n\nà 60°, cos θ = 0.5 : 0.04 + 0.96 · 0.5⁵ = 0.07\n\nà ras, cos θ = 0 : 0.04 + 0.96 = 1',
        prod: "C'est le Fresnel des shaders. Schlick remplace les équations exactes par une puissance 5, suffisante pour le verre vu de l'extérieur ; Arnold, RenderMan et MaterialX (`dielectric_bsdf`) calculent le Fresnel exact.",
      },
      en: {
        sym: 'reflectance(cos θ, ratio)',
        name: 'the share reflected (Schlick)',
        what: 'The share of light a transparent surface reflects: low head on, it climbs to 1 when the {{rouge:ray}} comes in at a grazing angle.',
        rule: 'r0 = ((1 − ratio) / (1 + ratio))²   reflectance = r0 + (1 − r0) · (1 − cos θ)⁵',
        example: 'ratio = 1 / 1.5 → r0 = (0.3333 / 1.667)² = 0.04\n\nhead on, cos θ = 1: 0.04 + 0.96 · 0⁵ = 0.04, that is 4%\n\nat 60°, cos θ = 0.5: 0.04 + 0.96 · 0.5⁵ = 0.07\n\ngrazing, cos θ = 0: 0.04 + 0.96 = 1',
        prod: 'This is the Fresnel of your shaders. Schlick replaces the exact equations with a power of 5, good enough for glass seen from outside; Arnold, RenderMan and MaterialX (`dielectric_bsdf`) compute the exact Fresnel.',
      },
    },
  },
  {
    id: 'cross',
    group: 'vector',
    texts: {
      fr: {
        sym: 'a × b',
        name: 'le produit vectoriel, entre deux vecteurs',
        what: "Donne un vecteur perpendiculaire aux deux autres. Sa longueur est l'aire du parallélogramme qu'ils forment : elle est nulle s'ils sont parallèles.",
        rule: '[x, y, z] × [x′, y′, z′] = [y · z′ − z · y′, z · x′ − x · z′, x · y′ − y · x′]',
        example: "[0, 1, 0] × [0, 0, 1] = [1 · 1 − 0 · 0, 0 · 0 − 0 · 1, 0 · 0 − 1 · 0] = [1, 0, 0]\n\nle haut × l'arrière = la droite\n\ndans l'autre ordre : [0, 0, 1] × [0, 1, 0] = [−1, 0, 0], la gauche",
        prod: "`cross()` en VEX et en GLSL, le node crossProduct de Maya. On s'en sert dès qu'il faut un repère : aim constraint, orientation d'instances, tangentes.",
      },
      en: {
        sym: 'a × b',
        name: 'the cross product, between two vectors',
        what: 'Gives a vector perpendicular to the other two. Its length is the area of the parallelogram they form: it is zero if they are parallel.',
        rule: '[x, y, z] × [x′, y′, z′] = [y · z′ − z · y′, z · x′ − x · z′, x · y′ − y · x′]',
        example: '[0, 1, 0] × [0, 0, 1] = [1 · 1 − 0 · 0, 0 · 0 − 0 · 1, 0 · 0 − 1 · 0] = [1, 0, 0]\n\nup × back = right\n\nin the other order: [0, 0, 1] × [0, 1, 0] = [−1, 0, 0], left',
        prod: '`cross()` in VEX and GLSL, Maya’s crossProduct node. It is used whenever a frame is needed: aim constraint, instance orientation, tangents.',
      },
    },
  },
  {
    id: 'tan',
    group: 'number',
    texts: {
      fr: {
        sym: 'tan(angle)',
        name: "la tangente d'un angle",
        what: "Dans un triangle rectangle, le rapport entre le côté opposé à l'angle et le côté qui le touche. Elle relie un angle à deux longueurs.",
        rule: 'tan(angle) = côté opposé / côté adjacent',
        example: 'tan(45°) = 1 : les deux côtés sont égaux\n\ntan(15°) = 0.2679\n\nun demi-capteur de 4 vu sous 15° est à la distance 4 / 0.2679 = 14.93',
        prod: "C'est elle qui convertit un champ de vision en focale dans toutes les caméras 3D. Attention en code : `tan` attend des radians, pas des degrés.",
      },
      en: {
        sym: 'tan(angle)',
        name: 'the tangent of an angle',
        what: 'In a right triangle, the ratio between the side opposite to the angle and the side next to it. It links an angle to two lengths.',
        rule: 'tan(angle) = opposite side / adjacent side',
        example: 'tan(45°) = 1: the two sides are equal\n\ntan(15°) = 0.2679\n\na half sensor of 4 seen under 15° is at a distance of 4 / 0.2679 = 14.93',
        prod: 'It is what converts a field of view into a focal length in every 3D camera. Careful in code: `tan` expects radians, not degrees.',
      },
    },
  },
  {
    id: 'weighted_sum',
    group: 'vector',
    texts: {
      fr: {
        sym: 'Σ wₖ · xₖ',
        name: 'la somme pondérée',
        what: 'Chaque terme est multiplié par son poids, puis tout est additionné ; pour des couleurs, canal par canal.',
        rule: 'Σ wₖ · xₖ = w_0 · x_0 + w_1 · x_1 + … + w_N−1 · x_N−1',
        example: 'w_0 = 0.7, x_0 = [0.5, 0.5, 0.5] ; w_1 = 0.3, x_1 = [0.8, 0.8, 0.8]\n\n0.7 · [0.5, 0.5, 0.5] = [0.35, 0.35, 0.35]\n\n0.3 · [0.8, 0.8, 0.8] = [0.24, 0.24, 0.24]\n\nsomme = [0.59, 0.59, 0.59]',
        prod: "C'est la forme de `Ci` en OSL (`0.7 * diffuse(N) + 0.3 * reflection(N)`), d'un layer de shaders, ou d'un Merge plus en Nuke avec des mix. Quand les poids font 1 à eux tous, c'est un mélange (mix) de plus de deux termes.",
      },
      en: {
        sym: 'Σ wₖ · xₖ',
        name: 'the weighted sum',
        what: 'Each term is multiplied by its weight, then everything is added up; for colours, channel by channel.',
        rule: 'Σ wₖ · xₖ = w_0 · x_0 + w_1 · x_1 + … + w_N−1 · x_N−1',
        example: 'w_0 = 0.7, x_0 = [0.5, 0.5, 0.5]; w_1 = 0.3, x_1 = [0.8, 0.8, 0.8]\n\n0.7 · [0.5, 0.5, 0.5] = [0.35, 0.35, 0.35]\n\n0.3 · [0.8, 0.8, 0.8] = [0.24, 0.24, 0.24]\n\nsum = [0.59, 0.59, 0.59]',
        prod: 'This is the shape of `Ci` in OSL (`0.7 * diffuse(N) + 0.3 * reflection(N)`), of a shader layer stack, or of a plus Merge in Nuke with mix sliders. When the weights add up to 1, it is a mix of more than two terms.',
      },
    },
  },
  {
    id: 'weighted_pick',
    group: 'number',
    texts: {
      fr: {
        sym: 'pₖ, wₖ / pₖ',
        name: 'tirer au prorata du poids',
        what: "Choisit un élément au hasard, avec une chance proportionnelle à son poids, puis divise son poids par cette chance : en moyenne, chacun compte exactement pour son poids.",
        rule: 'pₖ = wₖ / Σ wᵢ   point = random() · Σ wᵢ   k = premier élément dont le cumul dépasse point   valeur = wₖ / pₖ',
        example: 'w_0 = 0.35, w_1 = 0.24, total = 0.59\n\np_0 = 0.35 / 0.59 = 0.5932 ; p_1 = 0.4068\n\nrandom() = 0.7, point = 0.7 · 0.59 = 0.413\n\ncumul : 0.35 (pas encore), puis 0.59 > 0.413 : k = 1\n\nvaleur = w_1 / p_1 = 0.24 / 0.4068 = 0.59',
        prod: "C'est le « lobe sampling » ou « BSDF sampling » des moteurs de production (Arnold, RenderMan, Cycles) : un seul lobe suivi par rayon, divisé par sa probabilité. Le même tirage sert à choisir une lampe parmi plusieurs (light sampling).",
      },
      en: {
        sym: 'pₖ, wₖ / pₖ',
        name: 'draw in proportion to the weight',
        what: 'Picks an element at random, with a chance proportional to its weight, then divides its weight by that chance: on average, each one counts exactly for its weight.',
        rule: 'pₖ = wₖ / Σ wᵢ   point = random() · Σ wᵢ   k = first element whose running sum exceeds point   value = wₖ / pₖ',
        example: 'w_0 = 0.35, w_1 = 0.24, total = 0.59\n\np_0 = 0.35 / 0.59 = 0.5932; p_1 = 0.4068\n\nrandom() = 0.7, point = 0.7 · 0.59 = 0.413\n\nrunning sum: 0.35 (not yet), then 0.59 > 0.413: k = 1\n\nvalue = w_1 / p_1 = 0.24 / 0.4068 = 0.59',
        prod: 'This is the “lobe sampling” or “BSDF sampling” of production renderers (Arnold, RenderMan, Cycles): one lobe followed per ray, divided by its probability. The same draw picks one light among several (light sampling).',
      },
    },
  },
  {
    id: 'min_max',
    group: 'range',
    texts: {
      fr: {
        sym: 'min(a, b), max(a, b)',
        name: 'le plus petit, le plus grand',
        what: 'min garde le plus petit des nombres donnés, max le plus grand.',
        rule: 'min(a, b) = a si a < b, sinon b   max(a, b) = a si a > b, sinon b',
        example: 'min(2, 3, 3) = 2\n\nmax(1, 0.5, 0) = 1\n\nles intervalles [1, 2] et [0.5, 3] ont en commun [max(1, 0.5), min(2, 3)] = [1, 2]',
        prod: "`min` et `max` en VEX, `np.minimum` et `np.maximum` pour des tableaux numpy ; dans Nuke, les opérations min et max d'un Merge. Un clamp est un min suivi d'un max.",
      },
      en: {
        sym: 'min(a, b), max(a, b)',
        name: 'the smallest, the largest',
        what: 'min keeps the smallest of the given numbers, max the largest.',
        rule: 'min(a, b) = a if a < b, else b   max(a, b) = a if a > b, else b',
        example: 'min(2, 3, 3) = 2\n\nmax(1, 0.5, 0) = 1\n\nthe intervals [1, 2] and [0.5, 3] share [max(1, 0.5), min(2, 3)] = [1, 2]',
        prod: '`min` and `max` in VEX, `np.minimum` and `np.maximum` for numpy arrays; in Nuke, the min and max operations of a Merge. A clamp is a min followed by a max.',
      },
    },
  },
  {
    id: 'floor',
    group: 'number',
    texts: {
      fr: {
        sym: 'floor(x)',
        name: "l'entier juste en dessous",
        what: "Le plus grand entier qui ne dépasse pas x. Il dit dans quelle case de largeur 1 on se trouve.",
        rule: 'floor(x) = le plus grand entier ≤ x',
        example: 'floor(2.7) = 2\n\nfloor(−0.3) = −1\n\nint(−0.3) = 0 : la troncature, elle, se rapproche de zéro',
        prod: '`floor(x)` en VEX et en OSL, `np.floor(x)` en numpy. La base de tout motif qui se répète : damier, carrelage, grille de bruit.',
      },
      en: {
        sym: 'floor(x)',
        name: 'the integer just below',
        what: 'The largest integer that does not exceed x. It tells which cell of width 1 we are in.',
        rule: 'floor(x) = the largest integer ≤ x',
        example: 'floor(2.7) = 2\n\nfloor(−0.3) = −1\n\nint(−0.3) = 0: truncation, on the other hand, moves towards zero',
        prod: '`floor(x)` in VEX and OSL, `np.floor(x)` in numpy. The base of any repeating pattern: checker, tiles, noise grid.',
      },
    },
  },
  {
    id: 'modulo',
    group: 'number',
    texts: {
      fr: {
        sym: 'a mod b',
        name: 'le reste de la division',
        what: "Ce qui reste de a une fois qu'on en a retiré b autant de fois que possible. Avec b = 2, il dit si un entier est pair (0) ou impair (1).",
        rule: 'a mod b = a − b · floor(a / b)',
        example: '7 mod 2 = 7 − 2 · 3 = 1\n\n8 mod 2 = 8 − 2 · 4 = 0\n\n−3 mod 2 = −3 − 2 · (−2) = 1',
        prod: "`a % b` en Python et en VEX, `mod(a, b)` en OSL. En C et en JavaScript, `%` garde le signe de a : −3 % 2 y vaut −1. Dans Houdini, `@ptnum % 2` choisit un point sur deux.",
      },
      en: {
        sym: 'a mod b',
        name: 'the remainder of the division',
        what: 'What is left of a once b has been removed as many times as possible. With b = 2, it tells whether an integer is even (0) or odd (1).',
        rule: 'a mod b = a − b · floor(a / b)',
        example: '7 mod 2 = 7 − 2 · 3 = 1\n\n8 mod 2 = 8 − 2 · 4 = 0\n\n−3 mod 2 = −3 − 2 · (−2) = 1',
        prod: '`a % b` in Python and VEX, `mod(a, b)` in OSL. In C and JavaScript, `%` keeps the sign of a: −3 % 2 is −1 there. In Houdini, `@ptnum % 2` picks every other point.',
      },
    },
  },
  {
    id: 'acos',
    group: 'number',
    texts: {
      fr: {
        sym: 'acos(x)',
        name: "l'angle dont le cosinus vaut x",
        what: "L'inverse du cosinus : un nombre entre −1 et 1 → un angle entre 0 et π (0° et 180°).",
        rule: 'acos(cos θ) = θ, pour θ entre 0 et π',
        example: 'acos(1) = 0\n\nacos(0) = π / 2 = 1.571, soit 90°\n\nacos(−1) = π = 3.142, soit 180°',
        prod: "`acos(dot(a, b))` donne l'angle entre deux vecteurs de longueur 1, en radians ; × 180 / π pour des degrés.",
      },
      en: {
        sym: 'acos(x)',
        name: 'the angle whose cosine is x',
        what: 'The inverse of the cosine: a number between −1 and 1 → an angle between 0 and π (0° and 180°).',
        rule: 'acos(cos θ) = θ, for θ between 0 and π',
        example: 'acos(1) = 0\n\nacos(0) = π / 2 = 1.571, that is 90°\n\nacos(−1) = π = 3.142, that is 180°',
        prod: '`acos(dot(a, b))` gives the angle between two vectors of length 1, in radians; × 180 / π for degrees.',
      },
    },
  },
  {
    id: 'atan2',
    group: 'number',
    texts: {
      fr: {
        sym: 'atan2(y, x)',
        name: "l'angle d'une direction dans un plan",
        what: "L'angle du vecteur [x, y] autour de l'origine, entre −π et π. Il regarde les signes de x et de y, donc il distingue les quatre quarts du cercle.",
        rule: 'atan2(sin φ, cos φ) = φ',
        example: 'atan2(0, 1) = 0\n\natan2(1, 0) = π / 2 = 1.571, soit 90°\n\natan2(0, −1) = π = 3.142, soit 180°\n\natan2(−1, 0) = −1.571, soit −90°',
        prod: "`atan2(y, x)` en VEX, en OSL et dans le module `math` de Python, toujours y en premier. C'est lui qui passe d'une direction à une colonne d'une HDRI latlong.",
      },
      en: {
        sym: 'atan2(y, x)',
        name: 'the angle of a direction in a plane',
        what: 'The angle of the vector [x, y] around the origin, between −π and π. It looks at the signs of x and y, so it tells the four quarters of the circle apart.',
        rule: 'atan2(sin φ, cos φ) = φ',
        example: 'atan2(0, 1) = 0\n\natan2(1, 0) = π / 2 = 1.571, that is 90°\n\natan2(0, −1) = π = 3.142, that is 180°\n\natan2(−1, 0) = −1.571, that is −90°',
        prod: '`atan2(y, x)` in VEX, in OSL and in the `math` module of Python, always y first. It is what goes from a direction to a column of a latlong HDRI.',
      },
    },
  },
  {
    id: 'smoothstep',
    group: 'range',
    texts: {
      fr: {
        sym: 's = t² · (3 − 2t)',
        name: "l'adoucissement (smoothstep)",
        what: "Un nombre entre 0 et 1 → un nombre entre 0 et 1, qui part doucement de 0 et arrive doucement à 1.",
        rule: 's(t) = t² · (3 − 2t)',
        example: 's(0) = 0 et s(1) = 1\n\ns(0.5) = 0.25 · 2 = 0.5\n\ns(0.1) = 0.01 · 2.8 = 0.028 : presque plat près de 0',
        prod: "`smoothstep` en OSL, `smooth` en VEX, une clé en ease in, ease out dans une courbe d'animation. Le même poids qu'un mix, sans cassure aux deux bouts.",
      },
      en: {
        sym: 's = t² · (3 − 2t)',
        name: 'easing (smoothstep)',
        what: 'A number between 0 and 1 → a number between 0 and 1, which leaves 0 gently and reaches 1 gently.',
        rule: 's(t) = t² · (3 − 2t)',
        example: 's(0) = 0 and s(1) = 1\n\ns(0.5) = 0.25 · 2 = 0.5\n\ns(0.1) = 0.01 · 2.8 = 0.028: almost flat near 0',
        prod: '`smoothstep` in OSL, `smooth` in VEX, an ease in, ease out key in an animation curve. The same weight as a mix, without a break at either end.',
      },
    },
  },
  {
    id: 'sin',
    group: 'number',
    texts: {
      fr: {
        sym: 'sin(x)',
        name: 'le sinus',
        what: "Une vague régulière entre −1 et 1, qui recommence tous les 2π.",
        rule: 'sin(x + 2π) = sin(x)',
        example: 'sin(0) = 0\n\nsin(π / 2) = 1\n\nsin(3π / 2) = −1\n\n0.5 · (1 + sin(x)) va de 0 à 1',
        prod: "`sin(x)` partout, en radians en VEX, en OSL et en Python. Multiplier x resserre la vague (la fréquence), lui ajouter un nombre la décale (la phase).",
      },
      en: {
        sym: 'sin(x)',
        name: 'the sine',
        what: 'A regular wave between −1 and 1, which starts again every 2π.',
        rule: 'sin(x + 2π) = sin(x)',
        example: 'sin(0) = 0\n\nsin(π / 2) = 1\n\nsin(3π / 2) = −1\n\n0.5 · (1 + sin(x)) goes from 0 to 1',
        prod: '`sin(x)` everywhere, in radians in VEX, OSL and Python. Multiplying x tightens the wave (the frequency), adding a number shifts it (the phase).',
      },
    },
  },
  {
    id: 'rotate_y',
    group: 'vector',
    texts: {
      fr: {
        sym: 'rotate_y(p, angle)',
        name: 'la rotation autour de y',
        what: "Fait tourner un point ou un vecteur autour de l'axe vertical : x et z se mélangent, y ne change pas.",
        rule: 'x′ = cos(angle) · x + sin(angle) · z   y′ = y   z′ = −sin(angle) · x + cos(angle) · z',
        example: 'p = [2, 1, 0], angle = 90°\n\ncos(90°) = 0, sin(90°) = 1\n\nx′ = 0 · 2 + 1 · 0 = 0\n\nz′ = −1 · 2 + 0 · 0 = −2\n\nrotate_y(p, 90°) = [0, 1, −2]',
        prod: "Le Rotate Y de Maya ou de Houdini, `xformOp:rotateY` en USD. Une matrice de transformation contient ces mêmes cosinus et sinus. La longueur du vecteur ne change pas, et l'angle opposé défait la rotation.",
      },
      en: {
        sym: 'rotate_y(p, angle)',
        name: 'the rotation around y',
        what: 'Turns a point or a vector around the vertical axis: x and z mix, y does not change.',
        rule: 'x′ = cos(angle) · x + sin(angle) · z   y′ = y   z′ = −sin(angle) · x + cos(angle) · z',
        example: 'p = [2, 1, 0], angle = 90°\n\ncos(90°) = 0, sin(90°) = 1\n\nx′ = 0 · 2 + 1 · 0 = 0\n\nz′ = −1 · 2 + 0 · 0 = −2\n\nrotate_y(p, 90°) = [0, 1, −2]',
        prod: 'The Rotate Y of Maya or Houdini, `xformOp:rotateY` in USD. A transform matrix holds these same cosines and sines. The length of the vector does not change, and the opposite angle undoes the rotation.',
      },
    },
  },
  {
    id: 'log',
    group: 'number',
    texts: {
      fr: {
        sym: 'log(x)',
        name: "le logarithme",
        what: "L'exposant qu'il faut donner à e (2.718…) pour obtenir x. Pour un x entre 0 et 1, il est négatif, et s'éloigne de plus en plus de 0 quand x s'en approche.",
        rule: "log(exp(x)) = x   log(a · b) = log(a) + log(b)",
        example: "log(1) = 0\n\nlog(0.5) = −0.6931\n\nlog(0.1) = −2.303\n\nlog(0.01) = −4.605",
        prod: "`log` en VEX, en OSL, `math.log` et `np.log` en Python : toujours le logarithme naturel. Les curseurs « log » et les espaces colorimétriques log des caméras utilisent la même fonction, souvent en base 2 ou 10.",
      },
      en: {
        sym: 'log(x)',
        name: "the logarithm",
        what: "The exponent to give to e (2.718…) to get x. For an x between 0 and 1, it is negative, and moves further and further from 0 as x gets close to it.",
        rule: "log(exp(x)) = x   log(a · b) = log(a) + log(b)",
        example: "log(1) = 0\n\nlog(0.5) = −0.6931\n\nlog(0.1) = −2.303\n\nlog(0.01) = −4.605",
        prod: "`log` in VEX and OSL, `math.log` and `np.log` in Python: always the natural logarithm. “Log” sliders and the log colour spaces of cameras use the same function, often in base 2 or 10.",
      },
    },
  },
  {
    id: 'exp',
    group: 'number',
    texts: {
      fr: {
        sym: 'exp(x)',
        name: "l'exponentielle",
        what: "e (2.718…) à la puissance x. Avec un x négatif, le résultat part de 1 et descend vers 0 sans l'atteindre.",
        rule: "exp(a + b) = exp(a) · exp(b)   exp(log(x)) = x",
        example: "exp(0) = 1\n\nexp(−1) = 0.3679\n\nexp(−2) = 0.3679 · 0.3679 = 0.1353",
        prod: "`exp` en VEX et en OSL, `math.exp` en Python. L'atténuation d'un fog, d'un verre teinté ou de l'eau suit cette courbe : c'est la loi de Beer-Lambert.",
      },
      en: {
        sym: 'exp(x)',
        name: "the exponential",
        what: "e (2.718…) to the power x. With a negative x, the result starts from 1 and goes down towards 0 without reaching it.",
        rule: "exp(a + b) = exp(a) · exp(b)   exp(log(x)) = x",
        example: "exp(0) = 1\n\nexp(−1) = 0.3679\n\nexp(−2) = 0.3679 · 0.3679 = 0.1353",
        prod: "`exp` in VEX and OSL, `math.exp` in Python. The attenuation of a fog, a tinted glass or water follows this curve: it is the Beer-Lambert law.",
      },
    },
  },
  {
    id: 'spread',
    group: 'number',
    texts: {
      fr: {
        sym: 'spread',
        name: "l'écart type",
        what: "De combien les valeurs s'éloignent de leur moyenne : la racine carrée de la moyenne des écarts au carré.",
        rule: 'spread = √(((c_0 − moyenne)² + … + (c_N−1 − moyenne)²) / N)',
        example: 'c = [0, 0, 0, 4], N = 4\n\nmoyenne = 4 / 4 = 1\n\nécarts = [−1, −1, −1, 3]\n\nécarts au carré = [1, 1, 1, 9]\n\n12 / 4 = 3\n\nspread = √3 = 1.732',
        prod: "`np.std` en numpy. Un sampler adaptatif se sert de cette mesure : il continue à envoyer des rayons dans les pixels dont l'écart type est encore grand (adaptive sampling d'Arnold, variance cible de RenderMan).",
      },
      en: {
        sym: 'spread',
        name: 'the standard deviation',
        what: 'How far the values are from their mean: the square root of the mean of the squared differences.',
        rule: 'spread = √(((c_0 − mean)² + … + (c_N−1 − mean)²) / N)',
        example: 'c = [0, 0, 0, 4], N = 4\n\nmean = 4 / 4 = 1\n\ndifferences = [−1, −1, −1, 3]\n\nsquared differences = [1, 1, 1, 9]\n\n12 / 4 = 3\n\nspread = √3 = 1.732',
        prod: '`np.std` in numpy. An adaptive sampler relies on this measure: it keeps sending rays into the pixels whose standard deviation is still large (adaptive sampling in Arnold, target variance in RenderMan).',
      },
    },
  },
  {
    id: 'stratify',
    group: 'number',
    texts: {
      fr: {
        sym: 'stratify(i, j)',
        name: 'le tirage stratifié',
        what: "Découpe le carré en side × side cases et tire un point au hasard dans la case (i, j). Avec un tirage par case, les points couvrent tout le carré.",
        rule: 'x = (i + random()) / side   y = (j + random()) / side',
        example: 'side = 4, case i = 2, j = 0\n\nrandom() = 0.6 puis 0.2\n\nx = (2 + 0.6) / 4 = 0.65\n\ny = (0 + 0.2) / 4 = 0.05\n\nx reste entre 0.5 et 0.75, y entre 0 et 0.25 : la case choisie',
        prod: "On dit aussi jittered sampling. C'est la grille de l'AA d'Arnold, ou celle d'un scatter régulier dont on décale chaque point au hasard dans Houdini (Grid puis Point Jitter).",
      },
      en: {
        sym: 'stratify(i, j)',
        name: 'the stratified draw',
        what: 'Cuts the square into side × side cells and draws a random point in the cell (i, j). With one draw per cell, the points cover the whole square.',
        rule: 'x = (i + random()) / side   y = (j + random()) / side',
        example: 'side = 4, cell i = 2, j = 0\n\nrandom() = 0.6 then 0.2\n\nx = (2 + 0.6) / 4 = 0.65\n\ny = (0 + 0.2) / 4 = 0.05\n\nx stays between 0.5 and 0.75, y between 0 and 0.25: the chosen cell',
        prod: 'Also called jittered sampling. It is the grid of the AA in Arnold, or that of a regular scatter whose points are each shifted at random in Houdini (Grid then Point Jitter).',
      },
    },
  },
  {
    id: 'pdf',
    group: 'number',
    texts: {
      fr: {
        sym: '{{orange:pdf}}(x)',
        name: 'la densité de probabilité',
        what: "À quel point les tirages sont serrés autour de x : la part des tirages qui tombent dans une tranche fine, divisée par la largeur de la tranche.",
        rule: 'part des tirages entre x et x + dx = pdf(x) · dx   surface sous pdf = 1',
        example: 'pdf(x) = x / 2, entre 0 et 2\n\npdf(1) = 0.5 et pdf(2) = 1 : deux fois plus de tirages près de 2 que près de 1\n\ntranche de 1.5 à 1.6 : pdf(1.55) · 0.1 = 0.0775, soit 7.75 % des tirages\n\nsurface totale : 2 · 1 / 2 = 1',
        prod: "Les papiers et les logs de moteurs gardent le sigle anglais, pdf. C'est un histogramme aux tranches infiniment fines, dont la surface totale est ramenée à 1. Diviser par elle est ce qui rend un tirage dirigé exact.",
      },
      en: {
        sym: '{{orange:pdf}}(x)',
        name: 'the probability density',
        what: 'How close together the draws are around x: the share of the draws that fall in a thin slice, divided by the width of the slice.',
        rule: 'share of the draws between x and x + dx = pdf(x) · dx   area under pdf = 1',
        example: 'pdf(x) = x / 2, between 0 and 2\n\npdf(1) = 0.5 and pdf(2) = 1: twice as many draws near 2 as near 1\n\nslice from 1.5 to 1.6: pdf(1.55) · 0.1 = 0.0775, that is 7.75% of the draws\n\ntotal area: 2 · 1 / 2 = 1',
        prod: 'Papers and renderer logs write pdf. It is a histogram with infinitely thin slices, whose total area is brought to 1. Dividing by it is what makes a steered draw exact.',
      },
    },
  },
  {
    id: 'inverse_cdf',
    group: 'number',
    texts: {
      fr: {
        sym: 'icd(d)',
        name: "l'inverse de la répartition",
        what: 'Transforme un nombre au hasard entre 0 et 1 en un tirage qui suit la densité voulue : le x avant lequel tombe la part d des tirages.',
        rule: 'cdf(x) = surface sous pdf avant x   icd(cdf(x)) = x',
        example: 'pdf(x) = x / 2, donc cdf(x) = x² / 4\n\ncdf(1) = 0.25 : un quart des tirages tombent avant 1\n\nicd(d) = √(4 · d)\n\nicd(0.25) = √1 = 1\n\nicd(0.5) = √2 = 1.414 : la moitié des tirages tombent avant 1.414',
        prod: "Un Scatter de Houdini piloté par un attribut de densité fait ce calcul : il tire plus de points là où l'attribut est fort. Les moteurs font de même sur les pixels d'une HDRI, avec un tableau à la place de la formule.",
      },
      en: {
        sym: 'icd(d)',
        name: 'the inverse of the distribution',
        what: 'Turns a random number between 0 and 1 into a draw that follows the density we want: the x before which the share d of the draws falls.',
        rule: 'cdf(x) = area under pdf before x   icd(cdf(x)) = x',
        example: 'pdf(x) = x / 2, so cdf(x) = x² / 4\n\ncdf(1) = 0.25: a quarter of the draws fall before 1\n\nicd(d) = √(4 · d)\n\nicd(0.25) = √1 = 1\n\nicd(0.5) = √2 = 1.414: half of the draws fall before 1.414',
        prod: 'A Houdini scatter driven by a density attribute does this computation: it draws more points where the attribute is strong. Renderers do the same over the pixels of an HDRI, with a table in place of the formula.',
      },
    },
  },
  {
    id: 'solid_angle',
    group: 'number',
    texts: {
      fr: {
        sym: 'angle solide',
        name: "l'angle solide",
        what: "La place d'un objet dans le champ de vision d'un point : sa surface, une fois ramenée sur la sphère de rayon 1 autour de ce point. Il se mesure en stéradians.",
        rule: 'toute la sphère = 4π = 12.57   un hémisphère = 2π = 6.283   petite surface ≈ surface · cosinus / distance²',
        example: 'une lampe de 130 × 105, à la verticale, à 554 de distance\n\nsurface = 130 · 105 = 13650\n\ndistance² = 554² = 306916\n\nangle solide ≈ 13650 · 1 / 306916 = 0.0445\n\npart de l’hémisphère : 0.0445 / 6.283 = 0.0071, soit 0.71 % des directions',
        prod: "Un degré d'angle mesure un écart sur un cercle ; un stéradian mesure une surface sur une sphère. C'est l'unité des cônes de lumière et des HDRI : un pixel de l'horizon d'une HDRI lat-long couvre plus de stéradians qu'un pixel du haut.",
      },
      en: {
        sym: 'solid angle',
        name: 'the solid angle',
        what: 'The room an object takes in the field of view of a point: its area, once brought onto the sphere of radius 1 around this point. It is measured in steradians.',
        rule: 'the whole sphere = 4π = 12.57   a hemisphere = 2π = 6.283   small surface ≈ area · cosine / distance²',
        example: 'a lamp of 130 × 105, straight above, at a distance of 554\n\narea = 130 · 105 = 13650\n\ndistance² = 554² = 306916\n\nsolid angle ≈ 13650 · 1 / 306916 = 0.0445\n\nshare of the hemisphere: 0.0445 / 6.283 = 0.0071, that is 0.71% of the directions',
        prod: 'A degree measures a gap on a circle; a steradian measures an area on a sphere. It is the unit of light cones and HDRIs: a pixel on the horizon of a lat-long HDRI covers more steradians than a pixel at the top.',
      },
    },
  },
  {
    id: 'change_basis',
    group: 'vector',
    texts: {
      fr: {
        sym: 'x · u + y · v + z · w',
        name: 'le passage dans un autre repère',
        what: "Place dans la scène un vecteur donné par ses coordonnées dans un repère local : x pas le long de u, y le long de v, z le long de w.",
        rule: 'vers la scène : x · u + y · v + z · w   vers le repère local : [dot(p, u), dot(p, v), dot(p, w)]',
        example: 'u = [0, −1, 0], v = [0, 0, 1], w = [1, 0, 0]\n\n[0, 0.6, 0.8] dans le repère\n\n0 · u + 0.6 · v + 0.8 · w = [0.8, 0, 0.6]\n\nretour : dot([0.8, 0, 0.6], w) = 0.8',
        prod: "Une matrice dont les trois lignes sont u, v et w. C'est ce que fait un Copy to Points de Houdini avec N et up, et le passage d'une normal map de l'espace tangent au monde.",
      },
      en: {
        sym: 'x · u + y · v + z · w',
        name: 'the change of frame',
        what: 'Places in the scene a vector given by its coordinates in a local frame: x steps along u, y along v, z along w.',
        rule: 'to the scene: x · u + y · v + z · w   to the local frame: [dot(p, u), dot(p, v), dot(p, w)]',
        example: 'u = [0, −1, 0], v = [0, 0, 1], w = [1, 0, 0]\n\n[0, 0.6, 0.8] in the frame\n\n0 · u + 0.6 · v + 0.8 · w = [0.8, 0, 0.6]\n\nback: dot([0.8, 0, 0.6], w) = 0.8',
        prod: 'A matrix whose three rows are u, v and w. This is what a Copy to Points does in Houdini with N and up, and how a normal map goes from tangent space to the world.',
      },
    },
  },
] as const satisfies readonly Operation[];

export type OpId = (typeof operations)[number]['id'];

/** Référence d'une leçon à une opération : la ligne affichée dans « Les opérations », avec un lien vers l'entrée. */
export interface OpRef {
  op: OpId;
  /** Le symbole tel qu'il apparaît dans la formule de la leçon (jetons de couleur autorisés) ; sinon celui de l'entrée. */
  sym?: string;
  /** La phrase de la leçon, si elle doit dire plus que l'entrée (ex. « oc dans le code ») ; sinon `what`. */
  text?: string;
}

/** L'entrée d'une opération ; lève une erreur si l'id est inconnu (les leçons ne citent que des `OpId`). */
export function findOperation(id: string): Operation {
  const op = operations.find((o) => o.id === id);
  if (!op) throw new Error(`Opération inconnue : ${id}`);
  return op;
}

export function opAnchor(id: OpId): string {
  return `op-${id}`;
}
