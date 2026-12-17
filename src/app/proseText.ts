/**
 * Les jetons de couleur des textes ({{or:œil}}, {{violet:C}}…), hors du composant Prose :
 * en morceaux colorés pour les étiquettes SVG (Tspans), en texte nu pour les aria-label.
 */
import { typo } from './typo';

export type ColorPart = { color?: string; text: string };

const TOKEN = /\{\{(or|ciel|rouge|violet|vert|orange|rose|turquoise|lime):([^}]+)\}\}|\{\{(?:livre|note):[^}]*\}\}|\{\{(?:terme|flottants):([^}]+)\}\}|\{\{lecon:[a-z0-9-]+:([^}]+)\}\}/g;

/** Découpe un texte en morceaux : les jetons de couleur portent leur couleur, les notes {{livre:…}} sont omises. */
export function colorParts(text: string): ColorPart[] {
  const out: ColorPart[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > last) out.push({ text: typo(text.slice(last, m.index)) });
    if (m[1]) out.push({ color: m[1], text: typo(m[2]) });
    else if (m[3]) out.push({ text: typo(m[3]) });
    else if (m[4]) out.push({ text: typo(m[4]) });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: typo(text.slice(last)) });
  return out;
}

/** Le texte sans ses jetons (pour un aria-label ou un titre). */
export function plainText(text: string): string {
  return colorParts(text).map((p) => p.text).join('');
}
