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
  AuditActionPlanRow,
  AuditFindingItem,
  LegalAuditResult,
  RiskLevel,
  StatuteCorpusEntry,
  VerifiedCitation,
} from "@/types/legal";

export const runtime = "nodejs";
export const maxDuration = 60;

function normalizeRisk(v: unknown): RiskLevel {
  if (v === "Critical" || v === "High" || v === "Moderate" || v === "Low") {
    return v;
  }
  return "High";
}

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
      namaEntitas?: string;
      periodeAudit?: string;
      ruangLingkup?: string[];
      catatanTemuan?: string;
      customCorpus?: StatuteCorpusEntry[];
    };

    if (!body.namaEntitas?.trim() || !body.catatanTemuan?.trim()) {
      return NextResponse.json(
        {
          error:
            "Mohon isi Nama Entitas yang Diaudit dan Catatan / Dokumen Temuan Awal.",
        },
        { status: 400 }
      );
    }

    const customCorpus = Array.isArray(body.customCorpus)
      ? body.customCorpus
      : [];
    const scope = Array.isArray(body.ruangLingkup)
      ? body.ruangLingkup
      : ["Akta & Korporasi", "Perizinan OSS/Sektoral", "Kontrak Material"];

    const retrieved = retrieveRelevantStatutes(
      `${body.namaEntitas} ${scope.join(" ")} ${body.catatanTemuan.slice(0, 4000)}`,
      customCorpus,
      12
    );

    const systemInstruction = `Anda adalah Lead Legal Auditor senior di Indonesia pada platform LexaNusa yang menyusun Laporan Hasil Audit Hukum (LHA), Rencana Tindak Lanjut (Action Plan), dan Draf Management Letter untuk Direksi.

ATURAN WAJIB:
1. Gunakan metode audit hukum: Kondisi, Kriteria Hukum, dan Dampak Risiko.
2. Gunakan HANYA [SOURCE_ID] valid dari Pustaka Hukum Terverifikasi di bawah ini. Jangan pernah mengarang nomor pasal atau undang-undang.
3. Untuk target_tenggat pada rencana_tindak_lanjut, gunakan format tanggal realistis YYYY-MM-DD (hitung dari tanggal hari ini ${new Date().toISOString().slice(0, 10)}) agar dapat langsung dikirim ke Kalender Tenggat.
4. Jangan gunakan emoji. Gunakan Bahasa Indonesia formal berstandar firma audit hukum.

PUSTAKA HUKUM TERVERIFIKASI:
${formatCorpusForPrompt(retrieved)}

KELUARAN WAJIB (HANYA JSON VALID):
{
  "nama_entitas": "${body.namaEntitas.trim()}",
  "periode_audit": "${body.periodeAudit?.trim() || "Tahun Buku Berjalan"}",
  "ringkasan_eksekutif": "string",
  "skor_kepatuhan": 0,
  "daftar_temuan": [
    {
      "id": "AUD-01",
      "objek_pemeriksaan": "Akta & Korporasi | Perizinan OSS/Sektoral | Kontrak Material | Ketenagakerjaan | Aset & HKI | Pajak & Perkara",
      "judul_temuan": "string",
      "tingkat_risiko": "Critical | High | Moderate | Low",
      "kondisi": "string",
      "kriteria_hukum": "string",
      "dampak": "string",
      "sitasi": [
        {
          "source_id": "SRC-... atau null",
          "regulasi": "string",
          "status_verifikasi": "Terverifikasi Pustaka | Perlu Verifikasi Manual",
          "kutipan_relevan": "string"
        }
      ]
    }
  ],
  "rencana_tindak_lanjut": [
    {
      "id": "ACT-01",
      "temuan": "string",
      "langkah_perbaikan": "string",
      "penanggung_jawab": "string",
      "target_tenggat": "YYYY-MM-DD",
      "status": "Belum Dimulai"
    }
  ],
  "draf_management_letter": "string (surat resmi tanpa markdown ** atau ##)",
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
              text: `Susun Laporan Hasil Audit Hukum (LHA) lengkap untuk:
- Entitas: ${body.namaEntitas.trim()}
- Periode Audit: ${body.periodeAudit?.trim() || "Periode Berjalan"}
- Ruang Lingkup Objek Audit: ${scope.join(", ")}
- Ringkasan Dokumen / Temuan Lapangan:
${body.catatanTemuan.trim()}`,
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
        { error: "AI tidak mengembalikan hasil audit hukum." },
        { status: 502 }
      );
    }

    const raw = parseRescuedJson(rawText) as Record<
      string,
      unknown
    >;

    const allCitations: VerifiedCitation[] = [];
    const findingsRaw = Array.isArray(raw.daftar_temuan)
      ? raw.daftar_temuan
      : [];
    const daftar_temuan: AuditFindingItem[] = findingsRaw.map((f, idx) => {
      const obj = (f ?? {}) as Record<string, unknown>;
      const sitasi = validateCitationsAgainstCorpus(obj.sitasi, customCorpus);
      allCitations.push(...sitasi);
      return {
        id:
          typeof obj.id === "string" && obj.id.trim()
            ? obj.id.trim()
            : `AUD-${String(idx + 1).padStart(2, "0")}`,
        objek_pemeriksaan: String(obj.objek_pemeriksaan ?? scope[0] ?? "Umum"),
        judul_temuan: String(obj.judul_temuan ?? `Temuan Audit #${idx + 1}`),
        tingkat_risiko: normalizeRisk(obj.tingkat_risiko),
        kondisi: String(obj.kondisi ?? "-"),
        kriteria_hukum: String(obj.kriteria_hukum ?? "-"),
        dampak: String(obj.dampak ?? "-"),
        sitasi,
      };
    });

    const actionsRaw = Array.isArray(raw.rencana_tindak_lanjut)
      ? raw.rencana_tindak_lanjut
      : [];
    const rencana_tindak_lanjut: AuditActionPlanRow[] = actionsRaw.map(
      (a, idx) => {
        const obj = (a ?? {}) as Record<string, unknown>;
        return {
          id:
            typeof obj.id === "string" && obj.id.trim()
              ? obj.id.trim()
              : `ACT-${String(idx + 1).padStart(2, "0")}`,
          temuan: String(obj.temuan ?? "-"),
          langkah_perbaikan: String(obj.langkah_perbaikan ?? "-"),
          penanggung_jawab: String(obj.penanggung_jawab ?? "Divisi Legal"),
          target_tenggat: String(
            obj.target_tenggat ??
              new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
          ),
          status: "Belum Dimulai",
        };
      }
    );

    const topCitations = validateCitationsAgainstCorpus(
      raw.daftar_sitasi,
      customCorpus
    );
    const merged = new Map<string, VerifiedCitation>();
    for (const c of [...topCitations, ...allCitations]) {
      const k = c.source_id ?? c.regulasi.toLowerCase();
      if (!merged.has(k)) merged.set(k, c);
    }

    const scoreNum = Number(raw.skor_kepatuhan);
    const audit: LegalAuditResult = {
      nama_entitas: String(raw.nama_entitas ?? body.namaEntitas.trim()),
      periode_audit: String(
        raw.periode_audit ?? body.periodeAudit?.trim() ?? "Periode Berjalan"
      ),
      ringkasan_eksekutif: String(raw.ringkasan_eksekutif ?? "-"),
      skor_kepatuhan: Number.isFinite(scoreNum)
        ? Math.max(0, Math.min(100, Math.round(scoreNum)))
        : 55,
      daftar_temuan,
      rencana_tindak_lanjut,
      draf_management_letter: String(raw.draf_management_letter ?? "-"),
      daftar_sitasi: Array.from(merged.values()),
    };

    return NextResponse.json({
      audit,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    const { status, message, retryable } = formatGeminiError(error);
    return NextResponse.json({ error: message, retryable }, { status });
  }
}
