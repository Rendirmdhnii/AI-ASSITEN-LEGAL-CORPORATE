import { NextResponse } from "next/server";
import { hasAnyAiProviderConfigured } from "@/lib/ai-router";
import { CONSULTATION_MEDIA_BUCKET } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET() {
  const aiConfigured = hasAnyAiProviderConfigured();
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SECRET_KEY?.trim()
  );

  return NextResponse.json({
    status: "ok",
    app: "LexaNusa",
    hasApiKey: aiConfigured,
    timestamp: new Date().toISOString(),
    services: {
      ai_configured: aiConfigured,
      supabase_configured: supabaseConfigured,
      storage_bucket: CONSULTATION_MEDIA_BUCKET,
    },
  });
}
