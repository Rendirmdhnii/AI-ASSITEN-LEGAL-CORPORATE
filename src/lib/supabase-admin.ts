import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import crypto from "node:crypto";

if (typeof window !== "undefined") {
  throw new Error(
    "supabase-admin hanya boleh dijalankan di lingkungan server."
  );
}

export const CONSULTATION_MEDIA_BUCKET = "consultation-media";

let adminClient: SupabaseClient | null = null;

/**
 * Generates a cryptographically strong 48-char hex token for session access control.
 */
export function generateSessionAccessToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

/**
 * Server-only Supabase Admin client using `SUPABASE_SECRET_KEY`.
 * NEVER import this module inside any `"use client"` file.
 * Returns `null` cleanly if Supabase env vars are not set.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (adminClient) return adminClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();

  if (!url || !secretKey) {
    return null;
  }

  adminClient = createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return adminClient;
}

/**
 * Ensures the `consultation-media` Storage bucket exists and is strictly PRIVATE
 * (`public: false`, 15 MB limit) to comply with Pasal 19 UU Advokat & UU PDP.
 */
export async function ensureConsultationBucket(
  sb: SupabaseClient
): Promise<boolean> {
  try {
    const { data: buckets, error } = await sb.storage.listBuckets();
    if (error) return false;
    const existing = buckets?.find((b) => b.name === CONSULTATION_MEDIA_BUCKET);
    if (existing) {
      if (existing.public) {
        await sb.storage
          .updateBucket(CONSULTATION_MEDIA_BUCKET, {
            public: false,
            fileSizeLimit: 15 * 1024 * 1024,
          })
          .catch(() => undefined);
      }
      return true;
    }

    const { error: createErr } = await sb.storage.createBucket(
      CONSULTATION_MEDIA_BUCKET,
      {
        public: false,
        fileSizeLimit: 15 * 1024 * 1024,
      }
    );
    return !createErr;
  } catch {
    return false;
  }
}

/**
 * Validates a session access token against `client_access_token` or `lawyer_access_token`.
 * Returns the authorized role (`"client" | "lawyer"`) or `null` if unauthorized.
 */
export async function verifySessionAccessToken(
  sb: SupabaseClient,
  sessionId: string,
  token: string | null | undefined
): Promise<{
  authorized: boolean;
  role: "client" | "lawyer" | null;
  session: Record<string, unknown> | null;
}> {
  const cleanToken = (token || "").trim();
  if (!sessionId || !cleanToken) {
    return { authorized: false, role: null, session: null };
  }

  const { data: session, error } = await sb
    .from("consultation_sessions")
    .select("*")
    .eq("id", sessionId)
    .maybeSingle();

  if (error || !session) {
    return { authorized: false, role: null, session: null };
  }

  const clientTok =
    typeof session.client_access_token === "string"
      ? session.client_access_token
      : "";
  const lawyerTok =
    typeof session.lawyer_access_token === "string"
      ? session.lawyer_access_token
      : "";

  // Constant-time comparison helper
  const safeEqual = (a: string, b: string): boolean => {
    if (!a || !b || a.length !== b.length) return false;
    try {
      return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
    } catch {
      return false;
    }
  };

  if (safeEqual(cleanToken, lawyerTok)) {
    return { authorized: true, role: "lawyer", session };
  }
  if (safeEqual(cleanToken, clientTok)) {
    return { authorized: true, role: "client", session };
  }

  return { authorized: false, role: null, session: null };
}
