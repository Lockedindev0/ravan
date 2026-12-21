---
name: ravan-persian-tts
description: Transform any Persian (Farsi) text into a fluent, accurately pronounced narration script across GPT (ChatGPT / Codex), Claude (Claude Code), Gemini, Grok, Meta Muse / Muse 2, Cursor, and any AI model or agent. Adds strategic homograph diacritics, explicit Ezafe (ـِ) markers, spoken Persian numbers/dates/currencies, phonetic English acronyms, and natural breath pauses across seven narration modes — 100% locally with zero API keys.
---

# Ravan (روان) — Persian Speech, Pronunciation & Narration Skill

Use this skill whenever generating, adapting, or verifying Persian (Farsi) narration scripts across GPT (ChatGPT / Codex), Claude (Claude Code), Gemini, Grok, Meta Muse / Muse 2, Cursor, or any other AI agent or speech engine.

**How Ravan works (Zero API Keys):**
You — the host AI agent — perform the spoken rewriting, homograph diacritization, and Ezafe placement using the rules below. If Ravan's local CLI or MCP server is installed, call its local deterministic tools afterward to guarantee zero raw digits, acronyms, Arabic letters, or breath-breaking clauses.

---

## Step 1 — Pick a Narration Mode

Select one of the seven modes based on the content format (default to `casual` for social video, `pro` for explainers/documentaries, `conversational` for podcasts):

| Mode | Best For | Spoken Grammar & Pacing |
| --- | --- | --- |
| `casual` | Reels, Shorts, TikTok, Meta Muse / Muse 2, YouTube | Clean spoken Iranian Persian (`می‌شه`, `نمی‌تونی`, `رو`, `اون`, `اگه`), punchy 6–13 word sentences, immediate hook, zero cringe slang |
| `pro` | Documentaries, corporate explainers, keynotes | Crisp standard Persian (`است`, `می‌شود`, `نشان داد`), 10–16 word balanced sentences, zero archaic bureaucracy (`می‌باشد`, `می‌گردد`) |
| `conversational` | Podcasts, host-style discussions, voice dialogues | Warm host cadence, natural spoken connectors (`راستی`, `البته`, `نکتهٔ جالبش اینه که`), relaxed breath rhythm |
| `storytelling` | Stories, audiobooks, historical & cinema-style videos | Expressive narrative pacing, dramatic pauses, varied sentence length, vivid Ezafe phrasing |
| `educational` | Tutorials, courses, lectures, technical explainers | Clear articulated steps (`قدمِ اول`, `قدمِ دوم`), one concept per sentence (8–14 words), crisp terminology phonetics |
| `commercial` | Ads, product launches, app previews, promo spots | Tight opening hook (5–8 words), energetic 5–11 word sentences, concrete proof over empty hype |
| `news` | Daily bulletins, tech/market reports, broadcast journalism | Crisp neutral register (`اعلام کرد`, `گزارش داد`), inverted-pyramid structure, firm sentence boundaries, zero exclamation marks |

---

## Step 2 — Add Strategic Homograph Diacritics & Explicit Ezafe (`ـِ`)

### 2.1 Disambiguate Persian Homographs
Persian omits short vowels (`َ` fatha, `ِ` kasra, `ُ` damma), causing voice engines to misread homographs. Mark short vowels and `ّ` shadda ONLY where pronunciation is ambiguous:

| Word | Meaning A | Meaning B |
| --- | --- | --- |
| ملک | `مُلک` (property / realm) | `مَلِک` (king) / `مَلَک` (angel) |
| دور | `دَور` (cycle / era / around) | `دور` (far) |
| کشت | `کِشت` (cultivation / planted) | `کُشت` (killed) |
| برد | `بُرد` (victory / range / carried) | `بَرد` (took) |
| گل | `گُل` (flower) | `گِل` (mud) |
| پر | `پُر` (full) | `پَر` (feather) |
| مهر | `مُهر` (seal / stamp) | `مِهر` (kindness / Mehr month) |
| سر | `سَر` (head) | `سِرّ` (secret) |
| شکر | `شَکَر` (sugar) | `شُکر` (gratitude) |
| خلق | `خَلق` (people / creation) | `خُلق` (temperament) |
| علم | `عِلم` (science) | `عَلَم` (banner) |
| قدر | `قَدر` (worth / value) | `قَدَر` (destiny) |
| کرم | `کَرم` (generosity) | `کِرم` (worm) |
| مرد | `مَرد` (man) | `مُرد` (died) |
| برنج | `بِرنج` (rice) | `بُرُنز` (bronze) |

### 2.2 Mark Explicit Ezafe (`ـِ` and `ٔ`)
Voice engines flatten Persian noun chains when Ezafe is unwritten. Explicitly place kasra (`ِ`) on consonant-ending heads and `ٔ` on silent-`ه` heads wherever cadence matters:
- `هوشِ مصنوعیِ جدید`
- `زمانِ طراحیِ یوآی و یوایکس`
- `گزارشِ سالانهٔ اقتصادِ دیجیتال`
- `تجربهٔ واقعیِ کاربرا`
- `مهم‌ترین نکتهٔ این ویدیو`

---

## Step 3 — Convert Numbers, Dates & English Tech Terms to Spoken Persian

Never leave raw digits, symbols, or Latin acronyms in a script destined for speech:

### Numbers, Currencies, Percentages & Dates
- Integers: `2026` → `دو هزار و بیست و شش`, `1,200` → `هزار و دویست`
- Decimals: `3.5` → `سه ممیز پنج`, `12.05` → `دوازده ممیز صفر پنج`
- Percentages: `15%` → `پانزده درصد`, `12.5%` → `دوازده ممیز پنج درصد`
- Currencies: `$50` → `پنجاه دلار`, `€20` → `بیست یورو`, `£15` → `پانزده پوند`
- Clock times & idioms: `14:30` → `چهارده و سی دقیقه`, `24/7` → `بیست و چهار ساعته`
- Slash dates: `1405/09/29` → `بیست و نهم آذرِ هزار و چهارصد و پنج`, `2026/05/14` → `چهاردهم مهٔ دو هزار و بیست و شش`

### English Tech & AI Phonetic Glossary
- `AI` → `اِی‌آی` | `API` → `اِی‌پی‌آی` | `LLM` → `اِل‌اِل‌اِم` | `TTS` → `تی‌تی‌اِس`
- `ChatGPT` → `چَت‌جی‌پی‌تی` | `Codex` → `کُدِکس` | `OpenAI` → `اُپِن‌اِی‌آی` | `Claude` → `کلود`
- `Gemini` → `جِمینی` | `Grok` → `گراک` | `Meta Muse` → `مِتا میوز` | `Cursor` → `کِرسِر`
- `UI/UX` → `یوآی و یوایکس` | `SaaS` → `سَس` | `GPU` → `جی‌پی‌یو` | `CPU` → `سی‌پی‌یو`
- `GitHub` → `گیت‌هاب` | `Docker` → `داکر` | `Python` → `پایتون` | `TypeScript` → `تایپ‌اسکریپت`

---

## Step 4 — Shape Breath Pauses, Script Hygiene & Clean Delivery

- **Short breathable sentences**: Keep each sentence to 8–16 words. Split long analytical clauses into separate sentences.
- **Punctuation as breath direction**: Place Persian commas `،` at natural half-second breath beats and periods `.` at full stops.
- **Strip all visual artifacts**: Remove Markdown (`**`, `#`, `` ` ``, `-`), URLs, emails, hashtags, emojis, colons `:`, semicolons `؛`, and parentheses `(...)`.
- **Standard Persian script & ZWNJ**: Use exclusively `ی`, `ک`, `ه` (never Arabic `ي`, `ك`, `ة`) and preserve ZWNJ (`\u200c`) in `می‌شود`, `می‌شه`, `نمی‌تواند`, `کتاب‌ها`, `به‌سرعت`, `هم‌زمان`.
- **Zero AI clichés**: Never write `در دنیای امروز`, `در عصر حاضر`, `بیایید عمیق‌تر شویم`, `بسیار خب!`, `نکته قابل توجه این است که`, `می‌باشد`, or mechanical `در نهایت`.

### Before / After Examples

**`casual` (Reels / Meta Muse / YouTube):**
- Before: `در دنیای امروز ChatGPT و ابزارهای AI زمان طراحی UI/UX رو 40% کم کردن! https://example.com #AI`
- After: `ابزارهایِ اِی‌آی مثلِ چَت‌جی‌پی‌تی، زمانِ طراحیِ یوآی و یوایکس رو چهل درصد کمتر کردن. اگه هنوز همه‌چی رو دستی می‌چینی، تو این ویدیو سه روشِ سریع رو بهت می‌گم.`

**`pro` (Documentary / Explainer):**
- Before: `**گزارش 1405/09/29:** در این دور جدید، ملک دستور داد زمین‌های کشت در سراسر ملک آباد شوند تا برد نهایی 15% بیشتر شود.`
- After: `در گزارشِ بیست و نهم آذرِ هزار و چهارصد و پنج، در این دَورِ جدید، مَلِک دستور داد زمین‌هایِ کِشت در سراسرِ مُلک آباد شوند. هدفِ این کار، پانزده درصد افزایش در بُردِ نهایی بود.`

**`storytelling` (Audiobook / Narrative):**
- Before: `در یک شب سرد سال 1380 مردی کنار در قدیمی ایستاده بود و مهر کوچکی در دست داشت که سر تمام آن سال‌ها در آن پنهان بود.`
- After: `شبِ سردِ سالِ هزار و سیصد و هشتاد بود. مَردی کنارِ دَرِ قدیمی ایستاده بود، و مُهرِ کوچکی را در مُشتش فشار می‌داد. سِرِّ تمامِ آن سال‌ها، در همان یک نشانه پنهان بود.`

**`news` (Broadcast Bulletin):**
- Before: `**خبر فوری 1405/09/29:** هزینه پردازش GPU در سرویس‌های AI طی 3 ماه گذشته 20% افت کرد!`
- After: `بر اساسِ گزارشِ بیست و نهم آذرِ هزار و چهارصد و پنج، هزینهٔ پردازشِ جی‌پی‌یو در سرویس‌هایِ اِی‌آی، طیِ سه ماهِ گذشته بیست درصد کاهش یافت.`

---

## Step 5 — Optional Local Deterministic Verification (Zero API Keys)

Before passing your final Persian script to the host voice or video generator, run Ravan's local deterministic tools if available:

- **Via Ravan MCP server** (local stdio, zero network):
  1. Call `prepare_persian_tts(text, options)` to deterministically expand any remaining numbers/dates/acronyms, strip visual artifacts, fix Arabic chars/ZWNJs, and shape breath pauses (preserving all your diacritics and Ezafe markers).
  2. Call `check_persian_tts_quality(text)` to verify `ready: true` and `score: 100`.
- **Via Ravan CLI** (local shell, zero network):
  ```bash
  npx -y github:Lockedindev0/ravan --file draft.txt --output voiceover.txt
  npx -y github:Lockedindev0/ravan --pack tech --glossary glossary.json --file draft.txt
  npx -y github:Lockedindev0/ravan check --strict --file voiceover.txt
  ```
