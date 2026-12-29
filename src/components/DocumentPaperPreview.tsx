"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  Loader2,
  PenLine,
  Printer,
  ShieldCheck,
  Users,
} from "lucide-react";
import { buildCitationScorecard } from "@/lib/citation-scorecard";
import { PaperStackFrame } from "@/components/motion/PaperStackFrame";
import { SlidingPillTabs } from "@/components/motion/SlidingPillTabs";
import { QuickFillPanel } from "@/components/QuickFillPanel";
import { getLayoutProfileMeta } from "@/lib/document-blueprints";
import {
  documentASTToPlainText,
  plainTextToDocumentAST,
  sanitizeLegalText,
} from "@/lib/document-normalizer";
import { parseInlineSegments } from "@/lib/inline-markdown";
import { exportLegalDocx } from "@/lib/export-docx";
import { exportLegalPdf } from "@/lib/export-pdf";
import { exportVectorPrintPdf } from "@/lib/print-pdf-bridge";
import { isEmbeddedInAppBrowser } from "@/lib/safe-download";
import {
  DOCUMENT_STYLE_PRESETS,
  type DocumentBlock,
  type DocumentStylePreset,
  type LegalDocumentAST,
} from "@/types/document-ast";

interface DocumentPaperPreviewProps {
  ast: LegalDocumentAST;
  onChangeAst: (next: LegalDocumentAST) => void;
  onExportLogged?: (format: "DOCX" | "PDF", title: string) => void;
  allowManualEdit?: boolean;
  artifactMode?: boolean;
  hideExportToolbar?: boolean;
}

function renderInlineRich(raw: string): React.ReactNode {
  const segments = parseInlineSegments(raw);
  return segments.map((seg, idx) => {
    if (seg.bold && seg.italic) {
      return (
        <strong key={idx} className="font-semibold italic text-[#111827]">
          {seg.text}
        </strong>
      );
    }
    if (seg.bold) {
      return (
        <strong key={idx} className="font-semibold text-[#111827]">
          {seg.text}
        </strong>
      );
    }
    if (seg.italic) {
      return (
        <em key={idx} className="italic">
          {seg.text}
        </em>
      );
    }
    return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
  });
}

function getMarker(
  style: "arabic" | "parens_arabic" | "alpha_lower" | "roman_lower" | "bullet",
  idx: number,
  explicit?: string
): string {
  if (explicit) return explicit;
  if (style === "parens_arabic") return `(${idx + 1})`;
  if (style === "alpha_lower") return `${String.fromCharCode(97 + (idx % 26))}.`;
  if (style === "roman_lower") {
    const romans = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii"];
    return `${romans[idx] ?? String(idx + 1)}.`;
  }
  if (style === "bullet") return "•";
  return `${idx + 1}.`;
}

export function DocumentPaperPreview({
  ast,
  onChangeAst,
  onExportLogged,
  allowManualEdit = true,
  artifactMode = false,
  hideExportToolbar = false,
}: DocumentPaperPreviewProps) {
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [manualBuffer, setManualBuffer] = useState("");
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [quickFillOpen, setQuickFillOpen] = useState(false);
  const [citationGateOpen, setCitationGateOpen] = useState(false);
  const [teamFilledNotice, setTeamFilledNotice] = useState(false);
  const inAppBrowser = isEmbeddedInAppBrowser();

  const citationScorecard = React.useMemo(
    () => buildCitationScorecard(documentASTToPlainText(ast)),
    [ast]
  );

  const handleApplyTeamProfile = () => {
    try {
      const rawTeam = window.localStorage.getItem("lexanusa_team_roster_v1");
      const activePicId = window.localStorage.getItem("lexanusa_active_pic_v1");
      if (!rawTeam) return;
      const list = JSON.parse(rawTeam) as Array<{
        id: string;
        name: string;
        role: string;
      }>;
      if (!Array.isArray(list) || list.length === 0) return;
      const pic = list.find((m) => m.id === activePicId) ?? list[0];
      const nextSigs =
        ast.signatures.length > 0
          ? ast.signatures.map((s, idx) =>
              idx === 0 ? { ...s, name: pic.name, title: pic.role } : s
            )
          : [
              {
                roleLabel: "PENANDATANGAN",
                name: pic.name,
                title: pic.role,
              },
            ];
      onChangeAst({ ...ast, signatures: nextSigs });
      setTeamFilledNotice(true);
      setTimeout(() => setTeamFilledNotice(false), 2500);
    } catch {
      // ignore storage errors
    }
  };

  const isModern = ast.stylePreset === "korporat_modern";
  const isDinas = ast.stylePreset === "naskah_dinas";
  const fontClass = isModern ? "font-sans" : "font-legal-serif";

  const handleStyleChange = (preset: DocumentStylePreset) => {
    onChangeAst({ ...ast, stylePreset: preset });
  };

  const handleExportDocx = async () => {
    setIsExportingDocx(true);
    setExportError(null);
    setExportSuccess(null);
    try {
      await exportLegalDocx(ast, ast.title);
      onExportLogged?.("DOCX", ast.title);
      setExportSuccess("Berkas Word (.docx) siap diunduh.");
      setTimeout(() => setExportSuccess(null), 5000);
    } catch (err) {
      console.error("[LexaNusa Export DOCX]", err);
      setExportError(
        "Berkas Word belum dapat diunduh. Silakan coba kembali atau gunakan tombol Cetak Resmi / Simpan sebagai PDF."
      );
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    setExportError(null);
    setExportSuccess(null);
    try {
      await exportLegalPdf(ast, ast.title);
      onExportLogged?.("PDF", ast.title);
      setExportSuccess("Berkas PDF (.pdf) siap diunduh.");
      setTimeout(() => setExportSuccess(null), 5000);
    } catch (err) {
      console.error("[LexaNusa Export PDF]", err);
      setExportError(
        "Berkas PDF belum dapat diunduh. Silakan coba kembali atau gunakan tombol Cetak Resmi / Simpan sebagai PDF."
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleCopyPlain = async () => {
    try {
      await navigator.clipboard.writeText(documentASTToPlainText(ast));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleToggleManualEdit = () => {
    if (!manualMode) {
      setManualBuffer(documentASTToPlainText(ast));
      setManualMode(true);
    } else {
      const rebuilt = plainTextToDocumentAST(manualBuffer, {
        title: ast.title,
        category: ast.category,
        stylePreset: ast.stylePreset,
      });
      onChangeAst({
        ...rebuilt,
        institutionHeader: ast.institutionHeader,
        metadataTable: ast.metadataTable,
        signatures: ast.signatures,
        witnesses: ast.witnesses,
        closingText: ast.closingText,
        signaturePlaceDate: ast.signaturePlaceDate,
        appendices: ast.appendices,
        citationSummary: ast.citationSummary,
      });
      setManualMode(false);
    }
  };

  const renderBlocks = (blocks: DocumentBlock[]) =>
    blocks.map((block, bIdx) => {
      switch (block.type) {
        case "heading_pasal":
          return (
            <div
              key={bIdx}
              className={`print-keep-next mt-6 mb-2.5 ${
                isModern ? "text-left" : "text-center"
              }`}
            >
              <p className="text-[13.5px] font-bold tracking-wide text-[#111827] uppercase">
                {sanitizeLegalText(block.numberLabel)}
              </p>
              {block.title && (
                <p className="text-[13.5px] font-bold tracking-wide text-[#111827] uppercase">
                  {sanitizeLegalText(block.title)}
                </p>
              )}
            </div>
          );

        case "heading_section": {
          const lvl = block.level ?? 2;
          return (
            <h3
              key={bIdx}
              className={`print-keep-next mt-5 mb-2 font-bold text-[#111827] ${
                lvl === 1
                  ? `text-[14px] ${
                      isModern ? "border-b border-[#E5E5E3] pb-1" : ""
                    }`
                  : "text-[13.5px]"
              }`}
            >
              {sanitizeLegalText(block.text)}
            </h3>
          );
        }

        case "paragraph":
          return (
            <p
              key={bIdx}
              className={`mb-3 text-[13.5px] leading-[1.6] text-[#18181B] ${
                block.align === "center"
                  ? "text-center"
                  : block.align === "left"
                    ? "text-left"
                    : "text-justify"
              } ${block.indent ? "indent-8" : ""}`}
            >
              {block.boldLead && (
                <strong className="font-semibold text-[#111827]">
                  {sanitizeLegalText(block.boldLead)}{" "}
                </strong>
              )}
              {renderInlineRich(block.text)}
            </p>
          );

        case "parties_block":
          return (
            <div key={bIdx} className="mb-4 space-y-2.5">
              {block.parties.map((party, pIdx) => (
                <div
                  key={pIdx}
                  className="grid grid-cols-[24px_1fr] gap-2 text-[13.5px] leading-[1.6] text-[#18181B]"
                >
                  <span className="font-semibold">{pIdx + 1}.</span>
                  <p className="text-justify">
                    <strong className="font-semibold text-[#111827]">
                      {sanitizeLegalText(party.name)}
                    </strong>
                    , {sanitizeLegalText(party.details)}.{" "}
                    {sanitizeLegalText(party.capacity)} (untuk selanjutnya
                    disebut sebagai{" "}
                    <strong className="font-semibold text-[#111827]">
                      &ldquo;{sanitizeLegalText(party.role)}&rdquo;
                    </strong>
                    ).
                  </p>
                </div>
              ))}
            </div>
          );

        case "definition_list":
          return (
            <div key={bIdx} className="mb-4 space-y-2">
              {block.items.map((item, dIdx) => (
                <div
                  key={dIdx}
                  className="grid grid-cols-[24px_1fr] gap-2 text-[13.5px] leading-[1.6] text-[#18181B]"
                >
                  <span>{dIdx + 1}.</span>
                  <p className="text-justify">
                    <strong className="font-semibold text-[#111827]">
                      &ldquo;{sanitizeLegalText(item.term)}&rdquo;
                    </strong>{" "}
                    berarti {sanitizeLegalText(item.definition)}
                  </p>
                </div>
              ))}
            </div>
          );

        case "numbered_list":
          return (
            <div key={bIdx} className="mb-3.5 space-y-2">
              {block.items.map((item, iIdx) => (
                <div key={iIdx} className="space-y-1.5">
                  <div className="grid grid-cols-[28px_1fr] gap-2 text-[13.5px] leading-[1.6] text-[#18181B]">
                    <span
                      className={
                        block.style === "parens_arabic" ? "font-semibold" : ""
                      }
                    >
                      {getMarker(block.style, iIdx, item.label)}
                    </span>
                    <p className="text-justify">{renderInlineRich(item.text)}</p>
                  </div>
                  {item.subItems && item.subItems.length > 0 && (
                    <div className="ml-8 space-y-1">
                      {item.subItems.map((sub, sIdx) => (
                        <div
                          key={sIdx}
                          className="grid grid-cols-[22px_1fr] gap-1.5 text-[13px] leading-[1.55] text-[#18181B]"
                        >
                          <span>{String.fromCharCode(97 + (sIdx % 26))}.</span>
                          <p className="text-justify">
                            {renderInlineRich(sub)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          );

        case "table":
          return (
            <div key={bIdx} className="my-4 overflow-x-auto">
              {block.caption && (
                <p className="print-keep-next mb-1.5 text-xs font-semibold text-[#111827]">
                  {sanitizeLegalText(block.caption)}
                </p>
              )}
              <table className="w-full border-collapse border border-[#D4D4D0] text-left text-[12.5px]">
                {block.headers.length > 0 && (
                  <thead>
                    <tr className="bg-[#F3F3F1]">
                      {block.headers.map((h, hIdx) => (
                        <th
                          key={hIdx}
                          className="border border-[#D4D4D0] px-3 py-2 font-semibold text-[#111827]"
                          style={
                            block.columnWidthsPercent?.[hIdx]
                              ? { width: `${block.columnWidthsPercent[hIdx]}%` }
                              : undefined
                          }
                        >
                          {sanitizeLegalText(h)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {block.rows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className={
                        isModern && rIdx % 2 === 1 ? "bg-[#FAFAFA]" : "bg-white"
                      }
                    >
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className="border border-[#D4D4D0] px-3 py-2 align-top leading-relaxed text-[#18181B]"
                        >
                          {sanitizeLegalText(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );

        case "callout":
          return (
            <div
              key={bIdx}
              className={`print-avoid-break my-4 rounded-r-md border border-l-4 px-4 py-3 text-[13px] leading-relaxed ${
                block.tone === "risk"
                  ? "border-[#FECACA] border-l-[#991B1B] bg-[#FEF2F2] text-[#7F1D1D]"
                  : "border-[#E5E5E3] border-l-[#111827] bg-[#F8F8F7] text-[#18181B]"
              }`}
            >
              {block.title && (
                <p className="mb-1 text-xs font-bold uppercase tracking-wide">
                  {sanitizeLegalText(block.title)}
                </p>
              )}
              <p className="text-justify">{sanitizeLegalText(block.text)}</p>
            </div>
          );

        case "diktum":
          return (
            <div
              key={bIdx}
              className="mb-3 grid grid-cols-[92px_12px_1fr] gap-1 text-[13.5px] leading-[1.6] text-[#18181B]"
            >
              <span className="font-bold text-[#0B2545] uppercase">
                {sanitizeLegalText(block.label)}
              </span>
              <span className="font-bold text-[#0B2545]">:</span>
              <p className="text-justify">{sanitizeLegalText(block.text)}</p>
            </div>
          );

        case "divider":
          return <hr key={bIdx} className="my-4 border-[#D4D4D0]" />;

        case "page_break":
          return (
            <div
              key={bIdx}
              className="print-page-break my-6 border-t-2 border-dashed border-[#D4D4D0] pt-2 text-center text-[10px] uppercase tracking-wider text-[#71717A] print:border-none"
            >
              <span className="no-print">Batas Halaman</span>
            </div>
          );

        default:
          return null;
      }
    });

  const missingCount = ast.missingPlaceholders?.length ?? 0;

  return (
    <div
      className={
        artifactMode
          ? "flex min-h-0 flex-1 flex-col overflow-hidden"
          : "space-y-3"
      }
    >
      {/* Top Controls Bar (Non-Printable) */}
      {hideExportToolbar ? null : artifactMode ? (
        <div className="no-print flex h-12 shrink-0 items-center justify-between gap-2 border-b border-[#DCE4EF] bg-white px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span
              title={sanitizeLegalText(ast.title)}
              className="truncate text-xs font-semibold text-[#0B2545]"
            >
              {sanitizeLegalText(ast.title)}
            </span>
            <span className="hidden shrink-0 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#047857] sm:inline-block">
              Siap Diunduh
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {missingCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setQuickFillOpen((v) => !v);
                  setCustomizeOpen(false);
                }}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                  quickFillOpen
                    ? "border-[#B45309] bg-[#FEF3C7] text-[#92400E]"
                    : "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] hover:border-[#B45309]"
                }`}
              >
                <PenLine className="h-3 w-3" strokeWidth={1.8} />
                Isi Cepat ({missingCount})
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setCitationGateOpen((v) => !v);
                setCustomizeOpen(false);
                setQuickFillOpen(false);
              }}
              title="Verifikasi Status Dasar Hukum & Anti-Halusinasi"
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                citationGateOpen
                  ? "border-[#047857] bg-[#ECFDF5] text-[#047857]"
                  : citationScorecard.perluPenyesuaianCount > 0
                    ? "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] hover:border-[#D97706]"
                    : "border-[#DCE4EF] bg-white text-[#0B2545] hover:border-[#047857]"
              }`}
            >
              <ShieldCheck className="h-3 w-3" strokeWidth={1.8} />
              <span className="hidden 2xl:inline">Dasar Hukum</span>
              <span>({citationScorecard.total})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCustomizeOpen((v) => !v);
                setQuickFillOpen(false);
                setCitationGateOpen(false);
              }}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                customizeOpen
                  ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                  : "border-[#DCE4EF] bg-white text-[#0B2545] hover:border-[#1D4ED8]"
              }`}
            >
              <Building2 className="h-3 w-3" strokeWidth={1.75} />
              <span className="hidden xl:inline">Kop &amp; Gaya</span>
            </button>
            {allowManualEdit && (
              <button
                type="button"
                onClick={handleToggleManualEdit}
                title={manualMode ? "Simpan ke Pratinjau A4" : "Edit Teks Manual"}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                  manualMode
                    ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                    : "border-[#DCE4EF] bg-white text-[#0B2545] hover:border-[#1D4ED8]"
                }`}
              >
                {manualMode ? (
                  <Eye className="h-3 w-3" strokeWidth={1.75} />
                ) : (
                  <PenLine className="h-3 w-3" strokeWidth={1.75} />
                )}
                <span className="hidden sm:inline">
                  {manualMode ? "Pratinjau" : "Edit"}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyPlain}
              title="Salin Teks"
              className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EF] bg-white px-2 py-1 text-[11px] font-medium text-[#0B2545] hover:border-[#1D4ED8]"
            >
              {copied ? (
                <Check className="h-3 w-3 text-[#047857]" strokeWidth={2} />
              ) : (
                <Copy className="h-3 w-3" strokeWidth={1.75} />
              )}
              <span className="hidden xl:inline">
                {copied ? "Tersalin" : "Salin"}
              </span>
            </button>
            <button
              type="button"
              disabled={isExportingDocx}
              onClick={handleExportDocx}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EF] bg-white px-2 py-1 text-[11px] font-semibold text-[#0B2545] hover:border-[#1D4ED8] disabled:opacity-50"
            >
              {isExportingDocx ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Download className="h-3 w-3" strokeWidth={1.8} />
              )}
              Word
            </button>
            <button
              type="button"
              onClick={() => exportVectorPrintPdf(ast)}
              title="Cetak atau Simpan PDF Vektor Resmi (Kementerian / Law Firm / UUJN)"
              className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EF] bg-white px-2 py-1 text-[11px] font-semibold text-[#0B2545] hover:border-[#1D4ED8]"
            >
              <Printer className="h-3 w-3" strokeWidth={1.8} />
              <span className="hidden xl:inline">Cetak Vektor</span>
            </button>
            <button
              type="button"
              disabled={isExportingPdf}
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {isExportingPdf ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Download className="h-3 w-3" strokeWidth={1.8} />
              )}
              PDF
            </button>
          </div>
        </div>
      ) : (
        <div className="no-print flex flex-col gap-3 rounded-xl border border-[#E5E5E3] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
          {/* 3 Visual Document Template Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-[#71717A]">
              Gaya Template:
            </span>
            <SlidingPillTabs
              layoutId="doc-style-preset-pill"
              value={ast.stylePreset}
              onChange={(val) => handleStyleChange(val)}
              options={DOCUMENT_STYLE_PRESETS.map((p) => ({
                id: p.id,
                label: p.label,
              }))}
            />
          </div>

          {/* Export & Print Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCustomizeOpen((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                customizeOpen
                  ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                  : "border-[#E5E5E3] bg-white text-[#18181B] hover:border-[#111827]"
              }`}
            >
              <Building2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              Kop &amp; Penandatangan
            </button>
            {allowManualEdit && (
              <button
                type="button"
                onClick={handleToggleManualEdit}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5E3] bg-white px-2.5 py-1.5 text-xs font-medium text-[#18181B] hover:border-[#111827]"
              >
                {manualMode ? (
                  <>
                    <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Simpan ke Pratinjau A4
                  </>
                ) : (
                  <>
                    <PenLine className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Edit Teks
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyPlain}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5E3] bg-white px-2.5 py-1.5 text-xs font-medium text-[#18181B] hover:border-[#111827]"
            >
              {copied ? (
                <Check
                  className="h-3.5 w-3.5 text-[#065F46]"
                  strokeWidth={2}
                />
              ) : (
                <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              {copied ? "Tersalin" : "Salin Teks"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5E3] bg-white px-2.5 py-1.5 text-xs font-medium text-[#18181B] hover:border-[#111827]"
            >
              <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
              Cetak Resmi
            </button>
            <button
              type="button"
              disabled={isExportingDocx}
              onClick={handleExportDocx}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B2545] hover:border-[#1D4ED8] disabled:opacity-50"
            >
              {isExportingDocx ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
              ) : (
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              {isExportingDocx ? "Menyiapkan Word..." : "Word (.docx)"}
            </button>
            <button
              type="button"
              disabled={isExportingPdf}
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {isExportingPdf ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
              ) : (
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              {isExportingPdf ? "Menyiapkan PDF..." : "PDF (.pdf)"}
            </button>
          </div>
        </div>
      )}

      {/* Collapsible Citation Verification & Anti-Hallucination Scorecard Drawer */}
      {citationGateOpen && (
        <div className="no-print shrink-0 space-y-2.5 border-b border-[#A7F3D0] bg-[#F8FAFC] px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="h-4 w-4 text-[#047857]"
                strokeWidth={1.8}
              />
              <span className="text-xs font-bold text-[#0B2545]">
                Verifikasi Dasar Hukum &amp; Gerbang Anti-Halusinasi
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
              <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[#047857]">
                {citationScorecard.aktifCount} Aktif / Terverifikasi
              </span>
              <span className="rounded-full bg-[#FFFBEB] px-2 py-0.5 text-[#B45309]">
                {citationScorecard.perluPenyesuaianCount} Perlu Penyesuaian
              </span>
              <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[#475569]">
                {citationScorecard.verifikasiManualCount} Wajib Verifikasi Manual
              </span>
            </div>
          </div>

          {citationScorecard.items.length === 0 ? (
            <p className="text-[11px] text-[#64748B]">
              Belum terdeteksi rujukan nomor undang-undang atau putusan spesifik
              pada naskah ini.
            </p>
          ) : (
            <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
              {citationScorecard.items.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-lg border p-2.5 text-[11px] ${
                    item.status === "aktif"
                      ? "border-[#A7F3D0] bg-[#ECFDF5]/60"
                      : item.status === "perlu_penyesuaian"
                        ? "border-[#FDE68A] bg-[#FFFBEB]"
                        : "border-[#DCE4EF] bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-[#0B2545]">
                      {item.citationText}
                    </span>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                        item.status === "aktif"
                          ? "bg-[#047857] text-white"
                          : item.status === "perlu_penyesuaian"
                            ? "bg-[#B45309] text-white"
                            : "bg-[#475569] text-white"
                      }`}
                    >
                      {item.status === "aktif" ? (
                        <CheckCircle2 className="h-2.5 w-2.5" />
                      ) : item.status === "perlu_penyesuaian" ? (
                        <AlertTriangle className="h-2.5 w-2.5" />
                      ) : (
                        <BookOpen className="h-2.5 w-2.5" />
                      )}
                      {item.badgeLabel}
                    </span>
                  </div>
                  <p className="mt-1 leading-snug text-[#475569]">{item.note}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Collapsible Slide-Down Drawer for QuickFill in Artifact Mode */}
      {artifactMode && quickFillOpen && (
        <div className="no-print shrink-0 border-b border-[#FDE68A] bg-[#FFFBEB] px-4 py-3">
          <QuickFillPanel ast={ast} onChangeAst={onChangeAst} />
        </div>
      )}

      {/* Optional Kop Surat, Style Preset & Signer Customizer Drawer */}
      {customizeOpen && (
        <div
          className={`no-print space-y-3 border-[#BFDBFE] bg-[#EFF6FF]/75 p-4 ${
            artifactMode
              ? "shrink-0 border-b"
              : "rounded-xl border"
          }`}
        >
          {artifactMode && (
            <div className="flex flex-wrap items-center gap-2 border-b border-[#BFDBFE] pb-2.5">
              <span className="text-[11px] font-semibold text-[#0B2545]">
                Gaya Template:
              </span>
              <SlidingPillTabs
                layoutId="doc-style-preset-artifact"
                value={ast.stylePreset}
                onChange={(val) => handleStyleChange(val)}
                options={DOCUMENT_STYLE_PRESETS.map((p) => ({
                  id: p.id,
                  label: p.label,
                }))}
              />
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#0B2545]">
              Sesuaikan Kop Surat &amp; Penandatangan (Langsung Tampil di PDF &amp; Word)
            </p>
            <button
              type="button"
              onClick={handleApplyTeamProfile}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE]"
            >
              <Users className="h-3.5 w-3.5" strokeWidth={1.8} />
              {teamFilledNotice ? "Diisi dari Profil Tim" : "Isi dari Profil Tim"}
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <input
              type="text"
              value={ast.institutionHeader?.orgName ?? ""}
              onChange={(e) =>
                onChangeAst({
                  ...ast,
                  institutionHeader: {
                    ...ast.institutionHeader,
                    orgName: e.target.value,
                  },
                })
              }
              placeholder="Nama Instansi / Kantor Hukum / PT (Kop Surat)"
              className="rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs text-[#0B2545]"
            />
            <input
              type="text"
              value={ast.institutionHeader?.subLine ?? ""}
              onChange={(e) =>
                onChangeAst({
                  ...ast,
                  institutionHeader: {
                    orgName: ast.institutionHeader?.orgName ?? "",
                    ...ast.institutionHeader,
                    subLine: e.target.value,
                  },
                })
              }
              placeholder="Subjudul / Divisi / Wilayah Kerja"
              className="rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs text-[#0B2545]"
            />
            <input
              type="text"
              value={ast.institutionHeader?.addressLine ?? ""}
              onChange={(e) =>
                onChangeAst({
                  ...ast,
                  institutionHeader: {
                    orgName: ast.institutionHeader?.orgName ?? "",
                    ...ast.institutionHeader,
                    addressLine: e.target.value,
                  },
                })
              }
              placeholder="Alamat & Kontak Kop Surat"
              className="rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs text-[#0B2545]"
            />
          </div>
          {ast.signatures.length > 0 && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {ast.signatures.slice(0, 2).map((sig, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-2 gap-2 rounded-lg border border-[#DCE4EF] bg-white p-2.5"
                >
                  <input
                    type="text"
                    value={sig.name}
                    onChange={(e) => {
                      const next = ast.signatures.map((s, sIdx) =>
                        sIdx === idx ? { ...s, name: e.target.value } : s
                      );
                      onChangeAst({ ...ast, signatures: next });
                    }}
                    placeholder={`Nama ${sig.roleLabel}`}
                    className="rounded border border-[#DCE4EF] px-2 py-1 text-xs text-[#0B2545]"
                  />
                  <input
                    type="text"
                    value={sig.title}
                    onChange={(e) => {
                      const next = ast.signatures.map((s, sIdx) =>
                        sIdx === idx ? { ...s, title: e.target.value } : s
                      );
                      onChangeAst({ ...ast, signatures: next });
                    }}
                    placeholder="Jabatan Penandatangan"
                    className="rounded border border-[#DCE4EF] px-2 py-1 text-xs text-[#0B2545]"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Inline Export Feedback & Mobile WebView Guidance */}
      {exportError && (
        <div
          role="alert"
          className="no-print rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-4 py-2.5 text-xs text-[#BE123C]"
        >
          {exportError}
        </div>
      )}
      {exportSuccess && (
        <div className="no-print rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2 text-xs font-medium text-[#047857]">
          {exportSuccess}
          {inAppBrowser && (
            <span className="ml-1 font-normal text-[#065F46]">
              Jika unduhan tertahan di aplikasi chat, buka halaman ini di Chrome
              atau Safari.
            </span>
          )}
        </div>
      )}

      {/* Non-Artifact Mode: Inline QuickFill & Next-Steps above A4 */}
      {!artifactMode && (
        <>
          <QuickFillPanel ast={ast} onChangeAst={onChangeAst} />
          <div className="no-print rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] px-4 py-3 text-xs">
            <p className="font-semibold text-[#0B2545]">
              Langkah Praktis Selanjutnya —{" "}
              <span className="text-[#1D4ED8]">
                {getLayoutProfileMeta(ast.documentLayout).shortBadge}
              </span>
            </p>
            <ul className="mt-1.5 space-y-1 text-[11.5px] leading-relaxed text-[#475569]">
              {getLayoutProfileMeta(ast.documentLayout).nextSteps.map(
                (tip, i) => (
                  <li key={i}>• {tip}</li>
                )
              )}
            </ul>
          </div>
        </>
      )}

      {/* Manual Text Edit Mode OR Independent Scrollable A4 Paper Desk */}
      {manualMode ? (
        <div
          className={
            artifactMode
              ? "flex-1 overflow-y-auto bg-[#EEF2F7] p-4"
              : "rounded-xl border border-[#E5E5E3] bg-white p-4"
          }
        >
          <div className="mx-auto max-w-[780px] rounded-xl border border-[#DCE4EF] bg-white p-4">
            <p className="mb-2 text-xs text-[#52525B]">
              Sunting teks secara manual di bawah ini, lalu klik{" "}
              <strong>Pratinjau</strong> untuk memperbarui tampilan cetak dan
              ekspor Word/PDF.
            </p>
            <textarea
              rows={22}
              value={manualBuffer}
              onChange={(e) => setManualBuffer(e.target.value)}
              className="w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-4 font-legal-serif text-sm leading-relaxed text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      ) : (
        <div
          className={`print-paper-desk ${
            artifactMode
              ? "min-h-0 flex-1 overflow-y-auto bg-[#EEF2F7] p-2.5 sm:p-4 lg:p-6"
              : "rounded-xl border border-[#E5E5E3] bg-[#ECECE9] p-2.5 sm:p-8"
          }`}
        >
          <div className="no-print mb-2 flex items-center justify-center md:hidden">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1 text-[11px] font-semibold text-[#1D4ED8]">
              Pratinjau Ramah HP · Hasil PDF/Word Tetap A4 Resmi 100%
            </span>
          </div>
          <div className={artifactMode ? "mx-auto max-w-[780px] space-y-4" : ""}>
          <PaperStackFrame>
            <article
              className={`break-words bg-white px-4 py-6 text-[#18181B] sm:px-10 sm:py-10 md:px-14 md:py-14 ${fontClass}`}
            >
            {/* Optional Kop Surat */}
            {ast.institutionHeader?.orgName && (
              <div
                className={`mb-5 pb-3 ${
                  isModern ? "text-left" : "text-center"
                } ${
                  isDinas
                    ? "border-b-[3px] border-double border-[#111827]"
                    : "border-b border-[#111827]"
                }`}
              >
                <p className="text-base font-bold tracking-wide text-[#111827] uppercase">
                  {sanitizeLegalText(ast.institutionHeader.orgName)}
                </p>
                {ast.institutionHeader.subLine && (
                  <p className="mt-0.5 text-xs text-[#52525B]">
                    {sanitizeLegalText(ast.institutionHeader.subLine)}
                  </p>
                )}
                {ast.institutionHeader.addressLine && (
                  <p className="mt-0.5 text-[11px] text-[#71717A]">
                    {sanitizeLegalText(ast.institutionHeader.addressLine)}
                  </p>
                )}
              </div>
            )}

            {/* Optional Date/Place Line */}
            {ast.datePlaceLine && (
              <p className="mb-4 text-right text-[13px] text-[#18181B]">
                {sanitizeLegalText(ast.datePlaceLine)}
              </p>
            )}

            {/* Document Title + Subtitle + Nomor */}
            <header
              className={`mb-6 pb-3.5 ${
                isModern
                  ? "border-l-4 border-[#111827] pl-4 text-left"
                  : "border-b-[3px] border-double border-[#111827] text-center"
              }`}
            >
              <h1 className="text-lg font-bold tracking-wide text-[#111827] uppercase sm:text-[19px]">
                {sanitizeLegalText(ast.title)}
              </h1>
              {ast.subtitle && (
                <p className="mt-1 text-[13.5px] font-medium text-[#52525B]">
                  {sanitizeLegalText(ast.subtitle)}
                </p>
              )}
              {ast.documentNumber && (
                <p className="mt-1 text-xs text-[#52525B]">
                  {sanitizeLegalText(ast.documentNumber)}
                </p>
              )}
            </header>

            {/* Optional Metadata Table */}
            {ast.metadataTable && ast.metadataTable.length > 0 && (
              <div className="mb-6 overflow-x-auto">
                <table className="w-full border-collapse border border-[#D4D4D0] text-left text-xs">
                  <tbody>
                    {ast.metadataTable.map((row, idx) => (
                      <tr key={idx}>
                        <td className="w-[30%] border border-[#D4D4D0] bg-[#F4F4F2] px-3 py-2 font-semibold text-[#111827]">
                          {sanitizeLegalText(row.label)}
                        </td>
                        <td className="border border-[#D4D4D0] bg-white px-3 py-2 text-[#18181B]">
                          {sanitizeLegalText(row.value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Konsiderans (Menimbang / Mengingat) */}
            {ast.konsiderans?.menimbang && ast.konsiderans.menimbang.length > 0 && (
              <div className="mb-4">
                <p className="mb-1.5 text-[13.5px] font-bold text-[#0B2545]">
                  MENIMBANG :
                </p>
                <div className="space-y-1.5 pl-4">
                  {ast.konsiderans.menimbang.map((m, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-[22px_1fr] gap-2 text-[13.5px] leading-[1.6]"
                    >
                      <span>{String.fromCharCode(97 + (idx % 26))}.</span>
                      <p className="text-justify">{sanitizeLegalText(m)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {ast.konsiderans?.mengingat && ast.konsiderans.mengingat.length > 0 && (
              <div className="mb-5">
                <p className="mb-1.5 text-[13.5px] font-bold text-[#0B2545]">
                  MENGINGAT :
                </p>
                <div className="space-y-1.5 pl-4">
                  {ast.konsiderans.mengingat.map((m, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-[22px_1fr] gap-2 text-[13.5px] leading-[1.6]"
                    >
                      <span>{idx + 1}.</span>
                      <p className="text-justify">{sanitizeLegalText(m)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Dedicated DASAR HUKUM section */}
            {ast.legalBasis &&
              ast.legalBasis.length > 0 &&
              !(ast.konsiderans?.mengingat && ast.konsiderans.mengingat.length > 0) && (
                <div className="mb-5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <p className="mb-2 text-xs font-bold tracking-wide text-[#0B2545] uppercase">
                    Dasar Hukum
                  </p>
                  <div className="space-y-1.5">
                    {ast.legalBasis.map((lb, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-[20px_1fr] gap-1.5 text-[12.5px] leading-relaxed text-[#18181B]"
                      >
                        <span className="font-semibold text-[#0B2545]">
                          {idx + 1}.
                        </span>
                        <p className="text-justify">
                          <strong className="font-semibold text-[#0B2545]">
                            {sanitizeLegalText(lb.regulation)}
                          </strong>
                          {lb.article ? ` (${sanitizeLegalText(lb.article)})` : ""}
                          {lb.relevance ? ` — ${sanitizeLegalText(lb.relevance)}` : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* Optional Kata Pengantar (Academic Book / Naskah Akademik) */}
            {ast.prefaceBlocks && ast.prefaceBlocks.length > 0 && (
              <section className="mb-8 border-b border-[#E5E5E3] pb-6">
                <h2 className="mb-4 text-center text-sm font-bold tracking-wide text-[#0B2545] uppercase">
                  KATA PENGANTAR
                </h2>
                {renderBlocks(ast.prefaceBlocks)}
              </section>
            )}

            {/* Main Structured Body Blocks */}
            <div>{renderBlocks(ast.blocks)}</div>

            {/* Optional Daftar Pustaka (Academic Book / Naskah Akademik) */}
            {ast.bibliographyBlocks && ast.bibliographyBlocks.length > 0 && (
              <section className="print-page-break mt-8 border-t border-[#E5E5E3] pt-6">
                <h2 className="mb-4 text-center text-sm font-bold tracking-wide text-[#0B2545] uppercase">
                  DAFTAR PUSTAKA
                </h2>
                {renderBlocks(ast.bibliographyBlocks)}
              </section>
            )}

            {/* Closing Text */}
            {ast.closingText && (
              <p className="mt-6 mb-5 text-justify text-[13.5px] leading-[1.6] text-[#18181B]">
                {sanitizeLegalText(ast.closingText)}
              </p>
            )}

            {/* Unbreakable Signature Block */}
            {ast.signatures.length > 0 && (
              <div className="print-avoid-break mt-8">
                {ast.signaturePlaceDate && (
                  <p
                    className={`mb-5 text-[13px] text-[#18181B] ${
                      ast.signatures.length === 1 ? "text-right" : "text-center"
                    }`}
                  >
                    {sanitizeLegalText(ast.signaturePlaceDate)}
                  </p>
                )}

                <div
                  className={`grid gap-8 ${
                    ast.signatures.length === 1
                      ? "grid-cols-1 sm:ml-auto sm:w-1/2"
                      : "grid-cols-1 sm:grid-cols-2"
                  }`}
                >
                  {ast.signatures.map((sig, idx) => (
                    <div key={idx} className="text-center">
                      <p className="text-xs font-bold tracking-wide text-[#111827] uppercase">
                        {sanitizeLegalText(sig.roleLabel)}
                      </p>
                      {sig.organization && (
                        <p className="mt-0.5 text-xs text-[#52525B]">
                          {sanitizeLegalText(sig.organization)}
                        </p>
                      )}

                      <div className="my-5 flex h-16 items-center justify-center">
                        {sig.showMaterai && (
                          <span className="inline-block rounded border border-dashed border-[#A1A1AA] px-3 py-2 text-[10px] text-[#71717A]">
                            Meterai Rp10.000
                          </span>
                        )}
                      </div>

                      <p className="text-[13px] font-bold text-[#111827] underline underline-offset-4">
                        {sanitizeLegalText(sig.name)}
                      </p>
                      <p className="mt-0.5 text-xs text-[#52525B]">
                        {sanitizeLegalText(sig.title)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Optional Witnesses */}
            {ast.witnesses && ast.witnesses.length > 0 && (
              <div className="print-avoid-break mt-8 border-t border-[#E5E5E3] pt-5">
                <p className="mb-4 text-center text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
                  Saksi-Saksi
                </p>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  {ast.witnesses.slice(0, 2).map((w, idx) => (
                    <div key={idx} className="text-center">
                      <p className="text-xs text-[#52525B]">
                        {sanitizeLegalText(w.roleLabel)}
                      </p>
                      <p className="mt-10 text-xs font-medium text-[#18181B]">
                        ( {sanitizeLegalText(w.name)} )
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Optional Tembusan */}
            {ast.tembusan && ast.tembusan.length > 0 && (
              <div className="print-avoid-break mt-6 border-t border-[#E5E5E3] pt-4 text-left">
                <p className="mb-1.5 text-xs font-bold text-[#0B2545]">
                  Tembusan:
                </p>
                <ol className="list-decimal space-y-0.5 pl-5 text-xs text-[#475569]">
                  {ast.tembusan.map((t, idx) => (
                    <li key={idx}>{sanitizeLegalText(t)}</li>
                  ))}
                </ol>
              </div>
            )}

            {/* Separated Appendices (Lampiran) */}
            {ast.appendices &&
              ast.appendices.length > 0 &&
              ast.appendices.map((app, aIdx) => (
                <section
                  key={aIdx}
                  className="print-page-break mt-10 border-t-2 border-dashed border-[#D4D4D0] pt-8 print:mt-0 print:border-none print:pt-0"
                >
                  <h2
                    className={`mb-4 border-b border-[#111827] pb-2 text-sm font-bold tracking-wide text-[#111827] uppercase ${
                      isModern ? "text-left" : "text-center"
                    }`}
                  >
                    {sanitizeLegalText(app.title)}
                  </h2>
                  {renderBlocks(app.blocks)}
                </section>
              ))}
            </article>
          </PaperStackFrame>

          {/* Artifact Mode: Tucked Practical Next-Steps at bottom of scrollable A4 stage */}
          {artifactMode && (
            <div className="no-print rounded-xl border border-[#DCE4EF] bg-white/90 px-4 py-3 text-xs">
              <p className="font-semibold text-[#0B2545]">
                Langkah Praktis Selanjutnya —{" "}
                <span className="text-[#1D4ED8]">
                  {getLayoutProfileMeta(ast.documentLayout).shortBadge}
                </span>
              </p>
              <ul className="mt-1.5 space-y-1 text-[11.5px] leading-relaxed text-[#475569]">
                {getLayoutProfileMeta(ast.documentLayout).nextSteps.map(
                  (tip, i) => (
                    <li key={i}>• {tip}</li>
                  )
                )}
              </ul>
            </div>
          )}
          </div>
        </div>
      )}
    </div>
  );
}
