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
import { buildMemoSystemPrompt } from "@/lib/legal-prompts";
import {
  retrieveRelevantStatutes,
  validateCitationsAgainstCorpus,
} from "@/lib/rag-retriever";
import type {
  CounselLensInsight,
  LegalDivision,
  LegalMemoDecision,
  LegalMemoInput,
  LegalMemoResult,
  LitigationSubMode,
  PlaybookRule,
  RiskLevel,
  StatuteCorpusEntry,
} from "@/types/legal";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_FILE_BYTES = 4 * 1024 * 1024;

function normalizeDecision(val: unknown): LegalMemoDecision {
  if (
    val === "Lanjutkan" ||
    val === "Lanjutkan dengan Syarat" ||
    val === "Tunda / Tolak"
  ) {
    return val;
  }
  return "Lanjutkan dengan Syarat";
}

function normalizeRisk(val: unknown): RiskLevel {
  if (val === "Critical" || val === "High" || val === "Moderate" || val === "Low") {
    return val;
  }
  return "High";
}

function normalizeLens(raw: unknown, fallbackTitle: string): CounselLensInsight {
  const obj = (raw ?? {}) as Record<string, unknown>;
  return {
    judul:
      typeof obj.judul === "string" && obj.judul.trim()
        ? obj.judul.trim()
        : fallbackTitle,
    ringkasan:
      typeof obj.ringkasan === "string" && obj.ringkasan.trim()
        ? obj.ringkasan.trim()
        : "-",
    poin_kritis: Array.isArray(obj.poin_kritis)
      ? obj.poin_kritis.map((p) => String(p)).filter(Boolean)
      : [],
    rekomendasi:
      typeof obj.rekomendasi === "string" && obj.rekomendasi.trim()
        ? obj.rekomendasi.trim()
        : "-",
  };
}

export async function POST(request: Request) {
  if (!hasAnyAiProviderConfigured()) {
    return NextResponse.json(
      {
        error:
          "Layanan analisis belum terkonfigurasi sepenuhnya. Silakan hubungi pengelola sistem.",
      },
      { status: 503 }
    );
  }

  try {
    const contentType = request.headers.get("content-type") ?? "";
    let input: LegalMemoInput;
    let playbookRules: PlaybookRule[] = [];
    let customCorpus: StatuteCorpusEntry[] = [];
    let supportingText = "";
    let inlineFilePart:
      | { inlineData: { data: string; mimeType: string } }
      | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const inputRaw = formData.get("input");
      const rulesRaw = formData.get("playbookRules");
      const corpusRaw = formData.get("customCorpus");
      const file = formData.get("file");

      if (typeof inputRaw !== "string") {
        return NextResponse.json(
          { error: "Parameter Legal Memo tidak lengkap." },
          { status: 400 }
        );
      }

      input = JSON.parse(inputRaw) as LegalMemoInput;
      if (typeof rulesRaw === "string" && rulesRaw.trim()) {
        try {
          const parsed = JSON.parse(rulesRaw);
          if (Array.isArray(parsed)) playbookRules = parsed as PlaybookRule[];
        } catch {
          // ignore
        }
      }
      if (typeof corpusRaw === "string" && corpusRaw.trim()) {
        try {
          const parsed = JSON.parse(corpusRaw);
          if (Array.isArray(parsed)) {
            customCorpus = parsed as StatuteCorpusEntry[];
          }
        } catch {
          // ignore
        }
      }

      if (file instanceof File && file.size > 0) {
        if (file.size > MAX_FILE_BYTES) {
          return NextResponse.json(
            {
              error:
                "Ukuran dokumen pendukung melebihi batas maksimal 4 MB.",
            },
            { status: 413 }
          );
        }
        const lower = file.name.toLowerCase();
        const buf = Buffer.from(await file.arrayBuffer());
        input.dokumenPendukungNama = file.name;

        if (lower.endsWith(".docx")) {
          const extracted = await mammoth.extractRawText({ buffer: buf });
          supportingText = extracted.value.trim();
        } else if (lower.endsWith(".txt")) {
          supportingText = buf.toString("utf-8").trim();
        } else if (lower.endsWith(".pdf")) {
          inlineFilePart = {
            inlineData: {
              data: buf.toString("base64"),
              mimeType: "application/pdf",
            },
          };
        }
      }
    } else {
      const body = (await request.json()) as {
        input?: LegalMemoInput;
        playbookRules?: PlaybookRule[];
        customCorpus?: StatuteCorpusEntry[];
      };
      if (!body.input) {
        return NextResponse.json(
          { error: "Data masukan Legal Memo tidak ditemukan." },
          { status: 400 }
        );
      }
      input = body.input;
      if (Array.isArray(body.playbookRules)) playbookRules = body.playbookRules;
      if (Array.isArray(body.customCorpus)) customCorpus = body.customCorpus;
    }

    if (!input.perihal?.trim() || !input.kronologiFakta?.trim()) {
      return NextResponse.json(
        {
          error:
            "Mohon isi Perihal Memo dan Kronologi Fakta / Permasalahan Hukum terlebih dahulu.",
        },
        { status: 400 }
      );
    }

    const retrievalQuery = `${input.divisi} ${input.litigationSubMode ?? ""} ${input.perihal} ${input.posisiKlien} ${input.kronologiFakta} ${supportingText.slice(0, 3000)}`;
    const retrievedStatutes = retrieveRelevantStatutes(
      retrievalQuery,
      customCorpus,
      12
    );

    const systemInstruction = buildMemoSystemPrompt(
      playbookRules,
      retrievedStatutes,
      input
    );

    const userText = `Susun Legal Memorandum resmi & Rencana Mitigasi Risiko berdasarkan perkara berikut:
- Divisi Legal: ${input.divisi}${input.divisi === "Legal Litigasi" && input.litigationSubMode ? ` (${input.litigationSubMode})` : ""}
- Perihal: ${input.perihal}
- Posisi Klien / Perusahaan: ${input.posisiKlien || "Perusahaan Klien"}
- Tanggal Hari Ini: ${new Date().toLocaleDateString("id-ID", { dateStyle: "long" })}
- Kronologi Fakta & Permasalahan Hukum:
${input.kronologiFakta}
${supportingText ? `\n- Ringkasan Dokumen Pendukung (${input.dokumenPendukungNama}):\n${supportingText.slice(0, 12000)}` : ""}`;

    let responseText = "";
    let model = "";

    if (inlineFilePart) {
      const { client } = getGeminiClient();
      if (!client) {
        return NextResponse.json(
          {
            error:
              "Layanan pemindaian berkas PDF belum terkonfigurasi sepenuhnya. Silakan hubungi pengelola sistem.",
          },
          { status: 503 }
        );
      }
      const res = await generateContentWithRetry(client, {
        contents: [
          {
            role: "user" as const,
            parts: [inlineFilePart, { text: userText }],
          },
        ],
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      });
      responseText = res.response.text ?? "";
      model = res.model;
    } else {
      const routed = await generateStructuredLegalOutput({
        taskType:
          input.memoFormat === "legal_opinion" ? "legal_opinion" : "memo_polish",
        systemInstruction,
        userPrompt: userText,
        jsonMode: true,
        preferredTier: "pro",
        maxTokens: input.memoFormat === "legal_opinion" ? 4_500 : 3_000,
        temperature: 0.2,
      });
      responseText = routed.text;
      model = routed.modelUsed;
    }
    if (!responseText) {
      return NextResponse.json(
        { error: "Gagal menerima hasil Legal Memorandum. Silakan coba lagi." },
        { status: 502 }
      );
    }

    let raw: Record<string, unknown>;
    try {
      raw = parseRescuedJson(responseText) as Record<
        string,
        unknown
      >;
    } catch {
      return NextResponse.json(
        {
          error:
            "Format keluaran Legal Memorandum tidak valid. Silakan ulangi proses.",
        },
        { status: 502 }
      );
    }

    const iracObj = (raw.irac ?? {}) as Record<string, unknown>;
    const counselObj = (raw.perspektif_empat_counsel ?? {}) as Record<
      string,
      unknown
    >;
    const matrixRaw = Array.isArray(raw.matriks_mitigasi)
      ? raw.matriks_mitigasi
      : [];

    const memoFormat =
      input.memoFormat ??
      (input.institution === "perusahaan" ? "memo_internal" : "legal_opinion");
    const includeFour = Boolean(input.includeFourPerspectives);

    const memo: LegalMemoResult = {
      memo_format: memoFormat,
      kepada:
        typeof raw.kepada === "string" && raw.kepada.trim()
          ? raw.kepada.trim()
          : "Manajemen / Direksi",
      dari:
        typeof raw.dari === "string" && raw.dari.trim()
          ? raw.dari.trim()
          : `Divisi ${input.divisi} — LexaNusa`,
      tanggal:
        typeof raw.tanggal === "string" && raw.tanggal.trim()
          ? raw.tanggal.trim()
          : new Date().toLocaleDateString("id-ID", { dateStyle: "long" }),
      divisi: (raw.divisi as LegalDivision) || input.divisi,
      perihal:
        typeof raw.perihal === "string" && raw.perihal.trim()
          ? raw.perihal.trim()
          : input.perihal,
      rekomendasi_keputusan: normalizeDecision(raw.rekomendasi_keputusan),
      ringkasan_eksekutif:
        typeof raw.ringkasan_eksekutif === "string" &&
        raw.ringkasan_eksekutif.trim()
          ? raw.ringkasan_eksekutif.trim()
          : "-",
      poin_utama: Array.isArray(raw.poin_utama)
        ? raw.poin_utama.map((p) => String(p)).filter(Boolean)
        : [],
      arti_bagi_keputusan:
        typeof raw.arti_bagi_keputusan === "string" &&
        raw.arti_bagi_keputusan.trim()
          ? raw.arti_bagi_keputusan.trim()
          : undefined,
      langkah_berikutnya: Array.isArray(raw.langkah_berikutnya)
        ? raw.langkah_berikutnya.map((p) => String(p)).filter(Boolean)
        : [],
      irac: {
        issue: Array.isArray(iracObj.issue)
          ? iracObj.issue.map((i) => String(i)).filter(Boolean)
          : [input.perihal],
        rule: String(iracObj.rule ?? "-"),
        application: String(iracObj.application ?? "-"),
        conclusion: String(iracObj.conclusion ?? "-"),
      },
      perspektif_empat_counsel: includeFour
        ? {
            doktrin_regulasi: normalizeLens(
              counselObj.doktrin_regulasi,
              "Doktrin & Hierarki Regulasi"
            ),
            strategi_komersial: normalizeLens(
              counselObj.strategi_komersial,
              "Strategi Komersial & Negosiasi Korporasi"
            ),
            pembuktian_acara: normalizeLens(
              counselObj.pembuktian_acara,
              "Pembuktian & Hukum Acara"
            ),
            skenario_krisis: normalizeLens(
              counselObj.skenario_krisis,
              "Skenario Krisis & Langkah Ofensif"
            ),
          }
        : null,
      matriks_mitigasi: matrixRaw.map((row) => {
        const r = (row ?? {}) as Record<string, unknown>;
        return {
          risiko: String(r.risiko ?? "-"),
          tingkat_dampak: normalizeRisk(r.tingkat_dampak),
          langkah_mitigasi: String(r.langkah_mitigasi ?? "-"),
          penanggung_jawab: String(r.penanggung_jawab ?? "Tim Legal"),
          target_waktu: String(r.target_waktu ?? "Segera"),
        };
      }),
      daftar_sitasi: validateCitationsAgainstCorpus(
        raw.daftar_sitasi,
        customCorpus
      ),
    };

    const citationAuditSummary = runCitationVerificationGate(
      `${memo.ringkasan_eksekutif} ${memo.irac.rule} ${memo.irac.application} ${memo.irac.conclusion}`,
      customCorpus
    );

    return NextResponse.json({
      input,
      memo,
      citationAuditSummary,
      model,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    const { status, message, retryable } = formatAiRouterError(error);
    return NextResponse.json({ error: message, retryable }, { status });
  }
}
