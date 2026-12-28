import {
  extractBracketPlaceholders,
  sanitizeLegalText,
} from "@/lib/document-normalizer";
import { polishDocumentAST } from "@/lib/legal-editor";
import {
  defaultStylePresetForCategory,
  type DocumentBlock,
  type DocumentCategoryAST,
  type DocumentStylePreset,
  type LegalBasisItem,
  type LegalDocumentAST,
  type SignatureParty,
} from "@/types/document-ast";

export interface MarkdownToAstMeta {
  fallbackTitle?: string;
  category?: DocumentCategoryAST;
  stylePreset?: DocumentStylePreset;
}

function stripMdInline(s: string): string {
  return sanitizeLegalText(s);
}

function parseTableLines(lines: string[]): DocumentBlock | null {
  const cleanedRows = lines
    .map((line) =>
      line
        .trim()
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((c) => stripMdInline(c.trim()))
    )
    .filter((cells) => cells.length > 0 && cells.some((c) => c.length > 0));

  if (cleanedRows.length < 2) return null;

  const isSeparator = (cells: string[]) =>
    cells.every((c) => /^:?-{2,}:?$/.test(c.replace(/\s+/g, "")));

  let headers: string[] = [];
  let bodyRows: string[][] = [];

  if (isSeparator(cleanedRows[1])) {
    headers = cleanedRows[0];
    bodyRows = cleanedRows.slice(2).filter((r) => !isSeparator(r));
  } else {
    headers = cleanedRows[0];
    bodyRows = cleanedRows.slice(1).filter((r) => !isSeparator(r));
  }

  if (headers.length === 0 && bodyRows.length === 0) return null;
  return {
    type: "table",
    headers,
    rows: bodyRows,
  };
}

function parseLegalBasisLine(line: string): LegalBasisItem | null {
  const cleaned = stripMdInline(
    line.replace(/^\s*(?:\d+\.|[a-z]\.|[-•])\s*/, "")
  );
  if (!cleaned) return null;

  // Format: Regulation (Article) — Relevance  OR  Regulation — Relevance
  const dashSplit = cleaned.split(/\s+[—–-]\s+/);
  const left = dashSplit[0]?.trim() || cleaned;
  const relevance = dashSplit.slice(1).join(" — ").trim() || undefined;

  const parenMatch = left.match(/^(.+?)\s*\(([^()]{2,80})\)\s*$/);
  if (parenMatch) {
    return {
      regulation: parenMatch[1].trim(),
      article: parenMatch[2].trim(),
      relevance,
    };
  }
  return {
    regulation: left,
    relevance,
  };
}

function parseSignatureLine(line: string): SignatureParty | null {
  const cleaned = line
    .replace(/^\s*(?:\d+\.|[-•])\s*/, "")
    .trim();
  if (!cleaned) return null;

  const hasMaterai = /m[ae]terai/i.test(cleaned);
  const parts = cleaned
    .split("|")
    .map((p) => stripMdInline(p.trim()))
    .filter((p) => p && !/^m[ae]terai/i.test(p));

  if (parts.length >= 4) {
    return {
      roleLabel: parts[0],
      organization: parts[1],
      name: parts[2],
      title: parts[3],
      showMaterai: hasMaterai,
    };
  }
  if (parts.length === 3) {
    return {
      roleLabel: parts[0],
      name: parts[1],
      title: parts[2],
      showMaterai: hasMaterai,
    };
  }
  if (parts.length === 2) {
    const slashParts = parts[1].split(/\s*\/\s*/);
    return {
      roleLabel: parts[0],
      name: slashParts[0] || "[Nama Lengkap]",
      title: slashParts[1] || "[Jabatan]",
      showMaterai: hasMaterai,
    };
  }
  return {
    roleLabel: parts[0] || "PIHAK",
    name: "[Nama Lengkap]",
    title: "[Jabatan]",
    showMaterai: hasMaterai,
  };
}

type ActiveSection =
  | "body"
  | "menimbang"
  | "mengingat"
  | "dasar_hukum"
  | "penutup"
  | "tanda_tangan"
  | "saksi"
  | "tembusan"
  | "lampiran";

const METADATA_LABEL_RE =
  /^(Nomor|Sifat|Lampiran|Perihal|Hal|Kepada(?:\s+Yth\.?)?|Dari|Tanggal|Perkara|Klasifikasi|Entitas|Periode|Instansi|Klien)\s*:\s*(.+)$/i;

/**
 * Deterministic, ultra-fast (<5ms) Indonesian Legal Markdown -> LegalDocumentAST parser.
 * Zero LLM JSON overhead; safe for real-time streaming and immediate A4 PDF/DOCX export.
 */
export function parseLegalMarkdownToAST(
  markdown: string,
  meta?: MarkdownToAstMeta
): LegalDocumentAST {
  const category = meta?.category ?? "contract";
  const stylePreset =
    meta?.stylePreset ?? defaultStylePresetForCategory(category);

  const normalizedRaw = String(markdown || "")
    .replace(/\r\n/g, "\n")
    .replace(/^```(?:markdown|md)?\n?/i, "")
    .replace(/\n?```\s*$/i, "")
    .trim();

  const lines = normalizedRaw.split("\n");

  let title = meta?.fallbackTitle
    ? stripMdInline(meta.fallbackTitle)
    : "DOKUMEN HUKUM";
  let subtitle: string | undefined;
  let documentNumber: string | undefined;
  let datePlaceLine: string | undefined;
  const metadataTable: { label: string; value: string }[] = [];
  const menimbang: string[] = [];
  const mengingat: string[] = [];
  const legalBasis: LegalBasisItem[] = [];
  const blocks: DocumentBlock[] = [];
  const closingLines: string[] = [];
  let signaturePlaceDate: string | undefined;
  const signatures: SignatureParty[] = [];
  const witnesses: { roleLabel: string; name: string }[] = [];
  const tembusan: string[] = [];
  const appendices: { title: string; blocks: DocumentBlock[] }[] = [];

  let activeSection: ActiveSection = "body";
  let currentAppendix: { title: string; blocks: DocumentBlock[] } | null = null;
  let titleCaptured = false;
  let inHeaderZone = true;

  let currentList: {
    style: "arabic" | "parens_arabic" | "alpha_lower" | "bullet";
    items: { label?: string; text: string; subItems?: string[] }[];
  } | null = null;

  const targetBlocks = () =>
    activeSection === "lampiran" && currentAppendix
      ? currentAppendix.blocks
      : blocks;

  const flushList = () => {
    if (currentList && currentList.items.length > 0) {
      targetBlocks().push({
        type: "numbered_list",
        style: currentList.style,
        items: currentList.items,
      });
    }
    currentList = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      flushList();
      continue;
    }

    // Horizontal rule
    if (/^[-*_]{3,}$/.test(line)) {
      flushList();
      if (activeSection === "body" || activeSection === "lampiran") {
        targetBlocks().push({ type: "divider" });
      }
      continue;
    }

    // Main H1 Title
    const h1Match = line.match(/^#\s+(.+)$/);
    if (h1Match && !titleCaptured) {
      flushList();
      title = stripMdInline(h1Match[1]);
      titleCaptured = true;
      continue;
    }

    // Blockquote metadata / Nomor / Tanggal in header zone
    if (line.startsWith(">")) {
      const inner = stripMdInline(line.replace(/^>\s*/, ""));
      if (/^nomor\s*:/i.test(inner) && !documentNumber) {
        documentNumber = inner;
        continue;
      }
      const metaM = inner.match(METADATA_LABEL_RE);
      if (metaM && inHeaderZone) {
        metadataTable.push({
          label: stripMdInline(metaM[1]),
          value: stripMdInline(metaM[2]),
        });
        continue;
      }
      if (inHeaderZone && inner.length <= 80 && !subtitle) {
        subtitle = inner;
        continue;
      }
      flushList();
      targetBlocks().push({
        type: "callout",
        text: inner,
        tone: "info",
      });
      continue;
    }

    // Header zone metadata lines (before first ## heading)
    if (inHeaderZone) {
      if (/^nomor\s*:/i.test(line) && !documentNumber) {
        documentNumber = stripMdInline(line);
        continue;
      }
      const metaM = line.match(METADATA_LABEL_RE);
      if (metaM) {
        metadataTable.push({
          label: stripMdInline(metaM[1]),
          value: stripMdInline(metaM[2]),
        });
        continue;
      }
    }

    // Markdown Table detection
    if (line.startsWith("|") && line.includes("|")) {
      flushList();
      const tableLines: string[] = [line];
      while (
        i + 1 < lines.length &&
        lines[i + 1].trim().startsWith("|") &&
        lines[i + 1].trim().includes("|")
      ) {
        i++;
        tableLines.push(lines[i].trim());
      }
      if (activeSection === "tanda_tangan") {
        // Parse signature table (either columns = parties OR rows = Role | Org | Name | Title)
        const tbl = parseTableLines(tableLines);
        if (tbl && tbl.type === "table") {
          const allHeadersLookLikeRoles =
            tbl.headers.length >= 2 &&
            tbl.headers.some((h) => /pihak|kuasa|pengurus|notaris|penjual|pembeli/i.test(h));
          if (allHeadersLookLikeRoles) {
            tbl.headers.forEach((role, colIdx) => {
              const colVals = tbl.rows
                .map((r) => (r[colIdx] ?? "").trim())
                .filter(Boolean);
              const hasMaterai = colVals.some((v) => /m[ae]terai/i.test(v));
              const nonMaterai = colVals.filter((v) => !/m[ae]terai/i.test(v));
              signatures.push({
                roleLabel: role,
                organization: nonMaterai.length >= 3 ? nonMaterai[0] : undefined,
                name: nonMaterai[nonMaterai.length - 2] || nonMaterai[0] || "[Nama Lengkap]",
                title: nonMaterai[nonMaterai.length - 1] || "[Jabatan]",
                showMaterai: hasMaterai,
              });
            });
          } else {
            tbl.rows.forEach((r) => {
              const sig = parseSignatureLine(r.join(" | "));
              if (sig) signatures.push(sig);
            });
          }
        }
        continue;
      }
      const parsedTable = parseTableLines(tableLines);
      if (parsedTable) {
        targetBlocks().push(parsedTable);
      }
      continue;
    }

    // H2 / H3 Headings
    const headingMatch = line.match(/^(#{2,3})\s+(.+)$/);
    if (headingMatch) {
      flushList();
      inHeaderZone = false;
      const level = headingMatch[1].length === 2 ? 1 : 2;
      const headingText = stripMdInline(headingMatch[2]);
      const upper = headingText.toUpperCase();

      // Special top-level sections
      if (/^MENIMBANG\b/.test(upper)) {
        activeSection = "menimbang";
        continue;
      }
      if (/^MENGINGAT\b/.test(upper)) {
        activeSection = "mengingat";
        continue;
      }
      if (/^(?:[IVX]+\.\s*)?DASAR\s+HUKUM\b/.test(upper)) {
        activeSection = "dasar_hukum";
        continue;
      }
      if (/^PENUTUP\b/.test(upper)) {
        activeSection = "penutup";
        continue;
      }
      if (/^(?:BLOK\s+)?TANDA\s+TANGAN\b|^PENGESAHAN\b/.test(upper)) {
        activeSection = "tanda_tangan";
        continue;
      }
      if (/^SAKSI[- ]?SAKSI\b/.test(upper)) {
        activeSection = "saksi";
        continue;
      }
      if (/^TEMBUSAN\b/.test(upper)) {
        activeSection = "tembusan";
        continue;
      }
      if (/^LAMPIRAN\b/.test(upper)) {
        activeSection = "lampiran";
        currentAppendix = { title: headingText, blocks: [] };
        appendices.push(currentAppendix);
        continue;
      }

      // If we were in a special section, return to body unless in lampiran
      if (activeSection !== "lampiran") {
        activeSection = "body";
      }

      // Detect PASAL X — Judul Pasal
      const pasalM = headingText.match(
        /^(PASAL\s+\d+[A-Z]?)(?:\s*[—–\-:.]\s*(.+))?$/i
      );
      if (pasalM) {
        targetBlocks().push({
          type: "heading_pasal",
          numberLabel: pasalM[1].toUpperCase(),
          title: (pasalM[2] ?? "").trim().toUpperCase(),
        });
        continue;
      }

      targetBlocks().push({
        type: "heading_section",
        text: headingText,
        level,
      });
      continue;
    }

    // Handle active special sections
    if (activeSection === "menimbang") {
      const cleaned = stripMdInline(line.replace(/^\s*(?:[a-z]\.|\d+\.|[-•])\s*/, ""));
      if (cleaned) menimbang.push(cleaned);
      continue;
    }
    if (activeSection === "mengingat") {
      const cleaned = stripMdInline(line.replace(/^\s*(?:\d+\.|[a-z]\.|[-•])\s*/, ""));
      if (cleaned) mengingat.push(cleaned);
      continue;
    }
    if (activeSection === "dasar_hukum") {
      if (/^(?:\*\*)?PASAL\s+\d+/i.test(line)) {
        activeSection = "body";
        i--;
        continue;
      }
      const lb = parseLegalBasisLine(line);
      if (lb) legalBasis.push(lb);
      continue;
    }
    if (activeSection === "penutup") {
      closingLines.push(stripMdInline(line));
      continue;
    }
    if (activeSection === "tanda_tangan") {
      if (
        !signaturePlaceDate &&
        !line.includes("|") &&
        /(?:\d{4}|tanggal|\[kota\]|jakarta|surabaya|bandung|medan|semarang|makassar|yogyakarta)/i.test(
          line
        )
      ) {
        signaturePlaceDate = stripMdInline(line);
        continue;
      }
      const sig = parseSignatureLine(line);
      if (sig) signatures.push(sig);
      continue;
    }
    if (activeSection === "saksi") {
      const cleaned = stripMdInline(line.replace(/^\s*(?:\d+\.|[-•])\s*/, ""));
      const parts = cleaned.split("|").map((p) => p.trim());
      if (parts.length >= 2) {
        witnesses.push({ roleLabel: parts[0], name: parts[1] });
      } else if (cleaned) {
        witnesses.push({
          roleLabel: `SAKSI ${witnesses.length + 1}`,
          name: cleaned,
        });
      }
      continue;
    }
    if (activeSection === "tembusan") {
      const cleaned = stripMdInline(line.replace(/^\s*(?:\d+\.|[-•])\s*/, ""));
      if (cleaned) tembusan.push(cleaned);
      continue;
    }

    // Body / Lampiran parsing
    inHeaderZone = false;

    // Detect standalone PASAL X without ##
    const plainPasal = line.match(
      /^(?:\*\*)?(PASAL\s+\d+[A-Z]?)(?:\s*[—–\-:.]\s*(.+?))?(?:\*\*)?$/i
    );
    if (plainPasal && line.length <= 105) {
      flushList();
      targetBlocks().push({
        type: "heading_pasal",
        numberLabel: plainPasal[1].toUpperCase(),
        title: stripMdInline(plainPasal[2] ?? "").toUpperCase(),
      });
      continue;
    }

    // Detect DIKTUM (KESATU :, KEDUA :, dst.)
    const diktumM = line.match(
      /^(KESATU|KEDUA|KETIGA|KEEMPAT|KELIMA|KEENAM|KETUJUH|KEDELAPAN)\s*[:–—-]\s*(.+)$/i
    );
    if (diktumM) {
      flushList();
      targetBlocks().push({
        type: "diktum",
        label: diktumM[1].toUpperCase(),
        text: stripMdInline(diktumM[2]),
      });
      continue;
    }

    // Detect (1) Ayat
    const parensM = line.match(/^\((\d+)\)\s+(.+)$/);
    if (parensM) {
      if (!currentList || currentList.style !== "parens_arabic") {
        flushList();
        currentList = { style: "parens_arabic", items: [] };
      }
      currentList.items.push({
        label: `(${parensM[1]})`,
        text: stripMdInline(parensM[2]),
      });
      continue;
    }

    // Detect a. lettered list (or sub-item under parens_arabic)
    const alphaM = line.match(/^([a-z])\.\s+(.+)$/);
    if (alphaM) {
      if (
        currentList &&
        currentList.style === "parens_arabic" &&
        currentList.items.length > 0 &&
        /^\s{2,}/.test(rawLine)
      ) {
        const last = currentList.items[currentList.items.length - 1];
        last.subItems = last.subItems ?? [];
        last.subItems.push(stripMdInline(alphaM[2]));
        continue;
      }
      if (!currentList || currentList.style !== "alpha_lower") {
        flushList();
        currentList = { style: "alpha_lower", items: [] };
      }
      currentList.items.push({
        label: `${alphaM[1]}.`,
        text: stripMdInline(alphaM[2]),
      });
      continue;
    }

    // Detect 1. numbered list
    const numM = line.match(/^(\d+)\.\s+(.+)$/);
    if (numM) {
      if (!currentList || currentList.style !== "arabic") {
        flushList();
        currentList = { style: "arabic", items: [] };
      }
      currentList.items.push({
        label: `${numM[1]}.`,
        text: stripMdInline(numM[2]),
      });
      continue;
    }

    // Detect - or * bullet list
    const bulletM = line.match(/^[-*•]\s+(.+)$/);
    if (bulletM) {
      if (!currentList || currentList.style !== "bullet") {
        flushList();
        currentList = { style: "bullet", items: [] };
      }
      currentList.items.push({ text: stripMdInline(bulletM[1]) });
      continue;
    }

    // Regular paragraph
    flushList();
    targetBlocks().push({
      type: "paragraph",
      text: stripMdInline(line),
      align: "justify",
    });
  }

  flushList();

  const ast: LegalDocumentAST = {
    stylePreset,
    category,
    title,
    ...(subtitle ? { subtitle } : {}),
    ...(documentNumber ? { documentNumber } : {}),
    ...(datePlaceLine ? { datePlaceLine } : {}),
    ...(metadataTable.length > 0 ? { metadataTable } : {}),
    ...(menimbang.length > 0 || mengingat.length > 0
      ? { konsiderans: { menimbang, mengingat } }
      : {}),
    ...(legalBasis.length > 0 ? { legalBasis } : {}),
    blocks,
    ...(closingLines.length > 0 ? { closingText: closingLines.join(" ") } : {}),
    ...(signaturePlaceDate ? { signaturePlaceDate } : {}),
    signatures,
    ...(witnesses.length > 0 ? { witnesses } : {}),
    ...(tembusan.length > 0 ? { tembusan } : {}),
    ...(appendices.length > 0 ? { appendices } : {}),
    missingPlaceholders: extractBracketPlaceholders(normalizedRaw),
  };

  return polishDocumentAST(ast);
}
