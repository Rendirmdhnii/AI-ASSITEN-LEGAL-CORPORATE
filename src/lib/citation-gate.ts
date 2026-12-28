import { VERIFIED_STATUTE_CORPUS } from "@/lib/legal-corpus";
import type { StatuteCorpusEntry } from "@/types/legal";

export interface CitationGateItem {
  regulasi: string;
  source_id: string | null;
  status_verifikasi:
    | "Terverifikasi"
    | "Perlu Verifikasi Transisi"
    | "Perlu Verifikasi Manual";
  status_berlaku: string;
  catatan: string;
  url_resmi?: string;
}

export interface CitationAuditSummary {
  total: number;
  verified: number;
  needsVerification: number;
  items: CitationGateItem[];
}

const STATUTE_PATTERNS: RegExp[] = [
  /(?:Pasal\s+\d+(?:\s*(?:ayat\s*\(\d+\)|jo\.|s\.d\.|\-\s*\d+))*\s+)?(?:UU|Undang-Undang)\s+(?:No\.?|Nomor)\s*\d+\s*(?:Tahun|\/)\s*\d{4}/gi,
  /(?:Pasal\s+\d+(?:\s*ayat\s*\(\d+\))*\s+)?PP\s+(?:No\.?|Nomor)\s*\d+\s*(?:Tahun|\/)\s*\d{4}/gi,
  /(?:Pasal\s+\d+\s+)?PERMA\s+(?:No\.?|Nomor)\s*\d+\s*(?:Tahun|\/)\s*\d{4}/gi,
  /(?:Pasal\s+\d+(?:\s*[\-–]\s*\d+)?\s+)?KUHPerdata/gi,
  /(?:Pasal\s+\d+(?:\s*[\-–]\s*\d+)?\s+)?KUHAP(?:\s+(?:Lama|Baru))?/gi,
  /(?:Pasal\s+\d+(?:\s*[\-–]\s*\d+)?\s+)?KUHP(?:\s+(?:Lama|Baru))?/gi,
];

function normalizeForMatch(s: string): string {
  return s
    .toLowerCase()
    .replace(/undang-undang/g, "uu")
    .replace(/nomor/g, "no")
    .replace(/tahun/g, "/")
    .replace(/[.\s]+/g, " ")
    .trim();
}

function extractNumberYear(s: string): string | null {
  const m = s.match(/(\d+)\s*(?:tahun|\/)\s*(\d{4})/i);
  if (!m) return null;
  return `${m[1]}/${m[2]}`;
}

function isOldTransitionalCriminal(ref: string): boolean {
  const lower = ref.toLowerCase();
  return (
    lower.includes("8/1981") ||
    lower.includes("8 tahun 1981") ||
    lower.includes("wvs") ||
    lower.includes("kuhp lama") ||
    lower.includes("kuhap lama") ||
    /\bkuhap\b/i.test(ref)
  );
}

/**
 * Pure deterministic TypeScript Citation Verification Gate.
 * Extracts statutory references from generated text and verifies strictly
 * against VERIFIED_STATUTE_CORPUS + user-uploaded customCorpus.
 */
export function runCitationVerificationGate(
  text: string,
  customCorpus: StatuteCorpusEntry[] = []
): CitationAuditSummary {
  const allCorpus = [...VERIFIED_STATUTE_CORPUS, ...customCorpus];
  const rawMatches = new Set<string>();

  for (const pattern of STATUTE_PATTERNS) {
    const matches = text.match(pattern) ?? [];
    for (const m of matches) {
      const cleaned = m.replace(/\s+/g, " ").trim();
      if (cleaned.length >= 4) rawMatches.add(cleaned);
    }
  }

  const items: CitationGateItem[] = [];
  const seenKeys = new Set<string>();

  for (const ref of rawMatches) {
    const key = normalizeForMatch(ref);
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const numYear = extractNumberYear(ref);
    const pasalMatch = ref.match(/Pasal\s+(\d+)/i);
    const pasalNum = pasalMatch ? pasalMatch[1] : null;

    const matched = allCorpus.find((entry) => {
      const entryHay = normalizeForMatch(`${entry.regulasi} ${entry.pasal}`);
      if (numYear) {
        const entryNumYear = extractNumberYear(entry.regulasi);
        if (entryNumYear === numYear) {
          return !pasalNum || entryHay.includes(`pasal ${pasalNum}`);
        }
      }
      if (key.includes("kuhperdata") && entryHay.includes("kuhperdata")) {
        return !pasalNum || entryHay.includes(`pasal ${pasalNum}`);
      }
      if (key.includes("kuhp") && entryHay.includes("kuhp")) {
        return !pasalNum || entryHay.includes(`pasal ${pasalNum}`);
      }
      if (key.includes("kuhap") && entryHay.includes("kuhap")) {
        return !pasalNum || entryHay.includes(`pasal ${pasalNum}`);
      }
      return false;
    });

    if (matched) {
      const isTransitional =
        isOldTransitionalCriminal(ref) ||
        matched.status_berlaku === "Perlu Verifikasi Transisi" ||
        matched.status_berlaku === "Dicabut / Digantikan";

      items.push({
        regulasi: ref,
        source_id: matched.source_id,
        status_verifikasi: isTransitional
          ? "Perlu Verifikasi Transisi"
          : "Terverifikasi",
        status_berlaku: matched.status_berlaku,
        catatan: isTransitional
          ? "Periksa silang keberlakuan terhadap 3 pilar hukum pidana nasional (KUHP Baru UU No. 1/2023, KUHAP Baru, dan UU Penyesuaian Pidana) melalui JDIH resmi."
          : matched.keterangan_status,
        url_resmi: matched.url_resmi,
      });
    } else if (isOldTransitionalCriminal(ref)) {
      items.push({
        regulasi: ref,
        source_id: null,
        status_verifikasi: "Perlu Verifikasi Transisi",
        status_berlaku: "Perlu Verifikasi Transisi",
        catatan:
          "Ketentuan hukum pidana/acara pidana lama wajib diperiksa silang dengan 3 pilar hukum pidana nasional melalui JDIH resmi.",
      });
    } else {
      items.push({
        regulasi: ref,
        source_id: null,
        status_verifikasi: "Perlu Verifikasi Manual",
        status_berlaku: "Belum Tercatat di Pustaka",
        catatan:
          "Pasal/peraturan belum ditemukan pada Pustaka Terverifikasi. Periksa bunyi asli & status berlakunya melalui peraturan.bpk.go.id atau JDIH resmi.",
      });
    }
  }

  const verified = items.filter(
    (i) => i.status_verifikasi === "Terverifikasi"
  ).length;

  return {
    total: items.length,
    verified,
    needsVerification: items.length - verified,
    items,
  };
}
