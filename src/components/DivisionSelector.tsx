"use client";

import React from "react";
import { ShieldCheck } from "lucide-react";
import { INSTITUTION_CONTEXT_CONFIG } from "@/lib/institution-context";
import type { InstitutionType, LitigationSubMode } from "@/types/legal";

const LITIGATION_SUBMODES: LitigationSubMode[] = [
  "Perdata",
  "Pidana Korporasi",
  "Non-Litigasi",
];

interface DivisionSelectorProps {
  institution: InstitutionType;
  subContextId: string;
  chiefCounselReview: boolean;
  litigationSubMode: LitigationSubMode;
  onChangeSubContext: (id: string) => void;
  onToggleChiefCounsel: (enabled: boolean) => void;
  onChangeLitigationSubMode: (subMode: LitigationSubMode) => void;
}

export function DivisionSelector({
  institution,
  subContextId,
  chiefCounselReview,
  litigationSubMode,
  onChangeSubContext,
  onToggleChiefCounsel,
  onChangeLitigationSubMode,
}: DivisionSelectorProps) {
  const config = INSTITUTION_CONTEXT_CONFIG[institution];
  const isPerusahaan = institution === "perusahaan";

  return (
    <div className="space-y-2.5">
      <div>
        <p className="text-xs font-semibold text-[#18181B]">
          {isPerusahaan
            ? "Lensa Analisis AI (Berlaku saat Memeriksa / Menyusun Draf)"
            : config.sectionLabel}
        </p>
        {isPerusahaan && (
          <p className="mt-0.5 text-[11px] leading-relaxed text-[#71717A]">
            Daftar berkas di bawah mengikuti modul yang dibuka. Pilihan divisi
            ini mengatur sudut pandang pemeriksaan &amp; output AI.
          </p>
        )}
      </div>

      {/* Perusahaan: Chief Legal Counsel Leadership / Supervisory Layer ABOVE 3 Divisions */}
      {isPerusahaan && config.hasChiefCounselLayer && (
        <div>
          <div
            className={`flex flex-col gap-3 rounded-xl border p-3.5 transition sm:flex-row sm:items-center sm:justify-between ${
              chiefCounselReview
                ? "border-[#1D4ED8] bg-[#EFF6FF] shadow-xs"
                : "border-[#DCE4EF] bg-[#0B2545]/[0.03]"
            }`}
          >
            <div className="flex items-start gap-2.5">
              <ShieldCheck
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  chiefCounselReview ? "text-[#1D4ED8]" : "text-[#0B2545]"
                }`}
                strokeWidth={1.85}
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-semibold text-[#0B2545]">
                    Chief Legal Counsel
                  </p>
                  <span className="rounded border border-[#BFDBFE] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
                    Lapisan Pimpinan
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#475569]">
                  Pimpinan &amp; Supervisi 3 Divisi (Perspektif Direksi, Dampak
                  Finansial &amp; Rekomendasi Go / No-Go)
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <span className="text-[11px] font-medium text-[#0B2545]">
                Aktifkan Tinjauan Pimpinan (CLC)
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={chiefCounselReview}
                aria-label="Aktifkan Tinjauan Pimpinan Chief Legal Counsel"
                onClick={() => onToggleChiefCounsel(!chiefCounselReview)}
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${
                  chiefCounselReview ? "bg-[#1D4ED8]" : "bg-[#CBD5E1]"
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${
                    chiefCounselReview ? "translate-x-4.5" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Subtle Hairline Hierarchy Connector on Desktop */}
          <div className="hidden flex-col items-center sm:flex" aria-hidden="true">
            <div className="h-3 w-px bg-[#D4D4D0]" />
            <div className="h-px w-2/3 bg-[#D4D4D0]" />
            <div className="flex w-2/3 justify-between">
              <div className="h-2.5 w-px bg-[#D4D4D0]" />
              <div className="h-2.5 w-px bg-[#D4D4D0]" />
              <div className="h-2.5 w-px bg-[#D4D4D0]" />
            </div>
          </div>
        </div>
      )}

      {/* Peer Sub-Context Cards (3 columns for Perusahaan, responsive 2-3 cols for others) */}
      <div
        className={`grid gap-2 ${
          isPerusahaan
            ? "grid-cols-1 sm:grid-cols-3"
            : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
        }`}
      >
        {config.options.map((opt) => {
          const active = subContextId === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeSubContext(opt.id)}
              className={`rounded-lg border px-3.5 py-2.5 text-left transition ${
                active
                  ? "border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-xs"
                  : "border-[#DCE4EF] bg-white text-[#0B2545] hover:border-[#1D4ED8]/40 hover:bg-[#EFF6FF]/40"
              }`}
            >
              <p className="text-xs font-semibold leading-snug">{opt.label}</p>
              <p
                className={`mt-0.5 text-[11px] leading-snug ${
                  active ? "text-[#DBEAFE]" : "text-[#64748B]"
                }`}
              >
                {opt.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Sub-pills ONLY when Perusahaan -> Legal Litigasi is selected */}
      {isPerusahaan && subContextId === "legal_litigasi" && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E5E5E3] bg-white px-3 py-2">
          <span className="text-xs font-medium text-[#71717A]">
            Fokus Litigasi:
          </span>
          {LITIGATION_SUBMODES.map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeLitigationSubMode(mode)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                litigationSubMode === mode
                  ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                  : "border-[#DCE4EF] bg-[#F4F7FB] text-[#475569] hover:text-[#1D4ED8]"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
