"use client";

import React, { useState } from "react";
import { Briefcase, Gavel, Scale, ShieldAlert } from "lucide-react";
import type { FourPerspectiveAnalysis } from "@/types/legal";

interface FourPerspectivePanelProps {
  perspectives: FourPerspectiveAnalysis;
  compact?: boolean;
}

const LENS_META = [
  {
    key: "doktrin_regulasi" as const,
    shortLabel: "Doktrin & Regulasi",
    subtitle: "Tata Negara & Normatif",
    icon: Scale,
  },
  {
    key: "strategi_komersial" as const,
    shortLabel: "Strategi Komersial",
    subtitle: "Negosiasi & Nilai Ekonomi",
    icon: Briefcase,
  },
  {
    key: "pembuktian_acara" as const,
    shortLabel: "Pembuktian & Acara",
    subtitle: "Pertahanan Litigasi",
    icon: Gavel,
  },
  {
    key: "skenario_krisis" as const,
    shortLabel: "Skenario Krisis",
    subtitle: "Langkah Ofensif & Exit",
    icon: ShieldAlert,
  },
];

export function FourPerspectivePanel({
  perspectives,
  compact = false,
}: FourPerspectivePanelProps) {
  const [selectedKey, setSelectedKey] = useState<keyof FourPerspectiveAnalysis>(
    "doktrin_regulasi"
  );

  if (compact) {
    const activeLens = perspectives[selectedKey];
    const activeMeta = LENS_META.find((m) => m.key === selectedKey)!;
    return (
      <div className="rounded-xl border border-[#E5E5E3] bg-white">
        <div className="grid grid-cols-2 border-b border-[#E5E5E3] sm:grid-cols-4">
          {LENS_META.map((item) => {
            const Icon = item.icon;
            const active = selectedKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSelectedKey(item.key)}
                className={`flex flex-col items-start gap-1 border-b-2 px-4 py-3 text-left transition ${
                  active
                    ? "border-[#111827] bg-[#F8F8F7] text-[#18181B]"
                    : "border-transparent text-[#71717A] hover:bg-[#F8F8F7]/60 hover:text-[#18181B]"
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span>{item.shortLabel}</span>
                </div>
                <span className="text-[11px] text-[#71717A]">
                  {item.subtitle}
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-4 p-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
              {activeMeta.subtitle}
            </p>
            <h4 className="mt-0.5 text-base font-semibold text-[#18181B]">
              {activeLens.judul}
            </h4>
          </div>
          <p className="font-legal-serif text-[15px] leading-relaxed text-[#18181B]">
            {activeLens.ringkasan}
          </p>
          {activeLens.poin_kritis.length > 0 && (
            <ul className="space-y-2 border-t border-[#E5E5E3] pt-3.5 text-sm leading-relaxed text-[#52525B]">
              {activeLens.poin_kritis.map((pt, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#111827]" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52525B]">
              Rekomendasi Tindakan
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[#18181B]">
              {activeLens.rekomendasi}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {LENS_META.map((item) => {
        const Icon = item.icon;
        const lens = perspectives[item.key];
        return (
          <article
            key={item.key}
            className="flex flex-col justify-between rounded-xl border border-[#E5E5E3] bg-white p-5"
          >
            <div className="space-y-3">
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] text-[#111827]">
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#71717A]">
                    {item.subtitle}
                  </p>
                  <h3 className="text-sm font-semibold text-[#18181B]">
                    {lens.judul}
                  </h3>
                </div>
              </div>

              <p className="font-legal-serif text-[14.5px] leading-relaxed text-[#18181B]">
                {lens.ringkasan}
              </p>

              {lens.poin_kritis.length > 0 && (
                <ul className="space-y-1.5 border-t border-[#E5E5E3] pt-3 text-xs leading-relaxed text-[#52525B]">
                  {lens.poin_kritis.map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#111827]" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-4 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                Rekomendasi Kunci
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#18181B]">
                {lens.rekomendasi}
              </p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
