export type TtsGlossary = Record<string, string>;

export type TtsNarrationMode =
  | "casual"
  | "pro"
  | "conversational"
  | "storytelling"
  | "educational"
  | "commercial"
  | "news";

export interface TtsPrepareOptions {
  /**
   * Custom English/symbol-to-Persian phonetic mappings merged over the built-in glossary.
   */
  glossary?: TtsGlossary;
  /**
   * Convert integers, decimals, percentages, currencies, times, and dates into spoken Persian words.
   * Default: true
   */
  expandNumbers?: boolean;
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
  expandNumbers: boolean;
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
