import { normalizeForTts } from "../normalizer/index.js";
import { expandNumbersToPersian } from "./numbers.js";
import { applyPhoneticGlossary } from "./phonetics.js";
import { shapeProsody, stripVisualArtifacts } from "./prosody.js";
import type { ResolvedTtsPrepareOptions, TtsPrepareOptions } from "./types.js";

export type {
  ResolvedTtsPrepareOptions,
  TtsGlossary,
  TtsNarrationMode,
  TtsPrepareOptions,
  TtsQualityIssue,
  TtsQualityIssueCategory,
  TtsQualityReport,
  TtsQualitySeverity,
  TtsQualitySummary,
} from "./types.js";
export {
  decimalToPersianWords,
  expandNumbersToPersian,
  integerToPersianWords,
  ordinalToPersianWords,
  toAsciiDigits,
} from "./numbers.js";
export {
  DEFAULT_PHONETIC_GLOSSARY,
  applyPhoneticGlossary,
  loadGlossaryFile,
} from "./phonetics.js";
export { shapeProsody, stripVisualArtifacts } from "./prosody.js";
export { checkPersianTtsQuality } from "./quality.js";

export function resolveTtsPrepareOptions(options?: TtsPrepareOptions): ResolvedTtsPrepareOptions {
  const resolved: ResolvedTtsPrepareOptions = {
    expandNumbers: options?.expandNumbers ?? true,
    expandPhonetics: options?.expandPhonetics ?? true,
    cleanProsody: options?.cleanProsody ?? true,
    maxClauseWords: options?.maxClauseWords ?? 16,
    stripEmojis: options?.stripEmojis ?? true,
    stripUrls: options?.stripUrls ?? true,
    stripHashtags: options?.stripHashtags ?? true,
    normalizeText: options?.normalizeText ?? true,
  };
  if (options?.glossary !== undefined) {
    resolved.glossary = options.glossary;
  }
  return resolved;
}

/**
 * Pure, local, deterministic Persian TTS preprocessor (zero API calls, zero network).
 * Pipeline order:
 * 1. Strip visual artifacts (Markdown, code blocks, URLs, emojis, hashtags)
 * 2. Expand English acronyms, tech terms, and brands via phonetic glossary
 * 3. Convert dates, times, currencies, percentages, decimals, and numbers into Persian words
 * 4. Normalize Persian Unicode, ZWNJs, and Arabic-Indic digits (preserving diacritics and Ezafe)
 * 5. Shape spoken prosody and breath pauses
 */
export function prepareTts(input: string, options?: TtsPrepareOptions): string {
  if (input.trim().length === 0) {
    return "";
  }

  const resolved = resolveTtsPrepareOptions(options);
  let text = input;

  if (resolved.cleanProsody) {
    text = stripVisualArtifacts(text, {
      stripEmojis: resolved.stripEmojis,
      stripUrls: resolved.stripUrls,
      stripHashtags: resolved.stripHashtags,
    });
  }

  if (resolved.expandPhonetics) {
    text = applyPhoneticGlossary(text, resolved.glossary);
  }

  if (resolved.expandNumbers) {
    text = expandNumbersToPersian(text);
  }

  if (resolved.normalizeText) {
    text = normalizeForTts(text);
  }

  if (resolved.cleanProsody) {
    text = shapeProsody(text, {
      maxClauseWords: resolved.maxClauseWords,
    });
  }

  return text;
}
