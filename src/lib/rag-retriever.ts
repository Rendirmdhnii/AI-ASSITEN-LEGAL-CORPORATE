import { VERIFIED_STATUTE_CORPUS } from "@/lib/legal-corpus";
import type { StatuteCorpusEntry, VerifiedCitation } from "@/types/legal";

const STOPWORDS = new Set([
  "yang",
  "dan",
  "di",
  "ke",
  "dari",
  "untuk",
  "dengan",
  "pada",
  "atau",
  "adalah",
  "dalam",
  "oleh",
  "atas",
  "sebagai",
  "tidak",
  "akan",
  "dapat",
  "telah",
  "ini",
  "itu",
  "para",
  "pihak",
  "bahwa",
  "serta",
  "tentang",
  "nomor",
  "tahun",
  "sebagaimana",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s%]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token));
}

export function getCombinedCorpus(
  customEntries: StatuteCorpusEntry[] = []
): StatuteCorpusEntry[] {
  return [...VERIFIED_STATUTE_CORPUS, ...customEntries];
}

export function getCorpusMap(
  customEntries: StatuteCorpusEntry[] = []
): Map<string, StatuteCorpusEntry> {
  const map = new Map<string, StatuteCorpusEntry>();
  for (const entry of getCombinedCorpus(customEntries)) {
    map.set(entry.source_id, entry);
  }
  return map;
}

/**
 * Pure-TypeScript BM25-style retriever (100% Vercel Serverless-safe, zero native binaries).
 * Searches across both built-in Indonesian positive law corpus and custom company SOPs/regulations.
 */
export function retrieveRelevantStatutes(
  queryText: string,
  customEntries: StatuteCorpusEntry[] = [],
  topK = 10
): StatuteCorpusEntry[] {
  const docs = getCombinedCorpus(customEntries);
  const queryTokens = tokenize(queryText);

  if (queryTokens.length === 0) {
    return docs.slice(0, topK);
  }

  const docTokenLists = docs.map((doc) => {
    const combined = [
      doc.source_id,
      doc.regulasi,
      doc.pasal,
      doc.judul,
      doc.kategori,
      doc.teks_substansi,
      ...doc.kata_kunci,
    ].join(" ");
    return tokenize(combined);
  });

  const avgDocLen =
    docTokenLists.reduce((sum, list) => sum + list.length, 0) /
    Math.max(1, docs.length);

  // Document frequency per term
  const df = new Map<string, number>();
  for (const tokens of docTokenLists) {
    const unique = new Set(tokens);
    for (const term of unique) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }

  const k1 = 1.5;
  const b = 0.75;
  const N = docs.length;

  // Query term frequencies (deduplicate moderately while respecting repeated critical terms)
  const queryTf = new Map<string, number>();
  for (const qt of queryTokens) {
    queryTf.set(qt, Math.min(4, (queryTf.get(qt) ?? 0) + 1));
  }

  const scored = docs.map((doc, idx) => {
    const tokens = docTokenLists[idx];
    const docLen = tokens.length;
    const tf = new Map<string, number>();
    for (const t of tokens) {
      tf.set(t, (tf.get(t) ?? 0) + 1);
    }

    let score = 0;
    for (const [term, qWeight] of queryTf.entries()) {
      const freq = tf.get(term) ?? 0;
      if (freq === 0) continue;

      const docFreq = df.get(term) ?? 1;
      const idf = Math.log(1 + (N - docFreq + 0.5) / (docFreq + 0.5));
      const bm25 =
        idf * ((freq * (k1 + 1)) / (freq + k1 * (1 - b + b * (docLen / avgDocLen))));
      score += bm25 * (1 + Math.log(qWeight));
    }

    // Small boost for exact keyword match in kata_kunci or custom SOPs
    const lowerQuery = queryText.toLowerCase();
    for (const kw of doc.kata_kunci) {
      if (lowerQuery.includes(kw.toLowerCase())) {
        score += 2.2;
      }
    }
    if (doc.isCustom && score > 0) {
      score += 1.5;
    }

    return { doc, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const positive = scored.filter((s) => s.score > 0).slice(0, topK);
  if (positive.length >= Math.min(6, topK)) {
    return positive.map((s) => s.doc);
  }

  // Ensure baseline core KUHPerdata/UU PT/UU PDP entries are always included if query is sparse
  const selected = new Map<string, StatuteCorpusEntry>();
  for (const item of positive) {
    selected.set(item.doc.source_id, item.doc);
  }
  for (const doc of docs) {
    if (selected.size >= topK) break;
    if (!selected.has(doc.source_id)) {
      selected.set(doc.source_id, doc);
    }
  }
  return Array.from(selected.values());
}

export function formatCorpusForPrompt(entries: StatuteCorpusEntry[]): string {
  return entries
    .map(
      (e) =>
        `[${e.source_id}] ${e.regulasi} — ${e.pasal} (${e.judul})\nStatus Berlaku: ${e.status_berlaku} (${e.keterangan_status})\nSubstansi: ${e.teks_substansi}\nURL Resmi: ${e.url_resmi}`
    )
    .join("\n\n");
}

/**
 * STRICT SERVER-SIDE ANTI-HALLUCINATION VALIDATOR.
 * Never trusts unvalidated model citations: verifies every source_id against actual corpus map.
 * If source_id does not exist in corpus, forces status_verifikasi = "Perlu Verifikasi Manual"
 * and strips any fabricated URL.
 */
export function validateCitationsAgainstCorpus(
  rawCitations: unknown,
  customEntries: StatuteCorpusEntry[] = []
): VerifiedCitation[] {
  if (!Array.isArray(rawCitations)) return [];
  const corpusMap = getCorpusMap(customEntries);
  const seen = new Set<string>();
  const validated: VerifiedCitation[] = [];

  for (const item of rawCitations) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const rawId =
      typeof obj.source_id === "string" && obj.source_id.trim()
        ? obj.source_id.trim().replace(/^\[|\]$/g, "")
        : null;
    const regulasiRaw =
      typeof obj.regulasi === "string" && obj.regulasi.trim()
        ? obj.regulasi.trim()
        : "";
    const kutipanRaw =
      typeof obj.kutipan_relevan === "string" && obj.kutipan_relevan.trim()
        ? obj.kutipan_relevan.trim()
        : "";

    if (!rawId && !regulasiRaw) continue;

    const matchedEntry = rawId ? corpusMap.get(rawId) : undefined;
    const dedupeKey = matchedEntry
      ? matchedEntry.source_id
      : regulasiRaw.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    if (matchedEntry) {
      validated.push({
        source_id: matchedEntry.source_id,
        regulasi: `${matchedEntry.regulasi} (${matchedEntry.pasal})`,
        status_verifikasi: "Terverifikasi Pustaka",
        status_berlaku: matchedEntry.status_berlaku,
        keterangan_status: matchedEntry.keterangan_status,
        kutipan_relevan: kutipanRaw || matchedEntry.teks_substansi,
        url_resmi: matchedEntry.url_resmi,
      });
    } else {
      validated.push({
        source_id: null,
        regulasi: regulasiRaw || "Rujukan Hukum Eksternal",
        status_verifikasi: "Perlu Verifikasi Manual",
        kutipan_relevan:
          kutipanRaw ||
          "Sumber pasal spesifik belum ditemukan di pustaka terverifikasi — gunakan Verifikasi Live JDIH atau periksa manual di peraturan.bpk.go.id.",
      });
    }
  }

  return validated;
}
