#!/usr/bin/env node
/**
 * Cross-platform test runner for Node 20, 22, and 24+ on Windows, macOS, and Linux.
 * Explicitly discovers compiled *.test.js files in dist-tests/tests/ and passes them
 * directly to `node --test` to avoid both Windows shell glob issues (Node 20) and
 * directory-argument differences (Node 22/24).
 */

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const testsDir = join(rootDir, "dist-tests", "tests");

if (!existsSync(testsDir)) {
  console.error(`Compiled tests directory not found: ${testsDir}`);
  process.exit(1);
}

const testFiles = readdirSync(testsDir)
  .filter((file) => file.endsWith(".test.js"))
  .sort()
  .map((file) => join(testsDir, file));

if (testFiles.length === 0) {
  console.error(`No compiled *.test.js files found in: ${testsDir}`);
  process.exit(1);
}

const result = spawnSync(process.execPath, ["--test", ...testFiles], {
  stdio: "inherit",
});

process.exit(result.status ?? 1);
