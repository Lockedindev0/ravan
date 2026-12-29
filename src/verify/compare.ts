/**
 * Intended-vs-heard comparison for Ravan Verify.
 *
 * Two-tier flag policy (measured on real Persian narration):
 * - HARD: wrong/missing number, money, percent or date; a dropped content
 *   word; a cut-off ending; or overall WER above the hard threshold.
 *   These are safe to auto-regenerate (max 2 retries, then human ear).
 * - SOFT: a lone brand / Latin / proper-name spelling difference. ASR itself
 *   mishears brands (اسلاپ heard as اسلاب) and autocorrects broken ones, so
 *   a soft flag is reported to a human ear and must never trigger an edit of
 *   healthy text.
 * Verify checks what was said, not how: homograph pronunciation
 * (مَلِک/مُلک), brand nuance, and tone are invisible to it by construction.
 */

import { normalizeForVerify, type VerifyToken } from "./normalize.js";

export type VerifyVerdict = "pass" | "soft" | "hard";
export type VerifyDiffTier = "hard" | "soft";
export type VerifyDiffType = "substitution" | "deletion" | "insertion" | "cut-off" | "wer";

export interface VerifyDiff {
  type: VerifyDiffType;
  tier: VerifyDiffTier;
  /** Canonical intended token(s), when present. */
  intended?: string | undefined;
  /** Canonical heard token(s), when present. */
  heard?: string | undefined;
  reason: string;
}

export interface VerifyWordTiming {
  text: string;
  start: number;
  end: number;
}

export interface VerifyOptions {
  /** WER above this is a hard flag. Default 0.10. */
  hardWerThreshold?: number;
  /** WER above this (but not hard) is at least a soft flag. Default 0.08. */
  softWerThreshold?: number;
  /** Extra brand/proper-name tokens (any spelling) treated as soft-flag class. */
  softTokens?: readonly string[];
}

export interface VerifyReport {
  verdict: VerifyVerdict;
  /** 0-100, from normalized WER. */
  score: number;
  wer: number;
  intendedTokens: string[];
  heardTokens: string[];
  diffs: VerifyDiff[];
  /** Word timings with smoothed ends, when supplied. */
  words?: VerifyWordTiming[];
}

const FUNCTION_WORDS: ReadonlySet<string> = new Set([
  "و", "را", "که", "به", "از", "در", "با", "برای", "تا", "بر", "بی",
  "هم", "نیز", "یا", "اگر", "اما", "ولی", "چون", "پس", "این", "آن",
  "است", "بود", "شد", "می‌شود", "میشود",
]);

interface AlignmentOp {
  type: "match" | "substitution" | "deletion" | "insertion";
  intended?: VerifyToken;
  heard?: VerifyToken;
  intendedIndex: number;
}

function align(intended: VerifyToken[], heard: VerifyToken[]): AlignmentOp[] {
  const n = intended.length;
  const m = heard.length;
  const cost: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(m + 1).fill(0),
  );
  for (let i = 1; i <= n; i += 1) cost[i]![0] = i;
  for (let j = 1; j <= m; j += 1) cost[0]![j] = j;
  for (let i = 1; i <= n; i += 1) {
    for (let j = 1; j <= m; j += 1) {
      const sub =
        cost[i - 1]![j - 1]! + (intended[i - 1]!.norm === heard[j - 1]!.norm ? 0 : 1);
      cost[i]![j] = Math.min(sub, cost[i - 1]![j]! + 1, cost[i]![j - 1]! + 1);
    }
  }
  const ops: AlignmentOp[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (
      i > 0 &&
      j > 0 &&
      cost[i]![j] ===
        cost[i - 1]![j - 1]! + (intended[i - 1]!.norm === heard[j - 1]!.norm ? 0 : 1)
    ) {
      ops.push({
        type: intended[i - 1]!.norm === heard[j - 1]!.norm ? "match" : "substitution",
        intended: intended[i - 1]!,
        heard: heard[j - 1]!,
        intendedIndex: i - 1,
      });
      i -= 1;
      j -= 1;
    } else if (i > 0 && cost[i]![j] === cost[i - 1]![j]! + 1) {
      ops.push({ type: "deletion", intended: intended[i - 1]!, intendedIndex: i - 1 });
      i -= 1;
    } else {
      ops.push({ type: "insertion", heard: heard[j - 1]!, intendedIndex: i });
      j -= 1;
    }
  }
  return ops.reverse();
}

function isSoftClass(token: VerifyToken | undefined, softTokens: ReadonlySet<string>): boolean {
  if (!token) return false;
  return (
    token.kind === "brand" ||
    token.kind === "latin" ||
    softTokens.has(token.norm)
  );
}

function isHardClass(token: VerifyToken | undefined): boolean {
  return token?.kind === "number" || token?.kind === "unit";
}

/**
 * Compare intended narration text with an ASR transcript of the generated
 * audio. Both sides are normalized with normalizeForVerify first.
 */
export function compareVerify(
  intendedText: string,
  heardText: string,
  options: VerifyOptions = {},
  words?: readonly VerifyWordTiming[],
): VerifyReport {
  const hardWer = options.hardWerThreshold ?? 0.1;
  const softWer = options.softWerThreshold ?? 0.08;
  const softTokens = new Set(
    (options.softTokens ?? []).flatMap((t) =>
      normalizeForVerify(t).map((token) => token.norm),
    ),
  );

  const intended = normalizeForVerify(intendedText);
  const heard = normalizeForVerify(heardText);
  const ops = align(intended, heard);
  const edits = ops.filter((op) => op.type !== "match").length;
  const wer = intended.length === 0 ? (heard.length === 0 ? 0 : 1) : edits / intended.length;

  const diffs: VerifyDiff[] = [];
  const tailDeletions = (() => {
    let count = 0;
    for (let k = ops.length - 1; k >= 0; k -= 1) {
      if (ops[k]!.type === "deletion") count += 1;
      else break;
    }
    return count;
  })();
  const cutOff = tailDeletions >= 2 && intended.length > 0;

  for (const op of ops) {
    if (op.type === "match") continue;
    if (op.type === "substitution") {
      if (isHardClass(op.intended) || isHardClass(op.heard)) {
        diffs.push({
          type: "substitution",
          tier: "hard",
          intended: op.intended?.norm,
          heard: op.heard?.norm,
          reason: "number/money/percent/date mismatch",
        });
      } else if (isSoftClass(op.intended, softTokens) || isSoftClass(op.heard, softTokens)) {
        diffs.push({
          type: "substitution",
          tier: "soft",
          intended: op.intended?.norm,
          heard: op.heard?.norm,
          reason: "brand/name spelling difference — ASR may be the one that misheard; human ear decides",
        });
      } else {
        diffs.push({
          type: "substitution",
          tier: wer > hardWer ? "hard" : "soft",
          intended: op.intended?.norm,
          heard: op.heard?.norm,
          reason: "word heard differently",
        });
      }
    } else if (op.type === "deletion") {
      const inTail = cutOff && op.intendedIndex >= intended.length - tailDeletions;
      if (inTail) continue; // reported once as cut-off below
      if (isHardClass(op.intended)) {
        diffs.push({
          type: "deletion",
          tier: "hard",
          intended: op.intended?.norm,
          reason: "number/money/percent/date not heard",
        });
      } else if (FUNCTION_WORDS.has(op.intended?.norm ?? "")) {
        diffs.push({
          type: "deletion",
          tier: "soft",
          intended: op.intended?.norm,
          reason: "function word not heard",
        });
      } else {
        diffs.push({
          type: "deletion",
          tier: "hard",
          intended: op.intended?.norm,
          reason: "dropped word",
        });
      }
    } else {
      // insertion
      if (isHardClass(op.heard)) {
        diffs.push({
          type: "insertion",
          tier: "hard",
          heard: op.heard?.norm,
          reason: "extra number/money/percent/date heard",
        });
      } else {
        diffs.push({
          type: "insertion",
          tier: "soft",
          heard: op.heard?.norm,
          reason: "extra word heard",
        });
      }
    }
  }

  if (cutOff) {
    diffs.push({
      type: "cut-off",
      tier: "hard",
      intended: intended
        .slice(intended.length - tailDeletions)
        .map((t) => t.norm)
        .join(" "),
      reason: "ending cut off — final words not heard",
    });
  }

  if (wer > hardWer && !diffs.some((d) => d.tier === "hard")) {
    diffs.push({
      type: "wer",
      tier: "hard",
      reason: `normalized WER ${(wer * 100).toFixed(1)}% above hard threshold ${(hardWer * 100).toFixed(0)}%`,
    });
  } else if (wer > softWer && diffs.length === 0) {
    diffs.push({
      type: "wer",
      tier: "soft",
      reason: `normalized WER ${(wer * 100).toFixed(1)}% above soft threshold ${(softWer * 100).toFixed(0)}%`,
    });
  }

  const verdict: VerifyVerdict = diffs.some((d) => d.tier === "hard")
    ? "hard"
    : diffs.length > 0
      ? "soft"
      : "pass";

  const report: VerifyReport = {
    verdict,
    score: Math.max(0, Math.round(100 * (1 - wer))),
    wer,
    intendedTokens: intended.map((t) => t.norm),
    heardTokens: heard.map((t) => t.norm),
    diffs,
  };
  if (words !== undefined) {
    report.words = smoothWordTimings(words);
  }
  return report;
}

/**
 * ASR word ends are often degenerate (end ≈ start). Smooth them for
 * subtitle use: each end is at least start + 80 ms, never past the next
 * word's start, and starts stay monotonic.
 */
export function smoothWordTimings(words: readonly VerifyWordTiming[]): VerifyWordTiming[] {
  const out: VerifyWordTiming[] = [];
  let lastStart = 0;
  words.forEach((word, index) => {
    const start = Math.max(word.start, lastStart);
    const nextStart = words[index + 1]?.start;
    let end = Math.max(word.end, start + 0.08);
    if (nextStart !== undefined && nextStart > start) {
      end = Math.min(end, nextStart);
    }
    if (end < start) end = start;
    out.push({ text: word.text, start, end });
    lastStart = start;
  });
  return out;
}

/** Human-readable per-segment report (intended, heard, diffs, verdict). */
export function formatVerifyReport(
  intendedText: string,
  heardText: string,
  report: VerifyReport,
): string {
  const lines: string[] = [];
  const label =
    report.verdict === "pass"
      ? "PASS"
      : report.verdict === "soft"
        ? "SOFT FLAG (human ear decides — do not auto-regenerate)"
        : "HARD FLAG (regenerate this segment, max 2 retries, then human ear)";
  lines.push(`Verify: ${label} — score ${report.score}/100, WER ${(report.wer * 100).toFixed(1)}%`);
  lines.push(`Intended: ${intendedText}`);
  lines.push(`Heard:    ${heardText}`);
  for (const diff of report.diffs) {
    const detail =
      diff.type === "substitution"
        ? `"${diff.intended ?? ""}" heard as "${diff.heard ?? ""}"`
        : diff.type === "deletion" || diff.type === "cut-off"
          ? `"${diff.intended ?? ""}" not heard`
          : diff.type === "insertion"
            ? `extra "${diff.heard ?? ""}" heard`
            : diff.reason;
    lines.push(`  [${diff.tier.toUpperCase()}] ${diff.type}: ${detail} (${diff.reason})`);
  }
  if (report.diffs.length === 0) {
    lines.push("  No differences after normalization.");
  }
  return lines.join("\n");
}
