import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

export async function GET() {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return NextResponse.json({ source: "local_fallback", wallet: null });
  }

  try {
    const { data, error } = await sb
      .from("corporate_wallets")
      .select("*")
      .eq("id", "default-corp")
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ source: "local_fallback", wallet: null });
    }

    return NextResponse.json({
      source: "supabase",
      wallet: data,
    });
  } catch {
    return NextResponse.json({ source: "local_fallback", wallet: null });
  }
}
