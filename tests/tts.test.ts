import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { normalizeForTts } from "../src/normalizer/index.js";
import { resolvePackageRoot } from "../src/prompts.js";
import {
  applyPhoneticGlossary,
  checkPersianTtsQuality,
  decimalToPersianWords,
  expandNumbersToPersian,
  integerToPersianWords,
  ordinalToPersianWords,
  prepareTts,
  shapeProsody,
  stripVisualArtifacts,
} from "../src/tts/index.js";

describe("TTS orthographic normalizer (normalizeForTts)", () => {
  it("fixes Arabic chars, kashida, invisible junk, and ZWNJ while preserving diacritics", () => {
    const input =
      "\uFEFFدر این مُلک، كتاب ها و برنامه های جديد می شود سریع تر به روزرسانی شد و خانه ام آماده است.";
    const output = normalizeForTts(input);
    assert.equal(
      output,
      "در این مُلک، کتاب\u200Cها و برنامه\u200Cهای جدید می\u200Cشود سریع\u200Cتر به\u200Cروزرسانی شد و خانه\u200Cام آماده است.",
    );
  });

  it("does not split ordinary Persian nouns starting with mi", () => {
    const input = "میز، میوه، میدان، میلاد و تحقیق میدانی سالم می مانند.";
    assert.equal(normalizeForTts(input), "میز، میوه، میدان، میلاد و تحقیق میدانی سالم می\u200Cمانند.");
  });
});

describe("TTS numbers, dates, units, fractions, ratios, and phones (numbers.ts)", () => {
  it("converts integers, ordinals, and decimals to natural Persian words", () => {
    assert.equal(integerToPersianWords(0), "صفر");
    assert.equal(integerToPersianWords(15), "پانزده");
    assert.equal(integerToPersianWords(1000), "هزار");
    assert.equal(integerToPersianWords(1405), "هزار و چهارصد و پنج");
    assert.equal(integerToPersianWords(2026), "دو هزار و بیست و شش");
    assert.equal(integerToPersianWords(-42), "منفی چهل و دو");

    assert.equal(ordinalToPersianWords(1), "یکم");
    assert.equal(ordinalToPersianWords(3), "سوم");
    assert.equal(ordinalToPersianWords(29), "بیست و نهم");
    assert.equal(ordinalToPersianWords(30), "سی\u200Cام");

    assert.equal(decimalToPersianWords("3.5"), "سه ممیز پنج");
    assert.equal(decimalToPersianWords("12.05"), "دوازده ممیز صفر پنج");
  });

  it("expands percentages, currencies, times, 24/7, dates, units, fractions, ratios, and phones", () => {
    assert.equal(
      expandNumbersToPersian("در تاریخ 1405/09/29 نرخ رشد 15% و امتیاز 3.5 با قیمت $50 ثبت شد."),
      "در تاریخ بیست و نهم آذر\u0650 هزار و چهارصد و پنج نرخ رشد پانزده درصد و امتیاز سه ممیز پنج با قیمت پنجاه دلار ثبت شد.",
    );

    assert.equal(
      expandNumbersToPersian("پشتیبانی 24/7 از ساعت 14:30 با نسبت 16:9 و سرعت 60fps و 16GB فعال است."),
      "پشتیبانی بیست و چهار ساعته از ساعت چهارده و سی دقیقه با نسبت شانزده به نه و سرعت شصت فریم بر ثانیه و شانزده گیگابایت فعال است.",
    );

    assert.equal(
      expandNumbersToPersian("بازه 1404/01/01 - 1404/01/15 با مقدار 3/4 و تماس 0912-345-6789"),
      "بازه از یکم فروردین\u0650 هزار و چهارصد و چهار تا پانزدهم فروردین\u0650 هزار و چهارصد و چهار با مقدار سه\u200Cچهارم و تماس صفر نهصد و دوازده، سیصد و چهل و پنج، شصت و هفت، هشتاد و نه",
    );
  });
});

describe("TTS phonetic map (phonetics.ts)", () => {
  it("replaces common English acronyms while respecting word boundaries", () => {
    const input = "Email stays intact while AI, API, ChatGPT, LLM, UI/UX, SaaS, GPU, and GitHub expand.";
    const output = applyPhoneticGlossary(input);

    assert.ok(output.includes("Email"));
    assert.ok(output.includes("اِی‌آی"));
    assert.ok(output.includes("اِی‌پی‌آی"));
    assert.ok(output.includes("چَت‌جی‌پی‌تی"));
    assert.ok(output.includes("اِل‌اِل‌اِم"));
    assert.ok(output.includes("یوآی و یوایکس"));
    assert.ok(output.includes("سَس"));
    assert.ok(output.includes("جی‌پی‌یو"));
    assert.ok(output.includes("گیت‌هاب"));
  });

  it("supports custom phonetic overrides", () => {
    const output = applyPhoneticGlossary("ابزار Ravan برای AI آماده است.", { Ravan: "رَوان" });
    assert.equal(output, "ابزار رَوان برای اِی‌آی آماده است.");
  });
});

describe("TTS prosody shaping & artifact cleanup (prosody.ts)", () => {
  it("strips Markdown syntax, fenced code, URLs, emojis, and hashtags", () => {
    const raw = [
      "## **معرفی ابزار جدید** 🚀🔥",
      "برای جزئیات [اینجا کلیک کنید](https://example.com/2026) یا https://test.dev را ببینید.",
      "```ts",
      "const hidden = 123;",
      "```",
      "ارتباط: team@example.com #AI #هوش_مصنوعی",
    ].join("\n");

    const stripped = stripVisualArtifacts(raw, {
      stripEmojis: true,
      stripUrls: true,
      stripHashtags: true,
    });

    assert.ok(!stripped.includes("##"));
    assert.ok(!stripped.includes("**"));
    assert.ok(!stripped.includes("🚀"));
    assert.ok(!stripped.includes("https://"));
    assert.ok(!stripped.includes("const hidden"));
    assert.ok(!stripped.includes("#AI"));
    assert.ok(stripped.includes("معرفی ابزار جدید"));
    assert.ok(stripped.includes("اینجا کلیک کنید"));
  });

  it("converts visual punctuation to spoken pauses and splits long sentences cleanly", () => {
    const raw =
      "این یک توضیح طولانی است (با نکته اضافی)؛ که شامل عبارت اول و عبارت دوم و عبارت سوم و همچنین توضیحات بیشتر درباره نحوه عملکرد مدل صوتی در جملات بسیار بلند بدون مکث تنفسی است.";
    const shaped = shapeProsody(raw, { maxClauseWords: 10 });

    assert.ok(!shaped.includes("("));
    assert.ok(!shaped.includes("؛"));
    assert.equal(checkPersianTtsQuality(shaped).ready, true);
  });
});

describe("prepareTts, checkPersianTtsQuality, and internal verification helper", () => {
  it("prepares the canonical verification sentence to score 100", () => {
    const input = "در تاریخ 1405/09/29 هزینه API حدود 15% (معادل $50) کمتر شد!";
    const output = prepareTts(input);

    assert.ok(output.includes("بیست و نهم آذر\u0650 هزار و چهارصد و پنج"));
    assert.ok(output.includes("اِی‌پی‌آی"));
    assert.ok(output.includes("پانزده درصد"));
    assert.ok(output.includes("پنجاه دلار"));

    const report = checkPersianTtsQuality(output);
    assert.equal(report.ready, true);
    assert.equal(report.score, 100);
  });

  it("flags unexpanded numbers, raw English, Arabic chars, visual artifacts, and missing pauses", () => {
    const messy =
      "در دنیای امروز كتاب ها درباره AI و API در سال 2026 نشان می دهد که اگر یک جمله بسیار طولانی بدون هیچ مکث و ویرگول و نقطه پشت سر هم ادامه پیدا کند و هیچ جای تنفسی برای گوینده باقی نگذارد صدای خروجی کاملاً خراب و رباتی و غیرطبیعی خواهد شد (15%) #AI";
    const report = checkPersianTtsQuality(messy);

    assert.equal(report.ready, false);
    assert.ok(report.score < 50);
    assert.ok(report.summary.unexpandedNumbers >= 2);
    assert.ok(report.summary.rawEnglish >= 2);
    assert.ok(report.summary.arabicChars >= 1);
    assert.ok(report.summary.missingZwnj >= 2);
    assert.ok(report.summary.visualArtifacts >= 2);
    assert.ok(report.summary.missingPauses >= 1);
  });

  it("runs prepare and check via the minimal internal helper on files", () => {
    const cliPath = join(resolvePackageRoot(), "dist", "cli.js");
    const dir = mkdtempSync(join(tmpdir(), "ravan-verify-"));
    try {
      const inFile = join(dir, "draft.txt");
      const outFile = join(dir, "clean.txt");
      writeFileSync(inFile, "در تاریخ 1405/09/29 هزینه API حدود 15% (معادل $50) کمتر شد!", "utf8");

      execFileSync(process.execPath, [cliPath, "prepare", "--file", inFile, "--output", outFile], {
        encoding: "utf8",
        windowsHide: true,
      });

      const prepared = readFileSync(outFile, "utf8").trim();
      assert.ok(prepared.includes("پنجاه دلار"));

      const checkOut = execFileSync(process.execPath, [cliPath, "check", "--file", outFile], {
        encoding: "utf8",
        windowsHide: true,
      });
      assert.ok(checkOut.includes("Score: 100/100 (READY)"));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
