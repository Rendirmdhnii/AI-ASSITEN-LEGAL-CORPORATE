import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  PARTNER_LAW_FIRMS,
  type PartnerLawFirm,
} from "@/lib/partner-lawyers";
import type {
  LegalSpecialtyId,
  PracticeGroupId,
} from "@/lib/legal-practice-taxonomy";

export const runtime = "nodejs";

function toCoreFirmRow(f: PartnerLawFirm) {
  return {
    id: f.id,
    name: f.name,
    law_firm: f.lawFirm,
    city: f.city,
    province: f.province,
    bar_association: f.barAssociation,
    license_status: f.licenseStatus,
    experience_years: f.experienceYears,
    rating: f.rating,
    completed_sessions: f.completedSessions,
    response_sla_minutes: f.responseSlaMinutes,
    status: f.status,
    languages: f.languages,
    specialties: f.specialties,
    education: f.education,
    bio: f.bio,
    pricing_packages: f.pricingPackages,
    is_active: true,
  };
}

function toExtendedFirmRow(f: PartnerLawFirm) {
  return {
    ...toCoreFirmRow(f),
    firm_type: f.firmType,
    practice_groups: f.practiceGroups,
    specialty_ids: f.specialtyIds,
    team_advocates: f.teamAdvocates,
    branches: f.branches,
  };
}

function mergeRowWithCatalog(row: Record<string, unknown>): PartnerLawFirm | null {
  const catalog = PARTNER_LAW_FIRMS.find((p) => p.id === row.id);
  if (!catalog) return null;

  return {
    ...catalog,
    name: String(row.name ?? catalog.name),
    lawFirm: String(row.law_firm ?? catalog.lawFirm),
    firmType: String(row.firm_type ?? catalog.firmType),
    city: String(row.city ?? catalog.city),
    branches: Array.isArray(row.branches)
      ? (row.branches as string[])
      : catalog.branches,
    province: String(row.province ?? catalog.province),
    barAssociation:
      (row.bar_association as PartnerLawFirm["barAssociation"]) ??
      catalog.barAssociation,
    experienceYears: Number(row.experience_years ?? catalog.experienceYears),
    rating: Number(row.rating ?? catalog.rating),
    completedSessions: Number(
      row.completed_sessions ?? catalog.completedSessions
    ),
    responseSlaMinutes: Number(
      row.response_sla_minutes ?? catalog.responseSlaMinutes
    ),
    status: (row.status as PartnerLawFirm["status"]) ?? catalog.status,
    practiceGroups: Array.isArray(row.practice_groups)
      ? (row.practice_groups as PracticeGroupId[])
      : catalog.practiceGroups,
    specialtyIds: Array.isArray(row.specialty_ids)
      ? (row.specialty_ids as LegalSpecialtyId[])
      : catalog.specialtyIds,
    teamAdvocates: Array.isArray(row.team_advocates)
      ? (row.team_advocates as PartnerLawFirm["teamAdvocates"])
      : catalog.teamAdvocates,
    bio: String(row.bio ?? catalog.bio),
  };
}

export async function GET() {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json({
      source: "local_fallback",
      lawyers: PARTNER_LAW_FIRMS,
    });
  }

  try {
    const { data: existing, error: readErr } = await sb
      .from("partner_lawyers")
      .select("*")
      .eq("is_active", true)
      .order("rating", { ascending: false });

    if (readErr) {
      return NextResponse.json({
        source: "local_fallback",
        lawyers: PARTNER_LAW_FIRMS,
      });
    }

    const firmIds = new Set(PARTNER_LAW_FIRMS.map((f) => f.id));
    const existingFirmRows = (existing ?? []).filter((r) =>
      firmIds.has(String(r.id))
    );

    if (existingFirmRows.length < PARTNER_LAW_FIRMS.length) {
      // Try extended columns first; gracefully fall back to core columns if DB not yet migrated
      const { error: extErr } = await sb
        .from("partner_lawyers")
        .upsert(PARTNER_LAW_FIRMS.map(toExtendedFirmRow), { onConflict: "id" });

      if (extErr) {
        await sb
          .from("partner_lawyers")
          .upsert(PARTNER_LAW_FIRMS.map(toCoreFirmRow), { onConflict: "id" });
      }

      const { data: seeded } = await sb
        .from("partner_lawyers")
        .select("*")
        .eq("is_active", true)
        .order("rating", { ascending: false });

      const merged = (seeded ?? [])
        .map(mergeRowWithCatalog)
        .filter((x): x is PartnerLawFirm => x !== null);

      return NextResponse.json({
        source: "supabase",
        lawyers: merged.length > 0 ? merged : PARTNER_LAW_FIRMS,
      });
    }

    const merged = existingFirmRows
      .map(mergeRowWithCatalog)
      .filter((x): x is PartnerLawFirm => x !== null);

    return NextResponse.json({
      source: "supabase",
      lawyers: merged.length > 0 ? merged : PARTNER_LAW_FIRMS,
    });
  } catch {
    return NextResponse.json({
      source: "local_fallback",
      lawyers: PARTNER_LAW_FIRMS,
    });
  }
}
