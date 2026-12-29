// Generated from src/verify/ by `npm run sync:verify-core`. Do not edit by hand.
/**
 * Deterministic Persian normalization for Ravan Verify.
 *
 * Verify compares the intended narration text with what an ASR engine heard.
 * The two sides spell the same spoken words differently (digits vs number
 * words, ZWNJ vs space, Arabic vs Persian letters, diacritics, colloquial
 * vs formal forms, Latin brands vs transliteration). This module folds both
 * sides into one canonical token stream so the diff in compare.ts only sees
 * real spoken differences. Weak normalization here is the main source of
 * false alarms, so every rule is explicit and unit-tested.
 */
/** Brand / acronym aliases: every spelling folds to one canonical brand token. */
const BRAND_ALIASES = [
    ["chatgpt", ["chatgpt", "چتجیپیتی", "چت جی پی تی", "چت جیپیتی", "چتجی پیتی"]],
    ["openai", ["openai", "اوپنایآی", "اوپن ای آی"]],
    ["api", ["api", "ایپیآی", "ای پی آی", "ایپی آی", "ای پیآی"]],
    ["ai", ["ai", "ایآی", "ای آی"]],
    ["llm", ["llm", "الالام", "ال ال ام"]],
    ["tts", ["tts", "تیتیاس", "تی تی اس"]],
    ["gpu", ["gpu", "جیپییو", "جی پی یو"]],
    ["ui", ["ui", "یوآی"]],
    ["ux", ["ux", "یوایکس"]],
    ["gemini", ["gemini", "جمینای", "جمنای"]],
    ["claude", ["claude", "کلود", "کلاود"]],
    ["github", ["github", "گیتهاب", "گیت هاب"]],
    ["youtube", ["youtube", "یوتیوب"]],
    ["instagram", ["instagram", "اینستاگرام"]],
    ["telegram", ["telegram", "تلگرام"]],
    ["whatsapp", ["whatsapp", "واتساپ", "واتس اپ"]],
    ["google", ["google", "گوگل"]],
    ["iphone", ["iphone", "آیفون"]],
    ["docker", ["docker", "داکر"]],
    ["elevenlabs", ["elevenlabs", "الونلبز", "الون لبز"]],
];
const BRAND_SINGLE = new Map();
const BRAND_MULTI = [];
for (const [canonical, aliases] of BRAND_ALIASES) {
    for (const alias of aliases) {
        const parts = alias.split(" ");
        if (parts.length === 1) {
            BRAND_SINGLE.set(alias, canonical);
        }
        else {
            BRAND_MULTI.push({ parts, canonical });
        }
    }
}
BRAND_MULTI.sort((a, b) => b.parts.length - a.parts.length);
/** Colloquial / spelling variants folded to one form (both sides). */
const WORD_VARIANTS = {
    "رو": "را",
    "میشه": "میشود",
    "نمیشه": "نمیشود",
    "هست": "است",
    "دیگه": "دیگر",
    "یه": "یک",
    "اون": "آن",
    "اینا": "اینها",
    "اونا": "آنها",
    "چیه": "چیست",
    "ارجا": "ارجاع",
    "میدی": "میدهی",
    "میکنن": "میکنند",
    "میدن": "میدهند",
    "میگن": "میگویند",
    "میخوان": "میخواهند",
    "میخواند": "میخواهند",
    "بشه": "بشود",
    "نشه": "نشود",
    "کنه": "کند",
    "داره": "دارد",
    "نداره": "ندارد",
    "میاد": "میآید",
    "میخوام": "میخواهم",
    "میخوای": "میخواهی",
    "میخواد": "میخواهد",
    "اصلن": "اصلاً",
    "حتمن": "حتماً",
    "واقعن": "واقعاً",
    "تقریبن": "تقریباً",
};
/** Money / measure units whose mismatch is a hard flag. */
export const VERIFY_UNIT_TOKENS = new Set([
    "%",
    "درصد",
    "دلار",
    "تومان",
    "ریال",
    "یورو",
    "پوند",
    "بیتکوین",
    "تتر",
]);
const MONTHS = [
    "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
    "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
];
const ONES = {
    "صفر": 0, "یک": 1, "دو": 2, "سه": 3, "چهار": 4, "پنج": 5,
    "شش": 6, "هفت": 7, "هشت": 8, "نه": 9, "ده": 10,
    "یازده": 11, "دوازده": 12, "سیزده": 13, "چهارده": 14, "پانزده": 15,
    "شانزده": 16, "هفده": 17, "هجده": 18, "نوزده": 19,
    "بیست": 20, "سی": 30, "چهل": 40, "پنجاه": 50, "شصت": 60,
    "هفتاد": 70, "هشتاد": 80, "نود": 90,
    "صد": 100, "یکصد": 100, "دویست": 200, "سیصد": 300, "چهارصد": 400,
    "پانصد": 500, "ششصد": 600, "هفتصد": 700, "هشتصد": 800, "نهصد": 900,
};
const SCALES = {
    "هزار": 1_000,
    "میلیون": 1_000_000,
    "میلیارد": 1_000_000_000,
};
const ORDINALS = {
    "اول": 1, "یکم": 1, "دوم": 2, "سوم": 3, "چهارم": 4, "پنجم": 5,
    "ششم": 6, "هفتم": 7, "هشتم": 8, "نهم": 9, "دهم": 10,
    "یازدهم": 11, "دوازدهم": 12, "سیزدهم": 13, "چهاردهم": 14, "پانزدهم": 15,
    "شانزدهم": 16, "هفدهم": 17, "هجدهم": 18, "نوزدهم": 19, "بیستم": 20,
    "سیام": 30, "چهلم": 40, "پنجاهم": 50, "شصتم": 60, "هفتادم": 70,
    "هشتادم": 80, "نودم": 90, "صدم": 100, "هزارم": 1000,
};
function isNumberWord(token) {
    return token in ONES || token in SCALES || token in ORDINALS;
}
/** Split concatenated number compounds like هشتادوپنج / بیستوچهار into parts. */
function splitNumberCompound(token) {
    if (isNumberWord(token) || !token.includes("و"))
        return [token];
    const parts = token.split("و").filter((p) => p.length > 0);
    if (parts.length >= 2 && parts.every((p) => isNumberWord(p))) {
        const out = [];
        parts.forEach((p, i) => {
            if (i > 0)
                out.push("و");
            out.push(p);
        });
        return out;
    }
    return [token];
}
/**
 * Parse a Persian number-word sequence starting at `start`.
 * Returns [value, nextIndex] or null when tokens[start] is not a number word.
 * Components must descend in magnitude across `و` (بیست و نهم = 29), so
 * چهارده و سی (a spoken time) stays two numbers instead of becoming 44.
 */
function parseNumberWords(tokens, start) {
    let total = 0;
    let current = 0;
    let lastComponent = Number.POSITIVE_INFINITY;
    let i = start;
    let consumed = false;
    while (i < tokens.length) {
        const token = tokens[i] ?? "";
        if (token === "و") {
            const next = tokens[i + 1] ?? "";
            const nextValue = ONES[next] ?? ORDINALS[next] ?? SCALES[next];
            if (consumed && nextValue !== undefined && nextValue < lastComponent) {
                i += 1;
                continue;
            }
            // ساعت دو و نیم / دو و ربع — fractional tail of a spoken time or amount.
            if (consumed && (next === "نیم" || next === "ربع")) {
                current += next === "نیم" ? 0.5 : 0.25;
                i += 2;
                break;
            }
            break;
        }
        const scale = SCALES[token];
        if (scale !== undefined) {
            if (scale >= lastComponent && consumed)
                break;
            current = (current === 0 ? 1 : current) * scale;
            total += current;
            current = 0;
            lastComponent = scale;
            consumed = true;
            i += 1;
            continue;
        }
        const value = ONES[token] ?? ORDINALS[token];
        if (value === undefined)
            break;
        if (consumed && value >= lastComponent)
            break;
        current += value;
        lastComponent = value;
        consumed = true;
        i += 1;
    }
    if (!consumed)
        return null;
    // Decimal tail: سه ممیز پنج -> 3.5 ; دوازده ممیز صفر پنج -> 12.05
    if ((tokens[i] ?? "") === "ممیز") {
        let frac = "";
        let j = i + 1;
        while (j < tokens.length) {
            const digitWord = ONES[tokens[j] ?? ""];
            if (digitWord === undefined || digitWord > 9)
                break;
            frac += String(digitWord);
            j += 1;
        }
        if (frac.length > 0) {
            return [total + current + Number(`0.${frac}`), j];
        }
    }
    return [total + current, i];
}
function formatNumber(value) {
    return `#${Number.isInteger(value) ? String(value) : String(Math.round(value * 1000) / 1000)}`;
}
/** Character-level folding shared by both sides before tokenization. */
export function foldVerifyCharacters(input) {
    let text = input.normalize("NFC");
    text = text
        .replace(/[يىێې]/g, "ی")
        .replace(/[كڪګڬڭ]/g, "ک")
        .replace(/[ةۀھ]/g, "ه")
        .replace(/ؤ/g, "و")
        .replace(/ئ/g, "ی")
        .replace(/ٱ/g, "ا")
        .replace(/هٔ/g, "ه")
        .replace(/ه‌ی/g, "ه")
        .replace(/[\u064B-\u065F\u0670]/g, "") // diacritics + superscript alef
        .replace(/\u0640+/g, "") // tatweel / kashida
        .replace(/[\u200D\u200E\u200F\uFEFF]/g, "") // ZWJ / bidi marks / BOM
        .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
        .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
        .replace(/٪/g, " % ")
        .replace(/%/g, " % ")
        .replace(/\$\s*([0-9][0-9,]*(?:\.[0-9]+)?)/g, " $1 دلار ")
        .replace(/([0-9][0-9,]*(?:\.[0-9]+)?)\s*\$/g, " $1 دلار ");
    return text;
}
/** Raw whitespace tokens after character folding and punctuation removal. */
function rawTokens(input) {
    let text = foldVerifyCharacters(input);
    // ISO-like Persian date 1405/09/29 -> 29 آذر 1405 (spoken order)
    text = text.replace(/\b(1[34][0-9]{2})[/-]([0-9]{1,2})[/-]([0-9]{1,2})\b/g, (_m, y, mo, d) => {
        const month = MONTHS[Number(mo) - 1] ?? mo;
        return ` ${Number(d)} ${month} ${y} `;
    });
    // Join می/نمی prefixes and common suffixes across spaces so ZWNJ, space,
    // and joined spellings converge (می‌شود / می شود / میشود).
    text = text
        .replace(/(^|\s)(نمی|می)\s+/g, "$1$2")
        .replace(/\s+(ها|های|هایی|ام|ات|اش|ای|تر|ترین|شده|شوند|شود)(?=\s|$)/g, "$1");
    text = text.replace(/\u200C/g, ""); // drop ZWNJ entirely after joining
    text = text.replace(/([0-9])\.([0-9])/g, "$1\u0001$2"); // protect decimal point
    text = text.replace(/[.,،؛;:!?؟«»"'“”‘’()[\]{}<>|/\\@#^&*_+=~`…—–-]/g, " ");
    return text
        .split(/\s+/)
        .map((t) => t.trim().replace(/\u0001/g, "."))
        .filter((t) => t.length > 0)
        .flatMap(splitNumberCompound);
}
/**
 * Fold text into the canonical Verify token stream.
 * Examples: «پانزده درصد» and «۱۵٪» both -> [#15, %];
 * «چَت‌جی‌پی‌تی» and «ChatGPT» both -> [brand:chatgpt].
 */
export function normalizeForVerify(input) {
    const raw = rawTokens(input).map((t) => WORD_VARIANTS[t] ?? t);
    const out = [];
    let i = 0;
    while (i < raw.length) {
        const token = raw[i] ?? "";
        // Multi-token brand aliases first (چت جی پی تی, ای پی آی, ...).
        let matchedBrand = false;
        for (const { parts, canonical } of BRAND_MULTI) {
            if (parts.every((p, k) => raw[i + k] === p)) {
                out.push({ norm: `brand:${canonical}`, kind: "brand" });
                i += parts.length;
                matchedBrand = true;
                break;
            }
        }
        if (matchedBrand)
            continue;
        const brand = BRAND_SINGLE.get(token) ?? BRAND_SINGLE.get(token.toLowerCase());
        if (brand !== undefined) {
            out.push({ norm: `brand:${brand}`, kind: "brand" });
            i += 1;
            continue;
        }
        // Digit tokens (possibly decimal / thousands-separated), optionally
        // followed by و + ordinal unit the way ASR splits ۲۹ into «۲۰ و نهم».
        if (/^[0-9][0-9,]*(?:\.[0-9]+)?$/.test(token)) {
            let value = Number(token.replace(/,/g, ""));
            let next = i + 1;
            if (Number.isInteger(value) &&
                value >= 20 &&
                value % 10 === 0 &&
                (raw[next] ?? "") === "و") {
                const unit = ORDINALS[raw[next + 1] ?? ""];
                if (unit !== undefined && unit < 10) {
                    value += unit;
                    next += 2;
                }
            }
            if ((raw[next] ?? "") === "و" && (raw[next + 1] === "نیم" || raw[next + 1] === "ربع")) {
                value += raw[next + 1] === "نیم" ? 0.5 : 0.25;
                next += 2;
            }
            out.push({ norm: formatNumber(value), kind: "number" });
            i = next;
            continue;
        }
        if (token === "نصف") {
            out.push({ norm: formatNumber(0.5), kind: "number" });
            i += 1;
            continue;
        }
        const parsed = parseNumberWords(raw, i);
        if (parsed !== null) {
            out.push({ norm: formatNumber(parsed[0]), kind: "number" });
            i = parsed[1];
            continue;
        }
        if (VERIFY_UNIT_TOKENS.has(token)) {
            out.push({ norm: token === "درصد" ? "%" : token, kind: "unit" });
            i += 1;
            continue;
        }
        if (/^[a-zA-Z][a-zA-Z0-9.+-]*$/.test(token)) {
            out.push({ norm: token.toLowerCase(), kind: "latin" });
            i += 1;
            continue;
        }
        out.push({ norm: token, kind: "word" });
        i += 1;
    }
    return out;
}
/** Canonical token strings only — handy for tests and debugging. */
export function verifyTokenStrings(input) {
    return normalizeForVerify(input).map((t) => t.norm);
}
