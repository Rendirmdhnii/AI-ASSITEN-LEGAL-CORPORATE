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
import { buildAnalyzeSystemPrompt } from "@/lib/legal-prompts";
import {
  retrieveRelevantStatutes,
  validateCitationsAgainstCorpus,
} from "@/lib/rag-retriever";
import type {
  ContractAnalysisResult,
  CounselLensInsight,
  FourPerspectiveAnalysis,
  InstitutionType,
  LegalDivision,
  LitigationSubMode,
  PlaybookRule,
  RiskLevel,
  StatuteCorpusEntry,
  VerifiedCitation,
} from "@/types/legal";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_FILE_BYTES = 4 * 1024 * 1024;

function normalizeRiskLevel(value: unknown, score: number): RiskLevel {
  if (
    value === "Critical" ||
    value === "High" ||
    value === "Moderate" ||
    value === "Low"
  ) {
    return value;
  }
  if (score >= 80) return "Critical";
  if (score >= 60) return "High";
  if (score >= 35) return "Moderate";
  return "Low";
}

function normalizeLens(
  raw: unknown,
  defaultTitle: string
): CounselLensInsight {
  const obj = (raw ?? {}) as Record<string, unknown>;
  return {
    judul:
      typeof obj.judul === "string" && obj.judul.trim()
        ? obj.judul.trim()
        : defaultTitle,
    ringkasan:
      typeof obj.ringkasan === "string" && obj.ringkasan.trim()
        ? obj.ringkasan.trim()
        : "Analisis perspektif belum tersedia.",
    poin_kritis: Array.isArray(obj.poin_kritis)
      ? obj.poin_kritis.map((p) => String(p)).filter(Boolean)
      : [],
    rekomendasi:
      typeof obj.rekomendasi === "string" && obj.rekomendasi.trim()
        ? obj.rekomendasi.trim()
        : "-",
  };
}

function normalizeFourPerspectives(raw: unknown): FourPerspectiveAnalysis {
  const obj = (raw ?? {}) as Record<string, unknown>;
  return {
    doktrin_regulasi: normalizeLens(
      obj.doktrin_regulasi,
      "Doktrin & Hierarki Regulasi"
    ),
    strategi_komersial: normalizeLens(
      obj.strategi_komersial,
      "Strategi Komersial & Negosiasi Korporasi"
    ),
    pembuktian_acara: normalizeLens(
      obj.pembuktian_acara,
      "Pembuktian & Hukum Acara"
    ),
    skenario_krisis: normalizeLens(
      obj.skenario_krisis,
      "Skenario Krisis & Langkah Ofensif"
    ),
  };
}

function normalizeAnalysis(
  raw: Record<string, unknown>,
  fallbackText: string,
  division: LegalDivision,
  institution: InstitutionType,
  customCorpus: StatuteCorpusEntry[]
): ContractAnalysisResult {
  const scoreRaw = Number(raw.overall_risk_score);
  const overall_risk_score = Number.isFinite(scoreRaw)
    ? Math.max(0, Math.min(100, Math.round(scoreRaw)))
    : 50;

  const meta = (raw.metadata ?? {}) as Record<string, unknown>;
  const exec = (raw.executive_summary ?? {}) as Record<string, unknown>;
  const complianceRaw = Array.isArray(raw.compliance_checks)
    ? raw.compliance_checks
    : [];
  const findingsRaw = Array.isArray(raw.redline_findings)
    ? raw.redline_findings
    : [];

  const allFindingCitations: VerifiedCitation[] = [];

  const redline_findings = findingsRaw.map((item, idx) => {
    const f = (item ?? {}) as Record<string, unknown>;
    const validatedFindingCitations = validateCitationsAgainstCorpus(
      f.sitasi,
      customCorpus
    );
    allFindingCitations.push(...validatedFindingCitations);
    return {
      id:
        typeof f.id === "string" && f.id.trim()
          ? f.id.trim()
          : `RED-${String(idx + 1).padStart(2, "0")}`,
      pasal_referensi: String(f.pasal_referensi ?? "Ketentuan Umum"),
      judul_temuan: String(f.judul_temuan ?? `Temuan Risiko #${idx + 1}`),
      tingkat_risiko: normalizeRiskLevel(f.tingkat_risiko, 60),
      kategori: String(f.kategori ?? "Lainnya"),
      teks_asli: String(f.teks_asli ?? "-"),
      analisis_risiko: String(f.analisis_risiko ?? "-"),
      dasar_hukum: String(f.dasar_hukum ?? "KUHPerdata / Praktik Korporasi RI"),
      usulan_revisi: String(f.usulan_revisi ?? "-"),
      sitasi: validatedFindingCitations,
    };
  });

  const topLevelCitations = validateCitationsAgainstCorpus(
    raw.daftar_sitasi,
    customCorpus
  );

  // Merge and deduplicate citations from top-level + findings
  const mergedMap = new Map<string, VerifiedCitation>();
  for (const c of [...topLevelCitations, ...allFindingCitations]) {
    const key = c.source_id ?? c.regulasi.toLowerCase();
    if (!mergedMap.has(key)) mergedMap.set(key, c);
  }

  return {
    metadata: {
      jenis_kontrak:
        typeof meta.jenis_kontrak === "string" && meta.jenis_kontrak.trim()
          ? meta.jenis_kontrak.trim()
          : "Perjanjian Komersial Korporasi",
      para_pihak: Array.isArray(meta.para_pihak)
        ? meta.para_pihak.map((p) => String(p)).filter(Boolean)
        : [],
      tanggal_efektif:
        typeof meta.tanggal_efektif === "string" && meta.tanggal_efektif.trim()
          ? meta.tanggal_efektif.trim()
          : "Tidak disebutkan secara eksplisit",
      nilai_kontrak:
        typeof meta.nilai_kontrak === "string" && meta.nilai_kontrak.trim()
          ? meta.nilai_kontrak.trim()
          : "Tidak disebutkan / Non-moneter",
      yurisdiksi:
        typeof meta.yurisdiksi === "string" && meta.yurisdiksi.trim()
          ? meta.yurisdiksi.trim()
          : "Republik Indonesia",
    },
    overall_risk_score,
    risk_level: normalizeRiskLevel(raw.risk_level, overall_risk_score),
    institution,
    divisi_legal: division,
    executive_summary: {
      ringkasan_eksekutif:
        typeof exec.ringkasan_eksekutif === "string" &&
        exec.ringkasan_eksekutif.trim()
          ? exec.ringkasan_eksekutif.trim()
          : "Ringkasan eksekutif tidak tersedia.",
      kewajiban_utama: Array.isArray(exec.kewajiban_utama)
        ? exec.kewajiban_utama.map((k) => String(k)).filter(Boolean)
        : [],
      tanggal_kritis: Array.isArray(exec.tanggal_kritis)
        ? exec.tanggal_kritis.map((t) => String(t)).filter(Boolean)
        : [],
    },
    compliance_checks: complianceRaw.map((item) => {
      const c = (item ?? {}) as Record<string, unknown>;
      const status =
        c.status === "Patuh" ||
        c.status === "Perlu Perhatian" ||
        c.status === "Tidak Patuh"
          ? c.status
          : "Perlu Perhatian";
      return {
        regulasi: String(c.regulasi ?? "KUHPerdata"),
        status,
        pasal_rujukan: String(c.pasal_rujukan ?? "-"),
        catatan: String(c.catatan ?? ""),
        source_id:
          typeof c.source_id === "string" && c.source_id.trim()
            ? c.source_id.trim()
            : null,
      };
    }),
    redline_findings,
    perspektif_empat_counsel: normalizeFourPerspectives(
      raw.perspektif_empat_counsel
    ),
    daftar_sitasi: Array.from(mergedMap.values()),
    extracted_text:
      typeof raw.extracted_text === "string" && raw.extracted_text.trim()
        ? raw.extracted_text.trim()
        : fallbackText,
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
    let documentName = "Kontrak_Korporasi.txt";
    let playbookRules: PlaybookRule[] = [];
    let customCorpus: StatuteCorpusEntry[] = [];
    let institution: InstitutionType = "perusahaan";
    let division: LegalDivision = "Legal Corporate";
    let subContext: string | undefined;
    let chiefCounselReview = false;
    let litigationSubMode: LitigationSubMode | undefined;
    let extractedPlainText = "";
    let inlineFilePart:
      | { inlineData: { data: string; mimeType: string } }
      | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      const rulesRaw = formData.get("playbookRules");
      const corpusRaw = formData.get("customCorpus");
      const divisionRaw = formData.get("division");
      const subModeRaw = formData.get("litigationSubMode");
      const institutionRaw = formData.get("institution");
      const subContextRaw = formData.get("subContext");
      const clcRaw = formData.get("chiefCounselReview");

      if (typeof institutionRaw === "string" && institutionRaw.trim()) {
        institution = institutionRaw as InstitutionType;
      }
      if (typeof subContextRaw === "string" && subContextRaw.trim()) {
        subContext = subContextRaw.trim();
      }
      if (clcRaw === "true") {
        chiefCounselReview = true;
      }
      if (typeof divisionRaw === "string" && divisionRaw.trim()) {
        division = divisionRaw as LegalDivision;
      }
      if (typeof subModeRaw === "string" && subModeRaw.trim()) {
        litigationSubMode = subModeRaw as LitigationSubMode;
      }

      if (typeof rulesRaw === "string" && rulesRaw.trim()) {
        try {
          const parsed = JSON.parse(rulesRaw);
          if (Array.isArray(parsed)) playbookRules = parsed as PlaybookRule[];
        } catch {
          // Ignore malformed rules JSON
        }
      }
      if (typeof corpusRaw === "string" && corpusRaw.trim()) {
        try {
          const parsed = JSON.parse(corpusRaw);
          if (Array.isArray(parsed)) {
            customCorpus = parsed as StatuteCorpusEntry[];
          }
        } catch {
          // Ignore malformed custom corpus JSON
        }
      }

      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "Berkas kontrak tidak ditemukan dalam permintaan." },
          { status: 400 }
        );
      }

      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          {
            error:
              "Ukuran berkas melebihi batas maksimal 4 MB. Mohon kompres berkas lalu coba kembali.",
          },
          { status: 413 }
        );
      }

      documentName = file.name || "Dokumen_Kontrak";
      const lowerName = documentName.toLowerCase();
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      if (lowerName.endsWith(".docx")) {
        try {
          const result = await mammoth.extractRawText({ buffer });
          extractedPlainText = result.value.trim();
        } catch (docErr) {
          console.error("[LexaNusa /api/analyze] mammoth extract failed:", docErr);
          return NextResponse.json(
            {
              error:
                "Berkas .docx tidak dapat dibaca. Pastikan berkas tidak rusak atau terproteksi kata sandi.",
            },
            { status: 400 }
          );
        }
        if (!extractedPlainText) {
          return NextResponse.json(
            {
              error:
                "Tidak dapat mengekstrak teks dari berkas .docx. Pastikan dokumen tidak kosong atau terproteksi kata sandi.",
            },
            { status: 400 }
          );
        }
      } else if (lowerName.endsWith(".txt")) {
        extractedPlainText = buffer.toString("utf-8").trim();
        if (!extractedPlainText) {
          return NextResponse.json(
            { error: "Berkas .txt kosong." },
            { status: 400 }
          );
        }
      } else if (
        lowerName.endsWith(".pdf") ||
        lowerName.endsWith(".png") ||
        lowerName.endsWith(".jpg") ||
        lowerName.endsWith(".jpeg")
      ) {
        const mimeType = lowerName.endsWith(".pdf")
          ? "application/pdf"
          : lowerName.endsWith(".png")
            ? "image/png"
            : "image/jpeg";
        inlineFilePart = {
          inlineData: {
            data: buffer.toString("base64"),
            mimeType,
          },
        };
      } else {
        return NextResponse.json(
          {
            error:
              "Format berkas tidak didukung. Gunakan format .pdf, .docx, .txt, .png, atau .jpg.",
          },
          { status: 400 }
        );
      }
    } else {
      let body: {
        documentName?: string;
        textContent?: string;
        playbookRules?: PlaybookRule[];
        customCorpus?: StatuteCorpusEntry[];
        institution?: InstitutionType;
        subContext?: string;
        chiefCounselReview?: boolean;
        division?: LegalDivision;
        litigationSubMode?: LitigationSubMode;
      };
      try {
        body = (await request.json()) as typeof body;
      } catch {
        return NextResponse.json(
          { error: "Data permintaan tidak valid. Silakan muat ulang dan coba kembali." },
          { status: 400 }
        );
      }
      documentName = body.documentName?.trim() || "Dokumen_Sampel.txt";
      extractedPlainText = body.textContent?.trim() || "";
      if (body.institution) institution = body.institution;
      if (body.subContext) subContext = body.subContext;
      if (typeof body.chiefCounselReview === "boolean") {
        chiefCounselReview = body.chiefCounselReview;
      }
      if (body.division) division = body.division;
      if (body.litigationSubMode) litigationSubMode = body.litigationSubMode;
      if (Array.isArray(body.playbookRules)) {
        playbookRules = body.playbookRules;
      }
      if (Array.isArray(body.customCorpus)) {
        customCorpus = body.customCorpus;
      }

      if (!extractedPlainText) {
        return NextResponse.json(
          { error: "Teks kontrak tidak boleh kosong." },
          { status: 400 }
        );
      }
    }

    const retrievalQuery = `${documentName} ${institution} ${division} ${litigationSubMode ?? ""} ${extractedPlainText.slice(0, 4000)}`;
    const retrievedStatutes = retrieveRelevantStatutes(
      retrievalQuery,
      customCorpus,
      12
    );

    const systemInstruction = buildAnalyzeSystemPrompt(
      playbookRules,
      retrievedStatutes,
      division,
      litigationSubMode,
      institution,
      subContext,
      chiefCounselReview
    );

    let responseText = "";
    let model = "";

    if (inlineFilePart) {
      const { client } = getGeminiClient();
      if (!client) {
        return NextResponse.json(
          {
            error:
              "Layanan pemindaian dokumen PDF/gambar belum terkonfigurasi sepenuhnya. Silakan hubungi pengelola sistem.",
          },
          { status: 503 }
        );
      }
      const res = await generateContentWithRetry(client, {
        contents: [
          {
            role: "user" as const,
            parts: [
              inlineFilePart,
              {
                text: `Lakukan ekstraksi teks (OCR bila dokumen hasil pindaian), analisis risiko hukum menyeluruh dengan fokus divisi ${division}, audit kepatuhan regulasi RI & Standar Perusahaan, penyusunan temuan redline beserta sitasi terverifikasi, serta bedah 4 perspektif counsel untuk dokumen "${documentName}" ini. Kembalikan JSON valid sesuai skema yang ditentukan.`,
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
      responseText = res.response.text ?? "";
      model = res.model;
    } else {
      const routed = await generateStructuredLegalOutput({
        taskType: "risk_audit",
        systemInstruction,
        userPrompt: `Berikut adalah teks dokumen kontrak "${documentName}" untuk dianalisis dengan fokus divisi ${division} sesuai hukum positif Indonesia, Pustaka Hukum Terverifikasi, dan Standar Perusahaan aktif:\n\n${extractedPlainText}`,
        jsonMode: true,
        preferredTier: "pro",
        temperature: 0.2,
      });
      responseText = routed.text;
      model = routed.modelUsed;
    }

    if (!responseText) {
      return NextResponse.json(
        { error: "AI tidak mengembalikan hasil analisis. Silakan coba lagi." },
        { status: 502 }
      );
    }

    let parsedJson: Record<string, unknown>;
    try {
      parsedJson = parseRescuedJson(responseText) as Record<
        string,
        unknown
      >;
    } catch {
      return NextResponse.json(
        {
          error:
            "Format keluaran tidak dapat diproses sebagai JSON terstruktur. Silakan ulangi pemeriksaan.",
        },
        { status: 502 }
      );
    }

    const analysis = normalizeAnalysis(
      parsedJson,
      extractedPlainText,
      division,
      institution,
      customCorpus
    );

    const citationAuditSummary = runCitationVerificationGate(
      `${analysis.executive_summary.ringkasan_eksekutif} ${analysis.redline_findings.map((f) => `${f.dasar_hukum} ${f.analisis_risiko}`).join(" ")}`,
      customCorpus
    );

    return NextResponse.json({
      documentName,
      institution,
      division,
      litigationSubMode,
      analysis,
      citationAuditSummary,
      rawText: extractedPlainText || analysis.extracted_text || "",
      model,
      analyzedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[LexaNusa /api/analyze] Error:", error);
    const { status, message, retryable } = formatAiRouterError(error);
    return NextResponse.json({ error: message, retryable }, { status });
  }
}
