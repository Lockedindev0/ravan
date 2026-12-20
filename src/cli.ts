#!/usr/bin/env node
/**
 * Ravan CLI - 100% local, zero-API-key, zero-dependency Persian TTS and voiceover
 * preprocessor, readiness linter, prompt printer, skill installer, and stdio MCP server.
 */

import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { startMcpServer } from "./mcp/server.js";
import { assembleTtsPrompt, listModes, resolvePackageRoot } from "./prompts.js";
import {
  checkPersianTtsQuality,
  loadGlossaryFile,
  prepareTts,
  type TtsGlossary,
  type TtsPrepareOptions,
} from "./tts/index.js";

const VERSION = "1.0.0";

const HELP_TEXT = `ravan v${VERSION}
100% local, zero-API-key Persian (Farsi) TTS preprocessor, Agent Skill, and MCP server.

USAGE
  ravan [options] [text]          Deterministically preprocess Persian text for TTS (default)
  ravan <command> [options]

COMMANDS
  (default)   Run the local deterministic TTS preprocessor (numbers, dates, phonetics, prosody)
  check       Run the local TTS-readiness linter and print score + actionable fixes
  prompt      Print the pure Persian TTS System Prompt for copy-pasting into any AI tool
  init        Copy SKILL.md, .cursorrules, CLAUDE.md, or GEMINI.md into the current workspace
  mcp         Start the zero-dependency local stdio MCP server

DEFAULT OPTIONS
  -f, --file <path>             Read input script from file (or pipe via stdin)
  -o, --output <path>           Write prepared narration script to file
  -g, --glossary <path>         Custom JSON phonetic glossary ({ "term": "persian phonetic" })
      --max-clause-words <num>  Max words before inserting a breath pause (default: 16)
      --no-numbers              Skip number/date/currency-to-words expansion
      --no-phonetics            Skip English-to-Persian phonetic glossary expansion
      --no-prosody              Skip visual artifact stripping and breath-pause shaping

GLOBAL OPTIONS
  -h, --help      Show help for ravan or a specific command
  -v, --version   Print version number

EXAMPLES
  ravan --file draft.md --output voiceover.txt
  ravan --glossary glossary.json --file script.txt
  ravan check --strict --file voiceover.txt
  ravan prompt --mode casual
  ravan init --target skill
  ravan mcp

Run "ravan <command> --help" for command-specific options.
`;

const COMMAND_HELP: Record<string, string> = {
  check: `ravan check [options] [text]

Run the local deterministic TTS-readiness linter.
Flags unexpanded numbers, raw English acronyms, Arabic chars, missing ZWNJs,
visual formatting artifacts, and overly long breath-breaking sentences.

OPTIONS
  -f, --file <path>   Read input script from file
      --json          Output structured JSON report
      --strict        Exit with code 1 if any TTS issues are detected
  -h, --help          Show this help text
`,
  prompt: `ravan prompt [options]

Print the pure Persian TTS System Prompt to stdout for pasting into any AI tool
or agent platform that does not load SKILL.md natively.

OPTIONS
      --mode <name>           Narration mode (${listModes().join(", ")})
  -c, --custom-rules <file>   Append custom pronunciation or brand rules from a file
      --list-modes            Print available narration modes and exit
  -h, --help                  Show this help text
`,
  init: `ravan init [options]

Copy ready-to-use Agent Skill or rule files into a target workspace directory.

OPTIONS
  -t, --target <kind>   Template: skill | cursor | claude | gemini | all (default: all)
      --dir <path>      Destination directory (default: current working directory)
      --force           Overwrite existing files
  -h, --help            Show this help text
`,
  mcp: `ravan mcp

Start the zero-dependency local stdio Model Context Protocol (MCP) server exposing:
  - prepare_persian_tts
  - get_persian_tts_prompt
  - check_persian_tts_quality
`,
};

const SUBCOMMANDS = new Set(["check", "prompt", "init", "mcp"]);

async function readStdin(): Promise<string> {
  if (process.stdin.isTTY) {
    return "";
  }
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk, "utf8") : chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function resolveInputText(filePath: string | undefined, positionals: string[]): Promise<string> {
  if (filePath) {
    return readFileSync(resolve(filePath), "utf8");
  }
  if (positionals.length > 0) {
    return positionals.join(" ");
  }
  const stdinText = await readStdin();
  if (stdinText.length > 0) {
    return stdinText;
  }
  throw new Error("No input script provided. Pass text directly, use --file <path>, or pipe via stdin.");
}

function writeOutput(text: string, outputPath?: string): void {
  if (outputPath) {
    const resolved = resolve(outputPath);
    mkdirSync(dirname(resolved), { recursive: true });
    writeFileSync(resolved, text, "utf8");
    return;
  }
  process.stdout.write(text.endsWith("\n") ? text : `${text}\n`);
}

async function handlePrepareDefault(argv: string[]): Promise<void> {
  const parsed = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
      file: { type: "string", short: "f" },
      output: { type: "string", short: "o" },
      glossary: { type: "string", short: "g" },
      "max-clause-words": { type: "string" },
      "no-numbers": { type: "boolean" },
      "no-phonetics": { type: "boolean" },
      "no-prosody": { type: "boolean" },
    },
  });

  if (parsed.values.help) {
    process.stdout.write(HELP_TEXT);
    return;
  }
  if (parsed.values.version) {
    process.stdout.write(`${VERSION}\n`);
    return;
  }

  const input = await resolveInputText(parsed.values.file, parsed.positionals);

  let glossary: TtsGlossary | undefined;
  if (parsed.values.glossary) {
    glossary = loadGlossaryFile(parsed.values.glossary);
  }

  let maxClauseWords: number | undefined;
  if (parsed.values["max-clause-words"] !== undefined) {
    const num = Number(parsed.values["max-clause-words"]);
    if (!Number.isInteger(num) || num < 4) {
      throw new Error("Invalid --max-clause-words value. Expected an integer >= 4.");
    }
    maxClauseWords = num;
  }

  const prepareOptions: TtsPrepareOptions = {
    expandNumbers: !parsed.values["no-numbers"],
    expandPhonetics: !parsed.values["no-phonetics"],
    cleanProsody: !parsed.values["no-prosody"],
  };
  if (glossary !== undefined) {
    prepareOptions.glossary = glossary;
  }
  if (maxClauseWords !== undefined) {
    prepareOptions.maxClauseWords = maxClauseWords;
  }

  const script = prepareTts(input, prepareOptions);
  writeOutput(script, parsed.values.output);
}

function handlePrompt(argv: string[]): void {
  const parsed = parseArgs({
    args: argv,
    allowPositionals: false,
    options: {
      help: { type: "boolean", short: "h" },
      mode: { type: "string", short: "m" },
      "custom-rules": { type: "string", short: "c" },
      "list-modes": { type: "boolean" },
    },
  });

  if (parsed.values.help) {
    process.stdout.write(COMMAND_HELP["prompt"] ?? "");
    return;
  }

  if (parsed.values["list-modes"]) {
    process.stdout.write(`${listModes().join("\n")}\n`);
    return;
  }

  let customRules: string | undefined;
  if (parsed.values["custom-rules"]) {
    customRules = readFileSync(resolve(parsed.values["custom-rules"]), "utf8");
  }

  const promptArgs: { mode?: string; customRules?: string } = {};
  if (parsed.values.mode !== undefined) {
    promptArgs.mode = parsed.values.mode;
  }
  if (customRules !== undefined) {
    promptArgs.customRules = customRules;
  }

  process.stdout.write(assembleTtsPrompt(promptArgs));
}

async function handleCheck(argv: string[]): Promise<void> {
  const parsed = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      help: { type: "boolean", short: "h" },
      file: { type: "string", short: "f" },
      json: { type: "boolean" },
      strict: { type: "boolean" },
    },
  });

  if (parsed.values.help) {
    process.stdout.write(COMMAND_HELP["check"] ?? "");
    return;
  }

  const input = await resolveInputText(parsed.values.file, parsed.positionals);
  const report = checkPersianTtsQuality(input);

  if (parsed.values.json) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } else {
    const lines: string[] = [
      `Persian TTS Readiness Score: ${report.score}/100 (${report.ready ? "READY" : "NEEDS PREP"})`,
      `Issues: ${report.summary.totalIssues} total ` +
        `(numbers: ${report.summary.unexpandedNumbers}, english: ${report.summary.rawEnglish}, ` +
        `arabic: ${report.summary.arabicChars}, zwnj: ${report.summary.missingZwnj}, ` +
        `visual: ${report.summary.visualArtifacts}, pauses: ${report.summary.missingPauses})`,
    ];

    for (const issue of report.issues) {
      const suggestionText = issue.suggestion ? ` -> ${issue.suggestion}` : "";
      lines.push(
        `  [${issue.severity.toUpperCase()}] ${issue.line}:${issue.column} (${issue.category}) ${issue.message} Match: "${issue.match}"${suggestionText}`,
      );
    }

    process.stdout.write(`${lines.join("\n")}\n`);
  }

  if (parsed.values.strict && !report.ready) {
    process.exitCode = 1;
  }
}

interface InitTargetSpec {
  sourceRelativeFromRoot: string;
  destRelative: string;
}

const INIT_TARGETS: Record<string, InitTargetSpec[]> = {
  skill: [{ sourceRelativeFromRoot: "SKILL.md", destRelative: "SKILL.md" }],
  cursor: [{ sourceRelativeFromRoot: join("integrations", ".cursorrules"), destRelative: ".cursorrules" }],
  claude: [{ sourceRelativeFromRoot: join("integrations", "CLAUDE.md"), destRelative: "CLAUDE.md" }],
  gemini: [{ sourceRelativeFromRoot: join("integrations", "GEMINI.md"), destRelative: "GEMINI.md" }],
  all: [
    { sourceRelativeFromRoot: "SKILL.md", destRelative: "SKILL.md" },
    { sourceRelativeFromRoot: join("integrations", ".cursorrules"), destRelative: ".cursorrules" },
    { sourceRelativeFromRoot: join("integrations", "CLAUDE.md"), destRelative: "CLAUDE.md" },
    { sourceRelativeFromRoot: join("integrations", "GEMINI.md"), destRelative: "GEMINI.md" },
  ],
};

function handleInit(argv: string[]): void {
  const parsed = parseArgs({
    args: argv,
    allowPositionals: false,
    options: {
      help: { type: "boolean", short: "h" },
      target: { type: "string", short: "t", default: "all" },
      dir: { type: "string", default: "." },
      force: { type: "boolean", default: false },
    },
  });

  if (parsed.values.help) {
    process.stdout.write(COMMAND_HELP["init"] ?? "");
    return;
  }

  const targetKey = (parsed.values.target ?? "all").toLowerCase();
  const specs = INIT_TARGETS[targetKey];
  if (!specs) {
    throw new Error(
      `Unknown --target "${targetKey}". Expected one of: skill, cursor, claude, gemini, all.`,
    );
  }

  const pkgRoot = resolvePackageRoot();
  const destRoot = resolve(parsed.values.dir ?? ".");
  mkdirSync(destRoot, { recursive: true });

  for (const spec of specs) {
    const src = join(pkgRoot, spec.sourceRelativeFromRoot);
    const dst = join(destRoot, spec.destRelative);

    if (!existsSync(src)) {
      throw new Error(`Template file missing at: ${src}`);
    }
    if (existsSync(dst) && !parsed.values.force) {
      process.stdout.write(`Skipped existing file: ${dst} (use --force to overwrite)\n`);
      continue;
    }
    copyFileSync(src, dst);
    process.stdout.write(`Created: ${dst}\n`);
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const first = args[0];

  if (!first && process.stdin.isTTY) {
    process.stdout.write(HELP_TEXT);
    return;
  }

  if (first === "-h" || first === "--help") {
    process.stdout.write(HELP_TEXT);
    return;
  }

  if (first === "-v" || first === "--version") {
    process.stdout.write(`${VERSION}\n`);
    return;
  }

  if (first && SUBCOMMANDS.has(first)) {
    const subArgs = args.slice(1);
    switch (first) {
      case "check":
        await handleCheck(subArgs);
        return;
      case "prompt":
        handlePrompt(subArgs);
        return;
      case "init":
        handleInit(subArgs);
        return;
      case "mcp":
        if (subArgs.includes("-h") || subArgs.includes("--help")) {
          process.stdout.write(COMMAND_HELP["mcp"] ?? "");
          return;
        }
        startMcpServer();
        return;
    }
  }

  // Default command: run local deterministic TTS preprocessor
  await handlePrepareDefault(args);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Error: ${message}\n`);
  process.exitCode = 1;
});
