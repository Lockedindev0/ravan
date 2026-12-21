import { checkPersianTtsQuality, prepareTtsDetailed } from "./core/browser.js";
import { CORE_PROMPT, GLOSSARY_PACKS, MODE_PROMPTS } from "./data/bundle.js";

const EXAMPLES = {
  reels:
    "در تاریخ 1405/09/29 ابزارهای AI مثل ChatGPT زمان طراحی UI/UX رو 40% کم کردن و با فقط $15 در ماه روی GitHub آماده است! https://example.com #AI",
  doc:
    "برای خروجی ویدیو با نسبت 16:9 و سرعت 60fps، حداقل 16GB حافظه و 3/4 فضای خالی لازم است و دمای سیستم باید زیر 75°C بماند.",
  promo:
    "جشنواره ویژه 1404/01/01 - 1404/01/15 با تخفیف 25% شروع شد! برای سفارش با 0912-345-6789 تماس بگیرید.",
};

const I18N = {
  fa: {
    dir: "rtl",
    lang: "fa",
    toggle: "English",
    title: "روان — پیش‌پردازشگر محلی نریشن فارسی",
    subtitle: "صددرصد محلی در مرورگر شما. هیچ متنی از دستگاه خارج نمی‌شود.",
    profile: "قالب خروجی (Profile)",
    mode: "سبک پرامپت ایجنت (Mode)",
    maxChars: "سقف کاراکتر هر بخش (Max Chars)",
    packs: "بسته‌های تلفظ (Glossary Packs)",
    examples: "نمونه‌های آماده:",
    input: "متن ورودی",
    output: "خروجی آمادهٔ نریشن",
    changes: "تغییرات اعمال‌شده (Explain)",
    issues: "گزارش آمادگی ورودی (Readiness Audit)",
    copyOutput: "کپی خروجی",
    copyPrompt: "کپی پرامپت ایجنت",
    share: "کپی لینک نمونه",
    clear: "پاک کردن",
    copied: "کپی شد",
    noChanges: "تغییری ثبت نشده است.",
    noIssues: "متن ورودی از نظر قواعد قطعی آمادهٔ خوانش است.",
    boundary:
      "مرز ابزار قطعی و ایجنت هوش مصنوعی: پیش‌پردازشگر محلی روان اعداد، تاریخ‌ها، واحدها، شماره تلفن، مخفف‌های انگلیسی، حروف عربی، نیم‌فاصله و مکث‌ها را به‌صورت قطعی اصلاح می‌کند. برای اعراب‌گذاریِ هم‌نویسه‌ها (مثل مُلک و مَلِک) و نشانه‌گذاری کسرهٔ اضافه (ـِ)، دکمهٔ «کپی پرامپت ایجنت» را بزنید و در ایجنت خود استفاده کنید.",
  },
  en: {
    dir: "ltr",
    lang: "en",
    toggle: "فارسی",
    title: "Ravan — Local Persian TTS & Narration Playground",
    subtitle: "100% client-side in your browser. Zero network requests; no text leaves your device.",
    profile: "Output Profile",
    mode: "Agent Narration Mode",
    maxChars: "Max Characters per Chunk",
    packs: "Domain Glossary Packs",
    examples: "Quick examples:",
    input: "Input Text",
    output: "Voice-Ready Output",
    changes: "Applied Rule Changes (Explain)",
    issues: "Input Readiness Audit",
    copyOutput: "Copy Output",
    copyPrompt: "Copy Agent Prompt",
    share: "Copy Share Link",
    clear: "Clear",
    copied: "Copied",
    noChanges: "No deterministic changes applied.",
    noIssues: "No deterministic TTS issues detected in input.",
    boundary:
      "Deterministic vs. Agent Boundary: Ravan locally expands numbers, dates, units, phone numbers, English acronyms, Arabic chars, ZWNJs, and breath pauses. For homograph diacritics (مُلک vs مَلِک) and Ezafe (ـِ) marking, click 'Copy Agent Prompt' and run it in your AI agent.",
  },
};

let currentLang = "fa";

const inputEl = document.getElementById("input-text");
const outputEl = document.getElementById("output-text");
const profileEl = document.getElementById("profile-select");
const modeEl = document.getElementById("mode-select");
const maxCharsEl = document.getElementById("max-chars");
const packsEl = document.getElementById("pack-checkboxes");
const inputMetaEl = document.getElementById("input-meta");
const outputMetaEl = document.getElementById("output-meta");
const inputScoreEl = document.getElementById("input-score-pill");
const outputScoreEl = document.getElementById("output-score-pill");
const changesEl = document.getElementById("changes-list");
const issuesEl = document.getElementById("issues-list");

function buildPackCheckboxes() {
  packsEl.textContent = "";
  for (const name of Object.keys(GLOSSARY_PACKS)) {
    const label = document.createElement("label");
    label.className = "pack-item";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = name;
    checkbox.addEventListener("change", runPipeline);
    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(name));
    packsEl.appendChild(label);
  }
}

function getSelectedGlossary() {
  const merged = {};
  const checked = packsEl.querySelectorAll("input[type='checkbox']:checked");
  for (const box of checked) {
    const pack = GLOSSARY_PACKS[box.value];
    if (pack) {
      Object.assign(merged, pack);
    }
  }
  return Object.keys(merged).length > 0 ? merged : undefined;
}

function scoreClass(score, ready) {
  if (ready && score >= 90) return "ok";
  if (score >= 60) return "warn";
  return "err";
}

function renderList(container, items, emptyText) {
  container.textContent = "";
  if (items.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = emptyText;
    container.appendChild(empty);
    return;
  }
  for (const node of items) {
    container.appendChild(node);
  }
}

function runPipeline() {
  const raw = inputEl.value;
  const profile = profileEl.value;
  const maxCharsVal = Number(maxCharsEl.value);
  const glossary = getSelectedGlossary();

  const options = { profile };
  if (Number.isInteger(maxCharsVal) && maxCharsVal >= 20) {
    options.maxChars = maxCharsVal;
  }
  if (glossary) {
    options.glossary = glossary;
  }

  const inputAudit = checkPersianTtsQuality(raw);
  const result = prepareTtsDetailed(raw, options);

  outputEl.value = result.text;
  outputEl.dir = profile === "ssml" ? "ltr" : "rtl";

  inputMetaEl.textContent = `${raw.length} chars`;
  outputMetaEl.textContent = `${result.text.length} chars | ${result.chunks.length} chunk(s)`;

  inputScoreEl.textContent = `Input: ${inputAudit.score}/100`;
  inputScoreEl.className = `score-pill ${scoreClass(inputAudit.score, inputAudit.ready)}`;

  outputScoreEl.textContent = `Output: ${result.quality.score}/100 (${result.quality.ready ? "READY" : "CHECK"})`;
  outputScoreEl.className = `score-pill ${scoreClass(result.quality.score, result.quality.ready)}`;

  const dict = I18N[currentLang];

  const changeNodes = result.changes.map((c) => {
    const card = document.createElement("div");
    card.className = "item-card";

    const tag = document.createElement("span");
    tag.className = "item-tag";
    tag.textContent = c.ruleId;
    card.appendChild(tag);

    const before = document.createElement("span");
    before.className = "item-before";
    before.textContent = c.before.length > 70 ? `${c.before.slice(0, 70)}...` : c.before;
    card.appendChild(before);

    card.appendChild(document.createTextNode(" → "));

    const after = document.createElement("span");
    after.className = "item-after";
    after.textContent = c.after.length > 70 ? `${c.after.slice(0, 70)}...` : c.after;
    card.appendChild(after);

    return card;
  });
  renderList(changesEl, changeNodes, dict.noChanges);

  const issueNodes = inputAudit.issues.map((issue) => {
    const card = document.createElement("div");
    card.className = "item-card";

    const tag = document.createElement("span");
    tag.className = "item-tag";
    tag.textContent = issue.category;
    card.appendChild(tag);

    const text = document.createElement("span");
    text.textContent = `${issue.message} ("${issue.match}"${issue.suggestion ? ` → ${issue.suggestion}` : ""})`;
    card.appendChild(text);

    return card;
  });
  renderList(issuesEl, issueNodes, dict.noIssues);
}

function applyLanguage(lang) {
  currentLang = lang;
  const d = I18N[lang];
  document.documentElement.lang = d.lang;
  document.documentElement.dir = d.dir;
  document.getElementById("lang-toggle").textContent = d.toggle;
  document.getElementById("title").textContent = d.title;
  document.getElementById("subtitle").textContent = d.subtitle;
  document.getElementById("label-profile").textContent = d.profile;
  document.getElementById("label-mode").textContent = d.mode;
  document.getElementById("label-maxchars").textContent = d.maxChars;
  document.getElementById("label-packs").textContent = d.packs;
  document.getElementById("label-examples").textContent = d.examples;
  document.getElementById("label-input").textContent = d.input;
  document.getElementById("label-output").textContent = d.output;
  document.getElementById("label-changes").textContent = d.changes;
  document.getElementById("label-issues").textContent = d.issues;
  document.getElementById("copy-output-btn").textContent = d.copyOutput;
  document.getElementById("copy-prompt-btn").textContent = d.copyPrompt;
  document.getElementById("share-btn").textContent = d.share;
  document.getElementById("clear-btn").textContent = d.clear;
  document.getElementById("boundary-note").textContent = d.boundary;
  runPipeline();
}

function loadFromHash() {
  const hash = window.location.hash.replace(/^#/, "");
  if (!hash) {
    inputEl.value = EXAMPLES.reels;
    return;
  }
  const params = new URLSearchParams(hash);
  const text = params.get("text");
  const profile = params.get("profile");
  const mode = params.get("mode");
  if (text) inputEl.value = text;
  if (profile && profileEl.querySelector(`option[value="${profile}"]`)) {
    profileEl.value = profile;
  }
  if (mode && modeEl.querySelector(`option[value="${mode}"]`)) {
    modeEl.value = mode;
  }
}

async function copyWithFeedback(button, text) {
  await navigator.clipboard.writeText(text);
  const original = button.textContent;
  button.textContent = I18N[currentLang].copied;
  setTimeout(() => {
    button.textContent = original;
  }, 1200);
}

buildPackCheckboxes();
loadFromHash();
applyLanguage("fa");

inputEl.addEventListener("input", runPipeline);
profileEl.addEventListener("change", runPipeline);
maxCharsEl.addEventListener("input", runPipeline);

document.getElementById("lang-toggle").addEventListener("click", () => {
  applyLanguage(currentLang === "fa" ? "en" : "fa");
});

document.getElementById("clear-btn").addEventListener("click", () => {
  inputEl.value = "";
  runPipeline();
});

document.getElementById("copy-output-btn").addEventListener("click", (e) => {
  copyWithFeedback(e.currentTarget, outputEl.value);
});

document.getElementById("copy-prompt-btn").addEventListener("click", (e) => {
  const mode = modeEl.value;
  const preset = MODE_PROMPTS[mode] || "";
  const fullPrompt = preset ? `${CORE_PROMPT}\n\n---\n\n${preset}\n` : `${CORE_PROMPT}\n`;
  copyWithFeedback(e.currentTarget, fullPrompt);
});

document.getElementById("share-btn").addEventListener("click", (e) => {
  const params = new URLSearchParams({
    text: inputEl.value,
    profile: profileEl.value,
    mode: modeEl.value,
  });
  const url = `${window.location.origin}${window.location.pathname}#${params.toString()}`;
  window.history.replaceState(null, "", `#${params.toString()}`);
  copyWithFeedback(e.currentTarget, url);
});

for (const chip of document.querySelectorAll(".chip")) {
  chip.addEventListener("click", () => {
    const key = chip.getAttribute("data-example");
    if (key && EXAMPLES[key]) {
      inputEl.value = EXAMPLES[key];
      runPipeline();
    }
  });
}
