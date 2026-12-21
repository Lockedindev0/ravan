# CLAUDE.md — Ravan Local Zero-API Persian Speech & Narration Standards

When generating or adapting Persian (Farsi) narration scripts across Claude Code, GPT, Gemini, Grok, Meta Muse / Muse 2, Cursor, or any speech engine, apply these rules directly in your own generation — zero external API keys needed:

- **Pick a mode**: `casual`, `pro`, `conversational`, `storytelling`, `educational`, `commercial`, or `news`.
- **Homograph diacritics**: Always disambiguate homographs with short vowels (`مُلک` vs `مَلِک`, `دَور` vs `دور`, `کِشت` vs `کُشت`, `بُرد` vs `بَرد`, `گُل` vs `گِل`, `مُهر` vs `مِهر`, `سِرّ` vs `سَر`).
- **Explicit Ezafe (`ـِ`)**: Mark Ezafe kasra (`ِ`) across noun chains (`هوشِ مصنوعیِ جدید`, `زمانِ طراحیِ یوآی و یوایکس`) to prevent flat cadence.
- **Spoken expansion**: Write all numbers, decimals, percentages, currencies, and dates as Persian words; transcribe English acronyms and brands phonetically (`AI` → `اِی‌آی`, `API` → `اِی‌پی‌آی`, `LLM` → `اِل‌اِل‌اِم`, `ChatGPT` → `چَت‌جی‌پی‌تی`, `Codex` → `کُدِکس`, `GitHub` → `گیت‌هاب`).
- **Breath pacing & script hygiene**: Remove Markdown, URLs, hashtags, emojis, parentheses, and colons. Keep sentences 8–16 words long with Persian commas `،` at natural breath beats. Use Persian `ی`, `ک`, `ه` and ZWNJ (`\u200c`) strictly; never emit Arabic `ي`, `ك`, `ة` or robotic AI clichés (`در دنیای امروز`, `بیایید عمیق‌تر شویم`, `می‌باشد`).
- **Optional local verification**: Run the local `ravan` MCP tools (`prepare_persian_tts`, `check_persian_tts_quality`) or shell CLI (`npx -y github:Lockedindev0/ravan`, `npx -y github:Lockedindev0/ravan check --strict`) before sending the script to any voice or video generator.
