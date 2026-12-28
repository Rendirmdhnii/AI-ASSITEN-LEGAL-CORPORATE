"use client";

import React, { useEffect, useRef } from "react";
import { Loader2, Square } from "lucide-react";

interface LiveMarkdownPaperProps {
  markdown: string;
  statusText: string;
  onStop?: () => void;
  fillHeight?: boolean;
}

function cleanInline(text: string): string {
  return text
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/__([^_\n]+)__/g, "$1")
    .replace(/`([^`]+)`/g, "$1");
}

/**
 * Claude Artifacts-style Live A4 Paper Canvas.
 * Renders incoming Legal Markdown smoothly word-by-word with authentic Indonesian
 * legal typography (Newsreader serif, centered PASAL, justified prose, tables,
 * blinking cursor) and smart auto-scroll that yields if the user scrolls up.
 */
export function LiveMarkdownPaper({
  markdown,
  statusText,
  onStop,
  fillHeight = false,
}: LiveMarkdownPaperProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const userScrolledUpRef = useRef(false);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    userScrolledUpRef.current = distanceFromBottom > 80;
  };

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || userScrolledUpRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [markdown]);

  const wordCount = markdown.trim()
    ? markdown.trim().split(/\s+/).length
    : 0;

  const lines = markdown.replace(/\r\n/g, "\n").split("\n");

  return (
    <div
      className={
        fillHeight ? "flex min-h-0 flex-1 flex-col overflow-hidden" : "space-y-3"
      }
    >
      {/* Live Status Pill + Stop Button */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2.5 text-xs ${
          fillHeight ? "h-12 shrink-0 border-b" : "rounded-xl border"
        }`}
      >
        <div className="flex items-center gap-2 font-semibold text-[#1D4ED8]">
          <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" strokeWidth={2} />
          <span>{statusText || "Menyusun naskah dokumen..."}</span>
        </div>
        <div className="flex items-center gap-3">
          {wordCount > 0 && (
            <span className="text-[11px] font-medium text-[#475569]">
              {wordCount} kata
            </span>
          )}
          {onStop && (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex items-center gap-1 rounded-md border border-[#FECDD3] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#BE123C] transition hover:bg-[#FFF1F2]"
            >
              <Square className="h-3 w-3 fill-current" strokeWidth={1.75} />
              Hentikan
            </button>
          )}
        </div>
      </div>

      {/* Live A4 Paper Desk */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className={
          fillHeight
            ? "min-h-0 flex-1 overflow-y-auto bg-[#EEF2F7] p-4 lg:p-6"
            : "max-h-[72vh] overflow-y-auto rounded-xl border border-[#DCE4EF] bg-[#ECECE9] p-4 sm:p-6"
        }
      >
        <article className="font-legal-serif mx-auto min-h-[460px] max-w-[780px] rounded-lg border border-[#E5E5E3] bg-white px-6 py-9 text-[#18181B] shadow-sm sm:px-12 sm:py-11">
          {!markdown.trim() ? (
            <div className="flex min-h-[360px] flex-col items-center justify-center text-center font-sans">
              <Loader2
                className="h-6 w-6 animate-spin text-[#1D4ED8]"
                strokeWidth={1.75}
              />
              <p className="mt-3 text-sm font-medium text-[#0B2545]">
                {statusText || "Menyusun kerangka & dasar hukum..."}
              </p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#64748B]">
                Naskah akan mengalir langsung ke lembar A4 ini kata demi kata
                lengkap dengan dasar hukum Indonesia.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 text-[13.5px] leading-[1.65]">
              {lines.map((rawLine, idx) => {
                const line = rawLine.trim();
                if (!line) return <div key={idx} className="h-1.5" />;

                if (line.startsWith("# ")) {
                  return (
                    <h1
                      key={idx}
                      className="mb-3 border-b-2 border-double border-[#0B2545] pb-2.5 text-center text-lg font-bold tracking-wide text-[#0B2545] uppercase"
                    >
                      {cleanInline(line.slice(2))}
                    </h1>
                  );
                }

                if (line.startsWith("## ") || line.startsWith("### ")) {
                  const heading = cleanInline(line.replace(/^#{2,3}\s+/, ""));
                  const isPasal = /^PASAL\s+\d+/i.test(heading);
                  if (isPasal) {
                    const parts = heading.split(/\s*[—–\-:]\s*/);
                    return (
                      <div key={idx} className="mt-5 mb-2 text-center">
                        <p className="text-[13.5px] font-bold tracking-wide text-[#0B2545] uppercase">
                          {parts[0]}
                        </p>
                        {parts.slice(1).join(" — ") && (
                          <p className="text-[13.5px] font-bold tracking-wide text-[#0B2545] uppercase">
                            {parts.slice(1).join(" — ")}
                          </p>
                        )}
                      </div>
                    );
                  }
                  return (
                    <h2
                      key={idx}
                      className="mt-4 mb-1.5 text-[14px] font-bold text-[#0B2545]"
                    >
                      {heading}
                    </h2>
                  );
                }

                if (line.startsWith(">")) {
                  return (
                    <p
                      key={idx}
                      className="text-center text-xs font-medium text-[#475569]"
                    >
                      {cleanInline(line.replace(/^>\s*/, ""))}
                    </p>
                  );
                }

                if (line.startsWith("|") && line.includes("|")) {
                  if (/^\|[\s:|-]+\|$/.test(line)) return null;
                  const cells = line
                    .replace(/^\|/, "")
                    .replace(/\|$/, "")
                    .split("|")
                    .map((c) => cleanInline(c.trim()));
                  return (
                    <div
                      key={idx}
                      className="grid border-b border-[#DCE4EF] bg-[#F8FAFC] px-2.5 py-1.5 font-sans text-xs"
                      style={{
                        gridTemplateColumns: `repeat(${Math.max(1, cells.length)}, minmax(0, 1fr))`,
                      }}
                    >
                      {cells.map((c, cIdx) => (
                        <span key={cIdx} className="pr-2 text-[#18181B]">
                          {c}
                        </span>
                      ))}
                    </div>
                  );
                }

                return (
                  <p key={idx} className="text-justify">
                    {cleanInline(line)}
                  </p>
                );
              })}

              {/* Subtle blinking typing cursor */}
              <span
                aria-hidden="true"
                className="inline-block h-4 w-2 animate-pulse bg-[#1D4ED8] align-middle"
              />
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
