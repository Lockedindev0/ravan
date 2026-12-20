/**
 * Deterministic Persian ZWNJ (U+200C) enforcement for prefixes, suffixes,
 * silent-heh enclitics, and high-frequency compound words.
 */

const ZWNJ = "\u200C";

// Persian letter range (also includes Arabic kaf/yeh so raw-text quality checks capture full words)
const FA_CHAR = "[\u0621-\u0628\u062A-\u063A\u0641-\u0648\u0649-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC\u06C0]";
const FA_WORD_CHAR = "[\u0621-\u0628\u062A-\u063A\u0641-\u0648\u0649-\u064A\u064E-\u0655\u067E\u0686\u0698\u06A9\u06AF\u06CC\u06C0]";
const BOUNDARY_START = "(?<=^|[^\\u0600-\\u06FF\\u200C])";
const BOUNDARY_END = "(?=$|[^\\u0600-\\u06FF\\u200C])";

// Non-verb particles that must never be fused to a standalone preceding prefix token
const MI_NON_VERBS = new Set([
  "از",
  "به",
  "با",
  "در",
  "تا",
  "را",
  "که",
  "اگر",
  "اما",
  "ولی",
  "یا",
  "هم",
  "نه",
  "چون",
  "چرا",
  "برای",
  "روی",
  "زیر",
  "پیش",
  "پس",
  "این",
  "آن",
  "است",
  "هست",
  "نیست",
]);

// High-frequency unambiguous verb stems for fixing fused prefixes without ZWNJ
const FUSED_MI_VERB_STEMS = [
  "شود", "شوند", "شوم", "شوی", "شویم", "شوید", "شد", "شدند", "شدم", "شدی", "شدیم", "شدید", "شه", "شن",
  "کند", "کنند", "کنم", "کنی", "کنیم", "کنید", "کرد", "کردند", "کردم", "کردی", "کردیم", "کردید", "کنه", "کنن",
  "تواند", "توانند", "توانم", "توانی", "توانیم", "توانید", "توانست", "توانستند", "توانستم", "توان",
  "تونه", "تونم", "تونی", "تونیم", "تونید", "تونن",
  "خواهد", "خواهند", "خواهم", "خواهی", "خواهیم", "خواهید", "خواست", "خواستند", "خواستم",
  "خوام", "خواد", "خوای", "خوایم", "خواین", "خوان",
  "دهد", "دهند", "دهم", "دهی", "دهیم", "دهید", "داد", "دادند", "دادم", "داده", "ده",
  "گوید", "گویند", "گویم", "گویی", "گوییم", "گویید", "گفت", "گفتند", "گفتم", "گم", "گه",
  "داند", "دانند", "دانم", "دانیم", "دانید", "دانست", "دانستند", "دانستم", "دونم", "دونه", "دونی", "دونیم", "دونید", "دونن",
  "رود", "روند", "روم", "روی", "رویم", "روید", "رفت", "رفتند", "رفتم", "ره",
  "آید", "آیند", "آیم", "آیی", "آییم", "آیید", "آمد", "آمدند", "آمدم",
  "گیرد", "گیرند", "گیرم", "گیری", "گیریم", "گیرید", "گرفت", "گرفتند", "گرفتم",
  "بیند", "بینند", "بینم", "بینی", "بینیم", "بینید", "دید", "دیدند", "دیدم",
  "رسد", "رسند", "رسم", "رسی", "رسیم", "رسید", "رسیدند", "رسیدم",
  "گذارد", "گذارند", "گذارم", "گذاشت", "گذاشتند", "گذرد", "گذرند", "گذشت", "گذشتند",
  "زند", "زنند", "زنم", "زنی", "زنیم", "زنید", "زد", "زدند", "زدم",
  "برد", "برند", "برم", "بری", "بریم", "برید", "بردند", "بردم",
  "یابد", "یابند", "یابم", "یافت", "یافتند",
  "سازد", "سازند", "سازم", "ساخت", "ساختند",
  "نماید", "نمایند", "نمایم", "نمود", "نمودند",
  "گردد", "گردند", "گردم", "گشت", "گشتند",
  "باشد", "باشند", "باشم", "باشی", "باشیم", "باشید",
  "ماند", "مانند", "مانم", "ماندند",
  "خواند", "خوانند", "خوانم", "خواندند",
  "نویسد", "نویسند", "نویسم", "نوشت", "نوشتند",
  "فهمد", "فهمند", "فهمم", "فهمید", "فهمیدند",
  "خورد", "خورند", "خورم", "خوردند",
  "پردازد", "پردازند", "پرداخت", "پرداختند",
  "شمارد", "شمارند", "شمرد", "شمردند",
  "پذیرد", "پذیرند", "پذیرفت", "پذیرفتند",
  "فرستد", "فرستند", "فرستاد", "فرستادند",
  "شناسد", "شناسند", "شناخت", "شناختند",
  "فروشد", "فروشند", "فروخت", "فروختند",
  "خرد", "خرند", "خرید", "خریدند",
  "دارد", "دارند", "دارم", "داری", "داریم", "دارید", "داشت", "داشتند",
];

// Words that must not be attached to the comparative suffix when separated by space
const TAR_EXCLUDED_STEMS = new Set([
  "از",
  "با",
  "در",
  "تا",
  "یا",
  "که",
  "را",
  "بر",
  "هم",
  "چه",
  "هر",
  "یک",
  "دو",
  "سه",
  "نه",
  "به",
]);

// Short heh-ending particles that must never fuse with enclitic suffixes
const SILENT_HEH_EXCLUDED = new Set([
  "به",
  "که",
  "چه",
  "نه",
  "ده",
  "سه",
  "مه",
  "زه",
  "ره",
]);

// Standalone tokens that must not fuse with the privative prefix "bi"
const BI_EXCLUDED_NEXT = new Set([
  "آنکه",
  "اینکه",
  "آن",
  "این",
  "من",
  "تو",
  "او",
  "ما",
  "شما",
  "ایشان",
  "آنها",
  "آن\u200Cها",
  "هیچ",
  "هر",
  "یک",
  "دو",
  "سه",
  "که",
  "و",
  "از",
  "به",
  "با",
  "در",
]);

// Curated dictionary of common Persian compound pairs: [firstPart, secondPart]
export const COMPOUND_WORD_PAIRS: ReadonlyArray<readonly [string, string]> = [
  // Adverbial and prepositional compounds with "beh"
  ["به", "روز"],
  ["به", "روزرسانی"],
  ["به", "موقع"],
  ["به", "ویژه"],
  ["به", "طور"],
  ["به", "صورت"],
  ["به", "ندرت"],
  ["به", "تازگی"],
  ["به", "زودی"],
  ["به", "راحتی"],
  ["به", "سادگی"],
  ["به", "سرعت"],
  ["به", "شدت"],
  ["به", "خوبی"],
  ["به", "درستی"],
  ["به", "دقت"],
  ["به", "عنوان"],
  ["به", "علاوه"],
  ["به", "وضوح"],
  ["به", "صرفه"],
  ["به", "کارگیری"],
  ["به", "همراه"],
  ["به", "دلیل"],
  ["به", "رغم"],
  ["به", "جای"],
  // "ham" compounds
  ["هم", "زمان"],
  ["هم", "اکنون"],
  ["هم", "راستا"],
  ["هم", "اندیشی"],
  ["هم", "وطن"],
  ["هم", "فکری"],
  ["هم", "سطح"],
  ["هم", "تراز"],
  ["هم", "معنی"],
  ["هم", "نام"],
  ["هم", "سفر"],
  ["هم", "کلاسی"],
  ["هم", "خانه"],
  ["هم", "گام"],
  ["هم", "مسیر"],
  ["هم", "نظر"],
  ["هم", "صدا"],
  // "hich" compounds
  ["هیچ", "کس"],
  ["هیچ", "وقت"],
  ["هیچ", "گاه"],
  ["هیچ", "کدام"],
  ["هیچ", "یک"],
  ["هیچ", "چیز"],
  ["هیچ", "جا"],
  ["هیچ", "گونه"],
  // Demonstrative compounds
  ["این", "گونه"],
  ["آن", "گونه"],
  ["این", "طور"],
  ["آن", "طور"],
  ["این", "قدر"],
  ["آن", "قدر"],
  ["همین", "طور"],
  ["همان", "طور"],
  ["همین", "جا"],
  ["همان", "جا"],
  ["همین", "قدر"],
  ["همین", "جوری"],
  ["اون", "جوری"],
  // Productive verbal-noun and technical compounds
  ["سرمایه", "گذاری"],
  ["سرمایه", "گذار"],
  ["تأثیر", "گذاری"],
  ["تأثیر", "گذار"],
  ["تاثیر", "گذاری"],
  ["تاثیر", "گذار"],
  ["قانون", "گذاری"],
  ["قانون", "گذار"],
  ["نام", "گذاری"],
  ["برنامه", "ریزی"],
  ["برنامه", "نویسی"],
  ["برنامه", "نویس"],
  ["تصمیم", "گیری"],
  ["جمع", "بندی"],
  ["دسته", "بندی"],
  ["رتبه", "بندی"],
  ["زمان", "بندی"],
  ["صفحه", "بندی"],
  ["نسخه", "بندی"],
  ["بسته", "بندی"],
  ["مقیاس", "پذیری"],
  ["مقیاس", "پذیر"],
  ["انعطاف", "پذیری"],
  ["انعطاف", "پذیر"],
  ["مسئولیت", "پذیر"],
  ["مسئولیت", "پذیری"],
  ["پایگاه", "داده"],
  ["وب", "سایت"],
  ["وب", "لاگ"],
  ["نیم", "فاصله"],
  ["پیش", "فرض"],
  ["پیش", "نیاز"],
  ["پیش", "نمایش"],
  ["پیش", "نویس"],
  ["پیش", "گام"],
  ["پیش", "بینی"],
  ["پس", "زمینه"],
  ["پس", "انداز"],
  ["راه", "اندازی"],
  ["راه", "حل"],
  ["راه", "کار"],
  ["چشم", "انداز"],
  ["چشم", "گیر"],
  ["درون", "سازمانی"],
  ["برون", "سپاری"],
  ["چند", "رسانه\u200Cای"],
  ["دو", "مرحله\u200Cای"],
  ["سه", "بعدی"],
  ["فوق", "العاده"],
  ["بین", "المللی"],
  ["خوش", "بینی"],
  ["خوش", "بین"],
  ["خوش", "حال"],
  ["خوش", "ساخت"],
  ["سوء", "تفاهم"],
  ["سوء", "استفاده"],
  ["سوء", "ظن"],
  ["دانش", "آموز"],
  ["پایان", "نامه"],
  ["کتاب", "خانه"],
  ["گفت", "وگو"],
  ["جست", "وجو"],
  ["شست", "وشو"],
  ["رفت", "وآمد"],
  ["نقل", "قول"],
  ["تازه", "کار"],
  ["تازه", "وارد"],
  ["ساده", "سازی"],
  ["بهینه", "سازی"],
  ["شخصی", "سازی"],
  ["بومی", "سازی"],
  ["خودکار", "سازی"],
  ["استاندارد", "سازی"],
  ["مستند", "سازی"],
  ["پیاده", "سازی"],
  ["مدل", "سازی"],
  ["شبیه", "سازی"],
  ["پاک", "سازی"],
  ["نتیجه", "گیری"],
  ["بهره", "وری"],
  ["بهره", "برداری"],
  ["پاسخ", "گویی"],
  ["پاسخ", "گو"],
  ["عیب", "یابی"],
  ["خطا", "یابی"],
  ["راست", "چین"],
  ["چپ", "چین"],
  ["همه", "جانبه"],
  ["همه", "گیر"],
  ["همه", "پرسی"],
  ["تک", "تک"],
  ["گام", "به\u200Cگام"],
  ["مرحله", "به\u200Cمرحله"],
  ["روز", "به\u200Cروز"],
  ["لحظه", "به\u200Cلحظه"],
];

const SPACED_MI_REGEX = new RegExp(
  `${BOUNDARY_START}(ن?می)[ \\t]+(${FA_WORD_CHAR}{2,})${BOUNDARY_END}`,
  "g",
);

const FUSED_MI_REGEX = new RegExp(
  `${BOUNDARY_START}(ن?می)(${FUSED_MI_VERB_STEMS.join("|")})${BOUNDARY_END}`,
  "g",
);

const PLURAL_HA_REGEX = new RegExp(
  `(${FA_WORD_CHAR}{2,})[ \\t]+(ها(?:ی|یی|یم|یت|یش|یمان|یتان|یشان|م|ت|ش|مون|تون|شون)?)${BOUNDARY_END}`,
  "g",
);

const COMPARATIVE_TAR_REGEX = new RegExp(
  `${BOUNDARY_START}(${FA_WORD_CHAR}{2,})[ \\t]+(تر(?:ی|ین|ها|های|ین\u200Cها)?)${BOUNDARY_END}`,
  "g",
);

const SILENT_HEH_ENCLITIC_REGEX = new RegExp(
  `${BOUNDARY_START}(${FA_WORD_CHAR}+ه)[ \\t]+(ام|ای|اش|ایم|اید|اند)${BOUNDARY_END}`,
  "g",
);

const BI_PREFIX_REGEX = new RegExp(
  `${BOUNDARY_START}(بی)[ \\t]+(${FA_CHAR}${FA_WORD_CHAR}+)${BOUNDARY_END}`,
  "g",
);

const COMPOUND_REGEXES: ReadonlyArray<readonly [RegExp, string]> = COMPOUND_WORD_PAIRS.map(
  ([first, second]) => [
    new RegExp(`${BOUNDARY_START}(${first})[ \\t]+(${second})`, "g"),
    `$1${ZWNJ}$2`,
  ],
);

// Fix multi-part "X به X" reduplications written with spaces
const BE_REDUPLICATION_REGEX = new RegExp(
  `${BOUNDARY_START}(گام|مرحله|روز|لحظه|کلمه|تک|رو)[ \\t]+به[ \\t]+\\1${BOUNDARY_END}`,
  "g",
);

// Fix "گفت و گو", "جست و جو", "شست و شو", "رفت و آمد" written with two spaces
const VAV_COMPOUND_REGEX = new RegExp(
  `${BOUNDARY_START}(گفت|جست|شست|رفت)[ \\t]+و[ \\t]+(گو|جو|شو|آمد)${BOUNDARY_END}`,
  "g",
);

export function normalizeZwnj(text: string): string {
  let result = text;

  // 1. Fix ZWNJ broken across newlines (e.g. "mi\u200C\nshavad")
  result = result.replace(/\u200C\n+/g, ZWNJ);

  // 2. Multi-token reduplication and vav compounds first
  result = result.replace(BE_REDUPLICATION_REGEX, (_m, word: string) => {
    return `${word}${ZWNJ}به${ZWNJ}${word}`;
  });
  result = result.replace(VAV_COMPOUND_REGEX, (_m, first: string, second: string) => {
    return `${first}${ZWNJ}و${second}`;
  });

  // 3. Curated compound words
  for (const [pattern, replacement] of COMPOUND_REGEXES) {
    result = result.replace(pattern, replacement);
  }

  // 4. Privative prefix "bi"
  result = result.replace(BI_PREFIX_REGEX, (fullMatch, prefix: string, nextWord: string) => {
    if (BI_EXCLUDED_NEXT.has(nextWord)) {
      return fullMatch;
    }
    return `${prefix}${ZWNJ}${nextWord}`;
  });

  // 5. Imperfective verb prefixes ("mi", "nemi") separated by space
  result = result.replace(SPACED_MI_REGEX, (fullMatch, prefix: string, stem: string) => {
    if (MI_NON_VERBS.has(stem)) {
      return fullMatch;
    }
    return `${prefix}${ZWNJ}${stem}`;
  });

  // 6. Imperfective verb prefixes fused without ZWNJ (curated unambiguous stems)
  result = result.replace(FUSED_MI_REGEX, `$1${ZWNJ}$2`);

  // 7. Silent-heh enclitics (am, i, ash, im, id, and)
  result = result.replace(
    SILENT_HEH_ENCLITIC_REGEX,
    (fullMatch, stem: string, enclitic: string) => {
      if (SILENT_HEH_EXCLUDED.has(stem)) {
        return fullMatch;
      }
      return `${stem}${ZWNJ}${enclitic}`;
    },
  );

  // 8. Plural suffix "ha" and its inflected forms
  result = result.replace(PLURAL_HA_REGEX, (fullMatch, stem: string, suffix: string) => {
    if (stem === "به" || stem === "که" || stem === "از" || stem === "در" || stem === "با") {
      return fullMatch;
    }
    return `${stem}${ZWNJ}${suffix}`;
  });

  // 9. Comparative and superlative suffixes ("tar", "tarin")
  result = result.replace(COMPARATIVE_TAR_REGEX, (fullMatch, stem: string, suffix: string) => {
    if (TAR_EXCLUDED_STEMS.has(stem)) {
      return fullMatch;
    }
    return `${stem}${ZWNJ}${suffix}`;
  });

  // 10. Clean up any accidental double ZWNJ
  result = result.replace(/\u200C{2,}/g, ZWNJ);

  return result;
}

export {
  SPACED_MI_REGEX,
  FUSED_MI_REGEX,
  PLURAL_HA_REGEX,
  COMPARATIVE_TAR_REGEX,
  SILENT_HEH_ENCLITIC_REGEX,
  MI_NON_VERBS,
  TAR_EXCLUDED_STEMS,
  SILENT_HEH_EXCLUDED,
};
