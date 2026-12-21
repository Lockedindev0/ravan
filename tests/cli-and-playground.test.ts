import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, it } from "node:test";
import { NARRATION_MODES, resolvePackageRoot } from "../src/prompts.js";
import { prepareTtsDetailed } from "../src/tts/index.js";

const pkgRoot = resolvePackageRoot();
const cliPath = join(pkgRoot, "dist", "cli.js");
const mcpPath = join(pkgRoot, "dist", "mcp", "server.js");

function runCli(args: string[], stdinText?: string): string {
  return execFileSync(process.execPath, [cliPath, ...args], {
    input: stdinText,
    encoding: "utf8",
    windowsHide: true,
  });
}

describe("CLI end-to-end execution (args, stdin, file, explain, batch, prompt, init, mcp)", () => {
  it("processes direct args, stdin, --explain, --json, --profile, and --pack", () => {
    const viaArg = runCli(["هزینه API حدود 15% ($50) است."]).trim();
    assert.equal(viaArg, "هزینه اِی‌پی‌آی حدود پانزده درصد، پنجاه دلار، است.");

    const viaStdin = runCli([], "در تاریخ 1405/09/29 تست شد.").trim();
    assert.equal(viaStdin, "در تاریخ بیست و نهم آذر\u0650 هزار و چهارصد و پنج تست شد.");

    const explained = runCli(["--explain", "--pack", "finance", "گزارش EBITDA با رشد 15%"]);
    assert.ok(explained.includes("ایبیتدا"));
    assert.ok(explained.includes("[phonetics.glossary]"));
    assert.ok(explained.includes("[numbers.percent]"));

    const asJson = JSON.parse(runCli(["--json", "--profile", "ssml", "قیمت $50 است."])) as {
      profile: string;
      text: string;
      chunks: string[];
      changes: Array<{ ruleId: string }>;
    };
    assert.equal(asJson.profile, "ssml");
    assert.ok(asJson.text.includes('<speak xml:lang="fa-IR">'));
    assert.ok(asJson.changes.some((c) => c.ruleId === "numbers.currency"));
  });

  it("supports recursive --batch processing and init across all targets on Windows/POSIX paths", () => {
    const workDir = mkdtempSync(join(tmpdir(), "ravan-cli-e2e-"));
    try {
      const inDir = join(workDir, "scripts");
      const nestedDir = join(inDir, "episode-1");
      const outDir = join(workDir, "prepared");
      mkdirSync(nestedDir, { recursive: true });

      writeFileSync(join(inDir, "intro.txt"), "نسخه 3.5 ابزار AI منتشر شد.", "utf8");
      writeFileSync(join(nestedDir, "notes.md"), "**هزینه API** حدود 15% کمتر شد.", "utf8");

      const batchJson = JSON.parse(
        runCli(["--batch", inDir, "--out-dir", outDir, "--profile", "muse", "--json"]),
      ) as { filesProcessed: number };
      assert.equal(batchJson.filesProcessed, 2);
      assert.ok(readFileSync(join(outDir, "intro.txt"), "utf8").includes("سه ممیز پنج"));
      assert.ok(readFileSync(join(outDir, "episode-1", "notes.md"), "utf8").includes("پانزده درصد"));

      // Test init for all targets
      const initDir = join(workDir, "workspace");
      runCli(["init", "--target", "all", "--dir", initDir]);
      assert.equal(existsSync(join(initDir, "SKILL.md")), true);
      assert.equal(existsSync(join(initDir, ".cursorrules")), true);
      assert.equal(existsSync(join(initDir, "CLAUDE.md")), true);
      assert.equal(existsSync(join(initDir, "GEMINI.md")), true);
    } finally {
      rmSync(workDir, { recursive: true, force: true });
    }
  });

  it("succeeds for prompt --mode across every mode in NARRATION_MODES and speaks JSON-RPC on stdio MCP", () => {
    const listed = runCli(["prompt", "--list-modes"])
      .trim()
      .split(/\r?\n/)
      .sort();
    assert.deepEqual(listed, [...NARRATION_MODES].sort());

    for (const mode of NARRATION_MODES) {
      const prompt = runCli(["prompt", "--mode", mode]);
      assert.ok(prompt.includes(`\`${mode}\``), `Prompt for mode "${mode}" missing mode tag`);
    }

    const mcpPayload =
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: "prepare_persian_tts",
          arguments: {
            text: "گزارش EBITDA حدود 15% رشد کرد.",
            options: { packs: ["finance"], explain: true },
          },
        },
      }) + "\n";

    const mcpOut = execFileSync(process.execPath, [mcpPath], {
      input: mcpPayload,
      encoding: "utf8",
      windowsHide: true,
    }).trim();

    const parsed = JSON.parse(mcpOut) as {
      result: { content: Array<{ text: string }> };
    };
    const body = JSON.parse(parsed.result.content[0]?.text ?? "{}") as {
      text: string;
      changes: Array<{ ruleId: string }>;
    };
    assert.ok(body.text.includes("ایبیتدا"));
    assert.ok(body.changes.length >= 2);
  });
});

describe("Static client-side Web Playground integrity", () => {
  it("bundles pure browser core matching Node core with zero external network fetches", async () => {
    const html = readFileSync(join(pkgRoot, "playground", "index.html"), "utf8");
    const css = readFileSync(join(pkgRoot, "playground", "styles.css"), "utf8");
    const appJs = readFileSync(join(pkgRoot, "playground", "app.js"), "utf8");

    // Zero external stylesheets, scripts, CDNs, or fetch/XHR calls
    assert.equal(/https?:\/\//i.test(html), false, "playground/index.html must have zero external URLs");
    assert.equal(/https?:\/\//i.test(css), false, "playground/styles.css must have zero external URLs");
    assert.equal(/\bfetch\s*\(|XMLHttpRequest|WebSocket/i.test(appJs), false, "playground/app.js must make zero network calls");

    const browserCorePath = join(pkgRoot, "playground", "core", "browser.js");
    assert.equal(existsSync(browserCorePath), true, "Missing playground/core/browser.js (run npm run build:playground)");

    const browserMod = (await import(pathToFileURL(browserCorePath).href)) as {
      prepareTtsDetailed: typeof prepareTtsDetailed;
    };

    const sample = "در تاریخ 1405/09/29 هزینه API حدود 15% ($50) با سرعت 60fps کاهش یافت.";
    assert.deepEqual(
      browserMod.prepareTtsDetailed(sample, { profile: "ssml" }),
      prepareTtsDetailed(sample, { profile: "ssml" }),
    );
  });
});
