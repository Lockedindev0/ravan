**English** | [فارسی](README.fa.md)

# Ravan

**Zero API Keys. Zero External Calls. Universal local Agent Skill, CLI, and MCP server for Persian speech, pronunciation, and narration.**

Ravan fixes robotic Persian narration across **GPT (ChatGPT / Codex)**, **Claude (Claude Code)**, **Gemini**, **Grok**, **Meta Muse / Muse 2**, **Cursor**, and any other AI model or agent. Your host AI agent performs spoken rewriting, homograph diacritization, and Ezafe (`ـِ`) marking using `SKILL.md`, while Ravan's local zero-dependency preprocessor deterministically expands numbers, dates, currencies, and English acronyms, strips visual artifacts, and verifies speech readiness — with zero external network calls.

---

## Why Persian Narration Breaks in AI Models

- **Mispronounced homographs**: Omitted short vowels cause models to confuse `مُلک` vs `مَلِک`, `دَور` vs `دور`, `کِشت` vs `کُشت`, `بُرد` vs `بَرد`, `گُل` vs `گِل`.
- **Missing Ezafe (`ـِ`)**: Without explicit Ezafe kasra (`هوشِ مصنوعیِ جدید`), voice synthesis flattens Persian intonation.
- **Garbled numbers & dates**: Models skip or misread `15%`, `3.5`, `$50`, `2026`, and `1405/09/29`.
- **English acronym collisions**: Raw `AI`, `API`, `LLM`, `ChatGPT`, `Codex`, `UI/UX`, and `GitHub` break Persian speech cadence.
- **Breathless run-on sentences**: Markdown, URLs, hashtags, colons, parentheses, and unpaused clauses disrupt pacing.

---

## Before vs. After Narration Script

| Mode / Tool | Raw Input (Breaks Speech Flow) | Ravan Voice-Ready Output |
| --- | --- | --- |
| Local CLI (`ravan`) | در تاریخ 1405/09/29 هزینه API در ChatGPT برای طراحی UI/UX حدود 15% (معادل $50) و امتیاز 3.5 ثبت شد! https://ex.dev #AI | در تاریخ بیست و نهم آذرِ هزار و چهارصد و پنج هزینه اِی‌پی‌آی در چَت‌جی‌پی‌تی، برای طراحی یوآی و یوایکس حدود پانزده درصد. معادل پنجاه دلار، و امتیاز سه ممیز پنج ثبت شد! |
| `casual` (Reels / Meta Muse) | ChatGPT و ابزارهای AI زمان طراحی UI/UX رو 40% کم کردن! لینک: https://ex.dev #AI | ابزارهایِ اِی‌آی مثلِ چَت‌جی‌پی‌تی، زمانِ طراحیِ یوآی و یوایکس رو چهل درصد کمتر کردن. اگه هنوز همه‌چی رو دستی می‌چینی، سه روشِ سریع رو بهت می‌گم. |
| `pro` (Documentary / Explainer) | در این دور جدید، ملک دستور داد زمین‌های کشت در سراسر ملک آباد شوند تا برد نهایی تضمین شود. | در این دَورِ جدید، مَلِک دستور داد زمین‌هایِ کِشت در سراسرِ مُلک آباد شوند. هدفِ این کار، تضمینِ بُردِ نهایی بود. |
| `storytelling` (Audiobook / Cinema) | در یک شب سرد سال 1380 مردی کنار در قدیمی ایستاده بود و مهر کوچکی در دست داشت که سر تمام آن سال‌ها در آن پنهان بود. | شبِ سردِ سالِ هزار و سیصد و هشتاد بود. مَردی کنارِ دَرِ قدیمی ایستاده بود، و مُهرِ کوچکی را در مُشتش فشار می‌داد. سِرِّ تمامِ آن سال‌ها، در همان یک نشانه پنهان بود. |
| `news` (Broadcast Bulletin) | خبر فوری 1405/09/29: هزینه پردازش GPU در سرویس‌های AI طی 3 ماه گذشته 20% افت کرد! | بر اساسِ گزارشِ بیست و نهم آذرِ هزار و چهارصد و پنج، هزینهٔ پردازشِ جی‌پی‌یو در سرویس‌هایِ اِی‌آی، طیِ سه ماهِ گذشته بیست درصد کاهش یافت. |

---

## 1-Step Installation

### 1. AI Models & Agent Platforms (`SKILL.md`)

`SKILL.md` sits directly at the repository root so any Skill-compatible agent (Claude Code, Codex, Meta Muse / Muse 2, Gemini CLI, Cursor) can install it straight from this repository, or copy it into a workspace with one command:

```bash
npx ravan init --target skill      # Copies SKILL.md
npx ravan init --target cursor     # Copies .cursorrules
npx ravan init --target claude     # Copies CLAUDE.md
npx ravan init --target gemini     # Copies GEMINI.md
npx ravan init --target all        # Copies all four templates
```

### 2. Local MCP Server (Claude Desktop, Cursor, MCP Agents)

Runs 100% locally over stdio with zero runtime dependencies and zero API keys:

```json
{
  "mcpServers": {
    "ravan": {
      "command": "npx",
      "args": ["-y", "ravan", "mcp"]
    }
  }
}
```

Exposed tools:
- `prepare_persian_tts(text, options)` — deterministic local preprocessing (numbers, dates, currencies, phonetics, ZWNJ, Arabic chars, prosody).
- `get_persian_tts_prompt(mode, customRules)` — assembles the Persian Speech & Pronunciation System Prompt for any of the 7 modes.
- `check_persian_tts_quality(text)` — deterministic speech-readiness score (0–100) and actionable lint report.

### 3. Local CLI

```bash
npm install -g ravan
```

```bash
# Preprocess text directly (or via stdin / --file)
ravan "در تاریخ 1405/09/29 هزینه API حدود 15% (معادل $50) کمتر شد!"
ravan --file draft.md --output voiceover.txt
ravan --glossary ./glossary.json --max-clause-words 14 --file script.txt

# Audit a script for speech readiness
ravan check --file voiceover.txt
ravan check --json --strict --file voiceover.txt

# Print pure System Prompt for any tool that does not load SKILL.md natively
ravan prompt --mode casual
ravan prompt --mode storytelling
ravan prompt --mode educational --custom-rules ./pronunciation.md
ravan prompt --list-modes
```

---

## Custom Phonetic Glossary (`--glossary`)

Map brand names or domain terms in a flat JSON file:

```json
{
  "Ravan": "رَوان",
  "Supabase": "سوپابیس"
}
```

```bash
ravan --glossary ./glossary.json --file script.txt
```

---

## TypeScript / Node.js Library

```ts
import {
  prepareTts,
  checkPersianTtsQuality,
  assembleTtsPrompt,
} from "ravan";

const script = prepareTts(
  "نسخه 3.5 ابزار AI روی GitHub با قیمت $50 منتشر شد (15% سریع‌تر) #AI",
  { glossary: { Ravan: "رَوان" } },
);

const report = checkPersianTtsQuality(script); // { score: 100, ready: true, ... }
const prompt = assembleTtsPrompt({ mode: "storytelling" });
```

---

## Narration Modes

| Mode | Best For | Style |
| --- | --- | --- |
| `casual` | Reels, Shorts, TikTok, Meta Muse / Muse 2, YouTube | Spoken Iranian Persian (`می‌شه`, `رو`), punchy 6–13 word hooks, homograph diacritics, Ezafe `ـِ` |
| `pro` | Documentaries, executive explainers, keynotes | Modern standard narration (`است`, `می‌شود`), precision diacritics, deliberate Ezafe, calm pacing |
| `conversational` | Podcasts, host-style discussions, voice dialogues | Warm host cadence, organic spoken transitions, relaxed breathing rhythm |
| `storytelling` | Stories, audiobooks, historical & cinema-style videos | Expressive narrative pacing, dramatic pauses, varied sentence length, literary homograph accuracy |
| `educational` | Tutorials, courses, lectures, tech explainers | Clear articulated steps (`قدمِ اول`, `قدمِ دوم`), one concept per sentence, clean technical phonetics |
| `commercial` | Ads, product launches, app previews, promo spots | Tight opening hooks, energetic 5–11 word sentences, concrete proof over empty hype |
| `news` | Daily bulletins, tech/market reports, broadcast journalism | Crisp neutral delivery (`اعلام کرد`, `گزارش داد`), inverted-pyramid clarity, firm sentence boundaries |

---

## Development

```bash
npm install
npm run typecheck
npm run build
npm test
```

## License

MIT
