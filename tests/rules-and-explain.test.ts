import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  chunkNarration,
  expandNumbersToPersian,
  prepareTts,
  prepareTtsDetailed,
} from "../src/tts/index.js";

describe("Phase 1 golden rules — units, ordinals, fractions, ratios, date ranges, phones", () => {
  it("expands metric, digital, temperature, and speed units in both ASCII and Persian digits", () => {
    assert.equal(
      expandNumbersToPersian("فاصله 3.5 km با سرعت 120 km/h و وزن 75kg در دمای 24°C"),
      "فاصله سه ممیز پنج کیلومتر با سرعت صد و بیست کیلومتر بر ساعت و وزن هفتاد و پنج کیلوگرم در دمای بیست و چهار درجهٔ سانتی‌گراد",
    );
    assert.equal(
      expandNumbersToPersian("حافظه 16GB با تاخیر 12ms و نرخ 60fps و باتری ۵۰۰۰mAh و پردازنده 3.2 GHz"),
      "حافظه شانزده گیگابایت با تاخیر دوازده میلی‌ثانیه و نرخ شصت فریم بر ثانیه و باتری پنج هزار میلی‌آمپر ساعت و پردازنده سه ممیز دو گیگاهرتز",
    );
  });

  it("expands English ordinals and spoken fractions cleanly", () => {
    assert.equal(
      expandNumbersToPersian("نفرات 1st و 2nd و 3rd و 21st"),
      "نفرات یکم و دوم و سوم و بیست و یکم",
    );
    assert.equal(
      expandNumbersToPersian("مقدار 1/2 و 1/3 و 2/3 و 1/4 و 3/4 و 3/5"),
      "مقدار یک\u200Cدوم و یک\u200Cسوم و دو سوم و یک\u200Cچهارم و سه\u200Cچهارم و سه پنجم",
    );
  });

  it("expands numeric ratios and percentages in both ASCII and Persian scripts without breaking clock times", () => {
    assert.equal(
      expandNumbersToPersian("نسبت تصویر 16:9 و 4:3 در ساعت 14:30 با رشد 15% و ۱۲/۵٪ و ٪۲۰"),
      "نسبت تصویر شانزده به نه و چهار به سه در ساعت چهارده و سی دقیقه با رشد پانزده درصد و دوازده ممیز پنج درصد و بیست درصد",
    );
  });

  it("expands Jalali/Gregorian date ranges and year ranges", () => {
    assert.equal(
      expandNumbersToPersian("بازه 1404/01/01 - 1404/01/15 و سال‌های 2024-2026 و 1400-1405"),
      "بازه از یکم فروردین\u0650 هزار و چهارصد و چهار تا پانزدهم فروردین\u0650 هزار و چهارصد و چهار و سال‌های از دو هزار و بیست و چهار تا دو هزار و بیست و شش و از هزار و چهارصد تا هزار و چهارصد و پنج",
    );
  });

  it("groups Iranian mobile numbers, landlines, and verification codes naturally", () => {
    assert.equal(
      expandNumbersToPersian("موبایل 0912-345-6789 و ثابت 021-88776655 و کد 4829 و رمز 0482"),
      "موبایل صفر نهصد و دوازده، سیصد و چهل و پنج، شصت و هفت، هشتاد و نه و ثابت صفر بیست و یک، هشتاد و هشت، هفتاد و هفت، شصت و شش، پنجاه و پنج و کد چهار هشت دو نه و رمز صفر چهار هشت دو",
    );
  });
});

describe("Explainability (prepareTtsDetailed) & per-rule opt-out", () => {
  it("records ordered rule changes with ruleId, before, after, and spans", () => {
    const detailed = prepareTtsDetailed("هزینه API حدود 15% ($50) با نسبت 16:9 در 0912-345-6789 است.");
    const ruleIds = new Set(detailed.changes.map((c) => c.ruleId));

    assert.ok(ruleIds.has("phonetics.glossary"));
    assert.ok(ruleIds.has("numbers.percent"));
    assert.ok(ruleIds.has("numbers.currency"));
    assert.ok(ruleIds.has("numbers.ratio"));
    assert.ok(ruleIds.has("numbers.phone"));
    assert.equal(detailed.quality.ready, true);
    assert.equal(detailed.text, prepareTts("هزینه API حدود 15% ($50) با نسبت 16:9 در 0912-345-6789 است."));
  });

  it("honors disabledRules and boolean rule opt-outs", () => {
    const keptPhone = prepareTts("تماس 0912-345-6789 و نسبت 16:9", {
      disabledRules: ["numbers.phone", "numbers.integer", "numbers.ratio"],
    });
    assert.ok(keptPhone.includes("0912-345-6789"));
    assert.ok(keptPhone.includes("16:9"));
  });
});

describe("Smart chunking (chunkNarration) & edge inputs", () => {
  it("splits long Persian text cleanly at sentence boundaries under maxChars", () => {
    const sentence = "این یک جملهٔ نمونه برای آزمایش تکه‌بندی هوشمند در پایان جمله است.";
    const longText = Array.from({ length: 12 }, () => sentence).join(" ");
    const chunks = chunkNarration(longText, 180);

    assert.ok(chunks.length >= 4);
    for (const chunk of chunks) {
      assert.ok(chunk.length <= 180, `Chunk exceeded 180 chars (${chunk.length}): ${chunk}`);
      assert.ok(chunk.endsWith("."), `Chunk did not end at sentence boundary: ${chunk}`);
    }
  });

  it("handles empty, whitespace, nested Markdown, and diacritics safely", () => {
    assert.equal(prepareTts(""), "");
    assert.equal(prepareTts("   \n\t  "), "");

    const detailed = prepareTtsDetailed("> **مُلکِ** قدیم با `API` در [مستندات](https://example.com) حفظ شد.");
    assert.ok(detailed.text.includes("مُلکِ"));
    assert.ok(detailed.text.includes("اِی‌پی‌آی"));
    assert.ok(!detailed.text.includes("**"));
    assert.ok(!detailed.text.includes("https://"));
  });
});
