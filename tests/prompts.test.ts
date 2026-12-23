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

    for (const mode of NARRATION_MODES) {
      const prompt = assembleTtsPrompt({ mode, customRules: 'Pronounce "Ravan" as "رَوان".' });
      assert.ok(prompt.includes(`\`${mode}\``));
      assert.ok(prompt.includes("رَوان"));
    }

    assert.throws(() => assembleTtsPrompt({ mode: "unknown" }), /Unknown narration mode/);
  });

  it("9. assembled prompt includes surgical-diacritics and ElevenLabs rules and drops legacy over-Ezafe/هٔ instructions", () => {
    const coreOnly = assembleTtsPrompt();
    assert.ok(coreOnly.includes("Diacritics are a correction, not a decoration."));
    assert.ok(coreOnly.includes("elevenlabs-v3"));
    assert.ok(coreOnly.includes("elevenlabs-v2"));
    assert.ok(coreOnly.includes("[softly]"));
    assert.ok(coreOnly.includes('<break time="0.5s" />'));
    assert.ok(!coreOnly.includes("Explicitly mark Ezafe kasra"));
    assert.ok(!coreOnly.includes("Use `ٔ` (hamza above silent `ه`)"));

    const casualPrompt = assembleTtsPrompt({ mode: "casual" });
    assert.ok(casualPrompt.includes("زیرا"));
    assert.ok(casualPrompt.includes("چون"));

    const proPrompt = assembleTtsPrompt({ mode: "pro" });
    assert.ok(!proPrompt.includes("زیرا → چون"));
  });

  it("verifies every plain and ElevenLabs example in SKILL.md passes checkPersianTtsQuality", () => {
    const skillText = readFileSync(join(pkgRoot, "SKILL.md"), "utf8").replace(/\r\n/g, "\n");
    assert.ok(skillText.startsWith("---\nname: ravan-persian-tts\n"));
    assert.ok(skillText.includes("Diacritics are a correction, not a decoration."));
    assert.ok(!skillText.includes("On silent-ه heads: `تجربهٔ`"));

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
      assert.equal(report.summary.overDiacritized, 0);
      assert.equal(report.summary.hehHamza, 0);
    }

    const v3Match = /^- ElevenLabs v3:\s*`([^`\n]+)`$/m.exec(skillText);
    assert.ok(v3Match?.[1], "Expected ElevenLabs v3 example in SKILL.md");
    const v3Report = checkPersianTtsQuality(v3Match[1], { format: "elevenlabs-v3" });
    assert.equal(v3Report.ready, true, `SKILL.md v3 example failed: ${JSON.stringify(v3Report.issues)}`);
    assert.equal(v3Report.score, 100);

    const v2Match = /^- ElevenLabs v2:\s*`([^`\n]+)`$/m.exec(skillText);
    assert.ok(v2Match?.[1], "Expected ElevenLabs v2 example in SKILL.md");
    const v2Report = checkPersianTtsQuality(v2Match[1], { format: "elevenlabs-v2" });
    assert.equal(v2Report.ready, true, `SKILL.md v2 example failed: ${JSON.stringify(v2Report.issues)}`);
    assert.equal(v2Report.score, 100);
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
