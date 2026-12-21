import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  listGlossaryPacks,
  loadGlossaryPacks,
  prepareTts,
} from "../src/tts/index.js";

const ARABIC_CHAR_REGEX = /[\u064A\u0649\u0643\u0629\u0625\u0671\u0660-\u0669]/;

describe("Domain glossary packs (glossaries/*.json)", () => {
  it("ships tech, finance, medical, and sports packs with valid Persian entries", () => {
    const packs = listGlossaryPacks();
    assert.deepEqual(packs, ["finance", "medical", "sports", "tech"]);

    for (const pack of packs) {
      const entries = loadGlossaryPacks([pack]);
      const keys = Object.keys(entries);
      assert.ok(keys.length >= 25, `Pack "${pack}" should have at least 25 entries`);

      for (const [term, phonetic] of Object.entries(entries)) {
        assert.ok(term.trim().length > 0, `Empty key in pack "${pack}"`);
        assert.ok(phonetic.trim().length > 0, `Empty phonetic value for "${term}" in pack "${pack}"`);
        assert.equal(
          ARABIC_CHAR_REGEX.test(phonetic),
          false,
          `Arabic character found in pack "${pack}" entry "${term}": "${phonetic}"`,
        );
      }
    }
  });

  it("expands domain terms accurately when packs are merged into prepareTts", () => {
    const financeGlossary = loadGlossaryPacks(["finance"]);
    const medicalGlossary = loadGlossaryPacks(["medical"]);
    const sportsGlossary = loadGlossaryPacks(["sports"]);

    assert.ok(prepareTts("نرخ EBITDA و IPO رشد کرد.", { glossary: financeGlossary }).includes("ایبیتدا"));
    assert.ok(prepareTts("نتیجه MRI و آزمایش PCR آماده است.", { glossary: medicalGlossary }).includes("اِم‌آرآی"));
    assert.ok(prepareTts("تصمیم VAR در بازی FIFA تایید شد.", { glossary: sportsGlossary }).includes("وی‌اِی‌آر"));
  });
});
