import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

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
      fullName?: string;
      barAssociation?: string;
      licenseNumber?: string;
      city?: string;
      specialties?: string | string[];
      proposedRate30?: number;
      proposedRate60?: number;
      bankAccountInfo?: string;
      ktpaUrl?: string;
      basUrl?: string;
    };

    const fullName = (body.fullName || "").trim();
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
      : String(body.specialties || "Hukum Bisnis & Litigasi")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

    const { data, error } = await sb
      .from("advocate_applications")
      .insert({
        full_name: fullName,
        bar_association: (body.barAssociation || "PERADI").trim(),
        license_number: licenseNumber,
        city,
        specialties: specialtiesArr,
        rate_30_min: Number(body.proposedRate30 || 100_000),
        rate_60_min: Number(body.proposedRate60 || 190_000),
        bank_account: (body.bankAccountInfo || "").trim() || null,
        ktpa_url: body.ktpaUrl || null,
        bas_url: body.basUrl || null,
        status: "pending",
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: "Pendaftaran belum dapat disimpan. Silakan coba kembali." },
        { status: 500 }
      );
    }

    return NextResponse.json({ source: "supabase", application: data });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kendala saat mengirim pendaftaran mitra." },
      { status: 500 }
    );
  }
}
