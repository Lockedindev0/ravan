/**
 * Prosody shaping and visual-artifact stripping for Persian TTS scripts.
 * Removes Markdown syntax, URLs, emojis, and hashtags; converts visual punctuation
 * into spoken pauses; and splits long sentences into breathable narration chunks.
 */

export interface ProsodyStripOptions {
  stripEmojis: boolean;
  stripUrls: boolean;
  stripHashtags: boolean;
}

export interface ProsodyShapeOptions {
  maxClauseWords: number;
}

// Primary Persian discourse connectors where a narrator cleanly pauses
const PRIMARY_BREATH_CONNECTORS = new Set([
  "اما",
  "ولی",
  "چون",
  "بنابراین",
  "همچنین",
  "البته",
  "یعنی",
  "زیرا",
  "اگر",
  "اگه",
  "وقتی",
  "تا",
  "که",
]);

// Persian number words that must never be split across "و" (e.g., "هزار و چهارصد و پنج")
const PERSIAN_NUMBER_WORDS = new Set([
  "صفر",
  "یک",
  "یکم",
  "دو",
  "دوم",
  "سه",
  "سوم",
  "چهار",
  "چهارم",
  "پنج",
  "پنجم",
  "شش",
  "ششم",
  "هفت",
  "هفتم",
  "هشت",
  "هشتم",
  "نه",
  "نهم",
  "ده",
  "دهم",
  "یازده",
  "دوازده",
  "سیزده",
  "چهارده",
  "پانزده",
  "شانزده",
  "هفده",
  "هجده",
  "نوزده",
  "بیست",
  "سی",
  "چهل",
  "پنجاه",
  "شصت",
  "هفتاد",
  "هشتاد",
  "نود",
  "صد",
  "دویست",
  "سیصد",
  "چهارصد",
  "پانصد",
  "ششصد",
  "هفتصد",
  "هشتصد",
  "نهصد",
  "هزار",
  "میلیون",
  "میلیارد",
  "تریلیون",
  "ممیز",
  "یوآی",
  "یوایکس",
]);

// Prepositions and bound lead-in words that should never end a breath chunk
const NO_SPLIT_AFTER = new Set([
  "در",
  "به",
  "از",
  "با",
  "برای",
  "بدون",
  "روی",
  "زیر",
  "مثل",
  "حدود",
  "معادل",
  "این",
  "آن",
  "هر",
  "تاریخ",
  "ساعت",
  "سال",
]);

// Units and postpositions that must stay glued to the preceding word
const NO_SPLIT_BEFORE = new Set([
  "درصد",
  "دلار",
  "یورو",
  "پوند",
  "ین",
  "درهم",
  "تومان",
  "ریال",
  "دقیقه",
  "ثانیه",
  "ساعت",
  "ساعته",
  "برابر",
  "را",
  "رو",
  "و",
]);

/**
 * Strips visual-only formatting (Markdown, URLs, emails, emojis, hashtags) BEFORE
 * phonetic and numeric expansion so URLs or code blocks are never read aloud.
 */
export function stripVisualArtifacts(text: string, options: ProsodyStripOptions): string {
  let result = text.replace(/\r\n|\r|\u2028|\u2029/g, "\n");

  // 1. Remove fenced code blocks completely (not suitable for voiceover narration)
  result = result.replace(/(^|\n)[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?\n[ \t]*\2[ \t]*(?=\n|$)/g, "\n");

  // 2. Markdown images: keep Persian alt text if present, otherwise remove
  result = result.replace(/!\[([^\]]*)\]\([^)]+\)/g, (_match, alt: string) => {
    return /[\u0621-\u06CC]/.test(alt) ? alt.trim() : "";
  });

  // 3. Markdown links: keep visible label, drop URL destination
  result = result.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");

  // 4. Inline code backticks: unwrap text so tech names can be phonetically expanded
  result = result.replace(/`+([^`\n]+)`+/g, "$1");

  // 5. HTML comments and tags
  result = result.replace(/<!--[\s\S]*?-->/g, " ");
  result = result.replace(/<\/?[A-Za-z][A-Za-z0-9-]*(?:\s+[^<>]*)?\/?>/g, " ");

  // 6. Bare URLs and emails
  if (options.stripUrls) {
    result = result.replace(/\b(?:https?|ftp):\/\/[^\s<>()[\]"'«»،؛؟]+/gi, " ");
    result = result.replace(/\bwww\.[^\s<>()[\]"'«»،؛؟]+/gi, " ");
    result = result.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, " ");
  }

  // 7. Hashtags (Persian or Latin, e.g. #AI, #هوش_مصنوعی)
  if (options.stripHashtags) {
    result = result.replace(/(^|[\s،؛.!?؟])#[A-Za-z0-9_\u0621-\u06CC\u06F0-\u06F9\u200C-]+/g, "$1");
  }

  // 8. Emojis and variation selectors
  if (options.stripEmojis) {
    result = result.replace(
      /(?:\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)|[\uFE0E\uFE0F\u200D]/gu,
      " ",
    );
  }

  // 9. Markdown structural markers (headings, blockquotes, list bullets, horizontal rules, table pipes)
  result = result
    .replace(/^[ \t]*(?:---+|\*\*\*+|___+)[ \t]*$/gm, "")
    .replace(/^[ \t]*\|?(?:[ \t]*:?-{3,}:?[ \t]*\|)+[ \t]*:?-{3,}:?[ \t]*\|?[ \t]*$/gm, "")
    .replace(/^[ \t]*#{1,6}[ \t]+/gm, "")
    .replace(/^[ \t]*>[ \t]*/gm, "")
    .replace(/^[ \t]*(?:[-*+\u2022\u25AA\u25E6]|\d+\.)[ \t]+(?:\[[ xX]\][ \t]+)?/gm, "")
    .replace(/\|/g, "، ");

  // 10. Markdown emphasis markers (bold, italic, strikethrough)
  result = result
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/~~([^~]+)~~/g, "$1")
    .replace(/(^|[\s،؛.!?؟])\*([^*\n]+)\*(?=$|[\s،؛.!?؟])/g, "$1$2")
    .replace(/(^|[\s،؛.!?؟])_([^_\n]+)_(?=$|[\s،؛.!?؟])/g, "$1$2");

  return result;
}

/**
 * Splits a single long sentence into breath-friendly narration chunks using natural
 * Persian commas and periods when a clause exceeds maxClauseWords.
 */
function splitLongSentence(sentence: string, maxClauseWords: number): string {
  const trimmed = sentence.trim();
  if (trimmed.length === 0 || maxClauseWords <= 0) {
    return trimmed;
  }

  // Preserve terminal punctuation while splitting internal clauses
  const terminalMatch = /([.؟!]+)$/.exec(trimmed);
  const terminal = terminalMatch?.[1] ?? "";
  const body = terminal ? trimmed.slice(0, -terminal.length).trim() : trimmed;

  const existingClauses = body
    .split(/\u060C+/)
    .map((c) => c.trim())
    .filter((c) => c.length > 0);

  const outputClauses: string[] = [];

  for (const clause of existingClauses) {
    const words = clause.split(/\s+/).filter((w) => w.length > 0);
    if (words.length <= maxClauseWords) {
      outputClauses.push(clause);
      continue;
    }

    // Greedily chunk long clause at natural connector positions near the target window
    let start = 0;
    while (start < words.length) {
      const remaining = words.length - start;
      if (remaining <= maxClauseWords) {
        outputClauses.push(words.slice(start).join(" "));
        break;
      }

      const idealEnd = start + maxClauseWords;
      const searchStart = Math.max(start + Math.floor(maxClauseWords * 0.55), start + 4);
      const searchEnd = Math.min(idealEnd, words.length - 3);

      let splitAt = -1;
      // Pass 1: prefer true discourse connectors
      for (let idx = searchEnd; idx >= searchStart; idx--) {
        const word = words[idx] ?? "";
        if (PRIMARY_BREATH_CONNECTORS.has(word)) {
          splitAt = idx;
          break;
        }
      }

      // Pass 2: allow splitting after object marker "را"/"رو" or at safe "و"
      if (splitAt === -1) {
        for (let idx = searchEnd; idx >= searchStart; idx--) {
          const prev = words[idx - 1] ?? "";
          if (prev === "را" || prev === "رو") {
            splitAt = idx;
            break;
          }
        }
      }

      if (splitAt === -1) {
        for (let idx = searchEnd; idx >= searchStart; idx--) {
          const word = words[idx] ?? "";
          if (word === "و") {
            const prev = words[idx - 1] ?? "";
            const next = words[idx + 1] ?? "";
            if (!PERSIAN_NUMBER_WORDS.has(prev) && !PERSIAN_NUMBER_WORDS.has(next)) {
              splitAt = idx;
              break;
            }
          }
        }
      }

      // Pass 3: avoid landing inside numbers, after prepositions, or before units
      if (splitAt === -1) {
        splitAt = Math.min(idealEnd, words.length - 2);
        while (
          splitAt > searchStart &&
          (NO_SPLIT_BEFORE.has(words[splitAt] ?? "") ||
            NO_SPLIT_AFTER.has(words[splitAt - 1] ?? "") ||
            (PERSIAN_NUMBER_WORDS.has(words[splitAt - 1] ?? "") &&
              PERSIAN_NUMBER_WORDS.has(words[splitAt] ?? "")))
        ) {
          splitAt--;
        }
      }

      outputClauses.push(words.slice(start, splitAt).join(" "));
      start = splitAt;
    }
  }

  // Pack clauses into breath-friendly sentences so no sentence exceeds ~26 words
  const maxSentenceWords = Math.max(26, maxClauseWords + 10);
  const totalWords = outputClauses.reduce(
    (acc, clause) => acc + clause.split(/\s+/).filter((w) => w.length > 0).length,
    0,
  );

  if (totalWords > maxSentenceWords && outputClauses.length >= 2) {
    const sentences: string[] = [];
    let currentClauses: string[] = [];
    let currentWords = 0;

    for (let i = 0; i < outputClauses.length; i++) {
      const clause = outputClauses[i] ?? "";
      const wordsInClause = clause.split(/\s+/).filter((w) => w.length > 0).length;
      const wouldExceed = currentClauses.length > 0 && currentWords + wordsInClause > maxSentenceWords;

      if (wouldExceed) {
        sentences.push(`${currentClauses.join("، ")}.`);
        currentClauses = [clause];
        currentWords = wordsInClause;
      } else {
        currentClauses.push(clause);
        currentWords += wordsInClause;
      }
    }

    if (currentClauses.length > 0) {
      sentences.push(`${currentClauses.join("، ")}${terminal || "."}`);
    }
    return sentences.join(" ");
  }

  return `${outputClauses.join("، ")}${terminal}`;
}

/**
 * Shapes punctuation and sentence lengths into natural spoken Persian cadence.
 */
export function shapeProsody(text: string, options: ProsodyShapeOptions): string {
  let result = text;

  // 1. Convert parenthetical and bracketed asides into comma-bounded spoken pauses
  result = result.replace(/\(\s*([^()\n]+?)\s*\)/g, "، $1، ");
  result = result.replace(/\[\s*([^\[\]\n]+?)\s*\]/g, "، $1، ");
  result = result.replace(/[()[\]]/g, " ");

  // 2. Convert visual punctuation (semicolon, colon, em-dash, slash between words) into spoken pauses
  result = result.replace(/\s*[;؛]\s*/g, "، ");
  result = result.replace(/\s*:\s*\n+/g, ".\n");
  result = result.replace(/(?<![0-9\u06F0-\u06F9])\s*:\s*(?![0-9\u06F0-\u06F9])/g, "، ");
  result = result.replace(/\s*[—–]\s*/g, "، ");
  result = result.replace(/\s+-\s+/g, "، ");
  result = result.replace(/([\u0621-\u06CC])\s*\/\s*([\u0621-\u06CC])/g, "$1 یا $2");

  // 3. Convert ellipsis and repeated terminal punctuation to crisp single pauses
  result = result.replace(/\.{2,}|…/g, ".");
  result = result.replace(/!{2,}/g, "!");
  result = result.replace(/[؟?]{2,}/g, "؟");

  // 4. Strip raw straight quotes that disrupt TTS intonation
  result = result.replace(/["«»]/g, "");

  // 5. Collapse duplicate or adjacent conflicting punctuation
  result = result
    .replace(/[\u060C,]+/g, "،")
    .replace(/(?:،\s*){2,}/g, "، ")
    .replace(/،\s*([.؟!])/g, "$1")
    .replace(/([.؟!])\s*،/g, "$1 ")
    .replace(/^[ \t]*[،.؟!]+[ \t]*/gm, "");

  // 6. Shape each line/paragraph for breath-friendly cadence
  const paragraphs = result
    .split(/\n+/)
    .map((line) => line.replace(/[ \t]{2,}/g, " ").trim())
    .filter((line) => line.length > 0);

  const shapedParagraphs = paragraphs.map((paragraph) => {
    const sentences = paragraph
      .split(/(?<=[.؟!])\s+/)
      .map((s) => splitLongSentence(s, options.maxClauseWords))
      .filter((s) => s.length > 0);
    return sentences.join(" ");
  });

  return shapedParagraphs.join("\n\n").replace(/[ \t]+([،.؟!])/g, "$1").trim();
}
