#!/usr/bin/env node
/**
 * Ravan MCP Server - 100% local, zero-API-key, zero-dependency Model Context Protocol
 * server over stdio exposing three Persian TTS & narration tools:
 * - prepare_persian_tts
 * - get_persian_tts_prompt
 * - check_persian_tts_quality
 */

import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { assembleTtsPrompt, listModes } from "../prompts.js";
import {
  checkPersianTtsQuality,
  prepareTts,
  type TtsGlossary,
  type TtsPrepareOptions,
} from "../tts/index.js";

const SERVER_NAME = "ravan";
const SERVER_VERSION = "1.0.0";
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
  return [
    {
      name: "prepare_persian_tts",
      description:
        "Locally and deterministically preprocess a Persian script for speech and narration across GPT, Claude, Gemini, Grok, Meta Muse, Cursor, and any AI agent with zero external API calls: converts numbers/decimals/percentages/currencies/dates to spoken Persian words, expands English tech/AI acronyms via phonetic glossary, fixes Arabic chars and ZWNJ boundaries, preserves diacritics and Ezafe markers, strips Markdown/URLs/emojis/hashtags, and shapes breath pauses.",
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
              glossary: {
                type: "object",
                additionalProperties: { type: "string" },
                description: 'Custom term-to-Persian-phonetic overrides (e.g. { "Ravan": "رَوان" }).',
              },
              expandNumbers: {
                type: "boolean",
                description: "Convert numbers, decimals, percentages, currencies, and dates to spoken words (default: true).",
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

function parseTtsOptions(raw: unknown): TtsPrepareOptions {
  if (!raw || typeof raw !== "object") {
    return {};
  }
  const obj = raw as Record<string, unknown>;
  const opts: TtsPrepareOptions = {};

  if (obj["glossary"] !== undefined) {
    const rawGlossary = obj["glossary"];
    if (!rawGlossary || typeof rawGlossary !== "object" || Array.isArray(rawGlossary)) {
      throw new Error("Invalid options.glossary value. Expected a flat string-to-string object.");
    }
    const glossary: TtsGlossary = {};
    for (const [k, v] of Object.entries(rawGlossary as Record<string, unknown>)) {
      if (typeof v !== "string") {
        throw new Error(`Invalid options.glossary["${k}"]. Expected string.`);
      }
      glossary[k] = v;
    }
    opts.glossary = glossary;
  }

  if (obj["maxClauseWords"] !== undefined) {
    const num = obj["maxClauseWords"];
    if (typeof num !== "number" || !Number.isInteger(num) || num < 4) {
      throw new Error("Invalid options.maxClauseWords value. Expected integer >= 4.");
    }
    opts.maxClauseWords = num;
  }

  const boolKeys: Array<Exclude<keyof TtsPrepareOptions, "glossary" | "maxClauseWords">> = [
    "expandNumbers",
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

  return opts;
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
      const options = parseTtsOptions(args["options"]);
      const prepared = prepareTts(args["text"], options);
      return {
        content: [{ type: "text", text: prepared }],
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
