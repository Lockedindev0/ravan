import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { handleJsonRpcRequest } from "../src/mcp/server.js";

describe("Ravan MCP stdio JSON-RPC server", () => {
  it("handles initialize and lists all three TTS tools", () => {
    const initResp = handleJsonRpcRequest({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2024-11-05" },
    });

    assert.ok(initResp);
    assert.equal(initResp.id, 1);
    const initResult = initResp.result as {
      protocolVersion: string;
      serverInfo: { name: string };
    };
    assert.equal(initResult.protocolVersion, "2024-11-05");
    assert.equal(initResult.serverInfo.name, "ravan");

    const listResp = handleJsonRpcRequest({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/list",
    });
    assert.ok(listResp);
    const listResult = listResp.result as { tools: Array<{ name: string }> };
    const names = listResult.tools.map((t) => t.name);
    assert.deepEqual(names, [
      "prepare_persian_tts",
      "get_persian_tts_prompt",
      "check_persian_tts_quality",
    ]);
  });

  it("executes prepare_persian_tts over tools/call with custom glossary", () => {
    const resp = handleJsonRpcRequest({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "prepare_persian_tts",
        arguments: {
          text: "در 1405/09/29 ابزار Ravan سرعت API را 15% بیشتر کرد ($50) #AI",
          options: {
            glossary: { Ravan: "رَوان" },
          },
        },
      },
    });

    assert.ok(resp);
    const result = resp.result as {
      isError?: boolean;
      content: Array<{ type: string; text: string }>;
    };
    assert.equal(result.isError, undefined);
    const text = result.content[0]?.text ?? "";
    assert.ok(text.includes("بیست و نهم آذر\u0650 هزار و چهارصد و پنج"));
    assert.ok(text.includes("رَوان"));
    assert.ok(text.includes("اِی‌پی‌آی"));
    assert.ok(text.includes("پانزده درصد"));
    assert.ok(text.includes("پنجاه دلار"));
    assert.ok(!text.includes("#AI"));
  });

  it("executes get_persian_tts_prompt over tools/call", () => {
    const resp = handleJsonRpcRequest({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "get_persian_tts_prompt",
        arguments: {
          mode: "pro",
          customRules: 'Pronounce "Ravan" as "رَوان".',
        },
      },
    });

    assert.ok(resp);
    const result = resp.result as {
      isError?: boolean;
      content: Array<{ type: string; text: string }>;
    };
    assert.equal(result.isError, undefined);
    assert.ok(result.content[0]?.text.includes("Narration Mode: Pro Documentary & Explainer"));
    assert.ok(result.content[0]?.text.includes("رَوان"));
  });

  it("executes check_persian_tts_quality over tools/call", () => {
    const resp = handleJsonRpcRequest({
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: {
        name: "check_persian_tts_quality",
        arguments: {
          text: "در تاریخ 1405/09/29 كتاب ها درباره AI و 15% رشد صحبت می کنند!",
        },
      },
    });

    assert.ok(resp);
    const result = resp.result as {
      isError?: boolean;
      content: Array<{ type: string; text: string }>;
    };
    assert.equal(result.isError, undefined);
    const report = JSON.parse(result.content[0]?.text ?? "{}") as {
      ready: boolean;
      summary: { unexpandedNumbers: number; rawEnglish: number; arabicChars: number };
    };
    assert.equal(report.ready, false);
    assert.ok(report.summary.unexpandedNumbers >= 2);
    assert.ok(report.summary.rawEnglish >= 1);
    assert.ok(report.summary.arabicChars >= 1);
  });

  it("returns null for JSON-RPC notifications and proper error codes for unknown methods", () => {
    const notif = handleJsonRpcRequest({
      jsonrpc: "2.0",
      method: "notifications/initialized",
    });
    assert.equal(notif, null);

    const unknown = handleJsonRpcRequest({
      jsonrpc: "2.0",
      id: 99,
      method: "nonexistent/method",
    });
    assert.ok(unknown?.error);
    assert.equal(unknown.error.code, -32601);
  });
});
