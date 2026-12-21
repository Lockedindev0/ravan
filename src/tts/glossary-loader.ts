/**
 * Node.js file loaders for custom user JSON glossaries and built-in domain glossary packs.
 * Kept separate from phonetics.ts so the core preprocessing pipeline stays browser-safe.
 */

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { resolvePackageRoot } from "../prompts.js";
import type { TtsGlossary } from "./types.js";

export function resolveGlossariesDir(overrideDir?: string): string {
  if (overrideDir) {
    return resolve(overrideDir);
  }
  return join(resolvePackageRoot(), "glossaries");
}

export function listGlossaryPacks(glossariesDir?: string): string[] {
  const dir = resolveGlossariesDir(glossariesDir);
  if (!existsSync(dir)) {
    return [];
  }
  return readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .map((file) => file.slice(0, -5))
    .sort();
}

/**
 * Loads and validates a flat JSON phonetic glossary file ({ "term": "persian phonetic" }).
 */
export function loadGlossaryFile(filePath: string): TtsGlossary {
  const resolved = resolve(filePath);
  const raw = readFileSync(resolved, "utf8");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Invalid JSON in glossary file "${resolved}": ${detail}`);
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(
      `Glossary file "${resolved}" must contain a flat JSON object mapping terms to Persian phonetic strings.`,
    );
  }

  const glossary: TtsGlossary = {};
  for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
    if (typeof value !== "string") {
      throw new Error(`Invalid glossary entry for "${key}": expected a string phonetic value.`);
    }
    const trimmedKey = key.trim();
    if (trimmedKey.length > 0) {
      glossary[trimmedKey] = value.trim();
    }
  }
  return glossary;
}

/**
 * Loads one or more built-in domain glossary packs (e.g. "tech", "finance", "medical", "sports")
 * and merges them cleanly in order.
 */
export function loadGlossaryPacks(packNames: string[], glossariesDir?: string): TtsGlossary {
  const dir = resolveGlossariesDir(glossariesDir);
  const merged: TtsGlossary = {};

  for (const rawName of packNames) {
    const name = rawName.trim().toLowerCase();
    if (name.length === 0) {
      continue;
    }
    if (!/^[a-z0-9-]+$/.test(name)) {
      throw new Error(`Invalid glossary pack name "${rawName}".`);
    }
    const filePath = join(dir, `${name}.json`);
    if (!existsSync(filePath)) {
      const available = listGlossaryPacks(dir);
      throw new Error(
        `Unknown glossary pack "${name}". Available packs: ${available.join(", ") || "(none)"}`,
      );
    }
    Object.assign(merged, loadGlossaryFile(filePath));
  }

  return merged;
}
