/**
 * Pure browser entry point for the static client-side Ravan Web Playground.
 * Imports zero Node.js built-ins and makes zero network requests.
 */

export { prepareTts, prepareTtsDetailed, resolveTtsPrepareOptions } from "./tts/core.js";
export { checkPersianTtsQuality } from "./tts/quality.js";
export { chunkNarration } from "./tts/chunker.js";
export { PROFILE_METADATA, formatForProfile, isValidProfile } from "./tts/profiles.js";
export { DEFAULT_PHONETIC_GLOSSARY, applyPhoneticGlossary } from "./tts/phonetics.js";
export { OUTPUT_PROFILES } from "./tts/types.js";
export type {
  OutputProfile,
  TtsChange,
  TtsGlossary,
  TtsPrepareOptions,
  TtsPrepareResult,
  TtsQualityReport,
} from "./tts/types.js";
