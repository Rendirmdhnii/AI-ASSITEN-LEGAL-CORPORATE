import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { PARTNER_LAWYERS, type PartnerLawyer } from "@/lib/partner-lawyers";

export const runtime = "nodejs";

function toLawyerRow(l: PartnerLawyer) {
  return {
    id: l.id,
    name: l.name,
    law_firm: l.lawFirm,
    city: l.city,
    province: l.province,
    bar_association: l.barAssociation,
    license_status: l.licenseStatus,
    experience_years: l.experienceYears,
    rating: l.rating,
    completed_sessions: l.completedSessions,
    response_sla_minutes: l.responseSlaMinutes,
    status: l.status,
    languages: l.languages,
    specialties: l.specialties,
    education: l.education,
    bio: l.bio,
    pricing_packages: l.pricingPackages,
    is_active: true,
  };
}

function mergeRowWithCatalog(row: Record<string, unknown>): PartnerLawyer {
  const fallback =
    PARTNER_LAWYERS.find((p) => p.id === row.id) ?? PARTNER_LAWYERS[0];
  return {
    ...fallback,
    id: String(row.id ?? fallback.id),
    name: String(row.name ?? fallback.name),
    lawFirm: String(row.law_firm ?? fallback.lawFirm),
    city: String(row.city ?? fallback.city),
    province: String(row.province ?? fallback.province),
    barAssociation: (row.bar_association as PartnerLawyer["barAssociation"]) ?? fallback.barAssociation,
    licenseStatus: "Terverifikasi Mitra",
    experienceYears: Number(row.experience_years ?? fallback.experienceYears),
    rating: Number(row.rating ?? fallback.rating),
    completedSessions: Number(row.completed_sessions ?? fallback.completedSessions),
    responseSlaMinutes: Number(
      row.response_sla_minutes ?? fallback.responseSlaMinutes
    ),
    status: (row.status as PartnerLawyer["status"]) ?? fallback.status,
    languages: Array.isArray(row.languages)
      ? (row.languages as string[])
      : fallback.languages,
    specialties: Array.isArray(row.specialties)
      ? (row.specialties as string[])
      : fallback.specialties,
    education: String(row.education ?? fallback.education),
    bio: String(row.bio ?? fallback.bio),
    pricingPackages: Array.isArray(row.pricing_packages)
      ? (row.pricing_packages as PartnerLawyer["pricingPackages"])
      : fallback.pricingPackages,
  };
}

export async function GET() {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json({
      source: "local_fallback",
      lawyers: PARTNER_LAWYERS,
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
        lawyers: PARTNER_LAWYERS,
      });
    }

    if (!existing || existing.length === 0) {
      const seedRows = PARTNER_LAWYERS.map(toLawyerRow);
      await sb
        .from("partner_lawyers")
        .upsert(seedRows, { onConflict: "id" });

      const { data: seeded } = await sb
        .from("partner_lawyers")
        .select("*")
        .eq("is_active", true)
        .order("rating", { ascending: false });

      return NextResponse.json({
        source: "supabase",
        lawyers:
          seeded && seeded.length > 0
            ? seeded.map(mergeRowWithCatalog)
            : PARTNER_LAWYERS,
      });
    }

    return NextResponse.json({
      source: "supabase",
      lawyers: existing.map(mergeRowWithCatalog),
    });
  } catch {
    return NextResponse.json({
      source: "local_fallback",
      lawyers: PARTNER_LAWYERS,
    });
  }
}
