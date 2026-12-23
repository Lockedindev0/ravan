/**
 * Deterministic converter for numeric units and measures into spoken Persian.
 */

const DIGIT_CLASS = "[0-9\\u06F0-\\u06F9\\u0660-\\u0669]";
const NUM_PATTERN = `${DIGIT_CLASS}+(?:[,٬]${DIGIT_CLASS}{3})*(?:[\\.٫]${DIGIT_CLASS}+)?`;

const UNIT_ENTRIES: ReadonlyArray<readonly [string, string, boolean]> = [
  ["km/h", "کیلومتر بر ساعت", false],
  ["m/s", "متر بر ثانیه", false],
  ["°C", "درجه‌ی سانتی‌گراد", false],
  ["°F", "درجه‌ی فارنهایت", false],
  ["℃", "درجه‌ی سانتی‌گراد", false],
  ["℉", "درجه‌ی فارنهایت", false],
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
): string {
  let result = text;
  for (const rule of COMPILED_UNIT_RULES) {
    result = result.replace(rule.regex, (_fullMatch, numStr: string) => {
      return `${numberToWords(numStr)} ${rule.spoken}`;
    });
  }
  return result;
}
