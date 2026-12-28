import { createClient, type SupabaseClient } from "@supabase/supabase-js";

if (typeof window !== "undefined") {
  throw new Error(
    "supabase-admin hanya boleh dijalankan di lingkungan server."
  );
}

export const CONSULTATION_MEDIA_BUCKET = "consultation-media";

let adminClient: SupabaseClient | null = null;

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
 * Ensures the `consultation-media` Storage bucket exists (public: true, 15 MB limit).
 */
export async function ensureConsultationBucket(
  sb: SupabaseClient
): Promise<boolean> {
  try {
    const { data: buckets, error } = await sb.storage.listBuckets();
    if (error) return false;
    const exists = buckets?.some((b) => b.name === CONSULTATION_MEDIA_BUCKET);
    if (exists) return true;

    const { error: createErr } = await sb.storage.createBucket(
      CONSULTATION_MEDIA_BUCKET,
      {
        public: true,
        fileSizeLimit: 15 * 1024 * 1024,
      }
    );
    return !createErr;
  } catch {
    return false;
  }
}
