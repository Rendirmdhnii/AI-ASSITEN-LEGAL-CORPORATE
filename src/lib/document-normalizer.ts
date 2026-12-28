import type {
  DocumentBlock,
  DocumentCategoryAST,
  DocumentStylePreset,
  LegalDocumentAST,
  SignatureParty,
} from "@/types/document-ast";
import { defaultStylePresetForCategory } from "@/types/document-ast";
import type {
  LbhIntakeResult,
  LegalAuditResult,
  LegalMemoResult,
  MeetingToDocResult,
} from "@/types/legal";

/**
 * Strips accidental Markdown tokens (**, __, ###, backticks, stray leading bullets)
 * so literal asterisks or hashes NEVER leak into Word, PDF, or A4 Preview.
 */
export function sanitizeLegalText(raw: unknown): string {
  if (raw === null || raw === undefined) return "";
  let s = String(raw).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
  // Remove code fences & inline backticks
  s = s.replace(/```[\s\S]*?```/g, (m) => m.replace(/```[a-zA-Z]*\n?/g, ""));
  s = s.replace(/`([^`]+)`/g, "$1");
  // Remove bold/italic markdown markers
  s = s.replace(/\*\*([^*\n]+)\*\*/g, "$1");
  s = s.replace(/__([^_\n]+)__/g, "$1");
  s = s.replace(/(^|\s)\*([^*\n]+)\*(?=\s|[.,;:!?]|$)/g, "$1$2");
  // Remove markdown headings at start of lines
  s = s.replace(/^\s*#{1,6}\s+/gm, "");
  // Remove leftover unclosed ** or __
  s = s.replace(/\*\*/g, "").replace(/__/g, "");
  // Normalize excessive blank lines
  s = s.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return s;
}

export function extractBracketPlaceholders(text: string): string[] {
  const matches = text.match(/\[[^\[\]\n]{2,65}\]/g) ?? [];
  const cleaned = matches
    .map((m) => m.slice(1, -1).trim())
    .filter(
      (m) =>
        m.length >= 2 &&
        !/^_+$/.test(m) &&
        !/^m[ae]terai/i.test(m) &&
        !/^(NIK|NPWP|TELP|EMAIL|REKENING|ALAMAT|NAMA)_\d+$/i.test(m)
    );
  return Array.from(new Set(cleaned)).slice(0, 16);
}

function normalizeBlock(raw: unknown): DocumentBlock | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const type = String(obj.type ?? "paragraph");

  switch (type) {
    case "heading_pasal": {
      const numberLabel = sanitizeLegalText(obj.numberLabel || "PASAL");
      const title = sanitizeLegalText(obj.title || "");
      return { type: "heading_pasal", numberLabel, title };
    }
    case "heading_section": {
      const text = sanitizeLegalText(obj.text);
      if (!text) return null;
      const lvl = obj.level === 1 || obj.level === 2 || obj.level === 3 ? obj.level : 2;
      return { type: "heading_section", text, level: lvl };
    }
    case "numbered_list": {
      const styleRaw = String(obj.style ?? "parens_arabic");
      const style =
        styleRaw === "arabic" ||
        styleRaw === "parens_arabic" ||
        styleRaw === "alpha_lower" ||
        styleRaw === "roman_lower" ||
        styleRaw === "bullet"
          ? styleRaw
          : "parens_arabic";
      const itemsRaw = Array.isArray(obj.items) ? obj.items : [];
      const items = itemsRaw
        .map((it) => {
          if (typeof it === "string") {
            return { text: sanitizeLegalText(it) };
          }
          const rec = (it ?? {}) as Record<string, unknown>;
          const subItems = Array.isArray(rec.subItems)
            ? rec.subItems.map(sanitizeLegalText).filter(Boolean)
            : undefined;
          return {
            label: rec.label ? sanitizeLegalText(rec.label) : undefined,
            text: sanitizeLegalText(rec.text),
            ...(subItems && subItems.length > 0 ? { subItems } : {}),
          };
        })
        .filter((i) => i.text);
      if (items.length === 0) return null;
      return { type: "numbered_list", style, items };
    }
    case "definition_list": {
      const itemsRaw = Array.isArray(obj.items) ? obj.items : [];
      const items = itemsRaw
        .map((it) => {
          const rec = (it ?? {}) as Record<string, unknown>;
          return {
            term: sanitizeLegalText(rec.term),
            definition: sanitizeLegalText(rec.definition),
          };
        })
        .filter((i) => i.term && i.definition);
      if (items.length === 0) return null;
      return { type: "definition_list", items };
    }
    case "parties_block": {
      const partiesRaw = Array.isArray(obj.parties) ? obj.parties : [];
      const parties = partiesRaw
        .map((p) => {
          const rec = (p ?? {}) as Record<string, unknown>;
          return {
            role: sanitizeLegalText(rec.role || "PIHAK"),
            name: sanitizeLegalText(rec.name || "[Nama Pihak]"),
            details: sanitizeLegalText(rec.details || ""),
            capacity: sanitizeLegalText(rec.capacity || ""),
          };
        })
        .filter((p) => p.name || p.details);
      if (parties.length === 0) return null;
      return { type: "parties_block", parties };
    }
    case "table": {
      const headers = Array.isArray(obj.headers)
        ? obj.headers.map(sanitizeLegalText)
        : [];
      const rows = Array.isArray(obj.rows)
        ? obj.rows
            .filter(Array.isArray)
            .map((r) => (r as unknown[]).map(sanitizeLegalText))
        : [];
      if (headers.length === 0 && rows.length === 0) return null;
      const columnWidthsPercent = Array.isArray(obj.columnWidthsPercent)
        ? obj.columnWidthsPercent.map((n) => Number(n)).filter((n) => n > 0)
        : undefined;
      return {
        type: "table",
        caption: obj.caption ? sanitizeLegalText(obj.caption) : undefined,
        headers,
        rows,
        ...(columnWidthsPercent && columnWidthsPercent.length === headers.length
          ? { columnWidthsPercent }
          : {}),
      };
    }
    case "callout": {
      const text = sanitizeLegalText(obj.text);
      if (!text) return null;
      const tone =
        obj.tone === "risk" || obj.tone === "info" || obj.tone === "neutral"
          ? obj.tone
          : "neutral";
      return {
        type: "callout",
        title: obj.title ? sanitizeLegalText(obj.title) : undefined,
        text,
        tone,
      };
    }
    case "diktum": {
      const label = sanitizeLegalText(obj.label || "KESATU");
      const text = sanitizeLegalText(obj.text);
      if (!text) return null;
      return { type: "diktum", label, text };
    }
    case "divider":
      return { type: "divider" };
    case "page_break":
      return { type: "page_break" };
    case "paragraph":
    default: {
      const text = sanitizeLegalText(obj.text);
      if (!text) return null;
      const align =
        obj.align === "center" || obj.align === "left" || obj.align === "justify"
          ? obj.align
          : "justify";
      return {
        type: "paragraph",
        text,
        align,
        boldLead: obj.boldLead ? sanitizeLegalText(obj.boldLead) : undefined,
        indent: Boolean(obj.indent),
      };
    }
  }
}

export function normalizeDocumentAST(
  raw: unknown,
  fallbackCategory: DocumentCategoryAST = "contract",
  fallbackTitle = "DOKUMEN HUKUM"
): LegalDocumentAST {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;

  const validCategories = new Set<DocumentCategoryAST>([
    "contract",
    "memo",
    "litigation",
    "audit",
    "government",
    "letter",
    "lbh",
  ]);
  const category: DocumentCategoryAST = validCategories.has(
    obj.category as DocumentCategoryAST
  )
    ? (obj.category as DocumentCategoryAST)
    : fallbackCategory;

  const styleRaw = String(obj.stylePreset ?? "");
  const stylePreset: DocumentStylePreset =
    styleRaw === "klasik_hukum" ||
    styleRaw === "korporat_modern" ||
    styleRaw === "naskah_dinas"
      ? styleRaw
      : defaultStylePresetForCategory(category);

  const blocksRaw = Array.isArray(obj.blocks) ? obj.blocks : [];
  const blocks = blocksRaw
    .map(normalizeBlock)
    .filter((b): b is DocumentBlock => b !== null);

  const sigsRaw = Array.isArray(obj.signatures) ? obj.signatures : [];
  const signatures: SignatureParty[] = sigsRaw
    .map((s) => {
      const rec = (s ?? {}) as Record<string, unknown>;
      return {
        roleLabel: sanitizeLegalText(rec.roleLabel || "PIHAK"),
        organization: rec.organization
          ? sanitizeLegalText(rec.organization)
          : undefined,
        showMaterai: Boolean(rec.showMaterai),
        name: sanitizeLegalText(rec.name || "[Nama Lengkap]"),
        title: sanitizeLegalText(rec.title || "[Jabatan]"),
      };
    })
    .filter((s) => s.roleLabel || s.name);

  const witnessesRaw = Array.isArray(obj.witnesses) ? obj.witnesses : [];
  const witnesses = witnessesRaw
    .map((w) => {
      const rec = (w ?? {}) as Record<string, unknown>;
      return {
        roleLabel: sanitizeLegalText(rec.roleLabel || "SAKSI"),
        name: sanitizeLegalText(rec.name || "[Nama Saksi]"),
      };
    })
    .filter((w) => w.name);

  const metaRaw = Array.isArray(obj.metadataTable) ? obj.metadataTable : [];
  const metadataTable = metaRaw
    .map((m) => {
      const rec = (m ?? {}) as Record<string, unknown>;
      return {
        label: sanitizeLegalText(rec.label),
        value: sanitizeLegalText(rec.value),
      };
    })
    .filter((m) => m.label && m.value);

  const appendicesRaw = Array.isArray(obj.appendices) ? obj.appendices : [];
  const appendices = appendicesRaw
    .map((a) => {
      const rec = (a ?? {}) as Record<string, unknown>;
      const aBlocks = Array.isArray(rec.blocks)
        ? rec.blocks
            .map(normalizeBlock)
            .filter((b): b is DocumentBlock => b !== null)
        : [];
      return {
        title: sanitizeLegalText(rec.title || "LAMPIRAN"),
        blocks: aBlocks,
      };
    })
    .filter((a) => a.blocks.length > 0);

  const instHeaderRaw =
    obj.institutionHeader && typeof obj.institutionHeader === "object"
      ? (obj.institutionHeader as Record<string, unknown>)
      : null;

  const konsRaw =
    obj.konsiderans && typeof obj.konsiderans === "object"
      ? (obj.konsiderans as Record<string, unknown>)
      : null;
  const menimbang =
    konsRaw && Array.isArray(konsRaw.menimbang)
      ? konsRaw.menimbang.map(sanitizeLegalText).filter(Boolean)
      : [];
  const mengingat =
    konsRaw && Array.isArray(konsRaw.mengingat)
      ? konsRaw.mengingat.map(sanitizeLegalText).filter(Boolean)
      : [];

  const legalBasisRaw = Array.isArray(obj.legalBasis) ? obj.legalBasis : [];
  const legalBasis = legalBasisRaw
    .map((lb) => {
      if (typeof lb === "string") {
        const reg = sanitizeLegalText(lb);
        return reg ? { regulation: reg } : null;
      }
      const rec = (lb ?? {}) as Record<string, unknown>;
      const regulation = sanitizeLegalText(rec.regulation || rec.regulasi || "");
      if (!regulation) return null;
      return {
        regulation,
        article: rec.article ? sanitizeLegalText(rec.article) : undefined,
        relevance: rec.relevance ? sanitizeLegalText(rec.relevance) : undefined,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const tembusan = Array.isArray(obj.tembusan)
    ? obj.tembusan.map(sanitizeLegalText).filter(Boolean)
    : [];

  const citationRaw = Array.isArray(obj.citationSummary)
    ? obj.citationSummary
    : [];
  const citationSummary = citationRaw
    .map((c) => {
      const rec = (c ?? {}) as Record<string, unknown>;
      return {
        regulasi: sanitizeLegalText(rec.regulasi),
        status_verifikasi: sanitizeLegalText(
          rec.status_verifikasi || "Perlu Verifikasi Manual"
        ),
        status_berlaku: sanitizeLegalText(rec.status_berlaku || "Berlaku"),
        url_resmi: rec.url_resmi ? String(rec.url_resmi).trim() : undefined,
      };
    })
    .filter((c) => c.regulasi);

  const ast: LegalDocumentAST = {
    stylePreset,
    category,
    ...(instHeaderRaw && instHeaderRaw.orgName
      ? {
          institutionHeader: {
            orgName: sanitizeLegalText(instHeaderRaw.orgName),
            subLine: instHeaderRaw.subLine
              ? sanitizeLegalText(instHeaderRaw.subLine)
              : undefined,
            addressLine: instHeaderRaw.addressLine
              ? sanitizeLegalText(instHeaderRaw.addressLine)
              : undefined,
          },
        }
      : {}),
    title: sanitizeLegalText(obj.title || fallbackTitle),
    subtitle: obj.subtitle ? sanitizeLegalText(obj.subtitle) : undefined,
    documentNumber: obj.documentNumber
      ? sanitizeLegalText(obj.documentNumber)
      : undefined,
    ...(metadataTable.length > 0 ? { metadataTable } : {}),
    datePlaceLine: obj.datePlaceLine
      ? sanitizeLegalText(obj.datePlaceLine)
      : undefined,
    ...(menimbang.length > 0 || mengingat.length > 0
      ? { konsiderans: { menimbang, mengingat } }
      : {}),
    ...(legalBasis.length > 0 ? { legalBasis } : {}),
    blocks,
    closingText: obj.closingText ? sanitizeLegalText(obj.closingText) : undefined,
    signaturePlaceDate: obj.signaturePlaceDate
      ? sanitizeLegalText(obj.signaturePlaceDate)
      : undefined,
    signatures,
    ...(witnesses.length > 0 ? { witnesses } : {}),
    ...(tembusan.length > 0 ? { tembusan } : {}),
    ...(appendices.length > 0 ? { appendices } : {}),
    missingPlaceholders: Array.isArray(obj.missingPlaceholders)
      ? obj.missingPlaceholders.map(sanitizeLegalText).filter(Boolean)
      : [],
    ...(citationSummary.length > 0 ? { citationSummary } : {}),
  };

  if (ast.missingPlaceholders.length === 0) {
    ast.missingPlaceholders = extractBracketPlaceholders(
      documentASTToPlainText(ast)
    );
  }

  return ast;
}

/**
 * Converts a LegalDocumentAST to clean, readable plain Indonesian text
 * (for manual text editing, clipboard copy, or sending to /api/draft revise mode).
 */
export function documentASTToPlainText(ast: LegalDocumentAST): string {
  const out: string[] = [];

  if (ast.institutionHeader?.orgName) {
    out.push(ast.institutionHeader.orgName.toUpperCase());
    if (ast.institutionHeader.subLine) out.push(ast.institutionHeader.subLine);
    if (ast.institutionHeader.addressLine) {
      out.push(ast.institutionHeader.addressLine);
    }
    out.push("");
  }

  out.push(ast.title.toUpperCase());
  if (ast.subtitle) out.push(ast.subtitle);
  if (ast.documentNumber) out.push(ast.documentNumber);
  if (ast.datePlaceLine) out.push(ast.datePlaceLine);
  out.push("");

  if (ast.metadataTable && ast.metadataTable.length > 0) {
    ast.metadataTable.forEach((m) => out.push(`${m.label}: ${m.value}`));
    out.push("");
  }

  if (ast.konsiderans?.menimbang && ast.konsiderans.menimbang.length > 0) {
    out.push("MENIMBANG:");
    ast.konsiderans.menimbang.forEach((m, idx) =>
      out.push(`${String.fromCharCode(97 + (idx % 26))}. ${m}`)
    );
    out.push("");
  }
  if (ast.konsiderans?.mengingat && ast.konsiderans.mengingat.length > 0) {
    out.push("MENGINGAT:");
    ast.konsiderans.mengingat.forEach((m, idx) => out.push(`${idx + 1}. ${m}`));
    out.push("");
  }
  if (ast.legalBasis && ast.legalBasis.length > 0) {
    out.push("DASAR HUKUM:");
    ast.legalBasis.forEach((lb, idx) => {
      const part = [
        lb.regulation,
        lb.article ? `(${lb.article})` : "",
        lb.relevance ? `— ${lb.relevance}` : "",
      ]
        .filter(Boolean)
        .join(" ");
      out.push(`${idx + 1}. ${part}`);
    });
    out.push("");
  }

  const renderBlocks = (blocks: DocumentBlock[]) => {
    for (const block of blocks) {
      switch (block.type) {
        case "heading_pasal":
          out.push(`${block.numberLabel.toUpperCase()}`);
          if (block.title) out.push(block.title.toUpperCase());
          out.push("");
          break;
        case "heading_section":
          out.push(block.text);
          out.push("");
          break;
        case "paragraph":
          out.push(
            block.boldLead ? `${block.boldLead} ${block.text}` : block.text
          );
          out.push("");
          break;
        case "numbered_list":
          block.items.forEach((item, idx) => {
            const prefix =
              item.label ??
              (block.style === "parens_arabic"
                ? `(${idx + 1})`
                : block.style === "alpha_lower"
                  ? `${String.fromCharCode(97 + (idx % 26))}.`
                  : block.style === "roman_lower"
                    ? `${["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"][idx] ?? `${idx + 1}`}.`
                    : block.style === "bullet"
                      ? "-"
                      : `${idx + 1}.`);
            out.push(`${prefix} ${item.text}`);
            item.subItems?.forEach((sub, sIdx) => {
              out.push(`   ${String.fromCharCode(97 + (sIdx % 26))}. ${sub}`);
            });
          });
          out.push("");
          break;
        case "definition_list":
          block.items.forEach((item, idx) => {
            out.push(`${idx + 1}. "${item.term}" berarti ${item.definition}`);
          });
          out.push("");
          break;
        case "parties_block":
          block.parties.forEach((p, idx) => {
            out.push(
              `${idx + 1}. ${p.name}, ${p.details}. ${p.capacity} (selanjutnya disebut "${p.role}").`
            );
          });
          out.push("");
          break;
        case "table":
          if (block.caption) out.push(block.caption);
          if (block.headers.length > 0) out.push(block.headers.join(" | "));
          block.rows.forEach((row) => out.push(row.join(" | ")));
          out.push("");
          break;
        case "callout":
          if (block.title) out.push(`[${block.title}]`);
          out.push(block.text);
          out.push("");
          break;
        case "diktum":
          out.push(`${block.label.toUpperCase()} : ${block.text}`);
          out.push("");
          break;
        case "divider":
          out.push("----------------------------------------");
          out.push("");
          break;
        case "page_break":
          out.push("");
          break;
      }
    }
  };

  renderBlocks(ast.blocks);

  if (ast.closingText) {
    out.push(ast.closingText);
    out.push("");
  }

  if (ast.signaturePlaceDate) {
    out.push(ast.signaturePlaceDate);
    out.push("");
  }

  if (ast.signatures.length > 0) {
    ast.signatures.forEach((sig) => {
      out.push(
        `${sig.roleLabel}${sig.organization ? ` (${sig.organization})` : ""}: ${sig.name} — ${sig.title}`
      );
    });
    out.push("");
  }

  if (ast.tembusan && ast.tembusan.length > 0) {
    out.push("Tembusan:");
    ast.tembusan.forEach((t, idx) => out.push(`${idx + 1}. ${t}`));
    out.push("");
  }

  if (ast.appendices && ast.appendices.length > 0) {
    ast.appendices.forEach((app) => {
      out.push(`=== ${app.title.toUpperCase()} ===`);
      out.push("");
      renderBlocks(app.blocks);
    });
  }

  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/**
 * Fallback parser: converts plain text (e.g., legacy drafts or manual text edits)
 * cleanly into a LegalDocumentAST without losing headings, Pasals, or numbered items.
 */
export function plainTextToDocumentAST(
  rawText: string,
  options?: {
    title?: string;
    category?: DocumentCategoryAST;
    stylePreset?: DocumentStylePreset;
  }
): LegalDocumentAST {
  const cleaned = sanitizeLegalText(rawText);
  const category = options?.category ?? "contract";
  const stylePreset =
    options?.stylePreset ?? defaultStylePresetForCategory(category);

  const lines = cleaned.split("\n");
  let detectedTitle = options?.title ? sanitizeLegalText(options.title) : "";
  let documentNumber: string | undefined;
  const blocks: DocumentBlock[] = [];

  let i = 0;
  // Detect top title + Nomor line
  while (i < lines.length && !lines[i].trim()) i++;
  if (i < lines.length) {
    const first = lines[i].trim();
    if (
      !detectedTitle &&
      first.length <= 110 &&
      first === first.toUpperCase() &&
      /[A-Z]/.test(first)
    ) {
      detectedTitle = first;
      i++;
    } else if (detectedTitle && first.toUpperCase() === detectedTitle.toUpperCase()) {
      i++;
    }
  }
  while (i < lines.length && !lines[i].trim()) i++;
  if (i < lines.length && /^nomor\s*:/i.test(lines[i].trim())) {
    documentNumber = lines[i].trim();
    i++;
  }

  let currentList: {
    style: "arabic" | "parens_arabic" | "alpha_lower" | "bullet";
    items: { label?: string; text: string }[];
  } | null = null;

  const flushList = () => {
    if (currentList && currentList.items.length > 0) {
      blocks.push({
        type: "numbered_list",
        style: currentList.style,
        items: currentList.items,
      });
    }
    currentList = null;
  };

  for (; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      flushList();
      continue;
    }

    // Detect PASAL X
    const pasalMatch = line.match(/^(PASAL\s+\d+[A-Z]?)(?:\s*[-–:.]\s*(.+))?$/i);
    if (pasalMatch) {
      flushList();
      let title = (pasalMatch[2] ?? "").trim();
      if (!title && i + 1 < lines.length) {
        const nextLine = lines[i + 1].trim();
        if (
          nextLine &&
          nextLine.length <= 90 &&
          nextLine === nextLine.toUpperCase() &&
          !/^PASAL\s+\d+/i.test(nextLine) &&
          !/^\(\d+\)/.test(nextLine)
        ) {
          title = nextLine;
          i++;
        }
      }
      blocks.push({
        type: "heading_pasal",
        numberLabel: pasalMatch[1].toUpperCase(),
        title: title.toUpperCase(),
      });
      continue;
    }

    // Detect BAB / Major Section headings
    if (
      /^(BAB\s+[IVXLC]+|MENIMBANG|MENGINGAT|MEMUTUSKAN|MENETAPKAN|POSITA|PETITUM|LAMPIRAN)/i.test(
        line
      ) &&
      line.length <= 100
    ) {
      flushList();
      blocks.push({ type: "heading_section", text: line, level: 1 });
      continue;
    }

    // Detect (1) item
    const parensMatch = line.match(/^\((\d+)\)\s+(.+)$/);
    if (parensMatch) {
      if (!currentList || currentList.style !== "parens_arabic") {
        flushList();
        currentList = { style: "parens_arabic", items: [] };
      }
      currentList.items.push({
        label: `(${parensMatch[1]})`,
        text: parensMatch[2],
      });
      continue;
    }

    // Detect a. item
    const alphaMatch = line.match(/^([a-z])\.\s+(.+)$/);
    if (alphaMatch) {
      if (!currentList || currentList.style !== "alpha_lower") {
        flushList();
        currentList = { style: "alpha_lower", items: [] };
      }
      currentList.items.push({
        label: `${alphaMatch[1]}.`,
        text: alphaMatch[2],
      });
      continue;
    }

    // Detect 1. item
    const numMatch = line.match(/^(\d+)\.\s+(.+)$/);
    if (numMatch) {
      if (!currentList || currentList.style !== "arabic") {
        flushList();
        currentList = { style: "arabic", items: [] };
      }
      currentList.items.push({
        label: `${numMatch[1]}.`,
        text: numMatch[2],
      });
      continue;
    }

    // Detect - / • item
    const bulletMatch = line.match(/^[-•]\s+(.+)$/);
    if (bulletMatch) {
      if (!currentList || currentList.style !== "bullet") {
        flushList();
        currentList = { style: "bullet", items: [] };
      }
      currentList.items.push({ text: bulletMatch[1] });
      continue;
    }

    flushList();
    blocks.push({ type: "paragraph", text: line, align: "justify" });
  }

  flushList();

  return {
    stylePreset,
    category,
    title: detectedTitle || "DOKUMEN HUKUM",
    documentNumber,
    blocks,
    signatures: [],
    missingPlaceholders: extractBracketPlaceholders(cleaned),
  };
}

/**
 * Converts a LegalMemoResult into a polished Korporat Modern LegalDocumentAST.
 */
export function memoResultToDocumentAST(
  memo: LegalMemoResult,
  stylePreset: DocumentStylePreset = "korporat_modern"
): LegalDocumentAST {
  const isInternal = memo.memo_format === "memo_internal";
  const blocks: DocumentBlock[] = [
    {
      type: "callout",
      title: isInternal
        ? "RINGKASAN SINGKAT"
        : `REKOMENDASI KEPUTUSAN: ${memo.rekomendasi_keputusan.toUpperCase()}`,
      text: sanitizeLegalText(memo.ringkasan_eksekutif),
      tone:
        !isInternal && memo.rekomendasi_keputusan === "Tunda / Tolak"
          ? "risk"
          : "info",
    },
  ];

  if (isInternal) {
    if (memo.poin_utama && memo.poin_utama.length > 0) {
      blocks.push(
        {
          type: "heading_section",
          text: "I. POIN UTAMA DARI BERKAS / SIDANG / RAPAT",
          level: 1,
        },
        {
          type: "numbered_list",
          style: "arabic",
          items: memo.poin_utama.map((p) => ({ text: sanitizeLegalText(p) })),
        }
      );
    }
    if (memo.arti_bagi_keputusan) {
      blocks.push(
        {
          type: "heading_section",
          text: "II. ARTINYA BAGI KEPUTUSAN / PROSES SELANJUTNYA",
          level: 1,
        },
        {
          type: "paragraph",
          text: sanitizeLegalText(memo.arti_bagi_keputusan),
          align: "justify",
        }
      );
    }
    if (memo.langkah_berikutnya && memo.langkah_berikutnya.length > 0) {
      blocks.push(
        { type: "heading_section", text: "III. LANGKAH BERIKUTNYA", level: 1 },
        {
          type: "numbered_list",
          style: "arabic",
          items: memo.langkah_berikutnya.map((l) => ({
            text: sanitizeLegalText(l),
          })),
        }
      );
    }
  } else {
    blocks.push(
      { type: "heading_section", text: "I. RUMUSAN ISU HUKUM (ISSUE)", level: 1 },
      {
        type: "numbered_list",
        style: "arabic",
        items: memo.irac.issue.map((it) => ({ text: sanitizeLegalText(it) })),
      },
      {
        type: "heading_section",
        text: "II. DASAR HUKUM & KETENTUAN BERLAKU (RULE)",
        level: 1,
      },
      {
        type: "paragraph",
        text: sanitizeLegalText(memo.irac.rule),
        align: "justify",
      },
      {
        type: "heading_section",
        text: "III. ANALISIS PENERAPAN HUKUM (APPLICATION)",
        level: 1,
      },
      {
        type: "paragraph",
        text: sanitizeLegalText(memo.irac.application),
        align: "justify",
      },
      {
        type: "heading_section",
        text: "IV. KESIMPULAN HUKUM (CONCLUSION)",
        level: 1,
      },
      {
        type: "paragraph",
        text: sanitizeLegalText(memo.irac.conclusion),
        align: "justify",
      }
    );
  }

  if (memo.perspektif_empat_counsel) {
    blocks.push(
      {
        type: "heading_section",
        text: "PANEL 4 PERSPEKTIF HUKUM & STRATEGI",
        level: 1,
      },
      ...[
        memo.perspektif_empat_counsel.doktrin_regulasi,
        memo.perspektif_empat_counsel.strategi_komersial,
        memo.perspektif_empat_counsel.pembuktian_acara,
        memo.perspektif_empat_counsel.skenario_krisis,
      ].flatMap((lens): DocumentBlock[] => [
        {
          type: "heading_section",
          text: sanitizeLegalText(lens.judul),
          level: 2,
        },
        {
          type: "paragraph",
          text: sanitizeLegalText(lens.ringkasan),
          align: "justify",
        },
        ...(lens.poin_kritis.length > 0
          ? [
              {
                type: "numbered_list" as const,
                style: "bullet" as const,
                items: lens.poin_kritis.map((p) => ({
                  text: sanitizeLegalText(p),
                })),
              },
            ]
          : []),
        {
          type: "paragraph",
          boldLead: "Rekomendasi:",
          text: sanitizeLegalText(lens.rekomendasi),
          align: "justify",
        },
      ])
    );
  }

  if (memo.matriks_mitigasi.length > 0) {
    blocks.push(
      {
        type: "heading_section",
        text: "MATRIKS MITIGASI RISIKO & RENCANA AKSI",
        level: 1,
      },
      {
        type: "table",
        headers: [
          "Risiko",
          "Dampak",
          "Langkah Mitigasi Konkret",
          "PIC",
          "Target Waktu",
        ],
        rows: memo.matriks_mitigasi.map((row) => [
          sanitizeLegalText(row.risiko),
          sanitizeLegalText(row.tingkat_dampak),
          sanitizeLegalText(row.langkah_mitigasi),
          sanitizeLegalText(row.penanggung_jawab),
          sanitizeLegalText(row.target_waktu),
        ]),
        columnWidthsPercent: [22, 12, 36, 15, 15],
      }
    );
  }

  return {
    stylePreset,
    category: "memo",
    title: isInternal
      ? "MEMO INTERNAL MANAJEMEN"
      : "LEGAL OPINION & MITIGASI RISIKO",
    subtitle: sanitizeLegalText(memo.perihal),
    metadataTable: [
      { label: "Kepada", value: sanitizeLegalText(memo.kepada) },
      { label: "Dari", value: sanitizeLegalText(memo.dari) },
      { label: "Tanggal", value: sanitizeLegalText(memo.tanggal) },
      { label: "Divisi / Peran", value: sanitizeLegalText(memo.divisi) },
      { label: "Perihal", value: sanitizeLegalText(memo.perihal) },
      ...(!isInternal
        ? [
            {
              label: "Rekomendasi",
              value: sanitizeLegalText(memo.rekomendasi_keputusan),
            },
          ]
        : []),
    ],
    blocks,
    signatures: [
      {
        roleLabel: "DISUSUN OLEH",
        organization: sanitizeLegalText(memo.dari),
        showMaterai: false,
        name: "[Nama Legal Counsel]",
        title: sanitizeLegalText(memo.divisi),
      },
    ],
    missingPlaceholders: [],
    citationSummary: memo.daftar_sitasi.map((c) => ({
      regulasi: sanitizeLegalText(c.regulasi),
      status_verifikasi: c.status_verifikasi,
      status_berlaku: c.status_berlaku || "Berlaku",
      url_resmi: c.url_resmi,
    })),
  };
}

/**
 * Converts a LegalAuditResult (LHA) into a polished Korporat Modern LegalDocumentAST.
 */
export function auditResultToDocumentAST(
  audit: LegalAuditResult,
  stylePreset: DocumentStylePreset = "korporat_modern"
): LegalDocumentAST {
  const blocks: DocumentBlock[] = [
    {
      type: "callout",
      title: `SKOR KEPATUHAN KESELURUHAN: ${audit.skor_kepatuhan}/100`,
      text: sanitizeLegalText(audit.ringkasan_eksekutif),
      tone: audit.skor_kepatuhan < 60 ? "risk" : "info",
    },
    {
      type: "heading_section",
      text: "I. DAFTAR TEMUAN AUDIT & ANALISIS RISIKO",
      level: 1,
    },
    {
      type: "table",
      headers: [
        "Objek Pemeriksaan",
        "Temuan & Risiko",
        "Kondisi & Dampak",
        "Kriteria Hukum",
      ],
      rows: audit.daftar_temuan.map((f) => [
        sanitizeLegalText(f.objek_pemeriksaan),
        `${sanitizeLegalText(f.judul_temuan)} (${f.tingkat_risiko})`,
        `${sanitizeLegalText(f.kondisi)} Dampak: ${sanitizeLegalText(f.dampak)}`,
        sanitizeLegalText(f.kriteria_hukum),
      ]),
      columnWidthsPercent: [18, 22, 35, 25],
    },
    {
      type: "heading_section",
      text: "II. RENCANA TINDAK LANJUT (ACTION PLAN)",
      level: 1,
    },
    {
      type: "table",
      headers: [
        "Temuan",
        "Langkah Perbaikan Konkret",
        "PIC",
        "Target",
        "Status",
      ],
      rows: audit.rencana_tindak_lanjut.map((r) => [
        sanitizeLegalText(r.temuan),
        sanitizeLegalText(r.langkah_perbaikan),
        sanitizeLegalText(r.penanggung_jawab),
        sanitizeLegalText(r.target_tenggat),
        sanitizeLegalText(r.status),
      ]),
      columnWidthsPercent: [22, 38, 16, 12, 12],
    },
    {
      type: "heading_section",
      text: "III. DRAF MANAGEMENT LETTER KEPADA DIREKSI",
      level: 1,
    },
    ...sanitizeLegalText(audit.draf_management_letter)
      .split(/\n{2,}/)
      .filter(Boolean)
      .map(
        (p): DocumentBlock => ({
          type: "paragraph",
          text: p,
          align: "justify",
        })
      ),
  ];

  return {
    stylePreset,
    category: "audit",
    title: "LAPORAN HASIL AUDIT HUKUM (LHA)",
    subtitle: sanitizeLegalText(audit.nama_entitas),
    metadataTable: [
      { label: "Entitas Diaudit", value: sanitizeLegalText(audit.nama_entitas) },
      { label: "Periode Audit", value: sanitizeLegalText(audit.periode_audit) },
      {
        label: "Skor Kepatuhan",
        value: `${audit.skor_kepatuhan}/100`,
      },
      {
        label: "Jumlah Temuan",
        value: `${audit.daftar_temuan.length} Temuan`,
      },
    ],
    blocks,
    signatures: [
      {
        roleLabel: "TIM AUDITOR HUKUM",
        organization: "LexaNusa Legal Audit",
        showMaterai: false,
        name: "[Nama Lead Legal Auditor]",
        title: "Lead Auditor Hukum",
      },
    ],
    missingPlaceholders: [],
    citationSummary: audit.daftar_sitasi.map((c) => ({
      regulasi: sanitizeLegalText(c.regulasi),
      status_verifikasi: c.status_verifikasi,
      status_berlaku: c.status_berlaku || "Berlaku",
      url_resmi: c.url_resmi,
    })),
  };
}

/**
 * Converts LbhIntakeResult into a clean, readable LegalDocumentAST.
 */
export function lbhResultToDocumentAST(
  result: LbhIntakeResult,
  stylePreset: DocumentStylePreset = "klasik_hukum"
): LegalDocumentAST {
  const blocks: DocumentBlock[] = [
    {
      type: "callout",
      title: `KLASIFIKASI PERKARA: ${sanitizeLegalText(result.klasifikasi_perkara)}`,
      text: sanitizeLegalText(result.penjelasan_sederhana),
      tone: "info",
    },
    { type: "heading_section", text: "I. RINGKASAN KRONOLOGI PERKARA", level: 1 },
    {
      type: "table",
      headers: ["No", "Waktu", "Uraian Peristiwa"],
      rows: result.ringkasan_kronologi.map((k, idx) => [
        String(k.urutan || idx + 1),
        sanitizeLegalText(k.waktu),
        sanitizeLegalText(k.peristiwa),
      ]),
      columnWidthsPercent: [8, 22, 70],
    },
    { type: "heading_section", text: "II. HAK HUKUM WARGA YANG DILINDUNGI", level: 1 },
    {
      type: "numbered_list",
      style: "arabic",
      items: result.hak_hukum_warga.map((h) => ({ text: sanitizeLegalText(h) })),
    },
    {
      type: "heading_section",
      text: "III. CHECKLIST KELENGKAPAN BERKAS LBH",
      level: 1,
    },
    {
      type: "table",
      headers: ["Dokumen", "Kategori", "Catatan Verifikasi"],
      rows: result.checklist_berkas_lbh.map((c) => [
        sanitizeLegalText(c.dokumen),
        c.wajib ? "Wajib" : "Pendukung",
        sanitizeLegalText(c.catatan),
      ]),
      columnWidthsPercent: [30, 15, 55],
    },
    {
      type: "heading_section",
      text: "IV. LANGKAH AWAL PENDAMPINGAN",
      level: 1,
    },
    { type: "heading_section", text: "A. Jalur Non-Litigasi (Mediasi / Bipartit)", level: 2 },
    {
      type: "numbered_list",
      style: "bullet",
      items: result.langkah_awal_pendampingan.jalur_non_litigasi.map((l) => ({
        text: sanitizeLegalText(l),
      })),
    },
    { type: "heading_section", text: "B. Jalur Litigasi (Pengadilan)", level: 2 },
    {
      type: "numbered_list",
      style: "bullet",
      items: result.langkah_awal_pendampingan.jalur_litigasi.map((l) => ({
        text: sanitizeLegalText(l),
      })),
    },
  ];

  return {
    stylePreset,
    category: "lbh",
    title: "RINGKASAN KRONOLOGI & PENERIMAAN PERKARA LBH",
    subtitle: sanitizeLegalText(result.judul_kasus),
    blocks,
    signatures: [
      {
        roleLabel: "PEMOHON BANTUAN HUKUM",
        showMaterai: false,
        name: "[Nama Pemohon]",
        title: "Penerima Bantuan Hukum",
      },
      {
        roleLabel: "PETUGAS PENERIMAAN / PARALEGAL",
        showMaterai: false,
        name: "[Nama Paralegal / Advokat LBH]",
        title: "Lembaga Bantuan Hukum",
      },
    ],
    missingPlaceholders: ["Nama Pemohon", "Nama Paralegal / Advokat LBH"],
    citationSummary: result.daftar_sitasi.map((c) => ({
      regulasi: sanitizeLegalText(c.regulasi),
      status_verifikasi: c.status_verifikasi,
      status_berlaku: c.status_berlaku || "Berlaku",
      url_resmi: c.url_resmi,
    })),
  };
}

/**
 * Converts MeetingToDocResult into a structured LegalDocumentAST.
 */
export function meetingResultToDocumentAST(
  res: MeetingToDocResult,
  editedBody?: string,
  stylePresetOverride?: DocumentStylePreset
): LegalDocumentAST {
  const category: DocumentCategoryAST =
    res.output_type === "nota_dinas"
      ? "government"
      : res.output_type === "notulen_audit"
        ? "audit"
        : res.output_type === "kronologi_lbh"
          ? "lbh"
          : res.output_type === "draf_berkas"
            ? "contract"
            : "memo";
  const stylePreset =
    stylePresetOverride ?? defaultStylePresetForCategory(category);

  const parsedBody = plainTextToDocumentAST(
    editedBody ?? res.isi_dokumen_lengkap,
    { title: res.judul_dokumen, category, stylePreset }
  );

  const extraBlocks: DocumentBlock[] = [];
  if (res.ringkasan_eksekutif) {
    extraBlocks.push({
      type: "callout",
      title: "RINGKASAN EKSEKUTIF",
      text: sanitizeLegalText(res.ringkasan_eksekutif),
      tone: "neutral",
    });
  }

  const tailBlocks: DocumentBlock[] = [];
  if (res.daftar_keputusan_dan_tindak_lanjut.length > 0) {
    tailBlocks.push(
      {
        type: "heading_section",
        text: "KEPUTUSAN & RENCANA TINDAK LANJUT",
        level: 1,
      },
      {
        type: "table",
        headers: ["Tindakan", "PIC", "Target Tenggat", "Prioritas"],
        rows: res.daftar_keputusan_dan_tindak_lanjut.map((a) => [
          sanitizeLegalText(a.tindakan),
          sanitizeLegalText(a.pic),
          sanitizeLegalText(a.target_tenggat),
          sanitizeLegalText(a.prioritas),
        ]),
        columnWidthsPercent: [46, 20, 20, 14],
      }
    );
  }

  if (res.risiko_dan_catatan_kritis.length > 0) {
    tailBlocks.push(
      { type: "heading_section", text: "RISIKO & CATATAN KRITIS", level: 1 },
      {
        type: "numbered_list",
        style: "bullet",
        items: res.risiko_dan_catatan_kritis.map((r) => ({
          text: sanitizeLegalText(r),
        })),
      }
    );
  }

  return {
    ...parsedBody,
    stylePreset,
    category,
    title: sanitizeLegalText(res.judul_dokumen),
    metadataTable: [
      { label: "Instansi", value: sanitizeLegalText(res.metadata.instansi) },
      { label: "Modul", value: sanitizeLegalText(res.metadata.modul) },
      { label: "Tanggal", value: sanitizeLegalText(res.metadata.tanggal) },
      { label: "Peserta", value: sanitizeLegalText(res.metadata.peserta) },
      {
        label: "Sumber",
        value: sanitizeLegalText(res.metadata.dasar_instruksi),
      },
    ],
    blocks: [...extraBlocks, ...parsedBody.blocks, ...tailBlocks],
    citationSummary: res.sitasi_terverifikasi.map((c) => ({
      regulasi: sanitizeLegalText(c.regulasi),
      status_verifikasi: c.status_verifikasi,
      status_berlaku: c.status_berlaku || "Berlaku",
      url_resmi: c.url_resmi,
    })),
  };
}
