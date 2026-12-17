/**
 * Leçon bonus OSL, onglet Idée : les schémas en chaîne (FlowFigure) des puces « compilé une fois »,
 * « pourquoi tout le monde l'utilise » et « OSL et MaterialX ». Faits vérifiés dans le README d'OSL
 * (JIT LLVM, « 25 % faster than the equivalent shaders hand-crafted in C », moteurs qui le lisent) et
 * dans la documentation de MaterialX (générateurs OSL, GLSL, MSL, MDL).
 */
import type { Locale } from '../../steps/types';
import type { Flow } from './FlowFigure.svelte';

export type IdeaFlow = 'compile' | 'renderers' | 'materialx';

const FR: Record<IdeaFlow, Flow> = {
  compile: {
    phases: [
      {
        label: 'une fois, au chargement de la scène',
        nodes: [
          { title: 'tiles.osl', sub: 'le source, écrit par le graphiste', tone: 'or' },
          { title: 'oslc → tiles.oso', sub: 'vérifié, mis en forme intermédiaire', tone: 'pale' },
          { title: 'optimisation', sub: 'paramètres connus : constantes précalculées, branches inutiles retirées, sur tout le réseau', tone: 'ciel' },
          { title: 'LLVM (JIT)', sub: 'traduit en code machine', tone: 'ciel' },
        ],
      },
      {
        label: 'à chaque point touché, des millions de fois',
        nodes: [
          { title: 'code machine', sub: 'calcule les patterns et les poids', tone: 'rouge' },
          { title: 'Ci', sub: 'la liste des closures et de leurs poids', tone: 'rouge' },
          { title: 'closures du moteur', sub: 'les BSDF écrites par le moteur, non compilées par OSL', tone: 'pale' },
        ],
      },
    ],
    badge: 'Le projet OSL mesure ses réseaux environ 25 % plus rapides que les mêmes shaders écrits à la main en C.',
  },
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
  compile: {
    phases: [
      {
        label: 'once, when the scene loads',
        nodes: [
          { title: 'tiles.osl', sub: 'the source, written by the artist', tone: 'or' },
          { title: 'oslc → tiles.oso', sub: 'checked, turned into an intermediate form', tone: 'pale' },
          { title: 'optimization', sub: 'known parameters: constants precomputed, useless branches removed, over the whole network', tone: 'ciel' },
          { title: 'LLVM (JIT)', sub: 'translated to machine code', tone: 'ciel' },
        ],
      },
      {
        label: 'at every hit point, millions of times',
        nodes: [
          { title: 'machine code', sub: 'computes the patterns and the weights', tone: 'rouge' },
          { title: 'Ci', sub: 'the list of closures and their weights', tone: 'rouge' },
          { title: 'renderer closures', sub: 'the BSDFs written by the renderer, not compiled by OSL', tone: 'pale' },
        ],
      },
    ],
    badge: 'The OSL project measures its networks about 25% faster than the same shaders hand-written in C.',
  },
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

/** Le shader du schéma « patterns, puis surface » : un damier (pattern) qui donne sa couleur à un diffus (surface). */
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
