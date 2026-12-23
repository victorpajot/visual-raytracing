/**
 * Étape 23 — Densités de probabilité (tome 3, chapitre 3). Une leçon sans image : la surface sous x², estimée avec trois
 * densités. L'onglet Rendu montre l'estimation qui avance ; la scène ne sert que de support aux composants communs.
 */
import { DENSITY_IDS, densityResults } from '../../engine/estimates';
import { cornell3 } from '../../scenes/book3';
import type { StepModule } from '../types';
import python from '../../../python/etapes/23_densites.py?raw';

export const step: StepModule = {
  id: 'densites',
  order: 302,
  book: { volume: 3, chapter: 3, version: '4.0.2', anchor: 'onedimensionalmontecarlointegration' },
  params: [
    { id: 'density', kind: 'choice', options: DENSITY_IDS, default: 'linear', primary: true },
    { id: 'draws', kind: 'range', min: 10, max: 10000, step: 1, default: 1000, scale: 'log' },
  ],
  scene: () => cornell3({ width: 16, spp: 1, depth: 1 }),
  presets: [
    { label: { fr: 'uniforme', en: 'uniform' }, values: { density: 'uniform' } },
    { label: { fr: 'linéaire', en: 'linear' }, values: { density: 'linear' } },
    { label: { fr: 'quadratique', en: 'quadratic' }, values: { density: 'quadratic' } },
  ],
  renderFigure: 'pdfPlot',
  backstage: 'none',
  requires: [],
  python: { file: 'python/etapes/23_densites.py', source: python },
  pythonNumbers: densityResults,
  ideaFigures: { 0: 'pdfCurve', 1: 'pdfInverse', 2: 'pdfBias', 3: 'pdfMatch' },
  texts: {
    fr: {
      title: 'Densités de probabilité',
      ideas: [
        "**Une {{terme:densité de probabilité}} dit où les tirages tombent le plus souvent.** Là où la courbe est haute, ils sont serrés ; là où elle est basse, ils sont rares. En anglais, on la note {{orange:pdf}}, pour probability density function.",
        "**Un nombre au hasard entre 0 et 1 suffit pour suivre n'importe quelle densité.** On cherche l'endroit avant lequel tombe cette part des tirages. Là où la densité est forte, beaucoup de nombres mènent au même endroit.",
        "**Tirer plus souvent à un endroit fausse la moyenne ; diviser par la densité la rétablit.** Un endroit tiré deux fois plus souvent compte deux fois moins à chaque fois. La moyenne reste juste, quelle que soit la densité choisie.",
        "**Le bruit disparaît quand la densité a la forme de la fonction.** Chaque tirage rapporte alors presque la même chose. Pour un moteur, cela veut dire : envoyer les {{rouge:rayons}} là d'où vient la lumière, puis diviser.",
      ],
      cases: [
        { title: 'Un tirage, de bout en bout', text: 'Que rapporte un seul tirage, selon la densité choisie ?', worked: 'pdfDraw' },
        { title: 'Le bruit des trois densités', text: "À nombre de tirages égal, quelle densité donne l'estimation la plus précise ?", worked: 'pdfNoise' },
      ],
      code: "La boucle `draw_values` ne change jamais : tirer x avec `icd`, diviser `f(x)` par `pdf(x)`. Une densité est une paire de fonctions, et le moteur des leçons suivantes sera construit ainsi : une fonction qui tire une direction, une autre qui donne sa {{orange:densité}}.",
      render:
        "Change la densité dans les réglages. Avec la densité uniforme, les trois essais se dispersent ; avec la densité quadratique, ils sont exacts dès le premier tirage.{{livre:Le chapitre écrit l'inverse de la densité quadratique 8 · d^(1/3). C'est 2 · d^(1/3) : la part des tirages avant x vaut x³ / 8, donc x³ = 8 · d. Le résultat du livre reste exact par hasard, car x² / pdf(x) vaut 8/3 pour n'importe quel x.}}",
      bridge:
        "Cette méthode s'appelle l'importance sampling. Un moteur l'applique à tout ce dont il connaît la forme à l'avance : la lumière d'une HDRI (il tire plus de {{rouge:rayons}} vers ses pixels lumineux), le reflet d'une rugosité, la surface d'une lampe.\n\nUne densité très faible à un endroit où la fonction est forte produit l'effet inverse : un tirage rare, divisé par un nombre minuscule. C'est l'origine des fireflies.",
      formulaSection: {
        expr: 'area ≈ average( f(x) / {{orange:pdf}}(x) )   x = icd( random() )',
        read: 'La surface sous f est la moyenne de ce que rapportent les tirages, chacun divisé par la {{orange:densité}} de son endroit.',
        terms: [
          { sym: 'f(x)', name: 'la fonction', text: "Ce dont on cherche la surface totale. Ici x², entre 0 et 2 ; dans un moteur, la lumière qui arrive de chaque direction." },
          { sym: '{{orange:pdf}}(x)', name: 'la densité', text: "À quel point x est tiré souvent. La surface sous sa courbe vaut toujours 1 : la totalité des tirages. Ce n'est pas une probabilité, elle peut dépasser 1." },
          { sym: 'icd', name: "l'inverse de la répartition", text: 'Reçoit une part des tirages, entre 0 et 1, et rend le x avant lequel elle tombe.' },
          { sym: 'area', name: 'la surface sous la courbe', text: 'La valeur exacte est 8/3 = 2.667.' },
        ],
        ops: [{ op: 'random' }, { op: 'pdf' }, { op: 'inverse_cdf' }, { op: 'average' }],
        derivation: [
          { text: "On cherche pourquoi la division corrige la moyenne. On découpe l'intervalle en tranches très fines, de largeur dx. La part des tirages qui tombent dans une tranche est :", math: '{{orange:pdf}}(x) · dx' },
          { text: 'Chaque tirage y rapporte f(x) / {{orange:pdf}}(x). La tranche contribue donc à la moyenne pour :', math: '{{orange:pdf}}(x) · dx · f(x) / {{orange:pdf}}(x)' },
          { text: "La densité se simplifie : il reste la surface de la tranche, quelle que soit la façon de tirer.", math: 'f(x) · dx' },
          { text: "On cherche maintenant comment tirer selon la densité linéaire, x / 2. La part des tirages avant x est la surface d'un triangle, de base x et de hauteur x / 2.", math: 'd = x · (x / 2) / 2' },
          { text: 'On simplifie.', math: 'd = x² / 4' },
          { text: 'On isole x² en multipliant par 4.', math: 'x² = 4 · d' },
          { text: 'La racine donne x : c’est la fonction icd.', math: 'x = √(4 · d)' },
        ],
        example: 'densité linéaire, random() = 0.36\n\nx = √(4 · 0.36) = 1.2\n\nf(x) = 1.2² = 1.44\n\npdf(x) = 1.2 / 2 = 0.6\n\nf(x) / pdf(x) = 1.44 / 0.6 = 2.4\n\ndensité uniforme, même nombre : x = 0.72, f(x) = 0.5184, 0.5184 / 0.5 = 1.037\n\nla valeur exacte est 2.667 : le premier tirage en est bien plus près',
      },
      params: { density: 'Densité', draws: 'Nombre de tirages', 'density.uniform': 'uniforme', 'density.linear': 'linéaire', 'density.quadratic': 'quadratique' },
    },
    en: {
      title: 'Probability densities',
      ideas: [
        '**A {{terme:probability density}} says where the draws fall most often.** Where the curve is high, they are close together; where it is low, they are rare. It is written {{orange:pdf}}, for probability density function.',
        '**A random number between 0 and 1 is enough to follow any density.** We look for the place before which this share of the draws falls. Where the density is strong, many numbers lead to the same place.',
        '**Drawing more often at a place biases the mean; dividing by the density restores it.** A place drawn twice as often counts half as much each time. The mean stays correct, whatever density we choose.',
        '**The noise disappears when the density has the shape of the function.** Each draw then brings almost the same thing. For a renderer, this means: send the {{rouge:rays}} where the light comes from, then divide.',
      ],
      cases: [
        { title: 'One draw, from end to end', text: 'What does a single draw bring, depending on the density?', worked: 'pdfDraw' },
        { title: 'The noise of the three densities', text: 'For the same number of draws, which density gives the most precise estimate?', worked: 'pdfNoise' },
      ],
      code: 'The `draw_values` loop never changes: draw x with `icd`, divide `f(x)` by `pdf(x)`. A density is a pair of functions, and the renderer of the next lessons will be built this way: one function that draws a direction, another that gives its {{orange:density}}.',
      render:
        'Change the density in the controls. With the uniform density, the three tries scatter; with the quadratic density, they are exact from the first draw.{{livre:The chapter writes the inverse of the quadratic density as 8 · d^(1/3). It is 2 · d^(1/3): the share of the draws before x is x³ / 8, so x³ = 8 · d. The result of the book stays exact by chance, because x² / pdf(x) is 8/3 for any x.}}',
      bridge:
        'This method is called importance sampling. A renderer applies it to everything whose shape it knows in advance: the light of an HDRI (it draws more {{rouge:rays}} towards its bright pixels), the reflection of a roughness, the surface of a lamp.\n\nA very low density at a place where the function is strong has the opposite effect: a rare draw, divided by a tiny number. This is where fireflies come from.',
      formulaSection: {
        expr: 'area ≈ average( f(x) / {{orange:pdf}}(x) )   x = icd( random() )',
        read: 'The area under f is the mean of what the draws bring, each divided by the {{orange:density}} of its place.',
        terms: [
          { sym: 'f(x)', name: 'the function', text: 'What we look for the total area of. Here x², between 0 and 2; in a renderer, the light that comes from each direction.' },
          { sym: '{{orange:pdf}}(x)', name: 'the density', text: 'How often x is drawn. The area under its curve is always 1: all of the draws. It is not a probability, it can go above 1.' },
          { sym: 'icd', name: 'the inverse of the distribution', text: 'Takes a share of the draws, between 0 and 1, and returns the x before which it falls.' },
          { sym: 'area', name: 'the area under the curve', text: 'The exact value is 8/3 = 2.667.' },
        ],
        ops: [{ op: 'random' }, { op: 'pdf' }, { op: 'inverse_cdf' }, { op: 'average' }],
        derivation: [
          { text: 'We look for why the division corrects the mean. We cut the interval into very thin slices, of width dx. The share of the draws that fall in a slice is:', math: '{{orange:pdf}}(x) · dx' },
          { text: 'Each draw there brings f(x) / {{orange:pdf}}(x). So the slice contributes to the mean for:', math: '{{orange:pdf}}(x) · dx · f(x) / {{orange:pdf}}(x)' },
          { text: 'The density cancels out: what is left is the area of the slice, whatever the way of drawing.', math: 'f(x) · dx' },
          { text: 'We now look for how to draw following the linear density, x / 2. The share of the draws before x is the area of a triangle, of base x and height x / 2.', math: 'd = x · (x / 2) / 2' },
          { text: 'We simplify.', math: 'd = x² / 4' },
          { text: 'We isolate x² by multiplying by 4.', math: 'x² = 4 · d' },
          { text: 'The root gives x: this is the icd function.', math: 'x = √(4 · d)' },
        ],
        example: 'linear density, random() = 0.36\n\nx = √(4 · 0.36) = 1.2\n\nf(x) = 1.2² = 1.44\n\npdf(x) = 1.2 / 2 = 0.6\n\nf(x) / pdf(x) = 1.44 / 0.6 = 2.4\n\nuniform density, same number: x = 0.72, f(x) = 0.5184, 0.5184 / 0.5 = 1.037\n\nthe exact value is 2.667: the first draw is much closer to it',
      },
      params: { density: 'Density', draws: 'Number of draws', 'density.uniform': 'uniform', 'density.linear': 'linear', 'density.quadratic': 'quadratic' },
    },
  },
};
