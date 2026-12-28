"use client";

import { parseInlineSegments, stripUnmatchedAsterisks } from "@/lib/inline-markdown";
import { sanitizeLegalText } from "@/lib/document-normalizer";
import {
  getInstitutionalPrintProfile,
  shouldRenderEnterpriseCover,
} from "@/lib/legal-print-renderer";
import {
  sanitizeDownloadFilename,
  stripXmlControlChars,
  triggerBlobDownload,
} from "@/lib/safe-download";
import type {
  DocumentBlock,
  LegalDocumentAST,
  SignatureParty,
} from "@/types/document-ast";

function cleanDocxText(value: unknown): string {
  return stripXmlControlChars(stripUnmatchedAsterisks(sanitizeLegalText(String(value ?? ""))));
}

function safeWidthsPercent(
  colCount: number,
  requested?: number[]
): number[] {
  const safeCols = Math.max(1, colCount);
  if (
    Array.isArray(requested) &&
    requested.length === safeCols &&
    requested.every((n) => typeof n === "number" && Number.isFinite(n) && n > 0)
  ) {
    const sum = requested.reduce((a, b) => a + b, 0);
    if (sum > 0) {
      return requested.map((n) => Math.max(5, Math.round((n / sum) * 100)));
    }
  }
  const base = Math.max(5, Math.floor(100 / safeCols));
  return Array.from({ length: safeCols }, () => base);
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

export async function buildLegalDocxBlob(
  ast: LegalDocumentAST
): Promise<Blob> {
  const docx = await import("docx");

  const {
    AlignmentType,
    BorderStyle,
    Document,
    Footer,
    Header,
    HeadingLevel,
    Packer,
    PageNumber,
    Paragraph,
    ShadingType,
    Table,
    TableCell,
    TableRow,
    TabStopPosition,
    TabStopType,
    TextRun,
    UnderlineType,
    WidthType,
  } = docx;

  const isAcademicBook =
    ast.documentLayout === "academic_book" ||
    ast.category === "naskah_akademik";
  const printProfile = getInstitutionalPrintProfile(ast);
  const showEnterpriseCover = shouldRenderEnterpriseCover(ast);
  const isModern = !isAcademicBook && !printProfile.isMinistry && ast.stylePreset === "korporat_modern";
  const isDinas = printProfile.isMinistry || ast.stylePreset === "naskah_dinas";
  const fontFamily = printProfile.isMinistry
    ? "Bookman Old Style"
    : "Times New Roman";
  const baseSize = 24; // Official 12pt across Ministry, Law Firm, Court & Notary
  const baseLine = printProfile.isMinistry ? 348 : 360; // 1.45–1.5 line spacing
  const accentColor = "0B2545";
  const mutedColor = "64748B";
  const borderColor = "CBD5E1";

  const buildInlineRuns = (
    raw: string,
    opts?: { size?: number; color?: string; forceBold?: boolean }
  ): InstanceType<typeof TextRun>[] => {
    const segs = parseInlineSegments(stripXmlControlChars(String(raw ?? "")));
    return segs.map(
      (s) =>
        new TextRun({
          text: s.text,
          bold: Boolean(opts?.forceBold || s.bold),
          italics: Boolean(s.italic),
          font: fontFamily,
          size: opts?.size ?? baseSize,
          color: opts?.color,
        })
    );
  };

  const thinBorder = {
    style: BorderStyle.SINGLE,
    size: 4,
    color: borderColor,
  };

  const noBorder = {
    style: BorderStyle.NONE,
    size: 0,
    color: "FFFFFF",
  };

  const cellBorders = {
    top: thinBorder,
    bottom: thinBorder,
    left: thinBorder,
    right: thinBorder,
  };

  const noBorders = {
    top: noBorder,
    bottom: noBorder,
    left: noBorder,
    right: noBorder,
  };

  type DocChild = InstanceType<typeof Paragraph> | InstanceType<typeof Table>;
  const children: DocChild[] = [];

  // 0. Authentic Executive Cover Page (Pleidoi, Memori Kasasi, Legal Opinion, Audit LHA, Naskah Akademik)
  if (showEnterpriseCover && !isAcademicBook) {
    const coverOrg = cleanDocxText(
      ast.institutionHeader?.orgName || "KANTOR HUKUM / PENASIHAT HUKUM"
    ).toUpperCase();
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 400, after: 120 },
        border: {
          top: { style: BorderStyle.DOUBLE, size: 12, color: accentColor },
        },
        children: [
          new TextRun({
            text: coverOrg,
            bold: true,
            font: fontFamily,
            size: 26,
            color: accentColor,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 1400, after: 200 },
        children: [
          new TextRun({
            text: cleanDocxText(ast.title).toUpperCase(),
            bold: true,
            font: fontFamily,
            size: 34,
            color: accentColor,
          }),
        ],
      })
    );
    if (ast.subtitle) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 160 },
          children: [
            new TextRun({
              text: cleanDocxText(ast.subtitle),
              bold: true,
              font: fontFamily,
              size: 24,
              color: "1E293B",
            }),
          ],
        })
      );
    }
    if (ast.documentNumber) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 600 },
          children: [
            new TextRun({
              text: cleanDocxText(ast.documentNumber),
              font: fontFamily,
              size: 22,
              color: "334155",
            }),
          ],
        })
      );
    }
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 2400, after: 80 },
        children: [
          new TextRun({
            text: coverOrg,
            bold: true,
            font: fontFamily,
            size: 22,
            color: accentColor,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 160 },
        border: {
          bottom: { style: BorderStyle.DOUBLE, size: 12, color: accentColor },
        },
        children: [
          new TextRun({
            text: cleanDocxText(
              ast.datePlaceLine || ast.coverYear || String(new Date().getFullYear())
            ),
            font: fontFamily,
            size: 22,
            color: mutedColor,
          }),
        ],
      }),
      new Paragraph({
        pageBreakBefore: true,
        children: [],
      })
    );
  }

  // 1. Institution Header (Kop Surat — omitted on Notarial Deed Concepts per UUJN)
  if (ast.documentLayout !== "notarial_deed" && ast.institutionHeader?.orgName) {
    children.push(
      new Paragraph({
        alignment: isModern ? AlignmentType.LEFT : AlignmentType.CENTER,
        spacing: { after: 40 },
        children: [
          new TextRun({
            text: sanitizeLegalText(ast.institutionHeader.orgName).toUpperCase(),
            bold: true,
            font: fontFamily,
            size: 26,
            color: accentColor,
          }),
        ],
      })
    );
    if (ast.institutionHeader.subLine) {
      children.push(
        new Paragraph({
          alignment: isModern ? AlignmentType.LEFT : AlignmentType.CENTER,
          spacing: { after: 30 },
          children: [
            new TextRun({
              text: sanitizeLegalText(ast.institutionHeader.subLine),
              font: fontFamily,
              size: 19,
              color: "52525B",
            }),
          ],
        })
      );
    }
    if (ast.institutionHeader.addressLine) {
      children.push(
        new Paragraph({
          alignment: isModern ? AlignmentType.LEFT : AlignmentType.CENTER,
          spacing: { after: 120 },
          border: {
            bottom: {
              style: isDinas ? BorderStyle.DOUBLE : BorderStyle.SINGLE,
              size: isDinas ? 12 : 6,
              color: accentColor,
            },
          },
          children: [
            new TextRun({
              text: sanitizeLegalText(ast.institutionHeader.addressLine),
              font: fontFamily,
              size: 17,
              color: mutedColor,
            }),
          ],
        })
      );
    }
  }

  // 2. Date/Place line (for letters/litigation)
  if (ast.datePlaceLine) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { after: 160 },
        children: [
          new TextRun({
            text: sanitizeLegalText(ast.datePlaceLine),
            font: fontFamily,
            size: baseSize,
          }),
        ],
      })
    );
  }

  // 3. Document Title + Subtitle + Nomor
  children.push(
    new Paragraph({
      alignment: isModern ? AlignmentType.LEFT : AlignmentType.CENTER,
      keepNext: true,
      spacing: { before: 60, after: ast.subtitle || ast.documentNumber ? 60 : 180 },
      border:
        !ast.subtitle && !ast.documentNumber
          ? {
              bottom: {
                style: isModern ? BorderStyle.SINGLE : BorderStyle.DOUBLE,
                size: isModern ? 8 : 10,
                color: accentColor,
              },
            }
          : undefined,
      children: [
        new TextRun({
          text: sanitizeLegalText(ast.title).toUpperCase(),
          bold: true,
          font: fontFamily,
          size: isModern ? 28 : 26,
          color: accentColor,
        }),
      ],
    })
  );

  if (ast.subtitle) {
    children.push(
      new Paragraph({
        alignment: isModern ? AlignmentType.LEFT : AlignmentType.CENTER,
        keepNext: true,
        spacing: { after: ast.documentNumber ? 40 : 160 },
        children: [
          new TextRun({
            text: sanitizeLegalText(ast.subtitle),
            bold: !isModern,
            font: fontFamily,
            size: 21,
            color: "52525B",
          }),
        ],
      })
    );
  }

  if (ast.documentNumber) {
    children.push(
      new Paragraph({
        alignment: isModern ? AlignmentType.LEFT : AlignmentType.CENTER,
        keepNext: true,
        spacing: { after: 200 },
        border: {
          bottom: {
            style: isModern ? BorderStyle.SINGLE : BorderStyle.DOUBLE,
            size: isModern ? 6 : 10,
            color: accentColor,
          },
        },
        children: [
          new TextRun({
            text: sanitizeLegalText(ast.documentNumber),
            font: fontFamily,
            size: 20,
            color: "52525B",
          }),
        ],
      })
    );
  }

  // 4. Metadata Table (Memo / LHA / Litigation)
  if (ast.metadataTable && ast.metadataTable.length > 0) {
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: ast.metadataTable.map(
          (row) =>
            new TableRow({
              cantSplit: true,
              children: [
                new TableCell({
                  width: { size: 28, type: WidthType.PERCENTAGE },
                  shading: { type: ShadingType.CLEAR, fill: "F4F4F2" },
                  borders: cellBorders,
                  margins: { top: 90, bottom: 90, left: 120, right: 120 },
                  children: [
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: sanitizeLegalText(row.label),
                          bold: true,
                          font: fontFamily,
                          size: 19,
                          color: accentColor,
                        }),
                      ],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: 72, type: WidthType.PERCENTAGE },
                  borders: cellBorders,
                  margins: { top: 90, bottom: 90, left: 120, right: 120 },
                  children: [
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: sanitizeLegalText(row.value),
                          font: fontFamily,
                          size: 19,
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            })
        ),
      }),
      new Paragraph({ spacing: { after: 160 }, children: [] })
    );
  }

  // 4b. Konsiderans (Menimbang / Mengingat)
  if (ast.konsiderans?.menimbang && ast.konsiderans.menimbang.length > 0) {
    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 120, after: 80 },
        children: [
          new TextRun({
            text: "MENIMBANG :",
            bold: true,
            font: fontFamily,
            size: baseSize,
            color: accentColor,
          }),
        ],
      })
    );
    ast.konsiderans.menimbang.forEach((m, idx) => {
      children.push(
        new Paragraph({
          alignment: AlignmentType.BOTH,
          spacing: { after: 80, line: baseLine },
          indent: { left: 460, hanging: 460 },
          children: [
            new TextRun({
              text: `${String.fromCharCode(97 + (idx % 26))}.\t`,
              font: fontFamily,
              size: baseSize,
            }),
            new TextRun({
              text: cleanDocxText(m),
              font: fontFamily,
              size: baseSize,
            }),
          ],
        })
      );
    });
  }

  if (ast.konsiderans?.mengingat && ast.konsiderans.mengingat.length > 0) {
    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 140, after: 80 },
        children: [
          new TextRun({
            text: "MENGINGAT :",
            bold: true,
            font: fontFamily,
            size: baseSize,
            color: accentColor,
          }),
        ],
      })
    );
    ast.konsiderans.mengingat.forEach((m, idx) => {
      children.push(
        new Paragraph({
          alignment: AlignmentType.BOTH,
          spacing: { after: 80, line: baseLine },
          indent: { left: 460, hanging: 460 },
          children: [
            new TextRun({
              text: `${idx + 1}.\t`,
              font: fontFamily,
              size: baseSize,
            }),
            new TextRun({
              text: cleanDocxText(m),
              font: fontFamily,
              size: baseSize,
            }),
          ],
        })
      );
    });
  }

  // 4c. Dedicated DASAR HUKUM section (when provided and not duplicated inside Mengingat)
  if (
    ast.legalBasis &&
    ast.legalBasis.length > 0 &&
    !(ast.konsiderans?.mengingat && ast.konsiderans.mengingat.length > 0)
  ) {
    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 160, after: 80 },
        children: [
          new TextRun({
            text: "DASAR HUKUM",
            bold: true,
            font: fontFamily,
            size: baseSize,
            color: accentColor,
          }),
        ],
      })
    );
    ast.legalBasis.forEach((lb, idx) => {
      const part = [
        cleanDocxText(lb.regulation),
        lb.article ? `(${cleanDocxText(lb.article)})` : "",
        lb.relevance ? `— ${cleanDocxText(lb.relevance)}` : "",
      ]
        .filter(Boolean)
        .join(" ");
      children.push(
        new Paragraph({
          alignment: AlignmentType.BOTH,
          spacing: { after: 70, line: baseLine },
          indent: { left: 420, hanging: 420 },
          children: [
            new TextRun({
              text: `${idx + 1}.\t`,
              bold: true,
              font: fontFamily,
              size: baseSize - 1,
            }),
            new TextRun({
              text: part,
              font: fontFamily,
              size: baseSize - 1,
            }),
          ],
        })
      );
    });
  }

  // Helper to render AST blocks
  const appendBlocks = (blocks: DocumentBlock[]) => {
    for (const block of blocks) {
      switch (block.type) {
        case "heading_pasal": {
          children.push(
            new Paragraph({
              alignment: isModern ? AlignmentType.LEFT : AlignmentType.CENTER,
              keepNext: true,
              spacing: { before: 260, after: block.title ? 30 : 120 },
              children: [
                new TextRun({
                  text: sanitizeLegalText(block.numberLabel).toUpperCase(),
                  bold: true,
                  font: fontFamily,
                  size: baseSize,
                  color: accentColor,
                }),
              ],
            })
          );
          if (block.title) {
            children.push(
              new Paragraph({
                alignment: isModern ? AlignmentType.LEFT : AlignmentType.CENTER,
                keepNext: true,
                spacing: { before: 0, after: 120 },
                children: [
                  new TextRun({
                    text: sanitizeLegalText(block.title).toUpperCase(),
                    bold: true,
                    font: fontFamily,
                    size: baseSize,
                    color: accentColor,
                  }),
                ],
              })
            );
          }
          break;
        }

        case "heading_section": {
          const lvl = block.level ?? 2;
          const headingLevel =
            lvl === 1
              ? HeadingLevel.HEADING_1
              : lvl === 2
                ? HeadingLevel.HEADING_2
                : HeadingLevel.HEADING_3;
          children.push(
            new Paragraph({
              alignment: isAcademicBook && lvl === 1 ? AlignmentType.CENTER : AlignmentType.LEFT,
              heading: isAcademicBook ? headingLevel : undefined,
              pageBreakBefore: isAcademicBook && lvl === 1,
              keepNext: true,
              spacing: { before: lvl === 1 ? 240 : 180, after: 100 },
              border:
                isModern && lvl === 1
                  ? {
                      bottom: {
                        style: BorderStyle.SINGLE,
                        size: 6,
                        color: borderColor,
                      },
                    }
                  : undefined,
              children: [
                new TextRun({
                  text: cleanDocxText(block.text),
                  bold: true,
                  font: fontFamily,
                  size: lvl === 1 ? baseSize + 2 : baseSize,
                  color: accentColor,
                }),
              ],
            })
          );
          break;
        }

        case "paragraph": {
          const align =
            block.align === "center"
              ? AlignmentType.CENTER
              : block.align === "left"
                ? AlignmentType.LEFT
                : AlignmentType.BOTH;
          const runs: InstanceType<typeof TextRun>[] = [];
          if (block.boldLead) {
            runs.push(
              new TextRun({
                text: `${cleanDocxText(block.boldLead)} `,
                bold: true,
                font: fontFamily,
                size: baseSize,
              })
            );
          }
          runs.push(...buildInlineRuns(block.text));
          children.push(
            new Paragraph({
              alignment: align,
              spacing: { after: 120, line: baseLine },
              indent: block.indent ? { firstLine: 560 } : undefined,
              children: runs,
            })
          );
          break;
        }

        case "parties_block": {
          block.parties.forEach((party, idx) => {
            children.push(
              new Paragraph({
                alignment: AlignmentType.BOTH,
                spacing: { after: 120, line: baseLine },
                indent: { left: 420, hanging: 420 },
                children: [
                  new TextRun({
                    text: `${idx + 1}.\t`,
                    bold: true,
                    font: fontFamily,
                    size: baseSize,
                  }),
                  new TextRun({
                    text: sanitizeLegalText(party.name),
                    bold: true,
                    font: fontFamily,
                    size: baseSize,
                  }),
                  new TextRun({
                    text: `, ${sanitizeLegalText(party.details)}. ${sanitizeLegalText(party.capacity)} (untuk selanjutnya disebut sebagai "`,
                    font: fontFamily,
                    size: baseSize,
                  }),
                  new TextRun({
                    text: sanitizeLegalText(party.role),
                    bold: true,
                    font: fontFamily,
                    size: baseSize,
                  }),
                  new TextRun({
                    text: `").`,
                    font: fontFamily,
                    size: baseSize,
                  }),
                ],
              })
            );
          });
          break;
        }

        case "definition_list": {
          block.items.forEach((item, idx) => {
            children.push(
              new Paragraph({
                alignment: AlignmentType.BOTH,
                spacing: { after: 100, line: baseLine },
                indent: { left: 420, hanging: 420 },
                children: [
                  new TextRun({
                    text: `${idx + 1}.\t`,
                    font: fontFamily,
                    size: baseSize,
                  }),
                  new TextRun({
                    text: `"${sanitizeLegalText(item.term)}"`,
                    bold: true,
                    font: fontFamily,
                    size: baseSize,
                  }),
                  new TextRun({
                    text: ` berarti ${sanitizeLegalText(item.definition)}`,
                    font: fontFamily,
                    size: baseSize,
                  }),
                ],
              })
            );
          });
          break;
        }

        case "numbered_list": {
          block.items.forEach((item, idx) => {
            const marker = getListMarker(block.style, idx, item.label);
            children.push(
              new Paragraph({
                alignment: AlignmentType.BOTH,
                spacing: { after: 90, line: baseLine },
                indent: { left: 460, hanging: 460 },
                children: [
                  new TextRun({
                    text: `${marker}\t`,
                    bold: block.style === "parens_arabic",
                    font: fontFamily,
                    size: baseSize,
                  }),
                  ...buildInlineRuns(item.text),
                ],
              })
            );
            item.subItems?.forEach((sub, sIdx) => {
              children.push(
                new Paragraph({
                  alignment: AlignmentType.BOTH,
                  spacing: { after: 70, line: baseLine },
                  indent: { left: 860, hanging: 380 },
                  children: [
                    new TextRun({
                      text: `${String.fromCharCode(97 + (sIdx % 26))}.\t`,
                      font: fontFamily,
                      size: baseSize,
                    }),
                    ...buildInlineRuns(sub),
                  ],
                })
              );
            });
          });
          break;
        }

        case "table": {
          const safeHeaders = Array.isArray(block.headers)
            ? block.headers.map(cleanDocxText)
            : [];
          const safeRows = Array.isArray(block.rows)
            ? block.rows.map((r) =>
                Array.isArray(r) ? r.map(cleanDocxText) : [cleanDocxText(r)]
              )
            : [];

          if (safeHeaders.length === 0 && safeRows.length === 0) {
            break;
          }

          if (block.caption) {
            children.push(
              new Paragraph({
                keepNext: true,
                spacing: { before: 140, after: 60 },
                children: [
                  new TextRun({
                    text: cleanDocxText(block.caption),
                    bold: true,
                    font: fontFamily,
                    size: baseSize - 2,
                    color: accentColor,
                  }),
                ],
              })
            );
          }

          const maxRowCols = safeRows.reduce(
            (max, row) => Math.max(max, row.length),
            0
          );
          const colCount = Math.max(1, safeHeaders.length, maxRowCols);
          const widths = safeWidthsPercent(colCount, block.columnWidthsPercent);

          const tableRows: InstanceType<typeof TableRow>[] = [];
          if (safeHeaders.length > 0) {
            tableRows.push(
              new TableRow({
                tableHeader: true,
                cantSplit: true,
                children: Array.from({ length: colCount }, (_, cIdx) => (
                  new TableCell({
                    width: {
                      size: widths[cIdx] ?? Math.floor(100 / colCount),
                      type: WidthType.PERCENTAGE,
                    },
                    shading: { type: ShadingType.CLEAR, fill: "F3F3F1" },
                    borders: cellBorders,
                    margins: { top: 100, bottom: 100, left: 120, right: 120 },
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: safeHeaders[cIdx] || "-",
                            bold: true,
                            font: fontFamily,
                            size: 19,
                            color: accentColor,
                          }),
                        ],
                      }),
                    ],
                  })
                )),
              })
            );
          }

          safeRows.forEach((row, rIdx) => {
            const fill = isModern && rIdx % 2 === 1 ? "FAFAFA" : undefined;
            tableRows.push(
              new TableRow({
                cantSplit: true,
                children: Array.from({ length: colCount }, (_, cIdx) => (
                  new TableCell({
                    width: {
                      size: widths[cIdx] ?? Math.floor(100 / colCount),
                      type: WidthType.PERCENTAGE,
                    },
                    shading: fill
                      ? { type: ShadingType.CLEAR, fill }
                      : undefined,
                    borders: cellBorders,
                    margins: { top: 90, bottom: 90, left: 120, right: 120 },
                    children: [
                      new Paragraph({
                        spacing: { line: 260 },
                        children: [
                          new TextRun({
                            text: sanitizeLegalText(row[cIdx] ?? "-"),
                            font: fontFamily,
                            size: 19,
                          }),
                        ],
                      }),
                    ],
                  })
                )),
              })
            );
          });

          if (tableRows.length > 0) {
            children.push(
              new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                rows: tableRows,
              }),
              new Paragraph({ spacing: { after: 140 }, children: [] })
            );
          }
          break;
        }

        case "callout": {
          const fill =
            block.tone === "risk"
              ? "FEF2F2"
              : block.tone === "info"
                ? "F4F4F2"
                : "F8F8F7";
          const leftColor =
            block.tone === "risk" ? "991B1B" : accentColor;
          children.push(
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: [
                new TableRow({
                  cantSplit: true,
                  children: [
                    new TableCell({
                      width: { size: 100, type: WidthType.PERCENTAGE },
                      shading: { type: ShadingType.CLEAR, fill },
                      borders: {
                        top: thinBorder,
                        bottom: thinBorder,
                        right: thinBorder,
                        left: {
                          style: BorderStyle.SINGLE,
                          size: 18,
                          color: leftColor,
                        },
                      },
                      margins: { top: 120, bottom: 120, left: 160, right: 160 },
                      children: [
                        ...(block.title
                          ? [
                              new Paragraph({
                                spacing: { after: 60 },
                                children: [
                                  new TextRun({
                                    text: sanitizeLegalText(block.title),
                                    bold: true,
                                    font: fontFamily,
                                    size: 19,
                                    color: leftColor,
                                  }),
                                ],
                              }),
                            ]
                          : []),
                        new Paragraph({
                          alignment: AlignmentType.BOTH,
                          spacing: { line: 270 },
                          children: [
                            new TextRun({
                              text: sanitizeLegalText(block.text),
                              font: fontFamily,
                              size: 19,
                            }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
            new Paragraph({ spacing: { after: 140 }, children: [] })
          );
          break;
        }

        case "diktum": {
          children.push(
            new Paragraph({
              alignment: AlignmentType.BOTH,
              spacing: { before: 120, after: 100, line: baseLine },
              indent: { left: 1600, hanging: 1600 },
              children: [
                new TextRun({
                  text: `${cleanDocxText(block.label).toUpperCase()}\t: `,
                  bold: true,
                  font: fontFamily,
                  size: baseSize,
                  color: accentColor,
                }),
                new TextRun({
                  text: cleanDocxText(block.text),
                  font: fontFamily,
                  size: baseSize,
                }),
              ],
            })
          );
          break;
        }

        case "divider": {
          children.push(
            new Paragraph({
              spacing: { before: 100, after: 140 },
              border: {
                bottom: {
                  style: BorderStyle.SINGLE,
                  size: 6,
                  color: borderColor,
                },
              },
              children: [],
            })
          );
          break;
        }

        case "page_break": {
          children.push(
            new Paragraph({ pageBreakBefore: true, children: [] })
          );
          break;
        }
      }
    }
  };

  if (isAcademicBook) {
    // Replace top header/title children with clean BPHN Book Cover + Kata Pengantar + Daftar Isi
    children.length = 0;
    const cleanMainTitle = cleanDocxText(ast.title).toUpperCase();
    const coverSub = cleanMainTitle.replace(/^NASKAH\s+AKADEMIK\s*/i, "").trim();
    const orgName =
      cleanDocxText(ast.institutionHeader?.orgName) ||
      "[NAMA INSTANSI / LEMBAGA PENYUSUN]";
    const coverYear = ast.coverYear || String(new Date().getFullYear());

    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 1600, after: 320 },
        children: [
          new TextRun({
            text: "NASKAH AKADEMIK",
            bold: true,
            font: fontFamily,
            size: 40,
            color: accentColor,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 2800 },
        children: [
          new TextRun({
            text: coverSub || "RANCANGAN PERATURAN PERUNDANG-UNDANGAN",
            bold: true,
            font: fontFamily,
            size: 30,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: orgName.toUpperCase(),
            bold: true,
            font: fontFamily,
            size: 26,
            color: accentColor,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: coverYear,
            bold: true,
            font: fontFamily,
            size: 24,
            color: accentColor,
          }),
        ],
      }),
      // KATA PENGANTAR
      new Paragraph({
        pageBreakBefore: true,
        alignment: AlignmentType.CENTER,
        heading: HeadingLevel.HEADING_1,
        spacing: { after: 240 },
        children: [
          new TextRun({
            text: "KATA PENGANTAR",
            bold: true,
            font: fontFamily,
            size: 28,
            color: accentColor,
          }),
        ],
      })
    );

    if (ast.prefaceBlocks && ast.prefaceBlocks.length > 0) {
      appendBlocks(ast.prefaceBlocks);
    }

    // DAFTAR ISI outline
    children.push(
      new Paragraph({
        pageBreakBefore: true,
        alignment: AlignmentType.CENTER,
        heading: HeadingLevel.HEADING_1,
        spacing: { after: 200 },
        children: [
          new TextRun({
            text: "DAFTAR ISI",
            bold: true,
            font: fontFamily,
            size: 28,
            color: accentColor,
          }),
        ],
      })
    );

    const outlineHeadings = ast.blocks
      .filter((b): b is Extract<DocumentBlock, { type: "heading_section" }> => b.type === "heading_section");
    outlineHeadings.forEach((h) => {
      const indent = (h.level ?? 2) === 1 ? 0 : (h.level ?? 2) === 2 ? 360 : 720;
      children.push(
        new Paragraph({
          indent: indent ? { left: indent } : undefined,
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: cleanDocxText(h.text),
              bold: (h.level ?? 2) === 1,
              font: fontFamily,
              size: 21,
            }),
          ],
        })
      );
    });
    if (ast.bibliographyBlocks && ast.bibliographyBlocks.length > 0) {
      children.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: "DAFTAR PUSTAKA",
              bold: true,
              font: fontFamily,
              size: 21,
            }),
          ],
        })
      );
    }

    appendBlocks(ast.blocks);

    if (ast.bibliographyBlocks && ast.bibliographyBlocks.length > 0) {
      children.push(
        new Paragraph({
          pageBreakBefore: true,
          alignment: AlignmentType.CENTER,
          heading: HeadingLevel.HEADING_1,
          spacing: { after: 240 },
          children: [
            new TextRun({
              text: "DAFTAR PUSTAKA",
              bold: true,
              font: fontFamily,
              size: 28,
              color: accentColor,
            }),
          ],
        })
      );
      appendBlocks(ast.bibliographyBlocks);
    }
  } else {
    appendBlocks(ast.blocks);
  }

  // 5. Closing Text
  if (ast.closingText) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.BOTH,
        keepNext: true,
        spacing: { before: 180, after: 180, line: baseLine },
        children: [
          new TextRun({
            text: sanitizeLegalText(ast.closingText),
            font: fontFamily,
            size: baseSize,
          }),
        ],
      })
    );
  }

  // 6. Signature Place & Date
  if (ast.signaturePlaceDate) {
    children.push(
      new Paragraph({
        alignment:
          ast.signatures.length === 1
            ? AlignmentType.RIGHT
            : AlignmentType.CENTER,
        keepNext: true,
        spacing: { before: 80, after: 160 },
        children: [
          new TextRun({
            text: sanitizeLegalText(ast.signaturePlaceDate),
            font: fontFamily,
            size: baseSize,
          }),
        ],
      })
    );
  }

  // 7. Unbreakable 2-Column Signature Block
  const buildSignatureCell = (sig?: SignatureParty) => {
    if (!sig) {
      return new TableCell({
        width: { size: 50, type: WidthType.PERCENTAGE },
        borders: noBorders,
        children: [new Paragraph({ children: [] })],
      });
    }
    return new TableCell({
      width: { size: 50, type: WidthType.PERCENTAGE },
      borders: noBorders,
      margins: { top: 80, bottom: 80, left: 100, right: 100 },
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 30 },
          children: [
            new TextRun({
              text: sanitizeLegalText(sig.roleLabel).toUpperCase(),
              bold: true,
              font: fontFamily,
              size: 20,
              color: accentColor,
            }),
          ],
        }),
        ...(sig.organization
          ? [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 160 },
                children: [
                  new TextRun({
                    text: sanitizeLegalText(sig.organization),
                    font: fontFamily,
                    size: 19,
                  }),
                ],
              }),
            ]
          : [new Paragraph({ spacing: { after: 160 }, children: [] })]),
        ...(sig.showMaterai
          ? [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 120, after: 220 },
                children: [
                  new TextRun({
                    text: "[ Meterai Rp10.000 ]",
                    font: fontFamily,
                    size: 16,
                    color: mutedColor,
                  }),
                ],
              }),
            ]
          : [
              new Paragraph({
                spacing: { before: 240, after: 240 },
                children: [],
              }),
            ]),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 20 },
          children: [
            new TextRun({
              text: sanitizeLegalText(sig.name),
              bold: true,
              underline: { type: UnderlineType.SINGLE },
              font: fontFamily,
              size: 20,
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text: sanitizeLegalText(sig.title),
              font: fontFamily,
              size: 19,
              color: "52525B",
            }),
          ],
        }),
      ],
    });
  };

  if (ast.signatures.length > 0) {
    const sigRows: InstanceType<typeof TableRow>[] = [];
    if (ast.signatures.length === 1) {
      sigRows.push(
        new TableRow({
          cantSplit: true,
          children: [
            buildSignatureCell(undefined),
            buildSignatureCell(ast.signatures[0]),
          ],
        })
      );
    } else {
      for (let i = 0; i < ast.signatures.length; i += 2) {
        sigRows.push(
          new TableRow({
            cantSplit: true,
            children: [
              buildSignatureCell(ast.signatures[i]),
              buildSignatureCell(ast.signatures[i + 1]),
            ],
          })
        );
      }
    }

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: sigRows,
      })
    );
  }

  // Optional Witnesses Row
  if (ast.witnesses && ast.witnesses.length > 0) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        keepNext: true,
        spacing: { before: 240, after: 100 },
        children: [
          new TextRun({
            text: "SAKSI-SAKSI",
            bold: true,
            font: fontFamily,
            size: 19,
            color: mutedColor,
          }),
        ],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            cantSplit: true,
            children: ast.witnesses.slice(0, 2).map(
              (w) =>
                new TableCell({
                  width: {
                    size: ast.witnesses!.length === 1 ? 100 : 50,
                    type: WidthType.PERCENTAGE,
                  },
                  borders: noBorders,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { after: 320 },
                      children: [
                        new TextRun({
                          text: sanitizeLegalText(w.roleLabel),
                          font: fontFamily,
                          size: 18,
                          color: "52525B",
                        }),
                      ],
                    }),
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [
                        new TextRun({
                          text: `( ${sanitizeLegalText(w.name)} )`,
                          font: fontFamily,
                          size: 19,
                        }),
                      ],
                    }),
                  ],
                })
            ),
          }),
        ],
      })
    );
  }

  // Optional Tembusan
  if (ast.tembusan && ast.tembusan.length > 0) {
    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 240, after: 80 },
        children: [
          new TextRun({
            text: "Tembusan:",
            bold: true,
            font: fontFamily,
            size: 19,
            color: accentColor,
          }),
        ],
      })
    );
    ast.tembusan.forEach((t, idx) => {
      children.push(
        new Paragraph({
          spacing: { after: 50 },
          children: [
            new TextRun({
              text: `${idx + 1}. ${cleanDocxText(t)}`,
              font: fontFamily,
              size: 18,
              color: "475569",
            }),
          ],
        })
      );
    });
  }

  // 8. Appendices (each on its own fresh page)
  if (ast.appendices && ast.appendices.length > 0) {
    for (const app of ast.appendices) {
      children.push(
        new Paragraph({
          pageBreakBefore: true,
          alignment: isModern ? AlignmentType.LEFT : AlignmentType.CENTER,
          keepNext: true,
          spacing: { after: 160 },
          border: {
            bottom: {
              style: BorderStyle.SINGLE,
              size: 6,
              color: accentColor,
            },
          },
          children: [
            new TextRun({
              text: cleanDocxText(app.title).toUpperCase(),
              bold: true,
              font: fontFamily,
              size: 24,
              color: accentColor,
            }),
          ],
        })
      );
      appendBlocks(app.blocks);
    }
  }

  // Build Document with Exact Institutional A4 Margins (4cm left for UUJN Notary, 3cm left / 2.5cm others)
  const headerTitle = cleanDocxText(ast.title).slice(0, 80);
  const leftMarginTwips = Math.round(printProfile.marginLeftMm * 56.6929);
  const rightMarginTwips = Math.round(printProfile.marginRightMm * 56.6929);
  const topMarginTwips = Math.round(printProfile.marginTopMm * 56.6929);
  const bottomMarginTwips = Math.round(printProfile.marginBottomMm * 56.6929);
  const footerLeftLabel = printProfile.isContract
    ? "Paraf Pihak I: [     ]  |  Paraf Pihak II: [     ]\tHalaman "
    : "LexaNusa · PT Digital Nusantara\tHalaman ";

  const doc = new Document({
    sections: [
      {
        properties: {
          titlePage: true,
          page: {
            size: { width: 11906, height: 16838 }, // True A4 in twips
            margin: {
              top: topMarginTwips,
              bottom: bottomMarginTwips,
              left: leftMarginTwips,
              right: rightMarginTwips,
            },
          },
        },
        headers: {
          first: new Header({ children: [] }),
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                border: {
                  bottom: {
                    style: BorderStyle.SINGLE,
                    size: 4,
                    color: borderColor,
                  },
                },
                spacing: { after: 80 },
                children: [
                  new TextRun({
                    text: headerTitle,
                    font: fontFamily,
                    size: 17,
                    color: mutedColor,
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          first: new Footer({
            children: [
              new Paragraph({
                tabStops: [
                  {
                    type: TabStopType.RIGHT,
                    position: TabStopPosition.MAX,
                  },
                ],
                children: [
                  new TextRun({
                    text: footerLeftLabel,
                    font: fontFamily,
                    size: 16,
                    color: mutedColor,
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: fontFamily,
                    size: 16,
                    color: mutedColor,
                  }),
                  new TextRun({
                    text: " dari ",
                    font: fontFamily,
                    size: 16,
                    color: mutedColor,
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    font: fontFamily,
                    size: 16,
                    color: mutedColor,
                  }),
                ],
              }),
            ],
          }),
          default: new Footer({
            children: [
              new Paragraph({
                tabStops: [
                  {
                    type: TabStopType.RIGHT,
                    position: TabStopPosition.MAX,
                  },
                ],
                children: [
                  new TextRun({
                    text: footerLeftLabel,
                    font: fontFamily,
                    size: 16,
                    color: mutedColor,
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: fontFamily,
                    size: 16,
                    color: mutedColor,
                  }),
                  new TextRun({
                    text: " dari ",
                    font: fontFamily,
                    size: 16,
                    color: mutedColor,
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    font: fontFamily,
                    size: 16,
                    color: mutedColor,
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

export async function exportLegalDocx(
  ast: LegalDocumentAST,
  customFilename?: string
): Promise<void> {
  const blob = await buildLegalDocxBlob(ast);
  const rawName =
    customFilename && !/deteksi otomatis/i.test(customFilename)
      ? customFilename
      : ast.title && !/deteksi otomatis/i.test(ast.title)
        ? ast.title
        : "Dokumen_Hukum_LexaNusa";
  const filename = sanitizeDownloadFilename(rawName, "docx");
  triggerBlobDownload(blob, filename);
}
