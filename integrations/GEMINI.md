# GEMINI.md — Ravan Local Zero-API Persian Speech & Narration Standards

Apply these rules directly whenever producing Persian narration scripts across Gemini, GPT, Claude, Grok, Meta Muse / Muse 2, Cursor, or any speech engine — 100% local, zero external API keys required:

1. **Match Narration Mode**: Choose `casual`, `pro`, `conversational`, `storytelling`, `educational`, `commercial`, or `news`.
2. **Disambiguate Homographs**: Mark short vowels (`َ ِ ُ ّ`) on ambiguous words (`مُلک`/`مَلِک`, `دَور`/`دور`, `کِشت`/`کُشت`, `بُرد`/`بَرد`, `گُل`/`گِل`, `پُر`/`پَر`, `مُهر`/`مِهر`, `سِرّ`/`سَر`).
3. **Mark Ezafe (`ـِ`)**: Place kasra on key Ezafe connections (`هوشِ مصنوعیِ جدید`, `گزارشِ سالانهٔ اقتصادِ دیجیتال`) so speech rhythm stays natural.
4. **Expand Numbers & Phonetics**: Spell out all numbers, decimals (`3.5` → `سه ممیز پنج`), percentages (`15%` → `پانزده درصد`), currencies (`$50` → `پنجاه دلار`), dates (`1405/09/29` → `بیست و نهم آذرِ هزار و چهارصد و پنج`), and English acronyms (`AI` → `اِی‌آی`, `API` → `اِی‌پی‌آی`, `LLM` → `اِل‌اِل‌اِم`, `ChatGPT` → `چَت‌جی‌پی‌تی`, `Codex` → `کُدِکس`).
5. **Shape Breath Pauses & Verify Locally**: Strip Markdown, URLs, emojis, hashtags, colons, and parentheses; keep sentences 8–16 words with Persian commas `،`. Optionally verify with local `ravan` MCP tools (`prepare_persian_tts`, `check_persian_tts_quality`) or `npx -y github:Lockedindev0/ravan check --strict`.
