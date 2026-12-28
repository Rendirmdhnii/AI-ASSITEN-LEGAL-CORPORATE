import { NextRequest, NextResponse } from "next/server";
import mammoth from "mammoth";
import {
  DOCUMENT_INTAKE_SCHEMAS,
  type IntakeSchemaId,
} from "@/lib/document-intake-schemas";
import {
  formatGeminiError,
  generateContentWithRetry,
  getGeminiClient,
} from "@/lib/gemini";
import { parseRescuedJson } from "@/lib/json-rescue";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 12 * 1024 * 1024;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const schemaIdRaw = String(formData.get("schemaId") || "contract_agreement");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Berkas sumber tidak ditemukan." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        {
          error:
            "Ukuran berkas sumber maksimal 12 MB agar ekstraksi berjalan cepat.",
        },
        { status: 400 }
      );
    }

    const schema =
      DOCUMENT_INTAKE_SCHEMAS[schemaIdRaw as IntakeSchemaId] ??
      DOCUMENT_INTAKE_SCHEMAS.contract_agreement;

    const fieldListText = schema.fields
      .map((f) => `- "${f.key}": ${f.label} (${f.placeholder})`)
      .join("\n");

    const promptInstruction = `Anda adalah asisten ekstraksi data hukum Indonesia yang SANGAT TELITI.
Tugas: Ekstrak data faktual APA ADANYA (verbatim) dari berkas sumber ini ke dalam objek JSON untuk dokumen "${schema.title}".

ATURAN KETAT:
1. Kembalikan HANYA objek JSON datar (flat object) dengan key berikut:
${fieldListText}
2. Jika suatu informasi TIDAK ditemukan di berkas sumber, isi dengan string kosong "".
3. DILARANG mengarang nomor perkara, nama, tanggal, pasal, atau nilai uang yang tidak ada di berkas.
4. Untuk field yang panjang (identitas, fakta, kronologi, tuntutan), rangkum padat dan akurat sesuai isi berkas dalam Bahasa Indonesia baku.`;

    const fileNameLower = file.name.toLowerCase();
    const mime = (file.type || "").split(";")[0].trim().toLowerCase();
    const arrayBuf = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    const { client, error: clientErr } = getGeminiClient();
    if (!client) {
      return NextResponse.json(
        {
          error:
            clientErr ||
            "Layanan ekstraksi berkas belum aktif saat ini. Silakan isi data secara manual.",
          retryable: false,
        },
        { status: 503 }
      );
    }

    let extractedRaw = "";

    if (fileNameLower.endsWith(".docx") || mime.includes("wordprocessingml")) {
      const { value: docxText } = await mammoth.extractRawText({ buffer });
      const trimmedText = (docxText || "").slice(0, 32000);
      const { response } = await generateContentWithRetry(client, {
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `${promptInstruction}\n\n=== ISI BERKAS SUMBER ===\n${trimmedText}`,
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      });
      extractedRaw = response.text || "{}";
    } else if (fileNameLower.endsWith(".txt") || mime === "text/plain") {
      const rawText = buffer.toString("utf-8").slice(0, 32000);
      const { response } = await generateContentWithRetry(client, {
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `${promptInstruction}\n\n=== ISI BERKAS SUMBER ===\n${rawText}`,
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      });
      extractedRaw = response.text || "{}";
    } else {
      // PDF or Image (JPG/PNG/WEBP) via Gemini multimodal inlineData (Vercel serverless safe)
      const resolvedMime =
        mime ||
        (fileNameLower.endsWith(".pdf")
          ? "application/pdf"
          : fileNameLower.endsWith(".png")
            ? "image/png"
            : "image/jpeg");

      const { response } = await generateContentWithRetry(client, {
        contents: [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  mimeType: resolvedMime,
                  data: buffer.toString("base64"),
                },
              },
              { text: promptInstruction },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      });
      extractedRaw = response.text || "{}";
    }

    const parsed = parseRescuedJson<Record<string, unknown>>(extractedRaw);
    const cleanedFields: Record<string, string> = {};

    for (const f of schema.fields) {
      const val = parsed?.[f.key];
      if (typeof val === "string" && val.trim()) {
        cleanedFields[f.key] = val.trim();
      }
    }

    return NextResponse.json({
      schemaId: schema.id,
      fileName: file.name,
      fields: cleanedFields,
      extractedCount: Object.keys(cleanedFields).length,
    });
  } catch (err) {
    console.error("[intake-extract] Error:", err);
    const formatted = formatGeminiError(err);
    return NextResponse.json(
      { error: formatted.message, retryable: formatted.retryable },
      { status: formatted.status }
    );
  }
}
