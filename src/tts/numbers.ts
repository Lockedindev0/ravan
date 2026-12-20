/**
 * Pure TypeScript converter that transforms Persian/English integers, decimals,
 * percentages, currencies, times, and Jalali/Gregorian slash dates into natural
 * spoken Persian words for TTS voiceovers.
 */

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

  // Strip leading zeros while keeping single "0"
  raw = raw.replace(/^0+(?=\d)/, "");
  if (raw === "0") {
    return "صفر";
  }

  // Fall back to digit-by-digit speech for extremely long numbers (>18 digits, e.g. card/IDs)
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
      // Natural Persian reads 1000 as "hezar" rather than "yek hezar"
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

  // If fractional part has leading zeros (e.g. 12.05), read leading zeros explicitly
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

  // Add Ezafe kasra on month name so TTS engines connect month and year smoothly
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

// 1. Slash or hyphen dates: YYYY/MM/DD or YYYY-MM-DD
const YMD_DATE_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])(${DIGIT_CLASS}{4})[/-](${DIGIT_CLASS}{1,2})[/-](${DIGIT_CLASS}{1,2})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);

// 2. Reverse slash dates: DD/MM/YYYY
const DMY_DATE_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])(${DIGIT_CLASS}{1,2})/(${DIGIT_CLASS}{1,2})/(${DIGIT_CLASS}{4})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);

// 3. 24/7 idiom
const TWENTY_FOUR_SEVEN_REGEX =
  /(?<![A-Za-z0-9\u06F0-\u06F9\u0660-\u0669])(?:24\/7|۲۴\/۷)(?![A-Za-z0-9\u06F0-\u06F9\u0660-\u0669])/g;

// 4. Clock times: HH:MM
const TIME_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669:])(${DIGIT_CLASS}{1,2}):(${DIGIT_CLASS}{2})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669:])`,
  "g",
);

// 5. Prefix currency: $50, €12.5, £1,200
const PREFIX_CURRENCY_REGEX = new RegExp(
  `([$€£¥])[ \\t]*(${NUM_WITH_SEP})(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);

// 6. Suffix currency symbol: 50$, ۵۰€
const SUFFIX_CURRENCY_SYMBOL_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])(${NUM_WITH_SEP})[ \\t]*([$€£¥])`,
  "g",
);

// 7. Suffix currency ISO code: 50 USD, 120 EUR
const SUFFIX_CURRENCY_CODE_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])(${NUM_WITH_SEP})[ \\t]+(USD|EUR|GBP|AED|CAD|AUD|IRR|IRT)\\b`,
  "g",
);

// 8. Percentages: 15%, ۱۵٪, 12.5%, 12/5%, or leading %15
const SUFFIX_PERCENT_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])(${DIGIT_CLASS}+(?:[\\.٫/]${DIGIT_CLASS}+)?)[ \\t]*[%٪]`,
  "g",
);
const PREFIX_PERCENT_REGEX = new RegExp(
  `[%٪][ \\t]*(${DIGIT_CLASS}+(?:[\\.٫]${DIGIT_CLASS}+)?)(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);

// 9. Decimals: 3.5, ۳.۵, ۳٫۵
const DECIMAL_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])([+-]?${DIGIT_CLASS}+[\\.٫]${DIGIT_CLASS}+)(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669\\.٫])`,
  "g",
);

// 10. Thousands-separated integers: 1,200 or ۱٬۵۰۰٬۰۰۰
const THOUSANDS_INT_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])([+-]?${DIGIT_CLASS}{1,3}(?:[,٬]${DIGIT_CLASS}{3})+)(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);

// 11. Standalone integers
const PLAIN_INT_REGEX = new RegExp(
  `(?<![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])([+-]?${DIGIT_CLASS}+)(?![A-Za-z0-9\\u06F0-\\u06F9\\u0660-\\u0669])`,
  "g",
);

/**
 * Expands dates, times, currencies, percentages, decimals, and integers into
 * natural spoken Persian words.
 */
export function expandNumbersToPersian(text: string): string {
  let result = text;

  // 1. YYYY/MM/DD and YYYY-MM-DD dates
  result = result.replace(YMD_DATE_REGEX, (fullMatch, y: string, m: string, d: string) => {
    const formatted = formatDateToPersian(
      Number(toAsciiDigits(y)),
      Number(toAsciiDigits(m)),
      Number(toAsciiDigits(d)),
    );
    return formatted ?? fullMatch;
  });

  // 2. DD/MM/YYYY dates
  result = result.replace(DMY_DATE_REGEX, (fullMatch, d: string, m: string, y: string) => {
    const formatted = formatDateToPersian(
      Number(toAsciiDigits(y)),
      Number(toAsciiDigits(m)),
      Number(toAsciiDigits(d)),
    );
    return formatted ?? fullMatch;
  });

  // 3. 24/7 idiom
  result = result.replace(TWENTY_FOUR_SEVEN_REGEX, "بیست و چهار ساعته");

  // 4. Clock times
  result = result.replace(TIME_REGEX, (fullMatch, h: string, m: string) => {
    const formatted = formatTimeToPersian(Number(toAsciiDigits(h)), Number(toAsciiDigits(m)));
    return formatted ?? fullMatch;
  });

  // 5. Currencies
  result = result.replace(PREFIX_CURRENCY_REGEX, (_match, symbol: string, amount: string) => {
    const unit = CURRENCY_SYMBOL_NAMES[symbol] ?? "";
    const words = decimalToPersianWords(amount);
    return unit ? `${words} ${unit}` : words;
  });

  result = result.replace(SUFFIX_CURRENCY_SYMBOL_REGEX, (_match, amount: string, symbol: string) => {
    const unit = CURRENCY_SYMBOL_NAMES[symbol] ?? "";
    const words = decimalToPersianWords(amount);
    return unit ? `${words} ${unit}` : words;
  });

  result = result.replace(SUFFIX_CURRENCY_CODE_REGEX, (_match, amount: string, code: string) => {
    const unit = CURRENCY_CODE_NAMES[code] ?? code;
    return `${decimalToPersianWords(amount)} ${unit}`;
  });

  // 6. Percentages
  result = result.replace(SUFFIX_PERCENT_REGEX, (_match, amount: string) => {
    const normalized = amount.replace("/", ".");
    return `${decimalToPersianWords(normalized)} درصد`;
  });

  result = result.replace(PREFIX_PERCENT_REGEX, (_match, amount: string) => {
    return `${decimalToPersianWords(amount)} درصد`;
  });

  // 7. Decimals
  result = result.replace(DECIMAL_REGEX, (_match, num: string) => {
    return decimalToPersianWords(num);
  });

  // 8. Thousands-separated integers
  result = result.replace(THOUSANDS_INT_REGEX, (_match, num: string) => {
    return integerToPersianWords(num);
  });

  // 9. Plain integers
  result = result.replace(PLAIN_INT_REGEX, (_match, num: string) => {
    return integerToPersianWords(num);
  });

  return result;
}
