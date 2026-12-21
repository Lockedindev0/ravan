import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import {
  NARRATION_MODES,
  assembleTtsPrompt,
  isValidMode,
  listModes,
  resolvePackageRoot,
} from "../src/prompts.js";
import { checkPersianTtsQuality } from "../src/tts/index.js";

const pkgRoot = resolvePackageRoot();

describe("Ravan skill prompts and SKILL.md verification", () => {
  it("ships only the three modes: casual, conversational, and pro", () => {
    const modes = listModes();
    assert.deepEqual(modes, ["casual", "conversational", "pro"]);
    assert.deepEqual([...NARRATION_MODES].sort(), modes);
    assert.equal(isValidMode("casual"), true);
    assert.equal(isValidMode("pro"), true);
    assert.equal(isValidMode("conversational"), true);
    assert.equal(isValidMode("nonexistent"), false);
  });

  it("composes prompts/core.md with each mode and optional custom rules", () => {
    const coreOnly = assembleTtsPrompt();
    assert.ok(coreOnly.includes("Persian Speech, Pronunciation & TTS Narration Master Prompt"));
    assert.ok(coreOnly.includes("Explicit Ezafe"));

    for (const mode of NARRATION_MODES) {
      const prompt = assembleTtsPrompt({ mode, customRules: 'Pronounce "Ravan" as "رَوان".' });
      assert.ok(prompt.includes(`\`${mode}\``));
      assert.ok(prompt.includes("رَوان"));
    }

    assert.throws(() => assembleTtsPrompt({ mode: "unknown" }), /Unknown narration mode/);
  });

  it("verifies every After example in SKILL.md passes checkPersianTtsQuality", () => {
    const skillText = readFileSync(join(pkgRoot, "SKILL.md"), "utf8").replace(/\r\n/g, "\n");
    assert.ok(skillText.startsWith("---\nname: ravan-persian-tts\n"));

    const afterMatches = [...skillText.matchAll(/^- After:\s*`?([^`\n]+?)`?$/gm)];
    assert.equal(afterMatches.length, 3, "Expected 3 After examples (casual, pro, conversational) in SKILL.md");

    for (const match of afterMatches) {
      const example = match[1] ?? "";
      const report = checkPersianTtsQuality(example);
      assert.equal(
        report.ready,
        true,
        `SKILL.md example failed quality check: "${example}" -> ${JSON.stringify(report.issues)}`,
      );
    }
  });

  it("enforces zero runtime dependencies and zero network calls in src/", () => {
    const pkg = JSON.parse(readFileSync(join(pkgRoot, "package.json"), "utf8")) as {
      dependencies?: Record<string, string>;
    };
    assert.deepEqual(Object.keys(pkg.dependencies ?? {}), []);

    const walk = (dir: string): string[] => {
      const out: string[] = [];
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) {
          out.push(...walk(full));
        } else if (entry.name.endsWith(".ts")) {
          out.push(full);
        }
      }
      return out;
    };

    for (const file of walk(join(pkgRoot, "src"))) {
      const content = readFileSync(file, "utf8");
      assert.equal(/\bfetch\s*\(/.test(content), false, `Unexpected fetch() in ${file}`);
      assert.equal(/from\s+["']node:https?["']/.test(content), false, `Unexpected HTTP import in ${file}`);
    }
  });
});
