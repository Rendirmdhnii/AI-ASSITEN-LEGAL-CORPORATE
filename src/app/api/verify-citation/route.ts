import { NextResponse } from "next/server";
import {
  formatGeminiError,
  generateContentWithRetry,
  getGeminiClient,
} from "@/lib/gemini";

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
      regulasi?: string;
      context?: string;
    };

    const regulasi = body.regulasi?.trim();
    if (!regulasi) {
      return NextResponse.json(
        { error: "Nama regulasi atau pasal yang akan diverifikasi wajib diisi." },
        { status: 400 }
      );
    }

    // CRITICAL: Do NOT combine responseMimeType: "application/json" with tools: [{ googleSearch: {} }]
    const { response } = await generateContentWithRetry(client, {
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Lakukan verifikasi hukum resmi melalui portal JDIH Indonesia (prioritaskan peraturan.bpk.go.id, jdih.setneg.go.id, jdih.mahkamahagung.go.id, dan peraturan.go.id) terhadap rujukan berikut:

Rujukan: ${regulasi}
${body.context ? `Konteks: ${body.context}` : ""}

Berikan laporan verifikasi singkat, formal, dan terstruktur dalam Bahasa Indonesia (tanpa emoji) mencakup:
1. Status Keberlakuan: apakah peraturan/pasal ini masih berlaku, telah diubah (sebutkan UU perubahannya), atau dicabut.
2. Ringkasan Substansi Resmi: intisari akurat sesuai teks peraturan yang ditemukan.
3. Catatan Praktis untuk Tim Legal: hal penting yang perlu diperhatikan terkait pasal ini.`,
            },
          ],
        },
      ],
      config: {
        tools: [{ googleSearch: {} }],
        temperature: 0.1,
      },
    });

    const report =
      response.text?.trim() ||
      "Tidak ditemukan informasi verifikasi yang cukup dari sumber web resmi.";

    // Extract real clickable URLs directly from Gemini groundingMetadata.groundingChunks
    const candidates = (
      response as unknown as {
        candidates?: Array<{
          groundingMetadata?: {
            groundingChunks?: Array<{
              web?: { uri?: string; title?: string };
            }>;
          };
        }>;
      }
    ).candidates;

    const chunks =
      candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const sourceMap = new Map<string, { title: string; url: string }>();

    for (const chunk of chunks) {
      const url = chunk?.web?.uri?.trim();
      if (!url || !/^https?:\/\//i.test(url)) continue;
      if (!sourceMap.has(url)) {
        sourceMap.set(url, {
          title: chunk?.web?.title?.trim() || url,
          url,
        });
      }
    }

    return NextResponse.json({
      query: regulasi,
      report,
      sources: Array.from(sourceMap.values()),
      verifiedAt: new Date().toISOString(),
    });
  } catch (error) {
    const { status, message, retryable } = formatGeminiError(error);
    return NextResponse.json({ error: message, retryable }, { status });
  }
}
