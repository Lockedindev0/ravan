export type TtsGlossary = Record<string, string>;

export type TtsNarrationMode = "casual" | "pro" | "conversational";

export interface TtsPrepareOptions {
  /**
   * Optional custom English-to-Persian phonetic overrides merged over the built-in map.
   */
  glossary?: TtsGlossary;
  /**
   * Convert integers, decimals, percentages, currencies, units, times, and dates to spoken Persian.
   * Default: true
   */
  expandNumbers?: boolean;
  /**
   * Replace known English acronyms and tech terms with Persian phonetic spellings.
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
   * Fix Arabic characters and ZWNJ boundaries while preserving diacritics and Ezafe.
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
