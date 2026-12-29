"use client";

import {
  sanitizeDownloadFilename,
  stripXmlControlChars,
  triggerBlobDownload,
} from "@/lib/safe-download";

export interface RedlineRiskItem {
  clauseRef: string;
  severity: "Tinggi" | "Sedang" | "Rendah" | string;
  legalBasis?: string;
  problematicText: string;
  riskAnalysis: string;
  replacementClause: string;
}

export interface RedlineRiskReport {
  documentName: string;
  overallSummary?: string;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  items: RedlineRiskItem[];
}

function clean(s: unknown): string {
  return stripXmlControlChars(String(s ?? "")).trim();
}

export async function buildRedlineRiskDocxBlob(
  report: RedlineRiskReport
): Promise<Blob> {
  const docx = await import("docx");
  const {
    AlignmentType,
    BorderStyle,
    Document,
    Packer,
    Paragraph,
    ShadingType,
    Table,
    TableCell,
    TableRow,
    TextRun,
    WidthType,
  } = docx;

  const font = "Times New Roman";
  const thin = { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" };
  const borders = { top: thin, bottom: thin, left: thin, right: thin };

  const headerRow = new TableRow({
    tableHeader: true,
    children: [
      { label: "Pasal / Bagian", pct: 14 },
      { label: "Risiko & Dasar Hukum", pct: 26 },
      { label: "Teks Bermasalah", pct: 26 },
      { label: "Usulan Klausul Pengganti (Redline)", pct: 34 },
    ].map(
      (col) =>
        new TableCell({
          width: { size: col.pct, type: WidthType.PERCENTAGE },
          borders,
          shading: { type: ShadingType.CLEAR, fill: "0B2545" },
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: col.label,
                  bold: true,
                  font,
                  size: 20,
                  color: "FFFFFF",
                }),
              ],
            }),
          ],
        })
    ),
  });

  const dataRows = (report.items || []).map(
    (item) =>
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: 14, type: WidthType.PERCENTAGE },
            borders,
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: clean(item.clauseRef || "-"),
                    bold: true,
                    font,
                    size: 20,
                  }),
                ],
              }),
              new Paragraph({
                children: [
                  new TextRun({
                    text: `[${clean(item.severity || "Sedang")}]`,
                    bold: true,
                    font,
                    size: 18,
                    color:
                      /tinggi|high|kritis/i.test(item.severity)
                        ? "991B1B"
                        : /rendah|low/i.test(item.severity)
                          ? "065F46"
                          : "92400E",
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 26, type: WidthType.PERCENTAGE },
            borders,
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: clean(item.riskAnalysis),
                    font,
                    size: 20,
                  }),
                ],
              }),
              ...(item.legalBasis
                ? [
                    new Paragraph({
                      spacing: { before: 80 },
                      children: [
                        new TextRun({
                          text: `Dasar Hukum: ${clean(item.legalBasis)}`,
                          italics: true,
                          font,
                          size: 18,
                          color: "334155",
                        }),
                      ],
                    }),
                  ]
                : []),
            ],
          }),
          new TableCell({
            width: { size: 26, type: WidthType.PERCENTAGE },
            borders,
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: clean(item.problematicText || "-"),
                    font,
                    size: 19,
                    color: "475569",
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 34, type: WidthType.PERCENTAGE },
            borders,
            shading: { type: ShadingType.CLEAR, fill: "F8FAFC" },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: clean(item.replacementClause || "-"),
                    font,
                    size: 20,
                    color: "0B2545",
                  }),
                ],
              }),
            ],
          }),
        ],
      })
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1417, bottom: 1417, left: 1417, right: 1417 },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 80 },
            children: [
              new TextRun({
                text: "MEMO REDLINE RISIKO KONTRAK",
                bold: true,
                font,
                size: 28,
                color: "0B2545",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: `Dokumen: ${clean(report.documentName)} · Risiko Tinggi: ${report.highCount} | Sedang: ${report.mediumCount} | Rendah: ${report.lowCount}`,
                font,
                size: 20,
                color: "475569",
              }),
            ],
          }),
          ...(report.overallSummary
            ? [
                new Paragraph({
                  spacing: { after: 200 },
                  children: [
                    new TextRun({
                      text: clean(report.overallSummary),
                      font,
                      size: 22,
                    }),
                  ],
                }),
              ]
            : []),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [headerRow, ...dataRows],
          }),
          new Paragraph({
            spacing: { before: 240 },
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "Draf Kerja Digital LexaNusa — Wajib melalui penelaahan akhir Advokat/Praktisi Hukum berizin sebelum digunakan secara resmi.",
                italics: true,
                font,
                size: 16,
                color: "64748B",
              }),
            ],
          }),
        ],
      },
    ],
  });

  return Packer.toBlob(doc);
}

export async function exportRedlineRiskDocx(
  report: RedlineRiskReport
): Promise<void> {
  const blob = await buildRedlineRiskDocxBlob(report);
  const filename = sanitizeDownloadFilename(
    `Memo_Redline_Risiko_${report.documentName || "Kontrak"}`,
    "docx"
  );
  triggerBlobDownload(blob, filename);
}
