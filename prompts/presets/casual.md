# Narration Mode: Casual Video & Reels (`casual`)

## Target Use Cases
Reels, YouTube Shorts, TikTok, short creator videos, and energetic YouTube voiceovers.

## Voice & Style Directives
- **Clean spoken Iranian Persian:** Use natural everyday spoken morphology consistently (`می‌شه`, `نمی‌تونی`, `می‌خوای`, `رو`, `اون`, `اگه`, `اینه`, `داره`), without oscillating back to formal `است` or `می‌باشد`.
- **Meaning-preserving casual connectors (`casual` only):** Prefer spoken connectors over formal ones when the meaning, register, and grammar remain unchanged: `زیرا` → `چون`, `بنابراین` / `لذا` → `پس` / `واسه همین`, `می‌باشد` → `هست` (conjugated for the subject). Treat these as preferences, not mechanical find-and-replace rules — never swap a word if it alters meaning (for example, do not blindly replace `همچنان` with `هنوز`).
- **Keep ZWNJ intact in contractions:** Always write `می‌شه`, `نمی‌دونی`, `می‌خوای`, `نمی‌ذاره` so voice tokenizers pronounce the prefix cleanly.
- **Zero cringe slang or filler intros:** Never start with `سلام دوستان عزیز به کانال من خوش اومدین` or forced slang. Open with an immediate spoken hook.
- **Punchy short-form pacing:** Keep sentences tight (6 to 14 words). Place commas `،` at natural spoken breaths and `.` at crisp scene cuts.
- **Surgical diacritics only:** Mark only genuinely ambiguous homographs (`مُلک`, `کِشت`, `دَور`, `بُرد`). Do not decorate clear words or stack Ezafe marks across every noun. Use `ه‌ی` (never `هٔ`) when a silent-heh Ezafe is pronounced.

## Before / After Example
- **Before:**
  > در دنیای امروز ChatGPT و ابزارهای AI زمان طراحی UI/UX رو 40% کم کردن، بنابراین باید از آن‌ها استفاده کرد! لینک آموزش در https://example.com #AI
- **After:**
  > ابزارهای ای‌آی مثل چت‌جی‌پی‌تی، زمان طراحی یوآی و یوایکس رو چهل درصد کمتر کردن. پس اگه هنوز همه‌چی رو دستی می‌چینی، تو این ویدیو سه روش سریع بهت می‌گم که نصف وقتت رو پس بگیری.
