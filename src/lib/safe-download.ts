export type ExportFileExtension = "docx" | "pdf" | "ics";

const MIME_BY_EXT: Record<ExportFileExtension, string> = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pdf: "application/pdf",
  ics: "text/calendar;charset=utf-8",
};

/**
 * Strips XML 1.0 illegal control characters that break .docx XML generation
 * or cause Microsoft Word to report a corrupted file.
 */
export function stripXmlControlChars(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
}

/**
 * Normalizes punctuation and common Unicode symbols that jsPDF's built-in
 * Helvetica/Times WinAnsi encoding cannot render cleanly (preventing garbled boxes).
 */
export function sanitizePdfText(value: unknown): string {
  return stripXmlControlChars(value)
    .replace(/\u00A0/g, " ")
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/\u2014/g, " - ")
    .replace(/\u2013/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u2022/g, "-")
    .replace(/\u2192/g, "->")
    .replace(/\u2190/g, "<-")
    .replace(/\u2194/g, "<->")
    .replace(/[\u2713\u2714\u2705]/g, "[v]")
    .replace(/[\u2717\u2718\u274C]/g, "[x]")
    .replace(/\u2265/g, ">=")
    .replace(/\u2264/g, "<=")
    .replace(/\u2260/g, "!=")
    .replace(/\u00D7/g, "x")
    .replace(/\u00B1/g, "+/-")
    .replace(/[^\x20-\x7E\xA1-\xFF\r\n\t]/g, " ");
}

/**
 * Sanitizes filenames safely for Windows, macOS, Android, and iOS Safari.
 */
export function sanitizeDownloadFilename(
  rawName: string,
  ext: ExportFileExtension
): string {
  const withoutExt = String(rawName || "")
    .replace(/\.(docx|pdf|ics)$/i, "")
    .replace(/[\\/:*?"<>|\x00-\x1F]/g, " ")
    .replace(/\s+/g, "_")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^[_.-]+|[_.-]+$/g, "")
    .slice(0, 68);

  const base = withoutExt || "Dokumen_LexaNusa";
  return `${base}.${ext}`;
}

/**
 * Detects common embedded in-app browsers (WhatsApp, Instagram, Facebook, Line, TikTok)
 * that sometimes intercept blob downloads.
 */
export function isEmbeddedInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /WhatsApp|Instagram|FBAN|FBAV|Line\/|BytedanceWebview|TikTok|WebView|; wv\)/i.test(
    ua
  );
}

function inferExtensionFromFilename(filename: string): ExportFileExtension {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".pdf")) return "pdf";
  if (lower.endsWith(".ics")) return "ics";
  return "docx";
}

/**
 * Rock-solid browser Blob downloader compatible with Desktop Chrome/Edge,
 * Android Chrome, iOS Safari, and mobile WebViews.
 * Delays URL.revokeObjectURL by 15 seconds to prevent iOS Safari truncation.
 */
export function triggerBlobDownload(blob: Blob, filename: string): void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    throw new Error("Unduhan berkas hanya dapat dijalankan di peramban.");
  }

  const ext = inferExtensionFromFilename(filename);
  const safeName = sanitizeDownloadFilename(filename, ext);
  const expectedMime = MIME_BY_EXT[ext];

  const typedBlob =
    blob.type === expectedMime
      ? blob
      : new Blob([blob], { type: expectedMime });

  const url = URL.createObjectURL(typedBlob);

  try {
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = safeName;
    anchor.rel = "noopener";
    anchor.style.display = "none";

    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } catch (err) {
    // Fallback for strict mobile WebViews that reject synthetic anchor clicks
    try {
      window.open(url, "_blank", "noopener,noreferrer");
    } catch {
      URL.revokeObjectURL(url);
      throw err;
    }
  } finally {
    // Never revoke synchronously — iOS Safari and mobile browsers need time to read the blob
    setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore revoke errors
      }
    }, 15000);
  }
}
