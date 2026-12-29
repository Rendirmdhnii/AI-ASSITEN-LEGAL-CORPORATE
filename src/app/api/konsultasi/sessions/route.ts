import { NextRequest, NextResponse } from "next/server";
import {
  generateSessionAccessToken,
  getSupabaseAdmin,
  verifySessionAccessToken,
} from "@/lib/supabase-admin";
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

function sanitizeSessionForRole(
  row: Record<string, unknown>,
  role: "client" | "lawyer"
): Record<string, unknown> {
  const copy = { ...row };
  // Never expose lawyer_access_token to a client-only token or vice versa
  if (role === "client") {
    delete copy.lawyer_access_token;
  } else {
    delete copy.client_access_token;
  }
  return copy;
}

export async function GET(req: NextRequest) {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json(
      { source: "local_fallback", session: null },
      { status: 200 }
    );
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id")?.trim() || "";
  const ticket = searchParams.get("ticket")?.trim() || "";
  const token =
    searchParams.get("token")?.trim() ||
    req.headers.get("x-session-token")?.trim() ||
    "";

  // Security: NEVER allow unauthenticated listing of other users' sessions!
  if (!id && !ticket) {
    return NextResponse.json(
      {
        error:
          "Akses daftar sesi lintas pengguna dibatasi demi kerahasiaan Klien–Advokat (Pasal 19 UU No. 18/2003).",
      },
      { status: 401 }
    );
  }

  if (!token) {
    return NextResponse.json(
      { error: "Token akses sesi diperlukan untuk membuka ruang konsultasi." },
      { status: 401 }
    );
  }

  try {
    let targetId = id;
    if (!targetId && ticket) {
      const { data: byTicket } = await sb
        .from("consultation_sessions")
        .select("id")
        .eq("ticket_code", ticket)
        .maybeSingle();
      targetId = byTicket?.id ? String(byTicket.id) : "";
    }

    if (!targetId) {
      return NextResponse.json(
        { error: "Sesi konsultasi tidak ditemukan." },
        { status: 404 }
      );
    }

    const auth = await verifySessionAccessToken(sb, targetId, token);
    if (!auth.authorized || !auth.role || !auth.session) {
      return NextResponse.json(
        { error: "Token sesi tidak valid atau akses ditolak." },
        { status: 403 }
      );
    }

    const { data: msgRows } = await sb
      .from("consultation_messages")
      .select("*")
      .eq("session_id", targetId)
      .order("created_at", { ascending: true });

    return NextResponse.json({
      source: "supabase",
      authorizedRole: auth.role,
      session: sanitizeSessionForRole(auth.session, auth.role),
      messages: msgRows ?? [],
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
      body.lawyerName?.trim() ||
      catalogLawyer?.name ||
      "Advokat Mitra LexaNusa";
    const lawyerFirm =
      body.lawyerFirm?.trim() || catalogLawyer?.lawFirm || "Praktik Mandiri";
    const clientName = body.clientName?.trim() || "Klien LexaNusa";
    const paymentMethod = body.paymentMethod?.trim() || "qris";

    const clientAccessToken = generateSessionAccessToken();
    const lawyerAccessToken = generateSessionAccessToken();

    const coreRow = {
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
      conflict_check_passed: false,
      status: "active",
      started_at: startedAt,
      expires_at: expiresAt,
    };

    const tokenizedRow = {
      ...coreRow,
      client_access_token: clientAccessToken,
      lawyer_access_token: lawyerAccessToken,
      partner_conflict_confirmed: false,
    };

    let insertRes = await sb
      .from("consultation_sessions")
      .insert(tokenizedRow)
      .select("*")
      .single();

    if (insertRes.error) {
      // Fallback if DB columns not yet migrated
      insertRes = await sb
        .from("consultation_sessions")
        .insert(coreRow)
        .select("*")
        .single();
    }

    if (insertRes.error || !insertRes.data) {
      return NextResponse.json(
        { error: "Gagal membuat sesi konsultasi baru." },
        { status: 500 }
      );
    }

    const insertedSession = insertRes.data as Record<string, unknown>;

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
          Number(walletRow.used_budget_idr || 0) + payout.clientTotalIdr;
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
        content: `Sesi konsultasi resmi dibuka (${ticketCode}) dengan akses terkunci token terenkripsi. Dilindungi Rahasia Klien–Advokat sesuai Pasal 19 UU Advokat No. 18/2003 dan UU PDP No. 27/2022. Skrining awal pihak lawan telah dicatat dan menunggu konfirmasi akhir Advokat Mitra.`,
        created_at: new Date(nowMs).toISOString(),
      },
      {
        id: `msg-law-${nowMs + 10}`,
        session_id: sessionId,
        sender_role: "lawyer",
        sender_name: lawyerName,
        message_type: "text",
        content: `Halo ${clientName}, saya ${lawyerName}. Saya akan segera memverifikasi bebas benturan kepentingan dan menelaah topik "${caseTopic}". Silakan sampaikan kronologi singkat melalui chat teks, Pesan Suara, atau lampirkan berkas terkait.`,
        created_at: new Date(nowMs + 10).toISOString(),
      },
    ];

    const { data: msgRows } = await sb
      .from("consultation_messages")
      .insert(initialMessages)
      .select("*");

    return NextResponse.json({
      source: "supabase",
      session: {
        ...insertedSession,
        client_access_token:
          insertedSession.client_access_token || clientAccessToken,
        lawyer_access_token:
          insertedSession.lawyer_access_token || lawyerAccessToken,
      },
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
      token?: string;
      action?:
        | "extend_minutes"
        | "end_session"
        | "submit_rating"
        | "update_status"
        | "confirm_conflict";
      extendMinutes?: number;
      rating?: number;
      reviewText?: string;
      status?: string;
    };

    const id = (body.id || "").trim();
    const token =
      (body.token || "").trim() ||
      req.headers.get("x-session-token")?.trim() ||
      "";
    if (!id || !token) {
      return NextResponse.json(
        { error: "ID sesi dan token akses wajib disertakan." },
        { status: 401 }
      );
    }

    const auth = await verifySessionAccessToken(sb, id, token);
    if (!auth.authorized || !auth.role || !auth.session) {
      return NextResponse.json(
        { error: "Token sesi tidak valid atau akses ditolak." },
        { status: 403 }
      );
    }

    const current = auth.session;
    const patch: Record<string, unknown> = {};

    if (body.action === "extend_minutes") {
      const addMins = Math.max(15, Number(body.extendMinutes || 30));
      const baseMs = Math.max(
        Date.now(),
        new Date(String(current.expires_at)).getTime()
      );
      patch.duration_minutes = Number(current.duration_minutes || 30) + addMins;
      patch.expires_at = new Date(baseMs + addMins * 60 * 1000).toISOString();
    } else if (body.action === "confirm_conflict") {
      if (auth.role !== "lawyer") {
        return NextResponse.json(
          {
            error:
              "Konfirmasi akhir bebas benturan kepentingan hanya dapat dilakukan oleh Advokat Mitra.",
          },
          { status: 403 }
        );
      }
      patch.conflict_check_passed = true;
      patch.partner_conflict_confirmed = true;
    } else if (body.action === "end_session" || body.action === "submit_rating") {
      patch.status = "completed";
      patch.ended_at = new Date().toISOString();
      if (
        typeof body.rating === "number" &&
        body.rating >= 1 &&
        body.rating <= 5
      ) {
        patch.rating = Math.round(body.rating);
      }
      if (typeof body.reviewText === "string") {
        patch.review_text = body.reviewText.trim() || null;
      }
    } else if (body.action === "update_status" && body.status) {
      patch.status = body.status;
    }

    let updRes = await sb
      .from("consultation_sessions")
      .update(patch)
      .eq("id", id)
      .select("*")
      .single();

    if (updRes.error && "partner_conflict_confirmed" in patch) {
      delete patch.partner_conflict_confirmed;
      updRes = await sb
        .from("consultation_sessions")
        .update(patch)
        .eq("id", id)
        .select("*")
        .single();
    }

    if (updRes.error || !updRes.data) {
      return NextResponse.json(
        { error: "Gagal memperbarui status sesi." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      source: "supabase",
      session: sanitizeSessionForRole(
        updRes.data as Record<string, unknown>,
        auth.role
      ),
    });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kendala saat memperbarui sesi." },
      { status: 500 }
    );
  }
}
