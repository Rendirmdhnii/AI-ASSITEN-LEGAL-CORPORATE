import { NextResponse } from "next/server";
import { getGeminiModel } from "@/lib/gemini";

export async function GET() {
  const hasApiKey = Boolean(process.env.GEMINI_API_KEY?.trim());
  return NextResponse.json({
    status: "ok",
    service: "LexaNusa — Asisten Kerja Hukum Indonesia",
    hasApiKey,
    model: getGeminiModel(),
    timestamp: new Date().toISOString(),
  });
}
