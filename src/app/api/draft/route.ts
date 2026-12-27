import { NextResponse } from "next/server";
import {
  documentASTToPlainText,
  normalizeDocumentAST,
  plainTextToDocumentAST,
} from "@/lib/document-normalizer";
import {
  buildAstDraftSystemPrompt,
  buildAstReviseSystemPrompt,
} from "@/lib/drafting-templates";
import {
  extractJsonFromText,
  formatGeminiError,
  generateContentWithRetry,
  getGeminiClient,
} from "@/lib/gemini";
import {
  buildCustomDraftUserPrompt,
  buildDraftUserPrompt,
  buildStudioDraftUserPrompt,
} from "@/lib/legal-prompts";
import { retrieveRelevantStatutes } from "@/lib/rag-retriever";
import type { DocumentCategoryAST, LegalDocumentAST } from "@/types/document-ast";
import type {
  DraftContractInput,
  InstitutionType,
  PlaybookRule,
  StatuteCorpusEntry,
  StudioDraftPayload,
} from "@/types/legal";

export const maxDuration = 60;

function inferCategory(
  institution: InstitutionType,
  hint?: string,
  formSchemaType?: string
): DocumentCategoryAST {
  const h = (hint ?? "").toLowerCase();
  if (formSchemaType === "government_reg" || institution === "pemerintahan") {
    if (h.includes("gugatan") || h.includes("ptun") || h.includes("kuasa")) {
      return "litigation";
    }
    return "government";
  }
  if (formSchemaType === "audit" || institution === "audit") return "audit";
  if (
    formSchemaType === "litigation" ||
    h.includes("gugatan") ||
    h.includes("jawaban") ||
    h.includes("replik") ||
    h.includes("duplik") ||
    h.includes("pleidoi") ||
    h.includes("eksepsi") ||
    h.includes("somasi") ||
    h.includes("memori") ||
    h.includes("kuasa khusus")
  ) {
    return "litigation";
  }
  if (h.includes("memo") || h.includes("opinion") || h.includes("pendapat")) {
    return "memo";
  }
  if (institution === "lbh") return "lbh";
  return "contract";
}

function parseAstOrFallback(
  rawText: string,
  fallbackCategory: DocumentCategoryAST,
  fallbackTitle: string
): LegalDocumentAST {
  try {
    const parsed = JSON.parse(extractJsonFromText(rawText)) as Record<
      string,
      unknown
    >;
    if (Array.isArray(parsed.blocks) && parsed.blocks.length > 0) {
      return normalizeDocumentAST(parsed, fallbackCategory, fallbackTitle);
    }
    if (typeof parsed.draftText === "string" && parsed.draftText.trim()) {
      return plainTextToDocumentAST(parsed.draftText, {
        title: String(parsed.documentTitle || fallbackTitle),
        category: fallbackCategory,
      });
    }
  } catch {
    // Fallback to plain text parser
  }
  return plainTextToDocumentAST(rawText, {
    title: fallbackTitle,
    category: fallbackCategory,
  });
}

export async function POST(request: Request) {
  const { client, error: keyError } = getGeminiClient();
  if (!client) {
    return NextResponse.json(
      {
        error:
          keyError ??
          "Layanan analisis belum terkonfigurasi sepenuhnya. Silakan hubungi pengelola sistem.",
        retryable: false,
      },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      mode?: "custom" | "structured" | "revise";
      // custom mode
      customPrompt?: string;
      documentTypeHint?: string;
      negotiationPosture?: string;
      institution?: InstitutionType;
      // revise mode
      currentDraft?: string;
      currentAst?: LegalDocumentAST;
      revisionInstruction?: string;
      documentTitle?: string;
      subContext?: string;
      chiefCounselReview?: boolean;
      // structured mode
      studioPayload?: StudioDraftPayload;
      input?: DraftContractInput;
      playbookRules?: PlaybookRule[];
      customCorpus?: StatuteCorpusEntry[];
    };

    const playbookRules = Array.isArray(body.playbookRules)
      ? body.playbookRules
      : [];
    const customCorpus = Array.isArray(body.customCorpus)
      ? body.customCorpus
      : [];
    const institution: InstitutionType = body.institution || "perusahaan";

    const clcNote =
      institution === "perusahaan" && body.chiefCounselReview
        ? "\n- Supervisi Pimpinan (Chief Legal Counsel): Terapkan standar perlindungan eksekutif Direksi."
        : "";
    const subContextNote = body.subContext
      ? `\n- Konteks Bidang: ${body.subContext}`
      : "";

    // =====================================================================
    // MODE 1: Quick Custom Free-Text Prompt -> Full Law-Firm LegalDocumentAST
    // =====================================================================
    if (body.mode === "custom") {
      const promptText = body.customPrompt?.trim();
      if (!promptText) {
        return NextResponse.json(
          {
            error: "Mohon tulis instruksi dokumen yang ingin disusun.",
            retryable: false,
          },
          { status: 400 }
        );
      }

      const retrievedStatutes = retrieveRelevantStatutes(
        `${institution} ${body.documentTypeHint ?? ""} ${promptText}`,
        customCorpus,
        12
      );

      const fallbackCategory = inferCategory(
        institution,
        `${body.documentTypeHint ?? ""} ${promptText}`
      );

      const { response, model } = await generateContentWithRetry(client, {
        contents: [
          {
            role: "user",
            parts: [
              {
                text:
                  buildCustomDraftUserPrompt(
                    promptText,
                    body.documentTypeHint || "Deteksi Otomatis dari Perintah",
                    body.negotiationPosture || "Seimbang"
                  ) +
                  subContextNote +
                  clcNote +
                  "\n\nHasilkan JSON LegalDocumentAST yang LENGKAP, substantif, berstandar firma hukum senior Indonesia, dan bebas Markdown.",
              },
            ],
          },
        ],
        config: {
          systemInstruction: buildAstDraftSystemPrompt(
            playbookRules,
            retrievedStatutes,
            institution
          ),
          responseMimeType: "application/json",
          temperature: 0.25,
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        return NextResponse.json(
          {
            error: "AI tidak mengembalikan draf dokumen. Silakan coba lagi.",
            retryable: true,
          },
          { status: 502 }
        );
      }

      const ast = parseAstOrFallback(
        rawText,
        fallbackCategory,
        body.documentTypeHint || "DOKUMEN HUKUM"
      );
      const draftText = documentASTToPlainText(ast);

      return NextResponse.json({
        ast,
        documentTitle: ast.title,
        draftText,
        missingFields: ast.missingPlaceholders,
        model,
        generatedAt: new Date().toISOString(),
      });
    }

    // =====================================================================
    // MODE 2: Inline Revision on Existing Draft / AST
    // =====================================================================
    if (body.mode === "revise") {
      const currentDraft =
        body.currentDraft?.trim() ||
        (body.currentAst ? documentASTToPlainText(body.currentAst) : "");
      const revisionInstruction = body.revisionInstruction?.trim();

      if (!currentDraft || !revisionInstruction) {
        return NextResponse.json(
          {
            error: "Draf saat ini dan instruksi revisi tidak boleh kosong.",
            retryable: false,
          },
          { status: 400 }
        );
      }

      const retrievedStatutes = retrieveRelevantStatutes(
        `${institution} ${body.documentTitle ?? ""} ${revisionInstruction} ${currentDraft.slice(0, 2000)}`,
        customCorpus,
        10
      );

      const fallbackCategory =
        body.currentAst?.category ??
        inferCategory(institution, body.documentTitle);

      const { response, model } = await generateContentWithRetry(client, {
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `DOKUMEN SAAT INI (${body.documentTitle || body.currentAst?.title || "Dokumen Hukum"}):\n\n${currentDraft}\n\nINSTRUKSI REVISI PENGGUNA:\n${revisionInstruction}\n\nTerapkan revisi secara menyeluruh dan konsisten, lalu kembalikan seluruh dokumen dalam format JSON LegalDocumentAST yang valid dan bebas Markdown.`,
              },
            ],
          },
        ],
        config: {
          systemInstruction: buildAstReviseSystemPrompt(
            playbookRules,
            retrievedStatutes,
            institution
          ),
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        return NextResponse.json(
          {
            error: "AI tidak mengembalikan hasil revisi. Silakan coba lagi.",
            retryable: true,
          },
          { status: 502 }
        );
      }

      const ast = parseAstOrFallback(
        rawText,
        fallbackCategory,
        body.currentAst?.title || body.documentTitle || "DOKUMEN HUKUM"
      );
      if (body.currentAst?.stylePreset) {
        ast.stylePreset = body.currentAst.stylePreset;
      }
      const draftText = documentASTToPlainText(ast);

      return NextResponse.json({
        ast,
        documentTitle: ast.title,
        draftText,
        missingFields: ast.missingPlaceholders,
        model,
        generatedAt: new Date().toISOString(),
      });
    }

    // =====================================================================
    // MODE 3: Structured Catalog Form (or legacy DraftContractInput)
    // =====================================================================
    let userPrompt: string;
    let fallbackCategory: DocumentCategoryAST = "contract";
    let fallbackTitle = "DOKUMEN HUKUM";
    let retrievedStatutes: StatuteCorpusEntry[];

    if (body.studioPayload) {
      const sp = body.studioPayload;
      if (!sp.documentName?.trim()) {
        return NextResponse.json(
          {
            error: "Jenis dokumen yang akan disusun belum dipilih.",
            retryable: false,
          },
          { status: 400 }
        );
      }
      const queryText = `${sp.institution} ${sp.category} ${sp.documentName} ${Object.values(sp.fields).join(" ")}`;
      retrievedStatutes = retrieveRelevantStatutes(queryText, customCorpus, 12);
      fallbackCategory = inferCategory(
        sp.institution,
        sp.documentName,
        sp.formSchemaType
      );
      fallbackTitle = sp.documentName.toUpperCase();
      userPrompt =
        buildStudioDraftUserPrompt(sp) +
        subContextNote +
        clcNote +
        "\n\nHasilkan JSON LegalDocumentAST yang LENGKAP, substantif, berstandar firma hukum senior Indonesia, dan bebas Markdown.";
    } else if (body.input) {
      const input = body.input;
      if (
        !input.pihakPertama?.trim() ||
        !input.pihakKedua?.trim() ||
        !input.objekPerjanjian?.trim()
      ) {
        return NextResponse.json(
          {
            error:
              "Mohon lengkapi minimal Pihak Pertama, Pihak Kedua, dan Objek Perjanjian.",
            retryable: false,
          },
          { status: 400 }
        );
      }
      const queryText = `${input.templateType} ${input.objekPerjanjian} ${input.catatanTambahan} ${input.domisiliHukum}`;
      retrievedStatutes = retrieveRelevantStatutes(queryText, customCorpus, 10);
      fallbackCategory = "contract";
      fallbackTitle = input.templateType;
      userPrompt =
        buildDraftUserPrompt(input) +
        "\n\nHasilkan JSON LegalDocumentAST yang LENGKAP, substantif, dan bebas Markdown.";
    } else {
      return NextResponse.json(
        { error: "Parameter penyusunan berkas tidak ditemukan.", retryable: false },
        { status: 400 }
      );
    }

    const { response, model } = await generateContentWithRetry(client, {
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      config: {
        systemInstruction: buildAstDraftSystemPrompt(
          playbookRules,
          retrievedStatutes,
          body.studioPayload?.institution ?? institution
        ),
        responseMimeType: "application/json",
        temperature: 0.25,
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      return NextResponse.json(
        {
          error: "AI tidak mengembalikan teks berkas. Silakan coba kembali.",
          retryable: true,
        },
        { status: 502 }
      );
    }

    const ast = parseAstOrFallback(rawText, fallbackCategory, fallbackTitle);
    const draftText = documentASTToPlainText(ast);

    return NextResponse.json({
      ast,
      documentTitle: ast.title,
      draftText,
      missingFields: ast.missingPlaceholders,
      model,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[LexaNusa /api/draft] Error:", err);
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message, retryable: formatted.retryable },
      { status: formatted.status }
    );
  }
}
