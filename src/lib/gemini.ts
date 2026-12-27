import { GoogleGenAI } from "@google/genai";

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

export function getGeminiModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured && configured.length > 0
    ? configured
    : DEFAULT_GEMINI_MODEL;
}

export function getGeminiClient(): {
  client: GoogleGenAI | null;
  error?: string;
} {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return {
      client: null,
      error:
        "Konfigurasi GEMINI_API_KEY belum tersedia di server. Silakan tambahkan GEMINI_API_KEY pada berkas .env.local (lokal) atau Environment Variables di dashboard Vercel.",
    };
  }

  return {
    client: new GoogleGenAI({ apiKey }),
  };
}

export function parseGeminiError(error: unknown): {
  status: number;
  message: string;
} {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "Terjadi kesalahan yang tidak diketahui saat menghubungi layanan AI.";

  const lower = raw.toLowerCase();

  if (
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("invalid api key") ||
    lower.includes("401") ||
    lower.includes("403")
  ) {
    return {
      status: 401,
      message:
        "GEMINI_API_KEY tidak valid atau tidak memiliki izin akses. Periksa kembali kunci API Anda di Google AI Studio.",
    };
  }

  if (
    lower.includes("429") ||
    lower.includes("quota") ||
    lower.includes("rate limit") ||
    lower.includes("resource_exhausted")
  ) {
    return {
      status: 429,
      message:
        "Batas kuota atau laju permintaan Gemini API tercapai sementara. Silakan tunggu beberapa saat lalu coba kembali.",
    };
  }

  if (lower.includes("model") && lower.includes("not found")) {
    return {
      status: 400,
      message: `Model Gemini "${getGeminiModel()}" tidak ditemukan. Pastikan GEMINI_MODEL disetel ke model yang valid seperti gemini-3.5-flash-lite.`,
    };
  }

  return {
    status: 500,
    message: `Gagal memproses permintaan AI: ${raw}`,
  };
}

export function extractJsonFromText(rawText: string): string {
  const trimmed = rawText.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  return trimmed;
}
