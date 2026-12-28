/**
 * Bulletproof JSON parser & repair utility for structured non-drafting API routes
 * (/api/analyze, /api/compare, /api/ask-law, /api/voice-command, /api/check-completeness).
 * Never crashes on markdown fences, unescaped control chars/newlines inside strings,
 * trailing commas, or minor truncated closing braces.
 */

function stripMarkdownFences(raw: string): string {
  const trimmed = String(raw ?? "").trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  return trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function extractOutermostJson(text: string): string {
  const firstBrace = text.indexOf("{");
  const firstBracket = text.indexOf("[");
  let start = -1;
  let openChar = "{";
  let closeChar = "}";

  if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
    start = firstBrace;
    openChar = "{";
    closeChar = "}";
  } else if (firstBracket !== -1) {
    start = firstBracket;
    openChar = "[";
    closeChar = "]";
  }

  if (start === -1) return text;
  const lastClose = text.lastIndexOf(closeChar);
  if (lastClose > start) {
    return text.slice(start, lastClose + 1);
  }
  return text.slice(start);
}

/**
 * Escapes raw newlines/tabs/control chars occurring inside double-quoted JSON strings.
 */
function sanitizeControlCharsInStrings(jsonText: string): string {
  let out = "";
  let inString = false;
  let escaped = false;

  for (let i = 0; i < jsonText.length; i++) {
    const ch = jsonText[i];
    const code = jsonText.charCodeAt(i);

    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
        continue;
      }
      if (ch === "\\") {
        out += ch;
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = false;
        out += ch;
        continue;
      }
      if (ch === "\n") {
        out += "\\n";
        continue;
      }
      if (ch === "\r") {
        continue;
      }
      if (ch === "\t") {
        out += "\\t";
        continue;
      }
      if (code < 0x20) {
        continue;
      }
      out += ch;
    } else {
      if (ch === '"') {
        inString = true;
      }
      out += ch;
    }
  }
  return out;
}

function stripTrailingCommas(jsonText: string): string {
  return jsonText.replace(/,\s*([}\]])/g, "$1");
}

/**
 * Repairs mildly truncated JSON by balancing unclosed string quotes, brackets, and braces.
 */
function repairTruncatedBrackets(jsonText: string): string {
  let inString = false;
  let escaped = false;
  const stack: string[] = [];

  for (let i = 0; i < jsonText.length; i++) {
    const ch = jsonText[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      stack.push("}");
    } else if (ch === "[") {
      stack.push("]");
    } else if (ch === "}" || ch === "]") {
      if (stack.length > 0 && stack[stack.length - 1] === ch) {
        stack.pop();
      }
    }
  }

  let repaired = jsonText.trimEnd();
  if (inString) {
    repaired += '"';
  }
  // Drop dangling comma or colon before closing
  repaired = repaired.replace(/[,:]\s*$/, "");
  while (stack.length > 0) {
    repaired += stack.pop();
  }
  return stripTrailingCommas(repaired);
}

export function parseRescuedJson<T = Record<string, unknown>>(raw: string): T {
  const step1 = stripMarkdownFences(raw);
  try {
    return JSON.parse(step1) as T;
  } catch {
    // continue rescue pipeline
  }

  const step2 = extractOutermostJson(step1);
  try {
    return JSON.parse(step2) as T;
  } catch {
    // continue
  }

  const step3 = stripTrailingCommas(sanitizeControlCharsInStrings(step2));
  try {
    return JSON.parse(step3) as T;
  } catch {
    // continue
  }

  const step4 = repairTruncatedBrackets(step3);
  return JSON.parse(step4) as T;
}
