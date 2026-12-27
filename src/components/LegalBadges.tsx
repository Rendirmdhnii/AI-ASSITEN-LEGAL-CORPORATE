"use client";

import type {
  ComplianceStatus,
  RedlineDecisionStatus,
  RiskLevel,
} from "@/types/legal";

export function riskLabelId(level: RiskLevel): string {
  switch (level) {
    case "Critical":
      return "Kritis";
    case "High":
      return "Tinggi";
    case "Moderate":
      return "Sedang";
    case "Low":
      return "Rendah";
  }
}

export function RiskPill({ level }: { level: RiskLevel }) {
  const styles: Record<RiskLevel, string> = {
    Critical: "bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]",
    High: "bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]",
    Moderate: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
    Low: "bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]",
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${styles[level]}`}
    >
      {riskLabelId(level)}
    </span>
  );
}

export function RiskScorePill({
  score,
  level,
}: {
  score: number;
  level: RiskLevel;
}) {
  const styles: Record<RiskLevel, string> = {
    Critical: "bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]",
    High: "bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]",
    Moderate: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
    Low: "bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]",
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold ${styles[level]}`}
    >
      Skor Risiko: {score}/100 — Risiko {riskLabelId(level)}
    </span>
  );
}

export function CompliancePill({ status }: { status: ComplianceStatus }) {
  const styles: Record<ComplianceStatus, string> = {
    Patuh: "bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]",
    "Perlu Perhatian": "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
    "Tidak Patuh": "bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]",
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export function DecisionPill({ status }: { status: RedlineDecisionStatus }) {
  if (status === "pending") return null;

  const map: Record<
    Exclude<RedlineDecisionStatus, "pending">,
    { label: string; style: string }
  > = {
    approved: {
      label: "Disetujui",
      style: "bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]",
    },
    edited: {
      label: "Disetujui (Diedit)",
      style: "bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]",
    },
    rejected: {
      label: "Diabaikan",
      style: "bg-[#F4F4F5] text-[#52525B] border-[#E4E4E7]",
    },
  };

  const current = map[status];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${current.style}`}
    >
      {current.label}
    </span>
  );
}
