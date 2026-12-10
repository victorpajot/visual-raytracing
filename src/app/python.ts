/**
 * Prépare un extrait Python (python/etapes/*.py) pour l'affichage.
 *
 * Conventions des extraits :
 *  - `#fr …` / `#en …` : commentaire dans une langue ; seules les lignes de la langue courante
 *    sont gardées, affichées comme `# …`.
 *  - `# @reprise N` … `# @fin` : lignes reprises de l'étape N, repliées à l'affichage.
 * Le fichier reste du Python valide et exécutable tel quel (la CI l'exécute).
 */
import type { Locale } from '../steps/types';

export type Token = { text: string; kind: 'plain' | 'comment' | 'string' | 'number' | 'keyword' | 'builtin' | 'def' };
export type Line = Token[];
export type Block = { kind: 'code'; lines: Line[] } | { kind: 'reprise'; step: number; lines: Line[] };

const LANG = /^(\s*)#(fr|en) ?(.*)$/;
const KEYWORDS = new Set(['import', 'as', 'from', 'for', 'in', 'if', 'else', 'elif', 'def', 'return', 'with', 'and', 'or', 'not', 'while', 'True', 'False', 'None']);
const BUILTINS = new Set(['range', 'print', 'open', 'int', 'str', 'len', 'list', 'min', 'max', 'abs', 'round']);

/** Le texte de l'extrait dans une langue, sans marqueurs : ce que copie le bouton « Copier ». */
export function localizedSource(source: string, locale: Locale): string {
  return localizedLines(source, locale)
    .filter((l) => !/^\s*# @(reprise|fin)\b/.test(l))
    .join('\n');
}

function localizedLines(source: string, locale: Locale): string[] {
  const out: string[] = [];
  for (const raw of source.replace(/\s+$/, '').split('\n')) {
    const m = LANG.exec(raw);
    if (m && m[2] !== locale) continue;
    out.push(m ? `${m[1]}# ${m[3]}` : raw);
  }
  return out;
}

export function parsePython(source: string, locale: Locale): Block[] {
  const blocks: Block[] = [];
  let current: Block = { kind: 'code', lines: [] };
  const flush = () => {
    // Pas de ligne vide en bord de bloc : l'espacement vient de la mise en page.
    while (current.lines.length && isBlank(current.lines[0])) current.lines.shift();
    while (current.lines.length && isBlank(current.lines.at(-1)!)) current.lines.pop();
    if (current.lines.length) blocks.push(current);
  };
  for (const l of localizedLines(source, locale)) {
    const start = /^\s*# @reprise (\d+)/.exec(l);
    if (start) {
      flush();
      current = { kind: 'reprise', step: Number(start[1]), lines: [] };
    } else if (/^\s*# @fin\b/.test(l)) {
      flush();
      current = { kind: 'code', lines: [] };
    } else {
      current.lines.push(highlight(l));
    }
  }
  flush();
  return blocks;
}

const isBlank = (l: Line) => l.every((t) => !t.text.trim());

/** Coloration minimale, suffisante pour des extraits courts. */
export function highlight(line: string): Line {
  const tokens: Token[] = [];
  const re = /(#.*$)|([fr]?"(?:[^"\\]|\\.)*"|[fr]?'(?:[^'\\]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|(\s+|.)/g;
  let prevWord = '';
  for (const m of line.matchAll(re)) {
    const [text, comment, str, num, word] = m;
    let kind: Token['kind'] = 'plain';
    if (comment) kind = 'comment';
    else if (str) kind = 'string';
    else if (num) kind = 'number';
    else if (word) kind = prevWord === 'def' ? 'def' : KEYWORDS.has(word) ? 'keyword' : BUILTINS.has(word) ? 'builtin' : 'plain';
    if (word) prevWord = word;
    const last = tokens.at(-1);
    if (last && last.kind === kind && kind === 'plain') last.text += text;
    else tokens.push({ text, kind });
  }
  return tokens;
}
