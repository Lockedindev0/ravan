/**
 * Smart sentence-boundary narration chunker for destination TTS character caps.
 * Prefers paragraph boundaries, then sentence terminals (. ؟ !), then Persian
 * commas (،), and finally word boundaries without ever splitting mid-word.
 */

function splitByWordCap(segment: string, maxChars: number): string[] {
  const words = segment.split(/\s+/).filter((w) => w.length > 0);
  const chunks: string[] = [];
  let current = "";

  for (const word of words) {
    if (current.length === 0) {
      current = word;
      continue;
    }
    if (current.length + 1 + word.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      chunks.push(current);
      current = word;
    }
  }

  if (current.length > 0) {
    chunks.push(current);
  }
  return chunks;
}

function splitOversizedSentence(sentence: string, maxChars: number): string[] {
  if (sentence.length <= maxChars) {
    return [sentence];
  }

  const commaParts = sentence
    .split(/(?<=\u060C)\s+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  if (commaParts.length <= 1) {
    return splitByWordCap(sentence, maxChars);
  }

  const chunks: string[] = [];
  let current = "";

  for (const part of commaParts) {
    if (part.length > maxChars) {
      if (current.length > 0) {
        chunks.push(current);
        current = "";
      }
      chunks.push(...splitByWordCap(part, maxChars));
      continue;
    }

    if (current.length === 0) {
      current = part;
    } else if (current.length + 1 + part.length <= maxChars) {
      current = `${current} ${part}`;
    } else {
      chunks.push(current);
      current = part;
    }
  }

  if (current.length > 0) {
    chunks.push(current);
  }

  return chunks;
}

/**
 * Splits narration text into chunks each <= maxChars (when possible), preserving
 * paragraph and sentence boundaries cleanly.
 */
export function chunkNarration(text: string, maxChars: number): string[] {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return [];
  }
  if (!Number.isFinite(maxChars) || maxChars <= 0 || trimmed.length <= maxChars) {
    return [trimmed];
  }

  const paragraphs = trimmed
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  const chunks: string[] = [];
  let currentChunk = "";

  const pushParagraphOrSentence = (piece: string, joiner: string): void => {
    if (currentChunk.length === 0) {
      currentChunk = piece;
      return;
    }
    if (currentChunk.length + joiner.length + piece.length <= maxChars) {
      currentChunk = `${currentChunk}${joiner}${piece}`;
    } else {
      chunks.push(currentChunk);
      currentChunk = piece;
    }
  };

  for (const paragraph of paragraphs) {
    if (paragraph.length <= maxChars) {
      pushParagraphOrSentence(paragraph, "\n\n");
      continue;
    }

    // Flush existing chunk before breaking a long paragraph into sentence groups
    if (currentChunk.length > 0) {
      chunks.push(currentChunk);
      currentChunk = "";
    }

    const sentences = paragraph
      .split(/(?<=[.؟!])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    for (const sentence of sentences) {
      if (sentence.length <= maxChars) {
        pushParagraphOrSentence(sentence, " ");
      } else {
        if (currentChunk.length > 0) {
          chunks.push(currentChunk);
          currentChunk = "";
        }
        const subChunks = splitOversizedSentence(sentence, maxChars);
        for (const sub of subChunks) {
          pushParagraphOrSentence(sub, " ");
        }
      }
    }
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk);
  }

  return chunks;
}
