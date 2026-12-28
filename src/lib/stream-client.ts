import type { LegalDocumentAST } from "@/types/document-ast";

export interface StreamDraftDonePayload {
  ast: LegalDocumentAST;
  documentTitle: string;
  draftText: string;
  rawMarkdown?: string;
  missingFields: string[];
  citationAuditSummary?: {
    totalCitations: number;
    verifiedCount: number;
    manualCheckCount: number;
    items: Array<{
      regulasi: string;
      status_verifikasi: string;
      status_berlaku: string;
      url_resmi?: string;
    }>;
  };
  model?: string;
  ttftMs?: number;
  elapsedMs?: number;
}

export interface StreamDraftResult {
  ok: boolean;
  aborted?: boolean;
  data: StreamDraftDonePayload | null;
  error: string | null;
  retryable: boolean;
}

/**
 * Unified SSE streaming client for /api/draft (Langsung, Terstruktur, & Revisi).
 * Properly buffers partial TCP chunks across \n\n SSE frame boundaries and supports AbortController.
 */
export async function streamDraftEndpoint(params: {
  body: Record<string, unknown>;
  signal?: AbortSignal;
  onStatus?: (statusText: string) => void;
  onDelta?: (deltaText: string) => void;
}): Promise<StreamDraftResult> {
  try {
    const res = await fetch("/api/draft", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify({ ...params.body, stream: true }),
      signal: params.signal,
    });

    const ct = (res.headers.get("content-type") ?? "").toLowerCase();

    // Non-SSE fallback (e.g. validation 400 or JSON response)
    if (!ct.includes("text/event-stream") || !res.body) {
      const raw = await res.text().catch(() => "");
      let parsed: Record<string, unknown> | null = null;
      try {
        parsed = raw.trim() ? (JSON.parse(raw) as Record<string, unknown>) : null;
      } catch {
        parsed = null;
      }
      if (!res.ok) {
        return {
          ok: false,
          data: null,
          error:
            (parsed && typeof parsed.error === "string" && parsed.error) ||
            "Permintaan belum dapat diselesaikan saat ini. Silakan coba kembali.",
          retryable:
            parsed && typeof parsed.retryable === "boolean"
              ? parsed.retryable
              : res.status >= 500 || res.status === 429,
        };
      }
      if (parsed && parsed.ast) {
        return {
          ok: true,
          data: parsed as unknown as StreamDraftDonePayload,
          error: null,
          retryable: false,
        };
      }
      return {
        ok: false,
        data: null,
        error: "Respons tidak lengkap. Silakan coba kembali.",
        retryable: true,
      };
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    const state: {
      done: StreamDraftDonePayload | null;
      err: { message: string; retryable: boolean } | null;
    } = { done: null, err: null };

    const processFrame = (frame: string) => {
      const lines = frame.split(/\r?\n/);
      const dataLines: string[] = [];
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith(":")) continue; // ignore : ping comments
        if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).trim());
        }
      }
      if (dataLines.length === 0) return;

      const joined = dataLines.join("\n");
      try {
        const evt = JSON.parse(joined) as Record<string, unknown>;
        const type = String(evt.type ?? "");
        if (type === "status" && typeof evt.text === "string") {
          params.onStatus?.(evt.text);
        } else if (type === "delta" && typeof evt.text === "string") {
          params.onDelta?.(evt.text);
        } else if (type === "done") {
          state.done = evt as unknown as StreamDraftDonePayload;
        } else if (type === "error") {
          state.err = {
            message:
              typeof evt.message === "string"
                ? evt.message
                : typeof evt.error === "string"
                  ? evt.error
                  : "Permintaan belum dapat diselesaikan saat ini. Silakan coba kembali.",
            retryable:
              typeof evt.retryable === "boolean" ? evt.retryable : true,
          };
        }
      } catch {
        // ignore incomplete frame
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() ?? "";
      for (const frame of frames) {
        processFrame(frame);
      }
    }

    if (buffer.trim()) {
      processFrame(buffer);
    }

    if (state.err) {
      return {
        ok: false,
        data: null,
        error: state.err.message,
        retryable: state.err.retryable,
      };
    }

    if (state.done) {
      return {
        ok: true,
        data: state.done,
        error: null,
        retryable: false,
      };
    }

    return {
      ok: false,
      data: null,
      error: "Penyusunan dokumen terputus sebelum selesai. Silakan coba kembali.",
      retryable: true,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return {
        ok: false,
        aborted: true,
        data: null,
        error: null,
        retryable: false,
      };
    }
    return {
      ok: false,
      data: null,
      error:
        "Permintaan belum dapat diselesaikan saat ini. Silakan periksa koneksi Anda dan coba kembali.",
      retryable: true,
    };
  }
}
