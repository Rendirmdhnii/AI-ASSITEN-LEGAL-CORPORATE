"use client";

import { renderLegalDocumentPrintHtml } from "@/lib/legal-print-renderer";
import type { LegalDocumentAST } from "@/types/document-ast";

/**
 * Opens an isolated hidden A4 print iframe with exact institutional `@page` CSS
 * (Bookman Old Style / Times New Roman, Cover Page, Daftar Isi, borderless tables,
 * UUJN 40mm margin, Paraf footer) and triggers the browser's razor-sharp native
 * Vector PDF / Print dialog.
 */
export function exportVectorPrintPdf(ast: LegalDocumentAST): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const html = renderLegalDocumentPrintHtml(ast);
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 2500);
  };

  window.setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      cleanup();
    }
  }, 220);
}
