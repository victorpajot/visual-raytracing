/**
 * Lecteur d'un sous-ensemble d'OSL : de la source d'un shader de surface à un arbre de syntaxe.
 *
 * Ce qui est lu (assez pour les matériaux du tome 1 et des motifs simples) :
 *   - un seul `surface nom [[ métadonnées ]] ( paramètres ) { corps }` ;
 *   - paramètres `type nom = défaut [[ float min = …, float max = …, string help = "…" ]]` ;
 *   - types float, int, color, point, vector, normal ; `closure color` est réservé à Ci ;
 *   - variables locales, affectations (= += -= *= /=), composantes `c[0]`, if / else, blocs ;
 *   - opérateurs + - * / unaires - et !, comparaisons, && ||, ternaire ;
 *   - appels de fonctions (la liste est dans osl/compile.ts).
 * `#include` et les déclarations de closures (`closure color reflection(...) [[...]];`) sont ignorés :
 * les closures sont celles du moteur.
 *
 * Chaque erreur porte la ligne et la colonne, comme oslc.
 */

export interface Pos {
  line: number;
  col: number;
}

export class OslError extends Error {
  constructor(
    message: string,
    readonly pos: Pos,
  ) {
    super(`${pos.line}:${pos.col} : ${message}`);
    this.name = 'OslError';
  }
}

// ---- Lexer -----------------------------------------------------------------------------------

type TokKind = 'num' | 'int' | 'str' | 'id' | 'op' | 'eof';
interface Tok {
  kind: TokKind;
  text: string;
  pos: Pos;
}

const OPS = ['[[', ']]', '+=', '-=', '*=', '/=', '==', '!=', '<=', '>=', '&&', '||', '+', '-', '*', '/', '=', '<', '>', '!', '?', ':', ';', ',', '(', ')', '{', '}', '[', ']', '.'];

function lex(src: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  let line = 1;
  let lineStart = 0;
  const pos = (): Pos => ({ line, col: i - lineStart + 1 });
  while (i < src.length) {
    const c = src[i];
    if (c === '\n') {
      i++;
      line++;
      lineStart = i;
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\r') {
      i++;
      continue;
    }
    // Directives du préprocesseur (#include "rtweekend.h") : ignorées, les closures sont celles du moteur.
    if (c === '#') {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    if (src.startsWith('//', i)) {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    if (src.startsWith('/*', i)) {
      const start = pos();
      const end = src.indexOf('*/', i + 2);
      if (end < 0) throw new OslError('commentaire /* non fermé', start);
      for (; i < end + 2; i++) {
        if (src[i] === '\n') {
          line++;
          lineStart = i + 1;
        }
      }
      continue;
    }
    const p = pos();
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] ?? ''))) {
      const m = /^(\d*\.\d*|\d+)([eE][+-]?\d+)?/.exec(src.slice(i))!;
      const text = m[0];
      i += text.length;
      toks.push({ kind: /[.eE]/.test(text) ? 'num' : 'int', text, pos: p });
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i))!;
      i += m[0].length;
      toks.push({ kind: 'id', text: m[0], pos: p });
      continue;
    }
    if (c === '"') {
      let j = i + 1;
      let text = '';
      while (j < src.length && src[j] !== '"') {
        if (src[j] === '\n') throw new OslError('chaîne non fermée', p);
        if (src[j] === '\\' && j + 1 < src.length) j++;
        text += src[j++];
      }
      if (j >= src.length) throw new OslError('chaîne non fermée', p);
      i = j + 1;
      toks.push({ kind: 'str', text, pos: p });
      continue;
    }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (!op) throw new OslError(`caractère inattendu « ${c} »`, p);
    i += op.length;
    toks.push({ kind: 'op', text: op, pos: p });
  }
  toks.push({ kind: 'eof', text: 'fin du fichier', pos: pos() });
  return toks;
}

// ---- Arbre de syntaxe ------------------------------------------------------------------------

export type OslType = 'int' | 'float' | 'color' | 'point' | 'vector' | 'normal' | 'closure';
export const TRIPLES: readonly OslType[] = ['color', 'point', 'vector', 'normal'];

export type Expr =
  | { k: 'num'; value: number; int: boolean; pos: Pos }
  | { k: 'var'; name: string; pos: Pos }
  | { k: 'unary'; op: '-' | '!'; e: Expr; pos: Pos }
  | { k: 'binary'; op: string; a: Expr; b: Expr; pos: Pos }
  | { k: 'ternary'; c: Expr; a: Expr; b: Expr; pos: Pos }
  | { k: 'call'; name: string; args: Expr[]; pos: Pos }
  | { k: 'index'; e: Expr; i: Expr; pos: Pos };

export interface LValue {
  name: string;
  index?: Expr;
  pos: Pos;
}

export type Stmt =
  | { k: 'decl'; type: OslType; name: string; init?: Expr; pos: Pos }
  | { k: 'assign'; target: LValue; op: '=' | '+=' | '-=' | '*=' | '/='; value: Expr; pos: Pos }
  | { k: 'if'; cond: Expr; then: Stmt[]; else?: Stmt[]; pos: Pos }
  | { k: 'block'; body: Stmt[]; pos: Pos };

export type MetaValue = number | string;

export interface Param {
  type: OslType;
  name: string;
  init: Expr;
  meta: Record<string, MetaValue>;
  pos: Pos;
}

export interface Program {
  name: string;
  meta: Record<string, MetaValue>;
  params: Param[];
  body: Stmt[];
}

// ---- Parser ----------------------------------------------------------------------------------

const TYPE_NAMES = new Set(['int', 'float', 'color', 'point', 'vector', 'normal']);
const PRECEDENCE: Record<string, number> = { '||': 1, '&&': 2, '==': 3, '!=': 3, '<': 4, '>': 4, '<=': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6 };

class Parser {
  private i = 0;
  constructor(private toks: Tok[]) {}

  private get t(): Tok {
    return this.toks[this.i];
  }
  private atEnd(): boolean {
    return this.toks[this.i].kind === 'eof';
  }
  private next(): Tok {
    return this.toks[this.i++];
  }
  private is(text: string): boolean {
    return (this.t.kind === 'op' || this.t.kind === 'id') && this.t.text === text;
  }
  private accept(text: string): boolean {
    if (!this.is(text)) return false;
    this.i++;
    return true;
  }
  private expect(text: string): Tok {
    if (!this.is(text)) throw new OslError(`« ${text} » attendu, trouvé « ${this.t.text} »`, this.t.pos);
    return this.next();
  }
  private ident(what: string): Tok {
    if (this.t.kind !== 'id') throw new OslError(`${what} attendu, trouvé « ${this.t.text} »`, this.t.pos);
    return this.next();
  }

  program(): Program {
    let prog: Program | null = null;
    while (this.t.kind !== 'eof') {
      // Déclaration de closure du moteur (rtweekend.h recopié en tête) : sautée jusqu'au « ; ».
      if (this.is('closure')) {
        while (!this.is(';') && !this.atEnd()) this.next();
        this.expect(';');
        continue;
      }
      if (this.is('surface')) {
        if (prog) throw new OslError('un seul shader par fichier', this.t.pos);
        prog = this.shader();
        continue;
      }
      if (['shader', 'displacement', 'volume'].includes(this.t.text)) {
        throw new OslError(`seuls les shaders « surface » sont lus ici, pas « ${this.t.text} »`, this.t.pos);
      }
      throw new OslError(`« surface » attendu, trouvé « ${this.t.text} »`, this.t.pos);
    }
    if (!prog) throw new OslError('aucun shader « surface » dans la source', this.t.pos);
    return prog;
  }

  private shader(): Program {
    this.expect('surface');
    const name = this.ident('nom du shader').text;
    const meta = this.is('[[') ? this.metadata() : {};
    this.expect('(');
    const params: Param[] = [];
    if (!this.is(')')) {
      do params.push(this.param());
      while (this.accept(','));
    }
    this.expect(')');
    const body = this.block();
    return { name, meta, params, body };
  }

  private type(): OslType {
    const t = this.t;
    if (this.accept('closure')) {
      this.expect('color');
      return 'closure';
    }
    if (t.kind === 'id' && TYPE_NAMES.has(t.text)) {
      this.next();
      return t.text as OslType;
    }
    if (t.kind === 'id' && ['string', 'matrix'].includes(t.text)) {
      throw new OslError(`le type « ${t.text} » n'est pas pris en charge ici`, t.pos);
    }
    throw new OslError(`type attendu, trouvé « ${t.text} »`, t.pos);
  }

  private param(): Param {
    const pos = this.t.pos;
    if (this.is('output')) throw new OslError('les paramètres « output » ne sont pas pris en charge ici', pos);
    const type = this.type();
    if (type === 'closure') throw new OslError('un paramètre ne peut pas être une closure ici', pos);
    const name = this.ident('nom du paramètre').text;
    this.expect('=');
    const init = this.expr();
    const meta = this.is('[[') ? this.metadata() : {};
    return { type, name, init, meta, pos };
  }

  private metadata(): Record<string, MetaValue> {
    this.expect('[[');
    const meta: Record<string, MetaValue> = {};
    if (!this.is(']]')) {
      do {
        const tt = this.ident('type de métadonnée');
        if (!['float', 'int', 'string'].includes(tt.text)) throw new OslError(`type de métadonnée inconnu « ${tt.text} »`, tt.pos);
        const key = this.ident('nom de métadonnée').text;
        this.expect('=');
        if (tt.text === 'string') {
          const v = this.next();
          if (v.kind !== 'str') throw new OslError('chaîne attendue', v.pos);
          meta[key] = v.text;
        } else {
          const neg = this.accept('-');
          const v = this.next();
          if (v.kind !== 'num' && v.kind !== 'int') throw new OslError('nombre attendu', v.pos);
          meta[key] = (neg ? -1 : 1) * Number(v.text);
        }
      } while (this.accept(','));
    }
    this.expect(']]');
    return meta;
  }

  private block(): Stmt[] {
    this.expect('{');
    const body: Stmt[] = [];
    while (!this.is('}')) {
      if (this.t.kind === 'eof') throw new OslError('« } » attendu avant la fin du fichier', this.t.pos);
      body.push(this.stmt());
    }
    this.expect('}');
    return body;
  }

  private stmt(): Stmt {
    const pos = this.t.pos;
    if (this.is('{')) return { k: 'block', body: this.block(), pos };
    if (this.accept('if')) {
      this.expect('(');
      const cond = this.expr();
      this.expect(')');
      const then = this.branch();
      const els = this.accept('else') ? this.branch() : undefined;
      return { k: 'if', cond, then, else: els, pos };
    }
    for (const kw of ['for', 'while', 'do', 'return', 'break', 'continue']) {
      if (this.is(kw)) throw new OslError(`« ${kw} » n'est pas pris en charge ici`, pos);
    }
    if ((this.t.kind === 'id' && TYPE_NAMES.has(this.t.text)) || this.is('closure')) {
      const type = this.type();
      const name = this.ident('nom de variable').text;
      const init = this.accept('=') ? this.expr() : undefined;
      this.expect(';');
      return { k: 'decl', type, name, init, pos };
    }
    const id = this.ident('instruction');
    const target: LValue = { name: id.text, pos: id.pos };
    if (this.accept('[')) {
      target.index = this.expr();
      this.expect(']');
    }
    const op = this.t.text;
    if (!['=', '+=', '-=', '*=', '/='].includes(op) || this.t.kind !== 'op') {
      if (this.is('(')) throw new OslError(`l'appel de « ${id.text} » seul ne fait rien : il faut affecter son résultat`, id.pos);
      throw new OslError(`affectation attendue après « ${id.text} »`, this.t.pos);
    }
    this.next();
    const value = this.expr();
    this.expect(';');
    return { k: 'assign', target, op: op as '=', value, pos };
  }

  private branch(): Stmt[] {
    return this.is('{') ? this.block() : [this.stmt()];
  }

  expr(): Expr {
    const c = this.binary(1);
    if (this.is('?')) {
      const pos = this.next().pos;
      const a = this.expr();
      this.expect(':');
      const b = this.expr();
      return { k: 'ternary', c, a, b, pos };
    }
    return c;
  }

  private binary(min: number): Expr {
    let a = this.unary();
    for (;;) {
      const t = this.t;
      const prec = t.kind === 'op' ? PRECEDENCE[t.text] : undefined;
      if (prec === undefined || prec < min) return a;
      this.next();
      const b = this.binary(prec + 1);
      a = { k: 'binary', op: t.text, a, b, pos: t.pos };
    }
  }

  private unary(): Expr {
    const t = this.t;
    if (this.accept('-')) return { k: 'unary', op: '-', e: this.unary(), pos: t.pos };
    if (this.accept('!')) return { k: 'unary', op: '!', e: this.unary(), pos: t.pos };
    if (this.accept('+')) return this.unary();
    return this.postfix(this.primary());
  }

  private postfix(e: Expr): Expr {
    while (this.is('[')) {
      const pos = this.next().pos;
      const i = this.expr();
      this.expect(']');
      e = { k: 'index', e, i, pos };
    }
    if (this.is('.')) throw new OslError('l\'accès par « . » n\'est pas pris en charge ici : écrire c[0], c[1], c[2]', this.t.pos);
    return e;
  }

  private primary(): Expr {
    const t = this.next();
    if (t.kind === 'num' || t.kind === 'int') return { k: 'num', value: Number(t.text), int: t.kind === 'int', pos: t.pos };
    if (t.kind === 'op' && t.text === '(') {
      const e = this.expr();
      this.expect(')');
      return e;
    }
    if (t.kind === 'id') {
      if (this.accept('(')) {
        const args: Expr[] = [];
        if (!this.is(')')) {
          do args.push(this.expr());
          while (this.accept(','));
        }
        this.expect(')');
        return { k: 'call', name: t.text, args, pos: t.pos };
      }
      return { k: 'var', name: t.text, pos: t.pos };
    }
    throw new OslError(`expression attendue, trouvé « ${t.text} »`, t.pos);
  }
}

export function parseOsl(src: string): Program {
  return new Parser(lex(src)).program();
}
