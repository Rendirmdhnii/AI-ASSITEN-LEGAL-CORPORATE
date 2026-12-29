export type LegalBasisStatus = "berlaku" | "diubah" | "spesifik";

export interface NormalizedLegalBasis {
  id: string;
  regulation: string;
  title: string;
  articles: string[];
  status: LegalBasisStatus;
  statusLabel: "Aktif / Berlaku" | "Sebagian Diubah" | "Rujukan Spesifik";
  note?: string;
  source_id?: string | null;
}

interface CoreStatuteDef {
  key: string; // canonical key e.g. "uu:40/2007", "pp:5/2021", "code:kuhperdata"
  regulation: string;
  title: string;
  status: "berlaku" | "diubah";
  note?: string;
  aliases?: RegExp[];
}

export const CORE_INDONESIAN_STATUTES: CoreStatuteDef[] = [
  // Korporasi, Perizinan & Bisnis
  {
    key: "uu:40/2007",
    regulation: "UU No. 40 Tahun 2007",
    title: "Perseroan Terbatas",
    status: "berlaku",
    note: "Sebagian ketentuan disesuaikan oleh UU No. 6 Tahun 2023 (Cipta Kerja).",
    aliases: [/\bUU\s+PT\b/gi, /\bUndang-Undang\s+Perseroan\s+Terbatas\b/gi],
  },
  {
    key: "uu:6/2023",
    regulation: "UU No. 6 Tahun 2023",
    title: "Penetapan Perppu Cipta Kerja Menjadi Undang-Undang",
    status: "berlaku",
    aliases: [/\bUU\s+Cipta\s+Kerja\b/gi, /\bUU\s+CK\b/gi],
  },
  {
    key: "pp:5/2021",
    regulation: "PP No. 5 Tahun 2021",
    title: "Penyelenggaraan Perizinan Berusaha Berbasis Risiko (OSS-RBA)",
    status: "berlaku",
  },
  {
    key: "pp:8/2021",
    regulation: "PP No. 8 Tahun 2021",
    title: "Modal Dasar Perseroan serta Pendaftaran Pendirian, Perubahan, dan Pembubaran PT UMKM",
    status: "berlaku",
  },
  {
    key: "uu:5/1999",
    regulation: "UU No. 5 Tahun 1999",
    title: "Larangan Praktek Monopoli dan Persaingan Usaha Tidak Sehat",
    status: "berlaku",
    aliases: [/\bUU\s+KPPU\b/gi],
  },
  {
    key: "uu:8/1999",
    regulation: "UU No. 8 Tahun 1999",
    title: "Perlindungan Konsumen",
    status: "berlaku",
    aliases: [/\bUUPK\b/g],
  },
  {
    key: "uu:37/2004",
    regulation: "UU No. 37 Tahun 2004",
    title: "Kepailitan dan Penundaan Kewajiban Pembayaran Utang (PKPU)",
    status: "berlaku",
    aliases: [/\bUU\s+Kepailitan\b/gi, /\bUU\s+KPKPU\b/gi],
  },
  {
    key: "uu:7/2021",
    regulation: "UU No. 7 Tahun 2021",
    title: "Harmonisasi Peraturan Perpajakan (HPP)",
    status: "berlaku",
    aliases: [/\bUU\s+HPP\b/gi],
  },
  // Ketenagakerjaan
  {
    key: "pp:35/2021",
    regulation: "PP No. 35 Tahun 2021",
    title: "PKWT, Alih Daya, Waktu Kerja dan Waktu Istirahat, dan PHK",
    status: "berlaku",
  },
  {
    key: "pp:36/2021",
    regulation: "PP No. 36 Tahun 2021",
    title: "Pengupahan",
    status: "diubah",
    note: "Diubah sebagian oleh PP No. 51 Tahun 2023 tentang Perubahan atas PP Pengupahan.",
  },
  {
    key: "pp:51/2023",
    regulation: "PP No. 51 Tahun 2023",
    title: "Perubahan atas PP No. 36 Tahun 2021 tentang Pengupahan",
    status: "berlaku",
  },
  {
    key: "uu:13/2003",
    regulation: "UU No. 13 Tahun 2003",
    title: "Ketenagakerjaan",
    status: "diubah",
    note: "Diubah sebagian oleh UU No. 6 Tahun 2023 tentang Cipta Kerja.",
    aliases: [/\bUU\s+Ketenagakerjaan\b/gi],
  },
  {
    key: "uu:2/2004",
    regulation: "UU No. 2 Tahun 2004",
    title: "Penyelesaian Perselisihan Hubungan Industrial (PPHI)",
    status: "berlaku",
    aliases: [/\bUU\s+PPHI\b/gi],
  },
  // Data Pribadi, Digital & HKI
  {
    key: "uu:27/2022",
    regulation: "UU No. 27 Tahun 2022",
    title: "Pelindungan Data Pribadi (UU PDP)",
    status: "berlaku",
    aliases: [/\bUU\s+PDP\b/gi],
  },
  {
    key: "uu:1/2024",
    regulation: "UU No. 1 Tahun 2024",
    title: "Perubahan Kedua atas UU Informasi dan Transaksi Elektronik (ITE)",
    status: "berlaku",
    aliases: [/\bUU\s+ITE\b/gi],
  },
  {
    key: "uu:11/2008",
    regulation: "UU No. 11 Tahun 2008",
    title: "Informasi dan Transaksi Elektronik",
    status: "diubah",
    note: "Diubah oleh UU No. 19 Tahun 2016 dan UU No. 1 Tahun 2024.",
  },
  {
    key: "uu:19/2016",
    regulation: "UU No. 19 Tahun 2016",
    title: "Perubahan atas UU Informasi dan Transaksi Elektronik",
    status: "diubah",
    note: "Diubah kembali oleh UU No. 1 Tahun 2024.",
  },
  {
    key: "uu:28/2014",
    regulation: "UU No. 28 Tahun 2014",
    title: "Hak Cipta",
    status: "berlaku",
  },
  {
    key: "uu:20/2016",
    regulation: "UU No. 20 Tahun 2016",
    title: "Merek dan Indikasi Geografis",
    status: "berlaku",
  },
  // Pidana, Perdata & Hukum Acara
  {
    key: "uu:1/2023",
    regulation: "UU No. 1 Tahun 2023",
    title: "Kitab Undang-Undang Hukum Pidana (KUHP Nasional)",
    status: "berlaku",
    aliases: [/\bKUHP\s+Baru\b/gi, /\bKUHP\s+Nasional\b/gi],
  },
  {
    key: "uu:8/1981",
    regulation: "UU No. 8 Tahun 1981",
    title: "Hukum Acara Pidana (KUHAP)",
    status: "diubah",
    note: "Perhatikan ketentuan penyesuaian hukum acara pidana yang berlaku.",
    aliases: [/\bKUHAP\b/g],
  },
  {
    key: "code:kuhperdata",
    regulation: "KUHPerdata (Burgerlijk Wetboek)",
    title: "Kitab Undang-Undang Hukum Perdata",
    status: "berlaku",
    aliases: [/\bKUH\s*Perdata\b/gi, /\bBurgerlijk\s+Wetboek\b/gi, /\bBW\b/g],
  },
  {
    key: "code:hir",
    regulation: "HIR (Herziene Inlandsch Reglement)",
    title: "Hukum Acara Perdata Wilayah Jawa dan Madura",
    status: "berlaku",
    aliases: [/\bHIR\b/g],
  },
  {
    key: "code:rbg",
    regulation: "RBg (Rechtsreglement voor de Buitengewesten)",
    title: "Hukum Acara Perdata Wilayah Luar Jawa dan Madura",
    status: "berlaku",
    aliases: [/\bRBg\b/g],
  },
  {
    key: "uu:48/2009",
    regulation: "UU No. 48 Tahun 2009",
    title: "Kekuasaan Kehakiman",
    status: "berlaku",
  },
  {
    key: "uu:30/1999",
    regulation: "UU No. 30 Tahun 1999",
    title: "Arbitrase dan Alternatif Penyelesaian Sengketa",
    status: "berlaku",
  },
  // Profesi Hukum, Kenotariatan & Bahasa
  {
    key: "uu:18/2003",
    regulation: "UU No. 18 Tahun 2003",
    title: "Advokat",
    status: "berlaku",
    aliases: [/\bUU\s+Advokat\b/gi],
  },
  {
    key: "uu:2/2014",
    regulation: "UU No. 2 Tahun 2014",
    title: "Perubahan atas UU No. 30 Tahun 2004 tentang Jabatan Notaris (UUJN)",
    status: "berlaku",
    aliases: [/\bUUJN\b/g],
  },
  {
    key: "uu:24/2009",
    regulation: "UU No. 24 Tahun 2009",
    title: "Bendera, Bahasa, dan Lambang Negara, serta Lagu Kebangsaan",
    status: "berlaku",
  },
  {
    key: "perpres:63/2019",
    regulation: "Perpres No. 63 Tahun 2019",
    title: "Penggunaan Bahasa Indonesia",
    status: "berlaku",
  },
  // Pertanahan, Properti & Jaminan
  {
    key: "uu:5/1960",
    regulation: "UU No. 5 Tahun 1960",
    title: "Peraturan Dasar Pokok-Pokok Agraria (UUPA)",
    status: "berlaku",
    aliases: [/\bUUPA\b/g],
  },
  {
    key: "pp:24/1997",
    regulation: "PP No. 24 Tahun 1997",
    title: "Pendaftaran Tanah",
    status: "diubah",
    note: "Diubah sebagian oleh PP No. 18 Tahun 2021.",
  },
  {
    key: "pp:18/2021",
    regulation: "PP No. 18 Tahun 2021",
    title: "Hak Pengelolaan, Hak Atas Tanah, Satuan Rumah Susun, dan Pendaftaran Tanah",
    status: "berlaku",
  },
  {
    key: "uu:4/1996",
    regulation: "UU No. 4 Tahun 1996",
    title: "Hak Tanggungan atas Tanah beserta Benda-Benda yang Berkaitan dengan Tanah",
    status: "berlaku",
    aliases: [/\bUUHT\b/g],
  },
  {
    key: "uu:42/1999",
    regulation: "UU No. 42 Tahun 1999",
    title: "Jaminan Fidusia",
    status: "berlaku",
  },
  // Pemerintahan, Legislasi & PTUN
  {
    key: "uu:12/2011",
    regulation: "UU No. 12 Tahun 2011",
    title: "Pembentukan Peraturan Perundang-undangan",
    status: "berlaku",
    note: "Diubah terakhir oleh UU No. 13 Tahun 2022.",
  },
  {
    key: "uu:13/2022",
    regulation: "UU No. 13 Tahun 2022",
    title: "Perubahan Kedua atas UU No. 12 Tahun 2011 tentang Pembentukan PUU",
    status: "berlaku",
  },
  {
    key: "uu:30/2014",
    regulation: "UU No. 30 Tahun 2014",
    title: "Administrasi Pemerintahan",
    status: "berlaku",
  },
  {
    key: "uu:23/2014",
    regulation: "UU No. 23 Tahun 2014",
    title: "Pemerintahan Daerah",
    status: "berlaku",
  },
  {
    key: "uu:5/1986",
    regulation: "UU No. 5 Tahun 1986",
    title: "Peradilan Tata Usaha Negara (PTUN)",
    status: "diubah",
    note: "Diubah terakhir oleh UU No. 51 Tahun 2009.",
  },
  {
    key: "uu:51/2009",
    regulation: "UU No. 51 Tahun 2009",
    title: "Perubahan Kedua atas UU Peradilan Tata Usaha Negara",
    status: "berlaku",
  },
  // Keluarga
  {
    key: "uu:1/1974",
    regulation: "UU No. 1 Tahun 1974",
    title: "Perkawinan",
    status: "diubah",
    note: "Diubah sebagian oleh UU No. 16 Tahun 2019.",
  },
  {
    key: "uu:16/2019",
    regulation: "UU No. 16 Tahun 2019",
    title: "Perubahan atas UU No. 1 Tahun 1974 tentang Perkawinan",
    status: "berlaku",
  },
  {
    key: "uu:20/2023",
    regulation: "UU No. 20 Tahun 2023",
    title: "Aparatur Sipil Negara (ASN)",
    status: "berlaku",
  },
];

const CORE_STATUTE_MAP = new Map<string, CoreStatuteDef>(
  CORE_INDONESIAN_STATUTES.map((s) => [s.key, s])
);

function statusToLabel(
  status: LegalBasisStatus
): "Aktif / Berlaku" | "Sebagian Diubah" | "Rujukan Spesifik" {
  if (status === "berlaku") return "Aktif / Berlaku";
  if (status === "diubah") return "Sebagian Diubah";
  return "Rujukan Spesifik";
}

function expandArticleReference(raw: string): string[] {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  // Match "Pasal 7 ayat (1), (2), (4)" or "Pasal 7 ayat (1)–(4)"
  const multiAyat = cleaned.match(
    /^(Pasal\s+\d+[A-Z]?)\s+ayat\s*(\(\d+\)(?:\s*(?:,|dan|&|s\.?d\.?|[-–])\s*\(\d+\))+)$/i
  );
  if (multiAyat) {
    const base = multiAyat[1];
    const ayatNums = multiAyat[2].match(/\(\d+\)/g) ?? [];
    if (ayatNums.length > 0) {
      return ayatNums.map((a) => `${base} ayat ${a}`);
    }
  }
  return [cleaned];
}

function extractArticlesNearIndex(text: string, matchStart: number, matchEnd: number): string[] {
  const windowStart = Math.max(0, matchStart - 95);
  const windowEnd = Math.min(text.length, matchEnd + 95);
  const slice = text.slice(windowStart, windowEnd);

  const pasalRegex =
    /Pasal\s+\d+[A-Z]?(?:\s+ayat\s*\(\d+\)(?:\s*(?:,|dan|&|s\.?d\.?|[-–])\s*\(\d+\))*)?/gi;
  const found: string[] = [];
  const seen = new Set<string>();

  let m: RegExpExecArray | null;
  while ((m = pasalRegex.exec(slice)) !== null) {
    for (const expanded of expandArticleReference(m[0])) {
      const k = expanded.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        found.push(expanded);
      }
    }
  }
  return found;
}

function canonicalizeRegulationKey(raw: string): {
  key: string | null;
  displayRegulation: string;
} {
  const s = raw.replace(/\s+/g, " ").trim();

  // Check numbered statutes
  const uu = s.match(
    /(?:Undang-Undang|UU)\s+(?:RI\s+)?(?:Nomor|No\.?)?\s*(\d+)\s*(?:Tahun|\/)\s*(\d{4})/i
  );
  if (uu) {
    return {
      key: `uu:${Number(uu[1])}/${uu[2]}`,
      displayRegulation: `UU No. ${Number(uu[1])} Tahun ${uu[2]}`,
    };
  }

  const pp = s.match(
    /(?:Peraturan\s+Pemerintah|PP)\s+(?:Nomor|No\.?)?\s*(\d+)\s*(?:Tahun|\/)\s*(\d{4})/i
  );
  if (pp) {
    return {
      key: `pp:${Number(pp[1])}/${pp[2]}`,
      displayRegulation: `PP No. ${Number(pp[1])} Tahun ${pp[2]}`,
    };
  }

  const perpres = s.match(
    /(?:Peraturan\s+Presiden|Perpres)\s+(?:Nomor|No\.?)?\s*(\d+)\s*(?:Tahun|\/)\s*(\d{4})/i
  );
  if (perpres) {
    return {
      key: `perpres:${Number(perpres[1])}/${perpres[2]}`,
      displayRegulation: `Perpres No. ${Number(perpres[1])} Tahun ${perpres[2]}`,
    };
  }

  const perma = s.match(
    /(?:Peraturan\s+Mahkamah\s+Agung|PERMA|SEMA)\s+(?:Nomor|No\.?)?\s*(\d+)\s*(?:Tahun|\/)\s*(\d{4})/i
  );
  if (perma) {
    const prefix = /SEMA/i.test(perma[0]) ? "SEMA" : "PERMA";
    return {
      key: `${prefix.toLowerCase()}:${Number(perma[1])}/${perma[2]}`,
      displayRegulation: `${prefix} No. ${Number(perma[1])} Tahun ${perma[2]}`,
    };
  }

  const permen = s.match(
    /(?:Peraturan\s+Menteri|Permen[a-z]*|PMK)\s+(?:Nomor|No\.?)?\s*([0-9A-Z./\-]+)\s*(?:Tahun|\/)\s*(\d{4})/i
  );
  if (permen) {
    return {
      key: `permen:${permen[1].toLowerCase()}/${permen[2]}`,
      displayRegulation: s,
    };
  }

  // Named codes & aliases
  for (const def of CORE_INDONESIAN_STATUTES) {
    if (def.aliases) {
      for (const rx of def.aliases) {
        rx.lastIndex = 0;
        if (rx.test(s)) {
          return { key: def.key, displayRegulation: def.regulation };
        }
      }
    }
  }

  return { key: null, displayRegulation: s };
}

/**
 * Deterministically extracts ALL Indonesian statutory references & nearby article
 * numbers from free text and verifies them against the 42+ Core Statute Registry.
 */
export function extractAndVerifyCitations(text: string): NormalizedLegalBasis[] {
  if (!text || !text.trim()) return [];
  const cleanText = text.replace(/\*\*/g, "");

  const byKey = new Map<string, NormalizedLegalBasis>();

  const upsert = (
    key: string,
    displayReg: string,
    articles: string[],
    fallbackTitle?: string
  ) => {
    const def = CORE_STATUTE_MAP.get(key);
    const existing = byKey.get(key);
    if (existing) {
      const merged = new Set(existing.articles.map((a) => a.toLowerCase()));
      for (const art of articles) {
        if (!merged.has(art.toLowerCase())) {
          merged.add(art.toLowerCase());
          existing.articles.push(art);
        }
      }
      return;
    }

    const status: LegalBasisStatus = def ? def.status : "spesifik";
    byKey.set(key, {
      id: key,
      regulation: def ? def.regulation : displayReg,
      title: def ? def.title : fallbackTitle || "Peraturan Perundang-undangan Terkait",
      articles: [...articles],
      status,
      statusLabel: statusToLabel(status),
      note: def?.note,
      source_id: def ? `CORE-${key.toUpperCase()}` : null,
    });
  };

  const numberedPatterns: RegExp[] = [
    /(?:Undang-Undang|UU)\s+(?:RI\s+)?(?:Nomor|No\.?)?\s*(\d+)\s*(?:Tahun|\/)\s*(\d{4})/gi,
    /(?:Peraturan\s+Pemerintah|PP)\s+(?:Nomor|No\.?)?\s*(\d+)\s*(?:Tahun|\/)\s*(\d{4})/gi,
    /(?:Peraturan\s+Presiden|Perpres)\s+(?:Nomor|No\.?)?\s*(\d+)\s*(?:Tahun|\/)\s*(\d{4})/gi,
    /(?:Peraturan\s+Mahkamah\s+Agung|PERMA|SEMA)\s+(?:Nomor|No\.?)?\s*(\d+)\s*(?:Tahun|\/)\s*(\d{4})/gi,
    /(?:Peraturan\s+Menteri|Permen[a-z]*|PMK)\s+(?:Nomor|No\.?)?\s*([0-9A-Z./\-]+)\s*(?:Tahun|\/)\s*(\d{4})/gi,
  ];

  for (const rx of numberedPatterns) {
    rx.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = rx.exec(cleanText)) !== null) {
      // Ignore fictional PP No. 33/2026 if ever encountered
      if (/33\s*(?:Tahun|\/)\s*2026/i.test(m[0])) continue;
      const { key, displayRegulation } = canonicalizeRegulationKey(m[0]);
      if (!key) continue;
      const articles = extractArticlesNearIndex(
        cleanText,
        m.index,
        m.index + m[0].length
      );
      upsert(key, displayRegulation, articles);
    }
  }

  // Named codes & abbreviations (UU PT, UU Cipta Kerja, KUHPerdata, HIR, RBg, UUJN, UU PDP, etc.)
  for (const def of CORE_INDONESIAN_STATUTES) {
    if (!def.aliases) continue;
    for (const rx of def.aliases) {
      rx.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = rx.exec(cleanText)) !== null) {
        const articles = extractArticlesNearIndex(
          cleanText,
          m.index,
          m.index + m[0].length
        );
        upsert(def.key, def.regulation, articles);
      }
    }
  }

  return Array.from(byKey.values());
}

/**
 * Merges AI-structured `legal_basis` items with deterministic extraction from the
 * full answer text so the right-hand panel NEVER drops valid citations to 0 rujukan.
 */
export function mergeAndNormalizeLegalBasis(
  aiItems: unknown,
  fullAnswerText: string
): NormalizedLegalBasis[] {
  const byKey = new Map<string, NormalizedLegalBasis>();

  const addOrMerge = (item: NormalizedLegalBasis) => {
    const existing = byKey.get(item.id);
    if (!existing) {
      byKey.set(item.id, { ...item, articles: [...item.articles] });
      return;
    }
    const seen = new Set(existing.articles.map((a) => a.toLowerCase()));
    for (const art of item.articles) {
      if (!seen.has(art.toLowerCase())) {
        seen.add(art.toLowerCase());
        existing.articles.push(art);
      }
    }
    if (
      existing.title === "Peraturan Perundang-undangan Terkait" &&
      item.title &&
      item.title !== "Peraturan Perundang-undangan Terkait"
    ) {
      existing.title = item.title;
    }
    if (!existing.note && item.note) existing.note = item.note;
  };

  if (Array.isArray(aiItems)) {
    for (const raw of aiItems) {
      const rec = (raw ?? {}) as Record<string, unknown>;
      const rawReg = String(rec.regulation ?? rec.regulasi ?? "").trim();
      if (!rawReg || /33\s*(?:Tahun|\/)\s*2026/i.test(rawReg)) continue;

      const { key, displayRegulation } = canonicalizeRegulationKey(rawReg);
      const id =
        key ??
        `custom:${rawReg
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .slice(0, 48)}`;
      const def = key ? CORE_STATUTE_MAP.get(key) : undefined;

      const rawArticles: string[] = [];
      if (Array.isArray(rec.articles)) {
        for (const a of rec.articles) {
          const s = String(a ?? "").trim();
          if (s) rawArticles.push(...expandArticleReference(s));
        }
      } else if (typeof rec.pasal_terkait === "string" && rec.pasal_terkait.trim()) {
        for (const part of rec.pasal_terkait.split(/[,;]/)) {
          const s = part.trim();
          if (s) rawArticles.push(...expandArticleReference(s));
        }
      }

      const aiStatus = String(rec.status ?? "").toLowerCase();
      const status: LegalBasisStatus = def
        ? def.status
        : aiStatus === "diubah"
          ? "diubah"
          : aiStatus === "berlaku"
            ? "berlaku"
            : "spesifik";

      const rawTitle = String(rec.title ?? rec.judul ?? "").trim();
      const rawNote = String(rec.note ?? rec.kutipan_relevan ?? "").trim();

      addOrMerge({
        id,
        regulation: def ? def.regulation : displayRegulation,
        title: def ? def.title : rawTitle || "Peraturan Perundang-undangan Terkait",
        articles: rawArticles,
        status,
        statusLabel: statusToLabel(status),
        note: def?.note || rawNote || undefined,
        source_id: def ? `CORE-${def.key.toUpperCase()}` : null,
      });
    }
  }

  // Augment with deterministic extraction over the full answer text
  for (const extracted of extractAndVerifyCitations(fullAnswerText)) {
    addOrMerge(extracted);
  }

  return Array.from(byKey.values());
}
