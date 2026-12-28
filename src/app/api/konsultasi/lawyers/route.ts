import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  ALL_PARTNER_PROVIDERS,
  type PartnerLawFirm,
  type ProviderType,
} from "@/lib/partner-lawyers";
import type {
  LegalSpecialtyId,
  PracticeGroupId,
} from "@/lib/legal-practice-taxonomy";

export const runtime = "nodejs";

function toCoreProviderRow(f: PartnerLawFirm) {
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

function toExtendedProviderRow(f: PartnerLawFirm) {
  return {
    ...toCoreProviderRow(f),
    provider_type: f.providerType,
    firm_type: f.firmType,
    practice_groups: f.practiceGroups,
    specialty_ids: f.specialtyIds,
    team_advocates: f.teamAdvocates,
    branches: f.branches,
  };
}

function mergeRowWithCatalog(
  row: Record<string, unknown>
): PartnerLawFirm | null {
  const catalog = ALL_PARTNER_PROVIDERS.find((p) => p.id === row.id);
  if (!catalog) return null;

  return {
    ...catalog,
    providerType:
      (row.provider_type as ProviderType) ?? catalog.providerType,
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
      lawyers: ALL_PARTNER_PROVIDERS,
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
        lawyers: ALL_PARTNER_PROVIDERS,
      });
    }

    const catalogIds = new Set(ALL_PARTNER_PROVIDERS.map((f) => f.id));
    const existingCatalogRows = (existing ?? []).filter((r) =>
      catalogIds.has(String(r.id))
    );

    // Seed all 16 providers (8 Law Firms + 8 Solo Advocates) if any are missing
    if (existingCatalogRows.length < ALL_PARTNER_PROVIDERS.length) {
      const { error: extErr } = await sb
        .from("partner_lawyers")
        .upsert(ALL_PARTNER_PROVIDERS.map(toExtendedProviderRow), {
          onConflict: "id",
        });

      if (extErr) {
        await sb
          .from("partner_lawyers")
          .upsert(ALL_PARTNER_PROVIDERS.map(toCoreProviderRow), {
            onConflict: "id",
          });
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
        lawyers: merged.length > 0 ? merged : ALL_PARTNER_PROVIDERS,
      });
    }

    const merged = existingCatalogRows
      .map(mergeRowWithCatalog)
      .filter((x): x is PartnerLawFirm => x !== null);

    return NextResponse.json({
      source: "supabase",
      lawyers: merged.length > 0 ? merged : ALL_PARTNER_PROVIDERS,
    });
  } catch {
    return NextResponse.json({
      source: "local_fallback",
      lawyers: ALL_PARTNER_PROVIDERS,
    });
  }
}
