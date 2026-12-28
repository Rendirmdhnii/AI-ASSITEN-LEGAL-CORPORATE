import type { PricingPackageId, ProviderType } from "@/lib/partner-lawyers";

/**
 * Flat client escrow & payment gateway admin fee (IDR).
 * Ensures LexaNusa's 20%–25% platform technology fee remains net.
 */
export const CLIENT_ESCROW_ADMIN_FEE_IDR = 5_000;

export const MIN_PLATFORM_FEE_PCT = 20;

export const CONSULTATION_FEE_SCHEDULE = {
  individual: {
    partnerSharePct: 75,
    platformFeePct: 25,
    label: "Advokat Perseorangan (Sesi 30 & 60 Mnt)",
  },
  law_firm: {
    partnerSharePct: 78,
    platformFeePct: 22,
    label: "Kantor Hukum / Law Firm (Sesi 30 & 60 Mnt)",
  },
  doc_review_corporate: {
    partnerSharePct: 80,
    platformFeePct: 20,
    label: "Telaah Dokumen & Pendampingan Korporasi",
  },
} as const;

export type ConsultationServiceKind =
  | PricingPackageId
  | "session_30"
  | "session_60";

export interface PartnerPayoutBreakdown {
  rateIdr: number;
  partnerSharePct: number;
  platformFeePct: number;
  partnerNetIdr: number;
  platformFeeIdr: number;
  clientEscrowAdminFeeIdr: number;
  clientTotalIdr: number;
}

/**
 * Calculates the exact net partner payout and LexaNusa platform technology fee.
 * Enforces the defensive minimum guard: platformFeePct is NEVER below 20%.
 */
export function calculatePartnerPayout(params: {
  providerType: ProviderType;
  rateIdr: number;
  serviceKind?: ConsultationServiceKind;
}): PartnerPayoutBreakdown {
  const safeRate = Math.max(0, Math.round(Number(params.rateIdr) || 0));
  const isDocOrCorporate =
    params.serviceKind === "doc_review" ||
    params.serviceKind === "corporate_retainer";

  const rawTier = isDocOrCorporate
    ? CONSULTATION_FEE_SCHEDULE.doc_review_corporate
    : params.providerType === "law_firm"
      ? CONSULTATION_FEE_SCHEDULE.law_firm
      : CONSULTATION_FEE_SCHEDULE.individual;

  const platformFeePct = Math.max(MIN_PLATFORM_FEE_PCT, rawTier.platformFeePct);
  const partnerSharePct = 100 - platformFeePct;

  const platformFeeIdr = Math.round((safeRate * platformFeePct) / 100);
  const partnerNetIdr = Math.max(0, safeRate - platformFeeIdr);
  const clientEscrowAdminFeeIdr =
    safeRate > 0 ? CLIENT_ESCROW_ADMIN_FEE_IDR : 0;
  const clientTotalIdr = safeRate + clientEscrowAdminFeeIdr;

  return {
    rateIdr: safeRate,
    partnerSharePct,
    platformFeePct,
    partnerNetIdr,
    platformFeeIdr,
    clientEscrowAdminFeeIdr,
    clientTotalIdr,
  };
}
