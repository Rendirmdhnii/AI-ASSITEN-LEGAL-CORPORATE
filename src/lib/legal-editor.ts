import type { DocumentBlock, LegalDocumentAST } from "@/types/document-ast";

const FILLER_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bPenting untuk dicatat bahwa\s+/gi, ""],
  [/\bPerlu diketahui bahwa\s+/gi, ""],
  [/\bPerlu dicatat bahwa\s+/gi, ""],
  [/\bSecara komprehensif,?\s*/gi, ""],
  [/\bdalam rangka untuk\b/gi, "untuk"],
  [/\bagar supaya\b/gi, "agar"],
  [/\bdi mana hal tersebut\b/gi, "yang"],
  [/\bMaterai\b/g, "Meterai"],
  [/\bmaterai\b/g, "meterai"],
];

/**
 * Deterministic light human-tone legal prose polisher.
 * Strips robotic filler phrases and corrects common procedural terminology mismatches.
 */
export function polishIndonesianLegalText(
  raw: string,
  opts?: { isCriminalContext?: boolean }
): string {
  if (!raw) return "";
  let text = raw;

  for (const [pattern, replacement] of FILLER_REPLACEMENTS) {
    text = text.replace(pattern, replacement);
  }

  // Procedural correction: in criminal eksepsi, prosecutor's response is Tanggapan JPU, not Replik
  if (
    opts?.isCriminalContext ||
    (/\beksepsi\b/i.test(text) && /\b(jaksa|jpu|pidana|dakwaan)\b/i.test(text))
  ) {
    text = text.replace(
      /\bReplik\s+(Jaksa|JPU|Penuntut Umum)\b/gi,
      "Tanggapan Jaksa Penuntut Umum"
    );
  }

  return text.replace(/[ \t]{2,}/g, " ").trim();
}

function polishBlock(
  block: DocumentBlock,
  isCriminalContext: boolean
): DocumentBlock {
  const opts = { isCriminalContext };
  switch (block.type) {
    case "paragraph":
      return {
        ...block,
        boldLead: block.boldLead
          ? polishIndonesianLegalText(block.boldLead, opts)
          : undefined,
        text: polishIndonesianLegalText(block.text, opts),
      };
    case "heading_pasal":
      return {
        ...block,
        title: polishIndonesianLegalText(block.title, opts),
      };
    case "heading_section":
      return {
        ...block,
        text: polishIndonesianLegalText(block.text, opts),
      };
    case "numbered_list":
      return {
        ...block,
        items: block.items.map((it) => ({
          ...it,
          text: polishIndonesianLegalText(it.text, opts),
          subItems: it.subItems?.map((s) => polishIndonesianLegalText(s, opts)),
        })),
      };
    case "definition_list":
      return {
        ...block,
        items: block.items.map((it) => ({
          term: polishIndonesianLegalText(it.term, opts),
          definition: polishIndonesianLegalText(it.definition, opts),
        })),
      };
    case "callout":
      return {
        ...block,
        title: block.title
          ? polishIndonesianLegalText(block.title, opts)
          : undefined,
        text: polishIndonesianLegalText(block.text, opts),
      };
    case "table":
      return {
        ...block,
        caption: block.caption
          ? polishIndonesianLegalText(block.caption, opts)
          : undefined,
        headers: block.headers.map((h) => polishIndonesianLegalText(h, opts)),
        rows: block.rows.map((r) =>
          r.map((c) => polishIndonesianLegalText(c, opts))
        ),
      };
    default:
      return block;
  }
}

export function polishDocumentAST(ast: LegalDocumentAST): LegalDocumentAST {
  const fullHint = `${ast.title} ${ast.subtitle ?? ""}`.toLowerCase();
  const isCriminalContext =
    fullHint.includes("pidana") ||
    fullHint.includes("eksepsi") ||
    fullHint.includes("pleidoi") ||
    fullHint.includes("dakwaan");

  return {
    ...ast,
    title: polishIndonesianLegalText(ast.title, { isCriminalContext }),
    subtitle: ast.subtitle
      ? polishIndonesianLegalText(ast.subtitle, { isCriminalContext })
      : undefined,
    closingText: ast.closingText
      ? polishIndonesianLegalText(ast.closingText, { isCriminalContext })
      : undefined,
    blocks: ast.blocks.map((b) => polishBlock(b, isCriminalContext)),
    appendices: ast.appendices?.map((app) => ({
      ...app,
      title: polishIndonesianLegalText(app.title, { isCriminalContext }),
      blocks: app.blocks.map((b) => polishBlock(b, isCriminalContext)),
    })),
  };
}
