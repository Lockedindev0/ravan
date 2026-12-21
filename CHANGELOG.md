# Changelog

All notable changes to **Ravan** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.1.0] - 2026-12-21

### Added
- **Deterministic core depth**:
  - Units and measures expansion (`src/tts/units.ts`): metric lengths/weights/volumes, digital sizes (`KB`/`MB`/`GB`/`TB`), speeds (`km/h`, `m/s`), temperatures (`°C`/`°F`), frame rates, frequencies, and electrical units.
  - Ordinals (`1st`–`99th`), spoken fractions (`1/2`, `3/4`, `2/3`), numeric ratios (`16:9`, `4:3`), Jalali/Gregorian date ranges and year ranges, and grouped Iranian phone numbers/verification codes.
  - Expanded built-in phonetic glossary (`src/tts/phonetics.ts`).
- **Explainability & rule control**:
  - `prepareTtsDetailed(input, options)` returning `{ text, profile, chunks, changes, quality }` with exact rule IDs and spans while keeping `prepareTts(...)` string output backward compatible.
  - CLI `--explain`, `--json`, and `--disable-rule <ruleId>` flags.
- **Smart sentence-boundary chunking** (`src/tts/chunker.ts`): `chunkNarration(text, maxChars)` and CLI/MCP `--max-chars` support.
- **Local output profiles** (`src/tts/profiles.ts`): `plain`, `ssml`, `elevenlabs`, `gemini`, `openai`, `heygen`, and `muse` — all 100% offline/local with golden tests.
- **Reproducible eval benchmark** (`src/bench.ts`, `npm run bench`): scores `evals/cases.json` across all 7 modes and commits `evals/report.json` and `evals/REPORT.md`, enforced in CI.
- **Static client-side Web Playground** (`playground/`): fully local RTL two-pane UI with mode/profile/glossary-pack pickers, live readiness score, change inspection, shareable URL hash, and zero external requests.
- **CLI batch mode**: `--batch <input-dir> --out-dir <output-dir>` for recursive `.txt`/`.md` folders.
- **Domain glossary packs** (`glossaries/`): `tech.json`, `finance.json`, `medical.json`, `sports.json`, selectable via CLI `--pack` or MCP `packs`.
- **Repository governance & CI**: GitHub Actions CI matrix (Ubuntu + Windows, Node 20 + 22), GitHub Pages deployment workflow, docs-sync test, `CONTRIBUTING.md`, `SECURITY.md`, issue/PR templates, and ecosystem directory manifests (`docs/ECOSYSTEM.md`).

### Fixed
- Corrected installation instructions after verifying that the bare `ravan` name on the npm registry is already occupied by an unrelated package (`ravan@2.0.0`); added `prepare` build script and verified GitHub/tarball installation paths.

## [1.0.0] - 2026-12-20

### Added
- Initial release of Ravan: 100% local, zero-API-key, zero-dependency Persian TTS Agent Skill (`SKILL.md`), deterministic preprocessor, CLI (`ravan`), and stdio MCP server (`ravan-mcp`).
- Seven narration presets (`casual`, `pro`, `conversational`, `storytelling`, `educational`, `commercial`, `news`).
- Bilingual English (`README.md`) and RTL Persian (`README.fa.md`) documentation.
