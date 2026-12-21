# Ecosystem Registration & Directory Manifests

This document provides ready-to-submit entries and verification details for listing **Ravan** in MCP registries, Agent Skill directories, and curated awesome lists.

> **Status note**: Entries below are submission-ready manifests for maintainers to submit manually; external third-party directories are not automatically modified by this repository.

---

## 1. MCP Server Directories

Target directories:
- `modelcontextprotocol/servers` (Community Servers)
- Smithery (`smithery.ai`)
- Glama (`glama.ai/mcp/servers`)
- PulseMCP (`pulsemcp.com`)

**Server descriptor**:

```json
{
  "name": "ravan",
  "title": "Ravan — Local Persian (Farsi) Speech & TTS Preprocessor",
  "description": "100% local, zero-API-key, zero-dependency MCP server that prepares Persian text for voiceover and TTS engines (numbers, Jalali/Gregorian dates, units, phone numbers, phonetic glossary, ZWNJ, output profiles, and 0-100 readiness linting).",
  "repository": "https://github.com/Lockedindev0/ravan",
  "license": "MIT",
  "transport": "stdio",
  "command": "npx",
  "args": ["-y", "github:Lockedindev0/ravan", "mcp"],
  "tools": [
    "prepare_persian_tts",
    "get_persian_tts_prompt",
    "check_persian_tts_quality"
  ],
  "requiresApiKey": false
}
```

---

## 2. Agent Skill Directories

Target directories:
- `skills.sh` / Agent Skills open directory
- Claude Code skills collections
- Cursor rules & skills directories

**Skill entry**:
- **Repository URL**: `https://github.com/Lockedindev0/ravan`
- **Skill File**: `SKILL.md` (at repository root)
- **Skill ID**: `ravan-persian-tts`
- **Requirements**: None (zero API keys, zero runtime dependencies)
- **One-line install into any workspace**:
  ```bash
  npx -y github:Lockedindev0/ravan init --target skill
  ```

---

## 3. Curated Awesome Lists (Suggested PR Blurb)

Target lists: `awesome-mcp-servers`, `awesome-persian-nlp`, `awesome-claude-skills`, `awesome-cursorrules`.

```markdown
- [Ravan](https://github.com/Lockedindev0/ravan) - 100% local, zero-API-key, zero-dependency Persian (Farsi) TTS/voiceover Agent Skill (`SKILL.md`), CLI, static web playground, and stdio MCP server with deterministic number/date/unit/phonetic expansion, engine profiles, and readiness linting.
```

---

## 4. Optional Future npm Publication

> **Verified npm check (2026-12-21)**: The bare package name `ravan` on `registry.npmjs.org` is already taken by an unrelated package (`ravan@2.0.0`, `"the best module"`). `ravan-tts` is currently available (`E404`).

To publish cleanly to npm with provenance later:
1. Update `package.json` `"name"` to `"ravan-tts"` or `"@lockedindev0/ravan"` (while keeping `"bin": { "ravan": "./dist/cli.js", "ravan-mcp": "./dist/mcp/server.js" }`).
2. Authenticate (`npm login`) or configure `NPM_TOKEN` in GitHub Actions.
3. Publish with `npm publish --access public --provenance`.
