export type TtsGlossary = Record<string, string>;

export type TtsNarrationMode =
  | "casual"
  | "pro"
  | "conversational"
  | "storytelling"
  | "educational"
  | "commercial"
  | "news";

export const OUTPUT_PROFILES = [
  "plain",
  "ssml",
  "elevenlabs",
  "gemini",
  "openai",
  "heygen",
  "muse",
] as const;

export type OutputProfile = (typeof OUTPUT_PROFILES)[number];

export type TtsRuleId =
  | "visual.strip"
  | "phonetics.glossary"
  | "numbers.date-range"
  | "numbers.date"
  | "numbers.phone"
  | "numbers.24-7"
  | "numbers.time"
  | "numbers.ratio"
  | "numbers.currency"
  | "numbers.percent"
  | "numbers.unit"
  | "numbers.fraction"
  | "numbers.ordinal"
  | "numbers.decimal"
  | "numbers.integer"
  | "normalizer.text"
  | "prosody.shape"
  | "profile.format";

export interface TtsChange {
  ruleId: string;
  before: string;
  after: string;
  start: number;
  end: number;
}

export interface TtsPrepareOptions {
  /**
   * Custom English/symbol-to-Persian phonetic mappings merged over the built-in glossary.
   */
  glossary?: TtsGlossary;
  /**
   * Target downstream output format profile.
   * Default: "plain"
   */
  profile?: OutputProfile;
  /**
   * Optional maximum character length per narration chunk.
   * When omitted, uses the selected profile's recommended limit (or no splitting for "plain").
   */
  maxChars?: number;
  /**
   * Optional list of specific rule IDs to disable (e.g. ["numbers.phone", "numbers.ratio"]).
   */
  disabledRules?: string[];
  /**
   * Convert integers, decimals, percentages, currencies, times, dates, units, fractions,
   * ratios, ordinals, and phone numbers into spoken Persian words.
   * Default: true
   */
  expandNumbers?: boolean;
  /**
   * Convert numeric units/measures (km, kg, GB, ms, °C, fps, etc.) into spoken Persian.
   * Default: true
   */
  expandUnits?: boolean;
  /**
   * Format Iranian phone numbers and leading-zero codes into spoken digit groups.
   * Default: true
   */
  expandPhones?: boolean;
  /**
   * Expand Jalali/Gregorian dates and date ranges into spoken Persian.
   * Default: true
   */
  expandDates?: boolean;
  /**
   * Expand spoken fractions (1/2, 3/4, 2/3) into Persian words.
   * Default: true
   */
  expandFractions?: boolean;
  /**
   * Expand English suffix ordinals (1st, 2nd, 3rd) into Persian ordinals.
   * Default: true
   */
  expandOrdinals?: boolean;
  /**
   * Expand numeric ratios (16:9, 4:3) into spoken Persian ("شانزده به نه").
   * Default: true
   */
  expandRatios?: boolean;
  /**
   * Replace known English acronyms, tech terms, and brand names with Persian phonetic spellings.
   * Default: true
   */
  expandPhonetics?: boolean;
  /**
   * Strip visual-only artifacts (Markdown, URLs, emojis, hashtags) and shape breath pauses.
   * Default: true
   */
  cleanProsody?: boolean;
  /**
   * Maximum word count before inserting a breath pause or splitting a long clause.
   * Default: 16
   */
  maxClauseWords?: number;
  /**
   * Strip emojis from spoken output.
   * Default: true
   */
  stripEmojis?: boolean;
  /**
   * Strip bare URLs and email addresses from spoken output.
   * Default: true
   */
  stripUrls?: boolean;
  /**
   * Strip hashtags (#topic) from spoken output.
   * Default: true
   */
  stripHashtags?: boolean;
  /**
   * Run deterministic Persian character and ZWNJ normalization as part of preprocessing.
   * Default: true
   */
  normalizeText?: boolean;
}

export interface ResolvedTtsPrepareOptions {
  glossary?: TtsGlossary;
  profile: OutputProfile;
  maxChars?: number;
  disabledRules: ReadonlySet<string>;
  expandNumbers: boolean;
  expandUnits: boolean;
  expandPhones: boolean;
  expandDates: boolean;
  expandFractions: boolean;
  expandOrdinals: boolean;
  expandRatios: boolean;
  expandPhonetics: boolean;
  cleanProsody: boolean;
  maxClauseWords: number;
  stripEmojis: boolean;
  stripUrls: boolean;
  stripHashtags: boolean;
  normalizeText: boolean;
}

export type TtsQualityIssueCategory =
  | "unexpanded-number"
  | "raw-english"
  | "arabic-char"
  | "missing-zwnj"
  | "visual-artifact"
  | "missing-pause";

export type TtsQualitySeverity = "error" | "warning";

export interface TtsQualityIssue {
  category: TtsQualityIssueCategory;
  severity: TtsQualitySeverity;
  message: string;
  match: string;
  suggestion?: string;
  index: number;
  line: number;
  column: number;
}

export interface TtsQualitySummary {
  totalIssues: number;
  unexpandedNumbers: number;
  rawEnglish: number;
  arabicChars: number;
  missingZwnj: number;
  visualArtifacts: number;
  missingPauses: number;
}

export interface TtsQualityReport {
  score: number;
  ready: boolean;
  summary: TtsQualitySummary;
  issues: TtsQualityIssue[];
}

export interface TtsPrepareResult {
  text: string;
  profile: OutputProfile;
  chunks: string[];
  changes: TtsChange[];
  quality: TtsQualityReport;
}
