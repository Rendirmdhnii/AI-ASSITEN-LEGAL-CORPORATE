import { NextRequest, NextResponse } from "next/server";
import {
  CONSULTATION_MEDIA_BUCKET,
  getSupabaseAdmin,
  verifySessionAccessToken,
} from "@/lib/supabase-admin";

export const runtime = "nodejs";

/**
 * Token-Gated Private Media Signed URL Endpoint.
 * Validates the session access token (`client_access_token` or `lawyer_access_token`)
 * and returns a short-lived 5-minute (300s) Supabase Signed URL redirect so
 * `<audio>` and `<img>` elements load securely ONLY for authorized participants.
 */
export async function GET(req: NextRequest) {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json(
      { error: "Penyimpanan media aman belum aktif." },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("sessionId")?.trim() || "";
  const token = searchParams.get("token")?.trim() || "";
  const rawPath = searchParams.get("path")?.trim() || "";

  if (!sessionId || !token || !rawPath) {
    return NextResponse.json(
      { error: "Akses media memerlukan token sesi yang valid." },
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

  // Normalize private://consultation-media/... prefix and prevent path traversal
  const cleanPath = rawPath
    .replace(/^private:\/\/consultation-media\//i, "")
    .replace(/^\/+/, "");

  if (cleanPath.includes("..")) {
    return NextResponse.json(
      { error: "Jalur berkas tidak valid." },
      { status: 400 }
    );
  }

  // Enforce session folder isolation
  const safeSessionPrefix = sessionId.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  if (!cleanPath.startsWith(`${safeSessionPrefix}/`)) {
    return NextResponse.json(
      { error: "Berkas tidak termasuk dalam sesi konsultasi ini." },
      { status: 403 }
    );
  }

  const { data, error } = await sb.storage
    .from(CONSULTATION_MEDIA_BUCKET)
    .createSignedUrl(cleanPath, 300); // 5-minute signed URL

  if (error || !data?.signedUrl) {
    return NextResponse.json(
      { error: "Berkas media tidak ditemukan atau tautan telah kedaluwarsa." },
      { status: 404 }
    );
  }

  return NextResponse.redirect(data.signedUrl, {
    status: 302,
    headers: {
      "Cache-Control": "private, max-age=180",
    },
  });
}
