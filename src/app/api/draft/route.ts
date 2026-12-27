import { NextResponse } from "next/server";
import {
  extractJsonFromText,
  formatGeminiError,
  generateContentWithRetry,
  getGeminiClient,
} from "@/lib/gemini";
import {
  buildCustomDraftSystemPrompt,
  buildCustomDraftUserPrompt,
  buildDraftSystemPrompt,
  buildDraftUserPrompt,
  buildReviseDraftSystemPrompt,
  buildStudioDraftSystemPrompt,
  buildStudioDraftUserPrompt,
} from "@/lib/legal-prompts";
import { retrieveRelevantStatutes } from "@/lib/rag-retriever";
import type {
  DraftContractInput,
  InstitutionType,
  PlaybookRule,
  StatuteCorpusEntry,
  StudioDraftPayload,
} from "@/types/legal";

export const maxDuration = 60;

function extractPlaceholders(text: string): string[] {
  const matches = text.match(/\[[^\[\]\n]{2,60}\]/g) ?? [];
  const cleaned = matches
    .map((m) => m.slice(1, -1).trim())
    .filter((m) => m.length >= 2 && !/^_+$/.test(m));
  return Array.from(new Set(cleaned)).slice(0, 14);
}

export async function POST(request: Request) {
  const { client, error: keyError } = getGeminiClient();
  if (!client) {
    return NextResponse.json(
      { error: keyError ?? "GEMINI_API_KEY tidak tersedia." },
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

    // MODE 1: Quick Custom Free-Text Prompt
    if (body.mode === "custom") {
      const promptText = body.customPrompt?.trim();
      if (!promptText) {
        return NextResponse.json(
          { error: "Mohon tulis instruksi dokumen yang ingin disusun." },
          { status: 400 }
        );
      }

      const retrievedStatutes = retrieveRelevantStatutes(
        `${institution} ${body.documentTypeHint ?? ""} ${promptText}`,
        customCorpus,
        12
      );

      const clcNote =
        institution === "perusahaan" && body.chiefCounselReview
          ? "\n- Supervisi Pimpinan (Chief Legal Counsel): Terapkan standar perlindungan eksekutif Direksi."
          : "";
      const subContextNote = body.subContext
        ? `\n- Konteks Bidang: ${body.subContext}`
        : "";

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
                  clcNote,
              },
            ],
          },
        ],
        config: {
          systemInstruction: buildCustomDraftSystemPrompt(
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
          { error: "AI tidak mengembalikan draf dokumen. Silakan coba lagi." },
          { status: 502 }
        );
      }

      let documentTitle = body.documentTypeHint || "Draf Dokumen Hukum";
      let draftText = rawText;
      let missingFields: string[] = [];

      try {
        const parsed = JSON.parse(extractJsonFromText(rawText)) as {
          documentTitle?: string;
          draftText?: string;
          missingFields?: string[];
        };
        if (parsed.documentTitle?.trim()) {
          documentTitle = parsed.documentTitle.trim();
        }
        if (parsed.draftText?.trim()) {
          draftText = parsed.draftText.trim();
        }
        if (Array.isArray(parsed.missingFields)) {
          missingFields = parsed.missingFields
            .map((f) => String(f).trim())
            .filter(Boolean);
        }
      } catch {
        // Fallback if model returned plain text
      }

      if (missingFields.length === 0) {
        missingFields = extractPlaceholders(draftText);
      }

      return NextResponse.json({
        documentTitle,
        draftText,
        missingFields,
        model,
        generatedAt: new Date().toISOString(),
      });
    }

    // MODE 2: Inline Revision on Existing Draft
    if (body.mode === "revise") {
      const currentDraft = body.currentDraft?.trim();
      const revisionInstruction = body.revisionInstruction?.trim();
      if (!currentDraft || !revisionInstruction) {
        return NextResponse.json(
          {
            error:
              "Draf saat ini dan instruksi revisi tidak boleh kosong.",
          },
          { status: 400 }
        );
      }

      const retrievedStatutes = retrieveRelevantStatutes(
        `${institution} ${body.documentTitle ?? ""} ${revisionInstruction} ${currentDraft.slice(0, 2000)}`,
        customCorpus,
        10
      );

      const { response, model } = await generateContentWithRetry(client, {
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `NASKAH DRAF SAAT INI (${body.documentTitle || "Dokumen Hukum"}):\n\n${currentDraft}\n\nINSTRUKSI REVISI PENGGUNA:\n${revisionInstruction}\n\nTerapkan revisi tersebut secara lengkap dan konsisten pada seluruh naskah.`,
              },
            ],
          },
        ],
        config: {
          systemInstruction: buildReviseDraftSystemPrompt(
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
          { error: "AI tidak mengembalikan hasil revisi. Silakan coba lagi." },
          { status: 502 }
        );
      }

      let draftText = rawText;
      let missingFields: string[] = [];
      try {
        const parsed = JSON.parse(extractJsonFromText(rawText)) as {
          draftText?: string;
          missingFields?: string[];
        };
        if (parsed.draftText?.trim()) draftText = parsed.draftText.trim();
        if (Array.isArray(parsed.missingFields)) {
          missingFields = parsed.missingFields
            .map((f) => String(f).trim())
            .filter(Boolean);
        }
      } catch {
        // Fallback plain text
      }

      if (missingFields.length === 0) {
        missingFields = extractPlaceholders(draftText);
      }

      return NextResponse.json({
        draftText,
        missingFields,
        model,
        generatedAt: new Date().toISOString(),
      });
    }

    // MODE 3: Structured Catalog Form (or legacy DraftContractInput)
    let systemInstruction: string;
    let userPrompt: string;

    if (body.studioPayload) {
      const sp = body.studioPayload;
      if (!sp.documentName?.trim()) {
        return NextResponse.json(
          { error: "Jenis dokumen yang akan disusun belum dipilih." },
          { status: 400 }
        );
      }

      const queryText = `${sp.institution} ${sp.category} ${sp.documentName} ${Object.values(sp.fields).join(" ")}`;
      const retrievedStatutes = retrieveRelevantStatutes(
        queryText,
        customCorpus,
        12
      );
      systemInstruction = buildStudioDraftSystemPrompt(
        playbookRules,
        retrievedStatutes,
        sp
      );
      userPrompt = buildStudioDraftUserPrompt(sp);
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
              "Mohon lengkapi minimal Nama Pihak Pertama, Nama Pihak Kedua, dan Objek Perjanjian.",
          },
          { status: 400 }
        );
      }
      const retrievedStatutes = retrieveRelevantStatutes(
        `${input.templateType} ${input.objekPerjanjian} ${input.catatanTambahan}`,
        customCorpus,
        10
      );
      systemInstruction = buildDraftSystemPrompt(
        playbookRules,
        retrievedStatutes
      );
      userPrompt = buildDraftUserPrompt(input);
    } else {
      return NextResponse.json(
        { error: "Parameter penyusunan berkas tidak ditemukan." },
        { status: 400 }
      );
    }

    const { response, model } = await generateContentWithRetry(client, {
      contents: [
        {
          role: "user",
          parts: [{ text: userPrompt }],
        },
      ],
      config: {
        systemInstruction,
        temperature: 0.25,
      },
    });

    const draftText = response.text?.trim();
    if (!draftText) {
      return NextResponse.json(
        { error: "AI tidak mengembalikan draf dokumen. Silakan coba kembali." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      draftText,
      missingFields: extractPlaceholders(draftText),
      model,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    const { status, message, retryable } = formatGeminiError(error);
    return NextResponse.json({ error: message, retryable }, { status });
  }
}
