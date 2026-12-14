/**
 * Typographie française : en français, les signes doubles ( : ; ! ? ) et les guillemets prennent une
 * espace avant, mais cette espace ne doit jamais permettre un retour à la ligne — sinon un « : » se
 * retrouve seul en début de ligne, surtout sur téléphone (Victor, 2026-12-14).
 *
 * Les textes des leçons restent écrits avec des espaces normales ; la substitution se fait à
 * l'affichage, dans Prose, dans les étiquettes des schémas (proseText) et dans les textes
 * d'interface (i18n). Le code affiché (Python, `code` entre accents graves) n'y passe pas : une
 * espace insécable s'y verrait au copier-coller.
 *
 * Deux espaces, comme l'usage : insécable avant « : », fine insécable avant « ; ! ? » et autour
 * des guillemets français.
 */
const NBSP = ' ';
const NNBSP = ' ';

export function typo(s: string): string {
  return s
    .replace(/ +:/g, NBSP + ':')
    .replace(/ +([;!?])/g, NNBSP + '$1')
    .replace(/« +/g, '«' + NNBSP)
    .replace(/ +»/g, NNBSP + '»');
}

/**
 * La même chose sur un dictionnaire de textes : chaînes, fonctions qui rendent une chaîne, tableaux
 * et objets imbriqués. Un composant qui garde ses libellés en dur écrit `typoDeep(L[locale])`.
 */
export function typoDeep<T>(value: T): T {
  if (typeof value === 'string') return typo(value) as unknown as T;
  if (typeof value === 'function') {
    const fn = value as unknown as (...args: unknown[]) => unknown;
    return ((...args: unknown[]) => {
      const r = fn(...args);
      return typeof r === 'string' ? typo(r) : r;
    }) as unknown as T;
  }
  if (Array.isArray(value)) return value.map((v) => typoDeep(v)) as unknown as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = typoDeep(v);
    return out as unknown as T;
  }
  return value;
}
