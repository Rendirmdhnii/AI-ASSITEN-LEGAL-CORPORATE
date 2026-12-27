import { GoogleGenAI } from "@google/genai";

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

export function getGeminiModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured && configured.length > 0
    ? configured
    : DEFAULT_GEMINI_MODEL;
}

export function getCandidateModels(): string[] {
  const primary = getGeminiModel();
  const fallbackRaw = process.env.GEMINI_FALLBACK_MODELS ?? "";
  const fallbacks = fallbackRaw
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);

  return Array.from(new Set([primary, ...fallbacks]));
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
        "Konfigurasi API key belum tersedia di server. Silakan tambahkan GEMINI_API_KEY pada pengaturan lingkungan server.",
    };
  }

  return {
    client: new GoogleGenAI({ apiKey }),
  };
}

function extractErrorText(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  try {
    return JSON.stringify(error);
  } catch {
    return "";
  }
}

function extractNumericCode(error: unknown, rawText: string): number | null {
  if (error && typeof error === "object") {
    const obj = error as Record<string, unknown>;
    if (typeof obj.status === "number") return obj.status;
    if (typeof obj.code === "number") return obj.code;
    if (obj.error && typeof obj.error === "object") {
      const inner = obj.error as Record<string, unknown>;
      if (typeof inner.code === "number") return inner.code;
    }
  }
  const match = rawText.match(/\b(401|403|404|429|500|502|503|504)\b/);
  return match ? Number(match[1]) : null;
}

export function isRetryableGeminiError(error: unknown): boolean {
  const raw = extractErrorText(error);
  const lower = raw.toLowerCase();
  const code = extractNumericCode(error, raw);

  if (code === 503 || code === 429 || code === 500 || code === 502 || code === 504) {
    return true;
  }

  return (
    lower.includes("unavailable") ||
    lower.includes("resource_exhausted") ||
    lower.includes("high demand") ||
    lower.includes("overloaded") ||
    lower.includes("try again later") ||
    lower.includes("temporarily unavailable") ||
    lower.includes("rate limit") ||
    lower.includes("quota") ||
    lower.includes("fetch failed") ||
    lower.includes("econnreset") ||
    lower.includes("etimedout")
  );
}

function isModelNotFoundError(error: unknown): boolean {
  const raw = extractErrorText(error);
  const lower = raw.toLowerCase();
  const code = extractNumericCode(error, raw);
  return code === 404 || (lower.includes("model") && lower.includes("not found"));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type GenerateContentParams = Parameters<
  GoogleGenAI["models"]["generateContent"]
>[0];
type GenerateContentResult = Awaited<
  ReturnType<GoogleGenAI["models"]["generateContent"]>
>;

/**
 * Centralized Gemini caller with per-model exponential backoff + jitter (2 retries)
 * and automatic fallback across GEMINI_FALLBACK_MODELS.
 * Total wait time stays comfortably inside Vercel's 60s maxDuration.
 */
export async function generateContentWithRetry(
  client: GoogleGenAI,
  params: Omit<GenerateContentParams, "model">
): Promise<{ response: GenerateContentResult; model: string }> {
  const candidates = getCandidateModels();
  const retryDelaysMs = [1200, 2500];
  let lastError: unknown = new Error("Permintaan AI gagal diproses.");

  for (let mIdx = 0; mIdx < candidates.length; mIdx++) {
    const model = candidates[mIdx];
    const hasNextModel = mIdx < candidates.length - 1;

    for (let attempt = 0; attempt <= retryDelaysMs.length; attempt++) {
      try {
        const response = await client.models.generateContent({
          ...params,
          model,
        });
        return { response, model };
      } catch (err) {
        lastError = err;
        const raw = extractErrorText(err);
        const code = extractNumericCode(err, raw);
        const retryable = isRetryableGeminiError(err);
        const notFound = isModelNotFoundError(err);

        console.error(
          `[LexaNusa Gemini] model=${model} attempt=${attempt + 1}/${retryDelaysMs.length + 1} status=${code ?? "unknown"} retryable=${retryable} message=${raw.slice(0, 300)}`
        );

        // If model not found (404), skip straight to next fallback model
        if (notFound) {
          if (hasNextModel) break;
          throw err;
        }

        // If retryable and retries remain for this model, backoff with jitter
        if (retryable && attempt < retryDelaysMs.length) {
          const jitter = Math.floor(Math.random() * 350);
          await sleep(retryDelaysMs[attempt] + jitter);
          continue;
        }

        // If retryable and retries exhausted, try next fallback model if available
        if (retryable && hasNextModel) {
          break;
        }

        // Non-retryable error (e.g., 400/401/403) or no fallback left
        throw err;
      }
    }
  }

  throw lastError;
}

export interface SanitizedGeminiError {
  status: number;
  message: string;
  retryable: boolean;
}

/**
 * Human-friendly Indonesian error sanitizer.
 * NEVER leaks raw Google JSON payloads to the client.
 */
export function formatGeminiError(error: unknown): SanitizedGeminiError {
  const raw = extractErrorText(error);
  const lower = raw.toLowerCase();
  const code = extractNumericCode(error, raw);

  if (
    code === 401 ||
    code === 403 ||
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("invalid api key")
  ) {
    return {
      status: 401,
      message:
        "Konfigurasi API key belum valid. Periksa kembali pengaturan server.",
      retryable: false,
    };
  }

  if (
    code === 503 ||
    lower.includes("unavailable") ||
    lower.includes("high demand") ||
    lower.includes("overloaded") ||
    lower.includes("try again later") ||
    lower.includes("temporarily unavailable")
  ) {
    return {
      status: 503,
      message:
        "Layanan analisis sedang mengalami lonjakan trafik sementara dari penyedia AI. Silakan coba kembali dalam beberapa detik.",
      retryable: true,
    };
  }

  if (
    code === 429 ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota") ||
    lower.includes("rate limit")
  ) {
    return {
      status: 429,
      message:
        "Batas permintaan sementara tercapai. Mohon tunggu sebentar sebelum mencoba lagi.",
      retryable: true,
    };
  }

  return {
    status: 500,
    message:
      "Pemrosesan dokumen belum berhasil diselesaikan. Silakan coba kembali.",
    retryable: true,
  };
}

export const parseGeminiError = formatGeminiError;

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
