import { NextResponse } from "next/server";
import {
  extractJsonFromText,
  formatGeminiError,
  generateContentWithRetry,
  getGeminiClient,
} from "@/lib/gemini";
import { getInstitutionRubricPrompt } from "@/lib/legal-prompts";
import {
  formatCorpusForPrompt,
  retrieveRelevantStatutes,
  validateCitationsAgainstCorpus,
} from "@/lib/rag-retriever";
import type {
  CompletenessAnalysisResult,
  CompletenessItemState,
  InstitutionType,
  RiskLevel,
  StatuteCorpusEntry,
} from "@/types/legal";

export const maxDuration = 60;

function normalizeRisk(v: unknown): RiskLevel {
  if (v === "Critical" || v === "High" || v === "Moderate" || v === "Low") {
    return v;
  }
  return "High";
}

export async function POST(request: Request) {
  const { client, error: keyError } = getGeminiClient();
  if (!client) {
    return NextResponse.json(
      {
        error:
          keyError ??
          "Layanan analisis belum terkonfigurasi sepenuhnya. Silakan hubungi pengelola sistem.",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      institution?: InstitutionType;
      matterTitle?: string;
      notes?: string;
      items?: CompletenessItemState[];
      customCorpus?: StatuteCorpusEntry[];
    };

    const institution: InstitutionType = body.institution || "perusahaan";
    const items = Array.isArray(body.items) ? body.items : [];
    const customCorpus = Array.isArray(body.customCorpus)
      ? body.customCorpus
      : [];

    if (items.length === 0) {
      return NextResponse.json(
        { error: "Daftar kelengkapan berkas tidak boleh kosong." },
        { status: 400 }
      );
    }

    const query = `${institution} ${body.matterTitle ?? ""} ${items.map((i) => `${i.name} ${i.status}`).join(" ")} ${body.notes ?? ""}`;
    const retrieved = retrieveRelevantStatutes(query, customCorpus, 10);

    const systemInstruction = `Anda adalah Senior Legal Compliance Advisor pada platform LexaNusa.
${getInstitutionRubricPrompt(institution)}

ATURAN ZERO-HALLUCINATION:
1. Gunakan HANYA [SOURCE_ID] yang tercantum pada Pustaka Hukum di bawah ini.
2. Jangan pernah mengarang nomor pasal atau undang-undang. Bila rujukan tidak ada di pustaka, isi source_id: null dan tulis "Sumber pasal spesifik belum ditemukan di pustaka terverifikasi — gunakan Verifikasi Live JDIH atau periksa manual di peraturan.bpk.go.id".
3. Jangan gunakan emoji. Gunakan Bahasa Indonesia formal dan praktis.
4. Hormati pemisahan dokumen: dokumen bertipe "manage_and_check_only" adalah dokumen resmi terbitan instansi/notaris (harus diperoleh/diverifikasi dari instansi terkait, BUKAN dibuat oleh AI).

PUSTAKA HUKUM TERVERIFIKASI:
${formatCorpusForPrompt(retrieved)}

KELUARAN WAJIB (HANYA JSON VALID):
{
  "ringkasan_kesiapan": "string",
  "skor_kesiapan": 0,
  "risiko_kekurangan": [
    {
      "dokumen": "string",
      "tingkat_risiko": "Critical | High | Moderate | Low",
      "dampak": "string",
      "tindakan_disarankan": "string"
    }
  ],
  "langkah_berikutnya": ["string"],
  "daftar_sitasi": [
    {
      "source_id": "SRC-... atau null",
      "regulasi": "string",
      "status_verifikasi": "Terverifikasi Pustaka | Perlu Verifikasi Manual",
      "kutipan_relevan": "string"
    }
  ]
}`;

    const checklistSummary = items
      .map(
        (i, idx) =>
          `${idx + 1}. ${i.name} [${i.mode === "manage_and_check_only" ? "Terbitan Instansi" : "Draf"}] — Status: ${i.status}${i.note ? ` (Catatan: ${i.note})` : ""}`
      )
      .join("\n");

    const { response } = await generateContentWithRetry(client, {
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Analisis kelengkapan berkas untuk kebutuhan "${body.matterTitle || "Perkara / Transaksi"}" (${institution}):\n\n${checklistSummary}\n\nCatatan tambahan:\n${body.notes || "Tidak ada catatan tambahan."}`,
            },
          ],
        },
      ],
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const rawText = response.text;
    if (!rawText) {
      return NextResponse.json(
        { error: "AI tidak mengembalikan hasil analisis kelengkapan berkas." },
        { status: 502 }
      );
    }

    const raw = JSON.parse(extractJsonFromText(rawText)) as Record<
      string,
      unknown
    >;

    const lengkapCount = items.filter((i) => i.status === "Lengkap").length;
    const fallbackScore = Math.round((lengkapCount / items.length) * 100);
    const parsedScore = Number(raw.skor_kesiapan);

    const result: CompletenessAnalysisResult = {
      ringkasan_kesiapan: String(
        raw.ringkasan_kesiapan ?? "Ringkasan kesiapan berkas tidak tersedia."
      ),
      skor_kesiapan: Number.isFinite(parsedScore)
        ? Math.max(0, Math.min(100, Math.round(parsedScore)))
        : fallbackScore,
      risiko_kekurangan: Array.isArray(raw.risiko_kekurangan)
        ? raw.risiko_kekurangan.map((r) => {
            const obj = (r ?? {}) as Record<string, unknown>;
            return {
              dokumen: String(obj.dokumen ?? "-"),
              tingkat_risiko: normalizeRisk(obj.tingkat_risiko),
              dampak: String(obj.dampak ?? "-"),
              tindakan_disarankan: String(obj.tindakan_disarankan ?? "-"),
            };
          })
        : [],
      langkah_berikutnya: Array.isArray(raw.langkah_berikutnya)
        ? raw.langkah_berikutnya.map((s) => String(s)).filter(Boolean)
        : [],
      daftar_sitasi: validateCitationsAgainstCorpus(
        raw.daftar_sitasi,
        customCorpus
      ),
    };

    return NextResponse.json({ result });
  } catch (error) {
    const { status, message, retryable } = formatGeminiError(error);
    return NextResponse.json({ error: message, retryable }, { status });
  }
}
