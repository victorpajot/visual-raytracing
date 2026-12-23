/**
 * Les shaders : ce qui transforme un matériau en closures, comme un shader de surface OSL.
 *
 * Le découpage suit celui de Path-Tracer (github.com/jinhgkim/Path-Tracer), qui branche OSL sur le
 * raytracer du livre sans toucher à l'intégrateur :
 *
 *   matériau de la scène ──> shader + valeurs de ses paramètres (un « shader group » en OSL)
 *   impact d'un rayon    ──> ShaderGlobals (P, I, N, Ng, backfacing)
 *                         ──> le shader écrit Ci, un arbre de closures pondérées (somme, produit)
 *                         ──> l'adaptateur aplatit l'arbre en lobes, en choisit un au prorata de
 *                             son poids, et rend (direction, atténuation) à l'intégrateur.
 *
 * L'intégrateur (cpu/tracer.ts, gpu/pathtracer.wgsl) ne connaît que ce couple : il ne sait pas
 * qu'il y a des shaders. OSL lui-même ne tourne pas dans un navigateur (il compile en code machine
 * avec LLVM) : les shaders sont donc écrits ici en TypeScript, et leur source OSL est gardée à côté,
 * à titre de référence (texte affichable, non exécuté). Voir docs/materials.md.
 */
import { CLOSURES, type ClosureId, type ClosureSample, type DiffuseVariant } from './closures';
import type { Rng } from './rng';
import { Vec3, type Color, type Point3 } from './vec3';
import type { Material, Vec3Tuple } from './scene';
import { compileOslCached } from './osl/compile';

// ---- Ce que le shader reçoit ---------------------------------------------------------------

/** Les variables globales d'un shader OSL au point touché (le sous-ensemble utile au tome 1). */
export interface ShaderGlobals {
  /** Le point touché. */
  P: Point3;
  /**
   * La direction du rayon incident. Comme dans le livre, elle n'est pas ramenée à la longueur 1 :
   * les closures la normalisent là où le livre le fait, et les trois moteurs restent identiques au bit près.
   */
  I: Vec3;
  /** La normale, longueur 1, tournée vers le rayon (set_face_normal du livre). */
  N: Vec3;
  /** La normale géométrique (la même que N tant qu'il n'y a ni bump ni normales lissées). */
  Ng: Vec3;
  /** true = le rayon touche la face arrière (il sort de l'objet) : front_face == false dans le livre. */
  backfacing: boolean;
}

/** Les réglages de rendu que les shaders du tome 1 lisent (la variante du rebond diffus, étapes 6-7). */
export interface ShadingOptions {
  diffuse: DiffuseVariant;
}

// ---- Ce que le shader rend : l'arbre Ci ------------------------------------------------------

/** Une closure de l'arbre : son nom, ses paramètres, et un poids (1, 1, 1 tant qu'on ne la multiplie pas). */
export interface ClosureComponent {
  op: 'closure';
  id: ClosureId;
  params: object;
  w: Color;
}
export type ClosureColor =
  | ClosureComponent
  | { op: 'add'; a: ClosureColor; b: ClosureColor }
  | { op: 'mul'; w: Color; c: ClosureColor }
  /** Aucune closure : un shader qui n'écrit pas Ci (la surface absorbe tout). */
  | { op: 'none' };

const ONE = new Vec3(1, 1, 1);

/** `diffuse(N)`, `reflection(N, fuzz)`, `dielectric(N, eta)` : une closure seule, de poids 1. */
export function closure<Id extends ClosureId>(id: Id, params: Parameters<(typeof CLOSURES)[Id]['sample']>[3]): ClosureColor {
  return { op: 'closure', id, params, w: ONE };
}
/** `w * c` : une closure (ou un arbre) multipliée par une couleur ou un nombre. */
export function mul(w: Color | number, c: ClosureColor): ClosureColor {
  return { op: 'mul', w: typeof w === 'number' ? new Vec3(w, w, w) : w, c };
}
/** `a + b` : deux closures superposées (une couche mate + une couche de reflet, par exemple). */
export function add(a: ClosureColor, b: ClosureColor): ClosureColor {
  return { op: 'add', a, b };
}

// ---- Les shaders -----------------------------------------------------------------------------

export interface ShaderParam {
  id: string;
  type: 'float' | 'color';
  default: number | Vec3Tuple;
  min: number;
  max: number;
  help: string;
}

/** Valeurs des paramètres, résolues : un nombre pour un float, un Vec3 pour une couleur. */
export type ParamValues = Record<string, number | Vec3>;

export interface Shader {
  name: string;
  /** La source OSL équivalente (référence, non exécutée). */
  osl: string;
  params: ShaderParam[];
  /**
   * true = Ci ne dépend que des paramètres, pas des ShaderGlobals : le moteur peut l'aplatir une fois
   * pour toutes au chargement de la scène (et le GPU le reçoit déjà aplati).
   */
  uniform: boolean;
  surface(sg: ShaderGlobals, p: ParamValues, opts: ShadingOptions): ClosureColor;
}

const float = (p: ParamValues, id: string) => p[id] as number;
const color = (p: ParamValues, id: string) => p[id] as Vec3;

/** Les closures propres au livre, déclarées comme Path-Tracer déclare les siennes (rtiow.h). */
export const RTWEEKEND_H = `// Closures registered by the renderer (diffuse(N) is standard OSL).
// reflection takes a fuzz here, unlike OSL's reflection(N).
closure color reflection(normal N, float fuzz) [[ int builtin = 1 ]];
closure color dielectric(normal N, float eta) [[ int builtin = 1 ]];`;

export const matte: Shader = {
  name: 'matte',
  osl: `surface matte
    [[ string help = "Matte surface (Lambert)" ]]
(
    float Kd = 1 [[ float min = 0, float max = 1 ]],
    color Cs = 1 [[ float min = 0, float max = 1 ]]
)
{
    Ci = Kd * Cs * diffuse(N);
}`,
  params: [
    { id: 'Kd', type: 'float', default: 1, min: 0, max: 1, help: 'Intensité du diffus' },
    { id: 'Cs', type: 'color', default: [1, 1, 1], min: 0, max: 1, help: "Couleur de base (l'albedo du livre)" },
  ],
  uniform: true,
  surface: (_sg, p, opts) => mul(color(p, 'Cs').scale(float(p, 'Kd')), closure('diffuse', { variant: opts.diffuse })),
};

export const metal: Shader = {
  name: 'metal',
  osl: `#include "rtweekend.h"

surface metal
    [[ string help = "Metal, chapter 10" ]]
(
    color Cs = 0.8 [[ float min = 0, float max = 1 ]],
    float fuzz = 0 [[ float min = 0, float max = 1 ]]
)
{
    Ci = Cs * reflection(N, fuzz);
}`,
  params: [
    { id: 'Cs', type: 'color', default: [0.8, 0.8, 0.8], min: 0, max: 1, help: 'Couleur du reflet' },
    { id: 'fuzz', type: 'float', default: 0, min: 0, max: 1, help: 'Flou du reflet' },
  ],
  uniform: true,
  surface: (_sg, p) => mul(color(p, 'Cs'), closure('reflection', { fuzz: float(p, 'fuzz') })),
};

export const glass: Shader = {
  name: 'glass',
  osl: `#include "rtweekend.h"

surface glass
    [[ string help = "Glass, chapter 11" ]]
(
    color Cs = 1 [[ float min = 0, float max = 1 ]],
    float ior = 1.5 [[ float min = 1, float max = 3 ]]
)
{
    float eta = backfacing() ? ior : 1.0 / ior;
    Ci = Cs * dielectric(N, eta);
}`,
  params: [
    { id: 'Cs', type: 'color', default: [1, 1, 1], min: 0, max: 1, help: 'Couleur de transmission' },
    { id: 'ior', type: 'float', default: 1.5, min: 1, max: 3, help: 'Indice de réfraction' },
  ],
  // Lit backfacing : exécuté à chaque impact.
  uniform: false,
  surface: (sg, p) => {
    const ior = float(p, 'ior');
    return mul(color(p, 'Cs'), closure('dielectric', { eta: sg.backfacing ? ior : 1 / ior }));
  },
};

/** Un mélange mat + métal, pour vérifier que l'adaptateur sait choisir entre plusieurs lobes. */
export const matteMetal: Shader = {
  name: 'matte_metal',
  osl: `#include "rtweekend.h"

surface matte_metal
    [[ string help = "Diffuse plus reflection" ]]
(
    color Cs = 0.5 [[ float min = 0, float max = 1 ]],
    color Cm = 0.8 [[ float min = 0, float max = 1 ]],
    float fuzz = 0 [[ float min = 0, float max = 1 ]],
    float metal_weight = 0.3 [[ float min = 0, float max = 1 ]]
)
{
    Ci = (1 - metal_weight) * Cs * diffuse(N)
       + metal_weight * Cm * reflection(N, fuzz);
}`,
  params: [
    { id: 'Cs', type: 'color', default: [0.5, 0.5, 0.5], min: 0, max: 1, help: 'Couleur du diffus' },
    { id: 'Cm', type: 'color', default: [0.8, 0.8, 0.8], min: 0, max: 1, help: 'Couleur du reflet' },
    { id: 'fuzz', type: 'float', default: 0, min: 0, max: 1, help: 'Flou du reflet' },
    { id: 'metal_weight', type: 'float', default: 0.3, min: 0, max: 1, help: 'Part du reflet' },
  ],
  uniform: true,
  surface: (_sg, p, opts) => {
    const m = float(p, 'metal_weight');
    return add(
      mul((1 - m), mul(color(p, 'Cs'), closure('diffuse', { variant: opts.diffuse }))),
      mul(m, mul(color(p, 'Cm'), closure('reflection', { fuzz: float(p, 'fuzz') }))),
    );
  },
};

export const light: Shader = {
  name: 'light',
  osl: `surface light
    [[ string help = "Light, book 2, chapter 7" ]]
(
    color Le = 4 [[ float min = 0, float max = 100 ]]
)
{
    Ci = Le * emission();
}`,
  params: [{ id: 'Le', type: 'color', default: [4, 4, 4], min: 0, max: 100, help: 'Lumière émise (peut dépasser 1)' }],
  uniform: true,
  surface: (_sg, p) => mul(color(p, 'Le'), closure('emission', {})),
};

/** La lampe du tome 3 (chapitre 9) : son dos n'émet rien. */
export const lightOneSided: Shader = {
  name: 'light_one_sided',
  osl: `surface light_one_sided
    [[ string help = "Light that emits on one side only, book 3, chapter 9" ]]
(
    color Le = 15 [[ float min = 0, float max = 100 ]]
)
{
    if (!backfacing())
        Ci = Le * emission();
}`,
  params: [{ id: 'Le', type: 'color', default: [15, 15, 15], min: 0, max: 100, help: 'Lumière émise, du côté de la normale' }],
  // Lit backfacing : exécuté à chaque impact.
  uniform: false,
  surface: (sg, p) => (sg.backfacing ? { op: 'none' } : mul(color(p, 'Le'), closure('emission', {}))),
};

/** Le volume a son propre type de shader en OSL. Le lecteur OSL de l'app ne lit que les `surface` : cette source est une référence. */
export const fog: Shader = {
  name: 'fog',
  osl: `volume fog
    [[ string help = "Particles of a homogeneous medium, book 2, chapter 9" ]]
(
    color Cs = 1 [[ float min = 0, float max = 1 ]]
)
{
    Ci = Cs * isotropic();
}`,
  params: [{ id: 'Cs', type: 'color', default: [1, 1, 1], min: 0, max: 1, help: 'Ce que renvoie une particule' }],
  uniform: true,
  surface: (_sg, p) => mul(color(p, 'Cs'), closure('isotropic', {})),
};

export const SHADERS: Record<string, Shader> = { matte, metal, glass, matte_metal: matteMetal, light, light_one_sided: lightOneSided, fog };

/** Le shader d'un matériau de la scène, avec ses paramètres résolus (défauts compris). */
export function bindShader(m: Material): { shader: Shader; params: ParamValues } {
  const given: Record<string, number | Vec3Tuple> =
    m.type === 'lambertian'
      ? { Cs: m.albedo }
      : m.type === 'metal'
        ? { Cs: m.albedo, fuzz: m.fuzz }
        : m.type === 'dielectric'
          ? { ior: m.refractionIndex }
          : m.type === 'light'
            ? { Le: m.emit }
            : m.type === 'isotropic'
            ? { Cs: m.albedo }
            : m.params;
  const name = m.type === 'lambertian' ? 'matte' : m.type === 'metal' ? 'metal' : m.type === 'dielectric' ? 'glass' : m.type === 'light' ? (m.oneSided ? 'light_one_sided' : 'light') : m.type === 'isotropic' ? 'fog' : m.shader;
  const shader = m.type === 'shader' && m.osl !== undefined ? compileOslCached(m.osl) : SHADERS[name];
  if (!shader) throw new Error(`Shader inconnu : ${name}`);
  const params: ParamValues = {};
  for (const p of shader.params) {
    const v = given[p.id] ?? p.default;
    params[p.id] = typeof v === 'number' ? v : Vec3.fromArray(v);
  }
  for (const id of Object.keys(given)) {
    if (!shader.params.some((p) => p.id === id)) throw new Error(`Paramètre inconnu pour ${name} : ${id}`);
  }
  return { shader, params };
}

// ---- L'adaptateur : de l'arbre Ci au rebond --------------------------------------------------

/** Un lobe de l'arbre aplati : une closure, ses paramètres, et le poids accumulé depuis la racine. */
export interface Lobe {
  id: ClosureId;
  params: object;
  weight: Color;
}

/** Au-delà, les lobes sont ignorés (comme Path-Tracer). Le GPU en réserve autant par matériau. */
export const MAX_LOBES = 8;

/** Aplatit l'arbre : les produits multiplient les poids, les sommes juxtaposent les lobes. */
export function flatten(c: ClosureColor, weight: Color = ONE, out: Lobe[] = []): Lobe[] {
  if (out.length >= MAX_LOBES) return out;
  switch (c.op) {
    case 'mul':
      return flatten(c.c, weight.mul(c.w), out);
    case 'add':
      flatten(c.a, weight, out);
      return flatten(c.b, weight, out);
    case 'closure':
      out.push({ id: c.id, params: c.params, weight: weight.mul(c.w) });
      return out;
    case 'none':
      return out;
  }
}

/** Ce que l'adaptateur rend : la direction de sortie, l'atténuation, et le lobe choisi. */
export interface ShadingSample extends ClosureSample {
  lobe: number;
}

const mean = (c: Color) => (c.x + c.y + c.z) / 3;

/**
 * Choisit un lobe au prorata de son poids (moyenne RVB), le tire, et rend le poids du lobe × son poids
 * propre / la probabilité de l'avoir choisi : l'estimateur reste sans biais.
 *
 * Écart volontaire avec Path-Tracer : avec un seul lobe, aucun nombre n'est tiré pour le choisir. Les
 * matériaux du livre (un lobe chacun) gardent ainsi exactement la suite de tirages du livre.
 *
 * `steer` (tome 3) remplace le tirage des surfaces mates : une direction choisie autrement, et le poids qui la corrige.
 */
export function sampleLobes(lobes: Lobe[], dirIn: Vec3, n: Vec3, rng: Rng, steer?: () => ClosureSample | null): ShadingSample | null {
  if (lobes.length === 0) return null;
  let chosen = 0;
  let probability = 1;
  if (lobes.length > 1) {
    let total = 0;
    for (const l of lobes) total += Math.max(0, mean(l.weight));
    if (total <= 0) return null;
    const point = rng.random() * total;
    chosen = lobes.length - 1;
    let cumulative = 0;
    for (let k = 0; k < lobes.length; k++) {
      cumulative += Math.max(0, mean(lobes[k].weight));
      if (point < cumulative) {
        chosen = k;
        break;
      }
    }
    probability = Math.max(0, mean(lobes[chosen].weight)) / total;
    if (probability <= 0) return null;
  }
  const l = lobes[chosen];
  const s = steer && l.id === 'diffuse' ? steer() : CLOSURES[l.id].sample(dirIn, n, rng, l.params as never);
  if (!s) return null;
  const weight = l.weight.mul(s.weight);
  return { direction: s.direction, weight: probability === 1 ? weight : weight.scale(1 / probability), lobe: chosen };
}

/**
 * La BSDF × cos de tout l'arbre pour une direction donnée, et la densité avec laquelle `sampleLobes`
 * l'aurait tirée. Inutile au tome 1 ; prévu pour les lampes (tome 2) et l'échantillonnage
 * préférentiel (tome 3).
 */
export function evalLobes(lobes: Lobe[], dirIn: Vec3, n: Vec3, dirOut: Vec3): { value: Color; pdf: number } {
  let total = 0;
  for (const l of lobes) total += Math.max(0, mean(l.weight));
  let value = new Vec3(0, 0, 0);
  let pdf = 0;
  for (const l of lobes) {
    const c = CLOSURES[l.id];
    value = value.add(l.weight.mul(c.eval(dirIn, n, dirOut, l.params as never)));
    if (total > 0) pdf += (Math.max(0, mean(l.weight)) / total) * c.pdf(dirIn, n, dirOut, l.params as never);
  }
  return { value, pdf };
}

/** Les globals par défaut (face avant, normale +y), pour les usages hors impact : couleur à plat, GPU. */
export function defaultGlobals(): ShaderGlobals {
  const up = new Vec3(0, 1, 0);
  return { P: Vec3.zero, I: up.neg(), N: up, Ng: up, backfacing: false };
}
