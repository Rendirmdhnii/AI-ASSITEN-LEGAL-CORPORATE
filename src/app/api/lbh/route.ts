import { parseRescuedJson } from "@/lib/json-rescue";
import { NextResponse } from "next/server";
import {
  extractJsonFromText,
  formatGeminiError,
  generateContentWithRetry,
  getGeminiClient,
} from "@/lib/gemini";
import {
  formatCorpusForPrompt,
  retrieveRelevantStatutes,
  validateCitationsAgainstCorpus,
} from "@/lib/rag-retriever";
import type {
  LbhIntakeInput,
  LbhIntakeResult,
  StatuteCorpusEntry,
} from "@/types/legal";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const { client, error: keyError } = getGeminiClient();
  if (!client) {
    return NextResponse.json(
      {
        error:
          keyError ??
          "Layanan analisis belum terkonfigurasi sepenuhnya. Silakan hubungi pengelola sistem.",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      input?: LbhIntakeInput;
      customCorpus?: StatuteCorpusEntry[];
    };

    const input = body.input;
    const customCorpus = Array.isArray(body.customCorpus)
      ? body.customCorpus
      : [];

    if (!input || !input.ceritaKejadian?.trim()) {
      return NextResponse.json(
        { error: "Mohon ceritakan kronologi kejadian terlebih dahulu." },
        { status: 400 }
      );
    }

    const query = `bantuan hukum lbh sktm ${input.ceritaKejadian} ${input.pihakBermasalah} ${input.harapanBantuan}`;
    const retrieved = retrieveRelevantStatutes(query, customCorpus, 10);

    const systemInstruction = `Anda adalah Paralegal & Advokat Publik Senior pada Lembaga Bantuan Hukum (LBH) di platform LexaNusa.
Tugas Anda adalah membantu mengubah cerita warga yang ditulis atau diucapkan dengan bahasa sehari-hari menjadi berkas penerimaan LBH yang rapi, empatik, mudah dipahami warga, dan akurat secara hukum positif Indonesia.

ATURAN WAJIB:
1. Gunakan bahasa Indonesia yang jernih, sederhana, dan ramah warga pada bagian "penjelasan_sederhana" dan "hak_hukum_warga" (hindari jargon latin tanpa penjelasan).
2. Susun "ringkasan_kronologi" menjadi urutan waktu yang terstruktur untuk memudahkan advokat LBH.
3. Pastikan "checklist_berkas_lbh" selalu mencakup persyaratan UU No. 16 Tahun 2011 tentang Bantuan Hukum (KTP/KK, SKTM/DTKS/PBI BPJS, bukti perkara, dan Surat Kuasa Khusus Pro Bono).
4. Gunakan HANYA [SOURCE_ID] valid dari Pustaka Hukum di bawah ini. Jangan pernah mengarang nomor pasal.
5. Jangan gunakan emoji.

PUSTAKA HUKUM TERVERIFIKASI:
${formatCorpusForPrompt(retrieved)}

KELUARAN WAJIB (HANYA JSON VALID):
{
  "judul_kasus": "string",
  "klasifikasi_perkara": "string (mis. Perselisihan Hubungan Industrial / Perdata / Pidana / TUN)",
  "ringkasan_kronologi": [
    {
      "urutan": "1",
      "waktu": "string (tanggal/bulan/tahap)",
      "peristiwa": "string"
    }
  ],
  "hak_hukum_warga": ["string"],
  "penjelasan_sederhana": "string",
  "checklist_berkas_lbh": [
    {
      "dokumen": "string",
      "wajib": true,
      "catatan": "string"
    }
  ],
  "langkah_awal_pendampingan": {
    "jalur_non_litigasi": ["string"],
    "jalur_litigasi": ["string"]
  },
  "daftar_sitasi": [
    {
      "source_id": "SRC-... atau null",
      "regulasi": "string",
      "status_verifikasi": "Terverifikasi Pustaka | Perlu Verifikasi Manual",
      "kutipan_relevan": "string"
    }
  ]
}`;

    const { response } = await generateContentWithRetry(client, {
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Berikut keterangan warga yang mengajukan permohonan bantuan hukum:
- Siapa yang mengalami masalah: ${input.siapaMengalami || "Pemohon"}
- Pihak yang bermasalah: ${input.pihakBermasalah || "Belum disebutkan"}
- Cerita kejadian dari awal sampai sekarang:
${input.ceritaKejadian.trim()}
- Bukti atau surat yang sudah dimiliki: ${input.buktiDimiliki || "Belum ada rincian"}
- Harapan atau bantuan yang diinginkan: ${input.harapanBantuan || "Pendampingan hukum LBH"}`,
            },
          ],
        },
      ],
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const rawText = response.text;
    if (!rawText) {
      return NextResponse.json(
        { error: "AI tidak mengembalikan ringkasan perkara LBH." },
        { status: 502 }
      );
    }

    const raw = parseRescuedJson(rawText) as Record<
      string,
      unknown
    >;
    const langkah = (raw.langkah_awal_pendampingan ?? {}) as Record<
      string,
      unknown
    >;

    const result: LbhIntakeResult = {
      judul_kasus: String(raw.judul_kasus ?? "Permohonan Bantuan Hukum Warga"),
      klasifikasi_perkara: String(
        raw.klasifikasi_perkara ?? "Perkara Bantuan Hukum"
      ),
      ringkasan_kronologi: Array.isArray(raw.ringkasan_kronologi)
        ? raw.ringkasan_kronologi.map((k, idx) => {
            const obj = (k ?? {}) as Record<string, unknown>;
            return {
              urutan: String(obj.urutan ?? idx + 1),
              waktu: String(obj.waktu ?? `Tahap ${idx + 1}`),
              peristiwa: String(obj.peristiwa ?? "-"),
            };
          })
        : [],
      hak_hukum_warga: Array.isArray(raw.hak_hukum_warga)
        ? raw.hak_hukum_warga.map((h) => String(h)).filter(Boolean)
        : [],
      penjelasan_sederhana: String(raw.penjelasan_sederhana ?? "-"),
      checklist_berkas_lbh: Array.isArray(raw.checklist_berkas_lbh)
        ? raw.checklist_berkas_lbh.map((c) => {
            const obj = (c ?? {}) as Record<string, unknown>;
            return {
              dokumen: String(obj.dokumen ?? "-"),
              wajib: Boolean(obj.wajib ?? true),
              catatan: String(obj.catatan ?? "-"),
            };
          })
        : [],
      langkah_awal_pendampingan: {
        jalur_non_litigasi: Array.isArray(langkah.jalur_non_litigasi)
          ? langkah.jalur_non_litigasi.map((s) => String(s)).filter(Boolean)
          : [],
        jalur_litigasi: Array.isArray(langkah.jalur_litigasi)
          ? langkah.jalur_litigasi.map((s) => String(s)).filter(Boolean)
          : [],
      },
      daftar_sitasi: validateCitationsAgainstCorpus(
        raw.daftar_sitasi,
        customCorpus
      ),
    };

    return NextResponse.json({ result });
  } catch (error) {
    const { status, message, retryable } = formatGeminiError(error);
    return NextResponse.json({ error: message, retryable }, { status });
  }
}
