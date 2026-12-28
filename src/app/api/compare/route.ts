import { parseRescuedJson } from "@/lib/json-rescue";
import { NextResponse } from "next/server";
import mammoth from "mammoth";
import {
  formatAiRouterError,
  generateStructuredLegalOutput,
  hasAnyAiProviderConfigured,
} from "@/lib/ai-router";
import { runCitationVerificationGate } from "@/lib/citation-gate";
import {
  extractJsonFromText,
  generateContentWithRetry,
  getGeminiClient,
} from "@/lib/gemini";
import {
  formatPlaybookRulesForPrompt,
  getInstitutionRubricPrompt,
  getSubContextFocusPrompt,
} from "@/lib/legal-prompts";
import {
  formatCorpusForPrompt,
  retrieveRelevantStatutes,
  validateCitationsAgainstCorpus,
} from "@/lib/rag-retriever";
import type {
  InstitutionType,
  PlaybookRule,
  StatuteCorpusEntry,
  UniversalCompareItem,
  UniversalCompareMode,
  UniversalCompareResult,
  UniversalFindingKind,
  UniversalImpactLevel,
  VerifiedCitation,
} from "@/types/legal";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_COMBINED_BYTES = 4 * 1024 * 1024; // 4 MB total safe under Vercel 4.5MB limit

const MODE_INSTRUCTIONS: Record<UniversalCompareMode, string> = {
  revisi_versi:
    "Mode PERBANDINGAN VERSI / REDLINE: Dokumen 1 adalah Versi Awal / Draf Kita, Dokumen 2 adalah Versi Revisi / Draf Pihak Lawan. Deteksi setiap perubahan tersembunyi (Diubah, Ditambah, Dihapus), terutama batas ganti rugi (liability cap), pemutusan sepihak, UU PDP, HKI, denda, force majeure, dan forum sengketa.",
  uji_kesesuaian:
    "Mode UJI KESESUAIAN / HARMONISASI REGULASI: Dokumen 1 adalah Dokumen/Kebijakan/Rancangan Kita, Dokumen 2 adalah Aturan/Standar/Acuan. Evaluasi kesesuaian vertikal/horizontal, celah kewenangan, kewajiban yang belum terpenuhi, dan potensi konflik norma.",
  analisis_berlawanan:
    "Mode ANALISIS BERLAWANAN / SENGKETA: Dokumen 1 adalah Posisi/Gugatan/Tuntutan Kita, Dokumen 2 adalah Jawaban/Eksepsi/Dalil Pihak Lawan. Petakan dalil yang bertentangan, kelemahan pembuktian pihak lawan, celah yang harus dibantah di Replik/Pleidoi, serta kekuatan posisi masing-masing.",
  verifikasi_fakta:
    "Mode CEK KONSISTENSI FAKTA & BUKTI: Dokumen 1 adalah Kronologi/Klaim/Aduan, Dokumen 2 adalah Bukti/Surat Resmi. Uji kesesuaian tanggal, angka, identitas, prosedur hukum, serta identifikasi ketidakkonsistenan atau hak yang dilanggar.",
};

async function extractFileContent(file: File): Promise<{
  text?: string;
  inlinePart?: { inlineData: { data: string; mimeType: string } };
}> {
  const lower = file.name.toLowerCase();
  const buf = Buffer.from(await file.arrayBuffer());

  if (lower.endsWith(".docx")) {
    const res = await mammoth.extractRawText({ buffer: buf });
    return { text: res.value.trim() };
  }
  if (lower.endsWith(".txt")) {
    return { text: buf.toString("utf-8").trim() };
  }
  if (lower.endsWith(".pdf")) {
    return {
      inlinePart: {
        inlineData: { data: buf.toString("base64"), mimeType: "application/pdf" },
      },
    };
  }
  if (lower.endsWith(".png")) {
    return {
      inlinePart: {
        inlineData: { data: buf.toString("base64"), mimeType: "image/png" },
      },
    };
  }
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
    return {
      inlinePart: {
        inlineData: { data: buf.toString("base64"), mimeType: "image/jpeg" },
      },
    };
  }
  throw new Error(
    `Format berkas "${file.name}" tidak didukung. Gunakan .pdf, .docx, .txt, .png, atau .jpg.`
  );
}

function normalizeFindingKind(v: unknown): UniversalFindingKind {
  if (
    v === "Diubah" ||
    v === "Ditambah" ||
    v === "Dihapus" ||
    v === "Bertentangan" ||
    v === "Sesuai" ||
    v === "Kurang Lengkap"
  ) {
    return v;
  }
  return "Diubah";
}

function normalizeImpact(v: unknown): UniversalImpactLevel {
  if (v === "Kritis" || v === "Tinggi" || v === "Sedang" || v === "Rendah") {
    return v;
  }
  if (v === "Critical") return "Kritis";
  if (v === "High") return "Tinggi";
  if (v === "Moderate") return "Sedang";
  if (v === "Low") return "Rendah";
  return "Tinggi";
}

export async function POST(request: Request) {
  if (!hasAnyAiProviderConfigured()) {
    return NextResponse.json(
      {
        error:
          "Layanan analisis belum terkonfigurasi sepenuhnya. Silakan hubungi pengelola sistem.",
        retryable: false,
      },
      { status: 503 }
    );
  }

  try {
    const contentType = request.headers.get("content-type") ?? "";
    let doc1Text = "";
    let doc2Text = "";
    let doc1Inline: { inlineData: { data: string; mimeType: string } } | null =
      null;
    let doc2Inline: { inlineData: { data: string; mimeType: string } } | null =
      null;
    let labelDoc1 = "Dokumen 1";
    let labelDoc2 = "Dokumen 2";
    let mode: UniversalCompareMode = "revisi_versi";
    let focusInstruction = "";
    let institution: InstitutionType = "perusahaan";
    let moduleName = "";
    let subContext: string | undefined;
    let chiefCounselReview = false;
    let playbookRules: PlaybookRule[] = [];
    let customCorpus: StatuteCorpusEntry[] = [];

    if (contentType.includes("multipart/form-data")) {
      const fd = await request.formData();
      const f1 = fd.get("fileDoc1") ?? fd.get("fileV1");
      const f2 = fd.get("fileDoc2") ?? fd.get("fileV2");
      doc1Text = String(fd.get("textDoc1") ?? fd.get("textV1") ?? "").trim();
      doc2Text = String(fd.get("textDoc2") ?? fd.get("textV2") ?? "").trim();

      const totalSize =
        (f1 instanceof File ? f1.size : 0) + (f2 instanceof File ? f2.size : 0);
      if (totalSize > MAX_COMBINED_BYTES) {
        return NextResponse.json(
          {
            error:
              "Total ukuran gabungan Dokumen 1 dan Dokumen 2 melebihi 4 MB. Mohon kompres berkas atau tempelkan teksnya.",
            retryable: false,
          },
          { status: 413 }
        );
      }

      if (fd.get("labelDoc1")) labelDoc1 = String(fd.get("labelDoc1")).trim();
      if (fd.get("labelDoc2")) labelDoc2 = String(fd.get("labelDoc2")).trim();
      if (fd.get("mode")) {
        const m = String(fd.get("mode"));
        if (
          m === "revisi_versi" ||
          m === "uji_kesesuaian" ||
          m === "analisis_berlawanan" ||
          m === "verifikasi_fakta"
        ) {
          mode = m;
        }
      }
      if (fd.get("focusInstruction")) {
        focusInstruction = String(fd.get("focusInstruction")).trim();
      }
      if (fd.get("institution")) {
        institution = String(fd.get("institution")) as InstitutionType;
      }
      if (fd.get("moduleName")) {
        moduleName = String(fd.get("moduleName")).trim();
      }
      if (fd.get("subContext")) {
        subContext = String(fd.get("subContext")).trim();
      }
      if (fd.get("chiefCounselReview") === "true") chiefCounselReview = true;

      const rulesRaw = fd.get("playbookRules");
      const corpusRaw = fd.get("customCorpus");
      if (typeof rulesRaw === "string" && rulesRaw.trim()) {
        try {
          playbookRules = JSON.parse(rulesRaw) as PlaybookRule[];
        } catch {
          // ignore
        }
      }
      if (typeof corpusRaw === "string" && corpusRaw.trim()) {
        try {
          customCorpus = JSON.parse(corpusRaw) as StatuteCorpusEntry[];
        } catch {
          // ignore
        }
      }

      if (f1 instanceof File && f1.size > 0) {
        const res = await extractFileContent(f1);
        if (res.text) doc1Text = res.text;
        if (res.inlinePart) doc1Inline = res.inlinePart;
      }
      if (f2 instanceof File && f2.size > 0) {
        const res = await extractFileContent(f2);
        if (res.text) doc2Text = res.text;
        if (res.inlinePart) doc2Inline = res.inlinePart;
      }
    } else {
      const body = (await request.json()) as {
        textDoc1?: string;
        textDoc2?: string;
        textV1?: string;
        textV2?: string;
        labelDoc1?: string;
        labelDoc2?: string;
        mode?: UniversalCompareMode;
        focusInstruction?: string;
        institution?: InstitutionType;
        moduleName?: string;
        subContext?: string;
        chiefCounselReview?: boolean;
        playbookRules?: PlaybookRule[];
        customCorpus?: StatuteCorpusEntry[];
      };
      doc1Text = (body.textDoc1 ?? body.textV1 ?? "").trim();
      doc2Text = (body.textDoc2 ?? body.textV2 ?? "").trim();
      if (body.labelDoc1) labelDoc1 = body.labelDoc1.trim();
      if (body.labelDoc2) labelDoc2 = body.labelDoc2.trim();
      if (body.mode) mode = body.mode;
      if (body.focusInstruction) {
        focusInstruction = body.focusInstruction.trim();
      }
      if (body.institution) institution = body.institution;
      if (body.moduleName) moduleName = body.moduleName.trim();
      if (body.subContext) subContext = body.subContext;
      if (typeof body.chiefCounselReview === "boolean") {
        chiefCounselReview = body.chiefCounselReview;
      }
      if (Array.isArray(body.playbookRules)) playbookRules = body.playbookRules;
      if (Array.isArray(body.customCorpus)) customCorpus = body.customCorpus;
    }

    if ((!doc1Text && !doc1Inline) || (!doc2Text && !doc2Inline)) {
      return NextResponse.json(
        {
          error:
            "Mohon sediakan kedua dokumen (Dokumen 1 dan Dokumen 2) melalui unggah berkas atau tempel teks.",
          retryable: false,
        },
        { status: 400 }
      );
    }

    const retrieved = retrieveRelevantStatutes(
      `${moduleName} ${focusInstruction} ${doc1Text.slice(0, 2200)} ${doc2Text.slice(0, 2200)}`,
      customCorpus,
      12
    );

    const systemInstruction = `Anda adalah Senior Legal Counsel pada platform LexaNusa Indonesia yang melakukan analisis perbandingan mendalam antara dua dokumen hukum (${labelDoc1} vs ${labelDoc2}).

${getInstitutionRubricPrompt(institution)}
${getSubContextFocusPrompt(institution, subContext, chiefCounselReview)}

MODE PERBANDINGAN AKTIF:
${MODE_INSTRUCTIONS[mode]}
${focusInstruction ? `\nFOKUS KHUSUS PENGGUNA: ${focusInstruction}` : ""}

ATURAN WAJIB ANTI-HALUSINASI:
1. Bandingkan secara objektif, tajam, dan terstruktur: perbedaan, kontradiksi, klausul/fakta yang hilang, kekuatan masing-masing dokumen, dan rekomendasi konkret.
2. Gunakan HANYA [SOURCE_ID] valid dari Pustaka Hukum Terverifikasi di bawah ini. Jika tidak ada di pustaka, isi "source_id": null dan "status_verifikasi": "Perlu Verifikasi Manual", dan JANGAN pernah mengarang nomor pasal/putusan.
3. JANGAN gunakan emoji.

STANDAR PERUSAHAAN AKTIF:
${formatPlaybookRulesForPrompt(playbookRules)}

PUSTAKA HUKUM TERVERIFIKASI:
${formatCorpusForPrompt(retrieved)}

KELUARAN WAJIB (HANYA JSON VALID):
{
  "judul_analisis": "string",
  "ringkasan_eksekutif": "string",
  "penilaian_utama": "Lebih Menguntungkan | Seimbang | Lebih Berisiko | Terdapat Konflik Regulasi | Konsisten | Perlu Klarifikasi",
  "kekuatan_dokumen_1": ["string"],
  "kekuatan_dokumen_2": ["string"],
  "celah_yang_belum_diatur": ["string"],
  "perbandingan_detail": [
    {
      "id": "CMP-01",
      "bagian_atau_pasal": "string",
      "jenis_temuan": "Diubah | Ditambah | Dihapus | Bertentangan | Sesuai | Kurang Lengkap",
      "ringkasan_dok_1": "string",
      "ringkasan_dok_2": "string",
      "tingkat_dampak": "Kritis | Tinggi | Sedang | Rendah",
      "analisis_dan_masukan": "string",
      "rekomendasi_konkret": "string",
      "sitasi": [
        {
          "source_id": "SRC-... atau null",
          "regulasi": "string",
          "status_verifikasi": "Terverifikasi Pustaka | Perlu Verifikasi Manual",
          "kutipan_relevan": "string"
        }
      ]
    }
  ],
  "masukan_strategis": ["string"],
  "rekomendasi_tindak_lanjut": [
    {
      "tindakan": "string",
      "pic": "string",
      "target_tenggat": "YYYY-MM-DD atau deskripsi waktu"
    }
  ],
  "daftar_sitasi": [
    {
      "source_id": "SRC-... atau null",
      "regulasi": "string",
      "status_verifikasi": "Terverifikasi Pustaka | Perlu Verifikasi Manual",
      "kutipan_relevan": "string"
    }
  ]
}`;

    const parts: Array<
      { text: string } | { inlineData: { data: string; mimeType: string } }
    > = [];
    if (doc1Inline) {
      parts.push({ text: `DOKUMEN 1 (${labelDoc1}):` }, doc1Inline);
    } else {
      parts.push({ text: `DOKUMEN 1 (${labelDoc1}):\n${doc1Text}` });
    }
    if (doc2Inline) {
      parts.push({ text: `DOKUMEN 2 (${labelDoc2}):` }, doc2Inline);
    } else {
      parts.push({ text: `DOKUMEN 2 (${labelDoc2}):\n${doc2Text}` });
    }
    parts.push({
      text: "Lakukan analisis perbandingan hukum menyeluruh sesuai mode dan skema JSON wajib.",
    });

    let rawText = "";
    if (doc1Inline || doc2Inline) {
      const { client } = getGeminiClient();
      if (!client) {
        return NextResponse.json(
          {
            error:
              "Layanan pemindaian berkas PDF/gambar belum terkonfigurasi sepenuhnya. Silakan hubungi pengelola sistem.",
            retryable: false,
          },
          { status: 503 }
        );
      }
      const { response } = await generateContentWithRetry(client, {
        contents: [{ role: "user", parts }],
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          temperature: 0.15,
        },
      });
      rawText = response.text?.trim() ?? "";
    } else {
      const routed = await generateStructuredLegalOutput({
        taskType: "contract_compare",
        systemInstruction,
        userPrompt: `DOKUMEN 1 (${labelDoc1}):\n${doc1Text}\n\nDOKUMEN 2 (${labelDoc2}):\n${doc2Text}\n\nLakukan analisis perbandingan hukum menyeluruh sesuai mode dan skema JSON wajib.`,
        jsonMode: true,
        preferredTier: "pro",
        temperature: 0.15,
      });
      rawText = routed.text;
    }

    if (!rawText) {
      return NextResponse.json(
        {
          error: "AI tidak mengembalikan hasil perbandingan dokumen.",
          retryable: true,
        },
        { status: 502 }
      );
    }

    const raw = parseRescuedJson(rawText) as Record<
      string,
      unknown
    >;

    const allCitations: VerifiedCitation[] = [];
    const detailsRaw = Array.isArray(raw.perbandingan_detail)
      ? raw.perbandingan_detail
      : [];

    const perbandingan_detail: UniversalCompareItem[] = detailsRaw.map(
      (d, idx) => {
        const obj = (d ?? {}) as Record<string, unknown>;
        const sitasi = validateCitationsAgainstCorpus(obj.sitasi, customCorpus);
        allCitations.push(...sitasi);
        return {
          id: String(obj.id ?? `CMP-${String(idx + 1).padStart(2, "0")}`),
          bagian_atau_pasal: String(
            obj.bagian_atau_pasal ?? `Bagian ${idx + 1}`
          ),
          jenis_temuan: normalizeFindingKind(obj.jenis_temuan),
          ringkasan_dok_1: String(obj.ringkasan_dok_1 ?? "-"),
          ringkasan_dok_2: String(obj.ringkasan_dok_2 ?? "-"),
          tingkat_dampak: normalizeImpact(obj.tingkat_dampak),
          analisis_dan_masukan: String(obj.analisis_dan_masukan ?? ""),
          rekomendasi_konkret: String(obj.rekomendasi_konkret ?? ""),
          sitasi,
        };
      }
    );

    const topCitations = validateCitationsAgainstCorpus(
      raw.daftar_sitasi,
      customCorpus
    );
    const dedupMap = new Map<string, VerifiedCitation>();
    for (const c of [...topCitations, ...allCitations]) {
      const key = c.source_id ?? c.regulasi.toLowerCase();
      if (!dedupMap.has(key)) dedupMap.set(key, c);
    }

    const followUpRaw = Array.isArray(raw.rekomendasi_tindak_lanjut)
      ? raw.rekomendasi_tindak_lanjut
      : [];

    const result: UniversalCompareResult = {
      mode_perbandingan: mode,
      judul_analisis: String(
        raw.judul_analisis ?? `Perbandingan ${labelDoc1} vs ${labelDoc2}`
      ).trim(),
      label_dok_1: labelDoc1,
      label_dok_2: labelDoc2,
      ringkasan_eksekutif: String(raw.ringkasan_eksekutif ?? "").trim(),
      penilaian_utama: String(raw.penilaian_utama ?? "Perlu Klarifikasi").trim(),
      kekuatan_dokumen_1: Array.isArray(raw.kekuatan_dokumen_1)
        ? raw.kekuatan_dokumen_1.map(String).filter(Boolean)
        : [],
      kekuatan_dokumen_2: Array.isArray(raw.kekuatan_dokumen_2)
        ? raw.kekuatan_dokumen_2.map(String).filter(Boolean)
        : [],
      celah_yang_belum_diatur: Array.isArray(raw.celah_yang_belum_diatur)
        ? raw.celah_yang_belum_diatur.map(String).filter(Boolean)
        : [],
      perbandingan_detail,
      masukan_strategis: Array.isArray(raw.masukan_strategis)
        ? raw.masukan_strategis.map(String).filter(Boolean)
        : [],
      rekomendasi_tindak_lanjut: followUpRaw
        .map((r) => {
          const obj = (r ?? {}) as Record<string, unknown>;
          return {
            tindakan: String(obj.tindakan ?? "").trim(),
            pic: String(obj.pic ?? "Tim Legal").trim(),
            target_tenggat: String(obj.target_tenggat ?? "Segera").trim(),
          };
        })
        .filter((r) => r.tindakan),
      daftar_sitasi: Array.from(dedupMap.values()),
    };

    const citationAuditSummary = runCitationVerificationGate(
      `${result.ringkasan_eksekutif} ${result.perbandingan_detail.map((d) => `${d.analisis_dan_masukan} ${d.rekomendasi_konkret}`).join(" ")}`,
      customCorpus
    );

    return NextResponse.json({
      result,
      citationAuditSummary,
      comparedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[LexaNusa /api/compare] Error:", err);
    const formatted = formatAiRouterError(err);
    return NextResponse.json(
      { error: formatted.message, retryable: formatted.retryable },
      { status: formatted.status }
    );
  }
}
