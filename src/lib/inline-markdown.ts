/**
 * Clean inline Markdown rich-text tokenizer for Indonesian legal PDF, DOCX, and preview.
 * Parses ***bold italic***, **bold**, and *italic* segments and strips any stray unmatched
 * asterisks so raw `*` or `**` NEVER leak into exported PDF/DOCX documents!
 */

export interface InlineTextSegment {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

export function stripUnmatchedAsterisks(text: string): string {
  return text.replace(/\*+/g, "").replace(/__+/g, "").replace(/`+/g, "");
}

export function parseInlineSegments(raw: string): InlineTextSegment[] {
  const input = String(raw ?? "")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/`([^`]+)`/g, "$1");

  if (!input) return [];

  const segments: InlineTextSegment[] = [];
  // Matches ***bold italic***, **bold**, *italic* (including inside parentheses like (*cyberbullying*))
  const tokenRe = /(\*\*\*([^*\n]+?)\*\*\*|\*\*([^*\n]+?)\*\*|\*([^*\n]+?)\*)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(input)) !== null) {
    if (match.index > lastIndex) {
      const plain = stripUnmatchedAsterisks(input.slice(lastIndex, match.index));
      if (plain) segments.push({ text: plain });
    }

    if (match[2]) {
      segments.push({ text: match[2], bold: true, italic: true });
    } else if (match[3]) {
      segments.push({ text: match[3], bold: true });
    } else if (match[4]) {
      segments.push({ text: match[4], italic: true });
    }

    lastIndex = tokenRe.lastIndex;
  }

  if (lastIndex < input.length) {
    const tail = stripUnmatchedAsterisks(input.slice(lastIndex));
    if (tail) segments.push({ text: tail });
  }

  return segments.length > 0 ? segments : [{ text: stripUnmatchedAsterisks(input) }];
}

export function hasRichInlineMarkers(raw: string): boolean {
  return /\*[^*\n]+\*/.test(raw);
}
