/**
 * La page « Les nombres à virgule flottante » (/fr/flottants, /en/floats) : une page hors parcours, comme
 * la page des opérations, vers laquelle les leçons renvoient dès qu'elles parlent d'arrondi (l'acné de
 * l'étape 7, le seuil t_min, l'écart GPU / CPU de l'inspecteur) — jeton {{flottants:…}} dans Prose.
 *
 * L'angle est celui que Victor a apporté (Fabien Sanglard, Game Engine Black Book, section 2.1.3) :
 * un flottant est une fenêtre (la puissance de deux) et une position dans cette fenêtre, pas une
 * « virgule qui flotte ». Les trois morceaux (signe, exposant, mantisse) viennent après, une seule fois.
 */
import type { Locale } from './types';

/** Une ligne du tableau « le pas selon la fenêtre ». */
export interface FloatsRow {
  /** La fenêtre, en clair : « [1 024 ; 2 048) ». */
  window: string;
  /** Le pas dans cette fenêtre (l'écart entre deux nombres représentables). */
  step: string;
  /** Ce que ça change, en une phrase. */
  what: string;
}

export interface FloatsSection {
  /** Identifiant stable : l'ancre de la section (#fl-<id>) et la clé de repli. */
  id: string;
  title: string;
  /** Les paragraphes, rendus par Prose (jetons de couleur, `code`, liens, {{terme:…}} autorisés). */
  body: string[];
  /** Le schéma interactif fenêtre / position, placé après le premier paragraphe. */
  figure?: 'window';
  /** La formule, en mono, donnée une seule fois. */
  formula?: string;
  /** Le tableau fenêtre → pas. */
  rows?: FloatsRow[];
  /** Les en-têtes du tableau. */
  heads?: [string, string, string];
}

export interface FloatsText {
  title: string;
  lead: string;
  sections: FloatsSection[];
  /** Le crédit, en bas de page. */
  credit: string;
}

const FR: FloatsText = {
  title: 'Les nombres à virgule flottante',
  lead: "Une machine ne range pas 3,14. Elle range le nombre le plus proche qu'elle sait écrire, 3,1400001, et cet écart minuscule explique l'acné des ombres, le Z-fighting et les objets qui tremblent loin de l'origine.",
  sections: [
    {
      id: 'fenetre',
      title: 'Une fenêtre, et une position dedans',
      figure: 'window',
      body: [
        "**Un flottant, ce sont deux informations : dans quelle {{ciel:fenêtre}} tombe le nombre, et où il se place {{or:dedans}}.** Les fenêtres sont les intervalles entre deux puissances de deux : [1, 2), [2, 4), [4, 8), [8, 16)… et du côté des petits nombres [0,5, 1), [0,25, 0,5), et ainsi de suite.",
        "**Chaque fenêtre est découpée en autant de graduations : 8 388 608 en float32.** La {{ciel:fenêtre}} donne l'ordre de grandeur, la {{or:position}} donne le détail. Le nombre stocké est toujours une graduation, jamais entre deux.",
        "**C'est pour ça qu'un flottant ne tombe presque jamais juste.** On écrit 3,14, la machine garde la graduation la plus proche, et on relit 3,1400001. L'écart est invisible à l'œil, mais il ne disparaît jamais : il se promène dans tous les calculs qui suivent.",
      ],
    },
    {
      id: 'morceaux',
      title: 'Les trois morceaux',
      formula: 'valeur = ± 2^exposant × (1 + mantisse / 2^23)',
      body: [
        "Un float32 tient sur 32 bits, rangés dans cet ordre : 1 bit de **signe**, 8 bits d'**exposant**, 23 bits de **mantisse**. L'{{ciel:exposant}} désigne la fenêtre, la {{or:mantisse}} compte les graduations à partir du début de cette fenêtre.",
        "Le `1 +` de la formule n'est écrit nulle part dans les bits : en binaire, tout nombre normalisé commence par un 1, autant ne pas le stocker. Ce bit gratuit donne 24 bits de précision avec 23 bits de mantisse.",
        "Les 8 bits d'exposant couvrent les fenêtres de 2⁻¹²⁶ à 2¹²⁷, soit à peu près de 10⁻³⁸ à 10³⁸. Deux valeurs d'exposant sont réservées, pour le zéro, l'infini et NaN.",
        "Le `double` (float64) suit exactement la même règle, avec 11 bits d'exposant et 52 de mantisse : des fenêtres bien plus larges, et 4 503 599 627 370 496 graduations dans chacune.",
      ],
    },
    {
      id: 'precision',
      title: "La précision n'est pas la même partout",
      heads: ['La fenêtre', 'Le pas', 'Ce que ça change'],
      rows: [
        { window: '[1 ; 2)', step: '0,00000012', what: 'sept chiffres après la virgule' },
        { window: '[1 024 ; 2 048)', step: '0,00012', what: "0,12 mm si une unité vaut un mètre" },
        { window: '[65 536 ; 131 072)', step: '0,0078', what: "8 mm à 65 km de l'origine" },
        { window: '[8 388 608 ; 16 777 216)', step: '1', what: "8 388 609 n'existe pas en float32" },
        { window: '[1,07 · 10⁹ ; 2,15 · 10⁹)', step: '128', what: 'les positions sautent de 128 en 128' },
      ],
      body: [
        "**Autant de graduations par fenêtre, mais des fenêtres deux fois plus larges à chaque fois : le pas double à chaque puissance de deux.** Près de zéro, un flottant est d'une précision folle ; vers dix millions, il ne compte même plus de un en un.",
        "En production, ça se voit toujours de la même manière : un objet animé loin de l'origine qui tremble, deux faces coplanaires qui se disputent le Z-buffer, un déplacement minuscule appliqué à une grosse valeur qui ne fait rien du tout. Et les remèdes sont toujours les mêmes : ramener la scène près de l'origine, garder des unités raisonnables, ou passer la donnée en double — c'est pour cette raison qu'USD stocke ses transformations en double (`GfMatrix4d`) alors que les points, eux, restent en float.",
      ],
    },
    {
      id: 'jamais-juste',
      title: 'Ce qui ne tombe jamais juste',
      body: [
        "0,1 n'existe pas en binaire : la machine garde 0,100000001. Additionne-le trois fois en float32 et tu obtiens 0,30000001, pas 0,3. En double, le même calcul donne 0,30000000000000004 : plus de chiffres justes, mais le même phénomène.",
        "**Donc on ne teste jamais l'égalité de deux flottants.** On compare à une tolérance près, `abs(a − b) < 1e-5`, et on choisit cette tolérance en fonction de l'échelle. Un `if (t == 0)` dans un moteur de rendu ne se déclenche jamais.",
        "Trois valeurs sortent du lot : le zéro, qui existe en deux exemplaires (+0 et −0), l'infini, quand un résultat déborde de la plus grande fenêtre, et NaN (0/0, √−1), qui contamine tout calcul où il entre. Un pixel isolé qui casse un EXR, un objet qui disparaît du rendu : c'est presque toujours un NaN.",
      ],
    },
    {
      id: 'moteur',
      title: 'Dans ce moteur',
      body: [
        "**Le seuil `t_min` = 0,001 de l'étape 7 est un garde-fou d'arrondi, pas une correction de géométrie.** Le {{rose:point touché}} est calculé en flottant : il tombe un cheveu au-dessus ou en dessous de la surface, et en dessous le rebond la retrouve aussitôt, à {{lime:t}} ≈ 0,0000000000001. On ignore donc les touches trop proches du départ.",
        "**Le GPU et le CPU ne rendent pas exactement la même image.** Le moteur WebGPU calcule en float32, le rejeu de l'inspecteur en float64 : même code, même graine, pas le même arrondi, et environ 1 % des samples finissent par prendre un autre chemin. L'inspecteur le signale quand le pixel cliqué fait partie de ceux-là.",
        "Le ray tracing empile les occasions d'arrondir : un seul sample traverse des dizaines d'opérations, et chacune replace le résultat sur une graduation. C'est aussi pour ça que les scripts Python de ce dépôt écrivent leurs produits scalaires à la main plutôt qu'avec `np.dot` : la somme ne se fait pas dans le même ordre, et sur un sample sur trois le dernier chiffre diffère — assez pour que le rayon reparte ailleurs.",
      ],
    },
  ],
  credit:
    "La fenêtre et la position dedans, plutôt que « la virgule qui flotte » : l'image est empruntée à Fabien Sanglard, [Game Engine Black Book](https://fabiensanglard.net/) (section 2.1.3), qui raconte comment on s'en passait avant que les processeurs sachent les calculer.",
};

const EN: FloatsText = {
  title: 'Floating point numbers',
  lead: 'A machine does not store 3.14. It stores the closest number it can write, 3.1400001, and that tiny gap explains shadow acne, Z-fighting and objects that jitter far from the origin.',
  sections: [
    {
      id: 'fenetre',
      title: 'A window, and a position inside it',
      figure: 'window',
      body: [
        '**A float is two pieces of information: which {{ciel:window}} the number falls in, and where it sits {{or:inside}} it.** The windows are the intervals between two powers of two: [1, 2), [2, 4), [4, 8), [8, 16)… and on the small side [0.5, 1), [0.25, 0.5), and so on.',
        '**Every window is cut into the same number of ticks: 8,388,608 in float32.** The {{ciel:window}} gives the order of magnitude, the {{or:position}} gives the detail. The stored number is always a tick, never between two of them.',
        '**That is why a float almost never lands exactly.** You write 3.14, the machine keeps the nearest tick, and you read back 3.1400001. The gap is invisible, but it never goes away: it travels through every computation that follows.',
      ],
    },
    {
      id: 'morceaux',
      title: 'The three pieces',
      formula: 'value = ± 2^exponent × (1 + mantissa / 2^23)',
      body: [
        'A float32 fits in 32 bits, in this order: 1 **sign** bit, 8 **exponent** bits, 23 **mantissa** bits. The {{ciel:exponent}} names the window, the {{or:mantissa}} counts ticks from the start of that window.',
        'The `1 +` in the formula is written nowhere in the bits: in binary every normalised number starts with a 1, so there is no point storing it. That free bit buys 24 bits of precision out of 23 bits of mantissa.',
        'The 8 exponent bits cover the windows from 2⁻¹²⁶ to 2¹²⁷, roughly 10⁻³⁸ to 10³⁸. Two exponent values are reserved, for zero, infinity and NaN.',
        'The `double` (float64) follows exactly the same rule, with 11 exponent bits and 52 mantissa bits: far wider windows, and 4,503,599,627,370,496 ticks inside each one.',
      ],
    },
    {
      id: 'precision',
      title: 'Precision is not the same everywhere',
      heads: ['The window', 'The step', 'What it changes'],
      rows: [
        { window: '[1, 2)', step: '0.00000012', what: 'seven digits after the point' },
        { window: '[1,024, 2,048)', step: '0.00012', what: '0.12 mm if one unit is one metre' },
        { window: '[65,536, 131,072)', step: '0.0078', what: '8 mm at 65 km from the origin' },
        { window: '[8,388,608, 16,777,216)', step: '1', what: '8,388,609 does not exist in float32' },
        { window: '[1.07 · 10⁹, 2.15 · 10⁹)', step: '128', what: 'positions jump by 128 at a time' },
      ],
      body: [
        '**Same number of ticks per window, but each window is twice as wide as the last: the step doubles at every power of two.** Near zero a float is absurdly precise; around ten million it cannot even count one by one any more.',
        'In production it always shows up the same way: an object animated far from the origin that jitters, two coplanar faces fighting over the Z-buffer, a tiny offset applied to a large value that does nothing at all. And the fixes are always the same: bring the scene back near the origin, keep sane units, or move the data to double — that is why USD stores its transforms in double (`GfMatrix4d`) while the points themselves stay in float.',
      ],
    },
    {
      id: 'jamais-juste',
      title: 'What never lands exactly',
      body: [
        '0.1 does not exist in binary: the machine keeps 0.100000001. Add it three times in float32 and you get 0.30000001, not 0.3. In double, the same sum gives 0.30000000000000004: more correct digits, same phenomenon.',
        '**So we never test two floats for equality.** We compare within a tolerance, `abs(a − b) < 1e-5`, chosen for the scale at hand. An `if (t == 0)` in a renderer never fires.',
        'Three values stand apart: zero, which comes in two flavours (+0 and −0), infinity, when a result overflows the largest window, and NaN (0/0, √−1), which poisons every computation it enters. A single pixel that breaks an EXR, an object that vanishes from the render: it is almost always a NaN.',
      ],
    },
    {
      id: 'moteur',
      title: 'In this engine',
      body: [
        "**The `t_min` = 0.001 threshold of step 7 is a rounding guard, not a geometry fix.** The {{rose:hit point}} is computed in floating point: it lands a hair above or below the surface, and below it the bounce finds the surface again right away, at {{lime:t}} ≈ 0.0000000000001. So hits too close to the start are ignored.",
        '**The GPU and the CPU do not render exactly the same image.** The WebGPU engine computes in float32, the inspector replay in float64: same code, same seed, different rounding, and about 1% of samples end up taking another path. The inspector says so when the pixel you clicked is one of them.',
        'Ray tracing piles up chances to round: a single sample goes through dozens of operations, and each one snaps the result back onto a tick. It is also why the Python scripts in this repository spell their dot products out by hand instead of calling `np.dot`: the sum is not done in the same order, and on one sample in three the last digit differs — enough for the ray to leave in another direction.',
      ],
    },
  ],
  credit:
    'The window and the position inside it, rather than “a point that floats”: the picture is borrowed from Fabien Sanglard, [Game Engine Black Book](https://fabiensanglard.net/) (section 2.1.3), which tells how people coped before processors could compute them.',
};

export const floatsText: Record<Locale, FloatsText> = { fr: FR, en: EN };

/** L'ancre d'une section (lien depuis une leçon : /<langue>/flottants#fl-moteur). */
export function floatsAnchor(id: string): string {
  return `fl-${id}`;
}
