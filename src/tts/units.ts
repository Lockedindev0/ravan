/**
 * Pure TypeScript converter for numeric units and measures into spoken Persian.
 * Supports metric lengths/masses/volumes, speeds, temperatures, digital storage,
 * time durations, frequencies, power, and display units in ASCII and Persian digits.
 */

import type { TtsChange } from "./types.js";

const DIGIT_CLASS = "[0-9\\u06F0-\\u06F9\\u0660-\\u0669]";
const NUM_PATTERN = `${DIGIT_CLASS}+(?:[,٬]${DIGIT_CLASS}{3})*(?:[\\.٫]${DIGIT_CLASS}+)?`;

// Ordered longest-first so compound symbols (km/h, mAh, GHz, ms) win over single letters (m, g)
const UNIT_ENTRIES: ReadonlyArray<readonly [string, string, boolean]> = [
  // [unitLiteral, persianSpoken, caseSensitive]
  ["km/h", "کیلومتر بر ساعت", false],
  ["m/s", "متر بر ثانیه", false],
  ["°C", "درجهٔ سانتی‌گراد", false],
  ["°F", "درجهٔ فارنهایت", false],
  ["℃", "درجهٔ سانتی‌گراد", false],
  ["℉", "درجهٔ فارنهایت", false],
  ["mAh", "میلی‌آمپر ساعت", false],
  ["GHz", "گیگاهرتز", false],
  ["MHz", "مگاهرتز", false],
  ["kHz", "کیلوهرتز", false],
  ["Mbps", "مگابیت بر ثانیه", false],
  ["Gbps", "گیگابیت بر ثانیه", false],
  ["Kbps", "کیلوبیت بر ثانیه", false],
  ["fps", "فریم بر ثانیه", false],
  ["sec", "ثانیه", false],
  ["min", "دقیقه", false],
  ["TB", "ترابایت", true],
  ["GB", "گیگابایت", true],
  ["MB", "مگابایت", true],
  ["KB", "کیلوبایت", true],
  ["kW", "کیلووات", false],
  ["Hz", "هرتز", false],
  ["km", "کیلومتر", false],
  ["cm", "سانتی‌متر", false],
  ["mm", "میلی‌متر", false],
  ["kg", "کیلوگرم", false],
  ["mg", "میلی‌گرم", false],
  ["ml", "میلی‌لیتر", false],
  ["ms", "میلی‌ثانیه", true],
  ["px", "پیکسل", false],
  ["m", "متر", true],
  ["g", "گرم", true],
  ["L", "لیتر", true],
  ["W", "وات", true],
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const COMPILED_UNIT_RULES = UNIT_ENTRIES.map(([symbol, spoken, caseSensitive]) => ({
  spoken,
  regex: new RegExp(
    `(?<![A-Za-z0-9_\\u06F0-\\u06F9\\u0660-\\u0669])(${NUM_PATTERN})[ \\t]*(${escapeRegex(symbol)})(?![A-Za-z0-9_\\u0621-\\u06CC])`,
    caseSensitive ? "g" : "gi",
  ),
}));

export function expandUnitsToPersian(
  text: string,
  numberToWords: (rawNumber: string) => string,
  onChange?: (change: TtsChange) => void,
): string {
  let result = text;

  for (const rule of COMPILED_UNIT_RULES) {
    result = result.replace(rule.regex, (fullMatch, numStr: string, _unit: string, offset: number) => {
      const replacement = `${numberToWords(numStr)} ${rule.spoken}`;
      if (onChange) {
        onChange({
          ruleId: "numbers.unit",
          before: fullMatch,
          after: replacement,
          start: offset,
          end: offset + fullMatch.length,
        });
      }
      return replacement;
    });
  }

  return result;
}
