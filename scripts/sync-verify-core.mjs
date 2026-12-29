#!/usr/bin/env node
/**
 * Regenerate scripts/verify-core/ from the compiled src/verify/ output.
 * scripts/verify must run from a fresh skill install with only Node >= 20
 * (no npm install / TypeScript build), so the compiled core is checked in.
 * Run via: npm run sync:verify-core
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const from = join(root, "dist", "verify");
const to = join(root, "scripts", "verify-core");
mkdirSync(to, { recursive: true });

const banner =
  "// Generated from src/verify/ by `npm run sync:verify-core`. Do not edit by hand.\n";
for (const name of ["normalize.js", "compare.js", "index.js"]) {
  const source = readFileSync(join(from, name), "utf8").replace(
    /\/\/# sourceMappingURL=.*$/m,
    "",
  );
  writeFileSync(join(to, name), banner + source);
  console.log(`synced scripts/verify-core/${name}`);
}
