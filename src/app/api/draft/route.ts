import { NextResponse } from "next/server";
import {
  formatAiRouterError,
  generateStructuredLegalOutput,
  hasAnyAiProviderConfigured,
  streamStructuredLegalOutput,
  type AiPreferredTier,
} from "@/lib/ai-router";
import { runCitationVerificationGate } from "@/lib/citation-gate";
import {
  detectBlueprintFamily,
  recommendedMaxTokensForFamily,
} from "@/lib/document-blueprints";
import { documentASTToPlainText } from "@/lib/document-normalizer";
import {
  buildMarkdownDraftSystemPrompt,
  buildMarkdownReviseSystemPrompt,
} from "@/lib/drafting-templates";
import { selectGoldenSample } from "@/lib/golden-samples";
import {
  buildCustomDraftUserPrompt,
  buildDraftUserPrompt,
  buildStudioDraftUserPrompt,
} from "@/lib/legal-prompts";
import { parseLegalMarkdownToAST } from "@/lib/markdown-to-ast";
import { retrieveRelevantStatutes } from "@/lib/rag-retriever";
import type { DocumentCategoryAST, LegalDocumentAST } from "@/types/document-ast";
import type {
  DraftContractInput,
  InstitutionType,
  PlaybookRule,
  StatuteCorpusEntry,
  StudioDraftPayload,
} from "@/types/legal";

export const runtime = "nodejs";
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
    h.includes("somasi") ||
    h.includes("teguran") ||
    h.includes("cover note") ||
    h.includes("surat kuasa") ||
    h.includes("surat pengantar")
  ) {
    return "letter";
  }
  if (
    formSchemaType === "litigation" ||
    h.includes("gugatan") ||
    h.includes("jawaban") ||
    h.includes("replik") ||
    h.includes("duplik") ||
    h.includes("pleidoi") ||
    h.includes("eksepsi") ||
    h.includes("memori")
  ) {
    return "litigation";
  }
  if (h.includes("memo") || h.includes("opinion") || h.includes("pendapat")) {
    return "memo";
  }
  if (institution === "lbh") return "lbh";
  return "contract";
}

function finalizeDraftFromMarkdown(
  markdown: string,
  fallbackCategory: DocumentCategoryAST,
  fallbackTitle: string,
  customCorpus: StatuteCorpusEntry[],
  preserveStylePreset?: LegalDocumentAST["stylePreset"]
) {
  const ast = parseLegalMarkdownToAST(markdown, {
    fallbackTitle,
    category: fallbackCategory,
    stylePreset: preserveStylePreset,
  });
  const draftText = documentASTToPlainText(ast);
  const citationAuditSummary = runCitationVerificationGate(
    draftText,
    customCorpus
  );
  if (citationAuditSummary.items.length > 0) {
    ast.citationSummary = citationAuditSummary.items.map((it) => ({
      regulasi: it.regulasi,
      status_verifikasi: it.status_verifikasi,
      status_berlaku: it.status_berlaku,
      url_resmi: it.url_resmi,
    }));
  }
  return {
    ast,
    documentTitle: ast.title,
    draftText,
    missingFields: ast.missingPlaceholders,
    citationAuditSummary,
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
    const wantsStream = (request.headers.get("accept") ?? "").includes(
      "text/event-stream"
    );

    const body = (await request.json()) as {
      mode?: "custom" | "structured" | "revise";
      stream?: boolean;
      preferredTier?: AiPreferredTier;
      customPrompt?: string;
      documentTypeHint?: string;
      negotiationPosture?: string;
      institution?: InstitutionType;
      currentDraft?: string;
      currentAst?: LegalDocumentAST;
      revisionInstruction?: string;
      documentTitle?: string;
      subContext?: string;
      studioPayload?: StudioDraftPayload;
      input?: DraftContractInput;
      playbookRules?: PlaybookRule[];
      customCorpus?: StatuteCorpusEntry[];
    };

    const useStream = wantsStream || Boolean(body.stream);
    const playbookRules = Array.isArray(body.playbookRules)
      ? body.playbookRules
      : [];
    const customCorpus = Array.isArray(body.customCorpus)
      ? body.customCorpus
      : [];
    const institution: InstitutionType = body.institution || "perusahaan";
    const preferredTier: AiPreferredTier = body.preferredTier ?? "pro";
    const subContextNote = body.subContext
      ? `\n- Konteks Bidang: ${body.subContext}`
      : "";

    let systemInstruction = "";
    let userPrompt = "";
    let fallbackCategory: DocumentCategoryAST = "contract";
    let fallbackTitle = "DOKUMEN HUKUM";
    let maxTokens = 4_500;
    let taskType: "final_contract" | "legal_opinion" | "litigation_draft" | "clause_revision" =
      "final_contract";
    let preserveStylePreset: LegalDocumentAST["stylePreset"] | undefined;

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

      const hint = `${body.documentTypeHint ?? ""} ${promptText}`;
      const retrievedStatutes = retrieveRelevantStatutes(
        `${institution} ${hint}`,
        customCorpus,
        8
      );
      fallbackCategory = inferCategory(institution, hint);
      fallbackTitle = body.documentTypeHint || "DOKUMEN HUKUM";
      const family = detectBlueprintFamily(institution, fallbackCategory, hint);
      maxTokens = recommendedMaxTokensForFamily(family);
      taskType =
        fallbackCategory === "litigation"
          ? "litigation_draft"
          : fallbackCategory === "memo"
            ? "legal_opinion"
            : "final_contract";

      const golden = selectGoldenSample(hint);
      systemInstruction =
        buildMarkdownDraftSystemPrompt(
          playbookRules,
          retrievedStatutes,
          institution,
          fallbackCategory,
          hint
        ) + (golden ? `\n\n${golden.guidanceExcerpt}` : "");

      userPrompt =
        buildCustomDraftUserPrompt(
          promptText,
          body.documentTypeHint || "Deteksi Otomatis dari Perintah",
          body.negotiationPosture || "Seimbang"
        ) + subContextNote;
    } else if (body.mode === "revise") {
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

      const titleHint =
        body.currentAst?.title || body.documentTitle || "DOKUMEN HUKUM";
      const retrievedStatutes = retrieveRelevantStatutes(
        `${institution} ${titleHint} ${revisionInstruction}`,
        customCorpus,
        8
      );
      fallbackCategory =
        body.currentAst?.category ?? inferCategory(institution, titleHint);
      fallbackTitle = titleHint;
      preserveStylePreset = body.currentAst?.stylePreset;
      taskType = "clause_revision";
      maxTokens = 4_500;

      systemInstruction = buildMarkdownReviseSystemPrompt(
        playbookRules,
        retrievedStatutes,
        institution,
        fallbackCategory,
        titleHint
      );
      userPrompt = `DOKUMEN SAAT INI (${titleHint}):\n\n${currentDraft}\n\nINSTRUKSI REVISI PENGGUNA:\n${revisionInstruction}`;
    } else if (body.studioPayload) {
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
      const retrievedStatutes = retrieveRelevantStatutes(
        queryText,
        customCorpus,
        8
      );
      fallbackCategory = inferCategory(
        sp.institution,
        sp.documentName,
        sp.formSchemaType
      );
      fallbackTitle = sp.documentName.toUpperCase();
      const family = detectBlueprintFamily(
        sp.institution,
        fallbackCategory,
        `${sp.documentName} ${sp.category}`
      );
      maxTokens = recommendedMaxTokensForFamily(family);
      taskType =
        fallbackCategory === "litigation"
          ? "litigation_draft"
          : fallbackCategory === "memo"
            ? "legal_opinion"
            : "final_contract";

      const golden = selectGoldenSample(`${sp.documentName} ${sp.category}`);
      systemInstruction =
        buildMarkdownDraftSystemPrompt(
          playbookRules,
          retrievedStatutes,
          sp.institution,
          fallbackCategory,
          `${sp.documentName} ${sp.category}`
        ) + (golden ? `\n\n${golden.guidanceExcerpt}` : "");
      userPrompt = buildStudioDraftUserPrompt(sp) + subContextNote;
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
      const retrievedStatutes = retrieveRelevantStatutes(
        `${input.templateType} ${input.objekPerjanjian}`,
        customCorpus,
        8
      );
      fallbackCategory = "contract";
      fallbackTitle = input.templateType;
      maxTokens = 4_500;
      systemInstruction = buildMarkdownDraftSystemPrompt(
        playbookRules,
        retrievedStatutes,
        institution,
        "contract",
        input.templateType
      );
      userPrompt = buildDraftUserPrompt(input);
    } else {
      return NextResponse.json(
        {
          error: "Parameter penyusunan berkas tidak ditemukan.",
          retryable: false,
        },
        { status: 400 }
      );
    }

    // STREAMING SSE PATH (Real-Time Word-by-Word!)
    if (useStream) {
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          const sendEvent = (event: string, data: unknown) => {
            controller.enqueue(
              encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
            );
          };

          try {
            const res = await streamStructuredLegalOutput({
              taskType,
              systemInstruction,
              userPrompt,
              preferredTier,
              maxTokens,
              temperature: 0.25,
              onToken: (chunk) => {
                sendEvent("token", { chunk });
              },
            });

            const finalized = finalizeDraftFromMarkdown(
              res.text,
              fallbackCategory,
              fallbackTitle,
              customCorpus,
              preserveStylePreset
            );

            sendEvent("done", {
              ...finalized,
              model: res.modelUsed,
              ttftMs: res.ttftMs,
              elapsedMs: res.elapsedMs,
              generatedAt: new Date().toISOString(),
            });
          } catch (err) {
            console.error("[LexaNusa /api/draft stream] Error:", err);
            const formatted = formatAiRouterError(err);
            sendEvent("error", {
              error: formatted.message,
              retryable: formatted.retryable,
            });
          } finally {
            controller.close();
          }
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
        },
      });
    }

    // NON-STREAMING JSON PATH (100% Backward Compatible, Single-Pass Markdown->AST!)
    const routed = await generateStructuredLegalOutput({
      taskType,
      systemInstruction,
      userPrompt,
      jsonMode: false,
      preferredTier,
      maxTokens,
      temperature: 0.25,
    });

    const finalized = finalizeDraftFromMarkdown(
      routed.text,
      fallbackCategory,
      fallbackTitle,
      customCorpus,
      preserveStylePreset
    );

    return NextResponse.json({
      ...finalized,
      model: routed.modelUsed,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[LexaNusa /api/draft] Error:", err);
    const formatted = formatAiRouterError(err);
    return NextResponse.json(
      { error: formatted.message, retryable: formatted.retryable },
      { status: formatted.status }
    );
  }
}
