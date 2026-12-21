**English** | [فارسی](README.fa.md)

# Ravan

Persian voiceover sounds robotic when the text is written for eyes, not ears. Ravan rewrites it the way people actually speak.

Ravan is an installable AI agent skill (`SKILL.md`) that prepares Persian (Farsi) narration before it goes into any voice, TTS, or video tool.

## Install

Install directly from GitHub:

```bash
npx skills add Lockedindev0/ravan
```

Or copy [SKILL.md](SKILL.md) manually into your agent's skills folder or system instructions.

## How to use

Once installed, ask your AI agent to rewrite any Persian text for voiceover and name the mode you want (`casual`, `pro`, or `conversational`):

```text
Rewrite this Persian script using Ravan in casual mode for a short video.
```

## Before / After

**Before (written for eyes):**
> در تاریخ 1405/09/29 هزینه API در ChatGPT برای طراحی UI/UX حدود 15% (معادل $50) کاهش یافت و در این دور جدید، ملک دستور داد زمین‌های کشت آباد شوند!

**After (written for ears):**
> در بیست و نهم آذرِ هزار و چهارصد و پنج، هزینهٔ اِی‌پی‌آی در چَت‌جی‌پی‌تی برایِ طراحیِ یوآی و یوایکس پانزده درصد کاهش یافت، که معادلِ پنجاه دلار است. در این دَورِ جدید، مَلِک دستور داد زمین‌هایِ کِشت آباد شوند.

## Modes

- `casual` — clean spoken Iranian Persian (`می‌شه`, `رو`) with short hooks for Reels, Shorts, and YouTube.
- `pro` — modern standard Persian (`است`, `می‌شود`) with measured pacing for documentaries and explainers.
- `conversational` — warm host-style cadence for podcasts and friendly dialogue.

## How it works

1. **The AI agent rewrites** phrasing, adds context-sensitive homograph diacritics (`مُلک` vs `مَلِک`), marks explicit Ezafe (`ـِ`), and adapts cadence using [SKILL.md](SKILL.md) and [prompts/](prompts/).
2. **The local deterministic checker** in `src/` (zero runtime dependencies, zero network calls) can verify the result by expanding leftover numbers, dates, percentages, currencies, units, and English acronyms, fixing Arabic letters and ZWNJ, stripping visual artifacts, and scoring readiness from 0 to 100:

```bash
npm install && npm run build
node dist/cli.js prepare --file draft.txt --output voiceover.txt
node dist/cli.js check --file voiceover.txt
```

## Limits

- Ravan does not generate audio or voice — it prepares text before you send it to a voice or video tool.
- Homograph pronunciation (such as `مُلک` vs `مَلِک` or `کِشت` vs `کُشت`) depends on context and is decided by the AI agent, not by deterministic regex rules.

## License

MIT
