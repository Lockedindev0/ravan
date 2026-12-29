import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  compareVerify,
  formatVerifyReport,
  smoothWordTimings,
  verifyTokenStrings,
} from "../src/verify/index.js";

describe("Verify normalization (normalizeForVerify)", () => {
  it("folds ZWNJ, space, and joined spellings together", () => {
    const expected = verifyTokenStrings("می‌شود");
    assert.deepEqual(verifyTokenStrings("می شود"), expected);
    assert.deepEqual(verifyTokenStrings("میشود"), expected);
    assert.deepEqual(verifyTokenStrings("کتاب‌ها"), verifyTokenStrings("کتاب ها"));
    assert.deepEqual(verifyTokenStrings("کتاب‌ها"), verifyTokenStrings("کتابها"));
  });

  it("folds Arabic letters, diacritics, tatweel, and ezafe forms", () => {
    assert.deepEqual(verifyTokenStrings("كتاب جديد"), verifyTokenStrings("کتاب جدید"));
    assert.deepEqual(verifyTokenStrings("مَلِک"), verifyTokenStrings("ملک"));
    assert.deepEqual(verifyTokenStrings("کتـــاب"), verifyTokenStrings("کتاب"));
    assert.deepEqual(verifyTokenStrings("هزینه‌ی اشتراک"), verifyTokenStrings("هزینه اشتراک"));
    assert.deepEqual(verifyTokenStrings("هزینهٔ اشتراک"), verifyTokenStrings("هزینه اشتراک"));
    assert.deepEqual(verifyTokenStrings("مؤمن"), verifyTokenStrings("مومن"));
  });

  it("folds digits and number words in both directions", () => {
    assert.deepEqual(verifyTokenStrings("پانزده درصد"), ["#15", "%"]);
    assert.deepEqual(verifyTokenStrings("۱۵٪"), ["#15", "%"]);
    assert.deepEqual(verifyTokenStrings("15%"), ["#15", "%"]);
    assert.deepEqual(verifyTokenStrings("١٥ درصد"), ["#15", "%"]);
    assert.deepEqual(verifyTokenStrings("چهل و هشت"), ["#48"]);
    assert.deepEqual(verifyTokenStrings("هشتادوپنج"), ["#85"]);
    assert.deepEqual(verifyTokenStrings("بیست‌وچهار ساعت"), ["#24", "ساعت"]);
    assert.deepEqual(verifyTokenStrings("هزار و چهارصد و پنج"), ["#1405"]);
    assert.deepEqual(verifyTokenStrings("سه ممیز پنج"), ["#3.5"]);
    assert.deepEqual(verifyTokenStrings("3.5"), ["#3.5"]);
    assert.deepEqual(verifyTokenStrings("هفتصد فایل"), ["#700", "فایل"]);
  });

  it("folds money, dates, and spoken times", () => {
    assert.deepEqual(verifyTokenStrings("پنجاه دلار"), ["#50", "دلار"]);
    assert.deepEqual(verifyTokenStrings("$50"), ["#50", "دلار"]);
    assert.deepEqual(verifyTokenStrings("۵۰ دلار"), ["#50", "دلار"]);
    assert.deepEqual(
      verifyTokenStrings("بیست و نهم آذر"),
      verifyTokenStrings("۲۰ و نهم آذر"),
    );
    assert.deepEqual(verifyTokenStrings("بیست و نهم آذر"), ["#29", "آذر"]);
    assert.deepEqual(
      verifyTokenStrings("1405/09/29"),
      verifyTokenStrings("بیست و نهم آذر هزار و چهارصد و پنج"),
    );
    assert.deepEqual(
      verifyTokenStrings("ساعت دو و نیم"),
      verifyTokenStrings("ساعت ۲ و نیم"),
    );
    assert.deepEqual(verifyTokenStrings("ساعت دو و نیم"), ["ساعت", "#2.5"]);
  });

  it("folds colloquial variants and brand aliases", () => {
    assert.deepEqual(verifyTokenStrings("رو می‌شه"), verifyTokenStrings("را می‌شود"));
    assert.deepEqual(verifyTokenStrings("چَت‌جی‌پی‌تی"), ["brand:chatgpt"]);
    assert.deepEqual(verifyTokenStrings("ChatGPT"), ["brand:chatgpt"]);
    assert.deepEqual(verifyTokenStrings("چت جی پی تی"), ["brand:chatgpt"]);
    assert.deepEqual(verifyTokenStrings("ای‌پی‌آی"), ["brand:api"]);
    assert.deepEqual(verifyTokenStrings("API"), ["brand:api"]);
    assert.deepEqual(verifyTokenStrings("جِمینای"), verifyTokenStrings("جمنای"));
    assert.deepEqual(verifyTokenStrings("ابزارهای ای‌آی"), ["ابزارهای", "brand:ai"]);
  });
});

describe("Verify comparison and two-tier flag policy", () => {
  it("passes a healthy segment heard with different spelling", () => {
    const report = compareVerify(
      "با هوشِ مصنوعی تمرینت چهل و هشت درصد بهتر شد؟ بچه‌ها با چَت‌جی‌پی‌تی تمرین رو بهتر حل کردن.",
      "با هوش مصنوعی تمرینت ۴۸ درصد بهتر شد؟ بچه‌ها با چت‌جی‌پی‌تی تمرین رو بهتر حل کردن.",
    );
    assert.equal(report.verdict, "pass");
    assert.equal(report.score, 100);
    assert.deepEqual(report.diffs, []);
  });

  it("hard-flags a planted wrong number", () => {
    const report = compareVerify(
      "هزینه‌ی استفاده از ای‌پی‌آی پانزده درصد کمتر شد و به پنجاه دلار رسید.",
      "هزینه استفاده از API ۵۰ درصد کمتر شد و به ۵۰ دلار رسید.",
    );
    assert.equal(report.verdict, "hard");
    assert.ok(report.diffs.some((d) => d.tier === "hard" && d.intended === "#15"));
  });

  it("hard-flags a planted dropped word", () => {
    const report = compareVerify(
      "این ابزار مهم فقط از منبع‌هایی جواب می‌ده که خودت بهش دادی.",
      "این ابزار فقط از منبع‌هایی جواب میده که خودت بهش دادی.",
    );
    assert.equal(report.verdict, "hard");
    assert.ok(
      report.diffs.some((d) => d.type === "deletion" && d.intended === "مهم"),
    );
  });

  it("hard-flags a planted cut-off ending", () => {
    const report = compareVerify(
      "در بیست و نهم آذر، هزینه‌ی اشتراک به پنجاه دلار رسید و جلسه ساعت دو و نیم بعدازظهر شروع شد.",
      "در ۲۰ و نهم آذر هزینه اشتراک به ۵۰ دلار رسید.",
    );
    assert.equal(report.verdict, "hard");
    assert.ok(report.diffs.some((d) => d.type === "cut-off"));
  });

  it("hard-flags planted wrong money", () => {
    const report = compareVerify(
      "قیمت این اشتراک ماهانه پنجاه دلار است و فردا ساعت نه صبح فعال می‌شود.",
      "قیمت این اشتراک ماهانه ۵۰۰ دلار است و فردا ساعت ۹ صبح فعال می‌شود.",
    );
    assert.equal(report.verdict, "hard");
    assert.ok(report.diffs.some((d) => d.tier === "hard" && d.heard === "#500"));
  });

  it("soft-flags a lone brand/name spelling difference, never hard", () => {
    const report = compareVerify(
      "یه جمله به پرامپتت اضافه کن تا خروجی هوش مصنوعی اسلاپ نشه.",
      "یه جمله به پرامپتت اضافه کن تا خروجی هوش مصنوعی اسلاب نشه.",
      { softTokens: ["اسلاپ"] },
    );
    assert.equal(report.verdict, "soft");
    assert.ok(report.diffs.every((d) => d.tier === "soft"));
  });

  it("documents the brand-autocorrect miss as a known limit", () => {
    // Audio said چت‌جی‌بی‌تی (broken), ASR autocorrected it: Verify sees a
    // clean transcript and cannot certify brand pronunciation.
    const report = compareVerify(
      "از چَت‌جی‌پی‌تی فقط برای چت کردن استفاده می‌کنی؟",
      "از چت جی‌پی‌تی فقط برای چت کردن استفاده می‌کنی؟",
    );
    assert.equal(report.verdict, "pass");
  });

  it("documents homograph invisibility as a known limit", () => {
    // مَلِک/مُلک both transcribe as ملک: Verify can never certify this.
    const report = compareVerify(
      "مَلِک دستور داد زمین‌های کِشت در سراسر مُلک آباد شوند.",
      "ملک دستور داد زمین‌های کشت در سراسر ملک آباد شوند.",
    );
    assert.equal(report.verdict, "pass");
    assert.equal(report.wer, 0);
  });

  it("hard-flags high overall WER even without number diffs", () => {
    const report = compareVerify(
      "شب امتحانه جزوه دست‌نویس جلوته سه بار خوندیش حس می‌کنی بلدی",
      "شب امتحانه جزو یه دست‌نویس جلوته سه بار خوندیش فکر می‌کنی بلدی",
    );
    assert.equal(report.verdict, "hard");
  });

  it("formats a human-readable report with verdict guidance", () => {
    const intended = "هزینه پانزده درصد کمتر شد.";
    const heard = "هزینه ۵۰ درصد کمتر شد.";
    const text = formatVerifyReport(intended, heard, compareVerify(intended, heard));
    assert.ok(text.includes("HARD FLAG"));
    assert.ok(text.includes(intended));
    assert.ok(text.includes(heard));
  });

  it("smooths degenerate word timings for subtitles", () => {
    const smoothed = smoothWordTimings([
      { text: "در", start: 0, end: 0.04 },
      { text: "بیست", start: 0.28, end: 0.28 },
      { text: "آذر", start: 1.0, end: 1.24 },
    ]);
    assert.ok(smoothed[0]!.end >= 0.08);
    assert.ok(smoothed[1]!.end > smoothed[1]!.start);
    assert.ok(smoothed[1]!.end <= smoothed[2]!.start);
    assert.equal(smoothed[2]!.end, 1.24);
  });
});
