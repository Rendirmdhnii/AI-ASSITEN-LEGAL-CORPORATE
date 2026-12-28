import { parseRescuedJson } from "@/lib/json-rescue";
import { NextResponse } from "next/server";
import {
  formatAiRouterError,
  generateStructuredLegalOutput,
  hasAnyAiProviderConfigured,
} from "@/lib/ai-router";
import { runCitationVerificationGate } from "@/lib/citation-gate";
import { getInstitutionProfile } from "@/lib/document-catalog";
import { extractJsonFromText } from "@/lib/gemini";
import {
  CRIMINAL_LAW_3_PILLAR_RULES,
  STRICT_FACT_GROUNDING_RULES,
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
  MeetingActionItem,
  MeetingOutputType,
  MeetingToDocResult,
  PlaybookRule,
  StatuteCorpusEntry,
} from "@/types/legal";

export const runtime = "nodejs";
export const maxDuration = 60;

const OUTPUT_FORMAT_GUIDE: Record<MeetingOutputType, string> = {
  legal_memo:
    "Susun MEMO INTERNAL MANAJEMEN yang ringkas, lugas, dan mudah dipahami manajemen non-hukum (jelaskan istilah hukum dalam tanda kurung seperti eksepsi (nota keberatan), putusan sela (putusan awal hakim)): Header Memo, Ringkasan Singkat (2-4 kalimat), Poin Utama dari Rapat/Berkas (ketat sesuai transkrip), Artinya bagi Keputusan/Proses Selanjutnya (netral & faktual, tanpa mengarang dampak korporasi jika tidak disebut), Catatan Dasar Hukum & Status Berlaku, dan Langkah Berikutnya.",
  notulen_keputusan:
    "Susun NOTULEN RAPAT & KEPUTUSAN formal (Header Rapat, Daftar Peserta, Agenda, Pembahasan Poin per Poin, Daftar Keputusan Mengikat, dan Matriks Rencana Tindak Lanjut lengkap PIC & Tenggat).",
  risalah_rapat:
    "Susun RISALAH RAPAT resmi (Format formal siap tanda tangan pimpinan rapat: Waktu/Tempat, Kehadiran/Kuorum, Mata Acara, Jalannya Diskusi, Diktum Keputusan Rapat, dan Penutup/Blok Tanda Tangan).",
  draf_berkas:
    "Susun DRAF BERKAS HUKUM LENGKAP sesuai norma hukum Indonesia (Judul, Komparisi/Header resmi, Premis/Konsiderans, Pasal-pasal atau Poin substantif lengkap mempertahankan 100% angka/persentase dari transkrip, serta Penutup & Blok Tanda Tangan). Gunakan [Placeholder] rapi untuk detail identitas yang belum disebut.",
  kronologi_lbh:
    "Susun RINGKASAN KRONOLOGI & ANALISIS AWAL LBH dalam bahasa lugas dan empatik: Identitas & Para Pihak, Kronologi Berurutan (Tanggal/Peristiwa), Hak Hukum Warga yang Dilanggar, Daftar Bukti yang Dibutuhkan, dan Langkah Awal Non-Litigasi/Litigasi.",
  notulen_audit:
    "Susun NOTULEN WAWANCARA & TEMUAN AUDIT HUKUM: Identitas Auditee & Narasumber, Pokok Klarifikasi, Kondisi vs Kriteria Hukum, Daftar Temuan Risiko (Kritis/Tinggi/Sedang/Rendah), dan Permintaan Dokumen Susulan / Action Plan.",
  nota_dinas:
    "Susun NOTA DINAS / LAPORAN HARMONISASI PEMERINTAHAN resmi (Yth., Dari, Tanggal, Nomor, Sifat, Lampiran, Hal, Dasar Hukum sesuai UU 12/2011 & UU 30/2014, Uraian Hasil Rapat/Telaahan, dan Saran Tindak Lanjut Pimpinan).",
};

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
    const body = (await request.json()) as {
      transcript?: string;
      institution?: InstitutionType;
      moduleName?: string;
      subContext?: string;
      chiefCounselReview?: boolean;
      outputType?: MeetingOutputType;
      meetingTitle?: string;
      participants?: string;
      extraInstruction?: string;
      targetDocumentName?: string;
      playbookRules?: PlaybookRule[];
      customCorpus?: StatuteCorpusEntry[];
    };

    const transcript = body.transcript?.trim() ?? "";
    if (!transcript) {
      return NextResponse.json(
        {
          error:
            "Transkrip rapat atau catatan suara masih kosong. Rekam suara, unggah audio, atau tempel transkrip terlebih dahulu.",
          retryable: false,
        },
        { status: 400 }
      );
    }

    const institution: InstitutionType = body.institution ?? "perusahaan";
    const moduleName = body.moduleName?.trim() || "Ruang Kerja Hukum";
    const outputType: MeetingOutputType = body.outputType ?? "legal_memo";
    const playbookRules = Array.isArray(body.playbookRules)
      ? body.playbookRules
      : [];
    const customCorpus = Array.isArray(body.customCorpus)
      ? body.customCorpus
      : [];

    const retrieved = retrieveRelevantStatutes(
      `${moduleName} ${body.meetingTitle ?? ""} ${body.targetDocumentName ?? ""} ${transcript.slice(0, 3000)}`,
      customCorpus,
      12
    );

    const todayId = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const systemInstruction = `Anda adalah Senior Legal Counsel pada platform LexaNusa Indonesia yang mengubah transkrip rapat atau Voice Note (VN) menjadi dokumen hukum siap pakai.

${getInstitutionRubricPrompt(institution)}
${getSubContextFocusPrompt(institution, body.subContext, Boolean(body.chiefCounselReview))}

FORMAT KELUARAN DOKUMEN YANG DIMINTA (${outputType}):
${OUTPUT_FORMAT_GUIDE[outputType]}

${STRICT_FACT_GROUNDING_RULES}

${CRIMINAL_LAW_3_PILLAR_RULES}

ATURAN ANTI-HALUSINASI & KUALITAS:
1. Pertahankan 100% angka, persentase, nominal, tanggal, dan ketentuan penting dari transkrip. Jika transkrip sudah disamarkan dengan token seperti [NIK_1], [NAMA_1], [TELP_1], pertahankan token tersebut apa adanya.
2. Gunakan HANYA [SOURCE_ID] valid dari Pustaka Hukum Terverifikasi di bawah ini saat merujuk pasal. Jika suatu pasal/UU tidak ada di pustaka, isi "source_id": null dan "status_verifikasi": "Perlu Verifikasi Manual", dan JANGAN mengarang nomor pasal atau nomor putusan.
3. JANGAN gunakan emoji atau format markdown berlebihan yang merusak kerapian naskah cetak pada "isi_dokumen_lengkap" (gunakan teks formal rapi dengan judul bab/pasal jelas dan baris baru \\n\\n).

STANDAR PERUSAHAAN AKTIF:
${formatPlaybookRulesForPrompt(playbookRules)}

PUSTAKA HUKUM TERVERIFIKASI:
${formatCorpusForPrompt(retrieved)}

KELUARAN WAJIB (HANYA JSON VALID):
{
  "judul_dokumen": "string",
  "metadata": {
    "instansi": "${getInstitutionProfile(institution).label}",
    "modul": "${moduleName}",
    "tanggal": "${todayId}",
    "peserta": "string",
    "dasar_instruksi": "string"
  },
  "ringkasan_eksekutif": "string",
  "poin_pembahasan": ["string"],
  "isi_dokumen_lengkap": "string (naskah dokumen hukum formal lengkap siap cetak A4 dan ekspor .docx/.pdf)",
  "daftar_keputusan_dan_tindak_lanjut": [
    {
      "tindakan": "string",
      "pic": "string",
      "target_tenggat": "YYYY-MM-DD atau deskripsi waktu",
      "prioritas": "Tinggi | Sedang | Rendah"
    }
  ],
  "risiko_dan_catatan_kritis": ["string"],
  "sitasi_terverifikasi": [
    {
      "source_id": "SRC-... atau null",
      "regulasi": "string",
      "status_verifikasi": "Terverifikasi Pustaka | Perlu Verifikasi Manual",
      "kutipan_relevan": "string"
    }
  ]
}`;

    const userPrompt = [
      body.meetingTitle ? `JUDUL RAPAT / PERIHAL: ${body.meetingTitle}` : "",
      body.participants ? `PESERTA / PIHAK TERLIBAT: ${body.participants}` : "",
      body.targetDocumentName
        ? `TARGET JENIS BERKAS: ${body.targetDocumentName}`
        : "",
      body.extraInstruction
        ? `INSTRUKSI TAMBAHAN: ${body.extraInstruction}`
        : "",
      `TRANSKRIP RAPAT / VOICE NOTE:\n${transcript}`,
    ]
      .filter(Boolean)
      .join("\n\n");

    const { text: rawText } = await generateStructuredLegalOutput({
      taskType: outputType === "draf_berkas" ? "final_contract" : "memo_polish",
      systemInstruction,
      userPrompt,
      jsonMode: true,
      preferredTier: "pro",
      maxTokens: outputType === "draf_berkas" ? 4_500 : 3_200,
      temperature: 0.2,
    });

    if (!rawText) {
      return NextResponse.json(
        {
          error:
            "AI tidak mengembalikan dokumen hasil rapat. Silakan coba kembali.",
          retryable: true,
        },
        { status: 502 }
      );
    }

    const parsed = parseRescuedJson(rawText) as Record<
      string,
      unknown
    >;
    const metaRaw = (parsed.metadata ?? {}) as Record<string, unknown>;

    const actionsRaw = Array.isArray(parsed.daftar_keputusan_dan_tindak_lanjut)
      ? parsed.daftar_keputusan_dan_tindak_lanjut
      : [];
    const actions: MeetingActionItem[] = actionsRaw.map((a) => {
      const obj = (a ?? {}) as Record<string, unknown>;
      const prio =
        obj.prioritas === "Tinggi" ||
        obj.prioritas === "Sedang" ||
        obj.prioritas === "Rendah"
          ? obj.prioritas
          : "Sedang";
      return {
        tindakan: String(obj.tindakan ?? "").trim(),
        pic: String(obj.pic ?? "Tim Legal").trim(),
        target_tenggat: String(obj.target_tenggat ?? "Segera").trim(),
        prioritas: prio,
      };
    });

    const validatedCitations = validateCitationsAgainstCorpus(
      parsed.sitasi_terverifikasi,
      customCorpus
    );

    const result: MeetingToDocResult = {
      judul_dokumen: String(
        parsed.judul_dokumen ?? body.meetingTitle ?? `Dokumen ${moduleName}`
      ).trim(),
      output_type: outputType,
      metadata: {
        instansi: String(
          metaRaw.instansi ?? getInstitutionProfile(institution).label
        ),
        modul: String(metaRaw.modul ?? moduleName),
        tanggal: String(metaRaw.tanggal ?? todayId),
        peserta: String(
          metaRaw.peserta ?? body.participants ?? "Sesuai Transkrip"
        ),
        dasar_instruksi: String(
          metaRaw.dasar_instruksi ?? "Rekaman Rapat / Voice Note"
        ),
      },
      ringkasan_eksekutif: String(parsed.ringkasan_eksekutif ?? "").trim(),
      poin_pembahasan: Array.isArray(parsed.poin_pembahasan)
        ? parsed.poin_pembahasan.map(String).filter(Boolean)
        : [],
      isi_dokumen_lengkap: String(parsed.isi_dokumen_lengkap ?? "").trim(),
      daftar_keputusan_dan_tindak_lanjut: actions.filter((a) => a.tindakan),
      risiko_dan_catatan_kritis: Array.isArray(parsed.risiko_dan_catatan_kritis)
        ? parsed.risiko_dan_catatan_kritis.map(String).filter(Boolean)
        : [],
      sitasi_terverifikasi: validatedCitations,
    };

    const citationAuditSummary = runCitationVerificationGate(
      result.isi_dokumen_lengkap,
      customCorpus
    );

    return NextResponse.json({
      result,
      citationAuditSummary,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[LexaNusa /api/meeting-to-doc] Error:", err);
    const formatted = formatAiRouterError(err);
    return NextResponse.json(
      { error: formatted.message, retryable: formatted.retryable },
      { status: formatted.status }
    );
  }
}
