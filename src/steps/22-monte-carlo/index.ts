/**
 * Étape 22 — Monte-Carlo (tome 3, chapitre 2). La Cornell box de l'étape 19, avec un réglage : les rayons d'un pixel
 * partent de n'importe où, ou chacun d'une case d'une grille. L'extrait Python est celui du début du chapitre : π.
 */
import { piResults } from '../../engine/estimates';
import { cornell3 } from '../../scenes/book3';
import type { StepModule } from '../types';
import python from '../../../python/etapes/22_monte_carlo.py?raw';

export const step: StepModule = {
  id: 'monte-carlo',
  order: 301,
  book: { volume: 3, chapter: 2, version: '4.0.2', anchor: 'asimplemontecarloprogram' },
  params: [
    { id: 'stratify', kind: 'toggle', default: true, primary: true },
    { id: 'spp', kind: 'range', min: 1, max: 1024, step: 1, default: 64, scale: 'log' },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 50 },
    { id: 'width', kind: 'range', min: 16, max: 1200, step: 1, default: 400, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 0.5, step: 0.01, default: 0.02, tabs: ['backstage'] },
  ],
  scene: (v) => cornell3(v, { stratify: Boolean(v.stratify), oneSided: false }),
  resolution: 'scene',
  mobileValues: { width: 240 },
  bookValues: { stratify: true, width: 600, spp: 64, depth: 50 },
  presets: [
    { label: '16 samples', values: { spp: 16 } },
    { label: '64 samples', values: { spp: 64 } },
    { label: '256 samples', values: { spp: 256 } },
    { label: '1024 samples', values: { spp: 1024 } },
  ],
  backstage: '3d',
  backstageLayers: { bounces: true, sky: true },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), frameLookat: true, frameScene: true }),
  requires: ['diffuse', 'positionableCamera', 'quads', 'lights', 'instances'],
  python: { file: 'python/etapes/22_monte_carlo.py', source: python },
  pythonNumbers: piResults,
  ideaFigures: { 0: 'mcPi', 1: 'mcError', 2: 'mcStrata', 3: 'mcImage' },
  texts: {
    fr: {
      title: 'Monte-Carlo',
      ideas: [
        "**{{terme:Monte-Carlo}} : estimer une valeur avec des tirages au hasard.** Des points lancés au hasard dans un carré donnent la surface d'un cercle : il suffit de compter ceux qui tombent dedans. Le moteur fait de même pour un pixel, avec des {{rouge:rayons}} à la place des points.",
        "**L'erreur baisse de moins en moins vite.** Pour la diviser par deux, il faut quatre fois plus de tirages. Un render deux fois moins bruité demande donc quatre fois plus de calcul, et c'est ce que les leçons de ce tome cherchent à éviter.",
        "**La {{terme:stratification}} répartit mieux les mêmes tirages.** On découpe la zone en cases et on tire un point dans chacune. Le hasard ne peut plus laisser un trou d'un côté et un amas de l'autre.",
        "**Dans une image, la grille améliore les bords, pas le bruit des rebonds.** Elle répartit le départ des {{rouge:rayons}} dans le pixel, donc elle lisse les contours. Ce qui se passe ensuite, de rebond en rebond, reste tiré au hasard : c'est le sujet des leçons suivantes.",
      ],
      cases: [
        { title: 'Estimer π', text: 'Combien de tirages faut-il pour connaître π, et avec quelle précision ?', worked: 'mcPi' },
        { title: "L'erreur d'un pixel", text: "Un pixel est une moyenne de tirages, lui aussi. De combien se trompe-t-il, et la grille l'aide-t-elle ?", worked: 'mcPixel' },
      ],
      code: "L'extrait ne rend pas d'image : il estime π, sans grille puis avec, et affiche l'erreur attendue. `draw_plain` et `draw_stratified` consomment les mêmes nombres au hasard ; seule change la façon de les placer. Dans le moteur, la grille s'applique de la même façon au décalage du {{rouge:rayon}} dans son pixel.",
      render:
        "Active ou coupe la grille : les contours de la {{or:lampe}} deviennent plus réguliers, le grain des murs ne change pas. Multiplie ensuite les samples par quatre pour voir ce grain diminuer de moitié.{{livre:Les deux premières images du tome 3, à 600 pixels et 64 samples. Le livre parcourt les cases ligne par ligne ; ici elles sont visitées dans le désordre, pour que l'image soit déjà centrée quand le calcul est en cours. À la fin, le résultat est le même.}}",
      backstage: "Clique un pixel pour suivre ses chemins. Leur premier point suit la grille ; les rebonds partent toujours dans des directions au hasard.",
      bridge:
        "C'est pourquoi un moteur demande des samples au carré : AA 8 dans Arnold veut dire une grille de 8 × 8, soit 64 {{rouge:rayons}} par pixel. Passer d'AA 4 à AA 8 quadruple le calcul et divise le bruit par deux. RenderMan compte les samples directement, avec des suites qui restent bien réparties à chaque ajout.\n\nLa grille perd son avantage quand le nombre de choix augmente : il faudrait un découpage par rebond, et le nombre de cases explose. Les moteurs utilisent alors des suites à faible discrépance (Sobol, PMJ), construites pour rester bien réparties sur beaucoup de dimensions.",
      formulaSection: {
        expr: 'estimate = (f_0 + f_1 + … + f_N−1) / N   expected_error ≈ spread / √N',
        read: "L'estimation est la moyenne des tirages. Son erreur dépend de deux choses : à quel point les tirages diffèrent, et combien on en fait.",
        terms: [
          { sym: 'f_0, f_1, …', name: 'les tirages', text: "La valeur que rapporte chaque tirage : 4 ou 0 pour un point, une quantité de lumière pour un {{rouge:rayon}}." },
          { sym: 'N', name: 'le nombre de tirages', text: 'Pour un pixel, les samples par pixel.' },
          { sym: 'estimate', name: "l'estimation", text: "Ce qu'on affiche. La vraie valeur serait la moyenne d'une infinité de tirages." },
          { sym: 'spread', name: "l'écart type", text: "De combien un tirage s'éloigne de la moyenne. Il dépend de la scène et de la façon de tirer, pas de N." },
          { sym: 'expected_error', name: "l'erreur attendue", text: "De combien l'estimation s'écarte typiquement de la vraie valeur. À l'image, c'est le bruit." },
        ],
        ops: [{ op: 'random' }, { op: 'average' }, { op: 'spread' }, { op: 'sqrt' }, { op: 'stratify' }],
        derivation: [
          { text: "On cherche de combien l'estimation s'écarte de la vraie valeur. On part de l'écart d'un seul tirage, au carré.", math: 'écart_0² ≈ spread²' },
          { text: "Les tirages ne dépendent pas les uns des autres : leurs écarts se compensent en partie. Ce sont leurs carrés qui s'additionnent.", math: '(écart de la somme)² ≈ N · spread²' },
          { text: "On prend la racine pour revenir à un écart.", math: 'écart de la somme ≈ √N · spread' },
          { text: "L'estimation est la somme divisée par N, donc son écart est divisé par N aussi.", math: 'expected_error ≈ √N · spread / N' },
          { text: 'N vaut √N · √N : une racine se simplifie.', math: 'expected_error ≈ spread / √N' },
        ],
        example: '16 points dans le carré, 12 dans le cercle\n\nestimate = 4 · 12 / 16 = 3\n\nécarts : 4 − 3 = 1 pour 12 points, 0 − 3 = −3 pour 4 points\n\nspread = √((12 · 1² + 4 · 3²) / 16) = √3 = 1.732\n\nexpected_error = 1.732 / √16 = 0.433\n\navec 64 points : 1.732 / √64 = 0.2165',
      },
      params: {
        stratify: 'Une grille dans chaque pixel (stratification)',
        spp: 'Rayons par pixel (samples)',
        depth: 'Profondeur max (rebonds)',
        width: 'Largeur de l’image (pixels)',
        rays: 'Rayons affichés (% des pixels)',
      },
    },
    en: {
      title: 'Monte Carlo',
      ideas: [
        '**{{terme:Monte Carlo}}: estimating a value with random draws.** Points thrown at random into a square give the area of a circle: we only have to count those that fall inside. The renderer does the same for a pixel, with {{rouge:rays}} in place of the points.',
        '**The error goes down more and more slowly.** To halve it, it takes four times more draws. So a render with half the noise needs four times the computation, and that is what the lessons of this volume try to avoid.',
        '**{{terme:Stratification}} spreads the same draws better.** We cut the area into cells and draw one point in each. Chance can no longer leave a hole on one side and a cluster on the other.',
        '**In an image, the grid improves the edges, not the noise of the bounces.** It spreads the start of the {{rouge:rays}} in the pixel, so it smooths the outlines. What happens next, bounce after bounce, is still drawn at random: that is the subject of the next lessons.',
      ],
      cases: [
        { title: 'Estimating π', text: 'How many draws does it take to know π, and how precisely?', worked: 'mcPi' },
        { title: 'The error of a pixel', text: 'A pixel is a mean of draws too. How far off is it, and does the grid help?', worked: 'mcPixel' },
      ],
      code: 'The excerpt does not render an image: it estimates π, without a grid then with one, and prints the expected error. `draw_plain` and `draw_stratified` consume the same random numbers; only the way of placing them changes. In the renderer, the grid applies in the same way to the offset of the {{rouge:ray}} in its pixel.',
      render:
        'Turn the grid on or off: the outlines of the {{or:lamp}} become more even, the grain of the walls does not change. Then multiply the samples by four to see this grain drop by half.{{livre:The first two images of book 3, at 600 pixels and 64 samples. The book goes through the cells row by row; here they are visited out of order, so that the image is already centred while it is being computed. In the end, the result is the same.}}',
      backstage: 'Click a pixel to follow its paths. Their first point follows the grid; the bounces still leave in random directions.',
      bridge:
        "This is why a renderer asks for squared samples: AA 8 in Arnold means a grid of 8 × 8, so 64 {{rouge:rays}} per pixel. Going from AA 4 to AA 8 multiplies the computation by four and halves the noise. RenderMan counts the samples directly, with sequences that stay well spread at each addition.\n\nThe grid loses its advantage when the number of choices grows: it would take one subdivision per bounce, and the number of cells explodes. Renderers then use low-discrepancy sequences (Sobol, PMJ), built to stay well spread over many dimensions.",
      formulaSection: {
        expr: 'estimate = (f_0 + f_1 + … + f_N−1) / N   expected_error ≈ spread / √N',
        read: 'The estimate is the mean of the draws. Its error depends on two things: how much the draws differ, and how many we make.',
        terms: [
          { sym: 'f_0, f_1, …', name: 'the draws', text: 'The value each draw brings: 4 or 0 for a point, an amount of light for a {{rouge:ray}}.' },
          { sym: 'N', name: 'the number of draws', text: 'For a pixel, the samples per pixel.' },
          { sym: 'estimate', name: 'the estimate', text: 'What we display. The true value would be the mean of an infinity of draws.' },
          { sym: 'spread', name: 'the standard deviation', text: 'How far a draw is from the mean. It depends on the scene and on the way of drawing, not on N.' },
          { sym: 'expected_error', name: 'the expected error', text: 'How far the estimate typically is from the true value. In the image, this is the noise.' },
        ],
        ops: [{ op: 'random' }, { op: 'average' }, { op: 'spread' }, { op: 'sqrt' }, { op: 'stratify' }],
        derivation: [
          { text: 'We look for how far the estimate is from the true value. We start from the deviation of a single draw, squared.', math: 'deviation_0² ≈ spread²' },
          { text: 'The draws do not depend on each other: their deviations partly cancel out. It is their squares that add up.', math: '(deviation of the sum)² ≈ N · spread²' },
          { text: 'We take the root to come back to a deviation.', math: 'deviation of the sum ≈ √N · spread' },
          { text: 'The estimate is the sum divided by N, so its deviation is divided by N too.', math: 'expected_error ≈ √N · spread / N' },
          { text: 'N is √N · √N: one root cancels out.', math: 'expected_error ≈ spread / √N' },
        ],
        example: '16 points in the square, 12 in the circle\n\nestimate = 4 · 12 / 16 = 3\n\ndeviations: 4 − 3 = 1 for 12 points, 0 − 3 = −3 for 4 points\n\nspread = √((12 · 1² + 4 · 3²) / 16) = √3 = 1.732\n\nexpected_error = 1.732 / √16 = 0.433\n\nwith 64 points: 1.732 / √64 = 0.2165',
      },
      params: {
        stratify: 'A grid in each pixel (stratification)',
        spp: 'Rays per pixel (samples)',
        depth: 'Max depth (bounces)',
        width: 'Image width (pixels)',
        rays: 'Rays shown (% of pixels)',
      },
    },
  },
};
