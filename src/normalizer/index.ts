import { normalizeCharacters } from "./characters.js";
import { normalizeDigits } from "./digits.js";
import { normalizeZwnj } from "./zwnj.js";

export { normalizeCharacters } from "./characters.js";
export { normalizeDigits, type DigitMode } from "./digits.js";
export { normalizeZwnj } from "./zwnj.js";

/**
 * Focused orthographic normalizer used inside the Ravan TTS pipeline:
 * converts Arabic characters to Persian, strips invisible junk and kashida,
 * enforces ZWNJ morpheme boundaries, and normalizes Arabic-Indic digits
 * while preserving short-vowel diacritics and Ezafe markers intact.
 */
export function normalizeForTts(input: string): string {
  if (input.length === 0) {
    return input;
  }

  let text = normalizeCharacters(input, {
    fixArabicChars: true,
    normalizeAlefHamza: false,
    removeInvisibleChars: true,
    removeKashida: true,
  });

  text = normalizeZwnj(text);
  text = normalizeDigits(text, "keep");

  return text;
}
