import { parseRescuedJson } from "@/lib/json-rescue";
import { NextResponse } from "next/server";
import {
  extractJsonFromText,
  formatGeminiError,
  generateContentWithRetry,
  getGeminiClient,
} from "@/lib/gemini";
import type { InstitutionType, MeetingSegmentTranscript } from "@/types/legal";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_AUDIO_BYTES = 4 * 1024 * 1024; // Safe under Vercel 4.5MB limit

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
  if (
    lowerName.endsWith(".flac") ||
    baseMime === "audio/flac" ||
    baseMime === "audio/x-flac"
  ) {
    return "audio/flac";
  }
  if (
    lowerName.endsWith(".3gp") ||
    lowerName.endsWith(".3gpp") ||
    baseMime === "audio/3gpp" ||
    baseMime === "video/3gpp"
  ) {
    return "audio/3gpp";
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
    const segmentIndexRaw = Number(formData.get("segmentIndex") ?? 0);
    const segmentIndex = Number.isFinite(segmentIndexRaw)
      ? Math.max(0, Math.floor(segmentIndexRaw))
      : 0;
    const institution =
      (String(formData.get("institution") ?? "perusahaan") as InstitutionType) ||
      "perusahaan";

    if (!(audio instanceof File) || audio.size === 0) {
      return NextResponse.json(
        {
          error: "Segmen audio tidak ditemukan atau kosong.",
          retryable: false,
        },
        { status: 400 }
      );
    }

    if (audio.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        {
          error:
            "Ukuran berkas rekaman terlalu besar untuk diproses sekaligus. Silakan gunakan fitur unggah otomatis atau Rekam Rapat Langsung.",
          retryable: false,
        },
        { status: 413 }
      );
    }

    const mimeType = normalizeAudioMimeType(audio.name, audio.type);
    const buffer = Buffer.from(await audio.arrayBuffer());
    const base64Audio = buffer.toString("base64");

    const systemInstruction = `Anda adalah juru transkripsi hukum senior pada platform LexaNusa Indonesia.

ATURAN WAJIB:
1. Transkripsikan rekaman rapat atau Voice Note secara akurat dalam Bahasa Indonesia (pahami alih kode bahasa daerah seperti Jawa/Sunda ke maksud yang jelas sambil mempertahankan akurasi ucapan).
2. Tandai pergantian pembicara secara rapi jika terdengar beberapa suara (misalnya "Pembicara 1:", "Pembicara 2:").
3. Pertahankan 100% semua angka, persentase, nominal rupiah, tanggal, tenggat waktu, nama pihak/jabatan, dan istilah hukum atau nomor peraturan yang disebut.
4. Buat ringkasan segmen 1-2 kalimat padat pada "ringkasan_segmen".
5. JANGAN gunakan emoji. Kembalikan HANYA JSON valid:
{
  "segmentIndex": ${segmentIndex},
  "transkrip": "string",
  "ringkasan_segmen": "string"
}`;

    const { response } = await generateContentWithRetry(client, {
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { data: base64Audio, mimeType } },
            {
              text: `Transkripsikan segmen rekaman #${segmentIndex + 1} (konteks instansi: ${institution}) ke format JSON.`,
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
            "Segmen audio tidak dapat dikenali. Pastikan suara terdengar jelas lalu coba kembali.",
          retryable: true,
        },
        { status: 502 }
      );
    }

    const parsed = parseRescuedJson(rawText) as Record<
      string,
      unknown
    >;

    const result: MeetingSegmentTranscript = {
      segmentIndex,
      transkrip: String(parsed.transkrip ?? "").trim(),
      ringkasan_segmen: String(parsed.ringkasan_segmen ?? "").trim(),
    };

    if (!result.transkrip) {
      return NextResponse.json(
        {
          error:
            "Tidak ada ucapan yang terdeteksi pada segmen rekaman ini.",
          retryable: false,
        },
        { status: 422 }
      );
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error("[LexaNusa /api/transcribe-segment] Error:", err);
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message, retryable: formatted.retryable },
      { status: formatted.status }
    );
  }
}
