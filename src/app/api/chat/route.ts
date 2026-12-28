import { NextResponse } from "next/server";
import {
  formatGeminiError,
  generateContentWithRetry,
  getGeminiClient,
} from "@/lib/gemini";
import { buildChatSystemPrompt } from "@/lib/legal-prompts";
import { retrieveRelevantStatutes } from "@/lib/rag-retriever";
import type {
  ChatMessage,
  ContractAnalysisResult,
  PlaybookRule,
  StatuteCorpusEntry,
} from "@/types/legal";

export const runtime = "nodejs";
export const maxDuration = 60;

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
      documentName?: string;
      analysis?: ContractAnalysisResult;
      rawText?: string;
      playbookRules?: PlaybookRule[];
      customCorpus?: StatuteCorpusEntry[];
      history?: ChatMessage[];
      question?: string;
    };

    if (!body.question?.trim()) {
      return NextResponse.json(
        { error: "Pertanyaan tidak boleh kosong." },
        { status: 400 }
      );
    }

    if (!body.analysis) {
      return NextResponse.json(
        {
          error:
            "Belum ada kontrak aktif yang dianalisis. Silakan unggah atau muat kontrak sampel terlebih dahulu.",
        },
        { status: 400 }
      );
    }

    const customCorpus = Array.isArray(body.customCorpus)
      ? body.customCorpus
      : [];
    const retrievedStatutes = retrieveRelevantStatutes(
      `${body.question} ${body.analysis.metadata.jenis_kontrak} ${body.documentName ?? ""}`,
      customCorpus,
      8
    );

    const systemInstruction = buildChatSystemPrompt(
      body.documentName || "Kontrak Aktif",
      body.analysis,
      body.rawText || "",
      Array.isArray(body.playbookRules) ? body.playbookRules : [],
      retrievedStatutes
    );

    const history = Array.isArray(body.history) ? body.history.slice(-10) : [];
    const contents = [
      ...history.map((msg) => ({
        role: msg.role === "assistant" ? ("model" as const) : ("user" as const),
        parts: [{ text: msg.content }],
      })),
      {
        role: "user" as const,
        parts: [{ text: body.question.trim() }],
      },
    ];

    const { response, model } = await generateContentWithRetry(client, {
      contents,
      config: {
        systemInstruction,
        temperature: 0.25,
      },
    });

    const reply = response.text?.trim();
    if (!reply) {
      return NextResponse.json(
        { error: "AI tidak memberikan jawaban. Silakan coba kembali." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      reply,
      model,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const { status, message, retryable } = formatGeminiError(error);
    return NextResponse.json({ error: message, retryable }, { status });
  }
}
