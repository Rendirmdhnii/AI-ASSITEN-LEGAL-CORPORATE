import { NextRequest, NextResponse } from "next/server";
import {
  CONSULTATION_MEDIA_BUCKET,
  ensureConsultationBucket,
  getSupabaseAdmin,
  verifySessionAccessToken,
} from "@/lib/supabase-admin";

export const runtime = "nodejs";

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_MIME_PREFIXES = [
  "audio/",
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

function isSafeMime(mime: string, filename: string): boolean {
  const clean = mime.split(";")[0].trim().toLowerCase();
  if (ALLOWED_MIME_PREFIXES.some((p) => clean.startsWith(p))) return true;
  const lower = filename.toLowerCase();
  return /\.(webm|mp4|m4a|ogg|opus|mp3|wav|jpg|jpeg|png|webp|pdf|doc|docx)$/.test(
    lower
  );
}

function sanitizeSegment(raw: string): string {
  return raw
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 80);
}

export async function POST(req: NextRequest) {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json(
      { error: "Penyimpanan media daring belum aktif.", fallback: true },
      { status: 503 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const sessionId = String(formData.get("sessionId") || "").trim();
    const token =
      String(formData.get("token") || "").trim() ||
      req.headers.get("x-session-token")?.trim() ||
      "";
    const kind = String(formData.get("kind") || "file").trim();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Berkas unggahan tidak ditemukan." },
        { status: 400 }
      );
    }

    // Require valid session token for all consultation session uploads
    if (kind !== "onboarding") {
      if (!sessionId || !token) {
        return NextResponse.json(
          { error: "Token sesi diperlukan untuk mengunggah lampiran." },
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
    }

    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        {
          error:
            "Ukuran berkas melebihi batas 15 MB. Silakan perkecil ukuran berkas Anda.",
        },
        { status: 400 }
      );
    }

    const rawMime = (file.type || "application/octet-stream")
      .split(";")[0]
      .trim();
    if (!isSafeMime(rawMime, file.name)) {
      return NextResponse.json(
        {
          error:
            "Format berkas belum didukung. Gunakan audio (MP3/M4A/WEBM/OGG/WAV), gambar (JPG/PNG/WEBP), PDF, atau Word.",
        },
        { status: 400 }
      );
    }

    await ensureConsultationBucket(sb);

    const safeFolder = sanitizeSegment(sessionId || "onboarding") || "general";
    const safeKind = sanitizeSegment(kind) || "file";
    const safeName = sanitizeSegment(file.name || `${safeKind}.bin`);
    const storagePath = `${safeFolder}/${safeKind}/${Date.now()}-${safeName}`;

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    const { error: uploadErr } = await sb.storage
      .from(CONSULTATION_MEDIA_BUCKET)
      .upload(storagePath, bytes, {
        contentType: rawMime || "application/octet-stream",
        upsert: false,
      });

    if (uploadErr) {
      return NextResponse.json(
        {
          error:
            "Unggahan berkas belum berhasil diproses. Silakan coba kembali beberapa saat lagi.",
        },
        { status: 500 }
      );
    }

    // Store private URI in DB; return token-gated signed-URL proxy path for authorized playback/preview
    const privateRef = `private://${CONSULTATION_MEDIA_BUCKET}/${storagePath}`;
    const resolvedUrl =
      kind === "onboarding"
        ? privateRef
        : `/api/konsultasi/media?sessionId=${encodeURIComponent(
            sessionId
          )}&token=${encodeURIComponent(token)}&path=${encodeURIComponent(
            storagePath
          )}`;

    return NextResponse.json({
      source: "supabase",
      url: resolvedUrl,
      privateRef,
      path: storagePath,
      mime: rawMime,
      size: file.size,
      name: file.name,
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "Terjadi kendala saat mengunggah lampiran. Silakan coba kembali.",
      },
      { status: 500 }
    );
  }
}
