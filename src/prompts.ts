import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const NARRATION_MODES = [
  "casual",
  "pro",
  "conversational",
  "storytelling",
  "educational",
  "commercial",
  "news",
] as const;

export type NarrationMode = (typeof NARRATION_MODES)[number];

export interface AssembleTtsPromptOptions {
  /**
   * Optional narration mode preset
   * ("casual" | "pro" | "conversational" | "storytelling" | "educational" | "commercial" | "news").
   */
  mode?: string;
  /**
   * Optional custom pronunciation or brand directives injected at runtime.
   */
  customRules?: string;
  /**
   * Optional override for the prompts directory.
   */
  promptsDir?: string;
}

export function resolvePackageRoot(): string {
  const currentFile = fileURLToPath(import.meta.url);
  let dir = dirname(currentFile);

  for (let depth = 0; depth < 6; depth++) {
    if (existsSync(join(dir, "prompts", "core.md"))) {
      return dir;
    }
    const parent = dirname(dir);
    if (parent === dir) {
      break;
    }
    dir = parent;
  }

  return resolve(dirname(currentFile), "..");
}

export function resolvePromptsDir(overrideDir?: string): string {
  if (overrideDir) {
    return resolve(overrideDir);
  }
  return join(resolvePackageRoot(), "prompts");
}

export function listModes(promptsDir?: string): string[] {
  const presetsPath = join(resolvePromptsDir(promptsDir), "presets");
  if (!existsSync(presetsPath)) {
    return [...NARRATION_MODES];
  }
  return readdirSync(presetsPath)
    .filter((file) => file.endsWith(".md"))
    .map((file) => file.slice(0, -3))
    .sort();
}

export function isValidMode(name: string, promptsDir?: string): boolean {
  return listModes(promptsDir).includes(name);
}

/**
 * Loads prompts/core.md (Persian Speech & Pronunciation Master Prompt),
 * optionally composes a narration mode preset (casual, pro, conversational),
 * and appends custom user/project pronunciation rules.
 */
export function assembleTtsPrompt(options: AssembleTtsPromptOptions = {}): string {
  const promptsDir = resolvePromptsDir(options.promptsDir);
  const corePath = join(promptsDir, "core.md");

  if (!existsSync(corePath)) {
    throw new Error(`Core TTS prompt file not found at: ${corePath}`);
  }

  const sections: string[] = [readFileSync(corePath, "utf8").trim()];

  if (options.mode && options.mode.trim().length > 0) {
    const modeName = options.mode.trim();
    if (!/^[a-z0-9-]+$/i.test(modeName)) {
      throw new Error(`Invalid narration mode "${modeName}". Use alphanumeric characters and hyphens only.`);
    }

    const presetPath = join(promptsDir, "presets", `${modeName}.md`);
    if (!existsSync(presetPath)) {
      const available = listModes(promptsDir);
      throw new Error(
        `Unknown narration mode "${modeName}". Available modes: ${available.join(", ")}`,
      );
    }

    sections.push(readFileSync(presetPath, "utf8").trim());
  }

  if (options.customRules && options.customRules.trim().length > 0) {
    sections.push(
      [
        "# Custom Pronunciation & Project Rules",
        "",
        "Apply the following custom pronunciation or brand directives alongside the rules above while preserving Persian orthographic and phonetic accuracy.",
        "",
        options.customRules.trim(),
      ].join("\n"),
    );
  }

  return sections.join("\n\n---\n\n") + "\n";
}
