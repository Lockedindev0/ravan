#!/usr/bin/env node
/**
 * Reproducible evaluation benchmark runner for evals/cases.json.
 * Measures actual deterministic preprocessing scores (before vs. after) and target
 * readiness across all narration modes, outputting evals/report.json and evals/REPORT.md.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { isValidMode, listModes, resolvePackageRoot } from "./prompts.js";
import { checkPersianTtsQuality, prepareTtsDetailed } from "./tts/index.js";

interface EvalCaseFixture {
  id: string;
  mode: string;
  category: string;
  input: string;
  target: string;
  checks: string[];
}

interface EvalSuiteFile {
  version: string;
  description: string;
  cases: EvalCaseFixture[];
}

export interface BenchmarkCaseResult {
  id: string;
  mode: string;
  category: string;
  inputScore: number;
  preparedScore: number;
  scoreGain: number;
  preparedReady: boolean;
  targetScore: number;
  targetReady: boolean;
  changesApplied: number;
  remainingIssues: number;
  passed: boolean;
}

export interface BenchmarkReport {
  suiteVersion: string;
  totalCases: number;
  modesCovered: string[];
  averageInputScore: number;
  averagePreparedScore: number;
  averageScoreGain: number;
  preparedReadyCount: number;
  targetReadyCount: number;
  passRatePercent: number;
  allPassed: boolean;
  cases: BenchmarkCaseResult[];
}

export function runEvalBenchmark(rootDir?: string): BenchmarkReport {
  const pkgRoot = rootDir ?? resolvePackageRoot();
  const casesPath = join(pkgRoot, "evals", "cases.json");
  const suite = JSON.parse(readFileSync(casesPath, "utf8")) as EvalSuiteFile;

  const results: BenchmarkCaseResult[] = [];
  const modesSet = new Set<string>();

  for (const item of suite.cases) {
    if (!isValidMode(item.mode)) {
      throw new Error(`Invalid mode "${item.mode}" in eval case "${item.id}".`);
    }
    modesSet.add(item.mode);

    const inputQuality = checkPersianTtsQuality(item.input);
    const prepared = prepareTtsDetailed(item.input);
    const targetQuality = checkPersianTtsQuality(item.target);

    const scoreGain = prepared.quality.score - inputQuality.score;
    const passed =
      prepared.quality.ready &&
      targetQuality.ready &&
      prepared.quality.score >= inputQuality.score;

    results.push({
      id: item.id,
      mode: item.mode,
      category: item.category,
      inputScore: inputQuality.score,
      preparedScore: prepared.quality.score,
      scoreGain,
      preparedReady: prepared.quality.ready,
      targetScore: targetQuality.score,
      targetReady: targetQuality.ready,
      changesApplied: prepared.changes.length,
      remainingIssues: prepared.quality.summary.totalIssues,
      passed,
    });
  }

  const total = results.length;
  const sum = (fn: (r: BenchmarkCaseResult) => number): number =>
    results.reduce((acc, item) => acc + fn(item), 0);

  const averageInputScore = total > 0 ? Number((sum((r) => r.inputScore) / total).toFixed(1)) : 0;
  const averagePreparedScore =
    total > 0 ? Number((sum((r) => r.preparedScore) / total).toFixed(1)) : 0;
  const averageScoreGain = Number((averagePreparedScore - averageInputScore).toFixed(1));
  const preparedReadyCount = results.filter((r) => r.preparedReady).length;
  const targetReadyCount = results.filter((r) => r.targetReady).length;
  const passedCount = results.filter((r) => r.passed).length;
  const passRatePercent = total > 0 ? Number(((passedCount / total) * 100).toFixed(1)) : 0;

  const expectedModes = listModes();
  const modesCovered = [...modesSet].sort();
  const allModesCovered = expectedModes.every((m) => modesSet.has(m));

  return {
    suiteVersion: suite.version,
    totalCases: total,
    modesCovered,
    averageInputScore,
    averagePreparedScore,
    averageScoreGain,
    preparedReadyCount,
    targetReadyCount,
    passRatePercent,
    allPassed: passedCount === total && allModesCovered,
    cases: results,
  };
}

function renderMarkdownReport(report: BenchmarkReport): string {
  const lines: string[] = [
    "# Ravan Evaluation Benchmark Report",
    "",
    "Generated deterministically by `npm run bench` from `evals/cases.json`.",
    "",
    "## Summary",
    "",
    "| Metric | Measured Value |",
    "| --- | --- |",
    `| Suite Version | \`${report.suiteVersion}\` |`,
    `| Total Cases | ${report.totalCases} |`,
    `| Modes Covered | ${report.modesCovered.length} (${report.modesCovered.join(", ")}) |`,
    `| Average Raw Input Readiness | ${report.averageInputScore}/100 |`,
    `| Average After-Ravan Readiness | ${report.averagePreparedScore}/100 (+${report.averageScoreGain}) |`,
    `| Deterministic Ready Rate | ${report.preparedReadyCount}/${report.totalCases} |`,
    `| Reference Target Ready Rate | ${report.targetReadyCount}/${report.totalCases} |`,
    `| Overall Pass Rate | ${report.passRatePercent}% |`,
    "",
    "## Per-Case Breakdown",
    "",
    "| Case ID | Mode | Raw Score | Prepared Score | Target Score | Changes | Status |",
    "| --- | --- | --- | --- | --- | --- | --- |",
  ];

  for (const item of report.cases) {
    lines.push(
      `| \`${item.id}\` | \`${item.mode}\` | ${item.inputScore} | ${item.preparedScore} | ${item.targetScore} | ${item.changesApplied} | ${item.passed ? "PASS" : "FAIL"} |`,
    );
  }

  lines.push("");
  return lines.join("\n");
}

const isDirectEntry =
  process.argv[1] !== undefined &&
  fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase();

if (isDirectEntry) {
  const writeFiles = process.argv.includes("--write");
  const report = runEvalBenchmark();
  const pkgRoot = resolvePackageRoot();

  if (writeFiles) {
    writeFileSync(
      join(pkgRoot, "evals", "report.json"),
      `${JSON.stringify(report, null, 2)}\n`,
      "utf8",
    );
    writeFileSync(join(pkgRoot, "evals", "REPORT.md"), renderMarkdownReport(report), "utf8");
  }

  process.stdout.write(
    `Ravan Eval Benchmark: ${report.totalCases} cases across ${report.modesCovered.length} modes | ` +
      `Avg score ${report.averageInputScore} -> ${report.averagePreparedScore} (+${report.averageScoreGain}) | ` +
      `Pass rate: ${report.passRatePercent}%\n`,
  );

  if (!report.allPassed) {
    const failed = report.cases.filter((c) => !c.passed);
    process.stderr.write(`Benchmark failed for ${failed.length} case(s): ${failed.map((f) => f.id).join(", ")}\n`);
    process.exitCode = 1;
  }
}
