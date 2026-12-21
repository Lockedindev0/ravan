---
name: ravan-persian-tts
description: Rewrite Persian (Farsi) narration text the way people actually speak before sending it to any voice, TTS, or video tool. Applies spoken grammar, homograph diacritics (مُلک vs مَلِک), explicit Ezafe (ـِ), spoken Persian numbers/dates/percentages/currencies, phonetic English acronyms, breath pauses, and clean Persian script with ZWNJ across three modes (casual, pro, conversational).
---

# Ravan (روان) — Persian Narration & Speech Skill

Use this skill whenever generating, adapting, or checking Persian (Farsi) narration text before sending it to any voice, TTS, or video tool.

**How Ravan works:**
You — the host AI agent — perform the spoken rewriting, homograph diacritization, and Ezafe placement using the rules below. If this repository is cloned locally, you can optionally run its deterministic checker to confirm zero unexpanded numbers, raw English acronyms, Arabic letters, missing ZWNJs, or breath-breaking sentences.

---

## Step 1 — Pick a Narration Mode

Select one of the three modes based on the format (default to `casual` for short video, `pro` for explainers/documentaries, `conversational` for podcasts):

| Mode | Best For | Spoken Grammar & Pacing |
| --- | --- | --- |
| `casual` | Reels, Shorts, TikTok, YouTube clips | Clean spoken Iranian Persian (`می‌شه`, `نمی‌تونی`, `رو`, `اون`, `اگه`), punchy 6–13 word sentences, immediate hook, zero cringe slang |
| `pro` | Documentaries, corporate explainers, keynotes | Crisp standard Persian (`است`, `می‌شود`, `نشان داد`), 10–16 word balanced sentences, zero archaic bureaucracy (`می‌باشد`, `می‌گردد`) |
| `conversational` | Podcasts, host-style discussions, voice dialogues | Warm host cadence, natural spoken connectors (`راستی`, `البته`, `نکتهٔ جالبش اینه که`), relaxed breath rhythm |

---

## Step 2 — Add Strategic Homograph Diacritics & Explicit Ezafe (`ـِ`)

### 2.1 Disambiguate Persian Homographs
Persian omits short vowels (`َ` fatha, `ِ` kasra, `ُ` damma), causing voice tools to misread homographs. Mark short vowels and `ّ` shadda ONLY where pronunciation is ambiguous:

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
- `ChatGPT` → `چَت‌جی‌پی‌تی` | `Codex` → `کُدِکس` | `Claude` → `کلود` | `Grok` → `گراک`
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

**`casual` (Reels / YouTube):**
- Before: `در دنیای امروز ChatGPT و ابزارهای AI زمان طراحی UI/UX رو 40% کم کردن! https://example.com #AI`
- After: `ابزارهایِ اِی‌آی مثلِ چَت‌جی‌پی‌تی، زمانِ طراحیِ یوآی و یوایکس رو چهل درصد کمتر کردن. اگه هنوز همه‌چی رو دستی می‌چینی، تو این ویدیو سه روشِ سریع رو بهت می‌گم.`

**`pro` (Documentary / Explainer):**
- Before: `**گزارش 1405/09/29:** در این دور جدید، ملک دستور داد زمین‌های کشت در سراسر ملک آباد شوند تا برد نهایی 15% بیشتر شود.`
- After: `در گزارشِ بیست و نهم آذرِ هزار و چهارصد و پنج، در این دَورِ جدید، مَلِک دستور داد زمین‌هایِ کِشت در سراسرِ مُلک آباد شوند. هدفِ این کار، پانزده درصد افزایش در بُردِ نهایی بود.`

**`conversational` (Podcast / Dialogue):**
- Before: `بسیاری از تولیدکنندگان محتوا در سال 2026 از ابزارهای TTS برای ساخت پادکست با AI استفاده می‌کنند اما مشکل اصلی تلفظ غلط کلمات و نبود مکث طبیعی است.`
- After: `تا حالا دقت کردی چرا بیشترِ صداهایِ فارسیِ اِی‌آی، هنوز یه کم رباتی به نظر می‌رسن؟ تو سالِ دو هزار و بیست و شش، ابزارهایِ تی‌تی‌اِس خیلی پیشرفت کردن، اما مشکلِ اصلی جایِ دیگه‌ست. وقتی متنِ فارسی، مکثِ طبیعی و نشونهٔ اضافه نداشته باشه، حتی بهترین صدایِ دنیا هم نمی‌تونه درست بخونتش.`

---

## Step 5 — Optional Local Verification

If you have this repository cloned locally (Node.js >= 20, `npm install && npm run build`), you can deterministically clean and score any narration file offline:

```bash
node dist/cli.js prepare --file draft.txt --output voiceover.txt
node dist/cli.js check --file voiceover.txt
```
