import { NextResponse } from "next/server";
import { hasAnyAiProviderConfigured } from "@/lib/ai-router";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET() {
  const hasApiKey = hasAnyAiProviderConfigured();
  return NextResponse.json({
    status: "ok",
    service: "LexaNusa — Platform Kerja Hukum Indonesia",
    hasApiKey,
    timestamp: new Date().toISOString(),
  });
}
