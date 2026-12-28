import { parseRescuedJson } from "@/lib/json-rescue";
import { NextResponse } from "next/server";
import mammoth from "mammoth";
import {
  extractJsonFromText,
  formatGeminiError,
  generateContentWithRetry,
  getGeminiClient,
} from "@/lib/gemini";
import type { StatuteCorpusEntry } from "@/types/legal";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_FILE_BYTES = 4 * 1024 * 1024;

function chunkPlainText(
  text: string,
  title: string,
  author: string,
  category: string
): StatuteCorpusEntry[] {
  const cleaned = text.replace(/\r\n/g, "\n").trim();
  const paragraphs = cleaned
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length >= 40);

  const chunks: string[] = [];
  let current = "";
  for (const para of paragraphs) {
    if ((current + "\n\n" + para).length > 900 && current.length > 0) {
      chunks.push(current.trim());
      current = para;
    } else {
      current = current ? `${current}\n\n${para}` : para;
    }
    if (chunks.length >= 12) break;
  }
  if (current.trim() && chunks.length < 12) {
    chunks.push(current.trim());
  }

  if (chunks.length === 0 && cleaned.length > 0) {
    chunks.push(cleaned.slice(0, 900));
  }

  const stamp = Date.now().toString().slice(-5);
  return chunks.map((chunk, idx) => {
    const keywords = Array.from(
      new Set(
        `${title} ${author} ${category} ${chunk}`
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, " ")
          .split(/\s+/)
          .filter((w) => w.length >= 4)
      )
    ).slice(0, 12);

    return {
      source_id: `SRC-LIB-${stamp}-${idx + 1}`,
      regulasi: author ? `${title} (${author})` : title,
      pasal: `Bagian ${idx + 1}`,
      judul: `${title} — Bagian ${idx + 1}`,
      kategori: category,
      status_berlaku: "Berlaku",
      keterangan_status: "Referensi pustaka unggahan pengguna",
      teks_substansi: chunk,
      url_resmi: "",
      kata_kunci: keywords,
      penulis: author || undefined,
      isCustom: true,
      createdAt: new Date().toISOString(),
    };
  });
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const title = String(formData.get("title") ?? "").trim();
    const author = String(formData.get("author") ?? "").trim();
    const category =
      String(formData.get("category") ?? "").trim() ||
      "Peraturan / SOP Internal";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Berkas referensi (.pdf, .docx, atau .txt) wajib diunggah." },
        { status: 400 }
      );
    }

    if (!title) {
      return NextResponse.json(
        { error: "Judul Sumber wajib diisi." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "Ukuran berkas maksimal 4 MB." },
        { status: 413 }
      );
    }

    const lowerName = file.name.toLowerCase();
    const buffer = Buffer.from(await file.arrayBuffer());

    if (lowerName.endsWith(".docx")) {
      const extracted = await mammoth.extractRawText({ buffer });
      const rawText = extracted.value.trim();
      if (!rawText) {
        return NextResponse.json(
          { error: "Teks tidak dapat diekstrak dari berkas .docx ini." },
          { status: 400 }
        );
      }
      const entries = chunkPlainText(rawText, title, author, category);
      return NextResponse.json({ entries, count: entries.length });
    }

    if (lowerName.endsWith(".txt")) {
      const rawText = buffer.toString("utf-8").trim();
      if (!rawText) {
        return NextResponse.json(
          { error: "Berkas .txt kosong." },
          { status: 400 }
        );
      }
      const entries = chunkPlainText(rawText, title, author, category);
      return NextResponse.json({ entries, count: entries.length });
    }

    if (lowerName.endsWith(".pdf")) {
      const { client, error: keyError } = getGeminiClient();
      if (!client) {
        return NextResponse.json(
          {
            error:
              keyError ??
              "Layanan analisis belum terkonfigurasi sepenuhnya untuk memproses berkas PDF. Silakan hubungi pengelola sistem.",
          },
          { status: 503 }
        );
      }

      const { response } = await generateContentWithRetry(client, {
        contents: [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  data: buffer.toString("base64"),
                  mimeType: "application/pdf",
                },
              },
              {
                text: `Ekstrak intisari hukum, pasal, doktrin, atau ketentuan penting dari dokumen PDF berjudul "${title}"${author ? ` oleh ${author}` : ""} (Kategori: ${category}) menjadi 4 hingga 10 bagian terstruktur yang akurat untuk basis data sitasi RAG.

Kembalikan HANYA JSON valid:
{
  "chunks": [
    {
      "pasal": "Halaman / Bab / Pasal spesifik",
      "judul": "Judul singkat pokok bahasan",
      "teks_substansi": "Ringkasan akurat atau kutipan substansi tanpa mengarang",
      "kata_kunci": ["kata1", "kata2"]
    }
  ]
}`,
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      });

      const responseText = response.text;
      if (!responseText) {
        return NextResponse.json(
          { error: "Gagal mengekstrak bagian dari berkas PDF." },
          { status: 502 }
        );
      }

      const parsed = parseRescuedJson(responseText) as {
        chunks?: Array<{
          pasal?: string;
          judul?: string;
          teks_substansi?: string;
          kata_kunci?: string[];
        }>;
      };

      const stamp = Date.now().toString().slice(-5);
      const chunks = Array.isArray(parsed.chunks) ? parsed.chunks : [];
      const entries: StatuteCorpusEntry[] = chunks
        .filter((c) => c?.teks_substansi?.trim())
        .slice(0, 12)
        .map((c, idx) => ({
          source_id: `SRC-LIB-${stamp}-${idx + 1}`,
          regulasi: author ? `${title} (${author})` : title,
          pasal: c.pasal?.trim() || `Bagian ${idx + 1}`,
          judul: c.judul?.trim() || `${title} — Bagian ${idx + 1}`,
          kategori: category,
          status_berlaku: "Berlaku",
          keterangan_status: "Referensi pustaka unggahan pengguna",
          teks_substansi: c.teks_substansi!.trim(),
          url_resmi: "",
          kata_kunci: Array.isArray(c.kata_kunci)
            ? c.kata_kunci.map((k) => String(k).toLowerCase())
            : [title.toLowerCase()],
          penulis: author || undefined,
          isCustom: true,
          createdAt: new Date().toISOString(),
        }));

      if (entries.length === 0) {
        return NextResponse.json(
          { error: "Tidak ada teks substansi yang berhasil diekstrak dari PDF." },
          { status: 400 }
        );
      }

      return NextResponse.json({ entries, count: entries.length });
    }

    return NextResponse.json(
      {
        error:
          "Format berkas tidak didukung. Gunakan .pdf, .docx, atau .txt.",
      },
      { status: 400 }
    );
  } catch (error) {
    const { status, message, retryable } = formatGeminiError(error);
    return NextResponse.json({ error: message, retryable }, { status });
  }
}
