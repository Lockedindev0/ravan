/**
 * Deterministic Persian TTS-readiness quality linter.
 * Flags unexpanded numbers/dates/currencies, raw English words/acronyms,
 * Arabic characters, missing ZWNJ boundaries, visual formatting artifacts,
 * overly long breath-breaking clauses or sentences, excessive diacritization,
 * TTS-unsafe heh-with-hamza (هٔ), and format-specific ElevenLabs tag issues.
 */

import {
  COMPOUND_WORD_PAIRS,
  COMPARATIVE_TAR_REGEX,
  FUSED_MI_REGEX,
  MI_NON_VERBS,
  PLURAL_HA_REGEX,
  SILENT_HEH_ENCLITIC_REGEX,
  SILENT_HEH_EXCLUDED,
  SPACED_MI_REGEX,
  TAR_EXCLUDED_STEMS,
} from "../normalizer/zwnj.js";
import { expandNumbersToPersian } from "./numbers.js";
import { DEFAULT_PHONETIC_GLOSSARY } from "./phonetics.js";
import type {
  TtsCheckFormat,
  TtsCheckOptions,
  TtsQualityIssue,
  TtsQualityReport,
  TtsQualitySummary,
} from "./types.js";

const ZWNJ = "\u200C";
const MAX_CLAUSE_WORDS_WARNING = 16;
const MAX_SENTENCE_WORDS_ERROR = 28;

/**
 * Calibrated surgical diacritic-density threshold (marks per Persian word).
 * - Surgical passages (including homograph-rich sentences like the golden demo
 *   and 5-homograph pro fixtures) measure ~0.10–0.25 marks/word.
 * - Legacy excessive Ezafe-on-every-noun passages measure ~0.45+ marks/word,
 *   and heavily vocalized text measures ~0.65–1.50+ marks/word.
 * Only enforced on texts with at least DIACRITIC_DENSITY_MIN_WORDS Persian words
 * so short homograph-dense sentences are never penalized by density alone.
 */
export const DIACRITIC_DENSITY_THRESHOLD = 0.35;
export const DIACRITIC_DENSITY_MIN_WORDS = 12;
const MAX_OVER_DIACRITIZED_PENALTY = 25;

/**
 * Supported ElevenLabs v3 Audio Tags (lowercase English only).
 */
export const ELEVENLABS_V3_AUDIO_TAGS: ReadonlySet<string> = new Set([
  "pause",
  "excited",
  "whispers",
  "softly",
  "sighs",
]);

const MAX_V3_TAGS_PER_PARAGRAPH = 3;
const MIN_V2_BREAK_SECONDS = 0.3;
const MAX_V2_BREAK_SECONDS = 1.0;

/**
 * Short documented whitelist of well-known English brand and product names
 * permitted in Latin script under ElevenLabs formats (elevenlabs-v3 / elevenlabs-v2),
 * where the multilingual voice pronounces them more naturally than transliteration.
 * Acronyms (API, AI, LLM, UI/UX, TTS, GPU, etc.) are intentionally excluded and
 * must be transliterated in every format.
 */
export const ELEVENLABS_LATIN_BRAND_WHITELIST: ReadonlySet<string> = new Set([
  "chatgpt",
  "openai",
  "google",
  "gemini",
  "claude",
  "anthropic",
  "grok",
  "iphone",
  "ipad",
  "macbook",
  "apple",
  "github",
  "gitlab",
  "docker",
  "python",
  "typescript",
  "javascript",
  "react",
  "cursor",
  "youtube",
  "instagram",
  "telegram",
  "linkedin",
  "tiktok",
  "whatsapp",
  "spotify",
  "netflix",
  "elevenlabs",
  "microsoft",
  "windows",
  "linux",
  "android",
  "meta",
  "figma",
  "notion",
  "slack",
  "discord",
  "stripe",
  "vercel",
  "cloudflare",
]);

const ARABIC_CHAR_REGEX = /[\u064A\u0649\u0643\u0629\u0625\u0671\u0660-\u0669]/g;

// Arabic diacritic marks counted for density (U+064B–U+0652 and U+0670).
// Explicitly excludes U+0654 (hamza above), which is checked separately as heh_hamza.
const ARABIC_DIACRITIC_REGEX = /[\u064B-\u0652\u0670]/g;

// Persian word tokens (used for diacritic-density denominator)
const PERSIAN_WORD_REGEX = /[\u0621-\u06CC\u200C][\u0621-\u06CC\u064B-\u0655\u0670\u200C]*/g;

// Heh with hamza above (decomposed U+0647 U+0654 or precomposed U+06C0)
const HEH_HAMZA_REGEX = /\u0647\u0654|\u06C0/g;

// Unexpanded numeric expressions (dates, percentages, currencies, decimals, standalone digits)
const UNEXPANDED_NUMBER_REGEX =
  /(?:[$€£¥][ \t]*[0-9\u06F0-\u06F9]+(?:[,٬][0-9\u06F0-\u06F9]{3})*(?:[.٫][0-9\u06F0-\u06F9]+)?)|(?:[0-9\u06F0-\u06F9]{4}[/-][0-9\u06F0-\u06F9]{1,2}[/-][0-9\u06F0-\u06F9]{1,2})|(?:[0-9\u06F0-\u06F9]+(?:[.٫/][0-9\u06F0-\u06F9]+)?[ \t]*[%٪$€£¥])|(?:[0-9\u06F0-\u06F9]+(?:[,٬][0-9\u06F0-\u06F9]{3})*(?:[.٫][0-9\u06F0-\u06F9]+)?)/g;

// Latin stem glued directly (or via ZWNJ) to a Persian suffix (e.g., APIها, Dockerش)
const LATIN_PERSIAN_SUFFIX_REGEX = /[A-Za-z][A-Za-z0-9]*(?:\u200C?[\u0621-\u06CC]+)/g;

// Raw Latin tokens/acronyms (excluding URLs already reported as visual artifacts)
const RAW_ENGLISH_REGEX = /\b[A-Za-z][A-Za-z0-9./-]*[A-Za-z0-9]\b|\b[A-Za-z]{2,}\b/g;

// Format tags (bracketed Audio Tags and SSML <break> tags)
const BRACKET_TAG_REGEX = /\[(?:[^[\]\n]|\[[^[\]\n]*\])*\]/g;
const BREAK_TAG_REGEX = /<break\b[^>]*\/?>|<break\b[^\n>]*/gi;
const VALID_V2_BREAK_REGEX = /^<break\s+time="(\d+(?:\.\d+)?)s"\s*\/>$/;

// Visual-only artifacts that break TTS speech flow
const VISUAL_ARTIFACT_PATTERNS: ReadonlyArray<{ pattern: RegExp; message: string }> = [
  {
    pattern: /\b(?:https?|ftp):\/\/[^\s<>()[\]"'«»،؛؟]+|\bwww\.[^\s<>()[\]"'«»،؛؟]+/gi,
    message: "Raw URL detected; strip links before TTS synthesis.",
  },
  {
    pattern: /(?:^|[\s،؛.!?؟])(#[A-Za-z0-9_\u0621-\u06CC\u06F0-\u06F9\u200C-]+)/g,
    message: "Hashtag detected; remove hashtags from spoken voiceover scripts.",
  },
  {
    pattern: /(?:\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/gu,
    message: "Emoji detected; strip emojis from TTS input.",
  },
  {
    pattern: /(?:\*\*|__|~~|```|`|^[ \t]*#{1,6}[ \t]+)/gm,
    message: "Markdown syntax detected; strip visual formatting before narration.",
  },
  {
    pattern: /[()[\]:؛;]/g,
    message: "Visual punctuation (: ; parentheses/brackets) detected; replace with spoken pauses (، or .).",
  },
];

const GLOSSARY_LOWER = new Map<string, string>(
  Object.entries(DEFAULT_PHONETIC_GLOSSARY).map(([k, v]) => [k.toLowerCase(), v]),
);

function buildLineStarts(text: string): number[] {
  const starts: number[] = [0];
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) === 10) {
      starts.push(i + 1);
    }
  }
  return starts;
}

function getLineCol(lineStarts: number[], index: number): { line: number; column: number } {
  let low = 0;
  let high = lineStarts.length - 1;
  while (low <= high) {
    const mid = (low + high) >>> 1;
    const start = lineStarts[mid] ?? 0;
    if (start <= index) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  const lineIndex = Math.max(0, high);
  const lineStart = lineStarts[lineIndex] ?? 0;
  return { line: lineIndex + 1, column: index - lineStart + 1 };
}

function cloneGlobal(regex: RegExp): RegExp {
  const flags = regex.flags.includes("g") ? regex.flags : `${regex.flags}g`;
  return new RegExp(regex.source, flags);
}

function blankRange(chars: string[], start: number, end: number): void {
  for (let i = start; i < end && i < chars.length; i++) {
    if (chars[i] !== "\n") {
      chars[i] = " ";
    }
  }
}

function isAdjacentToEllipsis(text: string, start: number, end: number): boolean {
  const before = text.slice(Math.max(0, start - 6), start);
  const after = text.slice(end, Math.min(text.length, end + 6));
  return /(?:\.{3}|…)[ \t]*$/.test(before) || /^[ \t]*(?:\.{3}|…)/.test(after);
}

/**
 * Runs a deterministic TTS-readiness check on a Persian voiceover script.
 */
export function checkPersianTtsQuality(
  input: string,
  options?: TtsCheckOptions,
): TtsQualityReport {
  const format: TtsCheckFormat = options?.format ?? "plain";
  const lineStarts = buildLineStarts(input);
  const issues: TtsQualityIssue[] = [];

  const pushIssue = (
    category: TtsQualityIssue["category"],
    severity: TtsQualityIssue["severity"],
    message: string,
    match: string,
    index: number,
    suggestion?: string,
  ): void => {
    const { line, column } = getLineCol(lineStarts, index);
    const issue: TtsQualityIssue = {
      category,
      severity,
      message,
      match,
      index,
      line,
      column,
    };
    if (suggestion !== undefined) {
      issue.suggestion = suggestion;
    }
    issues.push(issue);
  };

  // Work on a UTF-16 code-unit aligned buffer so match.index and line/column offsets stay exact
  const chars = input.split("");

  // 0. Format-specific tag validation and stripping (runs BEFORE visual/word/diacritic checks)
  if (format === "plain") {
    for (const match of input.matchAll(cloneGlobal(BREAK_TAG_REGEX))) {
      const raw = match[0];
      const start = match.index ?? 0;
      pushIssue(
        "visual-artifact",
        "warning",
        "SSML <break> tag detected in plain output; remove tags or validate with format \"elevenlabs-v2\".",
        raw,
        start,
      );
      blankRange(chars, start, start + raw.length);
    }
    for (const match of input.matchAll(cloneGlobal(BRACKET_TAG_REGEX))) {
      const raw = match[0];
      const start = match.index ?? 0;
      const inner = raw.slice(1, -1);
      if (ELEVENLABS_V3_AUDIO_TAGS.has(inner)) {
        pushIssue(
          "visual-artifact",
          "warning",
          "Bracketed Audio Tag detected in plain output; remove tags or validate with format \"elevenlabs-v3\".",
          raw,
          start,
        );
        blankRange(chars, start, start + raw.length);
      }
    }
  } else if (format === "elevenlabs-v3") {
    for (const match of input.matchAll(cloneGlobal(BREAK_TAG_REGEX))) {
      const raw = match[0];
      const start = match.index ?? 0;
      pushIssue(
        "format-tag",
        "error",
        "SSML <break> tag is not supported in elevenlabs-v3; use punctuation, ..., or [pause].",
        raw,
        start,
        "[pause]",
      );
      blankRange(chars, start, start + raw.length);
    }

    // Track valid Audio Tags per paragraph (split by blank lines)
    const paragraphStarts: number[] = [0];
    for (const sep of input.matchAll(/\n[ \t]*\n+/g)) {
      paragraphStarts.push((sep.index ?? 0) + sep[0].length);
    }
    const paragraphTagCounts = new Map<number, { count: number; firstIndex: number; firstTag: string }>();
    const findParagraphIdx = (offset: number): number => {
      let idx = 0;
      for (let i = 0; i < paragraphStarts.length; i++) {
        if ((paragraphStarts[i] ?? 0) <= offset) {
          idx = i;
        } else {
          break;
        }
      }
      return idx;
    };

    for (const match of input.matchAll(cloneGlobal(BRACKET_TAG_REGEX))) {
      const raw = match[0];
      const start = match.index ?? 0;
      const inner = raw.slice(1, -1);
      const isValidTag = /^[a-z]+$/.test(inner) && ELEVENLABS_V3_AUDIO_TAGS.has(inner);

      if (isValidTag) {
        const pIdx = findParagraphIdx(start);
        const existing = paragraphTagCounts.get(pIdx);
        if (existing) {
          existing.count += 1;
        } else {
          paragraphTagCounts.set(pIdx, { count: 1, firstIndex: start, firstTag: raw });
        }

        if (inner === "pause" && isAdjacentToEllipsis(input, start, start + raw.length)) {
          pushIssue(
            "format-tag",
            "warning",
            "Do not stack ellipsis (...) with [pause] at the same point.",
            raw,
            start,
            "Keep either ... or [pause], not both.",
          );
        }
      } else {
        pushIssue(
          "format-tag",
          "error",
          `Unknown or malformed ElevenLabs v3 Audio Tag "${raw}". Allowed tags: ${[...ELEVENLABS_V3_AUDIO_TAGS].map((t) => `[${t}]`).join(", ")}.`,
          raw,
          start,
        );
      }

      blankRange(chars, start, start + raw.length);
    }

    // Check for any remaining stray/unclosed square brackets
    const afterBrackets = chars.join("");
    for (const stray of afterBrackets.matchAll(/[[\]]/g)) {
      const start = stray.index ?? 0;
      pushIssue(
        "format-tag",
        "error",
        "Malformed or unclosed bracketed Audio Tag in elevenlabs-v3.",
        stray[0],
        start,
      );
      blankRange(chars, start, start + 1);
    }

    for (const [, info] of paragraphTagCounts) {
      if (info.count > MAX_V3_TAGS_PER_PARAGRAPH) {
        pushIssue(
          "format-tag",
          "warning",
          `Paragraph contains ${info.count} Audio Tags (maximum ${MAX_V3_TAGS_PER_PARAGRAPH} recommended per paragraph).`,
          info.firstTag,
          info.firstIndex,
          "Keep at most 1–3 Audio Tags per paragraph at genuine emotional or pacing turning points.",
        );
      }
    }
  } else if (format === "elevenlabs-v2") {
    for (const match of input.matchAll(cloneGlobal(BREAK_TAG_REGEX))) {
      const raw = match[0];
      const start = match.index ?? 0;
      const validMatch = VALID_V2_BREAK_REGEX.exec(raw);

      if (validMatch) {
        const seconds = Number(validMatch[1]);
        if (seconds < MIN_V2_BREAK_SECONDS || seconds > MAX_V2_BREAK_SECONDS) {
          pushIssue(
            "format-tag",
            "error",
            `Break tag duration (${seconds}s) is outside the ${MIN_V2_BREAK_SECONDS}s–${MAX_V2_BREAK_SECONDS}s range for elevenlabs-v2.`,
            raw,
            start,
            '<break time="0.5s" />',
          );
        } else if (isAdjacentToEllipsis(input, start, start + raw.length)) {
          pushIssue(
            "format-tag",
            "warning",
            "Do not stack ellipsis (...) with <break> at the same point.",
            raw,
            start,
            "Keep either ... or <break>, not both.",
          );
        }
      } else {
        pushIssue(
          "format-tag",
          "error",
          `Malformed SSML <break> tag "${raw}". Expected <break time="0.5s" /> (0.3s–1.0s).`,
          raw,
          start,
          '<break time="0.5s" />',
        );
      }

      blankRange(chars, start, start + raw.length);
    }

    for (const match of input.matchAll(cloneGlobal(BRACKET_TAG_REGEX))) {
      const raw = match[0];
      const start = match.index ?? 0;
      pushIssue(
        "format-tag",
        "error",
        "Bracketed Audio Tags are read aloud in elevenlabs-v2; remove them or use <break time=\"0.5s\" />.",
        raw,
        start,
        '<break time="0.5s" />',
      );
      blankRange(chars, start, start + raw.length);
    }
  }

  let scanText = chars.join("");
  const blankSpan = (match: string): string => match.replace(/[^\n]/g, " ");

  // 1. Visual artifacts (URLs, hashtags, emojis, Markdown, visual punctuation)
  for (const rule of VISUAL_ARTIFACT_PATTERNS) {
    for (const match of scanText.matchAll(cloneGlobal(rule.pattern))) {
      const value = match[1] ?? match[0];
      const offset = (match.index ?? 0) + (match[1] ? match[0].indexOf(match[1]) : 0);
      pushIssue("visual-artifact", "warning", rule.message, value.trim(), offset);
    }
  }

  // Blank URLs and hashtags before number/English checks
  scanText = scanText
    .replace(/\b(?:https?|ftp):\/\/[^\s<>()[\]"'«»،؛؟]+|\bwww\.[^\s<>()[\]"'«»،؛؟]+/gi, blankSpan)
    .replace(/(^|[\s،؛.!?؟])#[A-Za-z0-9_\u0621-\u06CC\u06F0-\u06F9\u200C-]+/g, (m, lead: string) => {
      return lead + " ".repeat(m.length - lead.length);
    });

  // 2. Arabic characters and Arabic-Indic digits
  for (const match of scanText.matchAll(cloneGlobal(ARABIC_CHAR_REGEX))) {
    const ch = match[0];
    const code = ch.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0");
    pushIssue(
      "arabic-char",
      "error",
      `Non-standard Arabic character (U+${code}) disrupts Persian TTS tokenization.`,
      ch,
      match.index ?? 0,
    );
  }

  // 2b. Heh with hamza above (هٔ / ۀ) — TTS-unsafe Ezafe form
  for (const match of scanText.matchAll(cloneGlobal(HEH_HAMZA_REGEX))) {
    pushIssue(
      "heh_hamza",
      "error",
      "Heh-with-hamza (هٔ) is frequently mispronounced by TTS engines; use ه‌ی when Ezafe is pronounced or plain ه otherwise.",
      match[0],
      match.index ?? 0,
      `ه${ZWNJ}ی`,
    );
  }

  // 3. Unexpanded numbers, dates, percentages, decimals, currencies
  for (const match of scanText.matchAll(cloneGlobal(UNEXPANDED_NUMBER_REGEX))) {
    const raw = match[0];
    const spoken = expandNumbersToPersian(raw);
    pushIssue(
      "unexpanded-number",
      "error",
      "Unexpanded numeric token detected; convert digits/dates/currencies to spoken Persian words.",
      raw,
      match.index ?? 0,
      spoken !== raw ? spoken : undefined,
    );
  }

  // 4a. Latin stem glued to a Persian suffix (flagged in EVERY format, including ElevenLabs)
  const scanWithoutGlued = scanText.replace(
    cloneGlobal(LATIN_PERSIAN_SUFFIX_REGEX),
    (matched, offset: number) => {
      pushIssue(
        "raw-english",
        "error",
        "Latin word with attached Persian suffix must be transliterated as a whole into Persian.",
        matched,
        offset,
        "Transliterate the entire word and its Persian suffix into Persian script.",
      );
      return blankSpan(matched);
    },
  );

  // 4b. Raw English acronyms and Latin words (brand whitelist applies only to ElevenLabs formats)
  const allowBrandWhitelist = format === "elevenlabs-v3" || format === "elevenlabs-v2";
  for (const match of scanWithoutGlued.matchAll(cloneGlobal(RAW_ENGLISH_REGEX))) {
    const token = match[0];
    if (allowBrandWhitelist && ELEVENLABS_LATIN_BRAND_WHITELIST.has(token.toLowerCase())) {
      continue;
    }
    const knownPhonetic = GLOSSARY_LOWER.get(token.toLowerCase());
    pushIssue(
      "raw-english",
      "error",
      "Raw English term or acronym breaks Persian voice synthesis flow.",
      token,
      match.index ?? 0,
      knownPhonetic ?? "Transcribe phonetically into Persian.",
    );
  }

  // 5. Missing ZWNJ boundaries
  for (const match of scanText.matchAll(cloneGlobal(SPACED_MI_REGEX))) {
    const prefix = match[1] ?? "";
    const stem = match[2] ?? "";
    if (!MI_NON_VERBS.has(stem)) {
      pushIssue(
        "missing-zwnj",
        "warning",
        "Space used instead of ZWNJ after verb prefix.",
        match[0],
        match.index ?? 0,
        `${prefix}${ZWNJ}${stem}`,
      );
    }
  }

  for (const match of scanText.matchAll(cloneGlobal(FUSED_MI_REGEX))) {
    const prefix = match[1] ?? "";
    const stem = match[2] ?? "";
    pushIssue(
      "missing-zwnj",
      "warning",
      "Verb prefix fused without ZWNJ.",
      match[0],
      match.index ?? 0,
      `${prefix}${ZWNJ}${stem}`,
    );
  }

  for (const match of scanText.matchAll(cloneGlobal(PLURAL_HA_REGEX))) {
    const stem = match[1] ?? "";
    const suffix = match[2] ?? "";
    if (stem !== "به" && stem !== "که" && stem !== "از" && stem !== "در" && stem !== "با") {
      pushIssue(
        "missing-zwnj",
        "warning",
        "Space used instead of ZWNJ before plural suffix.",
        match[0],
        match.index ?? 0,
        `${stem}${ZWNJ}${suffix}`,
      );
    }
  }

  for (const match of scanText.matchAll(cloneGlobal(COMPARATIVE_TAR_REGEX))) {
    const stem = match[1] ?? "";
    const suffix = match[2] ?? "";
    if (!TAR_EXCLUDED_STEMS.has(stem)) {
      pushIssue(
        "missing-zwnj",
        "warning",
        "Space used instead of ZWNJ before comparative suffix.",
        match[0],
        match.index ?? 0,
        `${stem}${ZWNJ}${suffix}`,
      );
    }
  }

  for (const match of scanText.matchAll(cloneGlobal(SILENT_HEH_ENCLITIC_REGEX))) {
    const stem = match[1] ?? "";
    const enclitic = match[2] ?? "";
    if (!SILENT_HEH_EXCLUDED.has(stem)) {
      pushIssue(
        "missing-zwnj",
        "warning",
        "Space used instead of ZWNJ before silent-heh enclitic.",
        match[0],
        match.index ?? 0,
        `${stem}${ZWNJ}${enclitic}`,
      );
    }
  }

  for (const [first, second] of COMPOUND_WORD_PAIRS) {
    const compoundRegex = new RegExp(
      `(?<=^|[^\\u0600-\\u06FF\\u200C])(${first})[ \\t]+(${second})`,
      "g",
    );
    for (const match of scanText.matchAll(compoundRegex)) {
      pushIssue(
        "missing-zwnj",
        "warning",
        "Compound word separated by space instead of ZWNJ.",
        match[0],
        match.index ?? 0,
        `${first}${ZWNJ}${second}`,
      );
    }
  }

  // 6. Breath-breaking long sentences and unpaused clauses (run on tag-stripped scanText)
  const sentenceRegex = /[^.؟!\n]+[.؟!]?/g;
  for (const sentenceMatch of scanText.matchAll(sentenceRegex)) {
    const sentence = sentenceMatch[0].trim();
    if (sentence.length === 0) {
      continue;
    }
    const sentenceStart = sentenceMatch.index ?? 0;
    const totalWords = sentence.split(/\s+/).filter((w) => w.length > 0).length;

    if (totalWords > MAX_SENTENCE_WORDS_ERROR) {
      pushIssue(
        "missing-pause",
        "error",
        `Sentence has ${totalWords} words (>${MAX_SENTENCE_WORDS_ERROR}); split into shorter breath-friendly sentences.`,
        sentence.slice(0, 60) + (sentence.length > 60 ? "..." : ""),
        sentenceStart,
        "Split into two shorter sentences with periods (.).",
      );
      continue;
    }

    // Check individual clauses between commas
    let cursor = 0;
    const clauses = sentence.split(/[\u060C,]/);
    for (const rawClause of clauses) {
      const clause = rawClause.trim();
      const clauseWords = clause.split(/\s+/).filter((w) => w.length > 0).length;
      if (clauseWords > MAX_CLAUSE_WORDS_WARNING) {
        pushIssue(
          "missing-pause",
          "warning",
          `Clause has ${clauseWords} words without a breath pause (>${MAX_CLAUSE_WORDS_WARNING}).`,
          clause.slice(0, 60) + (clause.length > 60 ? "..." : ""),
          sentenceStart + cursor,
          "Insert a Persian comma (،) or period (.) at a natural breath point.",
        );
      }
      cursor += rawClause.length + 1;
    }
  }

  // 7. Surgical diacritic-density check (on tag-stripped scanText; skips short texts < 12 Persian words)
  let overDiacritizedPenalty = 0;
  const persianWords = scanText.match(PERSIAN_WORD_REGEX) ?? [];
  if (persianWords.length >= DIACRITIC_DENSITY_MIN_WORDS) {
    const diacriticMarks = scanText.match(ARABIC_DIACRITIC_REGEX) ?? [];
    const density = diacriticMarks.length / persianWords.length;
    if (density > DIACRITIC_DENSITY_THRESHOLD) {
      const formattedDensity = density.toFixed(2);
      const excess = density - DIACRITIC_DENSITY_THRESHOLD;
      overDiacritizedPenalty = Math.min(
        MAX_OVER_DIACRITIZED_PENALTY,
        Math.max(8, Math.round(excess * 40)),
      );
      pushIssue(
        "over_diacritized",
        "warning",
        `Excessive diacritization (${formattedDensity} marks/word across ${persianWords.length} Persian words; threshold ${DIACRITIC_DENSITY_THRESHOLD}). Over-diacritizing degrades modern TTS engines such as ElevenLabs.`,
        `${diacriticMarks.length} marks / ${persianWords.length} words`,
        0,
        "Keep diacritics strictly on genuinely ambiguous homographs and remove decorative vowel or Ezafe marks.",
      );
    }
  }

  issues.sort((a, b) => a.index - b.index);

  const summary: TtsQualitySummary = {
    totalIssues: issues.length,
    unexpandedNumbers: issues.filter((i) => i.category === "unexpanded-number").length,
    rawEnglish: issues.filter((i) => i.category === "raw-english").length,
    arabicChars: issues.filter((i) => i.category === "arabic-char").length,
    missingZwnj: issues.filter((i) => i.category === "missing-zwnj").length,
    visualArtifacts: issues.filter((i) => i.category === "visual-artifact").length,
    missingPauses: issues.filter((i) => i.category === "missing-pause").length,
    overDiacritized: issues.filter((i) => i.category === "over_diacritized").length,
    hehHamza: issues.filter((i) => i.category === "heh_hamza").length,
    formatTags: issues.filter((i) => i.category === "format-tag").length,
  };

  const formatTagErrors = issues.filter(
    (i) => i.category === "format-tag" && i.severity === "error",
  ).length;
  const formatTagWarnings = summary.formatTags - formatTagErrors;

  const penalty =
    summary.unexpandedNumbers * 10 +
    summary.rawEnglish * 10 +
    summary.arabicChars * 8 +
    summary.hehHamza * 6 +
    summary.visualArtifacts * 6 +
    summary.missingPauses * 8 +
    summary.missingZwnj * 4 +
    formatTagErrors * 10 +
    formatTagWarnings * 6 +
    overDiacritizedPenalty;

  const score = Math.max(0, 100 - penalty);
  const ready =
    summary.unexpandedNumbers === 0 &&
    summary.rawEnglish === 0 &&
    summary.arabicChars === 0 &&
    summary.hehHamza === 0 &&
    summary.visualArtifacts === 0 &&
    summary.missingPauses === 0 &&
    formatTagErrors === 0;

  return {
    score,
    ready,
    summary,
    issues,
  };
}
