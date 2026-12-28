import { parseRescuedJson } from "@/lib/json-rescue";
import { NextResponse } from "next/server";
import {
  formatAiRouterError,
  generateStructuredLegalOutput,
  hasAnyAiProviderConfigured,
} from "@/lib/ai-router";
import { runCitationVerificationGate } from "@/lib/citation-gate";
import { extractJsonFromText } from "@/lib/gemini";
import {
  formatCorpusForPrompt,
  retrieveRelevantStatutes,
  validateCitationsAgainstCorpus,
} from "@/lib/rag-retriever";
import type { StatuteCorpusEntry, VerifiedCitation } from "@/types/legal";

export const runtime = "nodejs";
export const maxDuration = 60;

export interface AskLawResponse {
  jawaban_singkat: string;
  penjelasan_langkah_demi_langkah: string[];
  istilah_penting: { istilah: string; arti_sederhana: string }[];
  dasar_hukum: VerifiedCitation[];
  catatan_sumber: string;
  saran_fitur_lanjutan: {
    label: string;
    deskripsi: string;
    href: string;
  };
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
    const body = (await request.json()) as {
      question?: string;
      uxMode?: "simpel" | "pro";
      customCorpus?: StatuteCorpusEntry[];
    };

    const question = body.question?.trim() ?? "";
    if (!question) {
      return NextResponse.json(
        { error: "Mohon tulis pertanyaan hukum Anda terlebih dahulu.", retryable: false },
        { status: 400 }
      );
    }

    const uxMode = body.uxMode === "pro" ? "pro" : "simpel";
    const customCorpus = Array.isArray(body.customCorpus)
      ? body.customCorpus
      : [];

    const retrieved = retrieveRelevantStatutes(question, customCorpus, 10);

    const styleNote =
      uxMode === "simpel"
        ? "Gunakan BAHASA INDONESIA SEHARI-HARI YANG SANGAT JELAS, RAMAH, DAN MUDAH DIPAHAMI ORANG AWAM (hindari jargon hukum berat tanpa penjelasan)."
        : "Gunakan bahasa konsultan hukum korporat Indonesia yang formal, ringkas, tajam, dan langsung dapat ditindaklanjuti.";

    const systemInstruction = `Anda adalah konsultan Klinik Tanya Hukum pada platform LexaNusa Indonesia.

GAYA BAHASA:
${styleNote}

ATURAN ANTI-HALUSINASI (MUTLAK):
1. Gunakan HANYA [SOURCE_ID] yang benar-benar ada pada PUSTAKA HUKUM TERVERIFIKASI di bawah ini.
2. DILARANG mengarang nomor pasal, nomor UU, atau nomor putusan pengadilan yang tidak ada di pustaka. Jika pasal spesifik tidak ditemukan di pustaka, biarkan "source_id": null dan isi "catatan_sumber" dengan: "Sumber pasal spesifik belum ditemukan di pustaka terverifikasi — gunakan Verifikasi Live JDIH atau periksa manual di peraturan.bpk.go.id."
3. Pilih "saran_fitur_lanjutan.href" HANYA dari daftar rute valid berikut:
   - "/workspace?inst=perusahaan&mod=corp-kontrak&tool=draft" (untuk buat kontrak/perjanjian/somasi)
   - "/workspace?inst=perusahaan&mod=corp-ketenagakerjaan&tool=draft" (untuk PKWT/PHK/ketenagakerjaan)
   - "/workspace?inst=perusahaan&mod=corp-legalitas&tool=directory" (untuk cek kelengkapan izin/PT/OSS)
   - "/workspace?inst=lawfirm&mod=lf-perdata&tool=draft" (untuk gugatan/jawaban/upaya hukum)
   - "/workspace?inst=lbh&mod=lbh-penerimaan&tool=lbh_intake" (untuk bantuan hukum warga/LBH/PHK sepihak)
   - "/workspace?inst=perusahaan&mod=corp-kontrak&tool=review" (untuk periksa surat/kontrak)
4. JANGAN gunakan emoji atau tanda Markdown (** atau ###).

PUSTAKA HUKUM TERVERIFIKASI:
${formatCorpusForPrompt(retrieved)}

KELUARAN WAJIB (HANYA JSON VALID):
{
  "jawaban_singkat": "string (2-3 kalimat padat yang langsung menjawab inti pertanyaan)",
  "penjelasan_langkah_demi_langkah": ["string (langkah konkret 1)", "string (langkah konkret 2)", "string (langkah konkret 3)"],
  "istilah_penting": [
    { "istilah": "string", "arti_sederhana": "string" }
  ],
  "dasar_hukum": [
    {
      "source_id": "SRC-... atau null",
      "regulasi": "string",
      "status_verifikasi": "Terverifikasi Pustaka | Perlu Verifikasi Manual",
      "kutipan_relevan": "string"
    }
  ],
  "catatan_sumber": "string",
  "saran_fitur_lanjutan": {
    "label": "string (mis. Buat Draf Somasi Sekarang)",
    "deskripsi": "string (1 kalimat ajakan praktis)",
    "href": "/workspace?..."
  }
}`;

    const { text: rawText } = await generateStructuredLegalOutput({
      taskType: uxMode === "pro" ? "legal_opinion" : "simple_qa",
      systemInstruction,
      userPrompt: question,
      jsonMode: true,
      preferredTier: uxMode === "pro" ? "pro" : "standard",
      temperature: 0.2,
    });

    if (!rawText) {
      return NextResponse.json(
        {
          error: "Jawaban belum dapat dihasilkan. Silakan coba kembali.",
          retryable: true,
        },
        { status: 502 }
      );
    }

    const parsed = parseRescuedJson(rawText) as Record<
      string,
      unknown
    >;

    const validatedCitations = validateCitationsAgainstCorpus(
      parsed.dasar_hukum,
      customCorpus
    );

    const saranRaw = (parsed.saran_fitur_lanjutan ?? {}) as Record<
      string,
      unknown
    >;
    const rawHref = String(saranRaw.href ?? "");
    const safeHref = rawHref.startsWith("/workspace")
      ? rawHref
      : "/workspace?inst=perusahaan&mod=corp-kontrak&tool=draft";

    const hasVerified = validatedCitations.some(
      (c) => c.status_verifikasi === "Terverifikasi Pustaka"
    );

    const result: AskLawResponse = {
      jawaban_singkat: String(parsed.jawaban_singkat ?? "").trim(),
      penjelasan_langkah_demi_langkah: Array.isArray(
        parsed.penjelasan_langkah_demi_langkah
      )
        ? parsed.penjelasan_langkah_demi_langkah.map(String).filter(Boolean)
        : [],
      istilah_penting: Array.isArray(parsed.istilah_penting)
        ? parsed.istilah_penting
            .map((it) => {
              const rec = (it ?? {}) as Record<string, unknown>;
              return {
                istilah: String(rec.istilah ?? "").trim(),
                arti_sederhana: String(rec.arti_sederhana ?? "").trim(),
              };
            })
            .filter((it) => it.istilah && it.arti_sederhana)
        : [],
      dasar_hukum: validatedCitations,
      catatan_sumber:
        String(parsed.catatan_sumber ?? "").trim() ||
        (hasVerified
          ? "Jawaban merujuk pada pustaka peraturan terverifikasi LexaNusa. Klik pasal untuk melihat bunyi asli atau verifikasi live JDIH."
          : "Sumber pasal spesifik belum ditemukan di pustaka terverifikasi — gunakan Verifikasi Live JDIH atau periksa manual di peraturan.bpk.go.id."),
      saran_fitur_lanjutan: {
        label: String(saranRaw.label ?? "Lanjut ke Ruang Kerja LexaNusa").trim(),
        deskripsi: String(
          saranRaw.deskripsi ??
            "Susun draf atau periksa berkas Anda langsung di Ruang Kerja."
        ).trim(),
        href: safeHref,
      },
    };

    const citationAuditSummary = runCitationVerificationGate(
      `${result.jawaban_singkat} ${result.penjelasan_langkah_demi_langkah.join(" ")}`,
      customCorpus
    );

    return NextResponse.json({ result, citationAuditSummary });
  } catch (err) {
    console.error("[LexaNusa /api/ask-law] Error:", err);
    const formatted = formatAiRouterError(err);
    return NextResponse.json(
      { error: formatted.message, retryable: formatted.retryable },
      { status: formatted.status }
    );
  }
}
