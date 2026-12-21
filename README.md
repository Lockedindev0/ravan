**English** | [فارسی](README.fa.md)

![Ravan — Local Persian Speech, Pronunciation & Narration Toolkit](assets/social-preview.jpg)

[![CI](https://github.com/Lockedindev0/ravan/actions/workflows/ci.yml/badge.svg)](https://github.com/Lockedindev0/ravan/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

# Ravan

**Zero API Keys. Zero External Calls. Zero Runtime Dependencies.**

Ravan is a local Persian (Farsi) speech, pronunciation, and narration preparation toolkit built as an **Agent Skill (`SKILL.md`)**, **CLI (`ravan`)**, **local stdio MCP server (`ravan-mcp`)**, **TypeScript/Node library**, and **client-side Web Playground**.

It prepares Persian text for clean spoken output across **GPT (ChatGPT / Codex)**, **Claude (Claude Code)**, **Gemini**, **Grok**, **Meta Muse / Muse 2**, **Cursor**, and any downstream TTS or video voiceover workflow.

---

## Deterministic vs. Agent Boundary

Ravan intentionally splits Persian speech preparation into two clear layers:

1. **Host AI Agent (`SKILL.md` & `prompts/`)**: Your AI model or agent rewrites phrasing into natural spoken Persian (`casual`, `pro`, `conversational`, `storytelling`, `educational`, `commercial`, `news`), adds context-sensitive homograph diacritics (`مُلک` vs `مَلِک`, `دَور` vs `دور`, `کِشت` vs `کُشت`), and places Ezafe (`ـِ`) markers.
2. **Local Deterministic Core (`ravan` CLI / MCP / Library / Playground)**: Pure zero-dependency TypeScript that runs 100% locally with zero network calls — expanding numbers, decimals, percentages, currencies, units (`km`, `GB`, `°C`, `fps`), fractions (`3/4`), ratios (`16:9`), ordinals (`1st`), Jalali/Gregorian dates and date ranges, Iranian phone numbers, and English acronyms; fixing Arabic characters and ZWNJ half-spaces; stripping Markdown/URLs/hashtags/emojis; shaping breath pauses; chunking for engine limits; formatting output profiles (`plain`, `ssml`, `elevenlabs`, `gemini`, `openai`, `heygen`, `muse`); and scoring speech readiness (0–100).

---

## Verified Deterministic Before / After Outputs

Every deterministic row below is executed verbatim by `tests/docs-sync.test.ts` on every CI run.

| Feature / Profile | Raw Input | Exact `ravan` Output |
| --- | --- | --- |
| Default CLI (`plain`) | در تاریخ 1405/09/29 هزینه API در ChatGPT برای طراحی UI/UX حدود 15% (معادل $50) و امتیاز 3.5 ثبت شد! https://ex.dev #AI | در تاریخ بیست و نهم آذرِ هزار و چهارصد و پنج هزینه اِی‌پی‌آی در چَت‌جی‌پی‌تی، برای طراحی یوآی و یوایکس حدود پانزده درصد، معادل پنجاه دلار. و امتیاز سه ممیز پنج ثبت شد! |
| Units, Ratios & Fractions | برای ویدیو با نسبت 16:9 و سرعت 60fps، حداقل 16GB حافظه و 3/4 فضای خالی زیر 75°C لازم است. | برای ویدیو با نسبت شانزده به نه و سرعت شصت فریم بر ثانیه. حداقل شانزده گیگابایت حافظه و سه‌چهارم فضای خالی زیر هفتاد و پنج درجهٔ سانتی‌گراد لازم است. |
| Date Range & Phone | جشنواره 1404/01/01 - 1404/01/15 با تخفیف 25% فعال است. تماس: 0912-345-6789 | جشنواره از یکم فروردینِ هزار و چهارصد و چهار، تا پانزدهم فروردینِ هزار و چهارصد و چهار با تخفیف بیست و پنج درصد فعال است. تماس، صفر نهصد و دوازده، سیصد و چهل و پنج، شصت و هفت، هشتاد و نه |
| W3C SSML (`--profile ssml`) | در تاریخ 1405/09/29 هزینه API حدود 15% کمتر شد. | `<speak xml:lang="fa-IR"><p><s>در تاریخ بیست و نهم آذرِ هزار و چهارصد و پنج هزینه اِی‌پی‌آی حدود پانزده درصد، <break time="250ms"/> کمتر شد.</s></p></speak>` |

### Agent-Guided Narration Examples (`SKILL.md` + Presets)

| Mode | Raw Input | Agent Target Output (with Diacritics & Ezafe) |
| --- | --- | --- |
| `casual` | ChatGPT و ابزارهای AI زمان طراحی UI/UX رو 40% کم کردن! لینک: https://ex.dev #AI | ابزارهایِ اِی‌آی مثلِ چَت‌جی‌پی‌تی، زمانِ طراحیِ یوآی و یوایکس رو چهل درصد کمتر کردن. اگه هنوز همه‌چی رو دستی می‌چینی، سه روشِ سریع رو بهت می‌گم. |
| `pro` | در این دور جدید، ملک دستور داد زمین‌های کشت در سراسر ملک آباد شوند تا برد نهایی تضمین شود. | در این دَورِ جدید، مَلِک دستور داد زمین‌هایِ کِشت در سراسرِ مُلک آباد شوند. هدفِ این کار، تضمینِ بُردِ نهایی بود. |
| `storytelling` | در یک شب سرد سال 1380 مردی کنار در قدیمی ایستاده بود و مهر کوچکی در دست داشت که سر تمام آن سال‌ها در آن پنهان بود. | شبِ سردِ سالِ هزار و سیصد و هشتاد بود. مَردی کنارِ دَرِ قدیمی ایستاده بود، و مُهرِ کوچکی را در مُشتش فشار می‌داد. سِرِّ تمامِ آن سال‌ها، در همان یک نشانه پنهان بود. |
| `news` | خبر فوری 1405/09/29: هزینه پردازش GPU در سرویس‌های AI طی 3 ماه گذشته 20% افت کرد! | بر اساسِ گزارشِ بیست و نهم آذرِ هزار و چهارصد و پنج، هزینهٔ پردازشِ جی‌پی‌یو در سرویس‌هایِ اِی‌آی، طیِ سه ماهِ گذشته بیست درصد کاهش یافت. |

---

## 60-Second Quickstarts

> **Install note**: The bare package name `ravan` on `registry.npmjs.org` is occupied by an unrelated package (`ravan@2.0.0`). Always install from GitHub (`github:Lockedindev0/ravan`) or from source — never run `npm install -g ravan` or `npx ravan`.

### Path 1: Agent Skill (`SKILL.md`)

`SKILL.md` lives at the repository root so Skill-compatible agents (Claude Code, Codex, Meta Muse / Muse 2, Gemini CLI, Cursor) can load it directly from `https://github.com/Lockedindev0/ravan`, or copy templates into your current workspace:

```bash
npx -y github:Lockedindev0/ravan init --target skill      # Copies SKILL.md
npx -y github:Lockedindev0/ravan init --target cursor     # Copies .cursorrules
npx -y github:Lockedindev0/ravan init --target claude     # Copies CLAUDE.md
npx -y github:Lockedindev0/ravan init --target gemini     # Copies GEMINI.md
npx -y github:Lockedindev0/ravan init --target all        # Copies all four templates
```

### Path 2: Local MCP Server (Claude Desktop, Cursor, MCP Clients)

Runs 100% locally over stdio with zero runtime dependencies and zero API keys:

```json
{
  "mcpServers": {
    "ravan": {
      "command": "npx",
      "args": ["-y", "github:Lockedindev0/ravan", "mcp"]
    }
  }
}
```

Exposed MCP tools:
- `prepare_persian_tts(text, options)` — supports `profile`, `maxChars`, `explain`, `packs`, `glossary`, and `disabledRules`.
- `get_persian_tts_prompt(mode, customRules)` — returns `prompts/core.md` composed with any of the 7 modes.
- `check_persian_tts_quality(text)` — returns 0–100 readiness score and categorized issues.

### Path 3: Local CLI

Install globally from GitHub (Node.js >= 20):

```bash
npm install -g github:Lockedindev0/ravan
```

Or build from source:

```bash
git clone https://github.com/Lockedindev0/ravan.git
cd ravan
npm install
npm run build
npm link
```

Core commands:

```bash
# Default deterministic preprocessing (arg, stdin, or --file)
ravan "در تاریخ 1405/09/29 هزینه API حدود 15% (معادل $50) کمتر شد!"
ravan --file draft.md --output voiceover.txt

# Explain every applied rule or emit structured JSON
ravan --explain --pack tech --file draft.txt
ravan --json --profile ssml --max-chars 300 --file long-script.txt

# Opt out of specific rules
ravan --disable-rule numbers.phone,numbers.ratio --file draft.txt

# Batch process an entire folder recursively (.txt and .md)
ravan --batch ./scripts --out-dir ./prepared --profile muse --pack tech,finance

# Check speech readiness (CI-friendly)
ravan check --file voiceover.txt
ravan check --json --strict --file voiceover.txt

# Print pure System Prompt for any tool without native SKILL.md support
ravan prompt --list-modes
ravan prompt --mode storytelling
ravan prompt --mode educational --custom-rules ./pronunciation.md

# List output profiles and built-in domain glossary packs
ravan --list-profiles
ravan --list-packs
```

---

## Output Profiles (`--profile`)

All profiles run 100% locally and format text/markup/chunk boundaries for each destination:

| Profile | Format | Default Chunk Cap |
| --- | --- | --- |
| `plain` | Clean UTF-8 spoken Persian text | None (configurable via `--max-chars`) |
| `ssml` | W3C SSML (`<speak xml:lang="fa-IR">`, `<p>`, `<s>`, `<break>`) | 3000 chars |
| `elevenlabs` | Spoken Persian with `<break time="0.4s" />` pause tags | 2500 chars |
| `gemini` | Clean spoken Persian segmented for Gemini speech limits | 1800 chars |
| `openai` | Clean spoken Persian segmented under OpenAI's 4096-char limit | 4096 chars |
| `heygen` | Avatar lip-sync friendly scene segments | 1500 chars |
| `muse` | Short-form video narration clips for Meta Muse / Muse 2 | 1200 chars |

---

## Narration Modes (`prompts/presets/`)

| Mode | Best For | Style |
| --- | --- | --- |
| `casual` | Reels, Shorts, TikTok, Meta Muse / Muse 2, YouTube | Spoken Iranian Persian (`می‌شه`, `رو`), punchy 6–13 word hooks, homograph diacritics, Ezafe `ـِ` |
| `pro` | Documentaries, executive explainers, keynotes | Modern standard narration (`است`, `می‌شود`), precision diacritics, deliberate Ezafe, calm pacing |
| `conversational` | Podcasts, host-style discussions, voice dialogues | Warm host cadence, organic spoken transitions, relaxed breathing rhythm |
| `storytelling` | Stories, audiobooks, historical & cinema-style videos | Expressive narrative pacing, dramatic pauses, varied sentence length |
| `educational` | Tutorials, courses, lectures, tech explainers | Clear articulated steps (`قدمِ اول`, `قدمِ دوم`), one concept per sentence |
| `commercial` | Ads, product launches, app previews, promo spots | Tight opening hooks, energetic 5–11 word sentences, concrete proof |
| `news` | Daily bulletins, tech/market reports, broadcast journalism | Crisp neutral delivery (`اعلام کرد`, `گزارش داد`), firm sentence boundaries |

---

## Domain Glossary Packs & Custom Glossaries

Use built-in packs under `glossaries/` (`tech`, `finance`, `medical`, `sports`) via `--pack`, or pass your own flat JSON file via `--glossary`:

```json
{
  "Ravan": "رَوان",
  "Supabase": "سوپابیس"
}
```

```bash
ravan --pack tech,finance --glossary ./custom.json --file script.txt
```

Adding new terms is a one-file PR — see [CONTRIBUTING.md](CONTRIBUTING.md).

---

## Static Client-Side Web Playground (`playground/`)

Ravan ships a 100% static, zero-network browser playground using the exact same TypeScript core (`src/browser.ts`):
- Two-pane RTL Persian / English interface with live readiness score and rule-by-rule Explain view.
- Mode picker (copies full Agent Prompt), output profile picker, domain glossary pack toggles, and shareable URL hash.
- **Zero network requests**: no text ever leaves your device.

Build and preview locally:

```bash
npm run build
npm run build:playground
npx --yes serve playground
```

GitHub Pages deployment is preconfigured in `.github/workflows/pages.yml`.

---

## TypeScript / Node.js Library

```ts
import {
  prepareTts,
  prepareTtsDetailed,
  checkPersianTtsQuality,
  assembleTtsPrompt,
} from "ravan";

const text = prepareTts(
  "نسخه 3.5 ابزار AI روی GitHub با قیمت $50 منتشر شد (15% سریع‌تر) #AI",
  { glossary: { Ravan: "رَوان" } },
);

const detailed = prepareTtsDetailed("در تاریخ 1405/09/29 هزینه API حدود 15% کمتر شد.", {
  profile: "ssml",
});
// detailed.text, detailed.chunks, detailed.changes, detailed.quality

const report = checkPersianTtsQuality(text);
const prompt = assembleTtsPrompt({ mode: "storytelling" });
```

---

## Evaluation Benchmark

Reproduce the measured benchmark report across all 7 modes in `evals/cases.json`:

```bash
npm run bench
```

Latest measured report: [evals/REPORT.md](evals/REPORT.md) (generated directly from `evals/report.json`; regressions fail `npm test` and CI).

---

## Troubleshooting

- **Windows PowerShell `$50` disappears in double quotes**: PowerShell treats `$50` inside `"..."` as a variable expansion. Wrap arguments in single quotes: `ravan 'قیمت $50 است'`.
- **Homographs still need context**: Deterministic preprocessing intentionally does not guess context-dependent homographs (`مُلک` vs `مَلِک`). Use `SKILL.md` or `ravan prompt --mode <name>` in your AI agent first, then pass the output through `ravan` to lock in numbers, dates, phonetics, and pauses.
- **Keep a specific number or phone raw**: Pass `--disable-rule numbers.phone` (or `--no-phones`, `--no-units`, `--no-dates`).

---

## Development & Ecosystem

```bash
npm install
npm run typecheck
npm run build
npm run build:playground
npm test
npm run bench
```

- [CHANGELOG.md](CHANGELOG.md)
- [CONTRIBUTING.md](CONTRIBUTING.md)
- [SECURITY.md](SECURITY.md)
- [docs/ECOSYSTEM.md](docs/ECOSYSTEM.md)

## License

MIT
