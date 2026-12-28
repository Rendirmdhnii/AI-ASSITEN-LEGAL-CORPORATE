import {
  getDocumentBlueprintPrompt,
  getLeanMarkdownBlueprint,
} from "@/lib/document-blueprints";
import {
  CRIMINAL_LAW_3_PILLAR_RULES,
  STRICT_FACT_GROUNDING_RULES,
  formatPlaybookRulesForPrompt,
  getInstitutionRubricPrompt,
} from "@/lib/legal-prompts";
import { formatCorpusForPrompt } from "@/lib/rag-retriever";
import type { DocumentCategoryAST } from "@/types/document-ast";
import type {
  InstitutionType,
  PlaybookRule,
  StatuteCorpusEntry,
} from "@/types/legal";

export const AST_SCHEMA_PROMPT_BLOCK = `SKEMA KELUARAN WAJIB (HANYA JSON VALID, TANPA MARKDOWN ** ATAU ### DI DALAM STRING):
{
  "stylePreset": "klasik_hukum | korporat_modern | naskah_dinas",
  "category": "contract | memo | litigation | audit | government | letter | lbh",
  "institutionHeader": { "orgName": "string (opsional)", "subLine": "string (opsional)", "addressLine": "string (opsional)" },
  "title": "JUDUL DOKUMEN KAPITAL (mis. PERJANJIAN KERJA SAMA BAGI HASIL)",
  "subtitle": "string opsional",
  "documentNumber": "Nomor: [___]/[KODE]/[___]/2026",
  "metadataTable": [{ "label": "string", "value": "string" }],
  "datePlaceLine": "Kota, Tanggal (opsional untuk surat/gugatan)",
  "konsiderans": {
    "menimbang": ["opsional khusus naskah dinas/keputusan"],
    "mengingat": ["opsional khusus naskah dinas/keputusan, urut hierarki PUU"]
  },
  "legalBasis": [
    { "regulation": "Nama UU/PP/Peraturan resmi", "article": "Pasal relevan (opsional)", "relevance": "Relevansi singkat dengan dokumen" }
  ],
  "blocks": [
    { "type": "paragraph", "text": "string", "align": "justify | left | center", "boldLead": "opsional", "indent": false },
    { "type": "parties_block", "parties": [{ "role": "PIHAK PERTAMA", "name": "string", "details": "identitas/akta/alamat", "capacity": "bertindak untuk dan atas nama..." }] },
    { "type": "heading_pasal", "numberLabel": "PASAL 1", "title": "KETENTUAN UMUM DAN DEFINISI" },
    { "type": "heading_section", "text": "BAB I / A. Latar Belakang", "level": 1 },
    { "type": "definition_list", "items": [{ "term": "Istilah", "definition": "definisi hukum formal..." }] },
    { "type": "numbered_list", "style": "parens_arabic | arabic | alpha_lower | roman_lower | bullet", "items": [{ "label": "(1)", "text": "string", "subItems": ["opsional"] }] },
    { "type": "table", "caption": "opsional", "headers": ["Kolom 1", "Kolom 2"], "rows": [["isi 1", "isi 2"]], "columnWidthsPercent": [35, 65] },
    { "type": "callout", "title": "opsional", "text": "string", "tone": "neutral | risk | info" },
    { "type": "diktum", "label": "KESATU", "text": "opsional khusus naskah dinas/keputusan" },
    { "type": "divider" }
  ],
  "closingText": "Demikian Perjanjian ini dibuat dalam 2 (dua) rangkap asli bermeterai cukup...",
  "signaturePlaceDate": "[Kota], [Tanggal Bulan Tahun]",
  "signatures": [
    { "roleLabel": "PIHAK PERTAMA", "organization": "[Nama Perusahaan / Pihak Pertama]", "showMaterai": true, "name": "[Nama Lengkap]", "title": "[Jabatan]" },
    { "roleLabel": "PIHAK KEDUA", "organization": "[Nama Perusahaan / Pihak Kedua]", "showMaterai": true, "name": "[Nama Lengkap]", "title": "[Jabatan]" }
  ],
  "witnesses": [{ "roleLabel": "SAKSI I", "name": "[Nama Saksi I]" }],
  "tembusan": ["opsional untuk surat resmi / naskah dinas"],
  "appendices": [{ "title": "LAMPIRAN I — RINCIAN SKEMA PEMBAGIAN HASIL", "blocks": [] }],
  "missingPlaceholders": ["Nama Pihak Pertama", "Alamat Pihak Pertama", "Objek Kerja Sama"]
}`;

export function buildAstDraftSystemPrompt(
  playbookRules: PlaybookRule[],
  retrievedStatutes: StatuteCorpusEntry[],
  institution: InstitutionType,
  category: DocumentCategoryAST = "contract",
  documentHint?: string
): string {
  const blueprint = getDocumentBlueprintPrompt(
    institution,
    category,
    documentHint
  );

  return `Anda adalah Senior Partner & Principal Legal Drafter pada platform LexaNusa Indonesia.

${getInstitutionRubricPrompt(institution)}

${STRICT_FACT_GROUNDING_RULES}

${CRIMINAL_LAW_3_PILLAR_RULES}

${blueprint}

STANDAR PERUSAHAAN AKTIF (WAJIB DIAKOMODASI DALAM KLAUSUL):
${formatPlaybookRulesForPrompt(playbookRules)}

PUSTAKA HUKUM TERVERIFIKASI:
${formatCorpusForPrompt(retrievedStatutes)}

${AST_SCHEMA_PROMPT_BLOCK}`;
}

export function buildMarkdownDraftSystemPrompt(
  playbookRules: PlaybookRule[],
  retrievedStatutes: StatuteCorpusEntry[],
  institution: InstitutionType,
  category: DocumentCategoryAST = "contract",
  documentHint?: string
): string {
  const leanBlueprint = getLeanMarkdownBlueprint(
    institution,
    category,
    documentHint
  );
  const compactRules = playbookRules
    .filter((r) => r.enabled)
    .slice(0, 6)
    .map((r) => `- [${r.severity}] ${r.title}: ${r.description}`)
    .join("\n");
  const compactStatutes = retrievedStatutes
    .slice(0, 8)
    .map((s) => `- ${s.regulasi} (${s.pasal}): ${s.judul}`)
    .join("\n");

  return `Anda adalah Senior Partner & Principal Legal Drafter LexaNusa Indonesia.
${getInstitutionRubricPrompt(institution)}

${leanBlueprint}
${compactRules ? `\nSTANDAR INTERNAL AKTIF:\n${compactRules}` : ""}
${compactStatutes ? `\nPUSTAKA HUKUM TERVERIFIKASI:\n${compactStatutes}` : ""}`;
}

export function buildMarkdownReviseSystemPrompt(
  playbookRules: PlaybookRule[],
  retrievedStatutes: StatuteCorpusEntry[],
  institution: InstitutionType,
  category: DocumentCategoryAST = "contract",
  documentHint?: string
): string {
  const base = buildMarkdownDraftSystemPrompt(
    playbookRules,
    retrievedStatutes,
    institution,
    category,
    documentHint
  );
  return `${base}

TUGAS REVISI: Terapkan instruksi revisi pengguna secara konsisten pada seluruh pasal, tabel, dan dasar hukum tanpa memangkas kelengkapan dokumen. Keluarkan seluruh dokumen hasil revisi dalam Markdown Hukum bersih.`;
}

export function buildAstReviseSystemPrompt(
  playbookRules: PlaybookRule[],
  retrievedStatutes: StatuteCorpusEntry[],
  institution: InstitutionType,
  category: DocumentCategoryAST = "contract",
  documentHint?: string
): string {
  const blueprint = getDocumentBlueprintPrompt(
    institution,
    category,
    documentHint
  );

  return `Anda adalah Senior Partner & Principal Legal Drafter pada platform LexaNusa Indonesia yang bertugas menerapkan revisi pengguna ke dokumen hukum terstruktur (LegalDocumentAST).

${getInstitutionRubricPrompt(institution)}

${blueprint}

ATURAN REVISI:
1. Terapkan instruksi revisi secara menyeluruh dan konsisten pada seluruh pasal, dasar hukum, tabel, definisi, dan lampiran terkait tanpa memangkas kelengkapan dokumen.
2. Pertahankan kualitas bahasa hukum Indonesia baku (angka + ejaan dalam kurung) dan struktur AST lengkap tanpa mengembalikan tanda Markdown (** atau ###).
3. Kembalikan SELURUH dokumen hasil revisi dalam format JSON LegalDocumentAST yang valid.

STANDAR PERUSAHAAN AKTIF:
${formatPlaybookRulesForPrompt(playbookRules)}

PUSTAKA HUKUM TERVERIFIKASI:
${formatCorpusForPrompt(retrievedStatutes)}

${AST_SCHEMA_PROMPT_BLOCK}`;
}
