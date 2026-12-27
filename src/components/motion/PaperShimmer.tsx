"use client";

import React from "react";

interface PaperShimmerProps {
  title?: string;
  subtitle?: string;
  lines?: number;
}

export function PaperShimmer({
  title = "Menyusun dokumen & memverifikasi sitasi...",
  subtitle = "Mohon tunggu sebentar, sistem sedang memproses masukan Anda.",
  lines = 6,
}: PaperShimmerProps) {
  return (
    <div className="rounded-xl border border-[#E5E5E3] bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-8">
      <div className="mb-5 border-b border-[#E5E5E3] pb-4">
        <p className="text-sm font-semibold text-[#0F172A]">{title}</p>
        <p className="mt-1 text-xs text-[#475569]">{subtitle}</p>
      </div>
      <div className="space-y-3" aria-hidden="true">
        <div className="paper-shimmer-bar h-4 w-2/5 rounded" />
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            className="paper-shimmer-bar h-3 rounded"
            style={{ width: `${idx % 3 === 2 ? 72 : idx % 2 === 0 ? 96 : 88}%` }}
          />
        ))}
      </div>
    </div>
  );
}
