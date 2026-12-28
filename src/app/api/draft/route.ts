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
  getNaskahAkademikPartPrompt,
  isNaskahAkademikPrompt,
  resolveSafeFallbackTitle,
  type NaskahAkademikPart,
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

// Vercel Edge Runtime: zero cold start, instant SSE flush (<50ms), zero 10s Hobby 504 timeout!
export const runtime = "edge";

function inferCategory(
  institution: InstitutionType,
  hint?: string,
  formSchemaType?: string
): DocumentCategoryAST {
  const h = (hint ?? "").toLowerCase();
  if (isNaskahAkademikPrompt(h)) {
    return "naskah_akademik";
  }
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
    rawMarkdown: markdown,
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
      sectionPart?: NaskahAkademikPart;
      previousSummary?: string;
      resolvedTitle?: string;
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
    let maxTokens = 6_000;
    let taskType:
      | "final_contract"
      | "legal_opinion"
      | "litigation_draft"
      | "clause_revision" = "final_contract";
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
      fallbackTitle =
        body.resolvedTitle?.trim() ||
        resolveSafeFallbackTitle(body.documentTypeHint, promptText);
      const family = detectBlueprintFamily(institution, fallbackCategory, hint);
      maxTokens = body.sectionPart
        ? 5_000
        : family === "formal_letter" || family === "memo_internal"
          ? 3_600
          : 6_000;
      taskType =
        fallbackCategory === "litigation"
          ? "litigation_draft"
          : fallbackCategory === "memo"
            ? "legal_opinion"
            : "final_contract";

      if (body.sectionPart) {
        const compactStatutes = retrievedStatutes
          .slice(0, 8)
          .map((s) => `- ${s.regulasi} (${s.pasal}): ${s.judul}`)
          .join("\n");
        systemInstruction = `${getNaskahAkademikPartPrompt(
          body.sectionPart,
          fallbackTitle,
          body.previousSummary
        )}${compactStatutes ? `\n\nPUSTAKA HUKUM TERVERIFIKASI:\n${compactStatutes}` : ""}`;
        userPrompt = `Topik / Permintaan Pengguna:\n${promptText}${subContextNote}\n\nTulis bagian ${body.sectionPart} secara mendalam, ilmiah, dan lengkap sesuai standar BPHN.`;
      } else {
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
            fallbackTitle,
            body.negotiationPosture || "Seimbang"
          ) + subContextNote;
      }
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
      maxTokens = 6_000;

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
      maxTokens =
        family === "formal_letter" || family === "memo_internal"
          ? 3_600
          : 6_000;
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
      maxTokens = 6_000;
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

    // TRUE INSTANT-FLUSH SSE PATH (<50ms TTFB — Eliminates Vercel 504 Forever!)
    if (useStream) {
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          let closed = false;
          const safeEnqueue = (raw: string) => {
            if (closed) return;
            try {
              controller.enqueue(encoder.encode(raw));
            } catch {
              closed = true;
            }
          };
          const sendData = (payload: Record<string, unknown>) => {
            safeEnqueue(`data: ${JSON.stringify(payload)}\n\n`);
          };

          // 1. Immediate <50ms flush BEFORE awaiting any upstream LLM!
          sendData({
            type: "status",
            text:
              body.mode === "revise"
                ? "Menerapkan revisi pada naskah dokumen..."
                : "Menyusun kerangka & dasar hukum...",
          });

          // 2. Heartbeat ping every 3000ms while waiting for first upstream token
          let receivedFirstToken = false;
          const pingTimer = setInterval(() => {
            if (!receivedFirstToken && !closed) {
              safeEnqueue(`: ping\n\n`);
            }
          }, 3_000);

          try {
            const res = await streamStructuredLegalOutput({
              taskType,
              systemInstruction,
              userPrompt,
              preferredTier,
              maxTokens,
              temperature: 0.25,
              onToken: (chunk) => {
                if (!receivedFirstToken) {
                  receivedFirstToken = true;
                  clearInterval(pingTimer);
                  sendData({
                    type: "status",
                    text: "Menulis naskah dokumen...",
                  });
                }
                sendData({ type: "delta", text: chunk });
              },
            });

            const finalized = finalizeDraftFromMarkdown(
              res.text,
              fallbackCategory,
              fallbackTitle,
              customCorpus,
              preserveStylePreset
            );

            sendData({
              type: "done",
              ...finalized,
              citationAudit: finalized.citationAuditSummary,
              model: res.modelUsed,
              ttftMs: res.ttftMs,
              elapsedMs: res.elapsedMs,
              generatedAt: new Date().toISOString(),
            });
          } catch (err) {
            console.error("[draft-stream] Error:", err);
            const formatted = formatAiRouterError(err);
            sendData({
              type: "error",
              message: formatted.message,
              retryable: formatted.retryable,
            });
          } finally {
            clearInterval(pingTimer);
            if (!closed) {
              closed = true;
              try {
                controller.close();
              } catch {
                // already closed
              }
            }
          }
        },
      });

      return new Response(stream, {
        status: 200,
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          "X-Accel-Buffering": "no",
        },
      });
    }

    // NON-STREAMING JSON PATH (Backward Compatible)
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
