/**
 * Leçon bonus OSL, onglet Idée : les schémas en chaîne (FlowFigure) des puces « closure »,
 * « un réseau de nodes », « pourquoi tout le monde l'utilise » et « OSL et MaterialX ». Faits vérifiés dans le README d'OSL
 * (JIT LLVM, « 25 % faster than the equivalent shaders hand-crafted in C », moteurs qui le lisent) et
 * dans la documentation de MaterialX (générateurs OSL, GLSL, MSL, MDL).
 */
import type { Locale } from '../../steps/types';
import type { Flow } from './FlowFigure.svelte';

export type IdeaFlow = 'renderers' | 'materialx';

const FR: Record<IdeaFlow, Flow> = {
  renderers: {
    phases: [
      {
        nodes: [
          { title: 'tiles.osl', sub: 'écrit une fois', tone: 'or' },
          { title: 'oslc → tiles.oso', sub: 'le même fichier pour tous', tone: 'pale' },
        ],
      },
    ],
    fan: { label: 'lu par', chips: ['Arnold', 'RenderMan (patterns)', 'V-Ray', 'Cycles', 'Redshift', '3Delight', 'Clarisse'] },
  },
  materialx: {
    phases: [
      {
        nodes: [
          { title: 'matériau.mtlx', sub: 'un graphe de nœuds standard : images, maths, standard_surface, OpenPBR', tone: 'or' },
          { title: 'générateurs de code', sub: 'traduisent le graphe dans le langage de chaque moteur', tone: 'ciel' },
        ],
      },
    ],
    fan: { label: 'devient', chips: ['OSL · moteurs offline', 'GLSL · temps réel', 'MSL · Metal (Apple)', 'MDL · NVIDIA'] },
  },
};

const EN: Record<IdeaFlow, Flow> = {
  renderers: {
    phases: [
      {
        nodes: [
          { title: 'tiles.osl', sub: 'written once', tone: 'or' },
          { title: 'oslc → tiles.oso', sub: 'the same file for all', tone: 'pale' },
        ],
      },
    ],
    fan: { label: 'read by', chips: ['Arnold', 'RenderMan (patterns)', 'V-Ray', 'Cycles', 'Redshift', '3Delight', 'Clarisse'] },
  },
  materialx: {
    phases: [
      {
        nodes: [
          { title: 'material.mtlx', sub: 'a graph of standard nodes: images, maths, standard_surface, OpenPBR', tone: 'or' },
          { title: 'code generators', sub: 'translate the graph into each renderer’s language', tone: 'ciel' },
        ],
      },
    ],
    fan: { label: 'becomes', chips: ['OSL · offline renderers', 'GLSL · real time', 'MSL · Metal (Apple)', 'MDL · NVIDIA'] },
  },
};

export const ideaFlows: Record<Locale, Record<IdeaFlow, Flow>> = { fr: FR, en: EN };

/** Le shader du schéma « un réseau de nodes » : un damier (pattern) qui donne sa couleur à un diffus (surface). */
export const CHECKER_OSL = `surface checker
    [[ string help = "A pattern feeding a surface" ]]
(
    color A = color(0.1, 0.2, 0.5),
    color B = 0.8,
    float scale = 8 [[ float min = 1, float max = 24 ]]
)
{
    // pattern : une valeur par point, 0 ou 1
    float s = mod(floor(scale * P[0]) + floor(scale * P[1]) + floor(scale * P[2]), 2);
    color Cs = mix(A, B, s);
    // surface : comment la lumière rebondit
    Ci = Cs * diffuse(N);
}`;

/** Le réseau de nodes (puce « un réseau de nodes ») : ce qui se passe sans ou avec OSL. */
export type NetworkMode = 'native' | 'osl';

const NETWORK_FR: Record<NetworkMode, Flow> = {
    native: {
      phases: [
        {
          label: 'à chaque point touché, pour chaque node',
          nodes: [
            { title: 'damier', sub: 'un plugin C++ du moteur : lit {{rose:P}}, rend 0 ou 1', tone: 'ciel' },
            { title: 'mix', sub: 'un autre plugin : choisit la couleur', tone: 'ciel' },
            { title: 'matériau du moteur', sub: 'reçoit la couleur, rend la closure', tone: 'pale' },
          ],
        },
      ],
      caption: "Le moteur appelle les nodes l'un après l'autre, chacun compilé à part, sans rien simplifier entre eux. Le réseau ne s'ouvre que dans ce moteur.",
    },
    osl: {
      phases: [
        {
          label: 'une fois, au chargement de la scène',
          nodes: [
            { title: 'damier → mix → diffuse', sub: 'le réseau, en OSL', tone: 'or' },
            { title: 'fusion et optimisation', sub: 'une seule fonction : constantes précalculées, nodes inutiles retirés', tone: 'ciel' },
            { title: 'LLVM (JIT)', sub: 'traduit en code machine', tone: 'ciel' },
          ],
        },
        {
          label: 'à chaque point touché',
          nodes: [
            { title: 'un seul appel', sub: 'rend Ci = Cs × diffuse(N)', tone: 'rouge' },
            { title: 'closure du moteur', sub: 'le moteur envoie le {{rouge:rayon}} suivant', tone: 'pale' },
          ],
        },
      ],
      badge: 'Le projet OSL mesure ses réseaux environ 25 % plus rapides que les mêmes shaders écrits à la main en C.',
      caption: 'Le même fichier .osl tourne dans tous les moteurs qui lisent OSL.',
    },
};

const NETWORK_EN: Record<NetworkMode, Flow> = {
    native: {
      phases: [
        {
          label: 'at every hit point, for every node',
          nodes: [
            { title: 'checker', sub: 'a C++ plugin of the renderer: reads {{rose:P}}, returns 0 or 1', tone: 'ciel' },
            { title: 'mix', sub: 'another plugin: picks the colour', tone: 'ciel' },
            { title: 'renderer material', sub: 'receives the colour, returns the closure', tone: 'pale' },
          ],
        },
      ],
      caption: 'The renderer calls the nodes one after the other, each compiled on its own, with nothing simplified between them. The network only opens in that renderer.',
    },
    osl: {
      phases: [
        {
          label: 'once, when the scene loads',
          nodes: [
            { title: 'checker → mix → diffuse', sub: 'the network, in OSL', tone: 'or' },
            { title: 'fusion and optimization', sub: 'a single function: constants precomputed, useless nodes removed', tone: 'ciel' },
            { title: 'LLVM (JIT)', sub: 'translated to machine code', tone: 'ciel' },
          ],
        },
        {
          label: 'at every hit point',
          nodes: [
            { title: 'a single call', sub: 'returns Ci = Cs × diffuse(N)', tone: 'rouge' },
            { title: 'renderer closure', sub: 'the renderer sends the next {{rouge:ray}}', tone: 'pale' },
          ],
        },
      ],
      badge: 'The OSL project measures its networks about 25% faster than the same shaders hand-written in C.',
      caption: 'The same .osl file runs in every renderer that reads OSL.',
    },
};

export const networkFlows: Record<Locale, Record<NetworkMode, Flow>> = { fr: NETWORK_FR, en: NETWORK_EN };

/** Puce closure : ce que fait le moteur à chaque point touché, une fois le shader exécuté. */
export const closureSteps: Record<Locale, Flow> = {
  fr: {
    phases: [
      {
        label: 'à chaque point touché',
        nodes: [
          { title: '1. le shader', sub: 'tourne une fois : patterns, poids, {{turquoise:normale}} ; rend Ci', tone: 'or' },
          { title: '2. la liste des lobes', sub: 'Ci aplati : oren_nayar_diffuse_bsdf, dielectric_bsdf, conductor_bsdf… sans ceux de poids nul', tone: 'pale' },
          { title: '3. le tirage', sub: 'un lobe au prorata des poids ; un poids nul n’est jamais tiré', tone: 'ciel' },
          { title: '4. la BSDF du lobe', sub: 'le code du moteur tire la direction du {{rouge:rayon}} suivant', tone: 'rouge' },
        ],
      },
      {
        label: 'avec une lampe (pas dans ces leçons)',
        nodes: [
          { title: '5. chaque lobe répond', sub: 'combien de la lumière de la lampe repart vers le {{rouge:rayon}} : un cosinus pour Lambert, presque rien pour un miroir hors de l’axe', tone: 'pale' },
        ],
      },
    ],
    caption: 'Le coûteux, le réseau de patterns, ne tourne qu’une fois par point. Les BSDF sont de petites fonctions du moteur, qu’il peut appeler autant de fois qu’il veut.',
  },
  en: {
    phases: [
      {
        label: 'at every hit point',
        nodes: [
          { title: '1. the shader', sub: 'runs once: patterns, weights, {{turquoise:normal}}; returns Ci', tone: 'or' },
          { title: '2. the list of lobes', sub: 'Ci flattened: oren_nayar_diffuse_bsdf, dielectric_bsdf, conductor_bsdf… minus the zero-weight ones', tone: 'pale' },
          { title: '3. the draw', sub: 'one lobe in proportion to the weights; a zero weight is never drawn', tone: 'ciel' },
          { title: '4. the lobe’s BSDF', sub: 'the renderer’s code draws the direction of the next {{rouge:ray}}', tone: 'rouge' },
        ],
      },
      {
        label: 'with a lamp (not in these lessons)',
        nodes: [
          { title: '5. every lobe answers', sub: 'how much of the lamp’s light leaves towards the {{rouge:ray}}: a cosine for Lambert, almost nothing for a mirror off its axis', tone: 'pale' },
        ],
      },
    ],
    caption: 'The expensive part, the pattern network, runs only once per point. BSDFs are small renderer functions it can call as many times as it likes.',
  },
};
