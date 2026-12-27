import { NextResponse } from "next/server";
import mammoth from "mammoth";
import {
  extractJsonFromText,
  formatGeminiError,
  generateContentWithRetry,
  getGeminiClient,
} from "@/lib/gemini";
import {
  formatPlaybookRulesForPrompt,
  getInstitutionRubricPrompt,
  getSubContextFocusPrompt,
} from "@/lib/legal-prompts";
import {
  formatCorpusForPrompt,
  retrieveRelevantStatutes,
  validateCitationsAgainstCorpus,
} from "@/lib/rag-retriever";
import type {
  ContractCompareResult,
  ContractDiffItem,
  InstitutionType,
  PlaybookRule,
  RiskLevel,
  StatuteCorpusEntry,
  VerifiedCitation,
} from "@/types/legal";

export const maxDuration = 60;

const MAX_FILE_BYTES = 4 * 1024 * 1024;

function normalizeRisk(v: unknown): RiskLevel {
  if (v === "Critical" || v === "High" || v === "Moderate" || v === "Low") {
    return v;
  }
  return "High";
}

async function extractTextOrInline(file: File): Promise<{
  text?: string;
  inlinePart?: { inlineData: { data: string; mimeType: string } };
}> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(`Ukuran berkas "${file.name}" melebihi 4 MB.`);
  }
  const lower = file.name.toLowerCase();
  const buf = Buffer.from(await file.arrayBuffer());
  if (lower.endsWith(".docx")) {
    const res = await mammoth.extractRawText({ buffer: buf });
    return { text: res.value.trim() };
  }
  if (lower.endsWith(".txt")) {
    return { text: buf.toString("utf-8").trim() };
  }
  if (lower.endsWith(".pdf")) {
    return {
      inlinePart: {
        inlineData: { data: buf.toString("base64"), mimeType: "application/pdf" },
      },
    };
  }
  throw new Error(
    `Format berkas "${file.name}" tidak didukung. Gunakan .pdf, .docx, atau .txt.`
  );
}

export async function POST(request: Request) {
  const { client, error: keyError } = getGeminiClient();
  if (!client) {
    return NextResponse.json(
      { error: keyError ?? "GEMINI_API_KEY tidak tersedia." },
      { status: 503 }
    );
  }

  try {
    const contentType = request.headers.get("content-type") ?? "";
    let v1Text = "";
    let v2Text = "";
    let v1Inline: { inlineData: { data: string; mimeType: string } } | null =
      null;
    let v2Inline: { inlineData: { data: string; mimeType: string } } | null =
      null;
    let playbookRules: PlaybookRule[] = [];
    let customCorpus: StatuteCorpusEntry[] = [];
    let institution: InstitutionType = "perusahaan";
    let subContext: string | undefined;
    let chiefCounselReview = false;

    if (contentType.includes("multipart/form-data")) {
      const fd = await request.formData();
      const f1 = fd.get("fileV1");
      const f2 = fd.get("fileV2");
      v1Text = String(fd.get("textV1") ?? "").trim();
      v2Text = String(fd.get("textV2") ?? "").trim();

      const rulesRaw = fd.get("playbookRules");
      const corpusRaw = fd.get("customCorpus");
      const instRaw = fd.get("institution");
      const subRaw = fd.get("subContext");
      const clcRaw = fd.get("chiefCounselReview");
      if (typeof instRaw === "string" && instRaw.trim()) {
        institution = instRaw as InstitutionType;
      }
      if (typeof subRaw === "string" && subRaw.trim()) {
        subContext = subRaw.trim();
      }
      if (clcRaw === "true") chiefCounselReview = true;
      if (typeof rulesRaw === "string" && rulesRaw.trim()) {
        try {
          playbookRules = JSON.parse(rulesRaw) as PlaybookRule[];
        } catch {
          // ignore
        }
      }
      if (typeof corpusRaw === "string" && corpusRaw.trim()) {
        try {
          customCorpus = JSON.parse(corpusRaw) as StatuteCorpusEntry[];
        } catch {
          // ignore
        }
      }

      if (f1 instanceof File && f1.size > 0) {
        const res = await extractTextOrInline(f1);
        if (res.text) v1Text = res.text;
        if (res.inlinePart) v1Inline = res.inlinePart;
      }
      if (f2 instanceof File && f2.size > 0) {
        const res = await extractTextOrInline(f2);
        if (res.text) v2Text = res.text;
        if (res.inlinePart) v2Inline = res.inlinePart;
      }
    } else {
      const body = (await request.json()) as {
        textV1?: string;
        textV2?: string;
        institution?: InstitutionType;
        subContext?: string;
        chiefCounselReview?: boolean;
        playbookRules?: PlaybookRule[];
        customCorpus?: StatuteCorpusEntry[];
      };
      v1Text = body.textV1?.trim() ?? "";
      v2Text = body.textV2?.trim() ?? "";
      if (body.institution) institution = body.institution;
      if (body.subContext) subContext = body.subContext;
      if (typeof body.chiefCounselReview === "boolean") {
        chiefCounselReview = body.chiefCounselReview;
      }
      if (Array.isArray(body.playbookRules)) playbookRules = body.playbookRules;
      if (Array.isArray(body.customCorpus)) customCorpus = body.customCorpus;
    }

    if ((!v1Text && !v1Inline) || (!v2Text && !v2Inline)) {
      return NextResponse.json(
        {
          error:
            "Mohon sediakan kedua versi dokumen (V1 dan V2) melalui unggah berkas atau tempel teks.",
        },
        { status: 400 }
      );
    }

    const retrieved = retrieveRelevantStatutes(
      `${v1Text.slice(0, 2500)} ${v2Text.slice(0, 2500)}`,
      customCorpus,
      12
    );

    const systemInstruction = `Anda adalah Senior Contract Counsel pada platform LexaNusa yang membandingkan 2 versi kontrak (Versi Awal V1 / Draf Kita vs Versi Revisi V2 / Draf Pihak Lawan).

${getInstitutionRubricPrompt(institution)}
${getSubContextFocusPrompt(institution, subContext, chiefCounselReview)}

ATURAN WAJIB:
1. Identifikasi setiap perubahan substantif antarversi (Diubah, Ditambah, atau Dihapus), terutama perubahan tersembunyi pada batas ganti rugi (liability cap), pemutusan sepihak, pelindungan data pribadi (UU PDP), HKI, denda, force majeure, dan forum penyelesaian sengketa.
2. Evaluasi dampak hukumnya dari sudut pandang perlindungan pihak kita (pemilik V1) berdasarkan hukum positif RI dan Standar Perusahaan.
3. Gunakan HANYA [SOURCE_ID] valid dari Pustaka Hukum di bawah ini. Jangan pernah mengarang nomor pasal.
4. Jangan gunakan emoji.

STANDAR PERUSAHAAN AKTIF:
${formatPlaybookRulesForPrompt(playbookRules)}

PUSTAKA HUKUM TERVERIFIKASI:
${formatCorpusForPrompt(retrieved)}

KELUARAN WAJIB (HANYA JSON VALID):
{
  "ringkasan_perubahan": "string",
  "pergeseran_risiko": "Lebih Aman | Netral | Lebih Berisiko bagi Kita",
  "perubahan_antarversi": [
    {
      "id": "DIFF-01",
      "pasal": "string",
      "tipe_perubahan": "Diubah | Ditambah | Dihapus",
      "teks_v1": "string",
      "teks_v2": "string",
      "tingkat_risiko": "Critical | High | Moderate | Low",
      "dampak_hukum": "string",
      "dasar_hukum": "string",
      "rekomendasi_tindakan": "Terima | Tolak | Negosiasi Ulang",
      "usulan_klausul_balik": "string",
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
  "daftar_sitasi": [
    {
      "source_id": "SRC-... atau null",
      "regulasi": "string",
      "status_verifikasi": "Terverifikasi Pustaka | Perlu Verifikasi Manual",
      "kutipan_relevan": "string"
    }
  ]
}`;

    const parts: Array<
      { text: string } | { inlineData: { data: string; mimeType: string } }
    > = [];
    if (v1Inline) {
      parts.push({ text: "DOKUMEN VERSI AWAL (V1 / DRAF KITA):" }, v1Inline);
    } else {
      parts.push({
        text: `DOKUMEN VERSI AWAL (V1 / DRAF KITA):\n${v1Text}`,
      });
    }
    if (v2Inline) {
      parts.push(
        { text: "DOKUMEN VERSI REVISI (V2 / DRAF PIHAK LAWAN):" },
        v2Inline
      );
    } else {
      parts.push({
        text: `DOKUMEN VERSI REVISI (V2 / DRAF PIHAK LAWAN):\n${v2Text}`,
      });
    }
    parts.push({
      text: "Bandingkan V1 dan V2 pasal demi pasal secara tajam dan kembalikan JSON valid sesuai skema.",
    });

    const { response } = await generateContentWithRetry(client, {
      contents: [{ role: "user", parts }],
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.15,
      },
    });

    const rawText = response.text;
    if (!rawText) {
      return NextResponse.json(
        { error: "AI tidak mengembalikan hasil perbandingan kontrak." },
        { status: 502 }
      );
    }

    const raw = JSON.parse(extractJsonFromText(rawText)) as Record<
      string,
      unknown
    >;

    const shiftRaw = raw.pergeseran_risiko;
    const pergeseran_risiko: ContractCompareResult["pergeseran_risiko"] =
      shiftRaw === "Lebih Aman" ||
      shiftRaw === "Netral" ||
      shiftRaw === "Lebih Berisiko bagi Kita"
        ? shiftRaw
        : "Lebih Berisiko bagi Kita";

    const allCitations: VerifiedCitation[] = [];
    const diffsRaw = Array.isArray(raw.perubahan_antarversi)
      ? raw.perubahan_antarversi
      : [];

    const perubahan_antarversi: ContractDiffItem[] = diffsRaw.map((d, idx) => {
      const obj = (d ?? {}) as Record<string, unknown>;
      const tipe =
        obj.tipe_perubahan === "Diubah" ||
        obj.tipe_perubahan === "Ditambah" ||
        obj.tipe_perubahan === "Dihapus"
          ? obj.tipe_perubahan
          : "Diubah";
      const rec =
        obj.rekomendasi_tindakan === "Terima" ||
        obj.rekomendasi_tindakan === "Tolak" ||
        obj.rekomendasi_tindakan === "Negosiasi Ulang"
          ? obj.rekomendasi_tindakan
          : "Negosiasi Ulang";
      const sitasi = validateCitationsAgainstCorpus(obj.sitasi, customCorpus);
      allCitations.push(...sitasi);

      return {
        id:
          typeof obj.id === "string" && obj.id.trim()
            ? obj.id.trim()
            : `DIFF-${String(idx + 1).padStart(2, "0")}`,
        pasal: String(obj.pasal ?? `Perubahan #${idx + 1}`),
        tipe_perubahan: tipe,
        teks_v1: String(obj.teks_v1 ?? "(Tidak ada di V1)"),
        teks_v2: String(obj.teks_v2 ?? "(Dihapus di V2)"),
        tingkat_risiko: normalizeRisk(obj.tingkat_risiko),
        dampak_hukum: String(obj.dampak_hukum ?? "-"),
        dasar_hukum: String(obj.dasar_hukum ?? "-"),
        rekomendasi_tindakan: rec,
        usulan_klausul_balik:
          typeof obj.usulan_klausul_balik === "string"
            ? obj.usulan_klausul_balik
            : undefined,
        sitasi,
      };
    });

    const topCitations = validateCitationsAgainstCorpus(
      raw.daftar_sitasi,
      customCorpus
    );
    const mergedMap = new Map<string, VerifiedCitation>();
    for (const c of [...topCitations, ...allCitations]) {
      const k = c.source_id ?? c.regulasi.toLowerCase();
      if (!mergedMap.has(k)) mergedMap.set(k, c);
    }

    const result: ContractCompareResult = {
      ringkasan_perubahan: String(
        raw.ringkasan_perubahan ?? "Ringkasan perubahan tidak tersedia."
      ),
      pergeseran_risiko,
      perubahan_antarversi,
      daftar_sitasi: Array.from(mergedMap.values()),
    };

    return NextResponse.json({ result });
  } catch (error) {
    const { status, message, retryable } = formatGeminiError(error);
    return NextResponse.json({ error: message, retryable }, { status });
  }
}
