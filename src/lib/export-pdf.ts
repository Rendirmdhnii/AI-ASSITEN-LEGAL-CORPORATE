"use client";

import { sanitizeLegalText } from "@/lib/document-normalizer";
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

function cleanPdf(value: unknown): string {
  return sanitizePdfText(sanitizeLegalText(String(value ?? "")));
}

function getListMarker(
  style: "arabic" | "parens_arabic" | "alpha_lower" | "roman_lower" | "bullet",
  idx: number,
  explicitLabel?: string
): string {
  if (explicitLabel) return explicitLabel;
  if (style === "parens_arabic") return `(${idx + 1})`;
  if (style === "alpha_lower") return `${String.fromCharCode(97 + (idx % 26))}.`;
  if (style === "roman_lower") {
    const romans = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii"];
    return `${romans[idx] ?? String(idx + 1)}.`;
  }
  if (style === "bullet") return "•";
  return `${idx + 1}.`;
}

export async function buildLegalPdfBlob(
  ast: LegalDocumentAST
): Promise<Blob> {
  const [{ jsPDF }, autoTableMod] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const autoTable =
    (autoTableMod as unknown as {
      default?: typeof import("jspdf-autotable").default;
      autoTable?: typeof import("jspdf-autotable").default;
    }).default ??
    (autoTableMod as unknown as {
      autoTable?: typeof import("jspdf-autotable").default;
    }).autoTable;

  if (typeof autoTable !== "function") {
    throw new Error("Komponen tabel PDF tidak tersedia.");
  }

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 28; // Left binding margin (28mm)
  const marginRight = 24;
  const marginTop = 24;
  const marginBottom = 24;
  const maxWidth = pageWidth - marginX - marginRight; // 158mm
  const bottomLimit = pageHeight - marginBottom;

  const isModern = ast.stylePreset === "korporat_modern";
  const isDinas = ast.stylePreset === "naskah_dinas";
  const fontFamily = isModern ? "helvetica" : "times";
  const bodySize = isModern ? 10 : 10.5;
  const lineH = isModern ? 4.8 : 5.1;

  let y = marginTop;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > bottomLimit) {
      doc.addPage();
      y = marginTop;
    }
  };

  /**
   * Renders wrapped paragraph lines cleanly, applying subtle word-spacing
   * justification on full lines only (NEVER stretching the last line!).
   */
  const drawParagraph = (
    text: string,
    opts?: {
      x?: number;
      width?: number;
      size?: number;
      bold?: boolean;
      italic?: boolean;
      align?: "left" | "center" | "right" | "justify";
      color?: [number, number, number];
      spaceAfter?: number;
    }
  ) => {
    const x = opts?.x ?? marginX;
    const w = opts?.width ?? maxWidth;
    const size = opts?.size ?? bodySize;
    const style =
      opts?.bold && opts?.italic
        ? "bolditalic"
        : opts?.bold
          ? "bold"
          : opts?.italic
            ? "italic"
            : "normal";
    const align = opts?.align ?? "justify";
    const [r, g, b] = opts?.color ?? [24, 24, 27];
    const lh = size * 0.48;

    doc.setFont(fontFamily, style);
    doc.setFontSize(size);
    doc.setTextColor(r, g, b);

    const lines = doc.splitTextToSize(cleanPdf(text) || "-", Math.max(20, w)) as string[];

    lines.forEach((line, idx) => {
      ensureSpace(lh + 1);
      const isLast = idx === lines.length - 1;
      if (align === "center") {
        doc.text(line, x + w / 2, y, { align: "center" });
      } else if (align === "right") {
        doc.text(line, x + w, y, { align: "right" });
      } else if (align === "justify" && !isLast) {
        const words = line.trim().split(/\s+/);
        if (words.length > 2) {
          const textW = doc.getTextWidth(words.join(" "));
          const extraSpace = w - textW;
          // Guard against ugly huge gaps on short lines
          if (extraSpace > 0 && extraSpace < w * 0.28) {
            const spaceW = doc.getTextWidth(" ") + extraSpace / (words.length - 1);
            let cursorX = x;
            words.forEach((word) => {
              doc.text(word, cursorX, y);
              cursorX += doc.getTextWidth(word) + spaceW;
            });
          } else {
            doc.text(line, x, y);
          }
        } else {
          doc.text(line, x, y);
        }
      } else {
        doc.text(line, x, y);
      }
      y += lh;
    });

    y += opts?.spaceAfter ?? 2.2;
  };

  // 1. Institution Header (Kop Surat)
  if (ast.institutionHeader?.orgName) {
    drawParagraph(ast.institutionHeader.orgName.toUpperCase(), {
      size: 13,
      bold: true,
      align: isModern ? "left" : "center",
      color: [17, 24, 39],
      spaceAfter: 1,
    });
    if (ast.institutionHeader.subLine) {
      drawParagraph(ast.institutionHeader.subLine, {
        size: 9.5,
        align: isModern ? "left" : "center",
        color: [82, 82, 91],
        spaceAfter: 1,
      });
    }
    if (ast.institutionHeader.addressLine) {
      drawParagraph(ast.institutionHeader.addressLine, {
        size: 8.5,
        align: isModern ? "left" : "center",
        color: [113, 113, 122],
        spaceAfter: 2,
      });
    }
    doc.setDrawColor(11, 37, 69);
    doc.setLineWidth(0.75);
    doc.line(marginX, y, marginX + maxWidth, y);
    doc.setLineWidth(0.25);
    doc.line(marginX, y + 1.1, marginX + maxWidth, y + 1.1);
    y += 5;
  }

  // 2. Date/Place line
  if (ast.datePlaceLine) {
    drawParagraph(ast.datePlaceLine, { align: "right", spaceAfter: 4 });
  }

  // 3. Title + Subtitle + Nomor
  drawParagraph(ast.title.toUpperCase(), {
    size: isModern ? 14 : 13,
    bold: true,
    align: isModern ? "left" : "center",
    color: [17, 24, 39],
    spaceAfter: ast.subtitle || ast.documentNumber ? 1.5 : 3,
  });

  if (ast.subtitle) {
    drawParagraph(ast.subtitle, {
      size: 10.5,
      bold: !isModern,
      align: isModern ? "left" : "center",
      color: [82, 82, 91],
      spaceAfter: ast.documentNumber ? 1 : 3,
    });
  }

  if (ast.documentNumber) {
    drawParagraph(ast.documentNumber, {
      size: 9.5,
      align: isModern ? "left" : "center",
      color: [82, 82, 91],
      spaceAfter: 2,
    });
  }

  // Title underline divider
  doc.setDrawColor(17, 24, 39);
  doc.setLineWidth(0.5);
  doc.line(marginX, y, marginX + maxWidth, y);
  if (!isModern) {
    doc.setLineWidth(0.2);
    doc.line(marginX, y + 1, marginX + maxWidth, y + 1);
    y += 1.5;
  }
  y += 5;

  // 4. Metadata Table
  if (ast.metadataTable && ast.metadataTable.length > 0) {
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
        cleanPdf(m.label),
        cleanPdf(m.value),
      ]),
    });
    const lastY = (doc as unknown as { lastAutoTable?: { finalY?: number } })
      .lastAutoTable?.finalY;
    y = (lastY ?? y + 16) + 5;
  }

  // 4b. Konsiderans (Menimbang / Mengingat) for Naskah Dinas & Keputusan
  if (ast.konsiderans?.menimbang && ast.konsiderans.menimbang.length > 0) {
    ensureSpace(26);
    drawParagraph("MENIMBANG :", {
      size: bodySize,
      bold: true,
      align: "left",
      color: [11, 37, 69],
      spaceAfter: 1.5,
    });
    ast.konsiderans.menimbang.forEach((item, idx) => {
      const marker = `${String.fromCharCode(97 + (idx % 26))}.`;
      ensureSpace(lineH * 1.5);
      doc.setFont(fontFamily, "normal");
      doc.setFontSize(bodySize);
      doc.setTextColor(24, 24, 27);
      doc.text(marker, marginX + 4, y);
      drawParagraph(item, {
        x: marginX + 12,
        width: maxWidth - 12,
        align: "justify",
        spaceAfter: 1.6,
      });
    });
    y += 1.5;
  }

  if (ast.konsiderans?.mengingat && ast.konsiderans.mengingat.length > 0) {
    ensureSpace(26);
    drawParagraph("MENGINGAT :", {
      size: bodySize,
      bold: true,
      align: "left",
      color: [11, 37, 69],
      spaceAfter: 1.5,
    });
    ast.konsiderans.mengingat.forEach((item, idx) => {
      const marker = `${idx + 1}.`;
      ensureSpace(lineH * 1.5);
      doc.setFont(fontFamily, "normal");
      doc.setFontSize(bodySize);
      doc.setTextColor(24, 24, 27);
      doc.text(marker, marginX + 4, y);
      drawParagraph(item, {
        x: marginX + 12,
        width: maxWidth - 12,
        align: "justify",
        spaceAfter: 1.6,
      });
    });
    y += 2;
  }

  // 4c. Dedicated DASAR HUKUM section (when provided and not duplicated inside Mengingat)
  if (
    ast.legalBasis &&
    ast.legalBasis.length > 0 &&
    !(ast.konsiderans?.mengingat && ast.konsiderans.mengingat.length > 0)
  ) {
    ensureSpace(28);
    drawParagraph("DASAR HUKUM", {
      size: bodySize,
      bold: true,
      align: "left",
      color: [11, 37, 69],
      spaceAfter: 1.5,
    });
    ast.legalBasis.forEach((lb, idx) => {
      const text = [
        cleanPdf(lb.regulation),
        lb.article ? `(${cleanPdf(lb.article)})` : "",
        lb.relevance ? `— ${cleanPdf(lb.relevance)}` : "",
      ]
        .filter(Boolean)
        .join(" ");
      ensureSpace(lineH * 1.5);
      doc.setFont(fontFamily, "bold");
      doc.setFontSize(bodySize - 0.5);
      doc.setTextColor(11, 37, 69);
      doc.text(`${idx + 1}.`, marginX, y);
      drawParagraph(text, {
        x: marginX + 8,
        width: maxWidth - 8,
        size: bodySize - 0.5,
        align: "justify",
        spaceAfter: 1.5,
      });
    });
    y += 2;
  }

  // Helper to render AST blocks
  const renderBlocks = (blocks: DocumentBlock[]) => {
    for (const block of blocks) {
      switch (block.type) {
        case "heading_pasal": {
          // Reserve space for heading + at least 20mm of body text (no orphaned headings!)
          ensureSpace(32);
          y += 2;
          drawParagraph(block.numberLabel.toUpperCase(), {
            size: bodySize,
            bold: true,
            align: isModern ? "left" : "center",
            color: [17, 24, 39],
            spaceAfter: block.title ? 0.8 : 2.5,
          });
          if (block.title) {
            drawParagraph(block.title.toUpperCase(), {
              size: bodySize,
              bold: true,
              align: isModern ? "left" : "center",
              color: [17, 24, 39],
              spaceAfter: 2.8,
            });
          }
          break;
        }

        case "heading_section": {
          const lvl = block.level ?? 2;
          ensureSpace(26);
          y += lvl === 1 ? 2.5 : 1.5;
          drawParagraph(block.text, {
            size: lvl === 1 ? bodySize + 1 : bodySize,
            bold: true,
            align: "left",
            color: [17, 24, 39],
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
            ? `${sanitizeLegalText(block.boldLead)} ${sanitizeLegalText(block.text)}`
            : sanitizeLegalText(block.text);
          drawParagraph(full, {
            align: block.align ?? "justify",
            spaceAfter: 2.4,
          });
          break;
        }

        case "parties_block": {
          block.parties.forEach((p, idx) => {
            const marker = `${idx + 1}.`;
            const body = `${sanitizeLegalText(p.name)}, ${sanitizeLegalText(p.details)}. ${sanitizeLegalText(p.capacity)} (untuk selanjutnya disebut sebagai "${sanitizeLegalText(p.role)}").`;
            ensureSpace(lineH * 2);
            doc.setFont(fontFamily, "bold");
            doc.setFontSize(bodySize);
            doc.setTextColor(24, 24, 27);
            doc.text(marker, marginX, y);
            drawParagraph(body, {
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
            const body = `"${sanitizeLegalText(item.term)}" berarti ${sanitizeLegalText(item.definition)}`;
            ensureSpace(lineH * 2);
            doc.setFont(fontFamily, "normal");
            doc.setFontSize(bodySize);
            doc.setTextColor(24, 24, 27);
            doc.text(marker, marginX, y);
            drawParagraph(body, {
              x: marginX + 8,
              width: maxWidth - 8,
              align: "justify",
              spaceAfter: 2,
            });
          });
          break;
        }

        case "numbered_list": {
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
            drawParagraph(item.text, {
              x: marginX + 9,
              width: maxWidth - 9,
              align: "justify",
              spaceAfter: 1.8,
            });
            item.subItems?.forEach((sub, sIdx) => {
              const subMarker = `${String.fromCharCode(97 + (sIdx % 26))}.`;
              ensureSpace(lineH);
              doc.setFont(fontFamily, "normal");
              doc.text(subMarker, marginX + 9, y);
              drawParagraph(sub, {
                x: marginX + 16,
                width: maxWidth - 16,
                align: "justify",
                spaceAfter: 1.4,
              });
            });
          });
          break;
        }

        case "table": {
          const safeHeaders = Array.isArray(block.headers)
            ? block.headers.map(cleanPdf)
            : [];
          const safeRows = Array.isArray(block.rows)
            ? block.rows.map((r) =>
                Array.isArray(r) ? r.map(cleanPdf) : [cleanPdf(r)]
              )
            : [];

          if (safeHeaders.length === 0 && safeRows.length === 0) {
            break;
          }

          if (block.caption) {
            ensureSpace(22);
            drawParagraph(block.caption, {
              size: 9.5,
              bold: true,
              align: "left",
              color: [17, 24, 39],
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
            alternateRowStyles: isModern
              ? { fillColor: [248, 250, 252] }
              : undefined,
          });
          const lastY = (
            doc as unknown as { lastAutoTable?: { finalY?: number } }
          ).lastAutoTable?.finalY;
          y = (lastY ?? y + 14) + 4.5;
          break;
        }

        case "callout": {
          const lines = doc.splitTextToSize(
            sanitizeLegalText(block.text),
            maxWidth - 10
          ) as string[];
          const boxH =
            lines.length * (9.2 * 0.48) + (block.title ? 9 : 5) + 3;
          ensureSpace(boxH + 4);
          const bg: [number, number, number] =
            block.tone === "risk" ? [254, 242, 242] : [248, 248, 247];
          const bar: [number, number, number] =
            block.tone === "risk" ? [153, 27, 27] : [17, 24, 39];

          doc.setFillColor(bg[0], bg[1], bg[2]);
          doc.setDrawColor(212, 212, 208);
          doc.setLineWidth(0.2);
          doc.rect(marginX, y - 2, maxWidth, boxH, "FD");
          doc.setFillColor(bar[0], bar[1], bar[2]);
          doc.rect(marginX, y - 2, 1.5, boxH, "F");

          y += 2.5;
          if (block.title) {
            drawParagraph(block.title, {
              x: marginX + 5,
              width: maxWidth - 10,
              size: 9.2,
              bold: true,
              align: "left",
              color: bar,
              spaceAfter: 1,
            });
          }
          drawParagraph(block.text, {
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
          doc.text(cleanPdf(block.label).toUpperCase(), marginX, y);
          doc.text(":", marginX + 28, y);
          drawParagraph(block.text, {
            x: marginX + 32,
            width: maxWidth - 32,
            align: "justify",
            spaceAfter: 2.4,
          });
          break;
        }

        case "divider": {
          ensureSpace(6);
          doc.setDrawColor(212, 212, 208);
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

  renderBlocks(ast.blocks);

  // 5. Closing Text + Unbreakable 2-Column Signature Block (~58mm guard)
  if (ast.closingText) {
    ensureSpace(24);
    y += 2;
    drawParagraph(ast.closingText, { align: "justify", spaceAfter: 5 });
  }

  if (ast.signatures.length > 0) {
    ensureSpace(64);
    if (ast.signaturePlaceDate) {
      drawParagraph(ast.signaturePlaceDate, {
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
      doc.setTextColor(17, 24, 39);
      doc.text(sanitizeLegalText(sig.roleLabel).toUpperCase(), centerX, sy, {
        align: "center",
      });
      sy += 4.5;

      if (sig.organization) {
        doc.setFont(fontFamily, "normal");
        doc.setFontSize(9);
        doc.setTextColor(82, 82, 91);
        const orgLines = doc.splitTextToSize(
          sanitizeLegalText(sig.organization),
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

      const nameStr = sanitizeLegalText(sig.name);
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
      doc.text(sanitizeLegalText(sig.title), centerX, sy, { align: "center" });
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

  // Optional Witnesses
  if (ast.witnesses && ast.witnesses.length > 0) {
    ensureSpace(32);
    drawParagraph("SAKSI-SAKSI", {
      size: 9,
      bold: true,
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
      doc.text(sanitizeLegalText(w.roleLabel), cx, startY, { align: "center" });
      doc.setTextColor(24, 24, 27);
      doc.text(`( ${sanitizeLegalText(w.name)} )`, cx, startY + 14, {
        align: "center",
      });
    });
    y = startY + 20;
  }

  // Optional Tembusan (bottom-left numbered list)
  if (ast.tembusan && ast.tembusan.length > 0) {
    ensureSpace(24);
    y += 4;
    drawParagraph("Tembusan:", {
      size: 9.5,
      bold: true,
      align: "left",
      color: [11, 37, 69],
      spaceAfter: 1.5,
    });
    ast.tembusan.forEach((t, idx) => {
      drawParagraph(`${idx + 1}. ${cleanPdf(t)}`, {
        size: 9,
        align: "left",
        color: [71, 85, 105],
        spaceAfter: 1,
      });
    });
  }

  // 6. Appendices (fresh page per Lampiran)
  if (ast.appendices && ast.appendices.length > 0) {
    for (const app of ast.appendices) {
      doc.addPage();
      y = marginTop;
      drawParagraph(app.title.toUpperCase(), {
        size: 12,
        bold: true,
        align: isModern ? "left" : "center",
        color: [11, 37, 69],
        spaceAfter: 2,
      });
      doc.setDrawColor(11, 37, 69);
      doc.setLineWidth(0.35);
      doc.line(marginX, y, marginX + maxWidth, y);
      y += 5;
      renderBlocks(app.blocks);
    }
  }

  // 7. Running Header (Page 2+) & Clean Footer on EVERY page
  const totalPages = doc.getNumberOfPages();
  const headerTitle = cleanPdf(ast.title).slice(0, 72);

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

export async function exportLegalPdf(
  ast: LegalDocumentAST,
  customFilename?: string
): Promise<void> {
  const blob = await buildLegalPdfBlob(ast);
  const filename = sanitizeDownloadFilename(
    customFilename || ast.title || "Dokumen_Hukum_LexaNusa",
    "pdf"
  );
  triggerBlobDownload(blob, filename);
}
