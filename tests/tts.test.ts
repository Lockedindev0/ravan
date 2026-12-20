import assert from "node:assert/strict";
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
  loadGlossaryFile,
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

describe("TTS numbers converter (numbers.ts)", () => {
  it("converts integers and ordinals to natural Persian words", () => {
    assert.equal(integerToPersianWords(0), "صفر");
    assert.equal(integerToPersianWords(15), "پانزده");
    assert.equal(integerToPersianWords(1000), "هزار");
    assert.equal(integerToPersianWords(1405), "هزار و چهارصد و پنج");
    assert.equal(integerToPersianWords(2026), "دو هزار و بیست و شش");
    assert.equal(integerToPersianWords(1_000_000), "یک میلیون");
    assert.equal(integerToPersianWords(-42), "منفی چهل و دو");

    assert.equal(ordinalToPersianWords(1), "یکم");
    assert.equal(ordinalToPersianWords(3), "سوم");
    assert.equal(ordinalToPersianWords(23), "بیست و سوم");
    assert.equal(ordinalToPersianWords(29), "بیست و نهم");
    assert.equal(ordinalToPersianWords(30), "سی\u200Cام");
  });

  it("converts decimals including leading fractional zeros", () => {
    assert.equal(decimalToPersianWords("3.5"), "سه ممیز پنج");
    assert.equal(decimalToPersianWords("۳٫۲۵"), "سه ممیز بیست و پنج");
    assert.equal(decimalToPersianWords("12.05"), "دوازده ممیز صفر پنج");
  });

  it("expands percentages, currencies, times, 24/7, and Jalali/Gregorian slash dates", () => {
    assert.equal(
      expandNumbersToPersian("در تاریخ 1405/09/29 نرخ رشد 15% و امتیاز 3.5 با قیمت $50 ثبت شد."),
      "در تاریخ بیست و نهم آذر\u0650 هزار و چهارصد و پنج نرخ رشد پانزده درصد و امتیاز سه ممیز پنج با قیمت پنجاه دلار ثبت شد.",
    );

    assert.equal(
      expandNumbersToPersian("پشتیبانی 24/7 از ساعت 14:30 با هزینه 20€ و 100 USD فعال است."),
      "پشتیبانی بیست و چهار ساعته از ساعت چهارده و سی دقیقه با هزینه بیست یورو و صد دلار فعال است.",
    );

    assert.equal(
      expandNumbersToPersian("انتشار در 2026/05/14 با تخفیف ۱۲/۵٪ و سقف 1,200 کاربر"),
      "انتشار در چهاردهم مه\u0654 دو هزار و بیست و شش با تخفیف دوازده ممیز پنج درصد و سقف هزار و دویست کاربر",
    );
  });
});

describe("TTS phonetic glossary (phonetics.ts)", () => {
  it("replaces built-in AI/tech acronyms and brands while respecting word boundaries", () => {
    const input =
      "با AI و API در ChatGPT و LLM طراحی UI/UX روی GitHub و ابزارهای SaaS با GPU سریع‌تر می‌شود.";
    const output = applyPhoneticGlossary(input);

    assert.ok(output.includes("اِی‌آی"));
    assert.ok(output.includes("اِی‌پی‌آی"));
    assert.ok(output.includes("چَت‌جی‌پی‌تی"));
    assert.ok(output.includes("اِل‌اِل‌اِم"));
    assert.ok(output.includes("یوآی و یوایکس"));
    assert.ok(output.includes("گیت‌هاب"));
    assert.ok(output.includes("سَس"));
    assert.ok(output.includes("جی‌پی‌یو"));
  });

  it("does not corrupt Latin words that merely contain an acronym substring", () => {
    const input = "Email and Main Post stay untouched while AI and OS expand.";
    const output = applyPhoneticGlossary(input);
    assert.ok(output.includes("Email"));
    assert.ok(output.includes("Main"));
    assert.ok(output.includes("Post"));
    assert.ok(output.includes("اِی‌آی"));
    assert.ok(output.includes("اُاِس"));
  });

  it("supports custom glossary overrides and loads JSON glossary files safely", () => {
    const dir = mkdtempSync(join(tmpdir(), "ravan-glossary-"));
    try {
      const glossaryPath = join(dir, "custom.json");
      writeFileSync(
        glossaryPath,
        JSON.stringify({
          Ravan: "رَوان",
          AI: "هوشِ مصنوعی",
        }),
        "utf8",
      );

      const loaded = loadGlossaryFile(glossaryPath);
      const output = applyPhoneticGlossary("ابزار Ravan برای AI ساخته شده است.", loaded);
      assert.equal(output, "ابزار رَوان برای هوشِ مصنوعی ساخته شده است.");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("TTS prosody shaping & artifact cleanup (prosody.ts)", () => {
  it("strips Markdown syntax, fenced code, URLs, emojis, and hashtags", () => {
    const raw = [
      "## **معرفی ابزار جدید** 🚀🔥",
      "برای جزئیات [اینجا کلیک کنید](https://example.com/2026) یا به https://test.dev سر بزنید.",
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
    assert.ok(!stripped.includes("team@example.com"));
    assert.ok(!stripped.includes("#AI"));
    assert.ok(!stripped.includes("#هوش_مصنوعی"));
    assert.ok(stripped.includes("معرفی ابزار جدید"));
    assert.ok(stripped.includes("اینجا کلیک کنید"));
  });

  it("converts visual punctuation to spoken pauses and splits overly long clauses safely", () => {
    const raw =
      "این یک توضیح طولانی است (با نکته اضافی)؛ که شامل عبارت اول و عبارت دوم و عبارت سوم و همچنین توضیحات بیشتر درباره نحوه عملکرد مدل صوتی در جملات بسیار بلند بدون مکث تنفسی است.";
    const shaped = shapeProsody(raw, { maxClauseWords: 10 });

    assert.ok(!shaped.includes("("));
    assert.ok(!shaped.includes(")"));
    assert.ok(!shaped.includes("؛"));
    const pauseCount = (shaped.match(/[،.]/g) ?? []).length;
    assert.ok(pauseCount >= 3, `Expected >= 3 breath pauses, got: ${shaped}`);
  });
});

describe("prepareTts, checkPersianTtsQuality, and root SKILL.md", () => {
  it("prepares a clean TTS-ready script that passes checkPersianTtsQuality", () => {
    const input =
      "🚀 **گزارش 1405/09/29:** در این مُلک، ابزارِ هوشِ مصنوعیِ جدید در ChatGPT هزینه API را 15% (معادل $50) کاهش داد! https://example.com #AI";
    const output = prepareTts(input);

    assert.ok(output.includes("بیست و نهم آذر\u0650 هزار و چهارصد و پنج"));
    assert.ok(output.includes("مُلک"));
    assert.ok(output.includes("هوشِ مصنوعیِ جدید"));
    assert.ok(output.includes("چَت‌جی‌پی‌تی"));
    assert.ok(output.includes("اِی‌پی‌آی"));
    assert.ok(output.includes("پانزده درصد"));
    assert.ok(output.includes("پنجاه دلار"));

    const report = checkPersianTtsQuality(output);
    assert.equal(report.ready, true, `Expected TTS-ready output, got issues: ${JSON.stringify(report.issues)}`);
    assert.equal(report.score, 100);
  });

  it("flags unexpanded numbers, raw English, Arabic chars, visual artifacts, and breath-breaking sentences", () => {
    const messy =
      "🚀 در دنیای امروز كتاب ها درباره AI و API در سال 2026 نشان می دهد که اگر یک جمله بسیار طولانی بدون هیچ مکث و ویرگول و نقطه پشت سر هم ادامه پیدا کند و هیچ جای تنفسی برای گوینده باقی نگذارد صدای خروجی کاملاً خراب و رباتی و غیرطبیعی خواهد شد (15%) #AI";
    const report = checkPersianTtsQuality(messy);

    assert.equal(report.ready, false);
    assert.ok(report.score < 50);
    assert.ok(report.summary.unexpandedNumbers >= 2);
    assert.ok(report.summary.rawEnglish >= 2);
    assert.ok(report.summary.arabicChars >= 1);
    assert.ok(report.summary.missingZwnj >= 2);
    assert.ok(report.summary.visualArtifacts >= 3);
    assert.ok(report.summary.missingPauses >= 1);
  });

  it("keeps root SKILL.md and integrations/SKILL.md synchronized", () => {
    const root = resolvePackageRoot();
    const rootSkill = readFileSync(join(root, "SKILL.md"), "utf8");
    const integrationSkill = readFileSync(join(root, "integrations", "SKILL.md"), "utf8");
    assert.equal(rootSkill, integrationSkill);
    assert.ok(rootSkill.startsWith("---\nname: ravan-persian-tts\n"));
  });
});
