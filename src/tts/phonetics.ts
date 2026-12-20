/**
 * Extensible English-to-Persian phonetic glossary for AI, engineering,
 * and brand terminology in Persian TTS narration.
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { TtsGlossary } from "./types.js";

export const DEFAULT_PHONETIC_GLOSSARY: Readonly<TtsGlossary> = Object.freeze({
  // AI, LLMs, and Voice/Video platforms
  "Meta Muse": "مِتا میوز",
  "Muse 2": "میوزِ دو",
  "OpenAI": "اُپِن‌اِی‌آی",
  "ChatGPT": "چَت‌جی‌پی‌تی",
  "Codex": "کُدِکس",
  "GPT-4o": "جی‌پی‌تی فور اُ",
  "GPT-4": "جی‌پی‌تی فور",
  "GPT-5": "جی‌پی‌تی فایو",
  "GPT": "جی‌پی‌تی",
  "HeyGen": "هِی‌جِن",
  "Midjourney": "میدجِرنی",
  "Anthropic": "آنتروپیک",
  "Claude Code": "کلود کد",
  "Claude": "کلود",
  "Gemini": "جِمینی",
  "Grok": "گراک",
  "Llama": "لاما",
  "Sora": "سورا",
  "DeepSeek": "دیپ‌سیک",
  "Perplexity": "پِرپلِکسیتی",
  "Runway": "ران‌وِی",
  "LLMs": "اِل‌اِل‌اِم‌ها",
  "LLM": "اِل‌اِل‌اِم",
  "AI": "اِی‌آی",
  "AGI": "اِی‌جی‌آی",
  "TTS": "تی‌تی‌اِس",
  "STT": "اِس‌تی‌تی",
  "RAG": "رَگ",
  "MCP": "اِم‌سی‌پی",
  "NLP": "اِن‌اِل‌پی",
  "OCR": "اُ‌سی‌آر",
  "GPU": "جی‌پی‌یو",
  "GPUs": "جی‌پی‌یوها",
  "CPU": "سی‌پی‌یو",
  "TPU": "تی‌پی‌یو",
  "NPU": "اِن‌پی‌یو",
  "VRAM": "وی‌رَم",
  "RAM": "رَم",

  // Software engineering, web, cloud, and protocols
  "UI/UX": "یوآی و یوایکس",
  "UX/UI": "یوایکس و یوآی",
  "CI/CD": "سی‌آی سی‌دی",
  "VS Code": "وی‌اِس‌کد",
  "Node.js": "نود‌جی‌اِس",
  "Next.js": "نِکست‌جی‌اِس",
  "Vue.js": "ویو‌جی‌اِس",
  "TypeScript": "تایپ‌اسکریپت",
  "JavaScript": "جاوااسکریپت",
  "Python": "پایتون",
  "React": "ری‌اَکت",
  "Kubernetes": "کوبرنِتیس",
  "Docker": "داکر",
  "GitHub": "گیت‌هاب",
  "GitLab": "گیت‌لَب",
  "Git": "گیت",
  "Cursor": "کِرسِر",
  "DevOps": "دِوآپس",
  "GraphQL": "گِرَف‌کیواِل",
  "NoSQL": "نواِس‌کیواِل",
  "SQL": "اِس‌کیواِل",
  "APIs": "اِی‌پی‌آی‌ها",
  "API": "اِی‌پی‌آی",
  "SDK": "اِس‌دی‌کِی",
  "CLI": "سی‌اِل‌آی",
  "UI": "یوآی",
  "UX": "یوایکس",
  "SaaS": "سَس",
  "PaaS": "پَس",
  "IaaS": "آی‌اِی‌اِس",
  "JSON": "جِیسون",
  "YAML": "یَمِل",
  "HTML": "اِچ‌تی‌اِم‌اِل",
  "CSS": "سی‌اِس‌اِس",
  "HTTPS": "اِچ‌تی‌تی‌پی‌اِس",
  "HTTP": "اِچ‌تی‌تی‌پی",
  "REST": "رِست",
  "URL": "یوآراِل",
  "PDF": "پی‌دی‌اِف",
  "CSV": "سی‌اِس‌وی",
  "PNG": "پی‌اِن‌جی",
  "SVG": "اِس‌وی‌جی",
  "MP3": "اِم‌پی‌تری",
  "MP4": "اِم‌پی‌فور",
  "WAV": "وِیو",
  "SEO": "سئو",
  "KPI": "کِی‌پی‌آی",
  "ROI": "آراُآی",
  "MVP": "اِم‌وی‌پی",
  "B2B": "بی‌توبی",
  "B2C": "بی‌توسی",
  "VR": "وی‌آر",
  "AR": "اِی‌آر",
  "IoT": "آی‌اُ‌تی",
  "VPN": "وی‌پی‌اِن",
  "DNS": "دی‌اِن‌اِس",
  "CDN": "سی‌دی‌اِن",
  "SSH": "اِس‌اِس‌اِچ",
  "SSL": "اِس‌اِس‌اِل",
  "TLS": "تی‌اِل‌اِس",
  "macOS": "مَک‌اُاِس",
  "iOS": "آی‌اُ‌اِس",
  "OS": "اُاِس",
  "Android": "اندروید",
  "Linux": "لینوکس",
  "Windows": "ویندوز",
  "AWS": "اِی‌دَبیلیواِس",
  "GCP": "جی‌سی‌پی",
  "Azure": "آژور",

  // Social & content platforms
  "YouTube": "یوتیوب",
  "Instagram": "اینستاگرام",
  "Telegram": "تلگرام",
  "LinkedIn": "لینکدین",
  "TikTok": "تیک‌تاک",
  "WhatsApp": "واتساپ",
  "Reels": "ریلز",
  "Shorts": "شورتس",
  "Podcast": "پادکست",
});

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Loads and validates a user-provided JSON phonetic glossary file.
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
    throw new Error(`Glossary file "${resolved}" must contain a flat JSON object mapping terms to Persian phonetic strings.`);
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
 * Replaces English acronyms, tech terms, and brand names using the built-in
 * glossary merged with any custom user entries (custom entries take precedence).
 */
export function applyPhoneticGlossary(text: string, customGlossary?: TtsGlossary): string {
  const merged = new Map<string, { term: string; phonetic: string }>();

  for (const [term, phonetic] of Object.entries(DEFAULT_PHONETIC_GLOSSARY)) {
    merged.set(term.toLowerCase(), { term, phonetic });
  }

  if (customGlossary) {
    for (const [term, phonetic] of Object.entries(customGlossary)) {
      const cleaned = term.trim();
      if (cleaned.length > 0) {
        merged.set(cleaned.toLowerCase(), { term: cleaned, phonetic: phonetic.trim() });
      }
    }
  }

  // Sort longest terms first so compound entries (UI/UX, ChatGPT, Meta Muse) win over substrings
  const entries = [...merged.values()].sort((a, b) => b.term.length - a.term.length);
  if (entries.length === 0) {
    return text;
  }

  const alternation = entries.map((e) => escapeRegExp(e.term)).join("|");
  // Guard boundaries so terms never match inside larger Latin or Persian words
  const pattern = new RegExp(
    `(?<![A-Za-z0-9_\\u0621-\\u06CC])(${alternation})(?![A-Za-z0-9_\\u0621-\\u06CC])`,
    "gi",
  );

  return text.replace(pattern, (matched) => {
    const entry = merged.get(matched.toLowerCase());
    return entry ? entry.phonetic : matched;
  });
}
