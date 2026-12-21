export {
  DEFAULT_PHONETIC_GLOSSARY,
  OUTPUT_PROFILES,
  PROFILE_METADATA,
  applyPhoneticGlossary,
  checkPersianTtsQuality,
  chunkNarration,
  decimalToPersianWords,
  expandNumbersToPersian,
  expandUnitsToPersian,
  formatForProfile,
  integerToPersianWords,
  isValidProfile,
  listGlossaryPacks,
  loadGlossaryFile,
  loadGlossaryPacks,
  ordinalToPersianWords,
  prepareTts,
  prepareTtsDetailed,
  resolveGlossariesDir,
  resolveTtsPrepareOptions,
  shapeProsody,
  stripVisualArtifacts,
  toAsciiDigits,
} from "./tts/index.js";

export type {
  FormattedProfileOutput,
  NumberExpandOptions,
  OutputProfile,
  ProfileMetadata,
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
} from "./tts/index.js";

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

export { runEvalBenchmark } from "./bench.js";
export type { BenchmarkCaseResult, BenchmarkReport } from "./bench.js";
