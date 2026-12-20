/**
 * Deterministic Persian TTS-readiness quality linter.
 * Flags unexpanded numbers/dates/currencies, raw English words/acronyms,
 * Arabic characters, missing ZWNJ boundaries, visual formatting artifacts,
 * and overly long breath-breaking clauses or sentences.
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
import type { TtsQualityIssue, TtsQualityReport, TtsQualitySummary } from "./types.js";

const ZWNJ = "\u200C";
const MAX_CLAUSE_WORDS_WARNING = 16;
const MAX_SENTENCE_WORDS_ERROR = 28;

const ARABIC_CHAR_REGEX = /[\u064A\u0649\u0643\u0629\u0625\u0671\u0660-\u0669]/g;

// Unexpanded numeric expressions (dates, percentages, currencies, decimals, standalone digits)
const UNEXPANDED_NUMBER_REGEX =
  /(?:[$€£¥][ \t]*[0-9\u06F0-\u06F9]+(?:[,٬][0-9\u06F0-\u06F9]{3})*(?:[.٫][0-9\u06F0-\u06F9]+)?)|(?:[0-9\u06F0-\u06F9]{4}[/-][0-9\u06F0-\u06F9]{1,2}[/-][0-9\u06F0-\u06F9]{1,2})|(?:[0-9\u06F0-\u06F9]+(?:[.٫/][0-9\u06F0-\u06F9]+)?[ \t]*[%٪$€£¥])|(?:[0-9\u06F0-\u06F9]+(?:[,٬][0-9\u06F0-\u06F9]{3})*(?:[.٫][0-9\u06F0-\u06F9]+)?)/g;

// Raw Latin tokens/acronyms (excluding URLs already reported as visual artifacts)
const RAW_ENGLISH_REGEX = /\b[A-Za-z][A-Za-z0-9./-]*[A-Za-z0-9]\b|\b[A-Za-z]{2,}\b/g;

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

/**
 * Runs a deterministic TTS-readiness check on a Persian voiceover script.
 */
export function checkPersianTtsQuality(input: string): TtsQualityReport {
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

  // Mask URLs and hashtags when scanning for raw English or numbers to avoid double-counting
  let scanText = input;
  const blankSpan = (match: string): string => match.replace(/[^\n]/g, " ");

  // 1. Visual artifacts (URLs, hashtags, emojis, Markdown, visual punctuation)
  for (const rule of VISUAL_ARTIFACT_PATTERNS) {
    for (const match of input.matchAll(cloneGlobal(rule.pattern))) {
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

  // 4. Raw English acronyms and Latin words
  for (const match of scanText.matchAll(cloneGlobal(RAW_ENGLISH_REGEX))) {
    const token = match[0];
    const knownPhonetic = GLOSSARY_LOWER.get(token.toLowerCase());
    pushIssue(
      "raw-english",
      "error",
      "Raw English term or acronym breaks Persian voice synthesis flow.",
      token,
      match.index ?? 0,
      knownPhonetic ?? "Transcribe phonetically into Persian with vowel diacritics.",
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

  // 6. Breath-breaking long sentences and unpaused clauses
  const sentenceRegex = /[^.؟!\n]+[.؟!]?/g;
  for (const sentenceMatch of input.matchAll(sentenceRegex)) {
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

  issues.sort((a, b) => a.index - b.index);

  const summary: TtsQualitySummary = {
    totalIssues: issues.length,
    unexpandedNumbers: issues.filter((i) => i.category === "unexpanded-number").length,
    rawEnglish: issues.filter((i) => i.category === "raw-english").length,
    arabicChars: issues.filter((i) => i.category === "arabic-char").length,
    missingZwnj: issues.filter((i) => i.category === "missing-zwnj").length,
    visualArtifacts: issues.filter((i) => i.category === "visual-artifact").length,
    missingPauses: issues.filter((i) => i.category === "missing-pause").length,
  };

  const penalty =
    summary.unexpandedNumbers * 10 +
    summary.rawEnglish * 10 +
    summary.arabicChars * 8 +
    summary.visualArtifacts * 6 +
    summary.missingPauses * 8 +
    summary.missingZwnj * 4;

  const score = Math.max(0, 100 - penalty);
  const ready =
    summary.unexpandedNumbers === 0 &&
    summary.rawEnglish === 0 &&
    summary.arabicChars === 0 &&
    summary.visualArtifacts === 0 &&
    summary.missingPauses === 0;

  return {
    score,
    ready,
    summary,
    issues,
  };
}
