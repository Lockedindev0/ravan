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

**Before (raw text):**
> در تاریخ 1405/09/29 هزینهٔ استفاده از API برای کاربران ChatGPT، 15% کمتر شد و به $50 رسید. در همین دور، ملک دستور داد زمین‌های کشت در سراسر ملک آباد شوند.

- Checker (`plain`): **`44/100` (`NEEDS PREP`)** — 6 issues (`3` unexpanded numbers, `2` raw English tokens, `1` `heh_hamza`), diacritic density **`0.00` marks/word** (`0` marks / `25` Persian words; ambiguous homographs unmarked).

**After (Ravan-prepared, `elevenlabs-v3` with surgical diacritics):**
> در بیست و نهم آذر هزار و چهارصد و پنج، هزینه‌ی استفاده از ای‌پی‌آی برای کاربران ChatGPT پانزده درصد کمتر شد و به پنجاه دلار رسید. [pause] در همین دَور، مَلِک دستور داد زمین‌های کِشت در سراسر مُلک آباد شوند.

- Checker (`elevenlabs-v3`): **`100/100` (`READY`)** — 0 issues, diacritic density **`0.13` marks/word** (`5` marks / `38` Persian words; warning threshold `0.35`).

*(In default `plain` mode, `ChatGPT` is transliterated as `چت‌جی‌پی‌تی` and `[pause]` is omitted — checker (`plain`): **`100/100` (`READY`)**, `0` issues, diacritic density **`0.13` marks/word**, `5` marks / `39` Persian words.)*

## Optional ElevenLabs Formatting

Default output is clean plain text with no tags. When you explicitly ask for ElevenLabs (for example, `"Prepare this for ElevenLabs"` or `"برای ElevenLabs آماده‌اش کن"`), Ravan keeps surgical diacritics at their strictest, keeps well-known English brand names like `ChatGPT` in Latin script while transliterating acronyms like `API`, and adds minimal format-specific pacing:

- **`elevenlabs-v3`** (default when no version is named) — sparse bracketed Audio Tags (`[pause]`, `[softly]`, `[excited]`, `[whispers]`, `[sighs]`), max 1–3 per paragraph, no `<break>` tags:
  > در بیست و نهم آذر هزار و چهارصد و پنج، هزینه‌ی استفاده از ای‌پی‌آی برای کاربران ChatGPT پانزده درصد کمتر شد و به پنجاه دلار رسید. [pause] در همین دَور، مَلِک دستور داد زمین‌های کِشت در سراسر مُلک آباد شوند.
- **`elevenlabs-v2`** (Multilingual v2 / Flash v2.5) — `<break time="0.5s" />` (`0.3s`–`1.0s`) only at key pauses, no bracketed tags (checker `elevenlabs-v2`: **`100/100` (`READY`)**, `0.13` marks/word):
  > در بیست و نهم آذر هزار و چهارصد و پنج، هزینه‌ی استفاده از ای‌پی‌آی برای کاربران ChatGPT پانزده درصد کمتر شد و به پنجاه دلار رسید. <break time="0.5s" /> در همین دَور، مَلِک دستور داد زمین‌های کِشت در سراسر مُلک آباد شوند.

## Modes

- `casual` — clean spoken Iranian Persian (`می‌شه`, `رو`, spoken connectors) with short hooks for Reels, Shorts, and YouTube.
- `pro` — modern standard Persian (`است`, `می‌شود`) with measured pacing for documentaries and explainers.
- `conversational` — warm host-style cadence for podcasts and friendly dialogue.

## How it works

1. **The AI agent rewrites** phrasing, adds surgical diacritics only on ambiguous homographs (`مُلک` vs `مَلِک`, `کِشت` vs `کُشت`), replaces TTS-unsafe `هٔ` with `ه‌ی`, and adapts breath rhythm using [SKILL.md](SKILL.md) and [prompts/](prompts/).
2. **The local deterministic checker** in `src/` (zero runtime dependencies, zero network calls) can verify the result by catching unexpanded numbers/dates/currencies, raw English acronyms or Latin stems with Persian suffixes, Arabic letters, `هٔ`, missing ZWNJ, over-diacritization, visual artifacts, and format-specific ElevenLabs tag issues, scoring readiness from 0 to 100:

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
