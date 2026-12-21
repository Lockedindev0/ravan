#!/usr/bin/env node
/**
 * Ravan MCP Server - 100% local, zero-API-key, zero-dependency Model Context Protocol
 * server over stdio exposing three Persian speech & narration tools:
 * - prepare_persian_tts
 * - get_persian_tts_prompt
 * - check_persian_tts_quality
 */

import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { assembleTtsPrompt, listModes } from "../prompts.js";
import {
  OUTPUT_PROFILES,
  checkPersianTtsQuality,
  isValidProfile,
  listGlossaryPacks,
  loadGlossaryPacks,
  prepareTtsDetailed,
  type TtsGlossary,
  type TtsPrepareOptions,
} from "../tts/index.js";

const SERVER_NAME = "ravan";
const SERVER_VERSION = "1.1.0";
const DEFAULT_PROTOCOL_VERSION = "2024-11-05";

export interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export function getToolDefinitions(): McpToolDefinition[] {
  const modes = listModes();
  const packs = listGlossaryPacks();
  return [
    {
      name: "prepare_persian_tts",
      description:
        "Locally and deterministically preprocess a Persian script for speech and narration across GPT, Claude, Gemini, Grok, Meta Muse, Cursor, and any AI agent with zero external API calls: converts numbers/dates/units/phones/ratios/fractions/currencies to spoken Persian words, expands English acronyms via phonetic glossary or domain packs, fixes Arabic chars and ZWNJ boundaries, preserves diacritics and Ezafe markers, formats for destination profiles, and shapes breath pauses.",
      inputSchema: {
        type: "object",
        properties: {
          text: {
            type: "string",
            description: "The raw or diacritized Persian script to preprocess for voiceover/TTS.",
          },
          options: {
            type: "object",
            description: "Optional deterministic TTS preprocessing flags.",
            properties: {
              profile: {
                type: "string",
                enum: [...OUTPUT_PROFILES],
                description: `Target output profile (${OUTPUT_PROFILES.join(", ")}; default: "plain").`,
              },
              maxChars: {
                type: "integer",
                minimum: 20,
                description: "Optional maximum character cap per chunk.",
              },
              explain: {
                type: "boolean",
                description: "When true, return JSON with text, chunks, changes, and quality instead of plain text.",
              },
              packs: {
                type: "array",
                items: { type: "string", enum: packs.length > 0 ? packs : ["tech", "finance", "medical", "sports"] },
                description: "Optional built-in domain glossary packs to merge (e.g. ['tech', 'finance']).",
              },
              disabledRules: {
                type: "array",
                items: { type: "string" },
                description: "Optional rule IDs to skip (e.g. ['numbers.phone', 'numbers.ratio']).",
              },
              glossary: {
                type: "object",
                additionalProperties: { type: "string" },
                description: 'Custom term-to-Persian-phonetic overrides (e.g. { "Ravan": "رَوان" }).',
              },
              expandNumbers: {
                type: "boolean",
                description: "Convert numbers, decimals, percentages, currencies, units, and dates to spoken words (default: true).",
              },
              expandUnits: {
                type: "boolean",
                description: "Convert numeric units/measures (km, kg, GB, ms, °C, fps) to Persian (default: true).",
              },
              expandPhones: {
                type: "boolean",
                description: "Format phone numbers and leading-zero codes into spoken groups (default: true).",
              },
              expandDates: {
                type: "boolean",
                description: "Expand Jalali/Gregorian dates and date ranges (default: true).",
              },
              expandFractions: {
                type: "boolean",
                description: "Expand fractions like 1/2 and 3/4 (default: true).",
              },
              expandOrdinals: {
                type: "boolean",
                description: "Expand English suffix ordinals like 1st, 2nd, 3rd (default: true).",
              },
              expandRatios: {
                type: "boolean",
                description: "Expand numeric ratios like 16:9 and 4:3 (default: true).",
              },
              expandPhonetics: {
                type: "boolean",
                description: "Replace English acronyms and brand names using the phonetic glossary (default: true).",
              },
              cleanProsody: {
                type: "boolean",
                description: "Strip visual artifacts and shape breath-pause punctuation (default: true).",
              },
              maxClauseWords: {
                type: "integer",
                minimum: 4,
                description: "Maximum word count per clause before inserting a breath pause (default: 16).",
              },
              stripEmojis: {
                type: "boolean",
                description: "Strip emojis from output (default: true).",
              },
              stripUrls: {
                type: "boolean",
                description: "Strip URLs and email addresses from output (default: true).",
              },
              stripHashtags: {
                type: "boolean",
                description: "Strip hashtags from output (default: true).",
              },
              normalizeText: {
                type: "boolean",
                description: "Fix Arabic characters and ZWNJ boundaries (default: true).",
              },
            },
            additionalProperties: false,
          },
        },
        required: ["text"],
        additionalProperties: false,
      },
    },
    {
      name: "get_persian_tts_prompt",
      description:
        "Assemble the Ravan Persian Speech & Pronunciation System Prompt combining core homograph diacritics, Ezafe placement, and breath-pacing directives with an optional narration mode (casual, pro, conversational, storytelling, educational, commercial, news) and custom pronunciation rules.",
      inputSchema: {
        type: "object",
        properties: {
          mode: {
            type: "string",
            enum: modes,
            description: `Optional narration mode (${modes.join(", ")}). Omit for core speech prompt only.`,
          },
          customRules: {
            type: "string",
            description: "Optional custom pronunciation or brand directives appended to the prompt.",
          },
        },
        additionalProperties: false,
      },
    },
    {
      name: "check_persian_tts_quality",
      description:
        "Run a local deterministic TTS-readiness audit on a Persian script. Flags unexpanded numbers, raw English acronyms, Arabic characters, missing ZWNJ boundaries, visual formatting artifacts, and overly long breath-breaking sentences.",
      inputSchema: {
        type: "object",
        properties: {
          text: {
            type: "string",
            description: "The Persian voiceover script to audit.",
          },
        },
        required: ["text"],
        additionalProperties: false,
      },
    },
  ];
}

function parseTtsOptions(raw: unknown): { options: TtsPrepareOptions; explain: boolean } {
  if (!raw || typeof raw !== "object") {
    return { options: {}, explain: false };
  }
  const obj = raw as Record<string, unknown>;
  const opts: TtsPrepareOptions = {};
  let explain = false;

  if (obj["explain"] !== undefined) {
    if (typeof obj["explain"] !== "boolean") {
      throw new Error("Invalid options.explain value. Expected boolean.");
    }
    explain = obj["explain"];
  }

  if (obj["profile"] !== undefined) {
    if (typeof obj["profile"] !== "string" || !isValidProfile(obj["profile"])) {
      throw new Error(
        `Invalid options.profile value. Expected one of: ${OUTPUT_PROFILES.join(", ")}.`,
      );
    }
    opts.profile = obj["profile"];
  }

  if (obj["maxChars"] !== undefined) {
    const num = obj["maxChars"];
    if (typeof num !== "number" || !Number.isInteger(num) || num < 20) {
      throw new Error("Invalid options.maxChars value. Expected integer >= 20.");
    }
    opts.maxChars = num;
  }

  if (obj["disabledRules"] !== undefined) {
    if (!Array.isArray(obj["disabledRules"]) || obj["disabledRules"].some((r) => typeof r !== "string")) {
      throw new Error("Invalid options.disabledRules value. Expected array of strings.");
    }
    opts.disabledRules = obj["disabledRules"] as string[];
  }

  const mergedGlossary: TtsGlossary = {};
  let hasGlossary = false;

  if (obj["packs"] !== undefined) {
    if (!Array.isArray(obj["packs"]) || obj["packs"].some((p) => typeof p !== "string")) {
      throw new Error("Invalid options.packs value. Expected array of pack names.");
    }
    Object.assign(mergedGlossary, loadGlossaryPacks(obj["packs"] as string[]));
    hasGlossary = true;
  }

  if (obj["glossary"] !== undefined) {
    const rawGlossary = obj["glossary"];
    if (!rawGlossary || typeof rawGlossary !== "object" || Array.isArray(rawGlossary)) {
      throw new Error("Invalid options.glossary value. Expected a flat string-to-string object.");
    }
    for (const [k, v] of Object.entries(rawGlossary as Record<string, unknown>)) {
      if (typeof v !== "string") {
        throw new Error(`Invalid options.glossary["${k}"]. Expected string.`);
      }
      mergedGlossary[k] = v;
    }
    hasGlossary = true;
  }

  if (hasGlossary) {
    opts.glossary = mergedGlossary;
  }

  if (obj["maxClauseWords"] !== undefined) {
    const num = obj["maxClauseWords"];
    if (typeof num !== "number" || !Number.isInteger(num) || num < 4) {
      throw new Error("Invalid options.maxClauseWords value. Expected integer >= 4.");
    }
    opts.maxClauseWords = num;
  }

  const boolKeys: Array<
    Exclude<
      keyof TtsPrepareOptions,
      "glossary" | "maxClauseWords" | "profile" | "maxChars" | "disabledRules"
    >
  > = [
    "expandNumbers",
    "expandUnits",
    "expandPhones",
    "expandDates",
    "expandFractions",
    "expandOrdinals",
    "expandRatios",
    "expandPhonetics",
    "cleanProsody",
    "stripEmojis",
    "stripUrls",
    "stripHashtags",
    "normalizeText",
  ];

  for (const key of boolKeys) {
    const value = obj[key];
    if (typeof value === "boolean") {
      opts[key] = value;
    } else if (value !== undefined) {
      throw new Error(`Invalid options.${key} value. Expected boolean.`);
    }
  }

  return { options: opts, explain };
}

function executeTool(name: string, args: Record<string, unknown>): {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
} {
  try {
    if (name === "prepare_persian_tts") {
      if (typeof args["text"] !== "string") {
        throw new Error('Missing required string argument "text".');
      }
      const { options, explain } = parseTtsOptions(args["options"]);
      const result = prepareTtsDetailed(args["text"], options);
      return {
        content: [
          {
            type: "text",
            text: explain ? JSON.stringify(result, null, 2) : result.text,
          },
        ],
      };
    }

    if (name === "get_persian_tts_prompt") {
      const mode = args["mode"];
      const customRules = args["customRules"];
      if (mode !== undefined && typeof mode !== "string") {
        throw new Error('Argument "mode" must be a string.');
      }
      if (customRules !== undefined && typeof customRules !== "string") {
        throw new Error('Argument "customRules" must be a string.');
      }
      const promptArgs: { mode?: string; customRules?: string } = {};
      if (mode !== undefined) {
        promptArgs.mode = mode;
      }
      if (customRules !== undefined) {
        promptArgs.customRules = customRules;
      }
      return {
        content: [{ type: "text", text: assembleTtsPrompt(promptArgs) }],
      };
    }

    if (name === "check_persian_tts_quality") {
      if (typeof args["text"] !== "string") {
        throw new Error('Missing required string argument "text".');
      }
      const report = checkPersianTtsQuality(args["text"]);
      return {
        content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
      };
    }

    return {
      isError: true,
      content: [{ type: "text", text: `Unknown tool: ${name}` }],
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      isError: true,
      content: [{ type: "text", text: `Tool execution error: ${message}` }],
    };
  }
}

export function handleJsonRpcRequest(request: JsonRpcRequest): JsonRpcResponse | null {
  const id = request.id ?? null;
  const isNotification = request.id === undefined;

  if (request.jsonrpc !== "2.0" || typeof request.method !== "string") {
    if (isNotification) {
      return null;
    }
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32600, message: "Invalid JSON-RPC 2.0 request." },
    };
  }

  switch (request.method) {
    case "initialize": {
      const requestedVersion =
        typeof request.params?.["protocolVersion"] === "string"
          ? request.params["protocolVersion"]
          : DEFAULT_PROTOCOL_VERSION;
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: requestedVersion,
          capabilities: {
            tools: {},
          },
          serverInfo: {
            name: SERVER_NAME,
            version: SERVER_VERSION,
          },
        },
      };
    }

    case "notifications/initialized":
    case "notifications/cancelled":
      return null;

    case "ping":
      return {
        jsonrpc: "2.0",
        id,
        result: {},
      };

    case "tools/list":
      return {
        jsonrpc: "2.0",
        id,
        result: {
          tools: getToolDefinitions(),
        },
      };

    case "tools/call": {
      const toolName = request.params?.["name"];
      const toolArgs = request.params?.["arguments"];
      if (typeof toolName !== "string") {
        return {
          jsonrpc: "2.0",
          id,
          error: { code: -32602, message: 'Missing required string parameter "name".' },
        };
      }
      const safeArgs =
        toolArgs && typeof toolArgs === "object" && !Array.isArray(toolArgs)
          ? (toolArgs as Record<string, unknown>)
          : {};
      const toolResult = executeTool(toolName, safeArgs);
      return {
        jsonrpc: "2.0",
        id,
        result: toolResult,
      };
    }

    default: {
      if (isNotification) {
        return null;
      }
      return {
        jsonrpc: "2.0",
        id,
        error: {
          code: -32601,
          message: `Method not found: ${request.method}`,
        },
      };
    }
  }
}

export function startMcpServer(): void {
  const rl = createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });

  const writeResponse = (response: JsonRpcResponse): void => {
    process.stdout.write(`${JSON.stringify(response)}\n`);
  };

  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (trimmed.length === 0) {
      return;
    }

    let parsed: JsonRpcRequest;
    try {
      parsed = JSON.parse(trimmed) as JsonRpcRequest;
    } catch {
      writeResponse({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error: invalid JSON." },
      });
      return;
    }

    const response = handleJsonRpcRequest(parsed);
    if (response !== null) {
      writeResponse(response);
    }
  });
}

const isDirectEntry =
  process.argv[1] !== undefined &&
  fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase();

if (isDirectEntry) {
  startMcpServer();
}
