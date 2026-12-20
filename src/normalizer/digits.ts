/**
 * Deterministic Persian / ASCII / Arabic-Indic digit normalization.
 */

export type DigitMode = "fa" | "en" | "keep";

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"] as const;

const ASCII_DIGIT_REGEX = /[0-9]/g;
const PERSIAN_DIGIT_REGEX = /[\u06F0-\u06F9]/g;
const ARABIC_INDIC_DIGIT_REGEX = /[\u0660-\u0669]/g;

export function normalizeDigits(text: string, mode: DigitMode): string {
  if (mode === "keep") {
    // Always convert Arabic-Indic digits (U+0660-U+0669) into Persian digits (U+06F0-U+06F9)
    return text.replace(ARABIC_INDIC_DIGIT_REGEX, (digit) => {
      const value = digit.charCodeAt(0) - 0x0660;
      return PERSIAN_DIGITS[value] ?? digit;
    });
  }

  if (mode === "fa") {
    return text
      .replace(ARABIC_INDIC_DIGIT_REGEX, (digit) => {
        const value = digit.charCodeAt(0) - 0x0660;
        return PERSIAN_DIGITS[value] ?? digit;
      })
      .replace(ASCII_DIGIT_REGEX, (digit) => {
        const value = digit.charCodeAt(0) - 48;
        return PERSIAN_DIGITS[value] ?? digit;
      });
  }

  // mode === "en"
  return text
    .replace(PERSIAN_DIGIT_REGEX, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(ARABIC_INDIC_DIGIT_REGEX, (digit) => String(digit.charCodeAt(0) - 0x0660));
}
