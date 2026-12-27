"use client";

import React from "react";
import type { LegalDivision, LitigationSubMode } from "@/types/legal";

const DIVISIONS: { id: LegalDivision; desc: string }[] = [
  { id: "Legal Corporate", desc: "PT, RUPS, M&A & Governance" },
  { id: "Legal Operation", desc: "Compliance, SLA & SOP" },
  { id: "Legal Litigasi", desc: "Perdata, Pidana & Arbitrase" },
  { id: "Chief Legal Counsel", desc: "Keputusan Direksi & Bisnis" },
];

const LITIGATION_SUBMODES: LitigationSubMode[] = [
  "Perdata",
  "Pidana Korporasi",
  "Non-Litigasi",
];

interface DivisionSelectorProps {
  division: LegalDivision;
  litigationSubMode: LitigationSubMode;
  onChangeDivision: (division: LegalDivision) => void;
  onChangeLitigationSubMode: (subMode: LitigationSubMode) => void;
}

export function DivisionSelector({
  division,
  litigationSubMode,
  onChangeDivision,
  onChangeLitigationSubMode,
}: DivisionSelectorProps) {
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {DIVISIONS.map((d) => {
          const active = division === d.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => onChangeDivision(d.id)}
              className={`rounded-lg border px-3 py-2 text-left transition ${
                active
                  ? "border-[#111827] bg-[#111827] text-white"
                  : "border-[#E5E5E3] bg-white text-[#18181B] hover:border-[#D4D4D0]"
              }`}
            >
              <p className="text-xs font-semibold">{d.id}</p>
              <p
                className={`mt-0.5 text-[11px] ${
                  active ? "text-zinc-300" : "text-[#71717A]"
                }`}
              >
                {d.desc}
              </p>
            </button>
          );
        })}
      </div>

      {division === "Legal Litigasi" && (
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
                  ? "border-[#111827] bg-[#111827] text-white"
                  : "border-[#E5E5E3] bg-[#F8F8F7] text-[#52525B] hover:text-[#18181B]"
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
