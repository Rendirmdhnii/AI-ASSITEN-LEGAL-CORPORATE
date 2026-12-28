import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  ALL_PARTNER_PROVIDERS,
  type PricingPackageId,
} from "@/lib/partner-lawyers";
import { calculatePartnerPayout } from "@/lib/consultation-pricing";

export const runtime = "nodejs";

function generateTicketCode(): string {
  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const rand = String(Math.floor(100 + Math.random() * 900));
  return `LXN-KONSUL-${ymd}-${rand}`;
}

export async function GET(req: NextRequest) {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json(
      { source: "local_fallback", sessions: [], session: null },
      { status: 200 }
    );
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id")?.trim();
  const ticket = searchParams.get("ticket")?.trim();

  try {
    if (id || ticket) {
      const query = sb.from("consultation_sessions").select("*");
      const { data: sessionRow, error } = id
        ? await query.eq("id", id).maybeSingle()
        : await query.eq("ticket_code", ticket!).maybeSingle();

      if (error || !sessionRow) {
        return NextResponse.json(
          { error: "Sesi konsultasi tidak ditemukan." },
          { status: 404 }
        );
      }

      const { data: msgRows } = await sb
        .from("consultation_messages")
        .select("*")
        .eq("session_id", sessionRow.id)
        .order("created_at", { ascending: true });

      return NextResponse.json({
        source: "supabase",
        session: sessionRow,
        messages: msgRows ?? [],
      });
    }

    const { data: list, error: listErr } = await sb
      .from("consultation_sessions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20);

    if (listErr) {
      return NextResponse.json(
        { source: "local_fallback", sessions: [] },
        { status: 200 }
      );
    }

    return NextResponse.json({
      source: "supabase",
      sessions: list ?? [],
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memuat data sesi konsultasi." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json(
      { error: "Layanan sinkronisasi belum aktif.", fallback: true },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      id?: string;
      ticketCode?: string;
      lawyerId?: string;
      lawyerName?: string;
      lawyerFirm?: string;
      clientName?: string;
      packageId?: string;
      packageName?: string;
      durationMinutes?: number;
      priceIdr?: number;
      platformFeeIdr?: number;
      totalIdr?: number;
      paymentMethod?: string;
      caseTopic?: string;
      opposingParty?: string;
    };

    const lawyerId = (body.lawyerId || "").trim();
    const caseTopic = (body.caseTopic || "").trim();
    if (!lawyerId || !caseTopic) {
      return NextResponse.json(
        { error: "Data advokat dan topik perkara wajib diisi." },
        { status: 400 }
      );
    }

    // Ensure partner_lawyers row exists for FK integrity
    const catalogLawyer = ALL_PARTNER_PROVIDERS.find((l) => l.id === lawyerId);
    const providerType = catalogLawyer?.providerType ?? "individual";
    const pkgId = (body.packageId || "chat_30") as PricingPackageId;
    const payout = calculatePartnerPayout({
      providerType,
      rateIdr: Number(body.priceIdr || 0),
      serviceKind: pkgId,
    });
    if (catalogLawyer) {
      await sb.from("partner_lawyers").upsert(
        {
          id: catalogLawyer.id,
          name: catalogLawyer.name,
          law_firm: catalogLawyer.lawFirm,
          city: catalogLawyer.city,
          province: catalogLawyer.province,
          bar_association: catalogLawyer.barAssociation,
          license_status: catalogLawyer.licenseStatus,
          experience_years: catalogLawyer.experienceYears,
          rating: catalogLawyer.rating,
          completed_sessions: catalogLawyer.completedSessions,
          response_sla_minutes: catalogLawyer.responseSlaMinutes,
          status: catalogLawyer.status,
          languages: catalogLawyer.languages,
          specialties: catalogLawyer.specialties,
          education: catalogLawyer.education,
          bio: catalogLawyer.bio,
          pricing_packages: catalogLawyer.pricingPackages,
          is_active: true,
        },
        { onConflict: "id" }
      );
    }

    const sessionId =
      body.id?.trim() ||
      `ses-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const ticketCode = body.ticketCode?.trim() || generateTicketCode();
    const durationMinutes = Math.max(15, Number(body.durationMinutes || 30));
    const startedAt = new Date().toISOString();
    const expiresAt = new Date(
      Date.now() + durationMinutes * 60 * 1000
    ).toISOString();

    const lawyerName =
      body.lawyerName?.trim() || catalogLawyer?.name || "Advokat Mitra LexaNusa";
    const lawyerFirm =
      body.lawyerFirm?.trim() || catalogLawyer?.lawFirm || "Kantor Hukum Mitra";
    const clientName = body.clientName?.trim() || "Klien LexaNusa";
    const paymentMethod = body.paymentMethod?.trim() || "qris";

    const { data: insertedSession, error: insertErr } = await sb
      .from("consultation_sessions")
      .insert({
        id: sessionId,
        ticket_code: ticketCode,
        lawyer_id: lawyerId,
        lawyer_name: lawyerName,
        lawyer_firm: lawyerFirm,
        client_name: clientName,
        package_id: pkgId,
        package_name: body.packageName || "Konsultasi Cepat (30 Menit)",
        duration_minutes: durationMinutes,
        price_idr: payout.rateIdr,
        platform_fee_idr: payout.platformFeeIdr,
        total_idr: payout.clientTotalIdr,
        payment_method: paymentMethod,
        payment_status: "paid",
        case_topic: caseTopic,
        opposing_party: body.opposingParty?.trim() || null,
        conflict_check_passed: true,
        status: "active",
        started_at: startedAt,
        expires_at: expiresAt,
      })
      .select("*")
      .single();

    if (insertErr || !insertedSession) {
      return NextResponse.json(
        { error: "Gagal membuat sesi konsultasi baru." },
        { status: 500 }
      );
    }

    // Deduct 1 session if paid via Corporate Quota
    if (
      paymentMethod === "corporate_quota" ||
      paymentMethod === "Kuota Korporasi"
    ) {
      const { data: walletRow } = await sb
        .from("corporate_wallets")
        .select("*")
        .eq("id", "default-corp")
        .maybeSingle();

      if (walletRow) {
        const nextRemaining = Math.max(
          0,
          Number(walletRow.remaining_sessions || 0) - 1
        );
        const nextUsedBudget =
          Number(walletRow.used_budget_idr || 0) + Number(body.totalIdr || 0);
        await sb
          .from("corporate_wallets")
          .update({
            remaining_sessions: nextRemaining,
            used_budget_idr: nextUsedBudget,
            updated_at: new Date().toISOString(),
          })
          .eq("id", "default-corp");
      }
    }

    // Insert initial system & lawyer welcome messages
    const nowMs = Date.now();
    const initialMessages = [
      {
        id: `msg-sys-${nowMs}`,
        session_id: sessionId,
        sender_role: "system",
        sender_name: "Sistem LexaNusa",
        message_type: "text",
        content: `Sesi konsultasi resmi dibuka (${ticketCode}). Percakapan ini dilindungi kerahasiaan Klien–Advokat sesuai Pasal 19 UU Advokat No. 18/2003 dan UU PDP No. 27/2022.`,
        created_at: new Date(nowMs).toISOString(),
      },
      {
        id: `msg-law-${nowMs + 10}`,
        session_id: sessionId,
        sender_role: "lawyer",
        sender_name: lawyerName,
        message_type: "text",
        content: `Halo ${clientName}, saya ${lawyerName}. Cek benturan kepentingan dinyatakan bersih. Silakan sampaikan kronologi singkat mengenai "${caseTopic}" melalui chat teks, Pesan Suara, atau lampirkan foto/dokumen terkait.`,
        created_at: new Date(nowMs + 10).toISOString(),
      },
    ];

    const { data: msgRows } = await sb
      .from("consultation_messages")
      .insert(initialMessages)
      .select("*");

    return NextResponse.json({
      source: "supabase",
      session: insertedSession,
      messages: msgRows ?? initialMessages,
    });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kendala saat membuka sesi konsultasi." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json(
      { error: "Layanan sinkronisasi belum aktif.", fallback: true },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      id?: string;
      action?: "extend_minutes" | "end_session" | "submit_rating" | "update_status";
      extendMinutes?: number;
      rating?: number;
      reviewText?: string;
      status?: string;
    };

    const id = (body.id || "").trim();
    if (!id) {
      return NextResponse.json(
        { error: "ID sesi wajib disertakan." },
        { status: 400 }
      );
    }

    const { data: current, error: fetchErr } = await sb
      .from("consultation_sessions")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr || !current) {
      return NextResponse.json(
        { error: "Sesi konsultasi tidak ditemukan." },
        { status: 404 }
      );
    }

    const patch: Record<string, unknown> = {};

    if (body.action === "extend_minutes") {
      const addMins = Math.max(15, Number(body.extendMinutes || 30));
      const baseMs = Math.max(
        Date.now(),
        new Date(current.expires_at).getTime()
      );
      patch.duration_minutes = Number(current.duration_minutes || 30) + addMins;
      patch.expires_at = new Date(baseMs + addMins * 60 * 1000).toISOString();
    } else if (body.action === "end_session" || body.action === "submit_rating") {
      patch.status = "completed";
      patch.ended_at = new Date().toISOString();
      if (typeof body.rating === "number" && body.rating >= 1 && body.rating <= 5) {
        patch.rating = Math.round(body.rating);
      }
      if (typeof body.reviewText === "string") {
        patch.review_text = body.reviewText.trim() || null;
      }
    } else if (body.action === "update_status" && body.status) {
      patch.status = body.status;
    }

    const { data: updated, error: updErr } = await sb
      .from("consultation_sessions")
      .update(patch)
      .eq("id", id)
      .select("*")
      .single();

    if (updErr || !updated) {
      return NextResponse.json(
        { error: "Gagal memperbarui status sesi." },
        { status: 500 }
      );
    }

    return NextResponse.json({ source: "supabase", session: updated });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kendala saat memperbarui sesi." },
      { status: 500 }
    );
  }
}
