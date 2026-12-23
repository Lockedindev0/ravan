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

describe("v1.2 surgical diacritics, ElevenLabs formats, هٔ safety, and smart English", () => {
  const GOLDEN_DEMO_BEFORE =
    "در تاریخ 1405/09/29 هزینهٔ استفاده از API برای کاربران ChatGPT، 15% کمتر شد و به $50 رسید. در همین دور، ملک دستور داد زمین‌های کشت در سراسر ملک آباد شوند.";
  const GOLDEN_DEMO_AFTER_PLAIN =
    "در بیست و نهم آذر هزار و چهارصد و پنج، هزینه‌ی استفاده از ای‌پی‌آی برای کاربران چت‌جی‌پی‌تی پانزده درصد کمتر شد و به پنجاه دلار رسید. در همین دَور، مَلِک دستور داد زمین‌های کِشت در سراسر مُلک آباد شوند.";

  it("1. flags a heavily vocalized Persian passage (12+ words) as over_diacritized without a clean score", () => {
    const heavilyVocalized =
      "اِمروز می‌خوام دَرباره‌یِ مُهم‌ترین نُکته‌یِ این ویدیو صُحبت کُنم که واقعاً کاربُردی هَست.";
    const report = checkPersianTtsQuality(heavilyVocalized);

    assert.ok(report.summary.overDiacritized >= 1);
    assert.ok(report.issues.some((i) => i.category === "over_diacritized"));
    assert.ok(report.score < 100, `Expected penalized score, got ${report.score}`);
    assert.ok(report.score >= 70, `Expected graduated capped penalty, got ${report.score}`);
  });

  it("2. passes surgical passages with only true homograph marks (including golden demo) cleanly", () => {
    const surgicalPro =
      "در این دَور جدید، مَلِک دستور داد زمین‌های کِشت در سراسر مُلک آباد شوند. هدف این کار، پانزده درصد افزایش در بُرد نهایی بود.";
    const proReport = checkPersianTtsQuality(surgicalPro);
    assert.equal(proReport.summary.overDiacritized, 0);
    assert.equal(proReport.ready, true);
    assert.equal(proReport.score, 100);

    const demoAfterReport = checkPersianTtsQuality(GOLDEN_DEMO_AFTER_PLAIN);
    assert.equal(demoAfterReport.summary.overDiacritized, 0);
    assert.equal(demoAfterReport.ready, true);
    assert.equal(demoAfterReport.score, 100);

    const demoBeforeReport = checkPersianTtsQuality(GOLDEN_DEMO_BEFORE);
    assert.equal(demoBeforeReport.ready, false);
    assert.ok(demoBeforeReport.summary.unexpandedNumbers >= 3);
    assert.ok(demoBeforeReport.summary.rawEnglish >= 2);
    assert.ok(demoBeforeReport.summary.hehHamza >= 1);
  });

  it("3. does not penalize a short homograph-dense sentence (< 12 words) by density alone", () => {
    const shortDense = "در این دَور، مَلِک کِشت و مُلک و بُرد را دید.";
    const report = checkPersianTtsQuality(shortDense);

    assert.equal(report.summary.overDiacritized, 0);
    assert.equal(report.ready, true);
    assert.equal(report.score, 100);
  });

  it("4. passes valid elevenlabs-v3 Audio Tags in elevenlabs-v3 and flags them in plain format", () => {
    const v3Text =
      "[softly] در این دَور جدید، مَلِک دستور داد زمین‌های کِشت در سراسر مُلک آباد شوند. [pause] هدف این کار، پانزده درصد افزایش در بُرد نهایی بود.";

    const v3Report = checkPersianTtsQuality(v3Text, { format: "elevenlabs-v3" });
    assert.equal(v3Report.ready, true, `Unexpected v3 issues: ${JSON.stringify(v3Report.issues)}`);
    assert.equal(v3Report.score, 100);
    assert.equal(v3Report.summary.formatTags, 0);

    const plainReport = checkPersianTtsQuality(v3Text, { format: "plain" });
    assert.equal(plainReport.ready, false);
    assert.ok(plainReport.summary.visualArtifacts >= 2);
  });

  it("5. validates elevenlabs-v2 <break> tags and rejects mismatched or out-of-range tags", () => {
    const v2Text =
      'در این دَور جدید، مَلِک دستور داد زمین‌های کِشت در سراسر مُلک آباد شوند. <break time="0.5s" /> هدف این کار، پانزده درصد افزایش در بُرد نهایی بود.';

    const v2Report = checkPersianTtsQuality(v2Text, { format: "elevenlabs-v2" });
    assert.equal(v2Report.ready, true, `Unexpected v2 issues: ${JSON.stringify(v2Report.issues)}`);
    assert.equal(v2Report.score, 100);

    // Bracketed Audio Tags must be flagged in elevenlabs-v2
    const bracketInV2 = checkPersianTtsQuality(
      "[softly] در این دَور جدید، مَلِک دستور داد زمین‌های کِشت آباد شوند.",
      { format: "elevenlabs-v2" },
    );
    assert.equal(bracketInV2.ready, false);
    assert.ok(bracketInV2.issues.some((i) => i.category === "format-tag" && i.severity === "error"));

    // <break> tags must be flagged in elevenlabs-v3 and plain
    const breakInV3 = checkPersianTtsQuality(v2Text, { format: "elevenlabs-v3" });
    assert.equal(breakInV3.ready, false);
    assert.ok(breakInV3.issues.some((i) => i.category === "format-tag" && i.severity === "error"));

    const breakInPlain = checkPersianTtsQuality(v2Text, { format: "plain" });
    assert.equal(breakInPlain.ready, false);
    assert.ok(breakInPlain.summary.visualArtifacts >= 1);

    // Out-of-range <break> duration must be flagged in elevenlabs-v2
    const outOfRange = checkPersianTtsQuality(
      'هدف این کار روشن بود. <break time="2.5s" /> نتیجه هم مشخص شد.',
      { format: "elevenlabs-v2" },
    );
    assert.equal(outOfRange.ready, false);
    assert.ok(outOfRange.issues.some((i) => i.category === "format-tag" && i.severity === "error"));
  });

  it("6. warns when more than 3 Audio Tags appear in a single paragraph in elevenlabs-v3", () => {
    const tooManyTags =
      "[softly] جمله اول آماده است. [pause] جمله دوم ادامه دارد. [sighs] جمله سوم هم هست. [excited] جمله چهارم پایان کار است.";
    const report = checkPersianTtsQuality(tooManyTags, { format: "elevenlabs-v3" });

    assert.ok(
      report.issues.some((i) => i.category === "format-tag" && i.severity === "warning"),
      `Expected format-tag warning, got: ${JSON.stringify(report.issues)}`,
    );
    assert.ok(report.score < 100);
  });

  it("7. flags heh-with-hamza (هٔ) without counting U+0654 in diacritic density, and passes ه‌ی", () => {
    const withHehHamza = "هزینهٔ اشتراک و تجربهٔ کاربری و نکتهٔ اصلی این ویدیو خیلی روشن است.";
    const badReport = checkPersianTtsQuality(withHehHamza);

    assert.equal(badReport.ready, false);
    assert.equal(badReport.summary.hehHamza, 3);
    assert.equal(badReport.summary.overDiacritized, 0);
    assert.ok(badReport.issues.every((i) => i.category !== "over_diacritized"));

    const withHehYaa = "هزینه‌ی اشتراک و تجربه‌ی کاربری و نکته‌ی اصلی این ویدیو خیلی روشن است.";
    const goodReport = checkPersianTtsQuality(withHehYaa);
    assert.equal(goodReport.summary.hehHamza, 0);
    assert.equal(goodReport.ready, true);
    assert.equal(goodReport.score, 100);

    // Deterministic unit and Gregorian date expansion must not introduce هٔ
    assert.ok(!expandNumbersToPersian("دمای هوا 25°C در تاریخ 2026/05/10 بود.").includes("ه\u0654"));
  });

  it("8. allows whitelisted Latin brand names in ElevenLabs format while flagging acronyms and Latin+Persian suffixes", () => {
    const v3WithBrand =
      "در بیست و نهم آذر هزار و چهارصد و پنج، هزینه‌ی استفاده از ای‌پی‌آی برای کاربران ChatGPT پانزده درصد کمتر شد. [pause] در همین دَور، مَلِک دستور داد زمین‌های کِشت آباد شوند.";
    const brandPass = checkPersianTtsQuality(v3WithBrand, { format: "elevenlabs-v3" });
    assert.equal(brandPass.ready, true, `Unexpected issues: ${JSON.stringify(brandPass.issues)}`);
    assert.equal(brandPass.summary.rawEnglish, 0);

    // Raw acronym (API) must still be flagged in ElevenLabs format
    const rawAcronym = checkPersianTtsQuality("هزینه‌ی استفاده از API برای کاربران ChatGPT کمتر شد.", {
      format: "elevenlabs-v3",
    });
    assert.equal(rawAcronym.ready, false);
    assert.equal(rawAcronym.summary.rawEnglish, 1);
    assert.equal(rawAcronym.issues.find((i) => i.category === "raw-english")?.match, "API");

    // Latin stem with Persian suffix (APIها, Dockerش) must be flagged in every format
    for (const fmt of ["plain", "elevenlabs-v3", "elevenlabs-v2"] as const) {
      const glued = checkPersianTtsQuality("کار با APIها و Dockerش خیلی ساده شده است.", { format: fmt });
      assert.equal(glued.ready, false);
      assert.ok(
        glued.issues.some((i) => i.category === "raw-english" && i.match === "APIها"),
        `Expected APIها flagged in ${fmt}`,
      );
      assert.ok(
        glued.issues.some((i) => i.category === "raw-english" && i.match === "Dockerش"),
        `Expected Dockerش flagged in ${fmt}`,
      );
    }
  });
});
