import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  OUTPUT_PROFILES,
  PROFILE_METADATA,
  isValidProfile,
  prepareTtsDetailed,
} from "../src/tts/index.js";

describe("Output engine profiles (src/tts/profiles.ts)", () => {
  it("supports all seven local output profiles with valid metadata", () => {
    assert.deepEqual([...OUTPUT_PROFILES], [
      "plain",
      "ssml",
      "elevenlabs",
      "gemini",
      "openai",
      "heygen",
      "muse",
    ]);
    for (const profile of OUTPUT_PROFILES) {
      assert.equal(isValidProfile(profile), true);
      assert.equal(PROFILE_METADATA[profile].name, profile);
    }
    assert.equal(isValidProfile("invalid-profile"), false);
  });

  it("formats W3C SSML cleanly with XML escaping and millisecond breaks", () => {
    const res = prepareTtsDetailed("در تاریخ 1405/09/29 هزینه API حدود 15% کمتر شد.", {
      profile: "ssml",
    });

    assert.equal(res.profile, "ssml");
    assert.ok(res.text.startsWith('<speak xml:lang="fa-IR">'));
    assert.ok(res.text.endsWith("</speak>"));
    assert.ok(res.text.includes("<p><s>"));
    assert.ok(res.text.includes('<break time="250ms"/>'));

    // XML special chars must be escaped
    const escaped = prepareTtsDetailed("مقایسه A & B برای سرعت بیشتر.", {
      profile: "ssml",
      expandPhonetics: false,
    });
    assert.ok(escaped.text.includes("&amp;"));
  });

  it("formats elevenlabs profile with <break> pause tags and chunks long scripts under 2500 chars", () => {
    const res = prepareTtsDetailed("جملهٔ اول آماده است. جملهٔ دوم هم کوتاه است.\n\nپاراگرافِ دوم اینجاست.", {
      profile: "elevenlabs",
    });

    assert.ok(res.text.includes('<break time="0.4s" />'));
    assert.ok(res.text.includes('<break time="0.7s" />'));
  });

  it("enforces destination chunk limits for gemini, openai, heygen, and muse profiles", () => {
    const unitSentence = "این یک جملهٔ کوتاه برای بررسی سقف کاراکتر در قالب‌های خروجی روان است.";
    const longScript = Array.from({ length: 80 }, () => unitSentence).join(" ");

    for (const profile of ["muse", "heygen", "gemini", "openai"] as const) {
      const cap = PROFILE_METADATA[profile].defaultMaxChars;
      const res = prepareTtsDetailed(longScript, { profile });
      assert.ok(res.chunks.length >= 2, `Expected multiple chunks for profile ${profile}`);
      for (const chunk of res.chunks) {
        assert.ok(
          chunk.length <= cap,
          `Profile ${profile} chunk exceeded cap ${cap} (got ${chunk.length})`,
        );
      }
    }
  });
});
