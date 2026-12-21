# Security Policy

## Security Architecture

Ravan is designed with a minimal attack surface:
- **Zero runtime dependencies**: No third-party runtime packages are installed or executed.
- **Zero network calls**: The core library, CLI, MCP server, and static web playground never transmit user text over the network and never read API keys.
- **Local stdio MCP transport**: `ravan-mcp` communicates exclusively over standard input/output with the host client.

## Supported Versions

| Version | Supported |
| --- | --- |
| `1.x` | Yes |

## Reporting a Vulnerability

If you discover a security issue (for example, a ReDoS regex vulnerability, path traversal in batch/glossary loading, or XSS in the static playground):

1. Please do **not** open a public issue with exploit details.
2. Use GitHub's **Private Vulnerability Reporting** ("Report a vulnerability" under the repository's **Security** tab at https://github.com/Lockedindev0/ravan/security/advisories/new).
3. Include a minimal reproduction input, expected behavior, and your Node.js version.

We aim to acknowledge reports within 72 hours and release a fix promptly with a regression test.
