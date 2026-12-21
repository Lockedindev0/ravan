#!/usr/bin/env node
/**
 * Minimal internal verification helper for the Ravan skill.
 * Supports only `prepare` and `check` on text, stdin, or --file / --output.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { checkPersianTtsQuality, prepareTts } from "./tts/index.js";

const USAGE = `Usage:
  node dist/cli.js prepare [text] [--file <in>] [--output <out>]
  node dist/cli.js check   [text] [--file <in>]
`;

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

async function resolveInput(filePath: string | undefined, positionals: string[]): Promise<string> {
  if (filePath) {
    return readFileSync(resolve(filePath), "utf8");
  }
  if (positionals.length > 0) {
    return positionals.join(" ");
  }
  const piped = await readStdin();
  if (piped.length > 0) {
    return piped;
  }
  throw new Error("No input provided. Pass text, --file <path>, or stdin.");
}

function writeOut(text: string, outputPath?: string): void {
  const payload = text.endsWith("\n") ? text : `${text}\n`;
  if (outputPath) {
    const resolved = resolve(outputPath);
    mkdirSync(dirname(resolved), { recursive: true });
    writeFileSync(resolved, payload, "utf8");
    return;
  }
  process.stdout.write(payload);
}

async function main(): Promise<void> {
  const [command, ...rest] = process.argv.slice(2);

  if (!command || command === "-h" || command === "--help") {
    process.stdout.write(USAGE);
    return;
  }

  const parsed = parseArgs({
    args: rest,
    allowPositionals: true,
    options: {
      file: { type: "string", short: "f" },
      output: { type: "string", short: "o" },
    },
  });

  const input = await resolveInput(parsed.values.file, parsed.positionals);

  if (command === "prepare") {
    writeOut(prepareTts(input), parsed.values.output);
    return;
  }

  if (command === "check") {
    const report = checkPersianTtsQuality(input);
    const lines = [
      `Score: ${report.score}/100 (${report.ready ? "READY" : "NEEDS PREP"})`,
      ...report.issues.map(
        (i) =>
          `  [${i.severity.toUpperCase()}] ${i.line}:${i.column} (${i.category}) ${i.message} "${i.match}"${i.suggestion ? ` -> ${i.suggestion}` : ""}`,
      ),
    ];
    writeOut(lines.join("\n"), parsed.values.output);
    if (!report.ready) {
      process.exitCode = 1;
    }
    return;
  }

  throw new Error(`Unknown command "${command}". Expected "prepare" or "check".`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Error: ${message}\n`);
  process.exitCode = 1;
});
