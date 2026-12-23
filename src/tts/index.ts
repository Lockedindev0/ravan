import { normalizeForTts } from "../normalizer/index.js";
import { expandNumbersToPersian } from "./numbers.js";
import { applyPhoneticGlossary } from "./phonetics.js";
import { shapeProsody, stripVisualArtifacts } from "./prosody.js";
import type { ResolvedTtsPrepareOptions, TtsPrepareOptions } from "./types.js";

export type {
  ResolvedTtsPrepareOptions,
  TtsCheckFormat,
  TtsCheckOptions,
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
export { expandUnitsToPersian } from "./units.js";
export { DEFAULT_PHONETIC_GLOSSARY, applyPhoneticGlossary } from "./phonetics.js";
export { shapeProsody, stripVisualArtifacts } from "./prosody.js";
export {
  DIACRITIC_DENSITY_MIN_WORDS,
  DIACRITIC_DENSITY_THRESHOLD,
  ELEVENLABS_LATIN_BRAND_WHITELIST,
  ELEVENLABS_V3_AUDIO_TAGS,
  checkPersianTtsQuality,
} from "./quality.js";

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
 * Deterministic local Persian TTS preprocessor used to verify and clean narration text:
 * strips Markdown/URLs/hashtags/emojis, expands English acronyms and numbers/dates/currencies,
 * normalizes Arabic characters and ZWNJs (preserving diacritics and Ezafe), and shapes breath pauses.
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
