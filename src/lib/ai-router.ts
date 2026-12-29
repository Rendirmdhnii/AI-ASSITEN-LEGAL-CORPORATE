/**
 * 100% Web-Standard (Vercel Edge & Node.js compatible) Hybrid AI Router.
 * Uses pure Fetch API + ReadableStream + TextDecoder (ZERO Node-only imports,
 * ZERO @google/genai SDK bloat in Edge bundles).
 */

export type AiTaskType =
  | "audio_transcribe"
  | "ocr"
  | "voice_intent"
  | "completeness"
  | "simple_qa"
  | "quick_classify"
  | "final_contract"
  | "legal_opinion"
  | "litigation_draft"
  | "memo_polish"
  | "clause_revision"
  | "contract_compare"
  | "risk_audit";

export type AiPreferredTier = "standard" | "pro";
export type AiProviderUsed = "gateway" | "gemini";

export interface StructuredLegalOutputRequest {
  taskType: AiTaskType;
  systemInstruction: string;
  userPrompt: string;
  jsonMode?: boolean;
  preferredTier?: AiPreferredTier;
  temperature?: number;
  maxTokens?: number;
}

export interface StructuredLegalOutputResult {
  text: string;
  providerUsed: AiProviderUsed;
  modelUsed: string;
  promptTokens: number;
  completionTokens: number;
  elapsedMs: number;
}

export interface StreamLegalOutputResult {
  text: string;
  providerUsed: AiProviderUsed;
  modelUsed: string;
  ttftMs: number;
  elapsedMs: number;
}

class GatewayHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "GatewayHttpError";
    this.status = status;
  }
}

const TRANSIENT_STATUSES = new Set([429, 502, 503, 504]);
const NON_RETRYABLE_STATUSES = new Set([401, 402, 403, 404]);
const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

export function hasGatewayConfigured(): boolean {
  return Boolean(
    process.env.OPENAI_COMPAT_BASE_URL?.trim() &&
      process.env.OPENAI_COMPAT_API_KEY?.trim()
  );
}

/**
 * Direct official Anthropic Claude API readiness (for Private VPS / Enterprise Dedicated).
 * Switching from gateway to direct Anthropic with Prompt Caching requires ONLY setting env vars.
 */
export function hasDirectAnthropicConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}

export function hasAnyAiProviderConfigured(): boolean {
  return (
    hasDirectAnthropicConfigured() ||
    hasGatewayConfigured() ||
    Boolean(process.env.OPENAI_API_KEY?.trim()) ||
    Boolean(process.env.GEMINI_API_KEY?.trim())
  );
}

export const isAiConfigured = hasAnyAiProviderConfigured;

/**
 * Direct Anthropic Messages API call with `cache_control: { type: "ephemeral" }`
 * on the legal system prompt for up to 90% input token cost reduction on repeat drafting.
 */
export async function callDirectAnthropicCached(params: {
  systemInstruction: string;
  userPrompt: string;
  maxTokens?: number;
  temperature?: number;
}): Promise<{ text: string; modelUsed: string } | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) return null;
  const model =
    process.env.ANTHROPIC_MODEL?.trim() || "claude-sonnet-4-20250514";

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 55_000);
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: params.maxTokens ?? 6000,
        temperature: params.temperature ?? 0.25,
        system: [
          {
            type: "text",
            text: params.systemInstruction,
            cache_control: { type: "ephemeral" },
          },
        ],
        messages: [{ role: "user", content: params.userPrompt }],
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    const text = (data.content ?? [])
      .filter((b) => b.type === "text" && typeof b.text === "string")
      .map((b) => b.text)
      .join("");
    return text ? { text, modelUsed: model } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export function normalizeOpenAIBaseUrl(baseUrl: string): string {
  const cleaned = baseUrl.trim().replace(/\/+$/, "");
  if (cleaned.endsWith("/chat/completions")) return cleaned;
  if (cleaned.endsWith("/v1")) return `${cleaned}/chat/completions`;
  return `${cleaned}/v1/chat/completions`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isFastTask(taskType: AiTaskType): boolean {
  return (
    taskType === "voice_intent" ||
    taskType === "completeness" ||
    taskType === "simple_qa" ||
    taskType === "quick_classify"
  );
}

function isClaudeModel(model: string): boolean {
  return model.trim().toLowerCase().includes("claude");
}

function defaultMaxTokensForTask(taskType: AiTaskType): number {
  switch (taskType) {
    case "final_contract":
    case "legal_opinion":
    case "litigation_draft":
    case "risk_audit":
    case "contract_compare":
      return 6_000;
    case "memo_polish":
    case "clause_revision":
      return 4_000;
    case "voice_intent":
    case "completeness":
    case "simple_qa":
    case "quick_classify":
      return 1_800;
    default:
      return 3_500;
  }
}

function repairAndExtractJson(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1]?.trim() || trimmed;
  try {
    JSON.parse(candidate);
    return candidate;
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return candidate.slice(start, end + 1);
    }
    return candidate;
  }
}

function getGeminiCandidateModels(): string[] {
  const primary = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const fallbackRaw = process.env.GEMINI_FALLBACK_MODELS ?? "";
  const fallbacks = fallbackRaw
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  return Array.from(new Set([primary, ...fallbacks]));
}

export async function callOpenAICompatibleChat(params: {
  baseUrl: string;
  apiKey: string;
  model: string;
  systemInstruction: string;
  userPrompt: string;
  jsonMode?: boolean;
  maxTokens?: number;
  temperature?: number;
}): Promise<{
  text: string;
  modelUsed: string;
  promptTokens: number;
  completionTokens: number;
}> {
  const endpoint = normalizeOpenAIBaseUrl(params.baseUrl);
  const systemText = params.jsonMode
    ? `${params.systemInstruction}\n\nATURAN FORMAT: Kembalikan HANYA objek JSON valid tanpa teks pembuka/penutup dan tanpa blok markdown.`
    : params.systemInstruction;

  const executeOnce = async (useResponseFormat: boolean) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 52_000);

    try {
      const payload: Record<string, unknown> = {
        model: params.model,
        messages: [
          { role: "system", content: systemText },
          { role: "user", content: params.userPrompt },
        ],
        temperature: params.temperature ?? 0.2,
      };
      if (params.maxTokens) {
        payload.max_tokens = params.maxTokens;
      }
      // NEVER send response_format to Claude models
      if (useResponseFormat && params.jsonMode && !isClaudeModel(params.model)) {
        payload.response_format = { type: "json_object" };
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${params.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const rawBody = await res.text();
      if (!res.ok) {
        console.error(
          `[ai-router] upstream HTTP ${res.status} model=${params.model} body=${rawBody.slice(0, 400)}`
        );
        throw new GatewayHttpError(res.status, rawBody.slice(0, 400));
      }

      const data = JSON.parse(rawBody) as {
        model?: string;
        choices?: Array<{
          message?: { content?: string | Array<{ text?: string }> };
        }>;
        usage?: {
          prompt_tokens?: number;
          completion_tokens?: number;
        };
      };

      const rawContent = data.choices?.[0]?.message?.content;
      let text = "";
      if (typeof rawContent === "string") {
        text = rawContent.trim();
      } else if (Array.isArray(rawContent)) {
        text = rawContent
          .map((part) => (typeof part?.text === "string" ? part.text : ""))
          .join("")
          .trim();
      }

      if (!text) {
        throw new GatewayHttpError(502, "Empty completion content");
      }

      return {
        text: params.jsonMode ? repairAndExtractJson(text) : text,
        modelUsed: data.model || params.model,
        promptTokens: data.usage?.prompt_tokens ?? 0,
        completionTokens: data.usage?.completion_tokens ?? 0,
      };
    } finally {
      clearTimeout(timer);
    }
  };

  const retryDelays = [1200, 2500];
  let useResponseFormat = Boolean(params.jsonMode);
  let downgradedFormat = false;

  for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
    try {
      return await executeOnce(useResponseFormat);
    } catch (err) {
      if (err instanceof GatewayHttpError) {
        if (err.status === 400 && useResponseFormat && !downgradedFormat) {
          useResponseFormat = false;
          downgradedFormat = true;
          continue;
        }
        if (NON_RETRYABLE_STATUSES.has(err.status)) {
          throw err;
        }
        if (TRANSIENT_STATUSES.has(err.status) && attempt < retryDelays.length) {
          await sleep(retryDelays[attempt] + Math.floor(Math.random() * 250));
          continue;
        }
        throw err;
      }

      if (attempt < retryDelays.length) {
        await sleep(retryDelays[attempt]);
        continue;
      }
      throw err;
    }
  }

  throw new GatewayHttpError(503, "Gateway retries exhausted");
}

function resolveGatewayModels(
  taskType: AiTaskType,
  preferredTier: AiPreferredTier
): string[] {
  const fastModel = process.env.AI_MODEL_FAST?.trim() || "";
  const draftModel = process.env.AI_MODEL_DRAFT?.trim() || "";
  const premiumModel = process.env.AI_MODEL_PREMIUM?.trim() || "";
  const ocrModel = process.env.AI_MODEL_OCR?.trim() || "";

  if (taskType === "audio_transcribe") return [];
  if (taskType === "ocr") return ocrModel ? [ocrModel] : [];

  if (isFastTask(taskType)) {
    return Array.from(new Set([fastModel, draftModel].filter(Boolean)));
  }

  const ordered =
    preferredTier === "pro"
      ? [premiumModel, draftModel, fastModel]
      : [fastModel, draftModel];
  return Array.from(new Set(ordered.filter(Boolean)));
}

/**
 * Pure Web Fetch Gemini Direct non-streaming call (Edge-safe, zero SDK).
 */
async function callGeminiDirectRest(params: {
  systemInstruction: string;
  userPrompt: string;
  jsonMode?: boolean;
  temperature?: number;
}): Promise<{
  text: string;
  modelUsed: string;
  promptTokens: number;
  completionTokens: number;
}> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GatewayHttpError(401, "No Gemini fallback configured");
  }

  const candidates = getGeminiCandidateModels();
  let lastError: unknown = new GatewayHttpError(503, "Gemini unavailable");

  for (const model of candidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 50_000);
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: params.systemInstruction }],
          },
          contents: [{ role: "user", parts: [{ text: params.userPrompt }] }],
          generationConfig: {
            temperature: params.temperature ?? 0.2,
            ...(params.jsonMode
              ? { responseMimeType: "application/json" }
              : {}),
          },
        }),
        signal: controller.signal,
      });

      const raw = await res.text();
      if (!res.ok) {
        console.error(
          `[ai-router] gemini rest HTTP ${res.status} model=${model} body=${raw.slice(0, 400)}`
        );
        lastError = new GatewayHttpError(res.status, raw.slice(0, 400));
        continue;
      }

      const data = JSON.parse(raw) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
        usageMetadata?: {
          promptTokenCount?: number;
          candidatesTokenCount?: number;
        };
      };

      const text = (data.candidates?.[0]?.content?.parts ?? [])
        .map((p) => p.text ?? "")
        .join("")
        .trim();

      if (!text) {
        lastError = new GatewayHttpError(502, "Empty Gemini response");
        continue;
      }

      return {
        text: params.jsonMode ? repairAndExtractJson(text) : text,
        modelUsed: model,
        promptTokens: data.usageMetadata?.promptTokenCount ?? 0,
        completionTokens: data.usageMetadata?.candidatesTokenCount ?? 0,
      };
    } catch (err) {
      lastError = err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError;
}

export async function generateStructuredLegalOutput(
  req: StructuredLegalOutputRequest
): Promise<StructuredLegalOutputResult> {
  const startedAt = Date.now();
  const preferredTier = req.preferredTier ?? "standard";
  const baseUrl = process.env.OPENAI_COMPAT_BASE_URL?.trim() || "";
  const apiKey = process.env.OPENAI_COMPAT_API_KEY?.trim() || "";
  const gatewayModels =
    baseUrl && apiKey ? resolveGatewayModels(req.taskType, preferredTier) : [];

  let lastGatewayError: unknown = null;

  for (let i = 0; i < gatewayModels.length; i++) {
    const candidateModel = gatewayModels[i];
    try {
      const res = await callOpenAICompatibleChat({
        baseUrl,
        apiKey,
        model: candidateModel,
        systemInstruction: req.systemInstruction,
        userPrompt: req.userPrompt,
        jsonMode: req.jsonMode,
        temperature: req.temperature,
        maxTokens: req.maxTokens ?? defaultMaxTokensForTask(req.taskType),
      });

      const elapsedMs = Date.now() - startedAt;
      console.info(
        `[ai-router] task=${req.taskType} provider=gateway model=${res.modelUsed} promptTokens=${res.promptTokens} completionTokens=${res.completionTokens} ms=${elapsedMs}`
      );

      return {
        text: res.text,
        providerUsed: "gateway",
        modelUsed: res.modelUsed,
        promptTokens: res.promptTokens,
        completionTokens: res.completionTokens,
        elapsedMs,
      };
    } catch (err) {
      lastGatewayError = err;
      const status = err instanceof GatewayHttpError ? err.status : 0;
      console.error(
        `[ai-router] gateway failed task=${req.taskType} model=${candidateModel} status=${status || "network"}`
      );
      if ((status === 403 || status === 404) && i < gatewayModels.length - 1) {
        continue;
      }
      if (status === 401 || status === 402) {
        break;
      }
    }
  }

  // Fallback to pure Web Fetch Gemini Direct REST
  try {
    const gem = await callGeminiDirectRest({
      systemInstruction: req.systemInstruction,
      userPrompt: req.userPrompt,
      jsonMode: req.jsonMode,
      temperature: req.temperature,
    });
    const elapsedMs = Date.now() - startedAt;
    console.info(
      `[ai-router] task=${req.taskType} provider=gemini model=${gem.modelUsed} promptTokens=${gem.promptTokens} completionTokens=${gem.completionTokens} ms=${elapsedMs}`
    );
    return {
      text: gem.text,
      providerUsed: "gemini",
      modelUsed: gem.modelUsed,
      promptTokens: gem.promptTokens,
      completionTokens: gem.completionTokens,
      elapsedMs,
    };
  } catch (gemErr) {
    throw lastGatewayError ?? gemErr;
  }
}

export async function streamOpenAICompatibleChat(params: {
  baseUrl: string;
  apiKey: string;
  model: string;
  systemInstruction: string;
  userPrompt: string;
  maxTokens?: number;
  temperature?: number;
  onToken: (chunk: string) => void;
}): Promise<{ text: string; modelUsed: string; ttftMs: number }> {
  const endpoint = normalizeOpenAIBaseUrl(params.baseUrl);
  const controller = new AbortController();
  const totalTimer = setTimeout(() => controller.abort(), 56_000);
  // First-Token Watchdog: if upstream stalls >22s without emitting ANY token, abort so Gemini fallback takes over!
  let receivedFirst = false;
  const firstTokenTimer = setTimeout(() => {
    if (!receivedFirst) {
      console.error(
        `[draft-stream] first-token watchdog triggered (>22s) model=${params.model}`
      );
      controller.abort();
    }
  }, 22_000);
  const startedAt = Date.now();
  let ttftMs = 0;

  try {
    const payload: Record<string, unknown> = {
      model: params.model,
      stream: true,
      messages: [
        { role: "system", content: params.systemInstruction },
        { role: "user", content: params.userPrompt },
      ],
      temperature: params.temperature ?? 0.25,
    };
    if (params.maxTokens) {
      payload.max_tokens = params.maxTokens;
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!res.ok || !res.body) {
      const errText = await res.text().catch(() => "");
      console.error(
        `[draft-stream] HTTP ${res.status} model=${params.model} body=${errText.slice(0, 400)}`
      );
      throw new GatewayHttpError(res.status || 502, errText.slice(0, 400));
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let fullText = "";
    let resolvedModel = params.model;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || !line.startsWith("data:")) continue;
        const dataStr = line.slice(5).trim();
        if (dataStr === "[DONE]") continue;
        try {
          const parsed = JSON.parse(dataStr) as {
            model?: string;
            choices?: Array<{
              delta?: { content?: string };
              message?: { content?: string };
            }>;
          };
          if (parsed.model) resolvedModel = parsed.model;
          const delta =
            parsed.choices?.[0]?.delta?.content ??
            parsed.choices?.[0]?.message?.content ??
            "";
          if (delta) {
            if (!receivedFirst) {
              receivedFirst = true;
              clearTimeout(firstTokenTimer);
              ttftMs = Date.now() - startedAt;
            }
            fullText += delta;
            params.onToken(delta);
          }
        } catch {
          // ignore keepalive/partial SSE line
        }
      }
    }

    if (!fullText.trim()) {
      throw new GatewayHttpError(502, "Empty streaming completion");
    }

    return {
      text: fullText,
      modelUsed: resolvedModel,
      ttftMs: ttftMs || Date.now() - startedAt,
    };
  } finally {
    clearTimeout(firstTokenTimer);
    clearTimeout(totalTimer);
  }
}

/**
 * Pure Web Fetch Gemini SSE Stream fallback (Edge-safe, zero SDK, x-goog-api-key header).
 */
export async function streamGeminiFallback(params: {
  systemInstruction: string;
  userPrompt: string;
  temperature?: number;
  onToken: (chunk: string) => void;
}): Promise<{ text: string; modelUsed: string; ttftMs: number }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GatewayHttpError(401, "No Gemini fallback configured");
  }

  const candidates = getGeminiCandidateModels();
  let lastError: unknown = new GatewayHttpError(503, "Gemini stream unavailable");

  for (const model of candidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 54_000);
    const startedAt = Date.now();
    let ttftMs = 0;
    let fullText = "";

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: params.systemInstruction }],
          },
          contents: [{ role: "user", parts: [{ text: params.userPrompt }] }],
          generationConfig: {
            temperature: params.temperature ?? 0.25,
          },
        }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const errText = await res.text().catch(() => "");
        console.error(
          `[draft-stream] gemini sse HTTP ${res.status} model=${model} body=${errText.slice(0, 400)}`
        );
        lastError = new GatewayHttpError(res.status || 502, errText.slice(0, 400));
        continue;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line || !line.startsWith("data:")) continue;
          const dataStr = line.slice(5).trim();
          if (dataStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(dataStr) as {
              candidates?: Array<{
                content?: { parts?: Array<{ text?: string }> };
              }>;
            };
            const piece = (parsed.candidates?.[0]?.content?.parts ?? [])
              .map((p) => p.text ?? "")
              .join("");
            if (piece) {
              if (!ttftMs) ttftMs = Date.now() - startedAt;
              fullText += piece;
              params.onToken(piece);
            }
          } catch {
            // ignore partial SSE line
          }
        }
      }

      if (fullText.trim()) {
        return {
          text: fullText,
          modelUsed: model,
          ttftMs: ttftMs || Date.now() - startedAt,
        };
      }
      lastError = new GatewayHttpError(502, "Empty Gemini SSE stream");
    } catch (err) {
      lastError = err;
      if (fullText.trim()) throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError;
}

export async function streamStructuredLegalOutput(
  req: StructuredLegalOutputRequest & { onToken: (chunk: string) => void }
): Promise<StreamLegalOutputResult> {
  const startedAt = Date.now();
  const preferredTier = req.preferredTier ?? "pro";
  const baseUrl = process.env.OPENAI_COMPAT_BASE_URL?.trim() || "";
  const apiKey = process.env.OPENAI_COMPAT_API_KEY?.trim() || "";
  const gatewayModels =
    baseUrl && apiKey ? resolveGatewayModels(req.taskType, preferredTier) : [];

  let lastError: unknown = null;

  for (let i = 0; i < gatewayModels.length; i++) {
    const candidateModel = gatewayModels[i];
    let emittedAny = false;
    try {
      const res = await streamOpenAICompatibleChat({
        baseUrl,
        apiKey,
        model: candidateModel,
        systemInstruction: req.systemInstruction,
        userPrompt: req.userPrompt,
        temperature: req.temperature,
        maxTokens: req.maxTokens ?? defaultMaxTokensForTask(req.taskType),
        onToken: (chunk) => {
          emittedAny = true;
          req.onToken(chunk);
        },
      });
      const elapsedMs = Date.now() - startedAt;
      console.info(
        `[draft-stream] task=${req.taskType} provider=gateway model=${res.modelUsed} ttftMs=${res.ttftMs} totalMs=${elapsedMs}`
      );
      return {
        text: res.text,
        providerUsed: "gateway",
        modelUsed: res.modelUsed,
        ttftMs: res.ttftMs,
        elapsedMs,
      };
    } catch (err) {
      lastError = err;
      const status = err instanceof GatewayHttpError ? err.status : 0;
      console.error(
        `[draft-stream] gateway failed task=${req.taskType} model=${candidateModel} status=${status || "network"} emittedAny=${emittedAny}`
      );
      if (emittedAny) throw err;
      if (status === 401 || status === 402) break;
    }
  }

  // Seamless Live Fallback to Gemini Direct SSE
  try {
    const gem = await streamGeminiFallback({
      systemInstruction: req.systemInstruction,
      userPrompt: req.userPrompt,
      temperature: req.temperature,
      onToken: req.onToken,
    });
    const elapsedMs = Date.now() - startedAt;
    console.info(
      `[draft-stream] task=${req.taskType} provider=gemini model=${gem.modelUsed} ttftMs=${gem.ttftMs} totalMs=${elapsedMs}`
    );
    return {
      text: gem.text,
      providerUsed: "gemini",
      modelUsed: gem.modelUsed,
      ttftMs: gem.ttftMs,
      elapsedMs,
    };
  } catch (gemErr) {
    console.error(`[draft-stream] gemini fallback failed task=${req.taskType}`);
    throw lastError ?? gemErr;
  }
}

export interface SanitizedRouterError {
  status: number;
  message: string;
  retryable: boolean;
}

/**
 * Calm, non-technical Bahasa Indonesia error mapper.
 * Zero vendor names, zero HTTP status codes, zero API key or .env mentions.
 */
export function formatAiRouterError(error: unknown): SanitizedRouterError {
  const status =
    error instanceof GatewayHttpError
      ? error.status
      : typeof (error as { status?: unknown })?.status === "number"
        ? (error as { status: number }).status
        : 0;
  const rawMsg =
    error instanceof Error
      ? error.message.toLowerCase()
      : String(error).toLowerCase();

  if (
    status === 401 ||
    rawMsg.includes("no ai provider configured") ||
    rawMsg.includes("api_key_invalid") ||
    rawMsg.includes("invalid api key")
  ) {
    return {
      status: 401,
      message:
        "Layanan analisis belum terkonfigurasi sepenuhnya. Silakan hubungi pengelola sistem.",
      retryable: false,
    };
  }

  if (
    status === 402 ||
    status === 403 ||
    rawMsg.includes("insufficient") ||
    rawMsg.includes("credit") ||
    rawMsg.includes("balance")
  ) {
    return {
      status: 402,
      message:
        "Batas pemakaian layanan telah tercapai untuk sementara. Silakan hubungi pengelola sistem.",
      retryable: false,
    };
  }

  if (
    status === 429 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    rawMsg.includes("abort") ||
    rawMsg.includes("timeout") ||
    rawMsg.includes("unavailable") ||
    rawMsg.includes("high demand") ||
    rawMsg.includes("overloaded") ||
    rawMsg.includes("rate limit")
  ) {
    return {
      status: 503,
      message:
        "Layanan sedang sibuk untuk sementara. Silakan coba kembali dalam beberapa saat.",
      retryable: true,
    };
  }

  return {
    status: 500,
    message:
      "Permintaan belum dapat diselesaikan saat ini. Silakan coba kembali.",
    retryable: true,
  };
}
