/**
 * Local, zero-dependency output formatting profiles for downstream voice/video engines.
 * Formats already-normalized Persian narration into engine-friendly tags and chunk caps
 * without making any network calls or requiring API keys.
 */

import { chunkNarration } from "./chunker.js";
import { OUTPUT_PROFILES, type OutputProfile } from "./types.js";

export interface ProfileMetadata {
  name: OutputProfile;
  label: string;
  description: string;
  defaultMaxChars: number;
}

export const PROFILE_METADATA: Readonly<Record<OutputProfile, ProfileMetadata>> = Object.freeze({
  plain: {
    name: "plain",
    label: "Plain Text",
    description: "Clean UTF-8 spoken Persian with natural comma/period pauses and no markup tags.",
    defaultMaxChars: 0,
  },
  ssml: {
    name: "ssml",
    label: "W3C SSML",
    description: "Valid W3C SSML (<speak xml:lang=\"fa-IR\">) with paragraph/sentence tags and millisecond breath breaks.",
    defaultMaxChars: 3000,
  },
  elevenlabs: {
    name: "elevenlabs",
    label: "ElevenLabs",
    description: "Spoken Persian with <break time=\"...\"/> pause tags and <=2500-char segments.",
    defaultMaxChars: 2500,
  },
  gemini: {
    name: "gemini",
    label: "Gemini",
    description: "Clean spoken Persian chunked at <=1800 chars per segment with balanced breath pauses.",
    defaultMaxChars: 1800,
  },
  openai: {
    name: "openai",
    label: "OpenAI",
    description: "Clean spoken Persian chunked safely under OpenAI's 4096-char request limit.",
    defaultMaxChars: 4096,
  },
  heygen: {
    name: "heygen",
    label: "HeyGen",
    description: "Avatar lip-sync friendly Persian chunked at <=1500 chars per scene block.",
    defaultMaxChars: 1500,
  },
  muse: {
    name: "muse",
    label: "Meta Muse",
    description: "Short-form video voiceover beats chunked at <=1200 chars per clip.",
    defaultMaxChars: 1200,
  },
});

export function isValidProfile(value: string): value is OutputProfile {
  return (OUTPUT_PROFILES as readonly string[]).includes(value);
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toW3cSsml(chunk: string): string {
  const paragraphs = chunk
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  const formattedParagraphs = paragraphs.map((paragraph) => {
    const sentences = paragraph
      .split(/(?<=[.؟!])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const formattedSentences = sentences.map((sentence) => {
      const escaped = escapeXml(sentence).replace(/،\s*/g, '، <break time="250ms"/> ');
      return `<s>${escaped}</s>`;
    });

    return `  <p>${formattedSentences.join(' <break time="450ms"/> ')}</p>`;
  });

  return `<speak xml:lang="fa-IR">\n${formattedParagraphs.join('\n  <break time="750ms"/>\n')}\n</speak>`;
}

function toElevenLabsMarkup(chunk: string): string {
  const paragraphs = chunk
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  return paragraphs
    .map((paragraph) => {
      const sentences = paragraph
        .split(/(?<=[.؟!])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      return sentences.join(' <break time="0.4s" /> ');
    })
    .join('\n\n<break time="0.7s" />\n\n');
}

export interface FormattedProfileOutput {
  text: string;
  chunks: string[];
}

/**
 * Formats normalized spoken Persian text according to the chosen output profile
 * and optional character cap per chunk.
 */
export function formatForProfile(
  normalizedSpokenText: string,
  profile: OutputProfile,
  explicitMaxChars?: number,
): FormattedProfileOutput {
  const trimmed = normalizedSpokenText.trim();
  if (trimmed.length === 0) {
    return { text: "", chunks: [] };
  }

  const meta = PROFILE_METADATA[profile];
  const cap =
    explicitMaxChars !== undefined && explicitMaxChars > 0
      ? explicitMaxChars
      : meta.defaultMaxChars;

  // Reserve small headroom for SSML/break markup so formatted chunks stay under cap
  const rawCap =
    cap > 0 && (profile === "ssml" || profile === "elevenlabs")
      ? Math.max(80, Math.floor(cap * 0.75))
      : cap;

  const rawChunks = rawCap > 0 ? chunkNarration(trimmed, rawCap) : [trimmed];

  if (profile === "ssml") {
    const chunks = rawChunks.map(toW3cSsml);
    return { text: chunks.join("\n\n"), chunks };
  }

  if (profile === "elevenlabs") {
    const chunks = rawChunks.map(toElevenLabsMarkup);
    return { text: chunks.join("\n\n"), chunks };
  }

  // plain, gemini, openai, heygen, muse
  return {
    text: rawChunks.join("\n\n"),
    chunks: rawChunks,
  };
}
