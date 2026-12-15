/**
 * Les nombres à virgule flottante, côté calcul : décomposer un float32 en signe / exposant / mantisse,
 * et refabriquer un float à partir d'une fenêtre (la puissance de deux) et d'une position dedans
 * (le nombre de graduations). La page /<langue>/flottants s'en sert pour son schéma interactif.
 *
 * Vocabulaire de la page : « fenêtre » = l'intervalle [2^e, 2^(e+1)), « position » = la mantisse,
 * « pas » = l'écart entre deux nombres représentables dans cette fenêtre.
 */

/** Nombre de graduations dans une fenêtre, en float32 : 2^23. */
export const STEPS_32 = 2 ** 23;
/** Décalage de l'exposant stocké (exposant = bits − 127). */
export const BIAS_32 = 127;

const buf = new ArrayBuffer(4);
const asFloat = new Float32Array(buf);
const asInt = new Uint32Array(buf);

/** La valeur réellement stockée quand on écrit `x` dans un float32 (le double le plus proche en sortie). */
export function toFloat32(x: number): number {
  asFloat[0] = x;
  return asFloat[0];
}

/** Les 32 bits de `x`, en entier non signé. */
export function bitsOf(x: number): number {
  asFloat[0] = x;
  return asInt[0];
}

export interface Float32Parts {
  /** 0 pour un nombre positif, 1 pour un négatif. */
  sign: 0 | 1;
  /** L'exposant réel (bits − 127) : la fenêtre est [2^exponent, 2^(exponent+1)). */
  exponent: number;
  /** La position dans la fenêtre, en graduations (0 à 2^23 − 1). */
  mantissa: number;
  /** L'écart entre deux nombres représentables dans cette fenêtre : 2^(exponent − 23). */
  step: number;
  /** La valeur stockée (celle que l'on relit, pas celle que l'on a écrite). */
  value: number;
  /** Les bits, groupés comme ils sont rangés : 1 signe, 8 exposant, 23 mantisse. */
  bits: { sign: string; exponent: string; mantissa: string };
}

/** Décompose un nombre tel qu'un float32 le range. */
export function decompose(x: number): Float32Parts {
  const u = bitsOf(x);
  const raw = (u >>> 23) & 0xff;
  const mantissa = u & 0x7fffff;
  // Les dénormalisés (raw = 0) ont pour exposant celui du plus petit normalisé : la page n'en parle pas,
  // mais autant que le pas affiché reste juste.
  const exponent = (raw === 0 ? 1 : raw) - BIAS_32;
  return {
    sign: (u >>> 31) as 0 | 1,
    exponent,
    mantissa,
    step: 2 ** (exponent - 23),
    value: toFloat32(x),
    bits: {
      sign: String(u >>> 31),
      exponent: raw.toString(2).padStart(8, '0'),
      mantissa: mantissa.toString(2).padStart(23, '0'),
    },
  };
}

/** Le nombre d'une fenêtre et d'une position : 2^exponent × (1 + mantissa / 2^23). */
export function fromWindow(exponent: number, mantissa: number): number {
  return toFloat32(2 ** exponent * (1 + mantissa / STEPS_32));
}

/**
 * Le nombre en écriture décimale ordinaire, jamais en notation scientifique : `sig` chiffres
 * significatifs, zéros de fin retirés. 2,38e−7 ne dit rien à l'œil ; 0,00000024 se compare tout seul.
 */
export function decimal(x: number, sig = 2): string {
  if (!Number.isFinite(x)) return String(x);
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  const d = Math.min(20, Math.max(0, sig - 1 - e));
  return x
    .toFixed(d)
    .replace(/(\.\d*?)0+$/, '$1')
    .replace(/\.$/, '');
}

/**
 * La valeur d'un flottant telle qu'on la lit : 9 chiffres significatifs suffisent à voir l'écart
 * (un float32 vaut un décimal exact, mais 0,100000001490116119384765625 noie l'idée).
 */
export function readable(x: number, digits = 9): string {
  return decimal(x, digits);
}
