import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { NARRATION_MODES, listModes, resolvePackageRoot } from "../src/prompts.js";
import { OUTPUT_PROFILES, prepareTts } from "../src/tts/index.js";

const pkgRoot = resolvePackageRoot();
const cliPath = join(pkgRoot, "dist", "cli.js");

function extractMarkdownTableRows(markdown: string, heading: string): Array<string[]> {
  const startIdx = markdown.indexOf(heading);
  assert.ok(startIdx !== -1, `Heading not found: ${heading}`);
  const afterHeading = markdown.slice(startIdx);
  const lines = afterHeading.split(/\r?\n/);

  const rows: Array<string[]> = [];
  let inTable = false;

  for (let i = 1; i < lines.length; i++) {
    const line = (lines[i] ?? "").trim();
    if (line.startsWith("|")) {
      inTable = true;
      if (/^\|[\s-:|]+\|$/.test(line)) {
        continue;
      }
      const cells = line
        .slice(1, -1)
        .split("|")
        .map((cell) => cell.trim());
      rows.push(cells);
    } else if (inTable) {
      break;
    }
  }

  // Drop header row
  return rows.slice(1);
}

describe("Docs-sync & honesty enforcement (README.md, README.fa.md, SKILL.md, package.json)", () => {
  it("enforces zero runtime dependencies and zero network APIs in src/", () => {
    const pkg = JSON.parse(readFileSync(join(pkgRoot, "package.json"), "utf8")) as {
      dependencies?: Record<string, string>;
    };
    assert.deepEqual(Object.keys(pkg.dependencies ?? {}), []);

    const walk = (dir: string): string[] => {
      const files: string[] = [];
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) {
          files.push(...walk(full));
        } else if (entry.name.endsWith(".ts")) {
          files.push(full);
        }
      }
      return files;
    };

    for (const file of walk(join(pkgRoot, "src"))) {
      const content = readFileSync(file, "utf8");
      assert.equal(/\bfetch\s*\(/.test(content), false, `Unexpected fetch() call in ${file}`);
      assert.equal(/from\s+["']node:https?["']/.test(content), false, `Unexpected HTTP import in ${file}`);
    }
  });

  it("verifies every deterministic Before/After example in README.md and README.fa.md matches live CLI output verbatim", () => {
    const readmeEn = readFileSync(join(pkgRoot, "README.md"), "utf8");
    const readmeFa = readFileSync(join(pkgRoot, "README.fa.md"), "utf8");

    const enRows = extractMarkdownTableRows(readmeEn, "## Verified Deterministic Before / After Outputs");
    const faRows = extractMarkdownTableRows(readmeFa, "## نمونه‌های واقعی و آزمایش‌شده (قبل و بعد)");

    assert.equal(enRows.length, 4, "Expected 4 deterministic verification rows in README.md");
    assert.equal(faRows.length, 4, "Expected 4 deterministic verification rows in README.fa.md");

    for (const rows of [enRows, faRows]) {
      for (const [label, rawInput, expectedCell] of rows) {
        assert.ok(label && rawInput && expectedCell);
        const isSsml = label.includes("ssml");
        const cliArgs = isSsml ? ["--profile", "ssml", rawInput] : [rawInput];
        const actual = execFileSync(process.execPath, [cliPath, ...cliArgs], {
          encoding: "utf8",
          windowsHide: true,
        }).trim();

        const normalizedActual = isSsml ? actual.replace(/\n\s*/g, "") : actual;
        const normalizedExpected = expectedCell.replace(/^`|`$/g, "").trim();

        assert.equal(
          normalizedActual,
          normalizedExpected,
          `Documented example mismatch for "${label}".\nActual:   ${normalizedActual}\nExpected: ${normalizedExpected}`,
        );
      }
    }
  });

  it("verifies documented modes and output profiles match single source of truth 1-to-1", () => {
    const readmeEn = readFileSync(join(pkgRoot, "README.md"), "utf8");
    const readmeFa = readFileSync(join(pkgRoot, "README.fa.md"), "utf8");
    const skillMd = readFileSync(join(pkgRoot, "SKILL.md"), "utf8");

    const expectedModes = [...NARRATION_MODES].sort();
    assert.deepEqual(listModes(), expectedModes);

    const enModes = extractMarkdownTableRows(readmeEn, "## Narration Modes")
      .map((r) => (r[0] ?? "").replace(/`/g, ""))
      .sort();
    const faModes = extractMarkdownTableRows(readmeFa, "## سبک‌های نریشن")
      .map((r) => (r[0] ?? "").replace(/`/g, ""))
      .sort();
    const skillModes = extractMarkdownTableRows(skillMd, "## Step 1 — Pick a Narration Mode")
      .map((r) => (r[0] ?? "").replace(/`/g, ""))
      .sort();

    assert.deepEqual(enModes, expectedModes);
    assert.deepEqual(faModes, expectedModes);
    assert.deepEqual(skillModes, expectedModes);

    const expectedProfiles = [...OUTPUT_PROFILES].sort();
    const enProfiles = extractMarkdownTableRows(readmeEn, "## Output Profiles")
      .map((r) => (r[0] ?? "").replace(/`/g, ""))
      .sort();
    const faProfiles = extractMarkdownTableRows(readmeFa, "## قالب‌های خروجی")
      .map((r) => (r[0] ?? "").replace(/`/g, ""))
      .sort();

    assert.deepEqual(enProfiles, expectedProfiles);
    assert.deepEqual(faProfiles, expectedProfiles);

    // Ensure README never advertises the broken bare "npx ravan " install command
    assert.equal(/^\s*npx ravan\b/m.test(readmeEn), false, "README.md must not advertise bare npx ravan");
    assert.equal(/^\s*npx ravan\b/m.test(readmeFa), false, "README.fa.md must not advertise bare npx ravan");
  });

  it("executes the documented library snippet cleanly", () => {
    const text = prepareTts(
      "نسخه 3.5 ابزار AI روی GitHub با قیمت $50 منتشر شد (15% سریع‌تر) #AI",
      { glossary: { Ravan: "رَوان" } },
    );
    assert.ok(text.includes("سه ممیز پنج"));
    assert.ok(text.includes("اِی‌آی"));
    assert.ok(text.includes("گیت‌هاب"));
    assert.ok(text.includes("پنجاه دلار"));
    assert.ok(text.includes("پانزده درصد"));
  });
});
