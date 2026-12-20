/**
 * Deterministic Arabic-to-Persian character normalization and invisible junk cleanup.
 */

export interface CharacterNormalizationOptions {
  fixArabicChars: boolean;
  normalizeAlefHamza: boolean;
  removeInvisibleChars: boolean;
  removeKashida: boolean;
}

const ARABIC_BASE_MAP: ReadonlyArray<readonly [RegExp, string]> = [
  // Arabic yeh and alef maksura -> Persian yeh
  [/[\u064A\u0649\u06D2\u06D3]/g, "\u06CC"],
  // Arabic kaf and regional kaf variants -> Persian keheh
  [/[\u0643\u06AA\u06AB\u06AC\u06AD\u06AE]/g, "\u06A9"],
  // Arabic teh marbuta and heh goal -> Persian heh
  [/[\u0629\u06C1\u06C2\u06C3]/g, "\u0647"],
  // Arabic alef wasla -> Persian alef
  [/\u0671/g, "\u0627"],
  // Arabic presentation form lam-alef ligatures -> decomposed Persian lam + alef
  [/[\uFEFB\uFEFC]/g, "\u0644\u0627"],
  [/[\uFEF5\uFEF6]/g, "\u0644\u0622"],
];

const ALEF_HAMZA_REGEX = /[\u0623\u0625]/g;

// Invisible junk: BOM, ZWSP, soft hyphen, word joiner, bidi controls, Arabic letter mark
const INVISIBLE_JUNK_REGEX =
  /[\uFEFF\u200B\u200D\u200E\u200F\u00AD\u2060\u061C\u202A-\u202E\u2066-\u2069]/g;

// Non-standard space characters -> regular ASCII space
const EXOTIC_SPACE_REGEX = /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g;

// Unicode line and paragraph separators, vertical tab, form feed -> LF
const EXOTIC_NEWLINE_REGEX = /\r\n|\r|\u2028|\u2029|\u000B|\u000C/g;

// Kashida / tatweel elongation character
const KASHIDA_REGEX = /\u0640+/g;

export function normalizeCharacters(
  text: string,
  options: CharacterNormalizationOptions,
): string {
  let result = text;

  // Normalize line endings first so downstream line rules behave consistently
  result = result.replace(EXOTIC_NEWLINE_REGEX, "\n");

  if (options.removeInvisibleChars) {
    result = result.replace(INVISIBLE_JUNK_REGEX, "");
    result = result.replace(EXOTIC_SPACE_REGEX, " ");
  }

  if (options.removeKashida) {
    result = result.replace(KASHIDA_REGEX, "");
  }

  if (options.fixArabicChars) {
    for (const [pattern, replacement] of ARABIC_BASE_MAP) {
      result = result.replace(pattern, replacement);
    }
    if (options.normalizeAlefHamza) {
      result = result.replace(ALEF_HAMZA_REGEX, "\u0627");
    }
  }

  // Repair ZWNJ broken directly across a single line wrap inside a Persian word
  result = result.replace(/\u200C+[ \t]*\n[ \t]*(?=[\u0621-\u06CC])/g, "\u200C");

  // Collapse repeated ZWNJ characters and strip ZWNJ stranded at whitespace boundaries
  result = result
    .replace(/\u200C{2,}/g, "\u200C")
    .replace(/[ \t]+\u200C/g, " ")
    .replace(/\u200C+[ \t]+/g, " ")
    .replace(/(^|\n)\u200C+/g, "$1")
    .replace(/\u200C+(?=\n|$)/g, "");

  return result;
}
