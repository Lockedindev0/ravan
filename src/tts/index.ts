export {
  prepareTts,
  prepareTtsDetailed,
  resolveTtsPrepareOptions,
} from "./core.js";

export { OUTPUT_PROFILES } from "./types.js";
export type {
  OutputProfile,
  ResolvedTtsPrepareOptions,
  TtsChange,
  TtsGlossary,
  TtsNarrationMode,
  TtsPrepareOptions,
  TtsPrepareResult,
  TtsQualityIssue,
  TtsQualityIssueCategory,
  TtsQualityReport,
  TtsQualitySeverity,
  TtsQualitySummary,
  TtsRuleId,
} from "./types.js";

export {
  decimalToPersianWords,
  expandNumbersToPersian,
  integerToPersianWords,
  ordinalToPersianWords,
  toAsciiDigits,
} from "./numbers.js";
export type { NumberExpandOptions } from "./numbers.js";

export { expandUnitsToPersian } from "./units.js";
export { DEFAULT_PHONETIC_GLOSSARY, applyPhoneticGlossary } from "./phonetics.js";
export {
  listGlossaryPacks,
  loadGlossaryFile,
  loadGlossaryPacks,
  resolveGlossariesDir,
} from "./glossary-loader.js";
export { shapeProsody, stripVisualArtifacts } from "./prosody.js";
export { chunkNarration } from "./chunker.js";
export { PROFILE_METADATA, formatForProfile, isValidProfile } from "./profiles.js";
export type { FormattedProfileOutput, ProfileMetadata } from "./profiles.js";
export { checkPersianTtsQuality } from "./quality.js";
