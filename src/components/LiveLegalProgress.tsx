"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  Loader2,
  X,
} from "lucide-react";

export interface LiveLegalProgressProps {
  active: boolean;
  title: string;
  subtitle?: string;
  stages: string[];
  currentStageIndex?: number;
  progressPercent?: number;
  onCancel?: () => void;
  variant?: "full" | "compact";
  className?: string;
}

function formatElapsedSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function LiveLegalProgress({
  active,
  title,
  subtitle = "Mohon tunggu sebentar — Bapak/Ibu tidak perlu menutup halaman ini.",
  stages,
  currentStageIndex,
  progressPercent,
  onCancel,
  variant = "full",
  className = "",
}: LiveLegalProgressProps) {
  const [elapsedSec, setElapsedSec] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prevActiveRef = useRef(false);

  useEffect(() => {
    if (!active) {
      setElapsedSec(0);
      prevActiveRef.current = false;
      return;
    }

    if (!prevActiveRef.current) {
      prevActiveRef.current = true;
      window.requestAnimationFrame(() => {
        containerRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      });
    }

    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [active]);

  if (!active) return null;

  const safeStages =
    stages.length > 0
      ? stages
      : [
          "Mengamankan data pribadi (UU No. 27/2022)",
          "Memeriksa dasar hukum & pasal berlaku",
          "Menyusun isi & struktur resmi instansi",
          "Merapikan tata letak A4 siap cetak",
        ];

  // Auto-advance stage smoothly based on elapsed seconds when explicit index is not provided
  const computedStageIdx =
    typeof currentStageIndex === "number"
      ? Math.max(0, Math.min(safeStages.length - 1, currentStageIndex))
      : Math.min(safeStages.length - 1, Math.floor(elapsedSec / 3.5));

  // Smoothly animate progress 8% -> 92% so user always sees live movement
  const computedPct =
    typeof progressPercent === "number"
      ? Math.max(4, Math.min(99, Math.round(progressPercent)))
      : Math.min(92, Math.round(8 + (1 - Math.exp(-elapsedSec / 14)) * 84));

  const elapsedLabel = formatElapsedSeconds(elapsedSec);

  return (
    <>
      {/* Fixed Top Viewport Edge Progress Bar — visible even when scrolled */}
      <div
        aria-hidden="true"
        className="fixed left-0 right-0 top-0 z-50 h-1 bg-[#DBEAFE]"
      >
        <div
          className="h-full bg-[#1D4ED8] transition-all duration-300 ease-out"
          style={{ width: `${computedPct}%` }}
        />
      </div>

      {variant === "compact" ? (
        <div
          ref={containerRef}
          role="status"
          aria-live="polite"
          className={`rounded-2xl border-2 border-[#BFDBFE] bg-white p-4 shadow-sm ${className}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold leading-snug text-[#0B2545]">
                  {title}
                </p>
                <p className="text-xs text-[#475569]">
                  {safeStages[computedStageIdx]}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 font-mono text-xs font-bold text-[#1D4ED8]">
                <Clock className="h-3.5 w-3.5" strokeWidth={2} />
                {elapsedLabel}
              </span>
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#475569] hover:border-[#94A3B8] hover:text-[#0B2545]"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Batalkan</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#1D4ED8]">
              <span>Sedang diproses...</span>
              <span>{computedPct}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
              <div
                className="h-full rounded-full bg-[#1D4ED8] transition-all duration-300 ease-out"
                style={{ width: `${computedPct}%` }}
              />
            </div>
          </div>
        </div>
      ) : (
        <div
          ref={containerRef}
          role="status"
          aria-live="polite"
          className={`mx-auto w-full max-w-3xl space-y-5 rounded-2xl border-2 border-[#BFDBFE] bg-white p-5 shadow-md sm:p-6 ${className}`}
        >
          {/* Top Header Row: Pulsing Icon + Dynamic Title + Live Ticking Timer */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#1D4ED8] ring-4 ring-[#EFF6FF]">
                <Loader2 className="h-5 w-5 animate-spin" strokeWidth={2.2} />
              </span>
              <div className="min-w-0 space-y-0.5">
                <h2 className="font-sans text-base font-bold leading-snug text-[#0B2545] sm:text-lg">
                  {title}
                </h2>
                <p className="text-xs leading-relaxed text-[#475569]">
                  {subtitle}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 font-mono text-xs font-bold text-[#1D4ED8]">
                <Clock className="h-3.5 w-3.5" strokeWidth={2} />
                <span>{elapsedLabel}</span>
              </span>
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] hover:border-[#94A3B8] hover:text-[#0B2545]"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Batalkan</span>
                </button>
              )}
            </div>
          </div>

          {/* Thick Smooth Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#1D4ED8]">
                Sedang diproses · {computedPct}%
              </span>
              <span className="text-[#64748B]">
                Tahap {computedStageIdx + 1} dari {safeStages.length}
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
              <div
                className="h-full rounded-full bg-[#1D4ED8] transition-all duration-300 ease-out"
                style={{ width: `${computedPct}%` }}
              />
            </div>
          </div>

          {/* 4-Step Live Checklist */}
          <ol className="space-y-2">
            {safeStages.map((stage, idx) => {
              const isDone = idx < computedStageIdx;
              const isCurrent = idx === computedStageIdx;
              return (
                <li
                  key={stage}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs transition ${
                    isCurrent
                      ? "border-[#BFDBFE] bg-[#EFF6FF]/60"
                      : isDone
                        ? "border-[#A7F3D0] bg-[#ECFDF5]/40"
                        : "border-[#E2E8F0] bg-[#F8FAFC]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {isDone ? (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-[#047857]"
                        strokeWidth={2.2}
                      />
                    ) : isCurrent ? (
                      <Loader2
                        className="h-4 w-4 shrink-0 animate-spin text-[#1D4ED8]"
                        strokeWidth={2.2}
                      />
                    ) : (
                      <Circle
                        className="h-4 w-4 shrink-0 text-[#94A3B8]"
                        strokeWidth={1.8}
                      />
                    )}
                    <span
                      className={
                        isCurrent
                          ? "font-bold text-[#1D4ED8]"
                          : isDone
                            ? "font-semibold text-[#0B2545]"
                            : "text-[#64748B]"
                      }
                    >
                      {stage}
                    </span>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isDone
                        ? "bg-[#ECFDF5] text-[#047857]"
                        : isCurrent
                          ? "animate-pulse bg-[#DBEAFE] text-[#1D4ED8]"
                          : "bg-[#F1F5F9] text-[#64748B]"
                    }`}
                  >
                    {isDone
                      ? "Selesai"
                      : isCurrent
                        ? "Sedang dikerjakan..."
                        : "Menunggu"}
                  </span>
                </li>
              );
            })}
          </ol>

          {/* Animated A4 Document Shimmer Preview */}
          <div className="rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-4">
            <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold text-[#64748B]">
              <FileText className="h-3.5 w-3.5 text-[#1D4ED8]" strokeWidth={1.8} />
              <span>Menyiapkan lembar dokumen A4 resmi...</span>
            </div>
            <div className="space-y-2 rounded-lg border border-[#E2E8F0] bg-white p-4">
              <div className="mx-auto h-3 w-2/5 animate-pulse rounded bg-[#DCE4EF]" />
              <div className="mx-auto h-2 w-3/5 animate-pulse rounded bg-[#E2E8F0]" />
              <div className="my-2.5 h-px bg-[#CBD5E1]" />
              <div className="h-2.5 w-full animate-pulse rounded bg-[#F1F5F9]" />
              <div className="h-2.5 w-11/12 animate-pulse rounded bg-[#F1F5F9]" />
              <div className="h-2.5 w-4/5 animate-pulse rounded bg-[#F1F5F9]" />
              <div className="pt-2 h-2.5 w-full animate-pulse rounded bg-[#F1F5F9]" />
              <div className="h-2.5 w-3/4 animate-pulse rounded bg-[#F1F5F9]" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
