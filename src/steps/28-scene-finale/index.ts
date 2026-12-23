/**
 * Étape 28 — Scène finale du tome 3 (chapitres 12 et 13). La Cornell box avec une sphère de verre (ou un bloc miroir),
 * et des rebonds qui visent la lampe, la sphère, ou les deux. Les mesures citées viennent du moteur, à samples égaux.
 */
import { BALL, LAMP, cornell3 } from '../../scenes/book3';
import type { ParamValues, StepModule } from '../types';
import type { Sampling } from '../../engine/scene';
import python from '../../../python/etapes/28_scene_finale.py?raw';

function sampling(v: ParamValues): Sampling {
  const glass = v.content !== 'metal';
  // Le bloc miroir n'est pas une cible possible : sans la sphère, viser « la sphère » ne vise rien.
  const targets = v.aim === 'lamp' ? [LAMP] : v.aim === 'ball' ? (glass ? [BALL] : []) : v.aim === 'both' ? (glass ? [LAMP, BALL] : [LAMP]) : [];
  return targets.length ? { strategy: 'mixture', targets } : { strategy: 'cosine' };
}

export const step: StepModule = {
  id: 'scene-finale-3',
  order: 307,
  book: { volume: 3, chapter: 12, chapterTo: 13, version: '4.0.2', anchor: 'cleaninguppdfmanagement' },
  params: [
    { id: 'content', kind: 'choice', options: ['glass', 'metal'], default: 'glass' },
    { id: 'aim', kind: 'choice', options: ['none', 'lamp', 'ball', 'both'], default: 'both', primary: true },
    { id: 'spp', kind: 'range', min: 1, max: 5000, step: 1, default: 400, scale: 'log' },
    { id: 'depth', kind: 'range', min: 1, max: 50, step: 1, default: 50 },
    { id: 'width', kind: 'range', min: 16, max: 1200, step: 1, default: 400, scale: 'log' },
    { id: 'rays', kind: 'range', min: 0, max: 0.5, step: 0.01, default: 0.02, tabs: ['backstage'] },
  ],
  scene: (v) => cornell3(v, { sampling: sampling(v), content: v.content === 'metal' ? 'metal' : 'glass' }),
  resolution: 'scene',
  mobileValues: { spp: 100, width: 240 },
  pythonValues: { width: 32, spp: 16, depth: 10 },
  bookValues: { content: 'glass', aim: 'both', width: 600, spp: 1000, depth: 50 },
  presets: [
    { label: { fr: 'verre, sans viser', en: 'glass, no target' }, values: { content: 'glass', aim: 'none' } },
    { label: { fr: 'verre, lampe', en: 'glass, lamp' }, values: { content: 'glass', aim: 'lamp' } },
    { label: { fr: 'verre, lampe et sphère', en: 'glass, lamp and sphere' }, values: { content: 'glass', aim: 'both' } },
    { label: { fr: 'bloc miroir', en: 'mirror block' }, values: { content: 'metal', aim: 'lamp' } },
    { label: '16 samples', values: { spp: 16 } },
    { label: '1000 samples', values: { spp: 1000 } },
  ],
  backstage: '3d',
  backstageLayers: { bounces: true, sky: true },
  backstageOptions: (v) => ({ raysPercent: Number(v.rays), frameLookat: true, frameScene: true }),
  requires: ['diffuse', 'metal', 'dielectric', 'positionableCamera', 'quads', 'lights', 'instances', 'sampling'],
  python: { file: 'python/etapes/28_scene_finale.py', source: python },
  ideaFigures: { 0: 'final3Metal', 1: 'final3Targets', 2: 'final3Cone', 3: 'final3Nan' },
  texts: {
    fr: {
      title: 'Scène finale du tome 3',
      ideas: [
        "**Un métal poli et le verre gardent leur propre direction.** La lumière y repart dans une seule direction, calculée par la réflexion ou la réfraction. Viser la {{or:lampe}} depuis ces surfaces n'aurait pas de sens : elles ne renvoient rien ailleurs.",
        "**On peut viser autre chose qu'une {{or:lampe}}.** La {{ciel:sphère}} de verre concentre la lumière sur le sol, et c'est la {{terme:caustique}}. Un rebond qui ne trouve ce trajet que par hasard rapporte beaucoup d'un coup, d'où des points blancs isolés ; viser aussi la {{ciel:sphère}} rend ces trajets fréquents, donc moins forts.",
        "**Viser une {{ciel:sphère}}, c'est tirer dans le cône qui la contient.** Un point au hasard sur sa surface tomberait souvent derrière, caché par l'avant. Le cône ne couvre que ce qui est visible, et toutes ses directions ont la même densité.",
        "**Un seul calcul impossible peut noircir un pixel.** Diviser zéro par zéro, ou prendre la racine d'un nombre négatif, donne un {{terme:NaN}}. Il se propage à toute la moyenne : il faut l'empêcher à la source, ou écarter ce sample.",
      ],
      cases: [
        { title: 'Un rebond vers la sphère', text: 'Avec quelle densité tire-t-on une direction vers une sphère ?', worked: 'final3Ball' },
        { title: 'Que faut-il viser ?', text: 'Sur le sol, puis dans la caustique : quelle cible réduit le bruit ?', worked: 'final3Noise' },
        { title: 'Un pixel noir', text: "D'où vient un NaN, et comment s'en débarrasser ?", worked: 'final3Nan' },
      ],
      code: "`random_to_ball` et `ball_pdf` font pour la sphère ce que la leçon {{lecon:viser-lampe:Viser la lampe}} faisait pour la lampe. `random_mixture` choisit entre les deux cibles. Dans `color_seen`, le verre sort avant le calcul des densités.",
      render:
        "Compare « verre, lampe » et « verre, lampe et sphère ». Mesuré avec ce moteur sur toute l'image, viser aussi la sphère rend les samples les plus forts deux fois moins lumineux, et le bruit total baisse d'un quart. Le grain ordinaire, lui, monte d'un tiers : un tirage ciblé sur deux part vers la sphère, donc la lumière directe en reçoit moitié moins. Le bloc miroir, lui, laisse du bruit au plafond, parce que rien ne vise son reflet.{{livre:Images 12 à 15 du tome 3, à 600 pixels et 1000 samples. Mesures faites à 40 pixels de large, sur 3000 samples par pixel.}}",
      backstage: 'Clique un pixel du sol près de la sphère : une partie des rebonds se serre vers elle, une autre vers la lampe, et le reste se répartit autour de la normale.',
      bridge:
        "Les points blancs isolés sont les fireflies de production. On les traite de deux façons : mieux tirer, comme ici, ou limiter la valeur d'un sample (`AA_sample_clamp` dans Arnold), ce qui perd de l'énergie, donc assombrit les caustiques. Dans Nuke, un pixel NaN contamine tout ce qui passe dessus, un flou par exemple : il faut le corriger avant tout filtre.\n\nLa suite du parcours, pour rapprocher ce moteur d'un moteur de production : des reflets rugueux réalistes (GGX), un dôme HDRI qu'on vise selon sa luminosité, des chemins tirés aussi depuis les lampes pour les caustiques (bidirectionnel), et des longueurs d'onde à la place du RVB (spectral). Tous reposent sur la même règle : tirer où la lumière passe, puis diviser par la densité.",
      formulaSection: {
        expr: 'cos_max = √(1 − {{vert:radius}}² / distance²)   cos_theta = 1 + r2 · (cos_max − 1)   {{orange:ball_pdf}} = 1 / (2π · (1 − cos_max))',
        read: "Le bord du cône, une direction tirée dedans, et la densité de cette direction.",
        terms: [
          { sym: 'distance', name: 'du point au centre', text: 'De {{rose:P}} au {{violet:centre}} de la {{ciel:sphère}}.' },
          { sym: '{{vert:radius}}', name: 'le rayon de la sphère', text: 'Toujours plus petit que la distance, puisque {{rose:P}} est dehors.' },
          { sym: 'cos_max', name: 'le bord du cône', text: "Le cosinus de l'angle entre l'axe et un {{rouge:rayon}} qui frôle la {{ciel:sphère}}. Près de 1 quand elle est loin, 0 quand on la touche." },
          { sym: 'cos_theta', name: 'la direction tirée', text: "Le cosinus de son angle avec l'axe, entre cos_max et 1. L'angle autour de l'axe est tiré à part, comme à la leçon {{lecon:directions:Tirer une direction}}." },
          { sym: '{{orange:ball_pdf}}', name: 'la densité vers la sphère', text: 'Constante dans le cône, 0 en dehors.' },
        ],
        ops: [{ op: 'random' }, { op: 'sqrt' }, { op: 'solid_angle' }, { op: 'pdf' }, { op: 'change_basis' }],
        derivation: [
          { text: "On cherche d'abord le bord du cône. Le rayon qui frôle la sphère est perpendiculaire à son rayon : le triangle P, centre, point de contact a un angle droit.", math: 'sin_max = radius / distance' },
          { text: 'Le carré du sinus et celui du cosinus font 1.', math: 'cos_max² = 1 − radius² / distance²' },
          { text: 'On prend la racine.', math: 'cos_max = √(1 − radius² / distance²)' },
          { text: "On cherche ensuite l'angle solide du cône : la calotte qu'il découpe sur la sphère de rayon 1 autour de P. La surface d'une calotte est 2π fois sa hauteur, et celle-ci va de cos_max à 1.", math: 'solid_angle = 2π · (1 − cos_max)' },
          { text: 'Toutes les directions du cône se valent, et la densité fait 1 en tout.', math: 'ball_pdf = 1 / solid_angle = 1 / (2π · (1 − cos_max))' },
          { text: "La surface ne dépend que de la hauteur : tirer la hauteur sans préférence entre 1 et cos_max répartit donc les directions également.", math: 'cos_theta = 1 + r2 · (cos_max − 1)' },
        ],
        example:
          'P = [190, 0, 310], centre = [190, 90, 190], radius = 90\n\naxis = [0, 90, −120]\n\ndistance = √(8100 + 14400) = 150\n\ncos_max = √(1 − 8100 / 22500) = √0.64 = 0.8\n\nr2 = 0.5 : cos_theta = 1 + 0.5 · (0.8 − 1) = 0.9\n\nsolid_angle = 2π · 0.2 = 1.257\n\nball_pdf = 1 / 1.257 = 0.7958\n\nvers le centre, la lampe est ailleurs : targets_pdf = (0 + 0.7958) / 2 = 0.3979\n\ncosine_pdf = 0.6 / π = 0.191\n\npdf_value = 0.5 · 0.191 + 0.5 · 0.3979 = 0.2944\n\nweight = 0.191 / 0.2944 = 0.6487',
      },
      params: {
        content: 'Objet', 'content.glass': 'sphère de verre', 'content.metal': 'bloc miroir', aim: 'Cibles', 'aim.none': 'aucune', 'aim.lamp': 'la lampe', 'aim.ball': 'la sphère', 'aim.both': 'les deux',
        spp: 'Rayons par pixel (samples)', depth: 'Profondeur max (rebonds)', width: 'Largeur de l’image (pixels)', rays: 'Rayons affichés (% des pixels)',
      },
    },
    en: {
      title: 'Final scene of book 3',
      ideas: [
        '**A polished metal and glass keep their own direction.** Light leaves them in a single direction, computed by reflection or refraction. Aiming at the {{or:lamp}} from these surfaces would make no sense: they send nothing back anywhere else.',
        '**We can aim at something other than a {{or:lamp}}.** The glass {{ciel:sphere}} concentrates light on the floor, and this is the {{terme:caustic}}. A bounce that finds this path only by chance brings a lot at once, hence isolated white dots; aiming at the {{ciel:sphere}} too makes these paths frequent, so weaker.',
        '**Aiming at a {{ciel:sphere}} means drawing inside the cone that contains it.** A random point on its surface would often fall behind, hidden by the front. The cone only covers what is visible, and all its directions have the same density.',
        '**A single impossible computation can blacken a pixel.** Dividing zero by zero, or taking the root of a negative number, gives a {{terme:NaN}}. It spreads to the whole mean: we must prevent it at the source, or drop that sample.',
      ],
      cases: [
        { title: 'A bounce to the sphere', text: 'With what density do we draw a direction to a sphere?', worked: 'final3Ball' },
        { title: 'What should we aim at?', text: 'On the floor, then in the caustic: which target reduces the noise?', worked: 'final3Noise' },
        { title: 'A black pixel', text: 'Where does a NaN come from, and how do we get rid of it?', worked: 'final3Nan' },
      ],
      code: '`random_to_ball` and `ball_pdf` do for the sphere what the {{lecon:viser-lampe:Aiming at the lamp}} lesson did for the lamp. `random_mixture` chooses between the two targets. In `color_seen`, glass leaves before the densities are computed.',
      render:
        'Compare “glass, lamp” and “glass, lamp and sphere”. Measured with this renderer over the whole image, aiming at the sphere too makes the strongest samples half as bright, and the total noise drops by a quarter. The ordinary grain, though, goes up by a third: one targeted draw in two goes to the sphere, so direct light gets half as many. The mirror block leaves noise on the ceiling, because nothing aims at its reflection.{{livre:Images 12 to 15 of book 3, at 600 pixels and 1000 samples. Measured at 40 pixels wide, over 3000 samples per pixel.}}',
      backstage: 'Click a pixel of the floor near the sphere: some of the bounces gather towards it, others towards the lamp, and the rest spread around the normal.',
      bridge:
        "The isolated white dots are the fireflies of production. There are two ways to treat them: draw better, as here, or limit the value of a sample (`AA_sample_clamp` in Arnold), which loses energy and so darkens the caustics. In Nuke, a NaN pixel contaminates everything that passes over it, a blur for instance: it must be fixed before any filter.\n\nWhat comes next, to bring this renderer closer to a production one: realistic rough reflections (GGX), an HDRI dome that we aim at according to its brightness, paths also drawn from the lamps for the caustics (bidirectional), and wavelengths in place of RGB (spectral). They all rest on the same rule: draw where the light goes, then divide by the density.",
      formulaSection: {
        expr: 'cos_max = √(1 − {{vert:radius}}² / distance²)   cos_theta = 1 + r2 · (cos_max − 1)   {{orange:ball_pdf}} = 1 / (2π · (1 − cos_max))',
        read: 'The edge of the cone, a direction drawn inside, and the density of this direction.',
        terms: [
          { sym: 'distance', name: 'from the point to the centre', text: 'From {{rose:P}} to the {{violet:centre}} of the {{ciel:sphere}}.' },
          { sym: '{{vert:radius}}', name: 'the radius of the sphere', text: 'Always smaller than the distance, since {{rose:P}} is outside.' },
          { sym: 'cos_max', name: 'the edge of the cone', text: 'The cosine of the angle between the axis and a {{rouge:ray}} that grazes the {{ciel:sphere}}. Close to 1 when it is far away, 0 when we touch it.' },
          { sym: 'cos_theta', name: 'the drawn direction', text: 'The cosine of its angle with the axis, between cos_max and 1. The angle around the axis is drawn separately, as in the {{lecon:directions:Drawing a direction}} lesson.' },
          { sym: '{{orange:ball_pdf}}', name: 'the density to the sphere', text: 'Constant inside the cone, 0 outside.' },
        ],
        ops: [{ op: 'random' }, { op: 'sqrt' }, { op: 'solid_angle' }, { op: 'pdf' }, { op: 'change_basis' }],
        derivation: [
          { text: 'We first look for the edge of the cone. The ray that grazes the sphere is perpendicular to its radius: the triangle P, centre, contact point has a right angle.', math: 'sin_max = radius / distance' },
          { text: 'The square of the sine and that of the cosine add up to 1.', math: 'cos_max² = 1 − radius² / distance²' },
          { text: 'We take the root.', math: 'cos_max = √(1 − radius² / distance²)' },
          { text: 'We then look for the solid angle of the cone: the cap it cuts on the sphere of radius 1 around P. The area of a cap is 2π times its height, and this height goes from cos_max to 1.', math: 'solid_angle = 2π · (1 − cos_max)' },
          { text: 'All the directions of the cone are equal, and the density adds up to 1.', math: 'ball_pdf = 1 / solid_angle = 1 / (2π · (1 − cos_max))' },
          { text: 'The area only depends on the height: so drawing the height with no preference between 1 and cos_max spreads the directions evenly.', math: 'cos_theta = 1 + r2 · (cos_max − 1)' },
        ],
        example:
          'P = [190, 0, 310], centre = [190, 90, 190], radius = 90\n\naxis = [0, 90, −120]\n\ndistance = √(8100 + 14400) = 150\n\ncos_max = √(1 − 8100 / 22500) = √0.64 = 0.8\n\nr2 = 0.5: cos_theta = 1 + 0.5 · (0.8 − 1) = 0.9\n\nsolid_angle = 2π · 0.2 = 1.257\n\nball_pdf = 1 / 1.257 = 0.7958\n\ntowards the centre, the lamp is elsewhere: targets_pdf = (0 + 0.7958) / 2 = 0.3979\n\ncosine_pdf = 0.6 / π = 0.191\n\npdf_value = 0.5 · 0.191 + 0.5 · 0.3979 = 0.2944\n\nweight = 0.191 / 0.2944 = 0.6487',
      },
      params: {
        content: 'Object', 'content.glass': 'glass sphere', 'content.metal': 'mirror block', aim: 'Targets', 'aim.none': 'none', 'aim.lamp': 'the lamp', 'aim.ball': 'the sphere', 'aim.both': 'both',
        spp: 'Rays per pixel (samples)', depth: 'Max depth (bounces)', width: 'Image width (pixels)', rays: 'Rays shown (% of pixels)',
      },
    },
  },
};
