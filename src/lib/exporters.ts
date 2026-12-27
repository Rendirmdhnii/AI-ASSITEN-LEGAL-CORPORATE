"use client";

import { LEGAL_DISCLAIMER_ID } from "@/lib/legal-prompts";
import type {
  ActiveWorkspaceSession,
  AuditLogEntry,
  ContractCompareResult,
  LbhIntakeResult,
  LegalAuditResult,
  LegalDeadlineItem,
  LegalMemoSession,
  MeetingToDocResult,
  RedlineDecision,
  UniversalCompareResult,
} from "@/types/legal";

function sanitizeFileName(name: string): string {
  return (
    name
      .replace(/\.[^/.]+$/, "")
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 60) || "Dokumen_Legal"
  );
}

function formatDateId(iso: string): string {
  try {
    return new Date(iso).toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

function decisionLabel(decision?: RedlineDecision): string {
  if (!decision || decision.status === "pending") return "Menunggu Tinjauan";
  if (decision.status === "approved") return "Disetujui";
  if (decision.status === "edited") return "Diedit Manual & Disetujui";
  return "Diabaikan";
}

export async function exportRedlineMemoDocx(
  session: ActiveWorkspaceSession
): Promise<void> {
  const [
    {
      AlignmentType,
      BorderStyle,
      Document,
      HeadingLevel,
      Packer,
      Paragraph,
      ShadingType,
      Table,
      TableCell,
      TableRow,
      TextRun,
      WidthType,
    },
    { saveAs },
  ] = await Promise.all([import("docx"), import("file-saver")]);

  const { analysis, documentName, decisions } = session;
  const baseName = sanitizeFileName(documentName);

  const tableBorder = {
    style: BorderStyle.SINGLE,
    size: 4,
    color: "CBD5E1",
  };

  const metadataRows = [
    ["Nama Dokumen", documentName],
    ["Jenis Kontrak", analysis.metadata.jenis_kontrak],
    ["Para Pihak", analysis.metadata.para_pihak.join(" ; ") || "-"],
    ["Tanggal Efektif", analysis.metadata.tanggal_efektif || "-"],
    ["Nilai Kontrak", analysis.metadata.nilai_kontrak || "-"],
    ["Yurisdiksi", analysis.metadata.yurisdiksi || "-"],
    [
      "Skor Risiko Keseluruhan",
      `${analysis.overall_risk_score}/100 (${analysis.risk_level})`,
    ],
    ["Tanggal Analisis", formatDateId(session.analyzedAt)],
  ].map(
    ([label, value]) =>
      new TableRow({
        children: [
          new TableCell({
            width: { size: 32, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: "F1F5F9" },
            borders: {
              top: tableBorder,
              bottom: tableBorder,
              left: tableBorder,
              right: tableBorder,
            },
            children: [
              new Paragraph({
                spacing: { before: 80, after: 80 },
                children: [new TextRun({ text: label, bold: true, size: 20 })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 68, type: WidthType.PERCENTAGE },
            borders: {
              top: tableBorder,
              bottom: tableBorder,
              left: tableBorder,
              right: tableBorder,
            },
            children: [
              new Paragraph({
                spacing: { before: 80, after: 80 },
                children: [new TextRun({ text: value || "-", size: 20 })],
              }),
            ],
          }),
        ],
      })
  );

  const redlineSections: InstanceType<typeof Paragraph>[] = [];
  analysis.redline_findings.forEach((finding, index) => {
    const decision = decisions[finding.id];
    const finalClause =
      decision && (decision.status === "approved" || decision.status === "edited")
        ? decision.finalText
        : finding.usulan_revisi;

    redlineSections.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 260, after: 100 },
        children: [
          new TextRun({
            text: `${index + 1}. [${finding.tingkat_risiko.toUpperCase()}] ${finding.judul_temuan} (${finding.pasal_referensi})`,
            bold: true,
            size: 24,
            color: "0F172A",
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({ text: "Kategori: ", bold: true, size: 20 }),
          new TextRun({ text: `${finding.kategori}   |   `, size: 20 }),
          new TextRun({ text: "Status Persetujuan: ", bold: true, size: 20 }),
          new TextRun({ text: decisionLabel(decision), bold: true, size: 20 }),
        ],
      }),
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({ text: "Dasar Hukum: ", bold: true, size: 20 }),
          new TextRun({ text: finding.dasar_hukum, size: 20 }),
        ],
      }),
      new Paragraph({
        spacing: { after: 100 },
        children: [
          new TextRun({ text: "Analisis Risiko: ", bold: true, size: 20 }),
          new TextRun({ text: finding.analisis_risiko, size: 20 }),
        ],
      }),
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: "Teks Saat Ini (Berisiko):",
            bold: true,
            size: 20,
            color: "991B1B",
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 120 },
        indent: { left: 320 },
        children: [
          new TextRun({
            text: finding.teks_asli,
            italics: true,
            size: 20,
            color: "7F1D1D",
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text:
              decision?.status === "edited"
                ? "Usulan Perbaikan Final (Disunting):"
                : "Usulan Perbaikan:",
            bold: true,
            size: 20,
            color: "065F46",
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 160 },
        indent: { left: 320 },
        children: [
          new TextRun({
            text: finalClause,
            size: 20,
            color: "064E3B",
          }),
        ],
      })
    );
  });

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            alignment: AlignmentType.LEFT,
            spacing: { after: 120 },
            children: [
              new TextRun({
                text: "MEMO REVISI & REDLINE KONTRAK — LEXANUSA",
                bold: true,
                size: 30,
                color: "111827",
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 220 },
            children: [
              new TextRun({
                text: `Dokumen Rujukan: ${documentName}`,
                size: 22,
                color: "52525B",
              }),
            ],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: metadataRows,
          }),
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 300, after: 120 },
            children: [
              new TextRun({
                text: "RINGKASAN EKSEKUTIF",
                bold: true,
                size: 26,
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: analysis.executive_summary.ringkasan_eksekutif,
                size: 21,
              }),
            ],
          }),
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 240, after: 120 },
            children: [
              new TextRun({
                text: "DAFTAR TEMUAN & USULAN PERBAIKAN KLAUSUL",
                bold: true,
                size: 26,
              }),
            ],
          }),
          ...redlineSections,
          ...(analysis.daftar_sitasi && analysis.daftar_sitasi.length > 0
            ? [
                new Paragraph({
                  heading: HeadingLevel.HEADING_1,
                  spacing: { before: 260, after: 120 },
                  children: [
                    new TextRun({
                      text: "LAMPIRAN DAFTAR SITASI & SUMBER HUKUM",
                      bold: true,
                      size: 26,
                    }),
                  ],
                }),
                ...analysis.daftar_sitasi.map(
                  (c, idx) =>
                    new Paragraph({
                      spacing: { after: 90 },
                      children: [
                        new TextRun({
                          text: `${idx + 1}. ${c.regulasi} [${c.status_verifikasi}]`,
                          bold: true,
                          size: 20,
                        }),
                        new TextRun({
                          text: ` — ${c.kutipan_relevan}${c.url_resmi ? ` (${c.url_resmi})` : ""}`,
                          size: 19,
                          color: "52525B",
                        }),
                      ],
                    })
                ),
              ]
            : []),
          new Paragraph({
            spacing: { before: 320, after: 120 },
            children: [
              new TextRun({
                text: LEGAL_DISCLAIMER_ID,
                italics: true,
                size: 18,
                color: "71717A",
              }),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, `Memo_Revisi_${baseName}.docx`);
}

export async function exportDraftContractDocx(
  title: string,
  draftText: string
): Promise<void> {
  const [{ AlignmentType, Document, Packer, Paragraph, TextRun }, { saveAs }] =
    await Promise.all([import("docx"), import("file-saver")]);

  const lines = draftText.split(/\r?\n/);
  const paragraphs = lines.map((rawLine) => {
    const trimmed = rawLine.trim();

    if (!trimmed) {
      return new Paragraph({ spacing: { after: 100 }, children: [] });
    }

    const isArticleHeading =
      /^PASAL\s+\d+/i.test(trimmed) ||
      /^(PERJANJIAN|NOTA KESEPAHAMAN|KOMPARISI|PREMIS|MENIMBANG|PENUTUP)/i.test(
        trimmed
      );

    return new Paragraph({
      alignment:
        /^PASAL\s+\d+/i.test(trimmed) ||
        /^PERJANJIAN|^NOTA KESEPAHAMAN/i.test(trimmed)
          ? AlignmentType.CENTER
          : AlignmentType.JUSTIFIED,
      spacing: {
        before: isArticleHeading ? 220 : 40,
        after: isArticleHeading ? 100 : 100,
      },
      children: [
        new TextRun({
          text: trimmed,
          bold: isArticleHeading,
          size: isArticleHeading ? 24 : 22,
          font: "Times New Roman",
        }),
      ],
    });
  });

  paragraphs.push(
    new Paragraph({
      spacing: { before: 320 },
      children: [
        new TextRun({
          text: LEGAL_DISCLAIMER_ID,
          italics: true,
          size: 18,
          color: "71717A",
        }),
      ],
    })
  );

  const doc = new Document({
    sections: [{ children: paragraphs }],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, `Draf_${sanitizeFileName(title)}.docx`);
}

export async function exportExecutiveReportPdf(
  session: ActiveWorkspaceSession,
  auditLogs: AuditLogEntry[]
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const { analysis, documentName, decisions } = session;
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 18) {
      pdf.addPage();
      y = 18;
    }
  };

  const addWrappedText = (
    text: string,
    fontSize: number,
    options?: {
      bold?: boolean;
      color?: [number, number, number];
      indent?: number;
      lineGap?: number;
    }
  ) => {
    const indent = options?.indent ?? 0;
    const lineGap = options?.lineGap ?? 4.8;
    pdf.setFont("helvetica", options?.bold ? "bold" : "normal");
    pdf.setFontSize(fontSize);
    if (options?.color) {
      pdf.setTextColor(...options.color);
    } else {
      pdf.setTextColor(24, 24, 27);
    }
    const lines = pdf.splitTextToSize(text || "-", contentWidth - indent);
    for (const line of lines) {
      ensureSpace(lineGap + 2);
      pdf.text(String(line), margin + indent, y);
      y += lineGap;
    }
  };

  // Header Banner
  pdf.setFillColor(17, 24, 39);
  pdf.rect(0, 0, pageWidth, 34, "F");
  pdf.setTextColor(203, 213, 225);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9.5);
  pdf.text("LEXANUSA — ASISTEN LEGAL KORPORAT", margin, 12);
  pdf.setTextColor(248, 250, 252);
  pdf.setFontSize(16);
  pdf.text("LAPORAN AUDIT RISIKO & REVISI KONTRAK", margin, 21);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(148, 163, 184);
  pdf.text(
    `Dokumen: ${documentName}  |  Tanggal: ${formatDateId(session.analyzedAt)}`,
    margin,
    28
  );

  y = 44;

  // Risk Score Summary Box
  pdf.setFillColor(248, 248, 247);
  pdf.setDrawColor(229, 229, 227);
  pdf.roundedRect(margin, y, contentWidth, 24, 2, 2, "FD");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(10.5);
  pdf.setTextColor(24, 24, 27);
  pdf.text("SKOR RISIKO KESELURUHAN", margin + 5, y + 8);
  pdf.setFontSize(17);
  const riskColor: [number, number, number] =
    analysis.overall_risk_score >= 60
      ? [153, 27, 27]
      : analysis.overall_risk_score >= 35
        ? [146, 64, 14]
        : [6, 95, 70];
  pdf.setTextColor(...riskColor);
  pdf.text(
    `${analysis.overall_risk_score}/100 (${analysis.risk_level.toUpperCase()})`,
    margin + 5,
    y + 18
  );

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(82, 82, 91);
  pdf.text(
    `Jenis Kontrak: ${analysis.metadata.jenis_kontrak || "-"}`,
    margin + 78,
    y + 9
  );
  pdf.text(
    `Nilai Kontrak: ${analysis.metadata.nilai_kontrak || "-"}`,
    margin + 78,
    y + 15
  );
  pdf.text(
    `Yurisdiksi: ${analysis.metadata.yurisdiksi || "-"}`,
    margin + 78,
    y + 21
  );

  y += 32;

  addWrappedText("1. RINGKASAN EKSEKUTIF & METADATA", 12, {
    bold: true,
    color: [17, 24, 39],
    lineGap: 6,
  });
  addWrappedText(
    `Para Pihak: ${analysis.metadata.para_pihak.join(" ; ") || "-"}`,
    9.5,
    { bold: true }
  );
  addWrappedText(
    `Tanggal Efektif: ${analysis.metadata.tanggal_efektif || "-"}`,
    9.5
  );
  y += 2;
  addWrappedText(analysis.executive_summary.ringkasan_eksekutif, 9.5);
  y += 4;

  ensureSpace(20);
  addWrappedText("2. KEPATUHAN REGULASI RI & STANDAR PERUSAHAAN", 12, {
    bold: true,
    color: [17, 24, 39],
    lineGap: 6,
  });
  analysis.compliance_checks.forEach((check) => {
    ensureSpace(14);
    const statusColor: [number, number, number] =
      check.status === "Patuh"
        ? [6, 95, 70]
        : check.status === "Perlu Perhatian"
          ? [146, 64, 14]
          : [153, 27, 27];
    addWrappedText(
      `- ${check.regulasi} — [${check.status}] (${check.pasal_rujukan})`,
      9.5,
      { bold: true, color: statusColor }
    );
    addWrappedText(check.catatan, 9, { indent: 4 });
    y += 1.5;
  });

  y += 3;

  ensureSpace(20);
  addWrappedText("3. CATATAN RISIKO & USULAN PERBAIKAN", 12, {
    bold: true,
    color: [17, 24, 39],
    lineGap: 6,
  });
  analysis.redline_findings.forEach((finding, index) => {
    const decision = decisions[finding.id];
    const finalText =
      decision && (decision.status === "approved" || decision.status === "edited")
        ? decision.finalText
        : finding.usulan_revisi;

    ensureSpace(24);
    addWrappedText(
      `${index + 1}. [${finding.tingkat_risiko}] ${finding.judul_temuan} — ${finding.pasal_referensi}`,
      10,
      { bold: true, color: [17, 24, 39] }
    );
    addWrappedText(
      `Kategori: ${finding.kategori} | Status: ${decisionLabel(decision)} | Dasar Hukum: ${finding.dasar_hukum}`,
      8.5,
      { color: [82, 82, 91] }
    );
    addWrappedText(`Teks Saat Ini: "${finding.teks_asli}"`, 8.8, {
      color: [153, 27, 27],
      indent: 3,
    });
    addWrappedText(`Usulan Perbaikan: "${finalText}"`, 8.8, {
      color: [6, 95, 70],
      indent: 3,
    });
    y += 3;
  });

  if (analysis.daftar_sitasi && analysis.daftar_sitasi.length > 0) {
    ensureSpace(20);
    addWrappedText("4. LAMPIRAN DAFTAR SITASI & SUMBER HUKUM", 12, {
      bold: true,
      color: [17, 24, 39],
      lineGap: 6,
    });
    analysis.daftar_sitasi.forEach((c, idx) => {
      addWrappedText(
        `${idx + 1}. ${c.regulasi} [${c.status_verifikasi}]`,
        9,
        { bold: true, color: c.status_verifikasi === "Terverifikasi Pustaka" ? [6, 95, 70] : [146, 64, 14] }
      );
      addWrappedText(
        `${c.kutipan_relevan}${c.url_resmi ? ` (${c.url_resmi})` : ""}`,
        8.5,
        { color: [82, 82, 91], indent: 3 }
      );
    });
    y += 3;
  }

  const relevantLogs = auditLogs
    .filter((l) => l.documentName === documentName)
    .slice(0, 12);
  if (relevantLogs.length > 0) {
    ensureSpace(20);
    addWrappedText("5. RINGKASAN LOG AUDIT", 12, {
      bold: true,
      color: [17, 24, 39],
      lineGap: 6,
    });
    relevantLogs.forEach((log) => {
      addWrappedText(
        `[${formatDateId(log.timestamp)}] ${log.action} — ${log.details}`,
        8.5,
        { color: [82, 82, 91], indent: 2 }
      );
    });
  }

  ensureSpace(16);
  y += 4;
  pdf.setDrawColor(229, 229, 227);
  pdf.line(margin, y, pageWidth - margin, y);
  y += 5;
  addWrappedText(LEGAL_DISCLAIMER_ID, 8, { color: [113, 113, 122] });

  pdf.save(`Laporan_Audit_Risiko_${sanitizeFileName(documentName)}.pdf`);
}

export async function exportDraftContractPdf(
  title: string,
  draftText: string
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  let y = 20;

  pdf.setFont("times", "normal");
  pdf.setFontSize(10.5);
  pdf.setTextColor(24, 24, 27);

  const lines = draftText.split(/\r?\n/);
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      y += 3.5;
      continue;
    }
    const isHeading =
      /^PASAL\s+\d+/i.test(trimmed) ||
      /^(PERJANJIAN|NOTA KESEPAHAMAN)/i.test(trimmed);
    pdf.setFont("times", isHeading ? "bold" : "normal");
    const wrapped = pdf.splitTextToSize(trimmed, contentWidth);
    for (const part of wrapped) {
      if (y > pageHeight - 18) {
        pdf.addPage();
        y = 20;
      }
      pdf.text(String(part), margin, y);
      y += 5.2;
    }
  }

  if (y > pageHeight - 24) {
    pdf.addPage();
    y = 20;
  }
  y += 6;
  pdf.setFont("helvetica", "italic");
  pdf.setFontSize(8);
  pdf.setTextColor(113, 113, 122);
  const disclaimerLines = pdf.splitTextToSize(LEGAL_DISCLAIMER_ID, contentWidth);
  for (const dl of disclaimerLines) {
    pdf.text(String(dl), margin, y);
    y += 4;
  }

  pdf.save(`Draf_${sanitizeFileName(title)}.pdf`);
}

export async function exportLegalMemoDocx(
  session: LegalMemoSession
): Promise<void> {
  const [
    {
      BorderStyle,
      Document,
      HeadingLevel,
      Packer,
      Paragraph,
      ShadingType,
      Table,
      TableCell,
      TableRow,
      TextRun,
      WidthType,
    },
    { saveAs },
  ] = await Promise.all([import("docx"), import("file-saver")]);

  const { memo } = session;
  const border = { style: BorderStyle.SINGLE, size: 4, color: "D4D4D0" };

  const headerRows = [
    ["KEPADA", memo.kepada],
    ["DARI", memo.dari],
    ["TANGGAL", memo.tanggal],
    ["DIVISI", memo.divisi],
    ["PERIHAL", memo.perihal],
    ["REKOMENDASI KEPUTUSAN", memo.rekomendasi_keputusan],
  ].map(
    ([label, value]) =>
      new TableRow({
        children: [
          new TableCell({
            width: { size: 30, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: "F4F4F5" },
            borders: { top: border, bottom: border, left: border, right: border },
            children: [
              new Paragraph({
                spacing: { before: 70, after: 70 },
                children: [new TextRun({ text: label, bold: true, size: 20 })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 70, type: WidthType.PERCENTAGE },
            borders: { top: border, bottom: border, left: border, right: border },
            children: [
              new Paragraph({
                spacing: { before: 70, after: 70 },
                children: [new TextRun({ text: value || "-", size: 20 })],
              }),
            ],
          }),
        ],
      })
  );

  const counselLenses = memo.perspektif_empat_counsel
    ? [
        memo.perspektif_empat_counsel.doktrin_regulasi,
        memo.perspektif_empat_counsel.strategi_komersial,
        memo.perspektif_empat_counsel.pembuktian_acara,
        memo.perspektif_empat_counsel.skenario_krisis,
      ]
    : [];

  const counselParagraphs: InstanceType<typeof Paragraph>[] = [];
  counselLenses.forEach((lens, idx) => {
    counselParagraphs.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 80 },
        children: [
          new TextRun({
            text: `3.${idx + 1}. ${lens.judul}`,
            bold: true,
            size: 22,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 80 },
        children: [new TextRun({ text: lens.ringkasan, size: 20 })],
      }),
      ...lens.poin_kritis.map(
        (pt) =>
          new Paragraph({
            spacing: { after: 50 },
            indent: { left: 300 },
            children: [new TextRun({ text: `- ${pt}`, size: 20 })],
          })
      ),
      new Paragraph({
        spacing: { before: 60, after: 120 },
        children: [
          new TextRun({ text: "Rekomendasi: ", bold: true, size: 20 }),
          new TextRun({ text: lens.rekomendasi, size: 20 }),
        ],
      })
    );
  });

  const mitigationTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: ["Risiko", "Dampak", "Langkah Mitigasi", "PIC", "Target"].map(
          (head) =>
            new TableCell({
              shading: { type: ShadingType.CLEAR, fill: "111827" },
              borders: { top: border, bottom: border, left: border, right: border },
              children: [
                new Paragraph({
                  spacing: { before: 70, after: 70 },
                  children: [
                    new TextRun({
                      text: head,
                      bold: true,
                      size: 19,
                      color: "FFFFFF",
                    }),
                  ],
                }),
              ],
            })
        ),
      }),
      ...memo.matriks_mitigasi.map(
        (row) =>
          new TableRow({
            children: [
              row.risiko,
              row.tingkat_dampak,
              row.langkah_mitigasi,
              row.penanggung_jawab,
              row.target_waktu,
            ].map(
              (cellText) =>
                new TableCell({
                  borders: {
                    top: border,
                    bottom: border,
                    left: border,
                    right: border,
                  },
                  children: [
                    new Paragraph({
                      spacing: { before: 60, after: 60 },
                      children: [new TextRun({ text: cellText || "-", size: 18 })],
                    }),
                  ],
                })
            ),
          })
      ),
    ],
  });

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            spacing: { after: 160 },
            children: [
              new TextRun({
                text: "LEGAL MEMORANDUM & RENCANA MITIGASI RISIKO — LEXANUSA",
                bold: true,
                size: 28,
                color: "111827",
              }),
            ],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: headerRows,
          }),
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 280, after: 100 },
            children: [
              new TextRun({
                text: "1. RINGKASAN EKSEKUTIF",
                bold: true,
                size: 24,
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 140 },
            children: [
              new TextRun({ text: memo.ringkasan_eksekutif, size: 21 }),
            ],
          }),
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 240, after: 100 },
            children: [
              new TextRun({
                text: "2. ANALISIS HUKUM (METODE IRAC)",
                bold: true,
                size: 24,
              }),
            ],
          }),
          new Paragraph({
            spacing: { before: 100, after: 60 },
            children: [new TextRun({ text: "Issue (Isu Hukum):", bold: true, size: 21 })],
          }),
          ...memo.irac.issue.map(
            (iss, i) =>
              new Paragraph({
                spacing: { after: 60 },
                indent: { left: 260 },
                children: [new TextRun({ text: `${i + 1}. ${iss}`, size: 20 })],
              })
          ),
          new Paragraph({
            spacing: { before: 120, after: 60 },
            children: [new TextRun({ text: "Rule (Dasar Hukum):", bold: true, size: 21 })],
          }),
          new Paragraph({
            spacing: { after: 100 },
            children: [new TextRun({ text: memo.irac.rule, size: 20 })],
          }),
          new Paragraph({
            spacing: { before: 120, after: 60 },
            children: [
              new TextRun({ text: "Application (Penerapan Hukum):", bold: true, size: 21 }),
            ],
          }),
          new Paragraph({
            spacing: { after: 100 },
            children: [new TextRun({ text: memo.irac.application, size: 20 })],
          }),
          new Paragraph({
            spacing: { before: 120, after: 60 },
            children: [new TextRun({ text: "Conclusion (Kesimpulan):", bold: true, size: 21 })],
          }),
          new Paragraph({
            spacing: { after: 160 },
            children: [new TextRun({ text: memo.irac.conclusion, size: 20 })],
          }),
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 240, after: 100 },
            children: [
              new TextRun({
                text: "3. BEDAH PANEL 4 PERSPEKTIF HUKUM",
                bold: true,
                size: 24,
              }),
            ],
          }),
          ...counselParagraphs,
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 240, after: 120 },
            children: [
              new TextRun({
                text: "4. MATRIKS MITIGASI RISIKO & RENCANA AKSI",
                bold: true,
                size: 24,
              }),
            ],
          }),
          mitigationTable,
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 260, after: 100 },
            children: [
              new TextRun({
                text: "5. LAMPIRAN DAFTAR SITASI & SUMBER HUKUM",
                bold: true,
                size: 24,
              }),
            ],
          }),
          ...memo.daftar_sitasi.map(
            (c, idx) =>
              new Paragraph({
                spacing: { after: 80 },
                children: [
                  new TextRun({
                    text: `${idx + 1}. ${c.regulasi} [${c.status_verifikasi}]`,
                    bold: true,
                    size: 20,
                  }),
                  new TextRun({
                    text: ` — ${c.kutipan_relevan}${c.url_resmi ? ` (${c.url_resmi})` : ""}`,
                    size: 19,
                    color: "52525B",
                  }),
                ],
              })
          ),
          new Paragraph({
            spacing: { before: 300 },
            children: [
              new TextRun({
                text: LEGAL_DISCLAIMER_ID,
                italics: true,
                size: 18,
                color: "71717A",
              }),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, `Legal_Memo_${sanitizeFileName(memo.perihal)}.docx`);
}

export async function exportLegalMemoPdf(
  session: LegalMemoSession
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const { memo } = session;
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 18) {
      pdf.addPage();
      y = 18;
    }
  };

  const addText = (
    text: string,
    fontSize: number,
    options?: {
      bold?: boolean;
      color?: [number, number, number];
      indent?: number;
      lineGap?: number;
    }
  ) => {
    const indent = options?.indent ?? 0;
    const lineGap = options?.lineGap ?? 4.8;
    pdf.setFont("helvetica", options?.bold ? "bold" : "normal");
    pdf.setFontSize(fontSize);
    pdf.setTextColor(...(options?.color ?? [24, 24, 27]));
    const wrapped = pdf.splitTextToSize(text || "-", contentWidth - indent);
    for (const line of wrapped) {
      ensureSpace(lineGap + 2);
      pdf.text(String(line), margin + indent, y);
      y += lineGap;
    }
  };

  // Header
  pdf.setFillColor(17, 24, 39);
  pdf.rect(0, 0, pageWidth, 34, "F");
  pdf.setTextColor(203, 213, 225);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9.5);
  pdf.text("LEXANUSA — LEGAL MEMORANDUM & MITIGASI RISIKO", margin, 12);
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(14);
  pdf.text(pdf.splitTextToSize(memo.perihal, contentWidth)[0] || "Legal Memo", margin, 21);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  pdf.setTextColor(148, 163, 184);
  pdf.text(
    `Divisi: ${memo.divisi}  |  Tanggal: ${memo.tanggal}  |  Keputusan: ${memo.rekomendasi_keputusan}`,
    margin,
    29
  );

  y = 43;

  addText(`Kepada: ${memo.kepada}`, 9.5, { bold: true });
  addText(`Dari: ${memo.dari}`, 9.5);
  y += 3;

  addText("1. RINGKASAN EKSEKUTIF", 11.5, { bold: true, lineGap: 6 });
  addText(memo.ringkasan_eksekutif, 9.5);
  y += 4;

  addText("2. ANALISIS HUKUM (IRAC)", 11.5, { bold: true, lineGap: 6 });
  addText("Issue (Isu Hukum):", 9.5, { bold: true });
  memo.irac.issue.forEach((iss, i) => addText(`${i + 1}. ${iss}`, 9.2, { indent: 3 }));
  y += 2;
  addText("Rule (Dasar Hukum):", 9.5, { bold: true });
  addText(memo.irac.rule, 9.2);
  y += 2;
  addText("Application (Penerapan):", 9.5, { bold: true });
  addText(memo.irac.application, 9.2);
  y += 2;
  addText("Conclusion (Kesimpulan):", 9.5, { bold: true });
  addText(memo.irac.conclusion, 9.2);
  y += 4;

  if (memo.perspektif_empat_counsel) {
    addText("3. BEDAH PANEL 4 PERSPEKTIF HUKUM", 11.5, { bold: true, lineGap: 6 });
    [
      memo.perspektif_empat_counsel.doktrin_regulasi,
      memo.perspektif_empat_counsel.strategi_komersial,
      memo.perspektif_empat_counsel.pembuktian_acara,
      memo.perspektif_empat_counsel.skenario_krisis,
    ].forEach((lens, idx) => {
      ensureSpace(16);
      addText(`3.${idx + 1}. ${lens.judul}`, 10, { bold: true });
      addText(lens.ringkasan, 9);
      lens.poin_kritis.forEach((pt) => addText(`- ${pt}`, 8.8, { indent: 3 }));
      addText(`Rekomendasi: ${lens.rekomendasi}`, 8.8, { bold: true, color: [6, 95, 70] });
      y += 2.5;
    });
  }

  addText("4. MATRIKS MITIGASI RISIKO", 11.5, { bold: true, lineGap: 6 });
  memo.matriks_mitigasi.forEach((row, idx) => {
    ensureSpace(15);
    addText(`${idx + 1}. [${row.tingkat_dampak}] ${row.risiko}`, 9.2, { bold: true });
    addText(`Mitigasi: ${row.langkah_mitigasi}`, 8.8, { indent: 3 });
    addText(`PIC: ${row.penanggung_jawab} | Target: ${row.target_waktu}`, 8.5, {
      color: [82, 82, 91],
      indent: 3,
    });
    y += 2;
  });

  addText("5. LAMPIRAN DAFTAR SITASI & SUMBER HUKUM", 11.5, {
    bold: true,
    lineGap: 6,
  });
  memo.daftar_sitasi.forEach((c, idx) => {
    ensureSpace(12);
    addText(`${idx + 1}. ${c.regulasi} [${c.status_verifikasi}]`, 9, {
      bold: true,
      color:
        c.status_verifikasi === "Terverifikasi Pustaka"
          ? [6, 95, 70]
          : [146, 64, 14],
    });
    addText(
      `${c.kutipan_relevan}${c.url_resmi ? ` (${c.url_resmi})` : ""}`,
      8.5,
      { color: [82, 82, 91], indent: 3 }
    );
  });

  ensureSpace(16);
  y += 4;
  pdf.setDrawColor(229, 229, 227);
  pdf.line(margin, y, pageWidth - margin, y);
  y += 5;
  addText(LEGAL_DISCLAIMER_ID, 8, { color: [113, 113, 122] });

  pdf.save(`Legal_Memo_${sanitizeFileName(memo.perihal)}.pdf`);
}

export async function exportCompareReportDocx(
  result: ContractCompareResult
): Promise<void> {
  const [{ Document, HeadingLevel, Packer, Paragraph, TextRun }, { saveAs }] =
    await Promise.all([import("docx"), import("file-saver")]);

  const sections: InstanceType<typeof Paragraph>[] = [
    new Paragraph({
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: "LAPORAN PERBANDINGAN KONTRAK ANTARVERSI (V1 vs V2) — LEXANUSA",
          bold: true,
          size: 28,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: `Pergeseran Risiko: ${result.pergeseran_risiko} — ${result.ringkasan_perubahan}`,
          size: 21,
        }),
      ],
    }),
  ];

  result.perubahan_antarversi.forEach((item, idx) => {
    sections.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 220, after: 80 },
        children: [
          new TextRun({
            text: `${idx + 1}. [${item.tipe_perubahan} | ${item.tingkat_risiko}] ${item.pasal} — Rekomendasi: ${item.rekomendasi_tindakan}`,
            bold: true,
            size: 22,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: "Teks V1 (Awal): ", bold: true, size: 20 }),
          new TextRun({ text: item.teks_v1 || "-", size: 20 }),
        ],
      }),
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: "Teks V2 (Revisi): ", bold: true, size: 20 }),
          new TextRun({ text: item.teks_v2 || "-", size: 20 }),
        ],
      }),
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: "Dampak Hukum: ", bold: true, size: 20 }),
          new TextRun({ text: item.dampak_hukum, size: 20 }),
        ],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [
          new TextRun({ text: "Usulan Klausul Balik: ", bold: true, size: 20 }),
          new TextRun({ text: item.usulan_klausul_balik || "-", size: 20 }),
        ],
      })
    );
  });

  sections.push(
    new Paragraph({
      spacing: { before: 260 },
      children: [
        new TextRun({
          text: LEGAL_DISCLAIMER_ID,
          italics: true,
          size: 18,
          color: "71717A",
        }),
      ],
    })
  );

  const blob = await Packer.toBlob(new Document({ sections: [{ children: sections }] }));
  saveAs(blob, "Laporan_Perbandingan_V1_vs_V2_LexaNusa.docx");
}

export async function exportCompareReportPdf(
  result: ContractCompareResult
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const w = pdf.internal.pageSize.getWidth();
  const h = pdf.internal.pageSize.getHeight();
  const m = 16;
  let y = 20;

  const writeLine = (txt: string, size = 9.5, bold = false) => {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    const lines = pdf.splitTextToSize(txt || "-", w - m * 2);
    for (const line of lines) {
      if (y > h - 18) {
        pdf.addPage();
        y = 20;
      }
      pdf.text(String(line), m, y);
      y += 4.8;
    }
  };

  writeLine("LAPORAN PERBANDINGAN KONTRAK V1 vs V2 — LEXANUSA", 13, true);
  y += 2;
  writeLine(`Pergeseran Risiko: ${result.pergeseran_risiko}`, 10, true);
  writeLine(result.ringkasan_perubahan, 9.5);
  y += 4;

  result.perubahan_antarversi.forEach((item, idx) => {
    writeLine(
      `${idx + 1}. [${item.tipe_perubahan} | ${item.tingkat_risiko}] ${item.pasal} (${item.rekomendasi_tindakan})`,
      10,
      true
    );
    writeLine(`V1: ${item.teks_v1}`, 9);
    writeLine(`V2: ${item.teks_v2}`, 9);
    writeLine(`Dampak: ${item.dampak_hukum}`, 9);
    if (item.usulan_klausul_balik) {
      writeLine(`Klausul Balik: ${item.usulan_klausul_balik}`, 9);
    }
    y += 3;
  });

  y += 4;
  writeLine(LEGAL_DISCLAIMER_ID, 8);
  pdf.save("Laporan_Perbandingan_V1_vs_V2_LexaNusa.pdf");
}

export async function exportLegalAuditDocx(
  audit: LegalAuditResult
): Promise<void> {
  const [{ Document, HeadingLevel, Packer, Paragraph, TextRun }, { saveAs }] =
    await Promise.all([import("docx"), import("file-saver")]);

  const children: InstanceType<typeof Paragraph>[] = [
    new Paragraph({
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: `LAPORAN HASIL AUDIT HUKUM (LHA) — ${audit.nama_entitas.toUpperCase()}`,
          bold: true,
          size: 28,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: `Periode: ${audit.periode_audit} | Skor Kepatuhan: ${audit.skor_kepatuhan}/100`,
          size: 21,
        }),
      ],
    }),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 180, after: 80 },
      children: [new TextRun({ text: "1. RINGKASAN EKSEKUTIF", bold: true, size: 24 })],
    }),
    new Paragraph({
      spacing: { after: 140 },
      children: [new TextRun({ text: audit.ringkasan_eksekutif, size: 20 })],
    }),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 180, after: 80 },
      children: [new TextRun({ text: "2. DAFTAR TEMUAN AUDIT", bold: true, size: 24 })],
    }),
    ...audit.daftar_temuan.flatMap((t, idx) => [
      new Paragraph({
        spacing: { before: 120, after: 50 },
        children: [
          new TextRun({
            text: `${idx + 1}. [${t.tingkat_risiko}] ${t.judul_temuan} (${t.objek_pemeriksaan})`,
            bold: true,
            size: 21,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 40 },
        children: [new TextRun({ text: `Kondisi: ${t.kondisi}`, size: 20 })],
      }),
      new Paragraph({
        spacing: { after: 40 },
        children: [new TextRun({ text: `Kriteria Hukum: ${t.kriteria_hukum}`, size: 20 })],
      }),
      new Paragraph({
        spacing: { after: 80 },
        children: [new TextRun({ text: `Dampak: ${t.dampak}`, size: 20 })],
      }),
    ]),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 180, after: 80 },
      children: [
        new TextRun({
          text: "3. RENCANA TINDAK LANJUT (ACTION PLAN)",
          bold: true,
          size: 24,
        }),
      ],
    }),
    ...audit.rencana_tindak_lanjut.map(
      (r, idx) =>
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: `${idx + 1}. ${r.temuan} — ${r.langkah_perbaikan} (PIC: ${r.penanggung_jawab} | Target: ${r.target_tenggat} | Status: ${r.status})`,
              size: 20,
            }),
          ],
        })
    ),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 200, after: 80 },
      children: [
        new TextRun({ text: "4. DRAF MANAGEMENT LETTER", bold: true, size: 24 }),
      ],
    }),
    new Paragraph({
      spacing: { after: 180 },
      children: [new TextRun({ text: audit.draf_management_letter, size: 20 })],
    }),
    new Paragraph({
      spacing: { before: 220 },
      children: [
        new TextRun({ text: LEGAL_DISCLAIMER_ID, italics: true, size: 18, color: "71717A" }),
      ],
    }),
  ];

  const blob = await Packer.toBlob(new Document({ sections: [{ children }] }));
  saveAs(blob, `LHA_${sanitizeFileName(audit.nama_entitas)}.docx`);
}

export async function exportLegalAuditPdf(
  audit: LegalAuditResult
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const w = pdf.internal.pageSize.getWidth();
  const h = pdf.internal.pageSize.getHeight();
  const m = 16;
  let y = 20;

  const writeLine = (txt: string, size = 9.5, bold = false) => {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    const lines = pdf.splitTextToSize(txt || "-", w - m * 2);
    for (const line of lines) {
      if (y > h - 18) {
        pdf.addPage();
        y = 20;
      }
      pdf.text(String(line), m, y);
      y += 4.8;
    }
  };

  writeLine(`LAPORAN HASIL AUDIT HUKUM (LHA) — LEXANUSA`, 13, true);
  writeLine(
    `Entitas: ${audit.nama_entitas} | Periode: ${audit.periode_audit} | Skor Kepatuhan: ${audit.skor_kepatuhan}/100`,
    9.5,
    true
  );
  y += 3;
  writeLine("1. RINGKASAN EKSEKUTIF", 11, true);
  writeLine(audit.ringkasan_eksekutif);
  y += 3;
  writeLine("2. DAFTAR TEMUAN AUDIT", 11, true);
  audit.daftar_temuan.forEach((t, i) => {
    writeLine(
      `${i + 1}. [${t.tingkat_risiko}] ${t.judul_temuan} (${t.objek_pemeriksaan})`,
      9.5,
      true
    );
    writeLine(`Kondisi: ${t.kondisi}`, 9);
    writeLine(`Kriteria: ${t.kriteria_hukum}`, 9);
    writeLine(`Dampak: ${t.dampak}`, 9);
    y += 2;
  });
  writeLine("3. RENCANA TINDAK LANJUT (ACTION PLAN)", 11, true);
  audit.rencana_tindak_lanjut.forEach((r, i) => {
    writeLine(
      `${i + 1}. ${r.temuan} -> ${r.langkah_perbaikan} [PIC: ${r.penanggung_jawab}, Target: ${r.target_tenggat}, Status: ${r.status}]`,
      9
    );
  });
  y += 3;
  writeLine("4. DRAF MANAGEMENT LETTER", 11, true);
  writeLine(audit.draf_management_letter, 9);
  y += 4;
  writeLine(LEGAL_DISCLAIMER_ID, 8);
  pdf.save(`LHA_${sanitizeFileName(audit.nama_entitas)}.pdf`);
}

export async function exportLbhSummaryDocx(
  result: LbhIntakeResult
): Promise<void> {
  const [{ Document, HeadingLevel, Packer, Paragraph, TextRun }, { saveAs }] =
    await Promise.all([import("docx"), import("file-saver")]);

  const children: InstanceType<typeof Paragraph>[] = [
    new Paragraph({
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: `RINGKASAN PERKARA & KRONOLOGI LBH — LEXANUSA`,
          bold: true,
          size: 28,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: `${result.judul_kasus} (${result.klasifikasi_perkara})`,
          bold: true,
          size: 22,
        }),
      ],
    }),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 160, after: 80 },
      children: [new TextRun({ text: "1. KRONOLOGI TERSTRUKTUR", bold: true, size: 23 })],
    }),
    ...result.ringkasan_kronologi.map(
      (k) =>
        new Paragraph({
          spacing: { after: 70 },
          children: [
            new TextRun({ text: `[${k.waktu}] `, bold: true, size: 20 }),
            new TextRun({ text: k.peristiwa, size: 20 }),
          ],
        })
    ),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 160, after: 80 },
      children: [new TextRun({ text: "2. HAK HUKUM WARGA", bold: true, size: 23 })],
    }),
    new Paragraph({
      spacing: { after: 80 },
      children: [new TextRun({ text: result.penjelasan_sederhana, size: 20 })],
    }),
    ...result.hak_hukum_warga.map(
      (h, i) =>
        new Paragraph({
          spacing: { after: 50 },
          children: [new TextRun({ text: `${i + 1}. ${h}`, size: 20 })],
        })
    ),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 160, after: 80 },
      children: [
        new TextRun({ text: "3. CHECKLIST BERKAS PENERIMAAN LBH", bold: true, size: 23 }),
      ],
    }),
    ...result.checklist_berkas_lbh.map(
      (c) =>
        new Paragraph({
          spacing: { after: 50 },
          children: [
            new TextRun({
              text: `[ ] ${c.dokumen} (${c.wajib ? "Wajib" : "Pendukung"}) — ${c.catatan}`,
              size: 20,
            }),
          ],
        })
    ),
    new Paragraph({
      spacing: { before: 240 },
      children: [
        new TextRun({ text: LEGAL_DISCLAIMER_ID, italics: true, size: 18, color: "71717A" }),
      ],
    }),
  ];

  const blob = await Packer.toBlob(new Document({ sections: [{ children }] }));
  saveAs(blob, `Ringkasan_LBH_${sanitizeFileName(result.judul_kasus)}.docx`);
}

export async function exportLbhSummaryPdf(
  result: LbhIntakeResult
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const w = pdf.internal.pageSize.getWidth();
  const h = pdf.internal.pageSize.getHeight();
  const m = 16;
  let y = 20;

  const writeLine = (txt: string, size = 9.5, bold = false) => {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    const lines = pdf.splitTextToSize(txt || "-", w - m * 2);
    for (const line of lines) {
      if (y > h - 18) {
        pdf.addPage();
        y = 20;
      }
      pdf.text(String(line), m, y);
      y += 4.8;
    }
  };

  writeLine("RINGKASAN PERKARA & KRONOLOGI LBH — LEXANUSA", 13, true);
  writeLine(`${result.judul_kasus} (${result.klasifikasi_perkara})`, 10, true);
  y += 3;
  writeLine("1. KRONOLOGI TERSTRUKTUR", 11, true);
  result.ringkasan_kronologi.forEach((k) => {
    writeLine(`[${k.waktu}] ${k.peristiwa}`, 9.2);
  });
  y += 3;
  writeLine("2. PENJELASAN & HAK HUKUM WARGA", 11, true);
  writeLine(result.penjelasan_sederhana, 9.2);
  result.hak_hukum_warga.forEach((hak, i) => writeLine(`${i + 1}. ${hak}`, 9.2));
  y += 3;
  writeLine("3. CHECKLIST BERKAS LBH", 11, true);
  result.checklist_berkas_lbh.forEach((c) => {
    writeLine(
      `- ${c.dokumen} (${c.wajib ? "Wajib" : "Pendukung"}): ${c.catatan}`,
      9
    );
  });
  y += 4;
  writeLine(LEGAL_DISCLAIMER_ID, 8);
  pdf.save(`Ringkasan_LBH_${sanitizeFileName(result.judul_kasus)}.pdf`);
}

export async function exportDeadlinesIcs(
  items: LegalDeadlineItem[]
): Promise<void> {
  const { saveAs } = await import("file-saver");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LexaNusa//Kalender Tenggat Hukum//ID",
    "CALSCALE:GREGORIAN",
  ];

  for (const item of items.filter((d) => !d.completed)) {
    const dt = item.dueDate.replace(/-/g, "");
    const uid = `${item.id}@lexanusa.id`;
    const summary = `[${item.category}] ${item.title}`.replace(/\r?\n/g, " ");
    const desc = (item.notes || "").replace(/\r?\n/g, "\\n");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTART;VALUE=DATE:${dt}`,
      `DTEND;VALUE=DATE:${dt}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${desc}`,
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");
  const blob = new Blob([lines.join("\r\n")], {
    type: "text/calendar;charset=utf-8",
  });
  saveAs(blob, "Kalender_Tenggat_LexaNusa.ics");
}

export async function exportMeetingDocx(
  result: MeetingToDocResult,
  editedBody?: string
): Promise<void> {
  const [{ Document, HeadingLevel, Packer, Paragraph, TextRun }, { saveAs }] =
    await Promise.all([import("docx"), import("file-saver")]);

  const bodyText = (editedBody ?? result.isi_dokumen_lengkap).trim();
  const bodyParagraphs = bodyText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(
      (p) =>
        new Paragraph({
          spacing: { after: 120 },
          children: [new TextRun({ text: p, size: 21 })],
        })
    );

  const actionParagraphs = result.daftar_keputusan_dan_tindak_lanjut.map(
    (a, idx) =>
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: `${idx + 1}. [${a.prioritas}] ${a.tindakan} — PIC: ${a.pic} | Target: ${a.target_tenggat}`,
            size: 20,
          }),
        ],
      })
  );

  const citationParagraphs = result.sitasi_terverifikasi.map(
    (c, idx) =>
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: `${idx + 1}. ${c.regulasi} [${c.status_verifikasi}${c.status_berlaku ? ` — ${c.status_berlaku}` : ""}]`,
            bold: true,
            size: 19,
          }),
        ],
      })
  );

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            spacing: { after: 100 },
            children: [
              new TextRun({
                text: `${result.judul_dokumen.toUpperCase()} — LEXANUSA`,
                bold: true,
                size: 28,
                color: "111827",
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 160 },
            children: [
              new TextRun({
                text: `Instansi: ${result.metadata.instansi} | Modul: ${result.metadata.modul} | Tanggal: ${result.metadata.tanggal} | Peserta: ${result.metadata.peserta}`,
                size: 19,
                color: "52525B",
              }),
            ],
          }),
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 160, after: 100 },
            children: [
              new TextRun({ text: "RINGKASAN EKSEKUTIF", bold: true, size: 24 }),
            ],
          }),
          new Paragraph({
            spacing: { after: 160 },
            children: [new TextRun({ text: result.ringkasan_eksekutif, size: 21 })],
          }),
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 160, after: 100 },
            children: [
              new TextRun({ text: "NASKAH DOKUMEN", bold: true, size: 24 }),
            ],
          }),
          ...bodyParagraphs,
          ...(actionParagraphs.length > 0
            ? [
                new Paragraph({
                  heading: HeadingLevel.HEADING_1,
                  spacing: { before: 200, after: 100 },
                  children: [
                    new TextRun({
                      text: "KEPUTUSAN & RENCANA TINDAK LANJUT",
                      bold: true,
                      size: 24,
                    }),
                  ],
                }),
                ...actionParagraphs,
              ]
            : []),
          ...(citationParagraphs.length > 0
            ? [
                new Paragraph({
                  heading: HeadingLevel.HEADING_1,
                  spacing: { before: 200, after: 100 },
                  children: [
                    new TextRun({
                      text: "DAFTAR SITASI & SUMBER HUKUM",
                      bold: true,
                      size: 24,
                    }),
                  ],
                }),
                ...citationParagraphs,
              ]
            : []),
          new Paragraph({
            spacing: { before: 240 },
            children: [
              new TextRun({
                text: LEGAL_DISCLAIMER_ID,
                italics: true,
                size: 17,
                color: "71717A",
              }),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, `Dokumen_Rapat_${sanitizeFileName(result.judul_dokumen)}.docx`);
}

export async function exportMeetingPdf(
  result: MeetingToDocResult,
  editedBody?: string
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const margin = 16;
  const maxWidth = 210 - margin * 2;
  let y = 18;

  const ensureSpace = (needed: number) => {
    if (y + needed > 282) {
      pdf.addPage();
      y = 18;
    }
  };

  const writeLine = (text: string, size = 10, bold = false) => {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    const lines = pdf.splitTextToSize(text || "-", maxWidth) as string[];
    ensureSpace(lines.length * (size * 0.45) + 3);
    pdf.text(lines, margin, y);
    y += lines.length * (size * 0.45) + 2;
  };

  writeLine(result.judul_dokumen.toUpperCase(), 13, true);
  writeLine(
    `${result.metadata.instansi} | ${result.metadata.modul} | ${result.metadata.tanggal}`,
    9
  );
  y += 2;
  writeLine("RINGKASAN EKSEKUTIF", 11, true);
  writeLine(result.ringkasan_eksekutif, 9.5);
  y += 2;
  writeLine("NASKAH DOKUMEN", 11, true);
  const body = (editedBody ?? result.isi_dokumen_lengkap).trim();
  body.split(/\n{2,}/).forEach((p) => {
    if (p.trim()) writeLine(p.trim(), 9.3);
  });

  if (result.daftar_keputusan_dan_tindak_lanjut.length > 0) {
    y += 3;
    writeLine("KEPUTUSAN & TINDAK LANJUT", 11, true);
    result.daftar_keputusan_dan_tindak_lanjut.forEach((a, i) => {
      writeLine(
        `${i + 1}. [${a.prioritas}] ${a.tindakan} — PIC: ${a.pic} (${a.target_tenggat})`,
        9.2
      );
    });
  }

  y += 4;
  writeLine(LEGAL_DISCLAIMER_ID, 8);
  pdf.save(`Dokumen_Rapat_${sanitizeFileName(result.judul_dokumen)}.pdf`);
}

export async function exportUniversalCompareDocx(
  result: UniversalCompareResult
): Promise<void> {
  const [{ Document, HeadingLevel, Packer, Paragraph, TextRun }, { saveAs }] =
    await Promise.all([import("docx"), import("file-saver")]);

  const itemParas: InstanceType<typeof Paragraph>[] = [];
  result.perbandingan_detail.forEach((item, idx) => {
    itemParas.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 80 },
        children: [
          new TextRun({
            text: `${idx + 1}. [${item.tingkat_dampak.toUpperCase()} — ${item.jenis_temuan}] ${item.bagian_atau_pasal}`,
            bold: true,
            size: 22,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: `${result.label_dok_1}: `, bold: true, size: 20 }),
          new TextRun({ text: item.ringkasan_dok_1, size: 20 }),
        ],
      }),
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: `${result.label_dok_2}: `, bold: true, size: 20 }),
          new TextRun({ text: item.ringkasan_dok_2, size: 20 }),
        ],
      }),
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: "Analisis & Masukan: ", bold: true, size: 20 }),
          new TextRun({ text: item.analisis_dan_masukan, size: 20 }),
        ],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [
          new TextRun({ text: "Rekomendasi Konkret: ", bold: true, size: 20 }),
          new TextRun({ text: item.rekomendasi_konkret, size: 20 }),
        ],
      })
    );
  });

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            spacing: { after: 100 },
            children: [
              new TextRun({
                text: `LAPORAN PERBANDINGAN DOKUMEN — LEXANUSA`,
                bold: true,
                size: 28,
                color: "111827",
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 140 },
            children: [
              new TextRun({
                text: `${result.judul_analisis} (${result.label_dok_1} vs ${result.label_dok_2}) — Penilaian: ${result.penilaian_utama}`,
                size: 20,
                color: "52525B",
              }),
            ],
          }),
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 140, after: 80 },
            children: [
              new TextRun({ text: "RINGKASAN EKSEKUTIF", bold: true, size: 24 }),
            ],
          }),
          new Paragraph({
            spacing: { after: 140 },
            children: [new TextRun({ text: result.ringkasan_eksekutif, size: 21 })],
          }),
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 140, after: 80 },
            children: [
              new TextRun({ text: "PERBANDINGAN DETAIL", bold: true, size: 24 }),
            ],
          }),
          ...itemParas,
          ...(result.masukan_strategis.length > 0
            ? [
                new Paragraph({
                  heading: HeadingLevel.HEADING_1,
                  spacing: { before: 180, after: 80 },
                  children: [
                    new TextRun({
                      text: "MASUKAN STRATEGIS",
                      bold: true,
                      size: 24,
                    }),
                  ],
                }),
                ...result.masukan_strategis.map(
                  (m, i) =>
                    new Paragraph({
                      spacing: { after: 70 },
                      children: [new TextRun({ text: `${i + 1}. ${m}`, size: 20 })],
                    })
                ),
              ]
            : []),
          new Paragraph({
            spacing: { before: 220 },
            children: [
              new TextRun({
                text: LEGAL_DISCLAIMER_ID,
                italics: true,
                size: 17,
                color: "71717A",
              }),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(
    blob,
    `Perbandingan_Dokumen_${sanitizeFileName(result.judul_analisis)}.docx`
  );
}

export async function exportUniversalComparePdf(
  result: UniversalCompareResult
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const margin = 16;
  const maxWidth = 210 - margin * 2;
  let y = 18;

  const ensureSpace = (needed: number) => {
    if (y + needed > 282) {
      pdf.addPage();
      y = 18;
    }
  };

  const writeLine = (text: string, size = 10, bold = false) => {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    const lines = pdf.splitTextToSize(text || "-", maxWidth) as string[];
    ensureSpace(lines.length * (size * 0.45) + 3);
    pdf.text(lines, margin, y);
    y += lines.length * (size * 0.45) + 2;
  };

  writeLine("LAPORAN PERBANDINGAN DOKUMEN — LEXANUSA", 13, true);
  writeLine(
    `${result.judul_analisis} (${result.label_dok_1} vs ${result.label_dok_2})`,
    10,
    true
  );
  writeLine(`Penilaian Utama: ${result.penilaian_utama}`, 9.5);
  y += 2;
  writeLine("RINGKASAN EKSEKUTIF", 11, true);
  writeLine(result.ringkasan_eksekutif, 9.3);
  y += 2;
  writeLine("PERBANDINGAN DETAIL", 11, true);

  result.perbandingan_detail.forEach((item, i) => {
    writeLine(
      `${i + 1}. [${item.tingkat_dampak} — ${item.jenis_temuan}] ${item.bagian_atau_pasal}`,
      9.8,
      true
    );
    writeLine(`${result.label_dok_1}: ${item.ringkasan_dok_1}`, 9);
    writeLine(`${result.label_dok_2}: ${item.ringkasan_dok_2}`, 9);
    writeLine(`Analisis: ${item.analisis_dan_masukan}`, 9);
    writeLine(`Rekomendasi: ${item.rekomendasi_konkret}`, 9);
    y += 1.5;
  });

  if (result.masukan_strategis.length > 0) {
    y += 2;
    writeLine("MASUKAN STRATEGIS", 11, true);
    result.masukan_strategis.forEach((m, i) => writeLine(`${i + 1}. ${m}`, 9.2));
  }

  y += 4;
  writeLine(LEGAL_DISCLAIMER_ID, 8);
  pdf.save(
    `Perbandingan_Dokumen_${sanitizeFileName(result.judul_analisis)}.pdf`
  );
}
