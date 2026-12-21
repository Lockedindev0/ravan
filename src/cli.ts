#!/usr/bin/env node
/**
 * Ravan CLI - 100% local, zero-API-key, zero-dependency Persian speech and narration
 * preprocessor, readiness linter, explainability reporter, batch processor, prompt printer,
 * skill installer, and stdio MCP server.
 */

import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { startMcpServer } from "./mcp/server.js";
import { assembleTtsPrompt, listModes, resolvePackageRoot } from "./prompts.js";
import {
  OUTPUT_PROFILES,
  checkPersianTtsQuality,
  isValidProfile,
  listGlossaryPacks,
  loadGlossaryFile,
  loadGlossaryPacks,
  prepareTtsDetailed,
  type OutputProfile,
  type TtsGlossary,
  type TtsPrepareOptions,
} from "./tts/index.js";

const VERSION = "1.1.0";

const HELP_TEXT = `ravan v${VERSION}
100% local, zero-API-key Persian (Farsi) TTS preprocessor, Agent Skill, and MCP server.

USAGE
  ravan [options] [text]          Deterministically preprocess Persian text for TTS (default)
  ravan <command> [options]

COMMANDS
  (default)   Run the local deterministic TTS preprocessor (numbers, dates, units, phonetics, prosody)
  check       Run the local TTS-readiness linter and print score + actionable fixes
  prompt      Print the pure Persian TTS System Prompt for copy-pasting into any AI tool
  init        Copy SKILL.md, .cursorrules, CLAUDE.md, or GEMINI.md into the current workspace
  mcp         Start the zero-dependency local stdio MCP server

DEFAULT OPTIONS
  -f, --file <path>             Read input script from file (or pipe via stdin)
  -o, --output <path>           Write prepared narration script to file
      --batch <dir>             Recursively process all .txt and .md files in a directory
      --out-dir <dir>           Output directory for --batch mode (required with --batch)
  -p, --profile <name>          Output profile: ${OUTPUT_PROFILES.join(" | ")} (default: plain)
      --list-profiles           Print available output profiles and exit
      --max-chars <num>         Smart chunking character cap per output segment
  -g, --glossary <path>         Custom JSON phonetic glossary ({ "term": "persian phonetic" })
      --pack <names>            Built-in domain glossary packs (comma-separated: tech,finance,medical,sports)
      --list-packs              Print available built-in glossary packs and exit
      --explain                 Print applied rule changes alongside the prepared text
      --json                    Print structured JSON result (text, profile, chunks, changes, quality)
      --disable-rule <ids>      Comma-separated rule IDs to skip (e.g. numbers.phone,numbers.ratio)
      --max-clause-words <num>  Max words before inserting a breath pause (default: 16)
      --no-numbers              Skip all number/date/unit/currency expansions
      --no-units                Skip unit and measure expansion
      --no-phones               Skip phone number and code expansion
      --no-dates                Skip date and date-range expansion
      --no-fractions            Skip fraction expansion
      --no-ordinals             Skip English ordinal expansion
      --no-ratios               Skip ratio expansion
      --no-phonetics            Skip English-to-Persian phonetic glossary expansion
      --no-prosody              Skip visual artifact stripping and breath-pause shaping

GLOBAL OPTIONS
  -h, --help      Show help for ravan or a specific command
  -v, --version   Print version number

EXAMPLES
  ravan --file draft.md --output voiceover.txt
  ravan --profile ssml --file draft.txt
  ravan --explain --pack tech --file draft.txt
  ravan --max-chars 300 --json --file long-script.txt
  ravan --batch ./scripts --out-dir ./prepared --profile muse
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
const BATCH_EXTENSIONS = new Set([".txt", ".md"]);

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

function collectBatchFiles(rootDir: string): string[] {
  const results: string[] = [];

  const walk = (dir: string): void => {
    const entries = readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && BATCH_EXTENSIONS.has(extname(entry.name).toLowerCase())) {
        results.push(fullPath);
      }
    }
  };

  walk(rootDir);
  return results.sort();
}

function runBatch(
  inputDir: string,
  outDir: string,
  prepareOptions: TtsPrepareOptions,
  jsonOutput: boolean,
): void {
  const resolvedInput = resolve(inputDir);
  const resolvedOut = resolve(outDir);

  if (!existsSync(resolvedInput) || !statSync(resolvedInput).isDirectory()) {
    throw new Error(`Batch input directory not found: ${resolvedInput}`);
  }

  const files = collectBatchFiles(resolvedInput);
  mkdirSync(resolvedOut, { recursive: true });

  const processed: Array<{
    input: string;
    output: string;
    chunks: number;
    changes: number;
    score: number;
    ready: boolean;
  }> = [];

  for (const filePath of files) {
    const rel = relative(resolvedInput, filePath);
    const targetPath = join(resolvedOut, rel);
    const content = readFileSync(filePath, "utf8");
    const result = prepareTtsDetailed(content, prepareOptions);
    mkdirSync(dirname(targetPath), { recursive: true });
    writeFileSync(targetPath, result.text.endsWith("\n") ? result.text : `${result.text}\n`, "utf8");

    processed.push({
      input: filePath,
      output: targetPath,
      chunks: result.chunks.length,
      changes: result.changes.length,
      score: result.quality.score,
      ready: result.quality.ready,
    });
  }

  if (jsonOutput) {
    process.stdout.write(
      `${JSON.stringify({ inputDir: resolvedInput, outDir: resolvedOut, filesProcessed: processed.length, files: processed }, null, 2)}\n`,
    );
    return;
  }

  process.stdout.write(
    `Processed ${processed.length} file(s) from ${resolvedInput} -> ${resolvedOut}\n`,
  );
  for (const item of processed) {
    process.stdout.write(
      `  ${relative(resolvedInput, item.input)} (score: ${item.score}/100, chunks: ${item.chunks}, changes: ${item.changes})\n`,
    );
  }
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
      batch: { type: "string" },
      "out-dir": { type: "string" },
      profile: { type: "string", short: "p" },
      "list-profiles": { type: "boolean" },
      "max-chars": { type: "string" },
      glossary: { type: "string", short: "g" },
      pack: { type: "string", multiple: true },
      "list-packs": { type: "boolean" },
      explain: { type: "boolean" },
      json: { type: "boolean" },
      "disable-rule": { type: "string", multiple: true },
      "max-clause-words": { type: "string" },
      "no-numbers": { type: "boolean" },
      "no-units": { type: "boolean" },
      "no-phones": { type: "boolean" },
      "no-dates": { type: "boolean" },
      "no-fractions": { type: "boolean" },
      "no-ordinals": { type: "boolean" },
      "no-ratios": { type: "boolean" },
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
  if (parsed.values["list-profiles"]) {
    process.stdout.write(`${OUTPUT_PROFILES.join("\n")}\n`);
    return;
  }
  if (parsed.values["list-packs"]) {
    process.stdout.write(`${listGlossaryPacks().join("\n")}\n`);
    return;
  }

  let profile: OutputProfile = "plain";
  if (parsed.values.profile !== undefined) {
    const rawProfile = parsed.values.profile.trim().toLowerCase();
    if (!isValidProfile(rawProfile)) {
      throw new Error(
        `Unknown --profile "${parsed.values.profile}". Available profiles: ${OUTPUT_PROFILES.join(", ")}`,
      );
    }
    profile = rawProfile;
  }

  let maxChars: number | undefined;
  if (parsed.values["max-chars"] !== undefined) {
    const num = Number(parsed.values["max-chars"]);
    if (!Number.isInteger(num) || num < 20) {
      throw new Error("Invalid --max-chars value. Expected an integer >= 20.");
    }
    maxChars = num;
  }

  let maxClauseWords: number | undefined;
  if (parsed.values["max-clause-words"] !== undefined) {
    const num = Number(parsed.values["max-clause-words"]);
    if (!Number.isInteger(num) || num < 4) {
      throw new Error("Invalid --max-clause-words value. Expected an integer >= 4.");
    }
    maxClauseWords = num;
  }

  // Merge domain packs first, then custom --glossary file (custom overrides packs)
  const mergedGlossary: TtsGlossary = {};
  let hasGlossary = false;

  if (parsed.values.pack && parsed.values.pack.length > 0) {
    const packNames = parsed.values.pack.flatMap((entry) => entry.split(","));
    Object.assign(mergedGlossary, loadGlossaryPacks(packNames));
    hasGlossary = true;
  }
  if (parsed.values.glossary) {
    Object.assign(mergedGlossary, loadGlossaryFile(parsed.values.glossary));
    hasGlossary = true;
  }

  const disabledRules = (parsed.values["disable-rule"] ?? [])
    .flatMap((entry) => entry.split(","))
    .map((id) => id.trim())
    .filter((id) => id.length > 0);

  const prepareOptions: TtsPrepareOptions = {
    profile,
    disabledRules,
    expandNumbers: !parsed.values["no-numbers"],
    expandUnits: !parsed.values["no-units"],
    expandPhones: !parsed.values["no-phones"],
    expandDates: !parsed.values["no-dates"],
    expandFractions: !parsed.values["no-fractions"],
    expandOrdinals: !parsed.values["no-ordinals"],
    expandRatios: !parsed.values["no-ratios"],
    expandPhonetics: !parsed.values["no-phonetics"],
    cleanProsody: !parsed.values["no-prosody"],
  };
  if (hasGlossary) {
    prepareOptions.glossary = mergedGlossary;
  }
  if (maxChars !== undefined) {
    prepareOptions.maxChars = maxChars;
  }
  if (maxClauseWords !== undefined) {
    prepareOptions.maxClauseWords = maxClauseWords;
  }

  if (parsed.values.batch) {
    const outDir = parsed.values["out-dir"];
    if (!outDir) {
      throw new Error("Batch mode requires --out-dir <dir>.");
    }
    runBatch(parsed.values.batch, outDir, prepareOptions, Boolean(parsed.values.json));
    return;
  }

  const input = await resolveInputText(parsed.values.file, parsed.positionals);
  const result = prepareTtsDetailed(input, prepareOptions);

  if (parsed.values.json) {
    writeOutput(`${JSON.stringify(result, null, 2)}\n`, parsed.values.output);
    return;
  }

  if (parsed.values.explain) {
    const lines: string[] = [
      result.text,
      "",
      `--- Explain (${result.changes.length} change(s), profile: ${result.profile}, chunks: ${result.chunks.length}, readiness: ${result.quality.score}/100) ---`,
    ];
    for (const change of result.changes) {
      lines.push(`  [${change.ruleId}] "${change.before}" -> "${change.after}"`);
    }
    writeOutput(`${lines.join("\n")}\n`, parsed.values.output);
    return;
  }

  writeOutput(result.text, parsed.values.output);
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

  await handlePrepareDefault(args);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Error: ${message}\n`);
  process.exitCode = 1;
});
