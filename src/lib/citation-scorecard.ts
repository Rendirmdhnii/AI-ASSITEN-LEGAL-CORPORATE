export type CitationHealthStatus =
  | "aktif"
  | "perlu_penyesuaian"
  | "verifikasi_manual";

export interface CitationScorecardItem {
  id: string;
  citationText: string;
  status: CitationHealthStatus;
  badgeLabel: string;
  note: string;
}

export interface CitationScorecardSummary {
  total: number;
  aktifCount: number;
  perluPenyesuaianCount: number;
  verifikasiManualCount: number;
  items: CitationScorecardItem[];
}

interface VerifiedStatuteRule {
  pattern: RegExp;
  label: string;
  status: CitationHealthStatus;
  note: string;
}

const VERIFIED_RULES: VerifiedStatuteRule[] = [
  {
    pattern: /UU\s*(?:No\.?|Nomor)?\s*1\s*Tahun\s*2023/gi,
    label: "UU No. 1 Tahun 2023 (KUHP Nasional)",
    status: "aktif",
    note: "KUHP Nasional berlaku efektif 2 Januari 2026 sebagai pilar utama hukum pidana materiil.",
  },
  {
    pattern: /UU\s*(?:No\.?|Nomor)?\s*27\s*Tahun\s*2022/gi,
    label: "UU No. 27 Tahun 2022 (Pelindungan Data Pribadi)",
    status: "aktif",
    note: "Berlaku aktif mengatur pemrosesan data pribadi, kewajiban pengendali, dan notifikasi insiden 3x24 jam.",
  },
  {
    pattern: /UU\s*(?:No\.?|Nomor)?\s*24\s*Tahun\s*2009|Perpres\s*(?:No\.?|Nomor)?\s*63\s*Tahun\s*2019/gi,
    label: "UU No. 24 Tahun 2009 & Perpres No. 63 Tahun 2019 (Bahasa Kontrak)",
    status: "aktif",
    note: "Berlaku aktif mewajibkan penggunaan Bahasa Indonesia dalam nota kesepahaman atau perjanjian yang melibatkan pihak Indonesia.",
  },
  {
    pattern: /UU\s*(?:No\.?|Nomor)?\s*6\s*Tahun\s*2023/gi,
    label: "UU No. 6 Tahun 2023 (Penetapan Perppu Cipta Kerja)",
    status: "aktif",
    note: "Berlaku aktif mengubah sebagian ketentuan ketenagakerjaan, perizinan berusaha, dan PT.",
  },
  {
    pattern: /UU\s*(?:No\.?|Nomor)?\s*40\s*Tahun\s*2007/gi,
    label: "UU No. 40 Tahun 2007 (Perseroan Terbatas)",
    status: "aktif",
    note: "Berlaku aktif (sebagian pasal disesuaikan melalui UU No. 6 Tahun 2023 tentang Cipta Kerja).",
  },
  {
    pattern: /UU\s*(?:No\.?|Nomor)?\s*12\s*Tahun\s*2011/gi,
    label: "UU No. 12 Tahun 2011 jo. UU No. 13 Tahun 2022 (P3)",
    status: "aktif",
    note: "Pedoman resmi Pembentukan Peraturan Perundang-undangan dan Naskah Akademik.",
  },
  {
    pattern: /UU\s*(?:No\.?|Nomor)?\s*18\s*Tahun\s*2003/gi,
    label: "UU No. 18 Tahun 2003 (Advokat)",
    status: "aktif",
    note: "Berlaku aktif mengatur profesi advokat dan Rahasia Jabatan (Pasal 19).",
  },
  {
    pattern: /UU\s*(?:No\.?|Nomor)?\s*37\s*Tahun\s*2004/gi,
    label: "UU No. 37 Tahun 2004 (Kepailitan dan PKPU)",
    status: "aktif",
    note: "Berlaku aktif mengatur proses PKPU, pencocokan piutang, dan pemberesan boedel pailit.",
  },
  {
    pattern: /UU\s*(?:No\.?|Nomor)?\s*2\s*Tahun\s*2014|UUJN/gi,
    label: "UU No. 2 Tahun 2014 (Jabatan Notaris / UUJN)",
    status: "aktif",
    note: "Berlaku aktif mengatur kewenangan, bentuk minuta akta, dan protokol Notaris.",
  },
  {
    pattern: /UU\s*(?:No\.?|Nomor)?\s*30\s*Tahun\s*1999/gi,
    label: "UU No. 30 Tahun 1999 (Arbitrase dan APS)",
    status: "aktif",
    note: "Berlaku aktif mengatur penyelesaian sengketa melalui arbitrase (seperti BANI) dan mediasi.",
  },
  {
    pattern: /KUHPerdata|Burgerlijk\s+Wetboek/gi,
    label: "Kitab Undang-Undang Hukum Perdata (KUHPerdata)",
    status: "aktif",
    note: "Berlaku aktif untuk hukum perikatan, perjanjian (Pasal 1320, 1338, 1243, 1266), dan PMH (Pasal 1365).",
  },
  {
    pattern: /PP\s*(?:No\.?|Nomor)?\s*35\s*Tahun\s*2021/gi,
    label: "PP No. 35 Tahun 2021 (PKWT, Alih Daya, Waktu Kerja & PHK)",
    status: "aktif",
    note: "Berlaku aktif sebagai peraturan pelaksana klaster ketenagakerjaan UU Cipta Kerja.",
  },
  {
    pattern: /UU\s*(?:No\.?|Nomor)?\s*23\s*Tahun\s*2014/gi,
    label: "UU No. 23 Tahun 2014 (Pemerintahan Daerah)",
    status: "aktif",
    note: "Berlaku aktif (sebagian disesuaikan melalui UU Cipta Kerja & UU HKPD).",
  },
  // Amended / Superseded Caution Rules
  {
    pattern: /UU\s*(?:No\.?|Nomor)?\s*13\s*Tahun\s*2003/gi,
    label: "UU No. 13 Tahun 2003 (Ketenagakerjaan)",
    status: "perlu_penyesuaian",
    note: "Sebagian pasal PHK, pesangon, dan PKWT telah diubah oleh UU No. 6 Tahun 2023 (Cipta Kerja) & PP No. 35 Tahun 2021. Pastikan menyertakan rujukan perubahannya.",
  },
  {
    pattern: /UU\s*(?:No\.?|Nomor)?\s*8\s*Tahun\s*1981/gi,
    label: "UU No. 8 Tahun 1981 (KUHAP Lama)",
    status: "perlu_penyesuaian",
    note: "Periksa kesesuaian ketentuan hukum acara pidana dengan pembaruan KUHAP Nasional dan ketentuan peralihan yang berlaku.",
  },
  {
    pattern: /\bPasal\s+(372|378|362|338|351|263)\s+KUHP\b(?!.*2023)/gi,
    label: "Pasal KUHP Lama (WvS)",
    status: "perlu_penyesuaian",
    note: "Pastikan menyelaraskan rujukan pasal delik dengan padanan pasal dalam UU No. 1 Tahun 2023 (KUHP Nasional) dan aturan peralihan.",
  },
];

/**
 * Deterministic Citation Verification Scorecard (< 5ms).
 * Scans drafted/reviewed text to classify every legal reference into:
 * - `aktif` (Aktif / Terverifikasi)
 * - `perlu_penyesuaian` (Perlu Penyesuaian / Diubah)
 * - `verifikasi_manual` (Wajib Verifikasi Manual — Putusan MA/PN, Perda, Permen spesifik)
 */
export function buildCitationScorecard(text: string): CitationScorecardSummary {
  const safeText = String(text ?? "");
  const items: CitationScorecardItem[] = [];
  const seen = new Set<string>();

  for (const rule of VERIFIED_RULES) {
    rule.pattern.lastIndex = 0;
    if (rule.pattern.test(safeText)) {
      const key = rule.label.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        items.push({
          id: `cit-${items.length + 1}`,
          citationText: rule.label,
          status: rule.status,
          badgeLabel:
            rule.status === "aktif"
              ? "Aktif / Terverifikasi"
              : "Perlu Penyesuaian / Diubah",
          note: rule.note,
        });
      }
    }
  }

  // Flag specific court rulings, local Perda, or Permen for mandatory manual verification
  const manualPatterns: { rx: RegExp; note: string }[] = [
    {
      rx: /Putusan\s+(?:MA|Mahkamah\s+Agung|MK|PN|PT|PTUN)[^.,;\n]{3,60}/gi,
      note: "Nomor putusan pengadilan wajib diverifikasi langsung pada Direktori Putusan Mahkamah Agung RI.",
    },
    {
      rx: /Perda\s+(?:No\.?|Nomor)?\s*\d+\s*Tahun\s*\d{4}[^.,;\n]{0,40}/gi,
      note: "Peraturan Daerah bersifat lokal dan wajib diverifikasi status keberlakuannya di JDIH daerah terkait.",
    },
    {
      rx: /Permen(?:kumham|kominfo|kes|keu|dag|aker|ATR|ESDM|LHK)?\s+(?:No\.?|Nomor)?\s*\d+\s*Tahun\s*\d{4}/gi,
      note: "Peraturan Menteri sering mengalami perubahan teknis; verifikasi versi terbaru di JDIH kementerian terkait.",
    },
  ];

  for (const mp of manualPatterns) {
    mp.rx.lastIndex = 0;
    const matches = safeText.match(mp.rx) ?? [];
    for (const m of matches.slice(0, 4)) {
      const clean = m.trim();
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        items.push({
          id: `cit-${items.length + 1}`,
          citationText: clean,
          status: "verifikasi_manual",
          badgeLabel: "Wajib Verifikasi Manual",
          note: mp.note,
        });
      }
    }
  }

  const aktifCount = items.filter((i) => i.status === "aktif").length;
  const perluPenyesuaianCount = items.filter(
    (i) => i.status === "perlu_penyesuaian"
  ).length;
  const verifikasiManualCount = items.filter(
    (i) => i.status === "verifikasi_manual"
  ).length;

  return {
    total: items.length,
    aktifCount,
    perluPenyesuaianCount,
    verifikasiManualCount,
    items,
  };
}
