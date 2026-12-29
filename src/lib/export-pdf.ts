"use client";

import { parseInlineSegments, stripUnmatchedAsterisks } from "@/lib/inline-markdown";
import {
  getInstitutionalPrintProfile,
  shouldRenderEnterpriseCover,
} from "@/lib/legal-print-renderer";
import {
  sanitizeDownloadFilename,
  sanitizePdfText,
  triggerBlobDownload,
} from "@/lib/safe-download";
import type {
  DocumentBlock,
  LegalDocumentAST,
  SignatureParty,
} from "@/types/document-ast";

function cleanPlainPdf(value: unknown): string {
  return sanitizePdfText(stripUnmatchedAsterisks(String(value ?? ""))).trim();
}

function getListMarker(
  style: "arabic" | "parens_arabic" | "alpha_lower" | "roman_lower" | "bullet",
  idx: number,
  explicitLabel?: string
): string {
  if (explicitLabel) return cleanPlainPdf(explicitLabel);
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

interface StyledWord {
  text: string;
  fontStyle: "normal" | "bold" | "italic" | "bolditalic";
}

interface TocEntry {
  title: string;
  level: 1 | 2 | 3;
  pageNumber: number;
}

export async function buildLegalPdfBlob(
  ast: LegalDocumentAST
): Promise<Blob> {
  const [{ jsPDF }, autoTableMod] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const autoTable =
    (
      autoTableMod as unknown as {
        default?: typeof import("jspdf-autotable").default;
        autoTable?: typeof import("jspdf-autotable").default;
      }
    ).default ??
    (
      autoTableMod as unknown as {
        autoTable?: typeof import("jspdf-autotable").default;
      }
    ).autoTable;

  if (typeof autoTable !== "function") {
    throw new Error("Komponen tabel PDF tidak tersedia.");
  }

  const isAcademicBook =
    ast.documentLayout === "academic_book" ||
    ast.category === "naskah_akademik";
  const printProfile = getInstitutionalPrintProfile(ast);
  const showEnterpriseCover =
    !isAcademicBook && shouldRenderEnterpriseCover(ast);

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = printProfile.marginLeftMm; // 40mm UUJN Minuta, 30mm Ministry/Law Firm
  const marginRight = printProfile.marginRightMm; // 25mm
  const marginTop = printProfile.marginTopMm; // 25mm
  const marginBottom = printProfile.marginBottomMm; // 25mm
  const maxWidth = pageWidth - marginX - marginRight;
  const bottomLimit = pageHeight - marginBottom;

  const isModern = !isAcademicBook && ast.stylePreset === "korporat_modern";
  const fontFamily = isModern ? "helvetica" : "times";
  const bodySize = isAcademicBook ? 11.5 : isModern ? 10.5 : 11;
  const lineH = isAcademicBook ? 6.0 : isModern ? 5.0 : 5.3;

  let y = marginTop;
  const tocEntries: TocEntry[] = [];

  // Executive Cover Page for Pleidoi, Memori Kasasi, Legal Opinion & Audit LHA
  if (showEnterpriseCover) {
    doc.setDrawColor(11, 37, 69);
    doc.setLineWidth(1.2);
    doc.line(marginX, 24, pageWidth - marginRight, 24);
    doc.setLineWidth(0.3);
    doc.line(marginX, 26, pageWidth - marginRight, 26);

    const orgLabel = cleanPlainPdf(
      ast.institutionHeader?.orgName || "KANTOR HUKUM / PENASIHAT HUKUM"
    ).toUpperCase();
    doc.setFont(fontFamily, "bold");
    doc.setFontSize(12);
    doc.setTextColor(11, 37, 69);
    doc.text(orgLabel, pageWidth / 2, 42, { align: "center" });

    if (ast.institutionHeader?.subLine) {
      doc.setFont(fontFamily, "normal");
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);
      doc.text(cleanPlainPdf(ast.institutionHeader.subLine), pageWidth / 2, 49, {
        align: "center",
      });
    }

    const coverTitle = cleanPlainPdf(ast.title).toUpperCase();
    doc.setFont(fontFamily, "bold");
    doc.setFontSize(16);
    doc.setTextColor(11, 37, 69);
    const titleLines = doc.splitTextToSize(coverTitle, maxWidth - 10) as string[];
    let cy = 96;
    for (const tl of titleLines) {
      doc.text(tl, pageWidth / 2, cy, { align: "center" });
      cy += 7.5;
    }

    if (ast.subtitle) {
      doc.setFont(fontFamily, "bold");
      doc.setFontSize(11);
      doc.setTextColor(30, 41, 59);
      doc.text(cleanPlainPdf(ast.subtitle), pageWidth / 2, cy + 3, {
        align: "center",
      });
      cy += 10;
    }

    if (ast.documentNumber) {
      doc.setFont(fontFamily, "normal");
      doc.setFontSize(10.5);
      doc.setTextColor(51, 65, 85);
      doc.text(cleanPlainPdf(ast.documentNumber), pageWidth / 2, cy + 4, {
        align: "center",
      });
      cy += 12;
    }

    if (ast.metadataTable && ast.metadataTable.length > 0) {
      const boxY = Math.max(cy + 8, 132);
      const rows = ast.metadataTable.slice(0, 6);
      const boxH = rows.length * 7.5 + 10;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.35);
      doc.rect(marginX + 6, boxY, maxWidth - 12, boxH, "FD");
      let ry = boxY + 8;
      doc.setFontSize(10);
      for (const m of rows) {
        doc.setFont(fontFamily, "normal");
        doc.setTextColor(71, 85, 105);
        doc.text(cleanPlainPdf(m.label), marginX + 11, ry);
        doc.text(":", marginX + 56, ry);
        doc.setFont(fontFamily, "bold");
        doc.setTextColor(11, 37, 69);
        doc.text(cleanPlainPdf(m.value).slice(0, 56), marginX + 60, ry);
        ry += 7.5;
      }
    }

    doc.setFont(fontFamily, "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(11, 37, 69);
    doc.text(orgLabel, pageWidth / 2, 248, { align: "center" });
    doc.setFont(fontFamily, "normal");
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(
      cleanPlainPdf(
        ast.datePlaceLine || ast.coverYear || String(new Date().getFullYear())
      ),
      pageWidth / 2,
      255,
      { align: "center" }
    );

    doc.setDrawColor(11, 37, 69);
    doc.setLineWidth(0.3);
    doc.line(marginX, 268, pageWidth - marginRight, 268);
    doc.setLineWidth(1.2);
    doc.line(marginX, 270, pageWidth - marginRight, 270);

    doc.addPage();
    y = marginTop;
  }

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > bottomLimit) {
      doc.addPage();
      y = marginTop;
    }
  };

  /**
   * Renders rich inline-formatted paragraphs (**bold**, *italic*, ***bold italic***)
   * with true word wrapping and clean full-line justification (ZERO raw asterisks!).
   */
  const drawRichParagraph = (
    rawText: string,
    opts?: {
      x?: number;
      width?: number;
      size?: number;
      forceBold?: boolean;
      forceItalic?: boolean;
      align?: "left" | "center" | "right" | "justify";
      color?: [number, number, number];
      spaceAfter?: number;
      lineHeightMm?: number;
    }
  ) => {
    const x = opts?.x ?? marginX;
    const w = Math.max(24, opts?.width ?? maxWidth);
    const size = opts?.size ?? bodySize;
    const align = opts?.align ?? "justify";
    const [r, g, b] = opts?.color ?? [24, 24, 27];
    const lh = opts?.lineHeightMm ?? (isAcademicBook ? size * 0.52 : size * 0.48);

    const segments = parseInlineSegments(sanitizePdfText(String(rawText ?? "")));
    const words: StyledWord[] = [];

    for (const seg of segments) {
      const isBold = Boolean(opts?.forceBold || seg.bold);
      const isItalic = Boolean(opts?.forceItalic || seg.italic);
      const fontStyle: StyledWord["fontStyle"] =
        isBold && isItalic
          ? "bolditalic"
          : isBold
            ? "bold"
            : isItalic
              ? "italic"
              : "normal";

      const parts = seg.text.split(/\s+/).filter(Boolean);
      for (const p of parts) {
        words.push({ text: p, fontStyle });
      }
    }

    if (words.length === 0) return;

    // Build wrapped lines accurately measuring each styled word
    const lines: StyledWord[][] = [];
    let currentLine: StyledWord[] = [];
    let currentLineW = 0;

    doc.setFontSize(size);
    const spaceW = doc.getTextWidth(" ");

    for (const word of words) {
      doc.setFont(fontFamily, word.fontStyle);
      const ww = doc.getTextWidth(word.text);
      const needed = currentLine.length === 0 ? ww : spaceW + ww;

      if (currentLine.length > 0 && currentLineW + needed > w) {
        lines.push(currentLine);
        currentLine = [word];
        currentLineW = ww;
      } else {
        currentLine.push(word);
        currentLineW += needed;
      }
    }
    if (currentLine.length > 0) {
      lines.push(currentLine);
    }

    doc.setTextColor(r, g, b);

    lines.forEach((lineWords, lIdx) => {
      ensureSpace(lh + 0.8);
      const isLast = lIdx === lines.length - 1;

      // Calculate total pure word width
      let wordsOnlyW = 0;
      const widths: number[] = [];
      for (const wd of lineWords) {
        doc.setFont(fontFamily, wd.fontStyle);
        const ww = doc.getTextWidth(wd.text);
        widths.push(ww);
        wordsOnlyW += ww;
      }
      const naturalW = wordsOnlyW + Math.max(0, lineWords.length - 1) * spaceW;

      let cursorX = x;
      let gapW = spaceW;

      if (align === "center") {
        cursorX = x + (w - naturalW) / 2;
      } else if (align === "right") {
        cursorX = x + (w - naturalW);
      } else if (align === "justify" && !isLast && lineWords.length > 2) {
        const extra = w - naturalW;
        if (extra > 0 && extra < w * 0.28) {
          gapW = spaceW + extra / (lineWords.length - 1);
        }
      }

      lineWords.forEach((wd, wIdx) => {
        doc.setFont(fontFamily, wd.fontStyle);
        doc.setFontSize(size);
        doc.text(wd.text, cursorX, y);
        cursorX += widths[wIdx] + gapW;
      });

      y += lh;
    });

    y += opts?.spaceAfter ?? (isAcademicBook ? 2.6 : 2.2);
  };

  // Helper to draw a block list cleanly
  const renderBlocks = (
    blocks: DocumentBlock[],
    recordToc = false
  ) => {
    for (const block of blocks) {
      switch (block.type) {
        case "heading_pasal": {
          ensureSpace(32);
          y += 2;
          drawRichParagraph(cleanPlainPdf(block.numberLabel).toUpperCase(), {
            size: bodySize,
            forceBold: true,
            align: isModern ? "left" : "center",
            color: [11, 37, 69],
            spaceAfter: block.title ? 0.8 : 2.5,
          });
          if (block.title) {
            drawRichParagraph(cleanPlainPdf(block.title).toUpperCase(), {
              size: bodySize,
              forceBold: true,
              align: isModern ? "left" : "center",
              color: [11, 37, 69],
              spaceAfter: 2.8,
            });
          }
          break;
        }

        case "heading_section": {
          const lvl = block.level ?? 2;
          const cleanTitle = cleanPlainPdf(block.text);

          if (isAcademicBook && lvl === 1) {
            // Every major BAB starts on a fresh page!
            if (y > marginTop + 5) {
              doc.addPage();
              y = marginTop;
            }
            if (recordToc) {
              tocEntries.push({
                title: cleanTitle,
                level: 1,
                pageNumber: doc.getCurrentPageInfo().pageNumber,
              });
            }
            const babSplit = cleanTitle.match(/^(BAB\s+[IVXLC]+)\s*[-—:.]?\s*(.+)$/i);
            if (babSplit) {
              drawRichParagraph(babSplit[1].toUpperCase(), {
                size: 13.5,
                forceBold: true,
                align: "center",
                color: [11, 37, 69],
                spaceAfter: 1.5,
              });
              drawRichParagraph(babSplit[2].toUpperCase(), {
                size: 13,
                forceBold: true,
                align: "center",
                color: [11, 37, 69],
                spaceAfter: 5,
              });
            } else {
              drawRichParagraph(cleanTitle.toUpperCase(), {
                size: 13,
                forceBold: true,
                align: "center",
                color: [11, 37, 69],
                spaceAfter: 5,
              });
            }
            break;
          }

          ensureSpace(28);
          y += lvl === 1 ? 2.5 : 2;
          if (recordToc && isAcademicBook) {
            tocEntries.push({
              title: cleanTitle,
              level: lvl === 2 ? 2 : 3,
              pageNumber: doc.getCurrentPageInfo().pageNumber,
            });
          }
          drawRichParagraph(cleanTitle, {
            size: lvl === 1 ? bodySize + 1 : lvl === 2 ? bodySize + 0.3 : bodySize,
            forceBold: true,
            align: "left",
            color: [11, 37, 69],
            spaceAfter: 2,
          });
          if (isModern && lvl === 1) {
            doc.setDrawColor(212, 212, 208);
            doc.setLineWidth(0.25);
            doc.line(marginX, y - 1.2, marginX + maxWidth, y - 1.2);
            y += 1.2;
          }
          break;
        }

        case "paragraph": {
          const full = block.boldLead
            ? `**${block.boldLead}** ${block.text}`
            : block.text;
          drawRichParagraph(full, {
            align: block.align ?? "justify",
            spaceAfter: isAcademicBook ? 2.8 : 2.4,
          });
          break;
        }

        case "parties_block": {
          block.parties.forEach((p, idx) => {
            const marker = `${idx + 1}.`;
            const body = `**${p.name}**, ${p.details}. ${p.capacity} (untuk selanjutnya disebut sebagai "**${p.role}**").`;
            ensureSpace(lineH * 1.6);
            doc.setFont(fontFamily, "bold");
            doc.setFontSize(bodySize);
            doc.setTextColor(24, 24, 27);
            doc.text(marker, marginX, y);
            drawRichParagraph(body, {
              x: marginX + 8,
              width: maxWidth - 8,
              align: "justify",
              spaceAfter: 2.4,
            });
          });
          break;
        }

        case "definition_list": {
          block.items.forEach((item, idx) => {
            const marker = `${idx + 1}.`;
            const body = `"**${item.term}**" berarti ${item.definition}`;
            ensureSpace(lineH * 1.6);
            doc.setFont(fontFamily, "normal");
            doc.setFontSize(bodySize);
            doc.setTextColor(24, 24, 27);
            doc.text(marker, marginX, y);
            drawRichParagraph(body, {
              x: marginX + 8,
              width: maxWidth - 8,
              align: "justify",
              spaceAfter: 2,
            });
          });
          break;
        }

        case "numbered_list": {
          // Deterministic hanging-indent list renderer: NEVER misaligns markers or stacks a./b./c.
          const markerWidth = block.style === "parens_arabic" ? 10 : 8.5;
          block.items.forEach((item, idx) => {
            const marker = getListMarker(block.style, idx, item.label);
            ensureSpace(lineH * 1.5);
            doc.setFont(
              fontFamily,
              block.style === "parens_arabic" ? "bold" : "normal"
            );
            doc.setFontSize(bodySize);
            doc.setTextColor(24, 24, 27);
            doc.text(marker, marginX, y);

            drawRichParagraph(item.text, {
              x: marginX + markerWidth,
              width: maxWidth - markerWidth,
              align: "justify",
              spaceAfter: 1.8,
            });

            item.subItems?.forEach((sub, sIdx) => {
              const subMarker = `${String.fromCharCode(97 + (sIdx % 26))}.`;
              ensureSpace(lineH * 1.4);
              doc.setFont(fontFamily, "normal");
              doc.setFontSize(bodySize);
              doc.setTextColor(24, 24, 27);
              doc.text(subMarker, marginX + markerWidth, y);

              drawRichParagraph(sub, {
                x: marginX + markerWidth + 7.5,
                width: maxWidth - markerWidth - 7.5,
                align: "justify",
                spaceAfter: 1.4,
              });
            });
          });
          break;
        }

        case "table": {
          const safeHeaders = Array.isArray(block.headers)
            ? block.headers.map(cleanPlainPdf)
            : [];
          const safeRows = Array.isArray(block.rows)
            ? block.rows.map((r) =>
                Array.isArray(r) ? r.map(cleanPlainPdf) : [cleanPlainPdf(r)]
              )
            : [];

          if (safeHeaders.length === 0 && safeRows.length === 0) break;

          if (block.caption) {
            ensureSpace(22);
            drawRichParagraph(block.caption, {
              size: 9.5,
              forceBold: true,
              align: "left",
              color: [11, 37, 69],
              spaceAfter: 1.5,
            });
          }

          autoTable(doc, {
            startY: y,
            margin: { left: marginX, right: marginRight },
            theme: "grid",
            head: safeHeaders.length > 0 ? [safeHeaders] : undefined,
            body: safeRows,
            headStyles: {
              fillColor: [239, 246, 255],
              textColor: [11, 37, 69],
              fontStyle: "bold",
              font: fontFamily,
              fontSize: 9,
              lineColor: [203, 213, 225],
              lineWidth: 0.2,
            },
            styles: {
              font: fontFamily,
              fontSize: 8.8,
              cellPadding: 2.5,
              lineColor: [203, 213, 225],
              lineWidth: 0.2,
              textColor: [24, 24, 27],
              overflow: "linebreak",
            },
            alternateRowStyles: { fillColor: [248, 250, 252] },
          });
          const lastY = (
            doc as unknown as { lastAutoTable?: { finalY?: number } }
          ).lastAutoTable?.finalY;
          y = (lastY ?? y + 14) + 4.5;
          break;
        }

        case "callout": {
          const plainCallout = cleanPlainPdf(block.text);
          const lines = doc.splitTextToSize(plainCallout, maxWidth - 10) as string[];
          const boxH = lines.length * (9.2 * 0.48) + (block.title ? 9 : 5) + 3;
          ensureSpace(boxH + 4);
          const bg: [number, number, number] =
            block.tone === "risk" ? [254, 242, 242] : [248, 250, 252];
          const bar: [number, number, number] =
            block.tone === "risk" ? [153, 27, 27] : [11, 37, 69];

          doc.setFillColor(bg[0], bg[1], bg[2]);
          doc.setDrawColor(203, 213, 225);
          doc.setLineWidth(0.2);
          doc.rect(marginX, y - 2, maxWidth, boxH, "FD");
          doc.setFillColor(bar[0], bar[1], bar[2]);
          doc.rect(marginX, y - 2, 1.5, boxH, "F");

          y += 2.5;
          if (block.title) {
            drawRichParagraph(block.title, {
              x: marginX + 5,
              width: maxWidth - 10,
              size: 9.2,
              forceBold: true,
              align: "left",
              color: bar,
              spaceAfter: 1,
            });
          }
          drawRichParagraph(block.text, {
            x: marginX + 5,
            width: maxWidth - 10,
            size: 9.2,
            align: "justify",
            spaceAfter: 4,
          });
          break;
        }

        case "diktum": {
          ensureSpace(26);
          doc.setFont(fontFamily, "bold");
          doc.setFontSize(bodySize);
          doc.setTextColor(11, 37, 69);
          doc.text(cleanPlainPdf(block.label).toUpperCase(), marginX, y);
          doc.text(":", marginX + 28, y);
          drawRichParagraph(block.text, {
            x: marginX + 32,
            width: maxWidth - 32,
            align: "justify",
            spaceAfter: 2.4,
          });
          break;
        }

        case "divider": {
          ensureSpace(6);
          doc.setDrawColor(203, 213, 225);
          doc.setLineWidth(0.25);
          doc.line(marginX, y, marginX + maxWidth, y);
          y += 4;
          break;
        }

        case "page_break": {
          doc.addPage();
          y = marginTop;
          break;
        }
      }
    }
  };

  // =========================================================================
  // PATH A: BPHN-STANDARD ACADEMIC BOOK (NASKAH AKADEMIK — 2-PASS EXACT TOC)
  // =========================================================================
  if (isAcademicBook) {
    const cleanMainTitle = cleanPlainPdf(ast.title).toUpperCase();
    const coverSubtitle = cleanMainTitle.replace(/^NASKAH\s+AKADEMIK\s*/i, "").trim();
    const orgName =
      cleanPlainPdf(ast.institutionHeader?.orgName) ||
      "[NAMA INSTANSI / LEMBAGA PENYUSUN]";
    const coverYear = ast.coverYear || String(new Date().getFullYear());

    // PAGE 1: FORMAL COVER PAGE (NO HEADER, NO PAGE NUMBER)
    doc.setDrawColor(11, 37, 69);
    doc.setLineWidth(0.9);
    doc.line(marginX, 26, pageWidth - marginRight, 26);
    doc.setLineWidth(0.3);
    doc.line(marginX, 27.6, pageWidth - marginRight, 27.6);

    y = 78;
    drawRichParagraph("NASKAH AKADEMIK", {
      size: 20,
      forceBold: true,
      align: "center",
      color: [11, 37, 69],
      spaceAfter: 8,
    });

    doc.setDrawColor(29, 78, 216);
    doc.setLineWidth(0.6);
    doc.line(pageWidth / 2 - 28, y, pageWidth / 2 + 28, y);
    y += 12;

    drawRichParagraph(
      coverSubtitle || "RANCANGAN PERATURAN PERUNDANG-UNDANGAN",
      {
        size: 15.5,
        forceBold: true,
        align: "center",
        color: [24, 24, 27],
        lineHeightMm: 7.5,
        spaceAfter: 12,
      }
    );

    if (ast.subtitle) {
      drawRichParagraph(ast.subtitle, {
        size: 11.5,
        align: "center",
        color: [71, 85, 105],
        spaceAfter: 8,
      });
    }

    // Bottom cover institution + year
    y = 228;
    drawRichParagraph(orgName.toUpperCase(), {
      size: 12.5,
      forceBold: true,
      align: "center",
      color: [11, 37, 69],
      spaceAfter: 2,
    });
    if (ast.institutionHeader?.subLine) {
      drawRichParagraph(ast.institutionHeader.subLine, {
        size: 10.5,
        align: "center",
        color: [71, 85, 105],
        spaceAfter: 2,
      });
    }
    drawRichParagraph(coverYear, {
      size: 12,
      forceBold: true,
      align: "center",
      color: [11, 37, 69],
      spaceAfter: 4,
    });

    doc.setDrawColor(11, 37, 69);
    doc.setLineWidth(0.3);
    doc.line(marginX, 268, pageWidth - marginRight, 268);
    doc.setLineWidth(0.9);
    doc.line(marginX, 269.6, pageWidth - marginRight, 269.6);

    // PAGE 2: KATA PENGANTAR
    doc.addPage();
    y = marginTop;
    const prefacePageNum = doc.getCurrentPageInfo().pageNumber;
    tocEntries.push({
      title: "KATA PENGANTAR",
      level: 1,
      pageNumber: prefacePageNum,
    });

    drawRichParagraph("KATA PENGANTAR", {
      size: 13.5,
      forceBold: true,
      align: "center",
      color: [11, 37, 69],
      spaceAfter: 6,
    });

    if (ast.prefaceBlocks && ast.prefaceBlocks.length > 0) {
      renderBlocks(ast.prefaceBlocks, false);
    } else {
      drawRichParagraph(
        `Puji syukur ke hadirat Tuhan Yang Maha Esa atas tersusunnya ${cleanMainTitle}. Naskah Akademik ini disusun sebagai landasan ilmiah, filosofis, sosiologis, dan yuridis sesuai sistematika Lampiran I Undang-Undang Nomor 12 Tahun 2011 tentang Pembentukan Peraturan Perundang-undangan sebagaimana telah diubah terakhir dengan Undang-Undang Nomor 13 Tahun 2022.`,
        { align: "justify", spaceAfter: 4 }
      );
      drawRichParagraph(
        "Kami menyampaikan terima kasih kepada seluruh pihak, akademisi, praktisi, dan pemangku kepentingan yang telah memberikan masukan konstruktif. Semoga Naskah Akademik ini bermanfaat bagi penyusunan regulasi yang responsif dan berkeadilan.",
        { align: "justify", spaceAfter: 6 }
      );
    }

    if (ast.prefaceSignature) {
      ensureSpace(34);
      y += 6;
      const rightX = marginX + maxWidth / 2;
      const rightW = maxWidth / 2;
      drawRichParagraph(
        ast.signaturePlaceDate || `[Kota], ${coverYear}`,
        { x: rightX, width: rightW, align: "center", spaceAfter: 2 }
      );
      drawRichParagraph(ast.prefaceSignature.roleLabel, {
        x: rightX,
        width: rightW,
        forceBold: true,
        align: "center",
        spaceAfter: 16,
      });
      drawRichParagraph(ast.prefaceSignature.name, {
        x: rightX,
        width: rightW,
        forceBold: true,
        align: "center",
        spaceAfter: 1,
      });
      drawRichParagraph(ast.prefaceSignature.title, {
        x: rightX,
        width: rightW,
        size: 9.5,
        align: "center",
        color: [71, 85, 105],
        spaceAfter: 2,
      });
    }

    // RESERVE DAFTAR ISI PAGES (Pass 1)
    const estimatedTocCount =
      3 +
      ast.blocks.filter((b) => b.type === "heading_section").length +
      (ast.bibliographyBlocks && ast.bibliographyBlocks.length > 0 ? 1 : 0);
    const tocPageCount = estimatedTocCount > 28 ? 2 : 1;

    doc.addPage();
    const tocStartPage = doc.getCurrentPageInfo().pageNumber;
    tocEntries.push({
      title: "DAFTAR ISI",
      level: 1,
      pageNumber: tocStartPage,
    });
    for (let extra = 1; extra < tocPageCount; extra++) {
      doc.addPage();
    }

    // BODY CHAPTERS (BAB I - BAB VI)
    doc.addPage();
    y = marginTop;
    renderBlocks(ast.blocks, true);

    // DAFTAR PUSTAKA (Fresh page)
    if (ast.bibliographyBlocks && ast.bibliographyBlocks.length > 0) {
      doc.addPage();
      y = marginTop;
      tocEntries.push({
        title: "DAFTAR PUSTAKA",
        level: 1,
        pageNumber: doc.getCurrentPageInfo().pageNumber,
      });
      drawRichParagraph("DAFTAR PUSTAKA", {
        size: 13.5,
        forceBold: true,
        align: "center",
        color: [11, 37, 69],
        spaceAfter: 6,
      });
      renderBlocks(ast.bibliographyBlocks, false);
    }

    // PASS 2: BACKFILL EXACT AUTO-PAGINATED DAFTAR ISI
    let currentTocPage = tocStartPage;
    doc.setPage(currentTocPage);
    y = marginTop;

    drawRichParagraph("DAFTAR ISI", {
      size: 13.5,
      forceBold: true,
      align: "center",
      color: [11, 37, 69],
      spaceAfter: 6,
    });

    for (const entry of tocEntries) {
      const indent = entry.level === 1 ? 0 : entry.level === 2 ? 6 : 12;
      const isBold = entry.level === 1;
      const entrySize = entry.level === 1 ? 10.5 : 9.8;
      const rowH = entry.level === 1 ? 6.5 : 5.4;

      if (y + rowH > bottomLimit) {
        if (currentTocPage < tocStartPage + tocPageCount - 1) {
          currentTocPage++;
          doc.setPage(currentTocPage);
          y = marginTop;
        } else {
          break; // stay within reserved TOC pages without overflowing onto BAB I
        }
      }

      doc.setFont(fontFamily, isBold ? "bold" : "normal");
      doc.setFontSize(entrySize);
      doc.setTextColor(isBold ? 11 : 39, isBold ? 37 : 39, isBold ? 69 : 42);

      const pageStr = String(entry.pageNumber);
      const pageNumW = doc.getTextWidth(pageStr);
      const maxLabelW = maxWidth - indent - pageNumW - 14;
      let label = cleanPlainPdf(entry.title);
      while (doc.getTextWidth(label) > maxLabelW && label.length > 10) {
        label = `${label.slice(0, -4)}...`;
      }

      const labelX = marginX + indent;
      doc.text(label, labelX, y);
      const labelW = doc.getTextWidth(label);

      // Subtle dot leader
      const dotsStart = labelX + labelW + 2;
      const dotsEnd = marginX + maxWidth - pageNumW - 2;
      if (dotsEnd > dotsStart + 4) {
        doc.setFont(fontFamily, "normal");
        doc.setTextColor(148, 163, 184);
        const dotUnit = doc.getTextWidth(".");
        const dotCount = Math.floor((dotsEnd - dotsStart) / (dotUnit * 1.8));
        if (dotCount > 2) {
          const dots = ". ".repeat(Math.min(dotCount, 80)).trim();
          doc.text(dots, dotsStart, y);
        }
      }

      doc.setFont(fontFamily, isBold ? "bold" : "normal");
      doc.setTextColor(11, 37, 69);
      doc.text(pageStr, marginX + maxWidth, y, { align: "right" });
      y += rowH;
    }

    // RUNNING HEADER & FOOTER (Skip Page 1 Cover!)
    const totalPages = doc.getNumberOfPages();
    const headerTitle = cleanMainTitle.slice(0, 72);

    for (let p = 2; p <= totalPages; p++) {
      doc.setPage(p);
      doc.setFont(fontFamily, "normal");

      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(headerTitle, pageWidth - marginRight, 13, { align: "right" });
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.2);
      doc.line(marginX, 15, pageWidth - marginRight, 15);

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(marginX, pageHeight - 15, pageWidth - marginRight, pageHeight - 15);

      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text("LexaNusa · PT Digital Nusantara", marginX, pageHeight - 10.5);
      doc.text(
        `Halaman ${p} dari ${totalPages}`,
        pageWidth - marginRight,
        pageHeight - 10.5,
        { align: "right" }
      );
    }

    return doc.output("blob");
  }

  // =========================================================================
  // PATH B: STANDARD LEGAL DOCUMENT / CONTRACT / LETTER / SK / AKTA
  // =========================================================================
  const isNotarialDeed = ast.documentLayout === "notarial_deed";
  const isFormalLetter =
    ast.documentLayout === "formal_letter" || ast.category === "letter";

  // Authentic UUJN rule: NEVER draw corporate Kop Surat box on a Notarial Deed Concept!
  if (!isNotarialDeed && ast.institutionHeader?.orgName) {
    drawRichParagraph(cleanPlainPdf(ast.institutionHeader.orgName).toUpperCase(), {
      size: 13,
      forceBold: true,
      align: isModern ? "left" : "center",
      color: [11, 37, 69],
      spaceAfter: 1,
    });
    if (ast.institutionHeader.subLine) {
      drawRichParagraph(ast.institutionHeader.subLine, {
        size: 9.5,
        align: isModern ? "left" : "center",
        color: [82, 82, 91],
        spaceAfter: 1,
      });
    }
    if (ast.institutionHeader.addressLine) {
      drawRichParagraph(ast.institutionHeader.addressLine, {
        size: 8.5,
        align: isModern ? "left" : "center",
        color: [113, 113, 122],
        spaceAfter: 2,
      });
    }
    doc.setDrawColor(11, 37, 69);
    doc.setLineWidth(0.9);
    doc.line(marginX, y, marginX + maxWidth, y);
    doc.setLineWidth(0.25);
    doc.line(marginX, y + 1.2, marginX + maxWidth, y + 1.2);
    y += 5.5;
  }

  if (ast.datePlaceLine) {
    drawRichParagraph(ast.datePlaceLine, { align: "right", spaceAfter: 4 });
  }

  drawRichParagraph(cleanPlainPdf(ast.title).toUpperCase(), {
    size: isModern ? 14 : 13,
    forceBold: true,
    align: isModern ? "left" : "center",
    color: [11, 37, 69],
    spaceAfter: ast.subtitle || ast.documentNumber ? 1.5 : 3,
  });

  if (ast.subtitle) {
    drawRichParagraph(ast.subtitle, {
      size: 10.5,
      forceBold: !isModern,
      align: isModern ? "left" : "center",
      color: [82, 82, 91],
      spaceAfter: ast.documentNumber ? 1 : 3,
    });
  }

  if (ast.documentNumber) {
    drawRichParagraph(ast.documentNumber, {
      size: 9.5,
      align: isModern ? "left" : "center",
      color: [82, 82, 91],
      spaceAfter: 2,
    });
  }

  doc.setDrawColor(11, 37, 69);
  doc.setLineWidth(0.5);
  doc.line(marginX, y, marginX + maxWidth, y);
  if (!isModern) {
    doc.setLineWidth(0.2);
    doc.line(marginX, y + 1, marginX + maxWidth, y + 1);
    y += 1.5;
  }
  y += 5;

  if (ast.metadataTable && ast.metadataTable.length > 0) {
    if (isFormalLetter) {
      // Authentic Indonesian formal letter header: crisp colon-aligned two-column block (no boxy border!)
      ast.metadataTable.forEach((m) => {
        ensureSpace(lineH * 1.4);
        doc.setFont(fontFamily, "bold");
        doc.setFontSize(bodySize - 0.5);
        doc.setTextColor(11, 37, 69);
        doc.text(cleanPlainPdf(m.label), marginX, y);
        doc.text(":", marginX + 30, y);
        drawRichParagraph(m.value, {
          x: marginX + 34,
          width: maxWidth - 34,
          size: bodySize - 0.5,
          align: "left",
          spaceAfter: 1.4,
        });
      });
      y += 3;
    } else {
      autoTable(doc, {
        startY: y,
        margin: { left: marginX, right: marginRight },
        theme: "grid",
        styles: {
          font: fontFamily,
          fontSize: 9,
          cellPadding: 2.5,
          lineColor: [212, 212, 208],
          lineWidth: 0.2,
          textColor: [24, 24, 27],
        },
        columnStyles: {
          0: {
            cellWidth: 46,
            fillColor: [241, 245, 249],
            fontStyle: "bold",
            textColor: [11, 37, 69],
          },
        },
        body: ast.metadataTable.map((m) => [
          cleanPlainPdf(m.label),
          cleanPlainPdf(m.value),
        ]),
      });
      const lastY = (doc as unknown as { lastAutoTable?: { finalY?: number } })
        .lastAutoTable?.finalY;
      y = (lastY ?? y + 16) + 5;
    }
  }

  if (ast.konsiderans?.menimbang && ast.konsiderans.menimbang.length > 0) {
    // Authentic Ministry UU 12/2011 3-column alignment: Menimbang | : | a. | bahwa...
    ast.konsiderans.menimbang.forEach((item, idx) => {
      const marker = `${String.fromCharCode(97 + (idx % 26))}.`;
      ensureSpace(lineH * 1.8);
      if (idx === 0) {
        doc.setFont(fontFamily, "bold");
        doc.setFontSize(bodySize);
        doc.setTextColor(11, 37, 69);
        doc.text("Menimbang", marginX, y);
        doc.text(":", marginX + 26, y);
      }
      doc.setFont(fontFamily, "normal");
      doc.setFontSize(bodySize);
      doc.setTextColor(24, 24, 27);
      doc.text(marker, marginX + 30, y);
      drawRichParagraph(item, {
        x: marginX + 36,
        width: maxWidth - 36,
        align: "justify",
        spaceAfter: 1.6,
      });
    });
    y += 1.5;
  }

  if (ast.konsiderans?.mengingat && ast.konsiderans.mengingat.length > 0) {
    // Authentic Ministry UU 12/2011 3-column alignment: Mengingat | : | 1. | Undang-Undang...
    ast.konsiderans.mengingat.forEach((item, idx) => {
      const marker = `${idx + 1}.`;
      ensureSpace(lineH * 1.8);
      if (idx === 0) {
        doc.setFont(fontFamily, "bold");
        doc.setFontSize(bodySize);
        doc.setTextColor(11, 37, 69);
        doc.text("Mengingat", marginX, y);
        doc.text(":", marginX + 26, y);
      }
      doc.setFont(fontFamily, "normal");
      doc.setFontSize(bodySize);
      doc.setTextColor(24, 24, 27);
      doc.text(marker, marginX + 30, y);
      drawRichParagraph(item, {
        x: marginX + 36,
        width: maxWidth - 36,
        align: "justify",
        spaceAfter: 1.6,
      });
    });
    y += 2;
  }

  if (
    ast.legalBasis &&
    ast.legalBasis.length > 0 &&
    !(ast.konsiderans?.mengingat && ast.konsiderans.mengingat.length > 0)
  ) {
    ensureSpace(28);
    drawRichParagraph("DASAR HUKUM", {
      size: bodySize,
      forceBold: true,
      align: "left",
      color: [11, 37, 69],
      spaceAfter: 1.5,
    });
    ast.legalBasis.forEach((lb, idx) => {
      const text = [
        `**${cleanPlainPdf(lb.regulation)}**`,
        lb.article ? `(${cleanPlainPdf(lb.article)})` : "",
        lb.relevance ? `— ${cleanPlainPdf(lb.relevance)}` : "",
      ]
        .filter(Boolean)
        .join(" ");
      ensureSpace(lineH * 1.5);
      doc.setFont(fontFamily, "bold");
      doc.setFontSize(bodySize - 0.5);
      doc.setTextColor(11, 37, 69);
      doc.text(`${idx + 1}.`, marginX, y);
      drawRichParagraph(text, {
        x: marginX + 8,
        width: maxWidth - 8,
        size: bodySize - 0.5,
        align: "justify",
        spaceAfter: 1.5,
      });
    });
    y += 2;
  }

  renderBlocks(ast.blocks, false);

  if (ast.closingText) {
    ensureSpace(24);
    y += 2;
    drawRichParagraph(ast.closingText, { align: "justify", spaceAfter: 5 });
  }

  if (ast.signatures.length > 0) {
    ensureSpace(64);
    if (ast.signaturePlaceDate) {
      drawRichParagraph(ast.signaturePlaceDate, {
        align: ast.signatures.length === 1 ? "right" : "center",
        spaceAfter: 5,
      });
    }

    const drawSignatureCol = (
      sig: SignatureParty,
      colX: number,
      colW: number,
      startY: number
    ) => {
      const centerX = colX + colW / 2;
      let sy = startY;
      doc.setFont(fontFamily, "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(11, 37, 69);
      doc.text(cleanPlainPdf(sig.roleLabel).toUpperCase(), centerX, sy, {
        align: "center",
      });
      sy += 4.5;

      if (sig.organization) {
        doc.setFont(fontFamily, "normal");
        doc.setFontSize(9);
        doc.setTextColor(82, 82, 91);
        const orgLines = doc.splitTextToSize(
          cleanPlainPdf(sig.organization),
          colW - 6
        ) as string[];
        orgLines.forEach((l) => {
          doc.text(l, centerX, sy, { align: "center" });
          sy += 4;
        });
      }

      if (sig.showMaterai) {
        doc.setDrawColor(148, 163, 184);
        doc.setLineWidth(0.25);
        if (typeof doc.setLineDashPattern === "function") {
          doc.setLineDashPattern([1.5, 1.5], 0);
        }
        doc.rect(centerX - 16, sy + 4, 32, 11);
        if (typeof doc.setLineDashPattern === "function") {
          doc.setLineDashPattern([], 0);
        }
        doc.setFont(fontFamily, "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text("Meterai Rp10.000", centerX, sy + 10.5, { align: "center" });
        sy += 24;
      } else {
        sy += 22;
      }

      const nameStr = cleanPlainPdf(sig.name);
      doc.setFont(fontFamily, "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(24, 24, 27);
      doc.text(nameStr, centerX, sy, { align: "center" });
      const nameW = Math.min(doc.getTextWidth(nameStr), colW - 8);
      doc.setDrawColor(24, 24, 27);
      doc.setLineWidth(0.25);
      doc.line(centerX - nameW / 2, sy + 1, centerX + nameW / 2, sy + 1);
      sy += 5;

      doc.setFont(fontFamily, "normal");
      doc.setFontSize(9);
      doc.setTextColor(82, 82, 91);
      doc.text(cleanPlainPdf(sig.title), centerX, sy, { align: "center" });
      return sy + 6;
    };

    const colW = maxWidth / 2;
    if (ast.signatures.length === 1) {
      y = drawSignatureCol(ast.signatures[0], marginX + colW, colW, y);
    } else {
      for (let i = 0; i < ast.signatures.length; i += 2) {
        ensureSpace(54);
        const startY = y;
        const yLeft = drawSignatureCol(ast.signatures[i], marginX, colW, startY);
        const yRight = ast.signatures[i + 1]
          ? drawSignatureCol(ast.signatures[i + 1], marginX + colW, colW, startY)
          : startY;
        y = Math.max(yLeft, yRight) + 4;
      }
    }
  }

  if (ast.witnesses && ast.witnesses.length > 0) {
    ensureSpace(32);
    drawRichParagraph("SAKSI-SAKSI", {
      size: 9,
      forceBold: true,
      align: "center",
      color: [113, 113, 122],
      spaceAfter: 3,
    });
    const colW = maxWidth / Math.min(2, ast.witnesses.length);
    const startY = y;
    ast.witnesses.slice(0, 2).forEach((w, idx) => {
      const cx = marginX + idx * colW + colW / 2;
      doc.setFont(fontFamily, "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(82, 82, 91);
      doc.text(cleanPlainPdf(w.roleLabel), cx, startY, { align: "center" });
      doc.setTextColor(24, 24, 27);
      doc.text(`( ${cleanPlainPdf(w.name)} )`, cx, startY + 14, {
        align: "center",
      });
    });
    y = startY + 20;
  }

  if (ast.tembusan && ast.tembusan.length > 0) {
    ensureSpace(24);
    y += 4;
    drawRichParagraph("Tembusan:", {
      size: 9.5,
      forceBold: true,
      align: "left",
      color: [11, 37, 69],
      spaceAfter: 1.5,
    });
    ast.tembusan.forEach((t, idx) => {
      drawRichParagraph(`${idx + 1}. ${cleanPlainPdf(t)}`, {
        size: 9,
        align: "left",
        color: [71, 85, 105],
        spaceAfter: 1,
      });
    });
  }

  if (ast.appendices && ast.appendices.length > 0) {
    for (const app of ast.appendices) {
      doc.addPage();
      y = marginTop;
      drawRichParagraph(cleanPlainPdf(app.title).toUpperCase(), {
        size: 12,
        forceBold: true,
        align: isModern ? "left" : "center",
        color: [11, 37, 69],
        spaceAfter: 2,
      });
      doc.setDrawColor(11, 37, 69);
      doc.setLineWidth(0.35);
      doc.line(marginX, y, marginX + maxWidth, y);
      y += 5;
      renderBlocks(app.blocks, false);
    }
  }

  const totalPages = doc.getNumberOfPages();
  const headerTitle = cleanPlainPdf(ast.title).slice(0, 72);

  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont(fontFamily, "normal");

    if (p > 1) {
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(headerTitle, pageWidth - marginRight, 13, { align: "right" });
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.2);
      doc.line(marginX, 15, pageWidth - marginRight, 15);
    }

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(marginX, pageHeight - 15, pageWidth - marginRight, pageHeight - 15);

    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    const leftFooter = printProfile.isContract
      ? "Paraf Pihak I: [     ]  |  Paraf Pihak II: [     ]"
      : "LexaNusa · PT Digital Nusantara";
    doc.text(leftFooter, marginX, pageHeight - 10.5);
    doc.text(
      `Halaman ${p} dari ${totalPages}`,
      pageWidth - marginRight,
      pageHeight - 10.5,
      { align: "right" }
    );
  }

  return doc.output("blob");
}

export async function exportLegalPdf(
  ast: LegalDocumentAST,
  customFilename?: string
): Promise<void> {
  const blob = await buildLegalPdfBlob(ast);
  const rawName =
    customFilename && !/deteksi otomatis/i.test(customFilename)
      ? customFilename
      : ast.title && !/deteksi otomatis/i.test(ast.title)
        ? ast.title
        : "Dokumen_Hukum_LexaNusa";
  const filename = sanitizeDownloadFilename(rawName, "pdf");
  triggerBlobDownload(blob, filename);
}
