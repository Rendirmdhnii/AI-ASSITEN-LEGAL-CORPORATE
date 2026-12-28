import { parseRescuedJson } from "@/lib/json-rescue";
import { NextResponse } from "next/server";
import {
  extractJsonFromText,
  formatGeminiError,
  generateContentWithRetry,
  getGeminiClient,
} from "@/lib/gemini";
import type { InstitutionType, VoiceCommandResult } from "@/types/legal";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_AUDIO_BYTES = 4 * 1024 * 1024; // 4 MB (Vercel 4.5MB limit safe)

function normalizeAudioMimeType(fileName: string, rawMime: string): string {
  const baseMime = (rawMime || "").split(";")[0].trim().toLowerCase();
  const lowerName = (fileName || "").toLowerCase();

  if (
    lowerName.endsWith(".ogg") ||
    lowerName.endsWith(".opus") ||
    baseMime === "audio/opus" ||
    baseMime === "audio/ogg"
  ) {
    return "audio/ogg";
  }
  if (
    lowerName.endsWith(".m4a") ||
    lowerName.endsWith(".mp4") ||
    baseMime === "audio/x-m4a" ||
    baseMime === "audio/m4a" ||
    baseMime === "audio/mp4"
  ) {
    return "audio/mp4";
  }
  if (
    lowerName.endsWith(".mp3") ||
    baseMime === "audio/mpeg" ||
    baseMime === "audio/mp3"
  ) {
    return "audio/mp3";
  }
  if (
    lowerName.endsWith(".wav") ||
    baseMime === "audio/x-wav" ||
    baseMime === "audio/wav"
  ) {
    return "audio/wav";
  }
  if (lowerName.endsWith(".aac") || baseMime === "audio/aac") {
    return "audio/aac";
  }
  if (lowerName.endsWith(".webm") || baseMime === "audio/webm") {
    return "audio/webm";
  }

  return baseMime.startsWith("audio/") ? baseMime : "audio/webm";
}

export async function POST(request: Request) {
  const { client, error: keyError } = getGeminiClient();
  if (!client) {
    return NextResponse.json(
      {
        error:
          keyError ??
          "Layanan analisis belum terkonfigurasi sepenuhnya. Silakan hubungi pengelola sistem.",
        retryable: false,
      },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const audio = formData.get("audio");
    const institution =
      (String(formData.get("institution") ?? "perusahaan") as InstitutionType) ||
      "perusahaan";
    const mode = String(formData.get("mode") ?? "auto").trim() || "auto";

    if (!(audio instanceof File) || audio.size === 0) {
      return NextResponse.json(
        {
          error: "Berkas rekaman suara tidak ditemukan atau kosong.",
          retryable: false,
        },
        { status: 400 }
      );
    }

    if (audio.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        {
          error:
            "Ukuran rekaman audio melebihi batas maksimal 4 MB. Mohon kirim rekaman yang lebih singkat.",
          retryable: false,
        },
        { status: 413 }
      );
    }

    const mimeType = normalizeAudioMimeType(audio.name, audio.type);
    const buffer = Buffer.from(await audio.arrayBuffer());
    const base64Audio = buffer.toString("base64");

    const systemInstruction = `Anda adalah asisten transkripsi dan penafsir perintah suara hukum (Voice Note) pada platform LexaNusa Indonesia.

ATURAN WAJIB:
1. Transkripsikan rekaman audio secara akurat apa adanya dalam field "transkrip_asli" (pahami Bahasa Indonesia sehari-hari maupun campur bahasa daerah seperti Jawa/Sunda, misalnya "gawekno kontrak pihak 1 70%, pihak 2 30%").
2. Ubah perintah tersebut menjadi instruksi hukum tertulis yang rapi, jelas, dan formal dalam Bahasa Indonesia pada field "instruksi_rapi", dengan MEMPERTAHANKAN 100% semua angka, persentase, nominal, nama pihak, jangka waktu, tanggal, dan syarat khusus yang diucapkan.
3. Tentukan "intent" paling tepat:
   - "draft": jika pengguna meminta membuat/menyusun kontrak, perjanjian, somasi, surat kuasa, SK, gugatan, dsb.
   - "revise": jika pengguna meminta merevisi/mengubah draf yang sudah ada (mis. "ubah jadi 60:40", "tambah denda").
   - "memo": jika pengguna meminta opini hukum, legal memo, analisis perkara, atau mitigasi risiko.
   - "lbh": jika pengguna menceritakan kronologi masalah warga/buruh/bantuan hukum untuk penerimaan LBH.
   - "chat": jika pengguna sekadar bertanya tentang isi dokumen.
   Catatan: jika parameter mode bukan "auto" (saat ini mode="${mode}"), prioritaskan intent sesuai mode tersebut kecuali isi audio jelas berbeda.
4. Deteksi "jenis_dokumen_terdeteksi" jika disebut (mis. "Perjanjian Bagi Hasil", "Somasi", "Surat Kuasa Khusus", atau null).
5. Deteksi "rekomendasi_instansi" ("perusahaan" | "lawfirm" | "lbh" | "audit" | "pemerintahan" | null) sesuai konteks ucapan.
6. JANGAN gunakan emoji. Kembalikan HANYA JSON valid sesuai skema:
{
  "transkrip_asli": "string",
  "instruksi_rapi": "string",
  "intent": "draft | revise | memo | lbh | chat",
  "jenis_dokumen_terdeteksi": "string | null",
  "rekomendasi_instansi": "perusahaan | lawfirm | lbh | audit | pemerintahan | null"
}`;

    const { response } = await generateContentWithRetry(client, {
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                data: base64Audio,
                mimeType,
              },
            },
            {
              text: `Transkripsikan Voice Note ini (konteks instansi aktif: ${institution}, mode: ${mode}) dan susun keluaran JSON terstruktur.`,
            },
          ],
        },
      ],
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.1,
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      return NextResponse.json(
        {
          error:
            "Rekaman suara tidak dapat dikenali. Pastikan audio jelas lalu coba kembali.",
          retryable: true,
        },
        { status: 502 }
      );
    }

    const parsed = parseRescuedJson(rawText) as Record<
      string,
      unknown
    >;

    const validIntents = new Set(["draft", "revise", "memo", "lbh", "chat"]);
    const rawIntent = String(parsed.intent ?? "draft").toLowerCase();
    const intent = (
      validIntents.has(rawIntent) ? rawIntent : mode !== "auto" ? mode : "draft"
    ) as VoiceCommandResult["intent"];

    const validInstitutions = new Set([
      "perusahaan",
      "lawfirm",
      "lbh",
      "audit",
      "pemerintahan",
    ]);
    const rawInst =
      typeof parsed.rekomendasi_instansi === "string"
        ? parsed.rekomendasi_instansi.toLowerCase()
        : null;

    const result: VoiceCommandResult = {
      transkrip_asli: String(parsed.transkrip_asli ?? "").trim(),
      instruksi_rapi: String(
        parsed.instruksi_rapi ?? parsed.transkrip_asli ?? ""
      ).trim(),
      intent,
      jenis_dokumen_terdeteksi:
        typeof parsed.jenis_dokumen_terdeteksi === "string" &&
        parsed.jenis_dokumen_terdeteksi.trim()
          ? parsed.jenis_dokumen_terdeteksi.trim()
          : null,
      rekomendasi_instansi:
        rawInst && validInstitutions.has(rawInst)
          ? (rawInst as InstitutionType)
          : null,
    };

    if (!result.instruksi_rapi) {
      return NextResponse.json(
        {
          error:
            "Tidak terdengar ucapan yang jelas pada rekaman. Silakan ulangi perekaman.",
          retryable: true,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ result });
  } catch (error) {
    const { status, message, retryable } = formatGeminiError(error);
    return NextResponse.json({ error: message, retryable }, { status });
  }
}
