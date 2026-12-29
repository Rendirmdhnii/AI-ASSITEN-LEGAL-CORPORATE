import type { DocumentBlock, LegalDocumentAST } from "@/types/document-ast";

export interface BilingualPair {
  en: string;
  id: string;
}

/**
 * Parses `<<<EN>>> ... <<<ID>>> ...` paired clauses emitted by the AI when
 * Bilingual Dual-Column (EN | ID) contract mode is enabled.
 */
export function extractBilingualPairs(markdown: string): BilingualPair[] {
  const pairs: BilingualPair[] = [];
  const regex =
    /<<<EN>>>([\s\S]*?)<<<ID>>>([\s\S]*?)(?=<<<EN>>>|$)/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(markdown)) !== null) {
    const en = (match[1] || "").trim();
    const id = (match[2] || "").trim();
    if (en || id) {
      pairs.push({ en, id });
    }
  }
  return pairs;
}

/**
 * Converts a bilingual markdown draft containing `<<<EN>>> ... <<<ID>>> ...` pairs
 * into a clean side-by-side 2-column institutional contract `LegalDocumentAST`
 * compliant with UU No. 24 Tahun 2009 & Perpres No. 63 Tahun 2019.
 */
export function buildBilingualContractAST(
  markdown: string,
  opts: {
    title?: string;
    prevailingLanguage: "English" | "Bahasa Indonesia";
  }
): LegalDocumentAST | null {
  const pairs = extractBilingualPairs(markdown);
  if (pairs.length === 0) return null;

  const governingClauseEn =
    opts.prevailingLanguage === "English"
      ? "GOVERNING LANGUAGE. In compliance with Law No. 24 of 2009 and Presidential Regulation No. 63 of 2019, this Agreement is executed in both English and Indonesian. In the event of any inconsistency or conflict between the English text and the Indonesian text, the English text shall prevail and the Indonesian text shall be deemed automatically amended to conform to the English text."
      : "GOVERNING LANGUAGE. In compliance with Law No. 24 of 2009 and Presidential Regulation No. 63 of 2019, this Agreement is executed in both English and Indonesian. In the event of any inconsistency or conflict between the English text and the Indonesian text, the Indonesian text shall prevail.";

  const governingClauseId =
    opts.prevailingLanguage === "English"
      ? "BAHASA YANG BERLAKU. Sesuai dengan UU No. 24 Tahun 2009 dan Perpres No. 63 Tahun 2019, Perjanjian ini dibuat dalam Bahasa Inggris dan Bahasa Indonesia. Dalam hal terdapat ketidaksesuaian atau perbedaan penafsiran antara teks Bahasa Inggris dan teks Bahasa Indonesia, maka teks Bahasa Inggris yang berlaku dan teks Bahasa Indonesia dianggap disesuaikan secara otomatis."
      : "BAHASA YANG BERLAKU. Sesuai dengan UU No. 24 Tahun 2009 dan Perpres No. 63 Tahun 2019, Perjanjian ini dibuat dalam Bahasa Inggris dan Bahasa Indonesia. Dalam hal terdapat ketidaksesuaian atau perbedaan penafsiran antara teks Bahasa Inggris dan teks Bahasa Indonesia, maka teks Bahasa Indonesia yang berlaku.";

  const hasGoverning = pairs.some(
    (p) =>
      /governing\s+language/i.test(p.en) || /bahasa\s+yang\s+berlaku/i.test(p.id)
  );

  const finalPairs = hasGoverning
    ? pairs
    : [...pairs, { en: governingClauseEn, id: governingClauseId }];

  const blocks: DocumentBlock[] = [
    {
      type: "table",
      caption: `PERJANJIAN BILINGUAL (EN | ID) — Prevailing Language: ${opts.prevailingLanguage}`,
      headers: ["ENGLISH VERSION", "VERSI BAHASA INDONESIA"],
      rows: finalPairs.map((p) => [p.en, p.id]),
      columnWidthsPercent: [50, 50],
    },
  ];

  return {
    stylePreset: "klasik_hukum",
    documentLayout: "contract_agreement",
    category: "contract",
    title:
      opts.title?.trim() ||
      "BILINGUAL COMMERCIAL AGREEMENT / PERJANJIAN KOMERSIAL BILINGUAL",
    subtitle: `Executed pursuant to Law No. 24/2009 & Presidential Regulation No. 63/2019 · Prevailing: ${opts.prevailingLanguage}`,
    blocks,
    missingPlaceholders: [],
    signatures: [
      {
        roleLabel: "FIRST PARTY / PIHAK PERTAMA",
        name: "[Authorized Signatory / Penandatangan Berwenang]",
        title: "Director / Direktur",
        showMaterai: true,
      },
      {
        roleLabel: "SECOND PARTY / PIHAK KEDUA",
        name: "[Authorized Signatory / Penandatangan Berwenang]",
        title: "Director / Direktur",
        showMaterai: true,
      },
    ],
  };
}
