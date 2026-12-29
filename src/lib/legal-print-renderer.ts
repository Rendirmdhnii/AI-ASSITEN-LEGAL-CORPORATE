import {
  parseInlineSegments,
  stripUnmatchedAsterisks,
} from "@/lib/inline-markdown";
import { sanitizeLegalText } from "@/lib/document-normalizer";
import type {
  DocumentBlock,
  LegalDocumentAST,
  SignatureParty,
} from "@/types/document-ast";

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function cleanText(raw: unknown): string {
  return stripUnmatchedAsterisks(sanitizeLegalText(String(raw ?? ""))).trim();
}

function renderInlineHtml(raw: unknown): string {
  const safe = cleanText(raw);
  if (!safe) return "";
  return parseInlineSegments(safe)
    .map((seg) => {
      const txt = escapeHtml(seg.text);
      if (seg.bold && seg.italic) return `<strong><em>${txt}</em></strong>`;
      if (seg.bold) return `<strong>${txt}</strong>`;
      if (seg.italic) return `<em>${txt}</em>`;
      return txt;
    })
    .join("");
}

function resolveSafeTitle(ast: LegalDocumentAST): string {
  const raw = cleanText(ast.title);
  if (
    !raw ||
    /deteksi\s+otomatis|sesuaikan\s+otomatis/i.test(raw)
  ) {
    return "DOKUMEN HUKUM RESMI";
  }
  return raw;
}

function deduplicateSignatures(sigs: SignatureParty[]): SignatureParty[] {
  const seen = new Set<string>();
  const out: SignatureParty[] = [];
  for (const s of sigs || []) {
    const key = `${cleanText(s.roleLabel).toLowerCase()}|${cleanText(s.name).toLowerCase()}|${cleanText(s.title).toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(s);
    }
  }
  return out;
}

export function shouldRenderEnterpriseCover(ast: LegalDocumentAST): boolean {
  if (ast.includeCover) return true;
  if (
    ast.documentLayout === "academic_book" ||
    ast.category === "naskah_akademik"
  ) {
    return true;
  }
  const titleUpper = resolveSafeTitle(ast).toUpperCase();
  if (
    ast.documentLayout === "court_pleading" &&
    /(PLEIDOI|PLEDOI|NOTA PEMBELAAN|MEMORI BANDING|MEMORI KASASI|PENINJAUAN KEMBALI)/.test(
      titleUpper
    )
  ) {
    return true;
  }
  if (
    ast.documentLayout === "memo_opinion_audit" &&
    /(LEGAL OPINION|PENDAPAT HUKUM|LAPORAN HASIL AUDIT|LHA|LEGAL DUE DILIGENCE|LDD)/.test(
      titleUpper
    )
  ) {
    return true;
  }
  return false;
}

export function shouldRenderEnterpriseToc(ast: LegalDocumentAST): boolean {
  if (ast.includeToc) return true;
  return shouldRenderEnterpriseCover(ast);
}

export interface InstitutionalPrintProfile {
  fontStack: string;
  fontSizePt: number;
  lineHeight: number;
  marginTopMm: number;
  marginRightMm: number;
  marginBottomMm: number;
  marginLeftMm: number;
  isMinistry: boolean;
  isNotarial: boolean;
  isContract: boolean;
  isCourtOrOpinion: boolean;
}

export function getInstitutionalPrintProfile(
  ast: LegalDocumentAST
): InstitutionalPrintProfile {
  const layout = ast.documentLayout;
  const isMinistry =
    layout === "government_decree" ||
    layout === "government_regulation" ||
    layout === "academic_book" ||
    ast.category === "naskah_akademik" ||
    ast.category === "government";
  const isNotarial = layout === "notarial_deed";
  const isContract =
    layout === "contract_agreement" || ast.category === "contract";
  const isCourtOrOpinion =
    layout === "court_pleading" || layout === "memo_opinion_audit";

  if (isMinistry) {
    return {
      fontStack: "'Bookman Old Style', 'URW Bookman', Georgia, serif",
      fontSizePt: 12,
      lineHeight: 1.45,
      marginTopMm: 25,
      marginRightMm: 25,
      marginBottomMm: 25,
      marginLeftMm: 30,
      isMinistry: true,
      isNotarial: false,
      isContract: false,
      isCourtOrOpinion: false,
    };
  }

  if (isNotarial) {
    return {
      fontStack: "'Times New Roman', Times, Georgia, serif",
      fontSizePt: 12,
      lineHeight: 1.5,
      marginTopMm: 25,
      marginRightMm: 25,
      marginBottomMm: 25,
      marginLeftMm: 40, // Authentic UUJN Minuta 40mm binding margin
      isMinistry: false,
      isNotarial: true,
      isContract: false,
      isCourtOrOpinion: false,
    };
  }

  return {
    fontStack: "'Times New Roman', Times, Georgia, serif",
    fontSizePt: isContract ? 11.5 : 12,
    lineHeight: isContract ? 1.45 : 1.5,
    marginTopMm: 25,
    marginRightMm: 25,
    marginBottomMm: 25,
    marginLeftMm: 30,
    isMinistry: false,
    isNotarial: false,
    isContract,
    isCourtOrOpinion,
  };
}

function getListMarker(
  style: "arabic" | "parens_arabic" | "alpha_lower" | "roman_lower" | "bullet",
  idx: number,
  explicit?: string
): string {
  if (explicit) return cleanText(explicit);
  if (style === "parens_arabic") return `(${idx + 1})`;
  if (style === "alpha_lower") return `${String.fromCharCode(97 + (idx % 26))}.`;
  if (style === "roman_lower") {
    const romans = [
      "i",
      "ii",
      "iii",
      "iv",
      "v",
      "vi",
      "vii",
      "viii",
      "ix",
      "x",
      "xi",
      "xii",
    ];
    return `${romans[idx] ?? String(idx + 1)}.`;
  }
  if (style === "bullet") return "•";
  return `${idx + 1}.`;
}

function renderBlockHtml(block: DocumentBlock): string {
  switch (block.type) {
    case "heading_pasal": {
      const num = escapeHtml(cleanText(block.numberLabel));
      const title = escapeHtml(cleanText(block.title));
      return `<div class="pasal-heading">
        <div class="pasal-num">${num}</div>
        ${title ? `<div class="pasal-title">${title}</div>` : ""}
      </div>`;
    }

    case "heading_section": {
      const lvl = block.level ?? 1;
      const text = renderInlineHtml(block.text);
      const cls =
        lvl === 1
          ? "sec-h1"
          : lvl === 2
            ? "sec-h2"
            : "sec-h3";
      return `<div class="${cls}">${text}</div>`;
    }

    case "paragraph": {
      const align = block.align ?? "justify";
      const lead = block.boldLead
        ? `<strong>${escapeHtml(cleanText(block.boldLead))}</strong> `
        : "";
      const indentCls = block.indent ? " para-indent" : "";
      return `<p class="legal-p align-${align}${indentCls}">${lead}${renderInlineHtml(block.text)}</p>`;
    }

    case "numbered_list": {
      const rows = (block.items || [])
        .map((item, idx) => {
          const marker = escapeHtml(
            getListMarker(block.style, idx, item.label)
          );
          const subs =
            item.subItems && item.subItems.length > 0
              ? `<table class="kv-list sub-list">${item.subItems
                  .map(
                    (sub, sIdx) =>
                      `<tr><td class="kv-marker">${String.fromCharCode(97 + (sIdx % 26))}.</td><td class="kv-body">${renderInlineHtml(sub)}</td></tr>`
                  )
                  .join("")}</table>`
              : "";
          return `<tr><td class="kv-marker">${marker}</td><td class="kv-body">${renderInlineHtml(item.text)}${subs}</td></tr>`;
        })
        .join("");
      return `<table class="kv-list">${rows}</table>`;
    }

    case "definition_list": {
      const rows = (block.items || [])
        .map(
          (item, idx) =>
            `<tr>
              <td class="kv-marker">${idx + 1}.</td>
              <td class="kv-body"><strong>&ldquo;${escapeHtml(cleanText(item.term))}&rdquo;</strong> berarti ${renderInlineHtml(item.definition)}</td>
            </tr>`
        )
        .join("");
      return `<table class="kv-list">${rows}</table>`;
    }

    case "parties_block": {
      const rows = (block.parties || [])
        .map(
          (p, idx) => `
          <div class="party-card">
            <table class="kv-table">
              <tr>
                <td class="kv-label"><strong>${idx + 1}. ${escapeHtml(cleanText(p.role))}</strong></td>
                <td class="kv-colon">:</td>
                <td class="kv-val">
                  <strong>${escapeHtml(cleanText(p.name))}</strong>${
                    p.details ? `, ${renderInlineHtml(p.details)}` : ""
                  }${
                    p.capacity
                      ? `<div class="party-cap">${renderInlineHtml(p.capacity)}</div>`
                      : ""
                  }
                </td>
              </tr>
            </table>
          </div>`
        )
        .join("");
      return `<div class="parties-wrap">${rows}</div>`;
    }

    case "table": {
      const headers = block.headers || [];
      const rows = block.rows || [];
      const widths = block.columnWidthsPercent;
      const thHtml = headers
        .map((h, i) => {
          const wStyle =
            widths && widths[i] ? ` style="width:${widths[i]}%"` : "";
          return `<th${wStyle}>${renderInlineHtml(h)}</th>`;
        })
        .join("");
      const trHtml = rows
        .map(
          (r) =>
            `<tr>${headers
              .map((_, i) => `<td>${renderInlineHtml(r[i] ?? "")}</td>`)
              .join("")}</tr>`
        )
        .join("");
      return `<div class="data-table-wrap">
        ${block.caption ? `<div class="table-caption">${renderInlineHtml(block.caption)}</div>` : ""}
        <table class="data-table">
          <thead><tr>${thHtml}</tr></thead>
          <tbody>${trHtml}</tbody>
        </table>
      </div>`;
    }

    case "diktum": {
      return `<table class="kv-table diktum-row">
        <tr>
          <td class="kv-label"><strong>${escapeHtml(cleanText(block.label))}</strong></td>
          <td class="kv-colon">:</td>
          <td class="kv-val">${renderInlineHtml(block.text)}</td>
        </tr>
      </table>`;
    }

    case "callout": {
      return `<div class="callout-box tone-${block.tone ?? "info"}">
        ${block.title ? `<div class="callout-title">${escapeHtml(cleanText(block.title))}</div>` : ""}
        <div class="callout-body">${renderInlineHtml(block.text)}</div>
      </div>`;
    }

    case "divider":
      return `<hr class="section-hr" />`;

    case "page_break":
      return `<div class="page-break"></div>`;

    default:
      return "";
  }
}

/**
 * Generates a complete, self-contained, Ministry / Tier-1 Law Firm / UUJN Notary
 * print-ready A4 HTML document with exact `@page` CSS, Cover Page, Daftar Isi,
 * borderless alignment tables, and Paraf/Meterai signature blocks.
 */
export function renderLegalDocumentPrintHtml(ast: LegalDocumentAST): string {
  const profile = getInstitutionalPrintProfile(ast);
  const safeTitle = resolveSafeTitle(ast);
  const showCover = shouldRenderEnterpriseCover(ast);
  const showToc = shouldRenderEnterpriseToc(ast);
  const uniqueSigs = deduplicateSignatures(ast.signatures || []);

  // Collect TOC headings
  const tocItems = (ast.blocks || []).filter(
    (b): b is Extract<DocumentBlock, { type: "heading_section" }> =>
      b.type === "heading_section" && (b.level ?? 1) <= 2
  );

  // Cover Page HTML
  const coverHtml = showCover
    ? `<section class="cover-page">
        <div class="cover-top-rule"></div>
        <div class="cover-org">
          ${escapeHtml(
            cleanText(
              ast.institutionHeader?.orgName ||
                (profile.isMinistry
                  ? "REPUBLIK INDONESIA"
                  : "KANTOR HUKUM / PENASIHAT HUKUM")
            )
          )}
        </div>
        ${
          ast.institutionHeader?.subLine
            ? `<div class="cover-suborg">${escapeHtml(cleanText(ast.institutionHeader.subLine))}</div>`
            : ""
        }
        <div class="cover-center">
          <div class="cover-title">${escapeHtml(safeTitle.toUpperCase())}</div>
          ${
            ast.subtitle
              ? `<div class="cover-subtitle">${escapeHtml(cleanText(ast.subtitle))}</div>`
              : ""
          }
          ${
            ast.documentNumber
              ? `<div class="cover-number">${escapeHtml(cleanText(ast.documentNumber))}</div>`
              : ""
          }
          ${
            ast.metadataTable && ast.metadataTable.length > 0
              ? `<div class="cover-meta-box">
                  <table class="kv-table">
                    ${ast.metadataTable
                      .slice(0, 6)
                      .map(
                        (m) => `<tr>
                          <td class="kv-label">${escapeHtml(cleanText(m.label))}</td>
                          <td class="kv-colon">:</td>
                          <td class="kv-val"><strong>${renderInlineHtml(m.value)}</strong></td>
                        </tr>`
                      )
                      .join("")}
                  </table>
                </div>`
              : ""
          }
        </div>
        <div class="cover-footer">
          <div class="cover-footer-org">${escapeHtml(
            cleanText(
              ast.institutionHeader?.orgName || "LEXANUSA LEGAL WORKSPACE"
            )
          )}</div>
          <div>${escapeHtml(
            cleanText(ast.datePlaceLine || ast.coverYear || String(new Date().getFullYear()))
          )}</div>
        </div>
        <div class="cover-bottom-rule"></div>
      </section>`
    : "";

  // Auto-generated Daftar Isi HTML
  const tocHtml =
    showToc && tocItems.length >= 3
      ? `<section class="toc-page">
          <div class="toc-title">DAFTAR ISI</div>
          <div class="toc-list">
            ${tocItems
              .map((h) => {
                const lvl = h.level ?? 1;
                return `<div class="toc-row toc-lvl-${lvl}">
                  <span class="toc-label">${escapeHtml(cleanText(h.text))}</span>
                  <span class="toc-dots"></span>
                </div>`;
              })
              .join("")}
          </div>
        </section>`
      : "";

  // Authentic Kop Surat (STRICTLY omitted on Notarial Deed concepts!)
  const kopHtml =
    !profile.isNotarial &&
    !showCover &&
    ast.institutionHeader &&
    cleanText(ast.institutionHeader.orgName)
      ? `<header class="kop-surat">
          <div class="kop-org">${escapeHtml(cleanText(ast.institutionHeader.orgName).toUpperCase())}</div>
          ${
            ast.institutionHeader.subLine
              ? `<div class="kop-sub">${escapeHtml(cleanText(ast.institutionHeader.subLine))}</div>`
              : ""
          }
          ${
            ast.institutionHeader.addressLine
              ? `<div class="kop-addr">${escapeHtml(cleanText(ast.institutionHeader.addressLine))}</div>`
              : ""
          }
          <div class="kop-double-rule"></div>
        </header>`
      : "";

  // Metadata Table (borderless 3-column colon-aligned)
  const metaHtml =
    !showCover && ast.metadataTable && ast.metadataTable.length > 0
      ? `<table class="kv-table meta-block">
          ${ast.metadataTable
            .map(
              (m) => `<tr>
                <td class="kv-label">${escapeHtml(cleanText(m.label))}</td>
                <td class="kv-colon">:</td>
                <td class="kv-val">${renderInlineHtml(m.value)}</td>
              </tr>`
            )
            .join("")}
        </table>`
      : "";

  // Konsiderans (MENIMBANG & MENGINGAT in borderless 3-column tables)
  const konsideransHtml =
    ast.konsiderans &&
    ((ast.konsiderans.menimbang?.length ?? 0) > 0 ||
      (ast.konsiderans.mengingat?.length ?? 0) > 0)
      ? `<div class="konsiderans-wrap">
          ${
            ast.konsiderans.menimbang && ast.konsiderans.menimbang.length > 0
              ? `<table class="kv-table">
                  ${ast.konsiderans.menimbang
                    .map(
                      (item, idx) => `<tr>
                        <td class="kv-label">${idx === 0 ? "<strong>Menimbang</strong>" : ""}</td>
                        <td class="kv-colon">${idx === 0 ? ":" : ""}</td>
                        <td class="kv-val">
                          <table class="kv-list"><tr>
                            <td class="kv-marker">${String.fromCharCode(97 + (idx % 26))}.</td>
                            <td class="kv-body">${renderInlineHtml(item)}</td>
                          </tr></table>
                        </td>
                      </tr>`
                    )
                    .join("")}
                </table>`
              : ""
          }
          ${
            ast.konsiderans.mengingat && ast.konsiderans.mengingat.length > 0
              ? `<table class="kv-table" style="margin-top:6pt;">
                  ${ast.konsiderans.mengingat
                    .map(
                      (item, idx) => `<tr>
                        <td class="kv-label">${idx === 0 ? "<strong>Mengingat</strong>" : ""}</td>
                        <td class="kv-colon">${idx === 0 ? ":" : ""}</td>
                        <td class="kv-val">
                          <table class="kv-list"><tr>
                            <td class="kv-marker">${idx + 1}.</td>
                            <td class="kv-body">${renderInlineHtml(item)}</td>
                          </tr></table>
                        </td>
                      </tr>`
                    )
                    .join("")}
                </table>`
              : ""
          }
        </div>`
      : "";

  // Legal Basis section if explicitly provided
  const legalBasisHtml =
    ast.legalBasis && ast.legalBasis.length > 0
      ? `<div class="legal-basis-block">
          <div class="sec-h2">DASAR HUKUM RUJUKAN</div>
          <table class="kv-list">
            ${ast.legalBasis
              .map(
                (lb, idx) => `<tr>
                  <td class="kv-marker">${idx + 1}.</td>
                  <td class="kv-body"><strong>${escapeHtml(cleanText(lb.regulation))}</strong>${
                    lb.article ? ` (${escapeHtml(cleanText(lb.article))})` : ""
                  }${lb.relevance ? ` — ${renderInlineHtml(lb.relevance)}` : ""}</td>
                </tr>`
              )
              .join("")}
          </table>
        </div>`
      : "";

  // Body blocks
  const blocksHtml = (ast.blocks || []).map(renderBlockHtml).join("\n");

  // Anti-split Signature Table
  const signaturesHtml =
    uniqueSigs.length > 0
      ? `<section class="sig-section">
          ${
            ast.datePlaceLine
              ? `<div class="sig-date">${escapeHtml(cleanText(ast.datePlaceLine))}</div>`
              : ""
          }
          <table class="sig-table">
            <tr>
              ${uniqueSigs
                .map(
                  (sig) => `<td class="sig-cell">
                    <div class="sig-role">${escapeHtml(cleanText(sig.roleLabel))}</div>
                    ${
                      sig.organization
                        ? `<div class="sig-org">${escapeHtml(cleanText(sig.organization))}</div>`
                        : ""
                    }
                    <div class="sig-space">
                      ${
                        sig.showMaterai
                          ? `<div class="materai-box">Meterai<br/>Rp10.000</div>`
                          : ""
                      }
                    </div>
                    <div class="sig-name">${escapeHtml(cleanText(sig.name))}</div>
                    ${
                      sig.title
                        ? `<div class="sig-title">${escapeHtml(cleanText(sig.title))}</div>`
                        : ""
                    }
                  </td>`
                )
                .join("")}
            </tr>
          </table>
        </section>`
      : "";

  // Witnesses & Tembusan
  const witnessesHtml =
    ast.witnesses && ast.witnesses.length > 0
      ? `<div class="witness-section">
          <div class="sec-h3">SAKSI-SAKSI</div>
          <table class="sig-table">
            <tr>
              ${ast.witnesses
                .map((w, i) => {
                  const role =
                    typeof w === "string"
                      ? `Saksi ${i + 1}`
                      : cleanText(w.roleLabel || `Saksi ${i + 1}`);
                  const wName =
                    typeof w === "string" ? cleanText(w) : cleanText(w.name);
                  return `<td class="sig-cell">
                    <div class="sig-role">${escapeHtml(role)}</div>
                    <div class="sig-space"></div>
                    <div class="sig-name">${escapeHtml(wName)}</div>
                  </td>`;
                })
                .join("")}
            </tr>
          </table>
        </div>`
      : "";

  const tembusanHtml =
    ast.tembusan && ast.tembusan.length > 0
      ? `<div class="tembusan-block">
          <div class="tembusan-title">Tembusan:</div>
          <table class="kv-list">
            ${ast.tembusan
              .map(
                (t, idx) =>
                  `<tr><td class="kv-marker">${idx + 1}.</td><td class="kv-body">${escapeHtml(cleanText(t))}</td></tr>`
              )
              .join("")}
          </table>
        </div>`
      : "";

  const liabilityFooterHtml = profile.isNotarial
    ? `<div class="liability-footer">KONSEP RANCANGAN AKTA — BUKAN AKTA OTENTIK (Wajib pembacaan, penandatanganan &amp; pengesahan Notaris/PPAT sesuai UUJN No. 2 Tahun 2014).</div>`
    : `<div class="liability-footer">Draf Kerja Digital LexaNusa — Wajib melalui penelaahan akhir Advokat/Praktisi Hukum berizin sebelum digunakan secara resmi.</div>`;

  const parafFooterHtml = profile.isContract
    ? `<div class="paraf-footer">
        <span>Paraf Pihak I: [ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ]</span>
        <span>&nbsp;|&nbsp;</span>
        <span>Paraf Pihak II: [ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ]</span>
      </div>${liabilityFooterHtml}`
    : liabilityFooterHtml;

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(safeTitle)}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: ${profile.marginTopMm}mm ${profile.marginRightMm}mm ${profile.marginBottomMm}mm ${profile.marginLeftMm}mm;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #111111;
      font-family: ${profile.fontStack};
      font-size: ${profile.fontSizePt}pt;
      line-height: ${profile.lineHeight};
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .doc-root {
      width: 100%;
    }
    /* Cover Page */
    .cover-page {
      page-break-after: always;
      min-height: 235mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      text-align: center;
      padding: 10mm 6mm;
    }
    .cover-top-rule {
      border-top: 3pt solid #0B2545;
      border-bottom: 0.75pt solid #0B2545;
      height: 4pt;
    }
    .cover-bottom-rule {
      border-top: 0.75pt solid #0B2545;
      border-bottom: 3pt solid #0B2545;
      height: 4pt;
    }
    .cover-org {
      margin-top: 8mm;
      font-size: 13pt;
      font-weight: 700;
      letter-spacing: 0.8pt;
      text-transform: uppercase;
      color: #0B2545;
    }
    .cover-suborg {
      font-size: 10.5pt;
      color: #334155;
      margin-top: 2pt;
    }
    .cover-center {
      margin: 18mm 0;
    }
    .cover-title {
      font-size: 17pt;
      font-weight: 700;
      line-height: 1.35;
      letter-spacing: 0.4pt;
      color: #0B2545;
    }
    .cover-subtitle {
      margin-top: 6pt;
      font-size: 12pt;
      font-weight: 600;
      color: #1E293B;
    }
    .cover-number {
      margin-top: 8pt;
      font-size: 11pt;
      font-weight: 600;
      color: #334155;
    }
    .cover-meta-box {
      margin: 14mm auto 0;
      max-width: 140mm;
      border: 0.75pt solid #334155;
      padding: 6mm 8mm;
      text-align: left;
      background: #F8FAFC;
    }
    .cover-footer {
      margin-bottom: 6mm;
      font-size: 11pt;
      font-weight: 700;
      color: #0B2545;
    }
    .cover-footer-org {
      text-transform: uppercase;
      margin-bottom: 2pt;
    }
    /* TOC Page */
    .toc-page {
      page-break-after: always;
    }
    .toc-title {
      text-align: center;
      font-size: 13pt;
      font-weight: 700;
      margin-bottom: 10pt;
      letter-spacing: 0.6pt;
    }
    .toc-row {
      display: flex;
      align-items: baseline;
      margin: 4pt 0;
    }
    .toc-lvl-1 { font-weight: 700; margin-top: 7pt; }
    .toc-lvl-2 { padding-left: 16pt; font-weight: 400; }
    .toc-dots {
      flex: 1;
      border-bottom: 0.75pt dotted #64748B;
      margin: 0 6pt;
    }
    /* Kop Surat */
    .kop-surat {
      text-align: center;
      margin-bottom: 12pt;
    }
    .kop-org {
      font-size: 13.5pt;
      font-weight: 700;
      letter-spacing: 0.5pt;
    }
    .kop-sub {
      font-size: 11pt;
      font-weight: 600;
      margin-top: 1pt;
    }
    .kop-addr {
      font-size: 9.5pt;
      color: #334155;
      margin-top: 2pt;
    }
    .kop-double-rule {
      margin-top: 6pt;
      border-top: 2.25pt solid #000000;
      border-bottom: 0.75pt solid #000000;
      height: 3pt;
    }
    /* Main Header Title */
    .doc-header {
      text-align: center;
      margin-bottom: 12pt;
    }
    .doc-title {
      font-size: 13pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.3pt;
    }
    .doc-subtitle {
      font-size: 11pt;
      font-weight: 600;
      margin-top: 2pt;
    }
    .doc-number {
      font-size: 11pt;
      margin-top: 2pt;
    }
    /* Headings & Paragraphs */
    .pasal-heading {
      text-align: center;
      margin: 12pt 0 6pt;
      break-after: avoid;
      page-break-after: avoid;
    }
    .pasal-num {
      font-weight: 700;
      text-transform: uppercase;
    }
    .pasal-title {
      font-weight: 700;
      text-transform: uppercase;
    }
    .sec-h1 {
      font-weight: 700;
      font-size: 12pt;
      margin: 12pt 0 5pt;
      text-transform: uppercase;
      break-after: avoid;
      page-break-after: avoid;
    }
    .sec-h2 {
      font-weight: 700;
      font-size: 11.5pt;
      margin: 9pt 0 4pt;
      break-after: avoid;
      page-break-after: avoid;
    }
    .sec-h3 {
      font-weight: 700;
      font-size: 11pt;
      margin: 7pt 0 3pt;
      break-after: avoid;
      page-break-after: avoid;
    }
    .legal-p {
      margin: 0 0 6pt;
      hyphens: auto;
    }
    .align-justify { text-align: justify; }
    .align-left { text-align: left; }
    .align-center { text-align: center; }
    .para-indent { text-indent: 12mm; }
    /* Borderless Key-Value & List Tables (Zero Misalignment) */
    .kv-table {
      width: 100%;
      border-collapse: collapse;
      margin: 0 0 6pt;
    }
    .kv-table td {
      vertical-align: top;
      padding: 1.5pt 2pt;
      border: none;
    }
    .kv-label { width: 32%; }
    .kv-colon { width: 3%; text-align: center; }
    .kv-val { width: 65%; text-align: justify; }
    .kv-list {
      width: 100%;
      border-collapse: collapse;
      margin: 0 0 5pt;
    }
    .kv-list td {
      vertical-align: top;
      padding: 1.5pt 2pt;
      border: none;
    }
    .kv-marker { width: 24pt; white-space: nowrap; }
    .kv-body { text-align: justify; }
    .sub-list { margin-top: 3pt; margin-bottom: 0; }
    .meta-block { margin-bottom: 10pt; }
    .party-card { margin-bottom: 4pt; }
    .party-cap { margin-top: 2pt; font-style: italic; }
    /* Formal Data Tables */
    .data-table-wrap { margin: 8pt 0 10pt; }
    .table-caption {
      font-weight: 700;
      font-size: 10.5pt;
      margin-bottom: 4pt;
    }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10.5pt;
    }
    .data-table thead { display: table-header-group; }
    .data-table tr { break-inside: avoid; page-break-inside: avoid; }
    .data-table th, .data-table td {
      border: 0.75pt solid #1E293B;
      padding: 4.5pt 6pt;
      vertical-align: top;
      text-align: left;
    }
    .data-table th {
      background: #F1F5F9;
      font-weight: 700;
      color: #0B2545;
    }
    /* Callout */
    .callout-box {
      margin: 8pt 0;
      padding: 6pt 9pt;
      border-left: 2.5pt solid #0B2545;
      background: #F8FAFC;
      break-inside: avoid;
    }
    .callout-title { font-weight: 700; margin-bottom: 2pt; }
    .section-hr { border: none; border-top: 0.75pt solid #94A3B8; margin: 10pt 0; }
    .page-break { page-break-before: always; break-before: page; }
    /* Signatures (Anti-Split) */
    .sig-section, .witness-section {
      margin-top: 14pt;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .sig-date {
      text-align: right;
      margin-bottom: 8pt;
    }
    .sig-table {
      width: 100%;
      border-collapse: collapse;
    }
    .sig-cell {
      vertical-align: top;
      text-align: center;
      padding: 4pt 8pt;
      width: ${uniqueSigs.length > 0 ? Math.floor(100 / Math.min(3, uniqueSigs.length)) : 50}%;
    }
    .sig-role { font-weight: 700; }
    .sig-org { font-size: 10.5pt; color: #334155; }
    .sig-space {
      height: 22mm;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .materai-box {
      border: 0.75pt dashed #64748B;
      padding: 3pt 6pt;
      font-size: 8.5pt;
      color: #475569;
      line-height: 1.25;
    }
    .sig-name {
      font-weight: 700;
      text-decoration: underline;
    }
    .sig-title { font-size: 10.5pt; color: #334155; }
    .tembusan-block {
      margin-top: 14pt;
      font-size: 10.5pt;
      break-inside: avoid;
    }
    .tembusan-title { font-weight: 700; margin-bottom: 3pt; }
    .paraf-footer {
      margin-top: 14pt;
      padding-top: 5pt;
      border-top: 0.5pt solid #CBD5E1;
      text-align: right;
      font-size: 8.5pt;
      color: #475569;
    }
    .liability-footer {
      margin-top: 8pt;
      padding-top: 4pt;
      border-top: 0.5pt dotted #CBD5E1;
      text-align: center;
      font-size: 7.5pt;
      font-style: italic;
      color: #64748B;
    }
  </style>
</head>
<body>
  <div class="doc-root">
    ${coverHtml}
    ${tocHtml}
    ${kopHtml}
    ${
      !showCover
        ? `<div class="doc-header">
            <div class="doc-title">${escapeHtml(safeTitle)}</div>
            ${ast.subtitle ? `<div class="doc-subtitle">${escapeHtml(cleanText(ast.subtitle))}</div>` : ""}
            ${ast.documentNumber ? `<div class="doc-number">${escapeHtml(cleanText(ast.documentNumber))}</div>` : ""}
          </div>`
        : ""
    }
    ${metaHtml}
    ${konsideransHtml}
    ${legalBasisHtml}
    ${blocksHtml}
    ${signaturesHtml}
    ${witnessesHtml}
    ${tembusanHtml}
    ${parafFooterHtml}
  </div>
</body>
</html>`;
}
