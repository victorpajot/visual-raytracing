/**
 * De l'arbre de syntaxe OSL à un `Shader` du moteur : vérification des types, puis traduction en
 * fonctions JavaScript (l'« interpréteur » CPU, exécuté à chaque impact quand le shader dépend de
 * l'impact). Le WGSL est généré à partir du même arbre typé (osl/wgsl.ts).
 *
 * Les calculs suivent l'ordre d'écriture de la source : `Kd * Cs * diffuse(N)` multiplie d'abord Kd par
 * Cs, puis pose ce poids devant la closure. Les shaders de shaders.ts, écrits à la main, donnent ainsi
 * les mêmes nombres au bit près que leur source OSL lue ici (tests/osl.test.ts).
 */
import type { ClosureId } from '../closures';
import { add, closure, mul, type ClosureColor, type ParamValues, type Shader, type ShaderGlobals, type ShaderParam, type ShadingOptions } from '../shaders';
import { Vec3, cross, dot } from '../vec3';
import type { Vec3Tuple } from '../scene';
import { OslError, TRIPLES, parseOsl, type Expr, type OslType, type Param, type Pos, type Program, type Stmt } from './parser';

/** Le type d'une expression : ceux d'OSL, plus le booléen d'une comparaison (un int en OSL). */
export type Ty = OslType | 'bool';

const isTriple = (t: Ty) => (TRIPLES as readonly string[]).includes(t);
const isScalar = (t: Ty) => t === 'int' || t === 'float' || t === 'bool';
const isNumeric = (t: Ty) => isScalar(t) || isTriple(t);

/** Une variable : un global (P, I, N, Ng), un paramètre, une locale, ou Ci. */
export interface Slot {
  id: number;
  name: string;
  type: Ty;
  kind: 'global' | 'param' | 'local' | 'ci';
}

/** Les closures du moteur, avec le nom de leur seul paramètre (en plus de la normale). */
export const OSL_CLOSURES: Record<string, { id: ClosureId; param?: string }> = {
  diffuse: { id: 'diffuse' },
  reflection: { id: 'reflection', param: 'fuzz' },
  dielectric: { id: 'dielectric', param: 'eta' },
  emission: { id: 'emission' },
};

/** Fonctions reconnues (en plus des constructeurs color/point/vector/normal/float/int et des closures). */
export const OSL_FUNCTIONS = [
  'abs', 'sqrt', 'floor', 'ceil', 'sin', 'cos', 'exp', 'log',
  'min', 'max', 'pow', 'mod', 'clamp', 'mix', 'step', 'smoothstep',
  'dot', 'cross', 'length', 'distance', 'normalize', 'backfacing',
] as const;

/** Le programme vérifié : types de chaque expression, variable de chaque nom, et ce qu'il lit. */
export interface Typed {
  prog: Program;
  types: Map<Expr, Ty>;
  slots: Slot[];
  slotOf: Map<object, Slot>;
  /** Lit P, I, Ng ou N ailleurs qu'en normale de closure : le résultat change d'un point à l'autre. */
  varying: boolean;
  /** Appelle backfacing() : le résultat change entre la face avant et la face arrière. */
  backfacing: boolean;
}

const GLOBALS: [string, Ty][] = [
  ['P', 'point'],
  ['I', 'vector'],
  ['N', 'normal'],
  ['Ng', 'normal'],
];

// ---- Vérification des types ------------------------------------------------------------------

export function check(prog: Program): Typed {
  const types = new Map<Expr, Ty>();
  const slots: Slot[] = [];
  const slotOf = new Map<object, Slot>();
  const scopes: Map<string, Slot>[] = [new Map()];
  let varying = false;
  let backfacing = false;
  const declare = (name: string, type: Ty, kind: Slot['kind'], pos: Pos) => {
    const scope = scopes[scopes.length - 1];
    if (scope.has(name)) throw new OslError(`« ${name} » est déjà déclaré`, pos);
    const s: Slot = { id: slots.length, name, type, kind };
    slots.push(s);
    scope.set(name, s);
    return s;
  };
  const lookup = (name: string, pos: Pos): Slot => {
    for (let k = scopes.length - 1; k >= 0; k--) {
      const s = scopes[k].get(name);
      if (s) return s;
    }
    throw new OslError(`« ${name} » n'est pas déclaré`, pos);
  };
  for (const [name, type] of GLOBALS) declare(name, type, 'global', { line: 0, col: 0 });
  declare('Ci', 'closure', 'ci', { line: 0, col: 0 });

  const assignable = (to: Ty, from: Ty) =>
    to === from || (isTriple(to) && (isTriple(from) || isScalar(from))) || (to === 'float' && (from === 'int' || from === 'bool')) || (to === 'int' && from === 'bool');

  const expr = (e: Expr, closureNormal = false): Ty => {
    const t = exprInner(e, closureNormal);
    types.set(e, t);
    return t;
  };

  const exprInner = (e: Expr, closureNormal: boolean): Ty => {
    switch (e.k) {
      case 'num':
        return e.int ? 'int' : 'float';
      case 'var': {
        const s = lookup(e.name, e.pos);
        slotOf.set(e, s);
        if (s.kind === 'ci') throw new OslError('Ci ne se lit pas : il s\'écrit (Ci = …, Ci += …)', e.pos);
        if (s.kind === 'global' && !(closureNormal && s.name === 'N')) varying = true;
        return s.type;
      }
      case 'unary': {
        const t = expr(e.e);
        if (e.op === '!') {
          if (!isScalar(t)) throw new OslError('« ! » attend un nombre', e.pos);
          return 'bool';
        }
        if (t === 'closure') throw new OslError('une closure ne se nie pas', e.pos);
        return t === 'bool' ? 'int' : t;
      }
      case 'binary': {
        const a = expr(e.a);
        const b = expr(e.b);
        if (e.op === '&&' || e.op === '||') {
          if (!isScalar(a) || !isScalar(b)) throw new OslError(`« ${e.op} » attend des nombres`, e.pos);
          return 'bool';
        }
        if (['==', '!=', '<', '>', '<=', '>='].includes(e.op)) {
          if (a === 'closure' || b === 'closure') throw new OslError('une closure ne se compare pas', e.pos);
          if ((isTriple(a) || isTriple(b)) && !['==', '!='].includes(e.op)) throw new OslError(`« ${e.op} » compare des nombres, pas des triplets`, e.pos);
          return 'bool';
        }
        if (a === 'closure' || b === 'closure') {
          if (e.op === '+' && a === 'closure' && b === 'closure') return 'closure';
          if (e.op === '*' && (a === 'closure') !== (b === 'closure') && isNumeric(a === 'closure' ? b : a)) return 'closure';
          if (e.op === '/' && a === 'closure' && isNumeric(b)) return 'closure';
          throw new OslError(`opération « ${e.op} » impossible avec une closure : seules closure + closure, poids * closure et closure / poids existent`, e.pos);
        }
        if (isTriple(a)) return a;
        if (isTriple(b)) return b;
        return a === 'float' || b === 'float' ? 'float' : 'int';
      }
      case 'ternary': {
        const c = expr(e.c);
        if (!isScalar(c)) throw new OslError('la condition doit être un nombre', e.c.pos);
        const a = expr(e.a);
        const b = expr(e.b);
        if (a === 'closure' || b === 'closure') throw new OslError('le ternaire ne choisit pas entre des closures ici : utiliser if / else', e.pos);
        if (isTriple(a) || isTriple(b)) return isTriple(a) ? a : b;
        return a === 'float' || b === 'float' ? 'float' : a === 'bool' && b === 'bool' ? 'bool' : 'int';
      }
      case 'index': {
        const t = expr(e.e);
        if (!isTriple(t)) throw new OslError('[ ] s\'applique à un triplet (color, point, vector, normal)', e.pos);
        const i = expr(e.i);
        if (i !== 'int') throw new OslError('l\'indice doit être un entier (0, 1 ou 2)', e.i.pos);
        return 'float';
      }
      case 'call':
        return call(e);
    }
  };

  const call = (e: Extract<Expr, { k: 'call' }>): Ty => {
    const n = e.args.length;
    const arity = (min: number, max = min) => {
      if (n < min || n > max) throw new OslError(`${e.name}() attend ${min === max ? min : `${min} à ${max}`} argument${max > 1 ? 's' : ''}, pas ${n}`, e.pos);
    };
    const cl = OSL_CLOSURES[e.name];
    if (cl?.id === 'emission') {
      // La seule closure sans normale : une lampe émet de toute sa surface.
      arity(0);
      return 'closure';
    }
    if (cl) {
      arity(cl.param ? 2 : 1);
      const first = e.args[0];
      if (first.k !== 'var' || first.name !== 'N') throw new OslError(`${e.name}() : seule la normale N est acceptée ici (pas de normale modifiée)`, first.pos);
      expr(first, true);
      if (cl.param) {
        const t = expr(e.args[1]);
        if (!isScalar(t)) throw new OslError(`${e.name}() : ${cl.param} doit être un nombre`, e.args[1].pos);
      }
      return 'closure';
    }
    const args = e.args.map((a) => expr(a));
    if (args.includes('closure')) throw new OslError(`${e.name}() ne prend pas de closure`, e.pos);
    const anyTriple = args.find(isTriple);
    const generic: Ty = anyTriple ?? 'float';
    switch (e.name) {
      case 'color':
      case 'point':
      case 'vector':
      case 'normal':
        if (n !== 1 && n !== 3) throw new OslError(`${e.name}() attend 1 ou 3 nombres`, e.pos);
        if (n === 3 && anyTriple) throw new OslError(`${e.name}(x, y, z) attend trois nombres`, e.pos);
        return e.name;
      case 'float':
        arity(1);
        if (anyTriple) throw new OslError('float() attend un nombre', e.pos);
        return 'float';
      case 'int':
        arity(1);
        if (anyTriple) throw new OslError('int() attend un nombre', e.pos);
        return 'int';
      case 'backfacing':
        arity(0);
        backfacing = true;
        return 'bool';
      case 'abs':
      case 'sqrt':
      case 'floor':
      case 'ceil':
      case 'sin':
      case 'cos':
      case 'exp':
      case 'log':
        arity(1);
        return generic;
      case 'min':
      case 'max':
      case 'pow':
      case 'mod':
      case 'step':
        arity(2);
        return generic;
      case 'clamp':
      case 'smoothstep':
        arity(3);
        return generic;
      case 'mix':
        arity(3);
        return isTriple(args[0]) || isTriple(args[1]) ? (isTriple(args[0]) ? args[0] : args[1]) : generic;
      case 'dot':
      case 'distance':
        arity(2);
        if (!isTriple(args[0]) || !isTriple(args[1])) throw new OslError(`${e.name}() attend deux triplets`, e.pos);
        return 'float';
      case 'cross':
        arity(2);
        if (!isTriple(args[0]) || !isTriple(args[1])) throw new OslError('cross() attend deux triplets', e.pos);
        return 'vector';
      case 'length':
      case 'normalize':
        arity(1);
        if (!isTriple(args[0])) throw new OslError(`${e.name}() attend un triplet`, e.pos);
        return e.name === 'length' ? 'float' : args[0];
    }
    throw new OslError(`fonction inconnue : ${e.name}()`, e.pos);
  };

  const stmts = (body: Stmt[]) => {
    scopes.push(new Map());
    for (const s of body) stmt(s);
    scopes.pop();
  };
  const stmt = (s: Stmt) => {
    switch (s.k) {
      case 'block':
        return stmts(s.body);
      case 'if': {
        const c = expr(s.cond);
        if (!isScalar(c)) throw new OslError('la condition doit être un nombre', s.cond.pos);
        stmts(s.then);
        if (s.else) stmts(s.else);
        return;
      }
      case 'decl': {
        if (s.type === 'closure') throw new OslError('pas de variable closure ici : écrire directement dans Ci (Ci = …, Ci += …)', s.pos);
        if (s.init) {
          const t = expr(s.init);
          if (!assignable(s.type, t)) throw new OslError(`impossible de ranger un ${t} dans un ${s.type}`, s.init.pos);
        }
        slotOf.set(s, declare(s.name, s.type, 'local', s.pos));
        return;
      }
      case 'assign': {
        const target = lookup(s.target.name, s.target.pos);
        slotOf.set(s.target, target);
        const t = expr(s.value);
        if (target.kind === 'ci') {
          if (s.target.index) throw new OslError('Ci n\'a pas de composantes', s.target.pos);
          if (s.op !== '=' && s.op !== '+=') throw new OslError('Ci s\'écrit avec = ou +=', s.pos);
          if (t !== 'closure') throw new OslError('Ci attend une closure (par exemple Cs * diffuse(N))', s.value.pos);
          return;
        }
        if (target.kind === 'global') throw new OslError(`${target.name} ne s'écrit pas ici`, s.target.pos);
        if (target.kind === 'param') throw new OslError(`${target.name} est un paramètre : il ne s'écrit pas`, s.target.pos);
        if (s.target.index) {
          if (!isTriple(target.type)) throw new OslError('[ ] s\'applique à un triplet', s.target.pos);
          if (expr(s.target.index) !== 'int') throw new OslError('l\'indice doit être un entier', s.target.index.pos);
          if (!isScalar(t)) throw new OslError('une composante reçoit un nombre', s.value.pos);
          return;
        }
        if (!assignable(target.type, t)) throw new OslError(`impossible de ranger un ${t} dans un ${target.type}`, s.value.pos);
        return;
      }
    }
  };

  // Les paramètres : leur défaut est une expression constante (les globals n'existent pas encore).
  scopes.push(new Map());
  for (const p of prog.params) {
    const t = expr(p.init);
    if (!assignable(p.type, t)) throw new OslError(`défaut de type ${t} pour un paramètre ${p.type}`, p.init.pos);
    slotOf.set(p, declare(p.name, p.type, 'param', p.pos));
  }
  const varyingInParams = varying;
  if (varyingInParams) throw new OslError('le défaut d\'un paramètre ne peut pas lire P, I, N ou Ng', prog.params[0].pos);
  stmts(prog.body);
  return { prog, types, slots, slotOf, varying, backfacing };
}

// ---- Valeurs et opérations -------------------------------------------------------------------

type Value = number | Vec3 | ClosureColor | null;
type Env = Value[];
type Fn = (env: Env) => Value;

const toVec = (v: Value): Vec3 => (typeof v === 'number' ? new Vec3(v, v, v) : (v as Vec3));
const lift1 = (f: (x: number) => number) => (a: Value) => (typeof a === 'number' ? f(a) : new Vec3(f((a as Vec3).x), f((a as Vec3).y), f((a as Vec3).z)));
const liftN = (f: (...x: number[]) => number) => (...vs: Value[]) => {
  if (vs.every((v) => typeof v === 'number')) return f(...(vs as number[]));
  const v3 = vs.map(toVec);
  return new Vec3(f(...v3.map((v) => v.x)), f(...v3.map((v) => v.y)), f(...v3.map((v) => v.z)));
};
const oslMod = (a: number, b: number) => (b === 0 ? 0 : a - b * Math.floor(a / b));
const smooth = (e0: number, e1: number, x: number) => {
  if (x <= e0) return 0;
  if (x >= e1) return 1;
  const t = (x - e0) / (e1 - e0);
  return t * t * (3 - 2 * t);
};

const MATH: Record<string, (...v: Value[]) => Value> = {
  abs: lift1(Math.abs),
  sqrt: lift1(Math.sqrt),
  floor: lift1(Math.floor),
  ceil: lift1(Math.ceil),
  sin: lift1(Math.sin),
  cos: lift1(Math.cos),
  exp: lift1(Math.exp),
  log: lift1(Math.log),
  min: liftN(Math.min),
  max: liftN(Math.max),
  pow: liftN(Math.pow),
  mod: liftN(oslMod),
  step: liftN((edge, x) => (x < edge ? 0 : 1)),
  clamp: liftN((x, lo, hi) => Math.min(Math.max(x, lo), hi)),
  smoothstep: liftN(smooth),
  mix: liftN((a, b, t) => a * (1 - t) + b * t),
  dot: (a, b) => dot(a as Vec3, b as Vec3),
  cross: (a, b) => cross(a as Vec3, b as Vec3),
  length: (a) => (a as Vec3).length(),
  distance: (a, b) => (a as Vec3).sub(b as Vec3).length(),
  normalize: (a) => {
    const l = (a as Vec3).length();
    return l > 0 ? (a as Vec3).div(l) : (a as Vec3);
  },
};

function arith(op: string, a: Value, b: Value, intDiv: boolean): Value {
  if (typeof a === 'number' && typeof b === 'number') {
    switch (op) {
      case '+':
        return a + b;
      case '-':
        return a - b;
      case '*':
        return a * b;
      case '/':
        return intDiv ? (b === 0 ? 0 : Math.trunc(a / b)) : a / b;
    }
  }
  // Un nombre devant un triplet : on multiplie chaque composante (Vec3.scale), sans passer par un triplet (x, x, x).
  if (op === '*' && typeof a === 'number') return (b as Vec3).scale(a);
  if (op === '*' && typeof b === 'number') return (a as Vec3).scale(b);
  if (op === '/' && typeof b === 'number') return (a as Vec3).div(b);
  const va = toVec(a);
  const vb = toVec(b);
  switch (op) {
    case '+':
      return va.add(vb);
    case '-':
      return va.sub(vb);
    case '*':
      return va.mul(vb);
    default:
      return new Vec3(va.x / vb.x, va.y / vb.y, va.z / vb.z);
  }
}

const truthy = (v: Value) => (v as number) !== 0;
const vecEq = (a: Value, b: Value) => {
  const va = toVec(a);
  const vb = toVec(b);
  return va.x === vb.x && va.y === vb.y && va.z === vb.z;
};

// ---- Traduction en fonctions JavaScript ------------------------------------------------------

/** Ce que rend la traduction : un pas par instruction, et l'emplacement de chaque variable. */
interface Built {
  run: (env: Env) => void;
  defaults: (env: Env) => void;
}

function build(typed: Typed, opts: { current: ShadingOptions }): Built {
  const { types, slotOf } = typed;
  const ci = typed.slots.find((s) => s.kind === 'ci')!.id;
  const ty = (e: Expr) => types.get(e)!;

  const conv = (from: Ty, to: Ty, f: Fn): Fn => {
    if (isTriple(to) && !isTriple(from)) return (env) => toVec(f(env));
    if (to === 'int' && from === 'float') return (env) => Math.trunc(f(env) as number);
    return f;
  };

  const expr = (e: Expr): Fn => {
    switch (e.k) {
      case 'num': {
        const v = e.value;
        return () => v;
      }
      case 'var': {
        const id = slotOf.get(e)!.id;
        return (env) => env[id];
      }
      case 'unary': {
        const f = expr(e.e);
        if (e.op === '!') return (env) => (truthy(f(env)) ? 0 : 1);
        return (env) => {
          const v = f(env);
          return typeof v === 'number' ? -v : (v as Vec3).neg();
        };
      }
      case 'binary': {
        const fa = expr(e.a);
        const fb = expr(e.b);
        const ta = ty(e.a);
        const tb = ty(e.b);
        switch (e.op) {
          case '&&':
            return (env) => (truthy(fa(env)) && truthy(fb(env)) ? 1 : 0);
          case '||':
            return (env) => (truthy(fa(env)) || truthy(fb(env)) ? 1 : 0);
          case '==':
            return (env) => (vecEq(fa(env), fb(env)) ? 1 : 0);
          case '!=':
            return (env) => (vecEq(fa(env), fb(env)) ? 0 : 1);
          case '<':
            return (env) => ((fa(env) as number) < (fb(env) as number) ? 1 : 0);
          case '>':
            return (env) => ((fa(env) as number) > (fb(env) as number) ? 1 : 0);
          case '<=':
            return (env) => ((fa(env) as number) <= (fb(env) as number) ? 1 : 0);
          case '>=':
            return (env) => ((fa(env) as number) >= (fb(env) as number) ? 1 : 0);
        }
        if (ta === 'closure' && tb === 'closure') return (env) => add(fa(env) as ClosureColor, fb(env) as ClosureColor);
        if (ta === 'closure' || tb === 'closure') {
          if (e.op === '/') return (env) => mul(arith('/', 1, fb(env), false) as number | Vec3, fa(env) as ClosureColor);
          const [fw, fc] = ta === 'closure' ? [fb, fa] : [fa, fb];
          return (env) => mul(fw(env) as number | Vec3, fc(env) as ClosureColor);
        }
        const intDiv = ty(e) === 'int';
        return (env) => arith(e.op, fa(env), fb(env), intDiv);
      }
      case 'ternary': {
        const t = ty(e);
        const fc = expr(e.c);
        const fa = conv(ty(e.a), t, expr(e.a));
        const fb = conv(ty(e.b), t, expr(e.b));
        return (env) => (truthy(fc(env)) ? fa(env) : fb(env));
      }
      case 'index': {
        const fv = expr(e.e);
        const fi = expr(e.i);
        return (env) => {
          const v = fv(env) as Vec3;
          const i = fi(env) as number;
          return i === 0 ? v.x : i === 1 ? v.y : i === 2 ? v.z : 0;
        };
      }
      case 'call':
        return call(e);
    }
  };

  const call = (e: Extract<Expr, { k: 'call' }>): Fn => {
    const cl = OSL_CLOSURES[e.name];
    if (cl) {
      if (cl.id === 'emission') return () => closure('emission', {});
      if (cl.id === 'diffuse') return () => closure('diffuse', { variant: opts.current.diffuse });
      const fp = expr(e.args[1]);
      if (cl.id === 'reflection') return (env) => closure('reflection', { fuzz: fp(env) as number });
      return (env) => closure('dielectric', { eta: fp(env) as number });
    }
    const fs = e.args.map(expr);
    switch (e.name) {
      case 'color':
      case 'point':
      case 'vector':
      case 'normal':
        if (fs.length === 1) return (env) => toVec(fs[0](env));
        return (env) => new Vec3(fs[0](env) as number, fs[1](env) as number, fs[2](env) as number);
      case 'float':
        return fs[0];
      case 'int':
        return (env) => Math.trunc(fs[0](env) as number);
      case 'backfacing':
        return (env) => env[BACKFACING_SLOT(typed)];
    }
    const f = MATH[e.name];
    if (fs.length === 1) return (env) => f(fs[0](env));
    if (fs.length === 2) return (env) => f(fs[0](env), fs[1](env));
    return (env) => f(fs[0](env), fs[1](env), fs[2](env));
  };

  const stmts = (body: Stmt[]): ((env: Env) => void) => {
    const steps = body.map(stmt);
    return (env) => {
      for (const s of steps) s(env);
    };
  };
  const stmt = (s: Stmt): ((env: Env) => void) => {
    switch (s.k) {
      case 'block':
        return stmts(s.body);
      case 'if': {
        const c = expr(s.cond);
        const a = stmts(s.then);
        const b = s.else ? stmts(s.else) : () => {};
        return (env) => (truthy(c(env)) ? a(env) : b(env));
      }
      case 'decl': {
        const slot = slotOf.get(s)!;
        const zero: Value = isTriple(s.type) ? Vec3.zero : 0;
        if (!s.init) return (env) => void (env[slot.id] = zero);
        const f = conv(ty(s.init), s.type, expr(s.init));
        return (env) => void (env[slot.id] = f(env));
      }
      case 'assign': {
        const slot = slotOf.get(s.target)!;
        const id = slot.id;
        const fv = expr(s.value);
        if (slot.kind === 'ci') {
          if (s.op === '=') return (env) => void (env[ci] = fv(env));
          return (env) => void (env[ci] = env[ci] ? add(env[ci] as ClosureColor, fv(env) as ClosureColor) : fv(env));
        }
        const intDiv = slot.type === 'int' && ty(s.value) === 'int';
        if (s.target.index) {
          const fi = expr(s.target.index);
          return (env) => {
            const v = env[id] as Vec3;
            const i = fi(env) as number;
            const old = i === 0 ? v.x : i === 1 ? v.y : v.z;
            const x = s.op === '=' ? (fv(env) as number) : (arith(s.op[0], old, fv(env), intDiv) as number);
            env[id] = new Vec3(i === 0 ? x : v.x, i === 1 ? x : v.y, i === 2 ? x : v.z);
          };
        }
        const f = conv(ty(s.value), slot.type, fv);
        if (s.op === '=') return (env) => void (env[id] = f(env));
        const op = s.op[0];
        const triple = isTriple(slot.type);
        const int = slot.type === 'int';
        return (env) => {
          const r = arith(op, env[id], fv(env), intDiv);
          env[id] = triple ? toVec(r) : int ? Math.trunc(r as number) : r;
        };
      }
    }
  };

  const run = stmts(typed.prog.body);
  const paramSteps = typed.prog.params.map((p) => {
    const id = slotOf.get(p)!.id;
    const f = conv(ty(p.init), p.type, expr(p.init));
    return (env: Env) => void (env[id] = f(env));
  });
  return { run, defaults: (env) => paramSteps.forEach((s) => s(env)) };
}

/** backfacing() est rangé juste après les slots du programme. */
const BACKFACING_SLOT = (t: Typed) => t.slots.length;

// ---- Le Shader -------------------------------------------------------------------------------

/** Un shader lu depuis sa source OSL : un `Shader` du moteur, plus ce qu'il faut pour générer son WGSL. */
export interface OslShader extends Shader {
  typed: Typed;
  /** Lit P, I, N ou Ng : le GPU l'exécute à chaque impact (WGSL généré) au lieu de lire une table. */
  varying: boolean;
}

const metaNum = (p: Param, key: string, fallback: number) => (typeof p.meta[key] === 'number' ? (p.meta[key] as number) : fallback);

/** Lit, vérifie et traduit une source OSL. Lève une OslError (ligne:colonne) si la source est refusée. */
export function compileOsl(source: string): OslShader {
  const typed = check(parseOsl(source));
  const opts = { current: { diffuse: 'lambert' } as ShadingOptions };
  const built = build(typed, opts);
  const slotCount = typed.slots.length + 1;

  // Les défauts des paramètres, évalués une fois.
  const env0: Env = new Array(slotCount).fill(0);
  built.defaults(env0);
  const params: ShaderParam[] = typed.prog.params.map((p) => {
    const slot = typed.slotOf.get(p)!;
    const v = env0[slot.id];
    const isColor = isTriple(p.type);
    const def: number | Vec3Tuple = isColor ? (v as Vec3).toArray() : (v as number);
    return {
      id: p.name,
      type: isColor ? 'color' : 'float',
      default: def,
      min: metaNum(p, 'min', 0),
      max: metaNum(p, 'max', isColor ? 1 : Math.max(1, typeof def === 'number' ? def : 1)),
      help: typeof p.meta.help === 'string' ? p.meta.help : '',
    };
  });

  const ids = { P: 0, I: 1, N: 2, Ng: 3 };
  const paramSlots = typed.prog.params.map((p) => [p.name, typed.slotOf.get(p)!.id] as const);
  const ciSlot = typed.slots.find((s) => s.kind === 'ci')!.id;
  const bf = BACKFACING_SLOT(typed);

  const surface = (sg: ShaderGlobals, values: ParamValues, o: ShadingOptions): ClosureColor => {
    opts.current = o;
    const env: Env = new Array(slotCount);
    env[ids.P] = sg.P;
    env[ids.I] = sg.I;
    env[ids.N] = sg.N;
    env[ids.Ng] = sg.Ng;
    env[ciSlot] = null;
    env[bf] = sg.backfacing ? 1 : 0;
    for (const [name, id] of paramSlots) env[id] = values[name];
    built.run(env);
    return (env[ciSlot] as ClosureColor | null) ?? { op: 'none' };
  };

  return {
    name: typed.prog.name,
    osl: source,
    params,
    uniform: !typed.varying && !typed.backfacing,
    varying: typed.varying,
    surface,
    typed,
  };
}

const cache = new Map<string, OslShader>();

/** compileOsl, gardé en mémoire par source : la même scène est compilée à chaque rendu et dans chaque worker. */
export function compileOslCached(source: string): OslShader {
  let s = cache.get(source);
  if (!s) {
    s = compileOsl(source);
    if (cache.size > 32) cache.clear();
    cache.set(source, s);
  }
  return s;
}

export { OslError };
