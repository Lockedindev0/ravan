## Summary
Describe what this PR changes and why.

## Type of Change
- [ ] Deterministic rule or normalizer improvement
- [ ] Phonetic glossary addition (`glossaries/*.json` or `src/tts/phonetics.ts`)
- [ ] Output profile or chunking improvement
- [ ] Narration prompt preset or eval benchmark case
- [ ] Playground or documentation update

## Checklist
- [ ] Zero runtime dependencies in `package.json` (`dependencies: {}`).
- [ ] Zero network calls or API keys in core, CLI, MCP server, and playground.
- [ ] All source code, identifiers, comments, and CLI help text are strictly in English.
- [ ] Added or updated golden tests and verified `npm run typecheck && npm run build && npm test`.
- [ ] If changing documented commands or outputs, verified the docs-sync test passes.
