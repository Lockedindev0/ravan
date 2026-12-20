import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import {
  assembleTtsPrompt,
  isValidMode,
  listModes,
  resolvePackageRoot,
} from "../src/prompts.js";
import { checkPersianTtsQuality } from "../src/tts/index.js";

describe("Ravan TTS prompt assembler", () => {
  it("lists all seven narration modes", () => {
    const modes = listModes();
    assert.deepEqual(modes, [
      "casual",
      "commercial",
      "conversational",
      "educational",
      "news",
      "pro",
      "storytelling",
    ]);
    for (const mode of modes) {
      assert.equal(isValidMode(mode), true);
    }
    assert.equal(isValidMode("nonexistent"), false);
  });

  it("loads core.md alone when no mode is specified", () => {
    const prompt = assembleTtsPrompt();
    assert.ok(prompt.includes("Persian Speech, Pronunciation & TTS Narration Master Prompt"));
    assert.ok(prompt.includes("Explicit Ezafe"));
    assert.ok(!prompt.includes("# Narration Mode:"));
  });

  it("composes core.md with any narration mode and injects custom rules", () => {
    const prompt = assembleTtsPrompt({
      mode: "storytelling",
      customRules: 'Always pronounce "Ravan" as "رَوان".',
    });

    assert.ok(prompt.includes("Persian Speech, Pronunciation & TTS Narration Master Prompt"));
    assert.ok(prompt.includes("Narration Mode: Storytelling & Cinema"));
    assert.ok(prompt.includes("# Custom Pronunciation & Project Rules"));
    assert.ok(prompt.includes("رَوان"));
  });

  it("throws a descriptive error for unknown or invalid mode names", () => {
    assert.throws(() => assembleTtsPrompt({ mode: "unknown-mode" }), /Unknown narration mode/);
    assert.throws(() => assembleTtsPrompt({ mode: "../escape" }), /Invalid narration mode/);
  });

  it("validates evals/cases.json Persian TTS benchmark fixtures across all seven modes", () => {
    const evalsPath = join(resolvePackageRoot(), "evals", "cases.json");
    const raw = JSON.parse(readFileSync(evalsPath, "utf8")) as {
      cases: Array<{
        id: string;
        mode: string;
        input: string;
        target: string;
        checks: string[];
      }>;
    };

    assert.ok(raw.cases.length >= 13);
    const seenModes = new Set<string>();

    for (const item of raw.cases) {
      assert.equal(isValidMode(item.mode), true, `Invalid mode on ${item.id}`);
      seenModes.add(item.mode);
      const report = checkPersianTtsQuality(item.target);
      assert.equal(
        report.ready,
        true,
        `Eval target failed TTS quality lint for ${item.id}: ${JSON.stringify(report.issues)}`,
      );
    }

    assert.equal(seenModes.size, 7, "Eval suite should cover all 7 narration modes");
  });
});
