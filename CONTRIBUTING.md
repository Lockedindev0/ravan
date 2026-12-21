# Contributing to Ravan

Thank you for helping make Persian (Farsi) narration accurate and effortless across AI tools.

## Core Principles (Hard Constraints)

1. **Zero runtime dependencies**: `package.json` `dependencies` must remain `{}`.
2. **100% local, zero network, zero API keys**: Core preprocessing, CLI, MCP server, and the web playground must never make network calls or require API keys.
3. **Strict English codebase**: All source files, identifiers, comments, filenames, and CLI help text must be written in English. Only Persian linguistic rules, phonetic glossaries, prompt templates, eval fixtures, and `README.fa.md` contain Persian text.
4. **Backward compatibility**: Do not break existing exports from `src/index.ts` or existing MCP tool names (`prepare_persian_tts`, `get_persian_tts_prompt`, `check_persian_tts_quality`).
5. **Truthful documentation**: Every documented command and example output in `README.md` and `README.fa.md` is verified automatically by `tests/docs-sync.test.ts`.

---

## One-File PR: Adding Phonetic Glossary Entries

You can add new English-to-Persian pronunciations in a single-file PR:

1. Edit one of the domain glossary packs in `glossaries/`:
   - `glossaries/tech.json`
   - `glossaries/finance.json`
   - `glossaries/medical.json`
   - `glossaries/sports.json`
   (Or `src/tts/phonetics.ts` for universal everyday terms.)
2. Use standard Persian Unicode (`ی`, `ک`, `ه`, never Arabic `ي`, `ك`, `ة`), include ZWNJ (`\u200c`) where appropriate, and add short-vowel diacritics (`َ`, `ِ`, `ُ`) where pronunciation would otherwise be ambiguous.
3. Run `npm test` — `tests/glossaries.test.ts` automatically validates JSON syntax, non-empty values, and zero Arabic-character drift.

---

## Turning a Pronunciation Issue into an Eval Case

When someone opens a **Wrong Pronunciation** issue:

1. Add a new entry to `evals/cases.json` with a unique `id`, `mode`, `category`, `input`, `target`, and `checks`.
2. If the fix belongs in deterministic preprocessing (numbers, units, dates, phonetics, ZWNJ, prosody), implement the rule with a golden test in `tests/`.
3. Regenerate the benchmark report:
   ```bash
   npm run build && npm run bench
   ```
4. Verify everything passes:
   ```bash
   npm run typecheck && npm run build && npm test
   ```

---

## Local Development Workflow

```bash
git clone https://github.com/Lockedindev0/ravan.git
cd ravan
npm install
npm run typecheck
npm run build
npm test
```

If you edit files under `src/`, `prompts/`, `glossaries/`, or `playground/`, rebuild the static playground bundle as well:

```bash
npm run build:playground
```
