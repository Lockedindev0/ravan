export {
  DEFAULT_PHONETIC_GLOSSARY,
  DIACRITIC_DENSITY_MIN_WORDS,
  DIACRITIC_DENSITY_THRESHOLD,
  ELEVENLABS_LATIN_BRAND_WHITELIST,
  ELEVENLABS_V3_AUDIO_TAGS,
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

export {
  VERIFY_UNIT_TOKENS,
  compareVerify,
  foldVerifyCharacters,
  formatVerifyReport,
  normalizeForVerify,
  smoothWordTimings,
  verifyTokenStrings,
} from "./verify/index.js";
export type {
  VerifyDiff,
  VerifyDiffTier,
  VerifyDiffType,
  VerifyOptions,
  VerifyReport,
  VerifyToken,
  VerifyTokenKind,
  VerifyVerdict,
  VerifyWordTiming,
} from "./verify/index.js";
