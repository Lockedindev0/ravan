export {
  DEFAULT_PHONETIC_GLOSSARY,
  applyPhoneticGlossary,
  checkPersianTtsQuality,
  decimalToPersianWords,
  expandNumbersToPersian,
  expandUnitsToPersian,
  integerToPersianWords,
  ordinalToPersianWords,
  prepareTts,
  resolveTtsPrepareOptions,
  shapeProsody,
  stripVisualArtifacts,
  toAsciiDigits,
} from "./tts/index.js";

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
} from "./tts/types.js";

export {
  NARRATION_MODES,
  assembleTtsPrompt,
  isValidMode,
  listModes,
  resolvePackageRoot,
  resolvePromptsDir,
} from "./prompts.js";

export type { AssembleTtsPromptOptions, NarrationMode } from "./prompts.js";

export { normalizeCharacters, normalizeDigits, normalizeForTts, normalizeZwnj } from "./normalizer/index.js";
export type { DigitMode } from "./normalizer/digits.js";
