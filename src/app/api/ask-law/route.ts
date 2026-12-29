import { NextResponse } from "next/server";
import { parseRescuedJson } from "@/lib/json-rescue";
import {
  formatAiRouterError,
  generateStructuredLegalOutput,
  hasAnyAiProviderConfigured,
} from "@/lib/ai-router";
import { runCitationVerificationGate } from "@/lib/citation-gate";
import {
  formatCorpusForPrompt,
  retrieveRelevantStatutes,
  validateCitationsAgainstCorpus,
} from "@/lib/rag-retriever";
import type { LegalSpecialtyId } from "@/lib/legal-practice-taxonomy";
import type { StatuteCorpusEntry, VerifiedCitation } from "@/types/legal";

export const runtime = "edge";

const VALID_SPECIALTY_IDS: LegalSpecialtyId[] = [
  "pidana",
  "perdata",
  "keluarga",
  "pertanahan_properti",
  "korporasi",
  "perbankan_keuangan",
  "pasar_modal",
  "kepailitan_pkpu",
  "pajak",
  "persaingan_usaha",
  "ketenagakerjaan",
  "kekayaan_intelektual",
  "teknologi_siber",
  "lingkungan_hidup",
  "sda_energi",
  "kesehatan",
  "tata_usaha_negara",
  "konstitusi",
  "internasional_arbitrase",
  "maritim_penerbangan",
];

export interface KlinikTacticalStep {
  judul: string;
  uraian: string;
}

export interface AskLawCitation extends VerifiedCitation {
  pasal_terkait?: string;
}

export interface AskLawResponse {
  bidang_hukum: string;
  ringkasan_regulasi_utama: string;
  specialty_id: LegalSpecialtyId;
  kesimpulan_utama: string;
  analisis_hukum: string[];
  langkah_taktis: KlinikTacticalStep[];
  catatan_risiko: string[];
  dokumen_wajib: string[];
  pertanyaan_lanjutan: string[];
  // Backward-compatible fields
  jawaban_singkat: string;
  penjelasan_langkah_demi_langkah: string[];
  istilah_penting: { istilah: string; arti_sederhana: string }[];
  dasar_hukum: AskLawCitation[];
  catatan_sumber: string;
  saran_fitur_lanjutan: {
    label: string;
    deskripsi: string;
    href: string;
    saran_dokumen_prompt: string;
  };
}

interface ConversationTurnInput {
  role: "user" | "assistant";
  content: string;
}

function inferSpecialtyFromText(text: string): LegalSpecialtyId {
  const lower = text.toLowerCase();
  if (/phk|pesangon|pkwt|pkwtt|karyawan|pekerja|disnaker|ketenagakerjaan|upah|lembur/.test(lower)) {
    return "ketenagakerjaan";
  }
  if (/sewa|ruko|tanah|shm|hgb|properti|sertipikat|ajb|ppat|pengosongan/.test(lower)) {
    return "pertanahan_properti";
  }
  if (/pendirian pt|perseroan|nib|oss|rups|direksi|komisaris|saham|akuisisi|korporasi/.test(lower)) {
    return "korporasi";
  }
  if (/pidana|polisi|kuhp|penipuan|penggelapan|pencemaran|laporan polisi|tersangka/.test(lower)) {
    return "pidana";
  }
  if (/cerai|waris|harta gono|hak asuh|perkawinan|keluarga/.test(lower)) {
    return "keluarga";
  }
  if (/pailit|pkpu|kurator|kreditur|utang|homologasi/.test(lower)) {
    return "kepailitan_pkpu";
  }
  if (/pajak|faktur|spt|npwp|pph|ppn|djp/.test(lower)) {
    return "pajak";
  }
  if (/merek|hak cipta|paten|hki|lisensi|desain industri/.test(lower)) {
    return "kekayaan_intelektual";
  }
  if (/data pribadi|pdp|ite|siber|kebocoran data|aplikasi|e-commerce/.test(lower)) {
    return "teknologi_siber";
  }
  if (/ptun|tata usaha negara|sk pejabat|izin dicabut/.test(lower)) {
    return "tata_usaha_negara";
  }
  if (/bank|kredit|ojk|pinjaman|fintech|jaminan fidusia|hak tanggungan/.test(lower)) {
    return "perbankan_keuangan";
  }
  return "perdata";
}

function cleanNoRawMarkdown(text: string): string {
  return text
    .replace(/#{1,6}\s*/g, "")
    .replace(/`/g, "")
    .trim();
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
      history?: ConversationTurnInput[];
      uxMode?: "simpel" | "pro";
      customCorpus?: StatuteCorpusEntry[];
    };

    const question = body.question?.trim() ?? "";
    if (!question) {
      return NextResponse.json(
        {
          error: "Mohon tulis pertanyaan hukum Anda terlebih dahulu.",
          retryable: false,
        },
        { status: 400 }
      );
    }

    const uxMode = body.uxMode === "pro" ? "pro" : "simpel";
    const customCorpus = Array.isArray(body.customCorpus)
      ? body.customCorpus
      : [];
    const history = Array.isArray(body.history)
      ? body.history
          .filter(
            (h) =>
              h &&
              (h.role === "user" || h.role === "assistant") &&
              typeof h.content === "string" &&
              h.content.trim().length > 0
          )
          .slice(-6)
      : [];

    const combinedSearchContext = [
      ...history.filter((h) => h.role === "user").map((h) => h.content),
      question,
    ].join(" ");

    const retrieved = retrieveRelevantStatutes(
      combinedSearchContext,
      customCorpus,
      12
    );

    const styleNote =
      uxMode === "simpel"
        ? "Gunakan Bahasa Indonesia yang SANGAT JELAS, lugas, berwibawa, dan mudah dipahami eksekutif maupun non-hukum. Hindari kalimat bertele-tele; setiap istilah hukum wajib terasa langsung dipahami."
        : "Gunakan gaya Executive Legal Brief khas Senior Associate firma hukum korporat Indonesia: tajam, sistematis, presisi pada pasal dan ayat, serta langsung operasional.";

    const historyPromptBlock =
      history.length > 0
        ? `\nRIWAYAT PERCAKAPAN SEBELUMNYA (PERTAHANKAN KONTEKS KASUS INI):\n${history
            .map(
              (h) =>
                `${h.role === "user" ? "KLIEN" : "ANALISIS SEBELUMNYA"}: ${h.content.slice(0, 900)}`
            )
            .join("\n")}\n`
        : "";

    const systemInstruction = `Anda adalah Senior Legal Research Counsel pada Klinik Riset & Tanya Jawab Hukum LexaNusa Indonesia.

GAYA PENULISAN:
${styleNote}

ATURAN KUALITAS EXECUTIVE LEGAL BRIEF & ANTI-HALUSINASI (MUTLAK):
1. Gunakan HANYA [SOURCE_ID] yang benar-benar ada pada PUSTAKA HUKUM TERVERIFIKASI di bawah ini untuk klaim terverifikasi.
2. DILARANG mengarang nomor UU, nomor PP (JANGAN PERNAH menyebut "PP No. 33/2026" atau peraturan fiktif), nomor pasal, atau nomor putusan yang tidak pasti. Jika pasal spesifik tidak ada pada pustaka terverifikasi, tetap boleh menjelaskan norma hukum Indonesia yang mapan secara jujur dengan "source_id": null dan "status_verifikasi": "Perlu Verifikasi Manual".
3. Di bagian "analisis_hukum" dan "dasar_hukum", sebutkan **nomor pasal dan ayat secara spesifik** apabila relevan dan akurat (mis. Pasal 37 ayat (3) & Pasal 40 ayat (2) PP No. 35/2021, Pasal 151 UU Ketenagakerjaan jo. UU No. 6/2023, Pasal 1320 & Pasal 1338 KUHPerdata, Pasal 7 UU No. 40/2007 tentang PT).
4. Untuk penekanan istilah hukum penting pada "kesimpulan_utama" dan "analisis_hukum", Anda boleh membungkus maksimal 2-4 frasa kunci dengan **frasa kunci** (hanya bold ganda, JANGAN gunakan ###, bullet markdown, atau emoji).
5. Jika ini adalah pertanyaan lanjutan dari riwayat percakapan, jawab secara langsung dan konsisten dengan fakta kasus sebelumnya (misalnya simulasi angka, tahapan prosedural lanjutan, atau draf poin surat).
6. Pilih "specialty_id" HANYA dari salah satu nilai valid: ${VALID_SPECIALTY_IDS.join(", ")}.
7. Pilih "saran_fitur_lanjutan.href" HANYA dari rute valid berikut:
   - "/workspace?inst=perusahaan&mod=corp-kontrak&tool=draft" (kontrak/perjanjian/somasi/sewa)
   - "/workspace?inst=perusahaan&mod=corp-ketenagakerjaan&tool=draft" (PKWT/PHK/surat penolakan PHK/ketenagakerjaan)
   - "/workspace?inst=perusahaan&mod=corp-legalitas&tool=directory" (pendirian PT/NIB/OSS/perizinan)
   - "/workspace?inst=lawfirm&mod=lf-perdata&tool=draft" (gugatan/jawaban/banding/upaya hukum perdata)
   - "/workspace?inst=lawfirm&mod=lf-pidana&tool=draft" (laporan polisi/pembelaan pidana)
   - "/workspace?inst=lbh&mod=lbh-penerimaan&tool=lbh_intake" (bantuan hukum warga/LBH)
   - "/workspace?inst=perusahaan&mod=corp-kontrak&tool=review" (periksa surat/kontrak)
8. JANGAN gunakan emoji di mana pun.

PUSTAKA HUKUM TERVERIFIKASI:
${formatCorpusForPrompt(retrieved)}

KELUARAN WAJIB (HANYA JSON VALID):
{
  "bidang_hukum": "string (1-3 kata, mis. Ketenagakerjaan | Sewa & Properti | Korporasi PT | Litigasi Perdata)",
  "ringkasan_regulasi_utama": "string (ringkas, mis. UU No. 6/2023 & PP No. 35/2021)",
  "specialty_id": "ketenagakerjaan | pertanahan_properti | korporasi | perdata | pidana | ...",
  "kesimpulan_utama": "string (2-3 kalimat tegas yang langsung menjawab inti pertanyaan dengan 2-3 frasa kunci dibungkus **bold**)",
  "analisis_hukum": [
    "string (paragraf 1: dasar norma hukum dan pasal/ayat spesifik yang mengatur kasus ini)",
    "string (paragraf 2: penerapan norma terhadap fakta pertanyaan klien & konsekuensi hukumnya)"
  ],
  "langkah_taktis": [
    { "judul": "string (3-6 kata tegas)", "uraian": "string (1-2 kalimat langkah konkret yang langsung bisa dikerjakan)" }
  ],
  "catatan_risiko": [
    "string (1-2 kalimat tentang risiko hukum atau tenggat prosedural krusial yang wajib diwaspadai)"
  ],
  "dokumen_wajib": [
    "string (nama dokumen/bukti konkret 1)",
    "string (nama dokumen/bukti konkret 2)",
    "string (nama dokumen/bukti konkret 3)",
    "string (nama dokumen/bukti konkret 4)"
  ],
  "pertanyaan_lanjutan": [
    "string (pertanyaan lanjutan kontekstual 1)",
    "string (pertanyaan lanjutan kontekstual 2)",
    "string (pertanyaan lanjutan kontekstual 3)"
  ],
  "istilah_penting": [
    { "istilah": "string", "arti_sederhana": "string" }
  ],
  "dasar_hukum": [
    {
      "source_id": "SRC-... atau null",
      "regulasi": "string (nama regulasi lengkap, mis. PP No. 35 Tahun 2021)",
      "pasal_terkait": "string (mis. Pasal 37 ayat (3), Pasal 40 ayat (2))",
      "status_verifikasi": "Terverifikasi Pustaka | Perlu Verifikasi Manual",
      "kutipan_relevan": "string (ringkasan substansi pasal terkait)"
    }
  ],
  "catatan_sumber": "string",
  "saran_fitur_lanjutan": {
    "label": "string (mis. Buat Surat Penolakan PHK / Somasi)",
    "deskripsi": "string (1 kalimat ajakan praktis)",
    "href": "/workspace?...",
    "saran_dokumen_prompt": "string (instruksi siap pakai 1-2 kalimat untuk langsung menyusun dokumen terkait kasus ini di Studio Berkas)"
  }
}`;

    const userPrompt = `${historyPromptBlock}PERTANYAAN KLIEN SAAT INI:\n${question}`;

    const { text: rawText } = await generateStructuredLegalOutput({
      taskType: "legal_opinion",
      systemInstruction,
      userPrompt,
      jsonMode: true,
      preferredTier: "pro",
      temperature: 0.2,
      maxTokens: 3200,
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

    const parsed = parseRescuedJson(rawText) as Record<string, unknown>;

    const rawDasarHukum = Array.isArray(parsed.dasar_hukum)
      ? parsed.dasar_hukum
      : [];
    const pasalMap = new Map<string, string>();
    for (const item of rawDasarHukum) {
      const rec = (item ?? {}) as Record<string, unknown>;
      const regKey = String(rec.regulasi ?? "").trim().toLowerCase();
      const pasalVal = String(rec.pasal_terkait ?? "").trim();
      if (regKey && pasalVal) {
        pasalMap.set(regKey, pasalVal);
      }
    }

    const validatedCitations: AskLawCitation[] = validateCitationsAgainstCorpus(
      parsed.dasar_hukum,
      customCorpus
    ).map((cit) => {
      const matchedPasal = pasalMap.get(cit.regulasi.trim().toLowerCase());
      return {
        ...cit,
        pasal_terkait: matchedPasal || undefined,
      };
    });

    const kesimpulanUtama = cleanNoRawMarkdown(
      String(parsed.kesimpulan_utama ?? parsed.jawaban_singkat ?? "")
    );

    const analisisHukum = Array.isArray(parsed.analisis_hukum)
      ? parsed.analisis_hukum
          .map((p) => cleanNoRawMarkdown(String(p ?? "")))
          .filter(Boolean)
      : [];

    const langkahTaktis: KlinikTacticalStep[] = Array.isArray(
      parsed.langkah_taktis
    )
      ? parsed.langkah_taktis
          .map((st) => {
            const rec = (st ?? {}) as Record<string, unknown>;
            return {
              judul: cleanNoRawMarkdown(String(rec.judul ?? "")).replace(
                /\*\*/g,
                ""
              ),
              uraian: cleanNoRawMarkdown(String(rec.uraian ?? "")),
            };
          })
          .filter((st) => st.judul || st.uraian)
      : Array.isArray(parsed.penjelasan_langkah_demi_langkah)
        ? parsed.penjelasan_langkah_demi_langkah
            .map((s, idx) => ({
              judul: `Langkah ${idx + 1}`,
              uraian: cleanNoRawMarkdown(String(s ?? "")),
            }))
            .filter((st) => st.uraian)
        : [];

    const catatanRisiko = Array.isArray(parsed.catatan_risiko)
      ? parsed.catatan_risiko
          .map((r) => cleanNoRawMarkdown(String(r ?? "")))
          .filter(Boolean)
      : [];

    const dokumenWajib = Array.isArray(parsed.dokumen_wajib)
      ? parsed.dokumen_wajib
          .map((d) =>
            cleanNoRawMarkdown(String(d ?? "")).replace(/\*\*/g, "")
          )
          .filter(Boolean)
      : [];

    const pertanyaanLanjutan = Array.isArray(parsed.pertanyaan_lanjutan)
      ? parsed.pertanyaan_lanjutan
          .map((q) =>
            cleanNoRawMarkdown(String(q ?? "")).replace(/\*\*/g, "")
          )
          .filter(Boolean)
          .slice(0, 3)
      : [];

    const rawSpecialty = String(parsed.specialty_id ?? "").trim() as LegalSpecialtyId;
    const specialtyId: LegalSpecialtyId = VALID_SPECIALTY_IDS.includes(
      rawSpecialty
    )
      ? rawSpecialty
      : inferSpecialtyFromText(combinedSearchContext);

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

    const bidangHukum =
      cleanNoRawMarkdown(String(parsed.bidang_hukum ?? "")).replace(
        /\*\*/g,
        ""
      ) || "Hukum Umum Indonesia";

    const ringkasanRegulasi =
      cleanNoRawMarkdown(
        String(parsed.ringkasan_regulasi_utama ?? "")
      ).replace(/\*\*/g, "") ||
      validatedCitations
        .slice(0, 2)
        .map((c) => c.regulasi)
        .join(" & ") ||
      "Hukum Positif Indonesia";

    const result: AskLawResponse = {
      bidang_hukum: bidangHukum,
      ringkasan_regulasi_utama: ringkasanRegulasi,
      specialty_id: specialtyId,
      kesimpulan_utama: kesimpulanUtama,
      analisis_hukum: analisisHukum,
      langkah_taktis: langkahTaktis,
      catatan_risiko: catatanRisiko,
      dokumen_wajib: dokumenWajib,
      pertanyaan_lanjutan: pertanyaanLanjutan,
      jawaban_singkat: kesimpulanUtama.replace(/\*\*/g, ""),
      penjelasan_langkah_demi_langkah: langkahTaktis.map((s) =>
        s.judul ? `${s.judul}: ${s.uraian}` : s.uraian
      ),
      istilah_penting: Array.isArray(parsed.istilah_penting)
        ? parsed.istilah_penting
            .map((it) => {
              const rec = (it ?? {}) as Record<string, unknown>;
              return {
                istilah: cleanNoRawMarkdown(String(rec.istilah ?? "")).replace(
                  /\*\*/g,
                  ""
                ),
                arti_sederhana: cleanNoRawMarkdown(
                  String(rec.arti_sederhana ?? "")
                ),
              };
            })
            .filter((it) => it.istilah && it.arti_sederhana)
        : [],
      dasar_hukum: validatedCitations,
      catatan_sumber:
        cleanNoRawMarkdown(String(parsed.catatan_sumber ?? "")) ||
        (hasVerified
          ? "Jawaban merujuk pada pustaka peraturan terverifikasi LexaNusa. Klik pasal untuk melihat bunyi asli atau verifikasi langsung di JDIH."
          : "Sumber pasal spesifik belum ditemukan di pustaka terverifikasi — gunakan Verifikasi Live JDIH atau periksa manual di peraturan.bpk.go.id."),
      saran_fitur_lanjutan: {
        label:
          cleanNoRawMarkdown(String(saranRaw.label ?? "")).replace(
            /\*\*/g,
            ""
          ) || "Buat Surat / Dokumen Kasus Ini",
        deskripsi:
          cleanNoRawMarkdown(String(saranRaw.deskripsi ?? "")) ||
          "Susun draf resmi langsung di Studio Berkas dengan konteks kasus ini.",
        href: safeHref,
        saran_dokumen_prompt:
          cleanNoRawMarkdown(String(saranRaw.saran_dokumen_prompt ?? "")).replace(
            /\*\*/g,
            ""
          ) ||
          `Buatkan draf dokumen hukum resmi berdasarkan kasus berikut: ${question}`,
      },
    };

    const citationAuditSummary = runCitationVerificationGate(
      `${result.kesimpulan_utama} ${result.analisis_hukum.join(" ")} ${result.penjelasan_langkah_demi_langkah.join(" ")}`,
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
