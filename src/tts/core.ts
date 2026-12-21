/**
 * Pure, browser-safe Persian TTS preprocessing core (zero Node built-ins).
 * Re-exported by src/tts/index.ts (with Node glossary file loaders added) and
 * used directly by the static client-side Web Playground.
 */

import { normalizeForTts } from "../normalizer/index.js";
import { chunkNarration } from "./chunker.js";
import { expandNumbersToPersian } from "./numbers.js";
import { applyPhoneticGlossary } from "./phonetics.js";
import { formatForProfile } from "./profiles.js";
import { shapeProsody, stripVisualArtifacts } from "./prosody.js";
import { checkPersianTtsQuality } from "./quality.js";
import type {
  ResolvedTtsPrepareOptions,
  TtsChange,
  TtsPrepareOptions,
  TtsPrepareResult,
} from "./types.js";

export function resolveTtsPrepareOptions(options?: TtsPrepareOptions): ResolvedTtsPrepareOptions {
  const resolved: ResolvedTtsPrepareOptions = {
    profile: options?.profile ?? "plain",
    disabledRules: new Set(options?.disabledRules ?? []),
    expandNumbers: options?.expandNumbers ?? true,
    expandUnits: options?.expandUnits ?? true,
    expandPhones: options?.expandPhones ?? true,
    expandDates: options?.expandDates ?? true,
    expandFractions: options?.expandFractions ?? true,
    expandOrdinals: options?.expandOrdinals ?? true,
    expandRatios: options?.expandRatios ?? true,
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
  if (options?.maxChars !== undefined) {
    resolved.maxChars = options.maxChars;
  }
  return resolved;
}

/**
 * Detailed local deterministic Persian TTS preprocessor returning:
 * - formatted output text
 * - destination-capped chunks
 * - ordered list of explainable rule changes ({ ruleId, before, after, start, end })
 * - post-processing TTS quality report on the normalized spoken text
 */
export function prepareTtsDetailed(input: string, options?: TtsPrepareOptions): TtsPrepareResult {
  const resolved = resolveTtsPrepareOptions(options);

  if (input.trim().length === 0) {
    return {
      text: "",
      profile: resolved.profile,
      chunks: [],
      changes: [],
      quality: checkPersianTtsQuality(""),
    };
  }

  const changes: TtsChange[] = [];
  const disabled = resolved.disabledRules;
  let text = input;

  // 1. Strip visual artifacts (Markdown, code blocks, URLs, emojis, hashtags)
  if (resolved.cleanProsody && !disabled.has("visual.strip")) {
    const before = text;
    text = stripVisualArtifacts(text, {
      stripEmojis: resolved.stripEmojis,
      stripUrls: resolved.stripUrls,
      stripHashtags: resolved.stripHashtags,
    });
    if (text !== before) {
      changes.push({
        ruleId: "visual.strip",
        before: before.trim(),
        after: text.trim(),
        start: 0,
        end: before.length,
      });
    }
  }

  // 2. Phonetic glossary expansion
  if (resolved.expandPhonetics && !disabled.has("phonetics.glossary")) {
    text = applyPhoneticGlossary(text, resolved.glossary, (change) => changes.push(change));
  }

  // 3. Numbers, dates, phones, ratios, currencies, percentages, units, fractions, ordinals
  if (resolved.expandNumbers) {
    text = expandNumbersToPersian(text, {
      expandUnits: resolved.expandUnits,
      expandPhones: resolved.expandPhones,
      expandDates: resolved.expandDates,
      expandFractions: resolved.expandFractions,
      expandOrdinals: resolved.expandOrdinals,
      expandRatios: resolved.expandRatios,
      disabledRules: disabled,
      onChange: (change) => changes.push(change),
    });
  }

  // 4. Orthographic normalization (Arabic chars, invisible junk, ZWNJ; preserves diacritics)
  if (resolved.normalizeText && !disabled.has("normalizer.text")) {
    const before = text;
    text = normalizeForTts(text);
    if (text !== before) {
      changes.push({
        ruleId: "normalizer.text",
        before: before.trim(),
        after: text.trim(),
        start: 0,
        end: before.length,
      });
    }
  }

  // 5. Spoken prosody & breath pauses
  if (resolved.cleanProsody && !disabled.has("prosody.shape")) {
    const before = text;
    text = shapeProsody(text, {
      maxClauseWords: resolved.maxClauseWords,
    });
    if (text !== before) {
      changes.push({
        ruleId: "prosody.shape",
        before: before.trim(),
        after: text.trim(),
        start: 0,
        end: before.length,
      });
    }
  }

  // Evaluate quality on the clean spoken text before adding profile-specific XML/break markup
  const quality = checkPersianTtsQuality(text);

  // 6. Output profile formatting & destination chunking
  const formatted = !disabled.has("profile.format")
    ? formatForProfile(text, resolved.profile, resolved.maxChars)
    : {
        text,
        chunks:
          resolved.maxChars && resolved.maxChars > 0
            ? chunkNarration(text, resolved.maxChars)
            : text.length > 0
              ? [text]
              : [],
      };

  if (formatted.text !== text && resolved.profile !== "plain") {
    changes.push({
      ruleId: "profile.format",
      before: text,
      after: formatted.text,
      start: 0,
      end: text.length,
    });
  }

  return {
    text: formatted.text,
    profile: resolved.profile,
    chunks: formatted.chunks,
    changes,
    quality,
  };
}

/**
 * Backward-compatible string API: returns the prepared Persian TTS script directly.
 */
export function prepareTts(input: string, options?: TtsPrepareOptions): string {
  return prepareTtsDetailed(input, options).text;
}
