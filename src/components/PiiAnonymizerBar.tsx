"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Eye, ShieldCheck } from "lucide-react";
import { anonymizeIndonesianPii } from "@/lib/anonymizer";

interface PiiAnonymizerBarProps {
  enabled: boolean;
  onToggle: (next: boolean) => void;
  customTermsRaw: string;
  onChangeCustomTerms: (val: string) => void;
  sampleTextForPreview: string;
}

export function PiiAnonymizerBar({
  enabled,
  onToggle,
  customTermsRaw,
  onChangeCustomTerms,
  sampleTextForPreview,
}: PiiAnonymizerBarProps) {
  const [showPreview, setShowPreview] = useState(false);

  const customTerms = useMemo(
    () =>
      customTermsRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    [customTermsRaw]
  );

  const previewResult = useMemo(() => {
    if (!enabled || !sampleTextForPreview.trim()) {
      return { maskedText: sampleTextForPreview, replacements: [], count: 0 };
    }
    return anonymizeIndonesianPii(sampleTextForPreview, customTerms);
  }, [enabled, sampleTextForPreview, customTerms]);

  return (
    <div className="rounded-xl border border-[#E5E5E3] bg-white p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <ShieldCheck
            className={`mt-0.5 h-4 w-4 shrink-0 ${
              enabled ? "text-[#065F46]" : "text-[#71717A]"
            }`}
            strokeWidth={1.75}
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold text-[#18181B]">
                Perlindungan Data Pribadi
              </p>
              <span className="text-[11px] text-[#71717A]">
                UU No. 27/2022 &amp; PP No. 33/2026
              </span>
              {enabled ? (
                <span className="rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-medium text-[#065F46]">
                  {previewResult.count > 0
                    ? `Penyamaran Aktif — ${previewResult.count} data pribadi disamarkan`
                    : "Penyamaran Aktif"}
                </span>
              ) : (
                <span className="rounded-md border border-[#E5E5E3] bg-[#F8F8F7] px-2 py-0.5 text-[11px] font-medium text-[#71717A]">
                  Nonaktif
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-[#71717A]">
              Data pribadi seperti NIK, NPWP, nomor telepon, email, rekening,
              alamat, dan nama pihak tertentu otomatis disamarkan sebelum
              diproses.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          {enabled && sampleTextForPreview.trim().length > 0 && (
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="inline-flex items-center gap-1 rounded-md border border-[#E5E5E3] bg-[#F8F8F7] px-2.5 py-1 text-[11px] font-medium text-[#18181B] hover:bg-white"
            >
              <Eye className="h-3 w-3" strokeWidth={1.75} />
              {showPreview ? "Sembunyikan Teks Tersamar" : "Lihat Teks Tersamar"}
              {showPreview ? (
                <ChevronDown className="h-3 w-3" strokeWidth={1.75} />
              ) : (
                <ChevronRight className="h-3 w-3" strokeWidth={1.75} />
              )}
            </button>
          )}
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => onToggle(!enabled)}
            className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${
              enabled ? "bg-[#065F46]" : "bg-[#D4D4D8]"
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${
                enabled ? "translate-x-4.5" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </div>

      {enabled && (
        <div className="mt-3 border-t border-[#E5E5E3] pt-3">
          <input
            type="text"
            value={customTermsRaw}
            onChange={(e) => onChangeCustomTerms(e.target.value)}
            placeholder="Tambahkan nama atau instansi yang ingin disamarkan (pisahkan dengan koma, contoh: Budi Santoso, PT Maju Bersama)"
            className="w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-1.5 text-xs text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none"
          />

          {showPreview && sampleTextForPreview.trim().length > 0 && (
            <div className="mt-3 space-y-2 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3">
              {previewResult.replacements.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {previewResult.replacements.map((r) => (
                    <span
                      key={r.token}
                      className="rounded border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 font-mono text-[10px] text-[#065F46]"
                    >
                      {r.token} ({r.category})
                    </span>
                  ))}
                </div>
              )}
              <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#52525B]">
                {previewResult.maskedText.slice(0, 1800)}
                {previewResult.maskedText.length > 1800 ? "\n..." : ""}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
