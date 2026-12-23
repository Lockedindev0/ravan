/**
 * Pure TypeScript converter that transforms Persian/English integers, decimals,
 * percentages, currencies, units, ordinals, fractions, ratios, phone numbers,
 * times, dates, and date ranges into natural spoken Persian words.
 */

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

  const monthWithEzafe = monthName.endsWith("ه")
    ? `${monthName}\u200Cی`
    : monthName.endsWith("ا") || monthName.endsWith("و")
      ? `${monthName}ی`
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

const YMD_DATE_RANGE_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])(${DIGIT_CLASS}{4})[/-](${DIGIT_CLASS}{1,2})[/-](${DIGIT_CLASS}{1,2})[ \\t]*[-–—][ \\t]*(${DIGIT_CLASS}{4})[/-](${DIGIT_CLASS}{1,2})[/-](${DIGIT_CLASS}{1,2})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);
const YEAR_RANGE_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669/-])(${DIGIT_CLASS}{4})[ \\t]*[-–][ \\t]*(${DIGIT_CLASS}{4})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669/-])`,
  "g",
);
const YMD_DATE_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])(${DIGIT_CLASS}{4})[/-](${DIGIT_CLASS}{1,2})[/-](${DIGIT_CLASS}{1,2})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);
const DMY_DATE_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])(${DIGIT_CLASS}{1,2})/(${DIGIT_CLASS}{1,2})/(${DIGIT_CLASS}{4})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);
const IRAN_MOBILE_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])(?:\\+98[ \\t-]?9|09|۰۹)${DIGIT_CLASS}{2}[ \\t-]?${DIGIT_CLASS}{3}[ \\t-]?${DIGIT_CLASS}{2}[ \\t-]?${DIGIT_CLASS}{2}(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);
const IRAN_LANDLINE_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])((?:0|۰)${DIGIT_CLASS}{2})-(${DIGIT_CLASS}{4}-?${DIGIT_CLASS}{4})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);
const LEADING_ZERO_CODE_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669.:/-])((?:0|۰)${DIGIT_CLASS}{2,5})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669.:/-])`,
  "g",
);
const LABELED_OTP_CODE_REGEX = new RegExp(
  `(کد(?:ِ)?[ \\t]+)(${DIGIT_CLASS}{4,6})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669.:/-])`,
  "g",
);
const TWENTY_FOUR_SEVEN_REGEX =
  /(?<![A-Za-z0-9\u06F0-\u06F9\u0660-\u0669])(?:24\/7|۲۴\/۷)(?![A-Za-z0-9\u06F0-\u06F9\u0660-\u0669])/g;
const TIME_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669:])(${DIGIT_CLASS}{1,2}):(${DIGIT_CLASS}{2})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669:])`,
  "g",
);
const RATIO_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669:])(${DIGIT_CLASS}{1,3}):(${DIGIT_CLASS}{1,3})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669:])`,
  "g",
);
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
const SUFFIX_PERCENT_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])(${DIGIT_CLASS}+(?:[\\.٫/]${DIGIT_CLASS}+)?)[ \\t]*[%٪]`,
  "g",
);
const PREFIX_PERCENT_REGEX = new RegExp(
  `[%٪][ \\t]*(${DIGIT_CLASS}+(?:[\\.٫]${DIGIT_CLASS}+)?)(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);
const FRACTION_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669/])(${DIGIT_CLASS}{1,2})/(${DIGIT_CLASS}{1,3})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669/])`,
  "g",
);
const ENGLISH_ORDINAL_REGEX = /\b(\d{1,3})(?:st|nd|rd|th)\b/gi;
const DECIMAL_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])([+-]?${DIGIT_CLASS}+[\\.٫]${DIGIT_CLASS}+)(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669\\.٫])`,
  "g",
);
const THOUSANDS_INT_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])([+-]?${DIGIT_CLASS}{1,3}(?:[,٬]${DIGIT_CLASS}{3})+)(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);
const PLAIN_INT_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])([+-]?${DIGIT_CLASS}+)(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);

export function expandNumbersToPersian(text: string): string {
  let result = text;

  result = result.replace(
    YMD_DATE_RANGE_REGEX,
    (fullMatch, y1: string, m1: string, d1: string, y2: string, m2: string, d2: string) => {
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
      return start && end ? `از ${start} تا ${end}` : fullMatch;
    },
  );

  result = result.replace(YEAR_RANGE_REGEX, (fullMatch, y1Str: string, y2Str: string) => {
    const y1 = Number(toAsciiDigits(y1Str));
    const y2 = Number(toAsciiDigits(y2Str));
    const validJalali = y1 >= 1200 && y1 <= 1599 && y2 >= 1200 && y2 <= 1599 && y2 >= y1;
    const validGreg = y1 >= 1700 && y1 <= 2299 && y2 >= 1700 && y2 <= 2299 && y2 >= y1;
    return validJalali || validGreg
      ? `از ${integerToPersianWords(y1)} تا ${integerToPersianWords(y2)}`
      : fullMatch;
  });

  result = result.replace(YMD_DATE_REGEX, (fullMatch, y: string, m: string, d: string) => {
    return (
      formatDateToPersian(
        Number(toAsciiDigits(y)),
        Number(toAsciiDigits(m)),
        Number(toAsciiDigits(d)),
      ) ?? fullMatch
    );
  });

  result = result.replace(DMY_DATE_REGEX, (fullMatch, d: string, m: string, y: string) => {
    return (
      formatDateToPersian(
        Number(toAsciiDigits(y)),
        Number(toAsciiDigits(m)),
        Number(toAsciiDigits(d)),
      ) ?? fullMatch
    );
  });

  result = result.replace(IRAN_MOBILE_REGEX, (fullMatch) => speakIranianMobile(fullMatch));
  result = result.replace(IRAN_LANDLINE_REGEX, (_m, area: string, local: string) =>
    speakIranianLandline(area, local),
  );
  result = result.replace(LABELED_OTP_CODE_REGEX, (_m, label: string, digits: string) => {
    return `${label}${speakDigitByDigit(digits)}`;
  });
  result = result.replace(LEADING_ZERO_CODE_REGEX, (_m, code: string) => speakDigitByDigit(code));

  result = result.replace(TWENTY_FOUR_SEVEN_REGEX, "بیست و چهار ساعته");

  result = result.replace(TIME_REGEX, (fullMatch, h: string, m: string) => {
    return formatTimeToPersian(Number(toAsciiDigits(h)), Number(toAsciiDigits(m))) ?? fullMatch;
  });

  result = result.replace(RATIO_REGEX, (_m, left: string, right: string) => {
    return `${integerToPersianWords(left)} به ${integerToPersianWords(right)}`;
  });

  result = result.replace(PREFIX_CURRENCY_REGEX, (_m, symbol: string, amount: string) => {
    const unit = CURRENCY_SYMBOL_NAMES[symbol] ?? "";
    const words = decimalToPersianWords(amount);
    return unit ? `${words} ${unit}` : words;
  });

  result = result.replace(SUFFIX_CURRENCY_SYMBOL_REGEX, (_m, amount: string, symbol: string) => {
    const unit = CURRENCY_SYMBOL_NAMES[symbol] ?? "";
    const words = decimalToPersianWords(amount);
    return unit ? `${words} ${unit}` : words;
  });

  result = result.replace(SUFFIX_CURRENCY_CODE_REGEX, (_m, amount: string, code: string) => {
    const unit = CURRENCY_CODE_NAMES[code] ?? code;
    return `${decimalToPersianWords(amount)} ${unit}`;
  });

  result = result.replace(SUFFIX_PERCENT_REGEX, (_m, amount: string) => {
    return `${decimalToPersianWords(amount.replace("/", "."))} درصد`;
  });

  result = result.replace(PREFIX_PERCENT_REGEX, (_m, amount: string) => {
    return `${decimalToPersianWords(amount)} درصد`;
  });

  result = expandUnitsToPersian(result, decimalToPersianWords);

  result = result.replace(FRACTION_REGEX, (fullMatch, numStr: string, denStr: string) => {
    return (
      formatFractionToPersian(Number(toAsciiDigits(numStr)), Number(toAsciiDigits(denStr))) ??
      fullMatch
    );
  });

  result = result.replace(ENGLISH_ORDINAL_REGEX, (fullMatch, numStr: string) => {
    const value = Number(numStr);
    return value > 0 && value <= 999 ? ordinalToPersianWords(value) : fullMatch;
  });

  result = result.replace(DECIMAL_REGEX, (_m, num: string) => decimalToPersianWords(num));
  result = result.replace(THOUSANDS_INT_REGEX, (_m, num: string) => integerToPersianWords(num));
  result = result.replace(PLAIN_INT_REGEX, (_m, num: string) => integerToPersianWords(num));

  return result;
}
