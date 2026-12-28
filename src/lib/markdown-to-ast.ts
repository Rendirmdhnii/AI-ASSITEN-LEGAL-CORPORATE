import {
  extractBracketPlaceholders,
  sanitizeLegalText,
} from "@/lib/document-normalizer";
import { polishDocumentAST } from "@/lib/legal-editor";
import {
  defaultStylePresetForCategory,
  type DocumentBlock,
  type DocumentCategoryAST,
  type DocumentLayoutMode,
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

/**
 * Strips markdown heading/code fences while PRESERVING valid inline *italic* and **bold**
 * pairs so export-pdf.ts, export-docx.ts, and DocumentPaperPreview render true rich typography!
 */
function cleanBodyPreserveInline(raw: string): string {
  return String(raw ?? "")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/```[\s\S]*?```/g, (m) => m.replace(/```[a-zA-Z]*\n?/g, ""))
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^\s*#{1,6}\s+/gm, "")
    .trim();
}

function cleanHeadingPlain(raw: string): string {
  return sanitizeLegalText(raw);
}

function parseTableLines(lines: string[]): DocumentBlock | null {
  const cleanedRows = lines
    .map((line) =>
      line
        .trim()
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((c) => cleanBodyPreserveInline(c.trim()))
    )
    .filter((cells) => cells.length > 0 && cells.some((c) => c.length > 0));

  if (cleanedRows.length < 2) return null;

  const isSeparator = (cells: string[]) =>
    cells.every((c) => /^:?-{2,}:?$/.test(c.replace(/\s+/g, "")));

  let headers: string[] = [];
  let bodyRows: string[][] = [];

  if (isSeparator(cleanedRows[1])) {
    headers = cleanedRows[0].map(cleanHeadingPlain);
    bodyRows = cleanedRows.slice(2).filter((r) => !isSeparator(r));
  } else {
    headers = cleanedRows[0].map(cleanHeadingPlain);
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
  const cleaned = cleanHeadingPlain(
    line.replace(/^\s*(?:\d+\.|[a-z]\.|[-•])\s*/, "")
  );
  if (!cleaned) return null;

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
  const cleaned = line.replace(/^\s*(?:\d+\.|[-•])\s*/, "").trim();
  if (!cleaned) return null;
  // Ignore pure separator or decorative lines
  if (/^[-_=.\s|]+$/.test(cleaned)) return null;

  const hasMaterai = /m[ae]terai/i.test(cleaned);
  const parts = cleaned
    .split("|")
    .map((p) => cleanHeadingPlain(p.trim()))
    .filter((p) => p && !/^m[ae]terai/i.test(p));

  if (parts.length === 0) return null;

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
  // Only accept single-token line if it looks like a role/party label
  if (
    /pihak|kuasa|pengurus|notaris|penjual|pembeli|ketua|kepala|direktur|sekretaris/i.test(
      parts[0]
    )
  ) {
    return {
      roleLabel: parts[0],
      name: "[Nama Lengkap]",
      title: "[Jabatan]",
      showMaterai: hasMaterai,
    };
  }
  return null;
}

function deduplicateSignatures(sigs: SignatureParty[]): SignatureParty[] {
  const seen = new Set<string>();
  const out: SignatureParty[] = [];
  for (const s of sigs) {
    const key = `${s.roleLabel.toLowerCase()}|${s.name.toLowerCase()}|${s.title.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out.slice(0, 4);
}

type ActiveSection =
  | "body"
  | "preface"
  | "menimbang"
  | "mengingat"
  | "dasar_hukum"
  | "penutup"
  | "tanda_tangan"
  | "saksi"
  | "tembusan"
  | "bibliography"
  | "lampiran";

const METADATA_LABEL_RE =
  /^(Nomor|Sifat|Lampiran|Perihal|Hal|Kepada(?:\s+Yth\.?)?|Dari|Tanggal|Perkara|Klasifikasi|Entitas|Periode|Instansi|Klien)\s*:\s*(.+)$/i;

/**
 * Deterministic, ultra-fast (<5ms) Indonesian Legal Markdown -> LegalDocumentAST parser.
 * Supports Standard Legal Documents, Government Decrees, and BPHN-Standard Academic Books
 * (Naskah Akademik with Cover Page, Kata Pengantar, Auto-TOC, BAB I-VI, and Daftar Pustaka).
 */
export function parseLegalMarkdownToAST(
  markdown: string,
  meta?: MarkdownToAstMeta
): LegalDocumentAST {
  const normalizedRaw = String(markdown || "")
    .replace(/\r\n/g, "\n")
    .replace(/^```(?:markdown|md)?\n?/i, "")
    .replace(/\n?```\s*$/i, "")
    .trim();

  const looksLikeNA =
    meta?.category === "naskah_akademik" ||
    /naskah\s+akademik/i.test(meta?.fallbackTitle ?? "") ||
    /^#\s*NASKAH\s+AKADEMIK/im.test(normalizedRaw) ||
    (/BAB\s+I\b/i.test(normalizedRaw) &&
      /BAB\s+IV\b/i.test(normalizedRaw) &&
      /DAFTAR\s+PUSTAKA/i.test(normalizedRaw));

  const looksLikeNotarial =
    !looksLikeNA &&
    (/konsep\s*\/?\s*rancangan\s+akta/i.test(normalizedRaw) ||
      /menghadap\s+kepada\s+saya,?\s+.*notaris/i.test(normalizedRaw) ||
      /akta\s+(ppjb|ajb|apht|skmht|fidusia|pendirian\s+pt|pendirian\s+cv|hibah|aphb)/i.test(
        meta?.fallbackTitle ?? ""
      ));

  const looksLikeMinutes =
    !looksLikeNA &&
    !looksLikeNotarial &&
    (/berita\s+acara|risalah\s+rapat|proposal\s+perdamaian|daftar\s+piutang/i.test(
      meta?.fallbackTitle ?? ""
    ) ||
      /^#\s*(BERITA\s+ACARA|RISALAH\s+RAPAT|PROPOSAL\s+PERDAMAIAN)/im.test(
        normalizedRaw
      ));

  const category: DocumentCategoryAST = looksLikeNA
    ? "naskah_akademik"
    : meta?.category ?? "contract";
  const stylePreset: DocumentStylePreset =
    meta?.stylePreset ?? defaultStylePresetForCategory(category);
  const documentLayout: DocumentLayoutMode = looksLikeNA
    ? "academic_book"
    : looksLikeNotarial
      ? "notarial_deed"
      : looksLikeMinutes
        ? "minutes_pkpu"
        : category === "letter"
          ? "formal_letter"
          : category === "litigation"
            ? "court_pleading"
            : category === "government"
              ? "government_decree"
              : category === "memo" || category === "audit"
                ? "memo_opinion_audit"
                : "contract_agreement";

  const lines = normalizedRaw.split("\n");

  const safeFallback =
    meta?.fallbackTitle && !/deteksi otomatis/i.test(meta.fallbackTitle)
      ? cleanHeadingPlain(meta.fallbackTitle)
      : looksLikeNA
        ? "NASKAH AKADEMIK RANCANGAN PERATURAN PERUNDANG-UNDANGAN"
        : "DOKUMEN HUKUM";

  let title = safeFallback;
  let subtitle: string | undefined;
  let documentNumber: string | undefined;
  let datePlaceLine: string | undefined;
  const metadataTable: { label: string; value: string }[] = [];
  const menimbang: string[] = [];
  const mengingat: string[] = [];
  const legalBasis: LegalBasisItem[] = [];
  const prefaceBlocks: DocumentBlock[] = [];
  const blocks: DocumentBlock[] = [];
  const bibliographyBlocks: DocumentBlock[] = [];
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

  const targetBlocks = (): DocumentBlock[] => {
    if (activeSection === "preface") return prefaceBlocks;
    if (activeSection === "bibliography") return bibliographyBlocks;
    if (activeSection === "lampiran" && currentAppendix) {
      return currentAppendix.blocks;
    }
    return blocks;
  };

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

    if (/^[-*_]{3,}$/.test(line)) {
      flushList();
      if (activeSection === "body" || activeSection === "lampiran") {
        targetBlocks().push({ type: "divider" });
      }
      continue;
    }

    // H1 Heading (# ...)
    const h1Match = line.match(/^#\s+(.+)$/);
    if (h1Match) {
      flushList();
      const h1Text = cleanHeadingPlain(h1Match[1]);
      const upper = h1Text.toUpperCase();

      if (/^BAB\s+[IVXLC]+/i.test(upper)) {
        inHeaderZone = false;
        activeSection = "body";
        blocks.push({ type: "heading_section", text: h1Text, level: 1 });
        continue;
      }
      if (/^DAFTAR\s+PUSTAKA\b/i.test(upper)) {
        inHeaderZone = false;
        activeSection = "bibliography";
        continue;
      }
      if (/^KATA\s+PENGANTAR\b/i.test(upper)) {
        inHeaderZone = false;
        activeSection = "preface";
        continue;
      }
      if (/^LAMPIRAN\b/i.test(upper)) {
        inHeaderZone = false;
        activeSection = "lampiran";
        currentAppendix = { title: h1Text, blocks: [] };
        appendices.push(currentAppendix);
        continue;
      }
      if (!titleCaptured && !/deteksi otomatis/i.test(h1Text)) {
        title = h1Text;
        titleCaptured = true;
        continue;
      }
      inHeaderZone = false;
      activeSection = "body";
      blocks.push({ type: "heading_section", text: h1Text, level: 1 });
      continue;
    }

    // Blockquote metadata / Nomor
    if (line.startsWith(">")) {
      const inner = cleanHeadingPlain(line.replace(/^>\s*/, ""));
      if (/^nomor\s*:/i.test(inner) && !documentNumber) {
        documentNumber = inner;
        continue;
      }
      const metaM = inner.match(METADATA_LABEL_RE);
      if (metaM && inHeaderZone && !looksLikeNA) {
        metadataTable.push({
          label: cleanHeadingPlain(metaM[1]),
          value: cleanHeadingPlain(metaM[2]),
        });
        continue;
      }
      if (inHeaderZone && inner.length <= 100 && !subtitle) {
        subtitle = inner;
        continue;
      }
      flushList();
      targetBlocks().push({
        type: "callout",
        text: cleanBodyPreserveInline(line.replace(/^>\s*/, "")),
        tone: "info",
      });
      continue;
    }

    // Header zone metadata lines (for standard legal documents, not NA prose)
    if (inHeaderZone && !looksLikeNA) {
      if (/^nomor\s*:/i.test(line) && !documentNumber) {
        documentNumber = cleanHeadingPlain(line);
        continue;
      }
      const metaM = line.match(METADATA_LABEL_RE);
      if (metaM) {
        metadataTable.push({
          label: cleanHeadingPlain(metaM[1]),
          value: cleanHeadingPlain(metaM[2]),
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
      if (activeSection === "tanda_tangan" && !looksLikeNA) {
        const tbl = parseTableLines(tableLines);
        if (tbl && tbl.type === "table") {
          const allHeadersLookLikeRoles =
            tbl.headers.length >= 2 &&
            tbl.headers.some((h) =>
              /pihak|kuasa|pengurus|notaris|penjual|pembeli/i.test(h)
            );
          if (allHeadersLookLikeRoles) {
            tbl.headers.forEach((role, colIdx) => {
              const colVals = tbl.rows
                .map((r) => cleanHeadingPlain(r[colIdx] ?? ""))
                .filter(Boolean);
              const hasMaterai = colVals.some((v) => /m[ae]terai/i.test(v));
              const nonMaterai = colVals.filter((v) => !/m[ae]terai/i.test(v));
              signatures.push({
                roleLabel: role,
                organization:
                  nonMaterai.length >= 3 ? nonMaterai[0] : undefined,
                name:
                  nonMaterai[nonMaterai.length - 2] ||
                  nonMaterai[0] ||
                  "[Nama Lengkap]",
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
      const hashCount = headingMatch[1].length;
      const headingText = cleanHeadingPlain(headingMatch[2]);
      const upper = headingText.toUpperCase();

      if (/^KATA\s+PENGANTAR\b/.test(upper)) {
        activeSection = "preface";
        continue;
      }
      if (/^DAFTAR\s+PUSTAKA\b/.test(upper)) {
        activeSection = "bibliography";
        continue;
      }
      if (/^BAB\s+[IVXLC]+/.test(upper)) {
        activeSection = "body";
        blocks.push({ type: "heading_section", text: headingText, level: 1 });
        continue;
      }
      if (/^LAMPIRAN\b/.test(upper)) {
        activeSection = "lampiran";
        currentAppendix = { title: headingText, blocks: [] };
        appendices.push(currentAppendix);
        continue;
      }

      if (!looksLikeNA) {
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
      }

      if (activeSection !== "lampiran" && activeSection !== "bibliography") {
        activeSection = "body";
      }

      // Detect PASAL X — Judul Pasal (only for non-NA legal docs)
      if (!looksLikeNA) {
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
      }

      const level: 1 | 2 | 3 = looksLikeNA
        ? hashCount === 2
          ? 2
          : 3
        : hashCount === 2
          ? 1
          : 2;

      targetBlocks().push({
        type: "heading_section",
        text: headingText,
        level,
      });
      continue;
    }

    // Handle active special sections (non-NA)
    if (activeSection === "menimbang") {
      const cleaned = cleanBodyPreserveInline(
        line.replace(/^\s*(?:[a-z]\.|\d+\.|[-•])\s*/, "")
      );
      if (cleaned) menimbang.push(cleaned);
      continue;
    }
    if (activeSection === "mengingat") {
      const cleaned = cleanBodyPreserveInline(
        line.replace(/^\s*(?:\d+\.|[a-z]\.|[-•])\s*/, "")
      );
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
      closingLines.push(cleanBodyPreserveInline(line));
      continue;
    }
    if (activeSection === "tanda_tangan") {
      if (
        !signaturePlaceDate &&
        !line.includes("|") &&
        /(?:\d{4}|tanggal|\[kota\]|jakarta|surabaya|bandung|medan|semarang|makassar|yogyakarta|malang)/i.test(
          line
        )
      ) {
        signaturePlaceDate = cleanHeadingPlain(line);
        continue;
      }
      const sig = parseSignatureLine(line);
      if (sig) signatures.push(sig);
      continue;
    }
    if (activeSection === "saksi") {
      const cleaned = cleanHeadingPlain(
        line.replace(/^\s*(?:\d+\.|[-•])\s*/, "")
      );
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
      const cleaned = cleanHeadingPlain(
        line.replace(/^\s*(?:\d+\.|[-•])\s*/, "")
      );
      if (cleaned) tembusan.push(cleaned);
      continue;
    }

    // Body / Preface / Bibliography / Lampiran parsing
    inHeaderZone = false;

    // Detect standalone PASAL X (non-NA)
    if (!looksLikeNA) {
      const plainPasal = line.match(
        /^(?:\*\*)?(PASAL\s+\d+[A-Z]?)(?:\s*[—–\-:.]\s*(.+?))?(?:\*\*)?$/i
      );
      if (plainPasal && line.length <= 105) {
        flushList();
        targetBlocks().push({
          type: "heading_pasal",
          numberLabel: plainPasal[1].toUpperCase(),
          title: cleanHeadingPlain(plainPasal[2] ?? "").toUpperCase(),
        });
        continue;
      }

      const diktumM = line.match(
        /^(KESATU|KEDUA|KETIGA|KEEMPAT|KELIMA|KEENAM|KETUJUH|KEDELAPAN)\s*[:–—-]\s*(.+)$/i
      );
      if (diktumM) {
        flushList();
        targetBlocks().push({
          type: "diktum",
          label: diktumM[1].toUpperCase(),
          text: cleanBodyPreserveInline(diktumM[2]),
        });
        continue;
      }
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
        text: cleanBodyPreserveInline(parensM[2]),
      });
      continue;
    }

    // Detect a. lettered list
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
        last.subItems.push(cleanBodyPreserveInline(alphaM[2]));
        continue;
      }
      if (!currentList || currentList.style !== "alpha_lower") {
        flushList();
        currentList = { style: "alpha_lower", items: [] };
      }
      currentList.items.push({
        label: `${alphaM[1]}.`,
        text: cleanBodyPreserveInline(alphaM[2]),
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
        text: cleanBodyPreserveInline(numM[2]),
      });
      continue;
    }

    // Detect - or * bullet list (careful: do not confuse *italic* at start of line with bullet!)
    const bulletM = line.match(/^[-•]\s+(.+)$/) || line.match(/^\*\s+(.+)$/);
    if (bulletM) {
      if (!currentList || currentList.style !== "bullet") {
        flushList();
        currentList = { style: "bullet", items: [] };
      }
      currentList.items.push({ text: cleanBodyPreserveInline(bulletM[1]) });
      continue;
    }

    // Regular paragraph
    flushList();
    targetBlocks().push({
      type: "paragraph",
      text: cleanBodyPreserveInline(line),
      align: "justify",
    });
  }

  flushList();

  const dedupedSignatures = looksLikeNA ? [] : deduplicateSignatures(signatures);

  const ast: LegalDocumentAST = {
    stylePreset,
    documentLayout,
    category,
    ...(looksLikeNA
      ? {
          includeCover: true,
          includeToc: true,
          coverYear: String(new Date().getFullYear()),
          prefaceSignature: {
            roleLabel: "Tim Penyusun Naskah Akademik",
            name: "[Nama Pimpinan / Ketua Tim Penyusun]",
            title: "[Jabatan / Instansi Penyusun]",
          },
        }
      : {}),
    title,
    ...(subtitle ? { subtitle } : {}),
    ...(documentNumber ? { documentNumber } : {}),
    ...(datePlaceLine ? { datePlaceLine } : {}),
    ...(metadataTable.length > 0 ? { metadataTable } : {}),
    ...(menimbang.length > 0 || mengingat.length > 0
      ? { konsiderans: { menimbang, mengingat } }
      : {}),
    ...(legalBasis.length > 0 ? { legalBasis } : {}),
    ...(prefaceBlocks.length > 0 ? { prefaceBlocks } : {}),
    blocks,
    ...(bibliographyBlocks.length > 0 ? { bibliographyBlocks } : {}),
    ...(closingLines.length > 0 ? { closingText: closingLines.join(" ") } : {}),
    ...(signaturePlaceDate ? { signaturePlaceDate } : {}),
    signatures: dedupedSignatures,
    ...(witnesses.length > 0 && !looksLikeNA ? { witnesses } : {}),
    ...(tembusan.length > 0 && !looksLikeNA ? { tembusan } : {}),
    ...(appendices.length > 0 ? { appendices } : {}),
    missingPlaceholders: extractBracketPlaceholders(normalizedRaw),
  };

  return polishDocumentAST(ast);
}
