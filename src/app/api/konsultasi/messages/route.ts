import { NextRequest, NextResponse } from "next/server";
import {
  getSupabaseAdmin,
  verifySessionAccessToken,
} from "@/lib/supabase-admin";

export const runtime = "nodejs";

const ALLOWED_ROLES = new Set(["client", "lawyer", "system"]);
const ALLOWED_TYPES = new Set([
  "text",
  "voice",
  "image",
  "file",
  "advice_card",
  "draft_bridge",
  "advisory_note",
  "draft_recommendation",
]);

export async function GET(req: NextRequest) {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json({ source: "local_fallback", messages: [] });
  }

  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("sessionId")?.trim() || "";
  const token =
    searchParams.get("token")?.trim() ||
    req.headers.get("x-session-token")?.trim() ||
    "";
  const after = searchParams.get("after")?.trim() || "";

  if (!sessionId || !token) {
    return NextResponse.json(
      { error: "Parameter sessionId dan token sesi wajib diisi." },
      { status: 401 }
    );
  }

  const auth = await verifySessionAccessToken(sb, sessionId, token);
  if (!auth.authorized || !auth.session) {
    return NextResponse.json(
      { error: "Token sesi tidak valid atau akses ditolak." },
      { status: 403 }
    );
  }

  try {
    let query = sb
      .from("consultation_messages")
      .select("*")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });

    if (after) {
      query = query.gt("created_at", after);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json(
        { error: "Gagal memuat daftar pesan." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      source: "supabase",
      messages: data ?? [],
      sessionState: {
        status: auth.session.status,
        expires_at: auth.session.expires_at,
        duration_minutes: auth.session.duration_minutes,
        conflict_check_passed: auth.session.conflict_check_passed,
        partner_conflict_confirmed:
          auth.session.partner_conflict_confirmed ??
          auth.session.conflict_check_passed,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kendala saat memuat pesan." },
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
      sessionId?: string;
      token?: string;
      senderRole?: string;
      senderName?: string;
      messageType?: string;
      content?: string;
      mediaUrl?: string;
      mediaName?: string;
      mediaMime?: string;
      durationSeconds?: number;
      transcript?: string;
      pdpMasked?: boolean;
      metadata?: Record<string, unknown>;
    };

    const sessionId = (body.sessionId || "").trim();
    const token =
      (body.token || "").trim() ||
      req.headers.get("x-session-token")?.trim() ||
      "";
    const senderRole = (body.senderRole || "").trim();
    const senderName = (body.senderName || "").trim();
    const messageType = (body.messageType || "text").trim();

    if (!sessionId || !token) {
      return NextResponse.json(
        { error: "Token sesi wajib disertakan untuk mengirim pesan." },
        { status: 401 }
      );
    }

    const auth = await verifySessionAccessToken(sb, sessionId, token);
    if (!auth.authorized) {
      return NextResponse.json(
        { error: "Token sesi tidak valid atau akses ditolak." },
        { status: 403 }
      );
    }

    if (!ALLOWED_ROLES.has(senderRole) || !senderName) {
      return NextResponse.json(
        { error: "Data pengirim tidak lengkap." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.has(messageType)) {
      return NextResponse.json(
        { error: "Jenis pesan tidak dikenali." },
        { status: 400 }
      );
    }

    const msgId =
      body.id?.trim() ||
      `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const { data: saved, error } = await sb
      .from("consultation_messages")
      .insert({
        id: msgId,
        session_id: sessionId,
        sender_role: senderRole,
        sender_name: senderName,
        message_type: messageType,
        content: body.content ?? "",
        media_url: body.mediaUrl || null,
        media_name: body.mediaName || null,
        media_mime: body.mediaMime || null,
        duration_seconds:
          typeof body.durationSeconds === "number"
            ? Math.round(body.durationSeconds)
            : null,
        transcript: body.transcript || null,
        pdp_masked: Boolean(body.pdpMasked),
        metadata: body.metadata ?? {},
      })
      .select("*")
      .single();

    if (error || !saved) {
      return NextResponse.json(
        { error: "Gagal mengirim pesan ke ruang konsultasi." },
        { status: 500 }
      );
    }

    return NextResponse.json({ source: "supabase", message: saved });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kendala saat mengirim pesan." },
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
      sessionId?: string;
      token?: string;
      transcript?: string;
    };
    const id = (body.id || "").trim();
    const sessionId = (body.sessionId || "").trim();
    const token =
      (body.token || "").trim() ||
      req.headers.get("x-session-token")?.trim() ||
      "";

    if (!id || !sessionId || !token || typeof body.transcript !== "string") {
      return NextResponse.json(
        { error: "ID pesan, sesi, token, dan transkrip wajib diisi." },
        { status: 401 }
      );
    }

    const auth = await verifySessionAccessToken(sb, sessionId, token);
    if (!auth.authorized) {
      return NextResponse.json(
        { error: "Token sesi tidak valid atau akses ditolak." },
        { status: 403 }
      );
    }

    const { data: saved, error } = await sb
      .from("consultation_messages")
      .update({ transcript: body.transcript.trim() })
      .eq("id", id)
      .eq("session_id", sessionId)
      .select("*")
      .single();

    if (error || !saved) {
      return NextResponse.json(
        { error: "Gagal menyimpan transkrip pesan suara." },
        { status: 500 }
      );
    }

    return NextResponse.json({ source: "supabase", message: saved });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kendala saat memperbarui pesan." },
      { status: 500 }
    );
  }
}
