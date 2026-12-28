import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { calculatePartnerPayout } from "@/lib/consultation-pricing";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json(
      { error: "Layanan pendaftaran daring belum aktif.", fallback: true },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      providerType?: "law_firm" | "individual";
      fullName?: string;
      lawFirmName?: string;
      barAssociation?: string;
      licenseNumber?: string;
      city?: string;
      specialties?: string | string[];
      practiceGroups?: string[];
      specialtyIds?: string[];
      proposedRate30?: number;
      proposedRate60?: number;
      bankAccountInfo?: string;
      ktpaUrl?: string;
      basUrl?: string;
    };

    const fullName = (body.fullName || "").trim();
    const lawFirmName = (body.lawFirmName || "").trim();
    const licenseNumber = (body.licenseNumber || "").trim();
    const city = (body.city || "").trim();

    if (!fullName || !licenseNumber || !city) {
      return NextResponse.json(
        { error: "Nama lengkap, nomor lisensi, dan domisili wajib diisi." },
        { status: 400 }
      );
    }

    const specialtiesArr = Array.isArray(body.specialties)
      ? body.specialties
      : String(body.specialties || "Korporasi, Perdata")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

    const corePayload = {
      full_name: lawFirmName ? `${fullName} (${lawFirmName})` : fullName,
      bar_association: (body.barAssociation || "PERADI").trim(),
      license_number: licenseNumber,
      city,
      specialties: specialtiesArr,
      rate_30_min: Number(body.proposedRate30 || 120_000),
      rate_60_min: Number(body.proposedRate60 || 220_000),
      bank_account: (body.bankAccountInfo || "").trim() || null,
      ktpa_url: body.ktpaUrl || null,
      bas_url: body.basUrl || null,
      status: "pending",
    };

    const providerType =
      body.providerType === "law_firm" ? "law_firm" : "individual";
    const extendedPayload = {
      ...corePayload,
      provider_type: providerType,
      law_firm_name:
        providerType === "law_firm" ? lawFirmName || null : "Praktik Mandiri",
      practice_groups: Array.isArray(body.practiceGroups)
        ? body.practiceGroups
        : [],
      specialty_ids: Array.isArray(body.specialtyIds) ? body.specialtyIds : [],
    };

    // Try extended columns first; fall back seamlessly to core columns if DB not yet migrated
    let result = await sb
      .from("advocate_applications")
      .insert(extendedPayload)
      .select("*")
      .single();

    if (result.error) {
      result = await sb
        .from("advocate_applications")
        .insert(corePayload)
        .select("*")
        .single();
    }

    if (result.error || !result.data) {
      return NextResponse.json(
        { error: "Pendaftaran belum dapat disimpan. Silakan coba kembali." },
        { status: 500 }
      );
    }

    const payout30 = calculatePartnerPayout({
      providerType,
      rateIdr: corePayload.rate_30_min,
      serviceKind: "chat_30",
    });
    const payout60 = calculatePartnerPayout({
      providerType,
      rateIdr: corePayload.rate_60_min,
      serviceKind: "chat_60",
    });

    return NextResponse.json({
      source: "supabase",
      application: result.data,
      payoutPreview: {
        partnerSharePct: payout30.partnerSharePct,
        platformFeePct: payout30.platformFeePct,
        net30Idr: payout30.partnerNetIdr,
        net60Idr: payout60.partnerNetIdr,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kendala saat mengirim pendaftaran mitra." },
      { status: 500 }
    );
  }
}
