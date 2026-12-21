/**
 * Pure TypeScript converter that transforms Persian/English integers, decimals,
 * percentages, currencies, units, ordinals, fractions, ratios, phone numbers,
 * times, dates, and date ranges into natural spoken Persian words.
 */

import type { TtsChange } from "./types.js";
import { expandUnitsToPersian } from "./units.js";

const ONES = [
  "",
  "یک",
  "دو",
  "سه",
  "چهار",
  "پنج",
  "شش",
  "هفت",
  "هشت",
  "نه",
  "ده",
  "یازده",
  "دوازده",
  "سیزده",
  "چهارده",
  "پانزده",
  "شانزده",
  "هفده",
  "هجده",
  "نوزده",
] as const;

const TENS = [
  "",
  "",
  "بیست",
  "سی",
  "چهل",
  "پنجاه",
  "شصت",
  "هفتاد",
  "هشتاد",
  "نود",
] as const;

const HUNDREDS = [
  "",
  "صد",
  "دویست",
  "سیصد",
  "چهارصد",
  "پانصد",
  "ششصد",
  "هفتصد",
  "هشتصد",
  "نهصد",
] as const;

const SCALES = [
  "",
  "هزار",
  "میلیون",
  "میلیارد",
  "تریلیون",
  "کوادریلیون",
] as const;

const JALALI_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
] as const;

const GREGORIAN_MONTHS = [
  "ژانویه",
  "فوریه",
  "مارس",
  "آوریل",
  "مه",
  "ژوئن",
  "ژوئیه",
  "اوت",
  "سپتامبر",
  "اکتبر",
  "نوامبر",
  "دسامبر",
] as const;

const DIGIT_CLASS = "[0-9\\u06F0-\\u06F9\\u0660-\\u0669]";

export interface NumberExpandOptions {
  expandUnits?: boolean;
  expandPhones?: boolean;
  expandDates?: boolean;
  expandFractions?: boolean;
  expandOrdinals?: boolean;
  expandRatios?: boolean;
  disabledRules?: ReadonlySet<string>;
  onChange?: (change: TtsChange) => void;
}

export function toAsciiDigits(input: string): string {
  return input
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

function threeDigitsToWords(value: number): string {
  const parts: string[] = [];
  const hundred = Math.floor(value / 100);
  const remainder = value % 100;

  if (hundred > 0) {
    const word = HUNDREDS[hundred];
    if (word) {
      parts.push(word);
    }
  }

  if (remainder > 0) {
    if (remainder < 20) {
      const word = ONES[remainder];
      if (word) {
        parts.push(word);
      }
    } else {
      const ten = Math.floor(remainder / 10);
      const one = remainder % 10;
      const tenWord = TENS[ten];
      if (tenWord) {
        parts.push(tenWord);
      }
      if (one > 0) {
        const oneWord = ONES[one];
        if (oneWord) {
          parts.push(oneWord);
        }
      }
    }
  }

  return parts.join(" و ");
}

/**
 * Converts a non-negative or signed integer string/number to natural Persian words.
 */
export function integerToPersianWords(input: number | bigint | string): string {
  let raw = typeof input === "string" ? toAsciiDigits(input).trim() : String(input);
  raw = raw.replace(/[,٬_]/g, "");

  if (raw.length === 0 || !/^[+-]?\d+$/.test(raw)) {
    return String(input);
  }

  let prefix = "";
  if (raw.startsWith("-")) {
    prefix = "منفی ";
    raw = raw.slice(1);
  } else if (raw.startsWith("+")) {
    prefix = "مثبت ";
    raw = raw.slice(1);
  }

  raw = raw.replace(/^0+(?=\d)/, "");
  if (raw === "0") {
    return "صفر";
  }

  if (raw.length > 18) {
    return (
      prefix +
      raw
        .split("")
        .map((ch) => (ch === "0" ? "صفر" : (ONES[Number(ch)] ?? ch)))
        .join(" ")
    );
  }

  const groups: number[] = [];
  for (let end = raw.length; end > 0; end -= 3) {
    const start = Math.max(0, end - 3);
    groups.push(Number(raw.slice(start, end)));
  }

  const parts: string[] = [];
  for (let scaleIndex = groups.length - 1; scaleIndex >= 0; scaleIndex--) {
    const groupValue = groups[scaleIndex] ?? 0;
    if (groupValue === 0) {
      continue;
    }

    const scaleWord = SCALES[scaleIndex] ?? "";
    if (scaleIndex === 1 && groupValue === 1) {
      parts.push(scaleWord);
    } else if (scaleWord.length > 0) {
      parts.push(`${threeDigitsToWords(groupValue)} ${scaleWord}`);
    } else {
      parts.push(threeDigitsToWords(groupValue));
    }
  }

  return `${prefix}${parts.join(" و ")}`;
}

/**
 * Converts a positive integer (1..999) into its Persian ordinal form (e.g., 29 -> "بیست و نهم").
 */
export function ordinalToPersianWords(n: number): string {
  if (!Number.isInteger(n) || n <= 0) {
    return integerToPersianWords(n);
  }
  if (n === 1) {
    return "یکم";
  }
  if (n === 3) {
    return "سوم";
  }

  const cardinal = integerToPersianWords(n);
  if (cardinal.endsWith(" سه")) {
    return `${cardinal.slice(0, -3)} سوم`;
  }
  if (cardinal === "سی" || cardinal.endsWith(" سی")) {
    return `${cardinal}\u200Cام`;
  }
  return `${cardinal}م`;
}

/**
 * Converts a numeric string (integer or decimal) into spoken Persian words.
 */
export function decimalToPersianWords(rawNumber: string): string {
  const ascii = toAsciiDigits(rawNumber).replace(/[,٬]/g, "").replace("٫", ".");
  const match = /^([+-]?)(\d+)\.(\d+)$/.exec(ascii);
  if (!match) {
    return integerToPersianWords(ascii);
  }

  const sign = match[1] ?? "";
  const wholePart = match[2] ?? "0";
  const fracPart = match[3] ?? "0";

  const wholeWords = integerToPersianWords(`${sign}${wholePart}`);

  const leadingZerosMatch = /^(0+)(\d*)$/.exec(fracPart);
  if (leadingZerosMatch) {
    const zeros = (leadingZerosMatch[1] ?? "").split("").map(() => "صفر");
    const rest = leadingZerosMatch[2] ?? "";
    if (rest.length > 0) {
      zeros.push(integerToPersianWords(rest));
    }
    return `${wholeWords} ممیز ${zeros.join(" ")}`;
  }

  return `${wholeWords} ممیز ${integerToPersianWords(fracPart)}`;
}

function speakDigitGroup(digits: string): string {
  if (/^0+$/.test(digits)) {
    return digits
      .split("")
      .map(() => "صفر")
      .join(" ");
  }
  if (digits.startsWith("0")) {
    const leadingZeros = digits.match(/^0+/)?.[0].length ?? 0;
    const prefix = Array.from({ length: leadingZeros }, () => "صفر").join(" ");
    const rest = digits.slice(leadingZeros);
    return rest.length > 0 ? `${prefix} ${integerToPersianWords(rest)}` : prefix;
  }
  return integerToPersianWords(digits);
}

function speakIranianMobile(raw: string): string {
  const ascii = toAsciiDigits(raw).replace(/[\s-]/g, "");
  let prefix = "";
  let digits = ascii;

  if (digits.startsWith("+98")) {
    prefix = "مثبت نود و هشت، ";
    digits = `0${digits.slice(3)}`;
  }

  if (digits.length !== 11 || !digits.startsWith("09")) {
    return raw;
  }

  const g1 = speakDigitGroup(digits.slice(0, 4));
  const g2 = speakDigitGroup(digits.slice(4, 7));
  const g3 = speakDigitGroup(digits.slice(7, 9));
  const g4 = speakDigitGroup(digits.slice(9, 11));
  return `${prefix}${g1}، ${g2}، ${g3}، ${g4}`;
}

function speakIranianLandline(areaCode: string, localDigits: string): string {
  const area = speakDigitGroup(toAsciiDigits(areaCode));
  const cleanLocal = toAsciiDigits(localDigits).replace(/[\s-]/g, "");
  const pairs: string[] = [];
  for (let i = 0; i < cleanLocal.length; i += 2) {
    pairs.push(speakDigitGroup(cleanLocal.slice(i, i + 2)));
  }
  return `${area}، ${pairs.join("، ")}`;
}

function speakDigitByDigit(raw: string): string {
  return toAsciiDigits(raw)
    .split("")
    .map((ch) => (ch === "0" ? "صفر" : (ONES[Number(ch)] ?? ch)))
    .join(" ");
}

function formatDateToPersian(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const isJalali = year >= 1200 && year <= 1599;
  const isGregorian = year >= 1700 && year <= 2299;
  if (!isJalali && !isGregorian) {
    return null;
  }

  const monthName = isJalali ? JALALI_MONTHS[month - 1] : GREGORIAN_MONTHS[month - 1];
  if (!monthName) {
    return null;
  }

  const dayWords = ordinalToPersianWords(day);
  const yearWords = integerToPersianWords(year);

  const monthWithEzafe =
    monthName.endsWith("ه") || monthName.endsWith("ا") || monthName.endsWith("و")
      ? `${monthName}\u0654`
      : `${monthName}\u0650`;

  return `${dayWords} ${monthWithEzafe} ${yearWords}`;
}

function formatTimeToPersian(hour: number, minute: number): string | null {
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }
  const hourWords = integerToPersianWords(hour);
  if (minute === 0) {
    return hourWords;
  }
  const minuteWords = integerToPersianWords(minute);
  return `${hourWords} و ${minuteWords} دقیقه`;
}

function formatFractionToPersian(numerator: number, denominator: number): string | null {
  if (numerator <= 0 || denominator < 2 || denominator > 100 || numerator >= denominator) {
    return null;
  }
  if (numerator === 1 && denominator === 2) {
    return "یک\u200Cدوم";
  }
  if (numerator === 1 && denominator === 3) {
    return "یک\u200Cسوم";
  }
  if (numerator === 1 && denominator === 4) {
    return "یک\u200Cچهارم";
  }
  if (numerator === 3 && denominator === 4) {
    return "سه\u200Cچهارم";
  }
  return `${integerToPersianWords(numerator)} ${ordinalToPersianWords(denominator)}`;
}

const CURRENCY_SYMBOL_NAMES: Record<string, string> = {
  $: "دلار",
  "€": "یورو",
  "£": "پوند",
  "¥": "ین",
};

const CURRENCY_CODE_NAMES: Record<string, string> = {
  USD: "دلار",
  EUR: "یورو",
  GBP: "پوند",
  AED: "درهم",
  CAD: "دلار کانادا",
  AUD: "دلار استرالیا",
  IRR: "ریال",
  IRT: "تومان",
};

const NUM_WITH_SEP = `${DIGIT_CLASS}+(?:[,٬]${DIGIT_CLASS}{3})*(?:[\\.٫]${DIGIT_CLASS}+)?`;

// Date ranges: YYYY/MM/DD - YYYY/MM/DD
const YMD_DATE_RANGE_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])(${DIGIT_CLASS}{4})[/-](${DIGIT_CLASS}{1,2})[/-](${DIGIT_CLASS}{1,2})[ \\t]*[-–—][ \\t]*(${DIGIT_CLASS}{4})[/-](${DIGIT_CLASS}{1,2})[/-](${DIGIT_CLASS}{1,2})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);

// Year ranges: 1400-1405 or 2024-2026
const YEAR_RANGE_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669/-])(${DIGIT_CLASS}{4})[ \\t]*[-–][ \\t]*(${DIGIT_CLASS}{4})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669/-])`,
  "g",
);

// Slash or hyphen dates: YYYY/MM/DD or YYYY-MM-DD
const YMD_DATE_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])(${DIGIT_CLASS}{4})[/-](${DIGIT_CLASS}{1,2})[/-](${DIGIT_CLASS}{1,2})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);

// Reverse slash dates: DD/MM/YYYY
const DMY_DATE_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])(${DIGIT_CLASS}{1,2})/(${DIGIT_CLASS}{1,2})/(${DIGIT_CLASS}{4})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);

// Iranian mobile numbers: +989123456789, 09123456789, 0912-345-6789, 0912-345-67-89
const IRAN_MOBILE_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])(?:\\+98[ \\t-]?9|09|۰۹)${DIGIT_CLASS}{2}[ \\t-]?${DIGIT_CLASS}{3}[ \\t-]?${DIGIT_CLASS}{2}[ \\t-]?${DIGIT_CLASS}{2}(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);

// Iranian landline with 3-digit area code: 021-88776655 or 021-8877-6655
const IRAN_LANDLINE_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])((?:0|۰)${DIGIT_CLASS}{2})-(${DIGIT_CLASS}{4}-?${DIGIT_CLASS}{4})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);

// Verification/OTP codes starting with 0 (3-6 digits) or preceded by Persian "کد"
const LEADING_ZERO_CODE_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669.:/-])((?:0|۰)${DIGIT_CLASS}{2,5})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669.:/-])`,
  "g",
);
const LABELED_OTP_CODE_REGEX = new RegExp(
  `(کد(?:ِ)?[ \\t]+)(${DIGIT_CLASS}{4,6})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669.:/-])`,
  "g",
);

// 24/7 idiom
const TWENTY_FOUR_SEVEN_REGEX =
  /(?<![A-Za-z0-9\u06F0-\u06F9\u0660-\u0669])(?:24\/7|۲۴\/۷)(?![A-Za-z0-9\u06F0-\u06F9\u0660-\u0669])/g;

// Clock times: HH:MM (2-digit minutes 00-59)
const TIME_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669:])(${DIGIT_CLASS}{1,2}):(${DIGIT_CLASS}{2})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669:])`,
  "g",
);

// Ratios: 16:9, 4:3, 1:10, 21:9
const RATIO_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669:])(${DIGIT_CLASS}{1,3}):(${DIGIT_CLASS}{1,3})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669:])`,
  "g",
);

// Currencies
const PREFIX_CURRENCY_REGEX = new RegExp(
  `([$€£¥])[ \\t]*(${NUM_WITH_SEP})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);
const SUFFIX_CURRENCY_SYMBOL_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])(${NUM_WITH_SEP})[ \\t]*([$€£¥])`,
  "g",
);
const SUFFIX_CURRENCY_CODE_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])(${NUM_WITH_SEP})[ \\t]+(USD|EUR|GBP|AED|CAD|AUD|IRR|IRT)\\b`,
  "g",
);

// Percentages
const SUFFIX_PERCENT_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])(${DIGIT_CLASS}+(?:[\\.٫/]${DIGIT_CLASS}+)?)[ \\t]*[%٪]`,
  "g",
);
const PREFIX_PERCENT_REGEX = new RegExp(
  `[%٪][ \\t]*(${DIGIT_CLASS}+(?:[\\.٫]${DIGIT_CLASS}+)?)(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);

// Spoken fractions: 1/2, 3/4, 2/3
const FRACTION_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669/])(${DIGIT_CLASS}{1,2})/(${DIGIT_CLASS}{1,3})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669/])`,
  "g",
);

// English suffix ordinals: 1st, 2nd, 3rd, 4th, 21st
const ENGLISH_ORDINAL_REGEX = /\b(\d{1,3})(?:st|nd|rd|th)\b/gi;

// Decimals: 3.5, ۳.۵, ۳٫۵
const DECIMAL_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])([+-]?${DIGIT_CLASS}+[\\.٫]${DIGIT_CLASS}+)(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669\\.٫])`,
  "g",
);

// Thousands-separated integers: 1,200 or ۱٬۵۰۰٬۰۰۰
const THOUSANDS_INT_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])([+-]?${DIGIT_CLASS}{1,3}(?:[,٬]${DIGIT_CLASS}{3})+)(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);

// Standalone integers
const PLAIN_INT_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])([+-]?${DIGIT_CLASS}+)(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);

function record(
  onChange: ((change: TtsChange) => void) | undefined,
  ruleId: string,
  before: string,
  after: string,
  offset: number,
): string {
  if (onChange && before !== after) {
    onChange({
      ruleId,
      before,
      after,
      start: offset,
      end: offset + before.length,
    });
  }
  return after;
}

/**
 * Expands date ranges, dates, phone numbers, times, ratios, currencies,
 * percentages, units, fractions, ordinals, decimals, and integers into
 * natural spoken Persian words.
 */
export function expandNumbersToPersian(text: string, options: NumberExpandOptions = {}): string {
  const disabled = options.disabledRules ?? new Set<string>();
  const isEnabled = (ruleId: string, flag = true): boolean => flag && !disabled.has(ruleId);
  const onChange = options.onChange;

  let result = text;

  // 1. Date ranges & year ranges
  if (isEnabled("numbers.date-range", options.expandDates ?? true)) {
    result = result.replace(
      YMD_DATE_RANGE_REGEX,
      (fullMatch, y1: string, m1: string, d1: string, y2: string, m2: string, d2: string, offset: number) => {
        const start = formatDateToPersian(
          Number(toAsciiDigits(y1)),
          Number(toAsciiDigits(m1)),
          Number(toAsciiDigits(d1)),
        );
        const end = formatDateToPersian(
          Number(toAsciiDigits(y2)),
          Number(toAsciiDigits(m2)),
          Number(toAsciiDigits(d2)),
        );
        if (!start || !end) {
          return fullMatch;
        }
        return record(onChange, "numbers.date-range", fullMatch, `از ${start} تا ${end}`, offset);
      },
    );

    result = result.replace(
      YEAR_RANGE_REGEX,
      (fullMatch, y1Str: string, y2Str: string, offset: number) => {
        const y1 = Number(toAsciiDigits(y1Str));
        const y2 = Number(toAsciiDigits(y2Str));
        const validJalali = y1 >= 1200 && y1 <= 1599 && y2 >= 1200 && y2 <= 1599 && y2 >= y1;
        const validGreg = y1 >= 1700 && y1 <= 2299 && y2 >= 1700 && y2 <= 2299 && y2 >= y1;
        if (!validJalali && !validGreg) {
          return fullMatch;
        }
        const replacement = `از ${integerToPersianWords(y1)} تا ${integerToPersianWords(y2)}`;
        return record(onChange, "numbers.date-range", fullMatch, replacement, offset);
      },
    );
  }

  // 2. Dates (YYYY/MM/DD, YYYY-MM-DD, DD/MM/YYYY)
  if (isEnabled("numbers.date", options.expandDates ?? true)) {
    result = result.replace(
      YMD_DATE_REGEX,
      (fullMatch, y: string, m: string, d: string, offset: number) => {
        const formatted = formatDateToPersian(
          Number(toAsciiDigits(y)),
          Number(toAsciiDigits(m)),
          Number(toAsciiDigits(d)),
        );
        return formatted ? record(onChange, "numbers.date", fullMatch, formatted, offset) : fullMatch;
      },
    );

    result = result.replace(
      DMY_DATE_REGEX,
      (fullMatch, d: string, m: string, y: string, offset: number) => {
        const formatted = formatDateToPersian(
          Number(toAsciiDigits(y)),
          Number(toAsciiDigits(m)),
          Number(toAsciiDigits(d)),
        );
        return formatted ? record(onChange, "numbers.date", fullMatch, formatted, offset) : fullMatch;
      },
    );
  }

  // 3. Phone numbers and verification codes
  if (isEnabled("numbers.phone", options.expandPhones ?? true)) {
    result = result.replace(IRAN_MOBILE_REGEX, (fullMatch, offset: number) => {
      const spoken = speakIranianMobile(fullMatch);
      return record(onChange, "numbers.phone", fullMatch, spoken, offset);
    });

    result = result.replace(
      IRAN_LANDLINE_REGEX,
      (fullMatch, areaCode: string, localDigits: string, offset: number) => {
        const spoken = speakIranianLandline(areaCode, localDigits);
        return record(onChange, "numbers.phone", fullMatch, spoken, offset);
      },
    );

    result = result.replace(
      LABELED_OTP_CODE_REGEX,
      (fullMatch, label: string, digits: string, offset: number) => {
        const spoken = `${label}${speakDigitByDigit(digits)}`;
        return record(onChange, "numbers.phone", fullMatch, spoken, offset);
      },
    );

    result = result.replace(LEADING_ZERO_CODE_REGEX, (fullMatch, code: string, offset: number) => {
      const spoken = speakDigitByDigit(code);
      return record(onChange, "numbers.phone", fullMatch, spoken, offset);
    });
  }

  // 4. 24/7 idiom
  if (isEnabled("numbers.24-7")) {
    result = result.replace(TWENTY_FOUR_SEVEN_REGEX, (fullMatch, offset: number) => {
      return record(onChange, "numbers.24-7", fullMatch, "بیست و چهار ساعته", offset);
    });
  }

  // 5. Clock times (skip ratio-like pairs where minute is >59 or hour >23; ratios run next)
  if (isEnabled("numbers.time")) {
    result = result.replace(TIME_REGEX, (fullMatch, h: string, m: string, offset: number) => {
      const hour = Number(toAsciiDigits(h));
      const minute = Number(toAsciiDigits(m));
      const formatted = formatTimeToPersian(hour, minute);
      return formatted ? record(onChange, "numbers.time", fullMatch, formatted, offset) : fullMatch;
    });
  }

  // 6. Ratios (e.g. 16:9, 4:3, 1:100)
  if (isEnabled("numbers.ratio", options.expandRatios ?? true)) {
    result = result.replace(RATIO_REGEX, (fullMatch, left: string, right: string, offset: number) => {
      const replacement = `${integerToPersianWords(left)} به ${integerToPersianWords(right)}`;
      return record(onChange, "numbers.ratio", fullMatch, replacement, offset);
    });
  }

  // 7. Currencies
  if (isEnabled("numbers.currency")) {
    result = result.replace(
      PREFIX_CURRENCY_REGEX,
      (fullMatch, symbol: string, amount: string, offset: number) => {
        const unit = CURRENCY_SYMBOL_NAMES[symbol] ?? "";
        const words = decimalToPersianWords(amount);
        const replacement = unit ? `${words} ${unit}` : words;
        return record(onChange, "numbers.currency", fullMatch, replacement, offset);
      },
    );

    result = result.replace(
      SUFFIX_CURRENCY_SYMBOL_REGEX,
      (fullMatch, amount: string, symbol: string, offset: number) => {
        const unit = CURRENCY_SYMBOL_NAMES[symbol] ?? "";
        const words = decimalToPersianWords(amount);
        const replacement = unit ? `${words} ${unit}` : words;
        return record(onChange, "numbers.currency", fullMatch, replacement, offset);
      },
    );

    result = result.replace(
      SUFFIX_CURRENCY_CODE_REGEX,
      (fullMatch, amount: string, code: string, offset: number) => {
        const unit = CURRENCY_CODE_NAMES[code] ?? code;
        const replacement = `${decimalToPersianWords(amount)} ${unit}`;
        return record(onChange, "numbers.currency", fullMatch, replacement, offset);
      },
    );
  }

  // 8. Percentages
  if (isEnabled("numbers.percent")) {
    result = result.replace(SUFFIX_PERCENT_REGEX, (fullMatch, amount: string, offset: number) => {
      const normalized = amount.replace("/", ".");
      const replacement = `${decimalToPersianWords(normalized)} درصد`;
      return record(onChange, "numbers.percent", fullMatch, replacement, offset);
    });

    result = result.replace(PREFIX_PERCENT_REGEX, (fullMatch, amount: string, offset: number) => {
      const replacement = `${decimalToPersianWords(amount)} درصد`;
      return record(onChange, "numbers.percent", fullMatch, replacement, offset);
    });
  }

  // 9. Units & measures (km, kg, GB, ms, °C, fps, etc.)
  if (isEnabled("numbers.unit", options.expandUnits ?? true)) {
    result = expandUnitsToPersian(result, decimalToPersianWords, onChange);
  }

  // 10. Spoken fractions (1/2, 3/4, 2/3)
  if (isEnabled("numbers.fraction", options.expandFractions ?? true)) {
    result = result.replace(
      FRACTION_REGEX,
      (fullMatch, numStr: string, denStr: string, offset: number) => {
        const spoken = formatFractionToPersian(
          Number(toAsciiDigits(numStr)),
          Number(toAsciiDigits(denStr)),
        );
        return spoken ? record(onChange, "numbers.fraction", fullMatch, spoken, offset) : fullMatch;
      },
    );
  }

  // 11. English suffix ordinals (1st, 2nd, 3rd, 4th)
  if (isEnabled("numbers.ordinal", options.expandOrdinals ?? true)) {
    result = result.replace(
      ENGLISH_ORDINAL_REGEX,
      (fullMatch, numStr: string, offset: number) => {
        const value = Number(numStr);
        if (value <= 0 || value > 999) {
          return fullMatch;
        }
        return record(onChange, "numbers.ordinal", fullMatch, ordinalToPersianWords(value), offset);
      },
    );
  }

  // 12. Decimals
  if (isEnabled("numbers.decimal")) {
    result = result.replace(DECIMAL_REGEX, (fullMatch, num: string, offset: number) => {
      return record(onChange, "numbers.decimal", fullMatch, decimalToPersianWords(num), offset);
    });
  }

  // 13. Thousands-separated & plain integers
  if (isEnabled("numbers.integer")) {
    result = result.replace(THOUSANDS_INT_REGEX, (fullMatch, num: string, offset: number) => {
      return record(onChange, "numbers.integer", fullMatch, integerToPersianWords(num), offset);
    });

    result = result.replace(PLAIN_INT_REGEX, (fullMatch, num: string, offset: number) => {
      return record(onChange, "numbers.integer", fullMatch, integerToPersianWords(num), offset);
    });
  }

  return result;
}
