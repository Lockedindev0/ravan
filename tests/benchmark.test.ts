import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { runEvalBenchmark, type BenchmarkReport } from "../src/bench.js";
import { resolvePackageRoot } from "../src/prompts.js";

describe("Reproducible evaluation benchmark (evals/cases.json)", () => {
  it("passes 100% of eval cases across all 7 narration modes with zero regressions", () => {
    const report = runEvalBenchmark();

    assert.equal(report.allPassed, true, `Benchmark failed: ${JSON.stringify(report.cases.filter((c) => !c.passed))}`);
    assert.equal(report.passRatePercent, 100);
    assert.equal(report.modesCovered.length, 7);
    assert.ok(report.averagePreparedScore >= 99);
    assert.ok(report.averageScoreGain > 40);
  });

  it("matches the committed evals/report.json snapshot", () => {
    const pkgRoot = resolvePackageRoot();
    const committed = JSON.parse(
      readFileSync(join(pkgRoot, "evals", "report.json"), "utf8"),
    ) as BenchmarkReport;
    const live = runEvalBenchmark(pkgRoot);

    assert.deepEqual(committed, live, "Committed evals/report.json is stale. Run `npm run bench`.");
  });
});
