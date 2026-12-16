/**
 * Génération du WGSL d'un shader OSL qui lit P, I, N ou Ng : le GPU ne peut plus se contenter d'une
 * table de lobes aplatie par le CPU, il exécute le shader à chaque impact.
 *
 * Chaque shader (une source) devient une fonction `osl_K(sg, base)` : les valeurs de ses paramètres,
 * propres à chaque matériau, sont lues dans le buffer `oslParams` à partir de `base` (gpu/pack.ts les y
 * range, dans l'ordre des paramètres) ; les variables locales deviennent des `var`, et chaque écriture
 * dans Ci pousse ses lobes dans un tableau privé (`oslPush`) que l'adaptateur lit ensuite comme la table.
 *
 * Les closures sont développées à la génération : `w * (a + b)` pousse `w·a` puis `w·b`, avec le poids
 * multiplié de la racine vers la feuille, dans le même ordre que flatten() côté CPU.
 */
import { CLOSURE_IDS } from '../closures';
import type { ParamValues } from '../shaders';
import { OSL_CLOSURES, type OslShader, type Ty } from './compile';
import { TRIPLES, type Expr, type Stmt } from './parser';

const isTriple = (t: Ty) => (TRIPLES as readonly string[]).includes(t);

const wt = (t: Ty) => (t === 'int' ? 'i32' : t === 'float' ? 'f32' : t === 'bool' ? 'bool' : 'vec3f');

/** Un nombre en littéral f32 (toujours avec un point ou un exposant). */
export function f32Lit(v: number): string {
  if (!Number.isFinite(v)) throw new Error(`valeur non finie : ${v}`);
  const s = String(v);
  return /[.e]/.test(s) ? s : `${s}.0`;
}

/** Convertit le code `c` du type `from` vers le type `to`. */
function cv(c: string, from: Ty, to: Ty): string {
  if (from === to || (isTriple(from) && isTriple(to))) return c;
  if (to === 'bool') return from === 'int' ? `(${c} != 0i)` : from === 'float' ? `(${c} != 0.0)` : c;
  if (from === 'bool') {
    if (to === 'int') return `select(0i, 1i, ${c})`;
    const f = `select(0.0, 1.0, ${c})`;
    return isTriple(to) ? `vec3f(${f})` : f;
  }
  if (to === 'float') return `f32(${c})`;
  if (to === 'int') return `i32(${c})`;
  // vers un triplet
  return from === 'int' ? `vec3f(f32(${c}))` : `vec3f(${c})`;
}

/** Les fonctions communes à tous les shaders générés (ajoutées une fois, en tête du code généré). */
export const OSL_WGSL_PRELUDE = `// ---- Shaders OSL exécutés à chaque impact (code généré par src/engine/osl/wgsl.ts) ----
@group(0) @binding(4) var<storage, read> oslParams: array<f32>;
var<private> oslLobes: array<Lobe, ${8}>;
var<private> oslCount: u32;
struct OslGlobals { P: vec3f, I: vec3f, N: vec3f, Ng: vec3f, backfacing: bool };
// L'arbre Ci aplati au fil de l'exécution : un lobe de plus (au-delà de 8, ignoré, comme flatten()).
fn oslPush(w: vec3f, closure: u32, param: f32) {
  if (oslCount < 8u) {
    oslLobes[oslCount] = Lobe(w, param, closure, 0u, 0u, 0u);
    oslCount++;
  }
}
// Le lobe k : dans le tableau du shader exécuté (start = OSL_LOCAL), sinon dans la table aplatie par le CPU.
fn lobeAt(start: u32, k: u32) -> Lobe {
  if (start == 0xFFFFFFFFu) { return oslLobes[k]; }
  return lobes[start + k];
}
fn oslNormalize(v: vec3f) -> vec3f {
  let l = length(v);
  return select(v, v / l, l > 0.0);
}
fn oslMod(a: vec3f, b: vec3f) -> vec3f { return select(a - b * floor(a / b), vec3f(0.0), b == vec3f(0.0)); }
fn oslModF(a: f32, b: f32) -> f32 { return select(a - b * floor(a / b), 0.0, b == 0.0); }
fn oslIDiv(a: i32, b: i32) -> i32 { return select(a / b, 0i, b == 0i); }
`;

/** Le nombre de flottants qu'occupent les paramètres d'un shader dans oslParams. */
export function paramWords(shader: OslShader): number {
  return shader.typed.prog.params.reduce((n, p) => n + (isTriple(p.type) ? 3 : 1), 0);
}

/** Range les valeurs des paramètres d'un matériau, dans l'ordre que lit shaderWgsl. */
export function packParamValues(shader: OslShader, values: ParamValues, out: number[]): void {
  for (const p of shader.typed.prog.params) {
    const v = values[p.name];
    if (typeof v === 'number') out.push(v);
    else out.push(v.x, v.y, v.z);
  }
}

/** La fonction WGSL d'un shader. */
export function shaderWgsl(shader: OslShader, fnName: string): string {
  const { typed } = shader;
  const { types, slotOf } = typed;
  const ty = (e: Expr) => types.get(e)!;
  const names = new Map<number, string>();
  const nameOf = (id: number) => names.get(id)!;
  for (const s of typed.slots) {
    if (s.kind === 'global') names.set(s.id, `sg.${s.name}`);
    else if (s.kind === 'param') names.set(s.id, `p_${s.name}`);
    else if (s.kind === 'local') names.set(s.id, `v${s.id}_${s.name}`);
  }

  const expr = (e: Expr): string => {
    switch (e.k) {
      case 'num':
        return e.int ? `${e.value}i` : f32Lit(e.value);
      case 'var':
        return nameOf(slotOf.get(e)!.id);
      case 'unary':
        return e.op === '!' ? `(!${cv(expr(e.e), ty(e.e), 'bool')})` : `(-${cv(expr(e.e), ty(e.e), ty(e))})`;
      case 'binary': {
        const ta = ty(e.a);
        const tb = ty(e.b);
        if (e.op === '&&' || e.op === '||') return `(${cv(expr(e.a), ta, 'bool')} ${e.op} ${cv(expr(e.b), tb, 'bool')})`;
        if (['==', '!=', '<', '>', '<=', '>='].includes(e.op)) {
          if (isTriple(ta) || isTriple(tb)) {
            const c = `all(${cv(expr(e.a), ta, 'color')} == ${cv(expr(e.b), tb, 'color')})`;
            return e.op === '==' ? c : `(!${c})`;
          }
          const common: Ty = ta === 'float' || tb === 'float' ? 'float' : 'int';
          return `(${cv(expr(e.a), ta, common)} ${e.op} ${cv(expr(e.b), tb, common)})`;
        }
        const r = ty(e);
        if (r === 'closure') throw new Error('closure hors de Ci');
        const a = cv(expr(e.a), ta, r);
        const b = cv(expr(e.b), tb, r);
        if (r === 'int' && e.op === '/') return `oslIDiv(${a}, ${b})`;
        return `(${a} ${e.op} ${b})`;
      }
      case 'ternary': {
        const r = ty(e);
        return `select(${cv(expr(e.b), ty(e.b), r)}, ${cv(expr(e.a), ty(e.a), r)}, ${cv(expr(e.c), ty(e.c), 'bool')})`;
      }
      case 'index':
        return `${expr(e.e)}[${expr(e.i)}]`;
      case 'call':
        return call(e);
    }
  };

  const call = (e: Extract<Expr, { k: 'call' }>): string => {
    const r = ty(e);
    const args = e.args.map((a) => [expr(a), ty(a)] as const);
    const as = (k: number, t: Ty) => cv(args[k][0], args[k][1], t);
    switch (e.name) {
      case 'color':
      case 'point':
      case 'vector':
      case 'normal':
        return args.length === 1 ? as(0, 'color') : `vec3f(${as(0, 'float')}, ${as(1, 'float')}, ${as(2, 'float')})`;
      case 'float':
        return as(0, 'float');
      case 'int':
        return args[0][1] === 'float' ? `i32(${args[0][0]})` : as(0, 'int');
      case 'backfacing':
        return 'sg.backfacing';
      case 'dot':
      case 'cross':
      case 'length':
      case 'distance':
        return `${e.name}(${args.map((_, k) => as(k, 'color')).join(', ')})`;
      case 'normalize':
        return `oslNormalize(${as(0, 'color')})`;
      case 'mod':
        return isTriple(r) ? `oslMod(${as(0, r)}, ${as(1, r)})` : `oslModF(${as(0, r)}, ${as(1, r)})`;
      default:
        // abs, sqrt, floor, ceil, sin, cos, exp, log, min, max, pow, step, clamp, smoothstep, mix :
        // les arguments au type du résultat (un nombre devient un triplet (x, x, x) si besoin).
        return `${e.name}(${args.map((_, k) => as(k, r)).join(', ')})`;
    }
  };

  /** Les lobes d'une expression closure, multipliés par le poids `w` (code vec3f). */
  const lower = (e: Expr, w: string): string[] => {
    if (e.k === 'call') {
      const cl = OSL_CLOSURES[e.name];
      const id = CLOSURE_IDS.indexOf(cl.id);
      const param = cl.param ? cv(expr(e.args[1]), ty(e.args[1]), 'float') : '0.0';
      return [`oslPush(${w}, ${id}u, ${param});`];
    }
    if (e.k === 'binary') {
      const ta = ty(e.a);
      const tb = ty(e.b);
      if (e.op === '+') return [...lower(e.a, w), ...lower(e.b, w)];
      if (e.op === '/') return lower(e.a, `(${w} * (vec3f(1.0) / ${cv(expr(e.b), tb, 'color')}))`);
      const [c, x, tx] = ta === 'closure' ? [e.a, e.b, tb] : [e.b, e.a, ta];
      return lower(c, `(${w} * ${cv(expr(x), tx, 'color')})`);
    }
    throw new Error('expression closure inattendue');
  };

  const pad = (d: number) => '  '.repeat(d);
  const stmts = (body: Stmt[], d: number): string[] => body.flatMap((s) => stmt(s, d));
  const stmt = (s: Stmt, d: number): string[] => {
    switch (s.k) {
      case 'block':
        return [`${pad(d)}{`, ...stmts(s.body, d + 1), `${pad(d)}}`];
      case 'if': {
        const out = [`${pad(d)}if (${cv(expr(s.cond), ty(s.cond), 'bool')}) {`, ...stmts(s.then, d + 1)];
        if (s.else) out.push(`${pad(d)}} else {`, ...stmts(s.else, d + 1));
        out.push(`${pad(d)}}`);
        return out;
      }
      case 'decl': {
        const slot = slotOf.get(s)!;
        const init = s.init ? ` = ${cv(expr(s.init), ty(s.init), s.type)}` : '';
        return [`${pad(d)}var ${nameOf(slot.id)}: ${wt(s.type)}${init};`];
      }
      case 'assign': {
        const slot = slotOf.get(s.target)!;
        if (slot.kind === 'ci') {
          const pushes = lower(s.value, 'vec3f(1.0)').map((l) => pad(d) + l);
          return s.op === '=' ? [`${pad(d)}oslCount = 0u;`, ...pushes] : pushes;
        }
        const tv = ty(s.value);
        if (s.target.index) {
          const target = `${nameOf(slot.id)}[${expr(s.target.index)}]`;
          const v = cv(expr(s.value), tv, 'float');
          return [`${pad(d)}${target} = ${s.op === '=' ? v : `${target} ${s.op[0]} ${v}`};`];
        }
        const target = nameOf(slot.id);
        if (s.op === '=') return [`${pad(d)}${target} = ${cv(expr(s.value), tv, slot.type)};`];
        const r: Ty = isTriple(slot.type) || isTriple(tv) ? 'color' : slot.type === 'float' || tv === 'float' ? 'float' : 'int';
        const a = cv(target, slot.type, r);
        const b = cv(expr(s.value), tv, r);
        const op = r === 'int' && s.op === '/=' ? `oslIDiv(${a}, ${b})` : `(${a} ${s.op[0]} ${b})`;
        return [`${pad(d)}${target} = ${cv(op, r, slot.type)};`];
      }
    }
  };

  let word = 0;
  const consts = typed.prog.params.map((p) => {
    const name = nameOf(slotOf.get(p)!.id);
    const at = (k: number) => `oslParams[base + ${word + k}u]`;
    const v = isTriple(p.type) ? `vec3f(${at(0)}, ${at(1)}, ${at(2)})` : p.type === 'int' ? `i32(${at(0)})` : at(0);
    word += isTriple(p.type) ? 3 : 1;
    return `  let ${name}: ${wt(p.type)} = ${v};`;
  });
  return [`// ${shader.name}`, `fn ${fnName}(sg: OslGlobals, base: u32) {`, ...consts, ...stmts(typed.prog.body, 1), '}'].join('\n');
}

/** Le code qui remplace le bloc @osl-begin … @osl-end de pathtracer.wgsl : prélude, shaders, aiguillage. */
export function varyingWgsl(fns: string[]): string {
  const cases = fns.map((_, k) => `    case ${k + 1}u: { osl_${k + 1}(sg, base); }`).join('\n');
  return `${OSL_WGSL_PRELUDE}
${fns.join('\n\n')}

fn shadeVarying(fnId: u32, base: u32, p: vec3f, i: vec3f, n: vec3f, backfacing: bool) -> u32 {
  let sg = OslGlobals(p, i, n, n, backfacing);
  oslCount = 0u;
  switch fnId {
${cases}
    default: {}
  }
  return oslCount;
}`;
}
