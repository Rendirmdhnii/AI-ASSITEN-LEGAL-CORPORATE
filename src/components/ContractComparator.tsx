"use client";

import React, { useRef, useState } from "react";
import {
  AlertCircle,
  Download,
  FileDiff,
  Loader2,
  Upload,
} from "lucide-react";
import { CitationPill } from "@/components/CitationInspectorDrawer";
import { RiskPill } from "@/components/LegalBadges";
import { PiiAnonymizerBar } from "@/components/PiiAnonymizerBar";
import { anonymizeIndonesianPii } from "@/lib/anonymizer";
import {
  exportCompareReportDocx,
  exportCompareReportPdf,
} from "@/lib/exporters";
import type {
  ContractCompareResult,
  PlaybookRule,
  StatuteCorpusEntry,
  VerifiedCitation,
} from "@/types/legal";

interface ContractComparatorProps {
  playbookRules: PlaybookRule[];
  customCorpus: StatuteCorpusEntry[];
  onInspectCitation: (citation: VerifiedCitation) => void;
  onCompareCompleted: (shift: string, diffCount: number) => void;
}

const DEMO_V1 = `PERJANJIAN LAYANAN SISTEM INFORMASI (VERSI 1 — DRAF KITA)
PASAL 4 - HAK KEKAYAAN INTELEKTUAL
Seluruh kode sumber dan hasil pekerjaan yang dibiayai oleh PIHAK PERTAMA menjadi milik eksklusif PIHAK PERTAMA setelah pelunasan pembayaran.

PASAL 5 - PELINDUNGAN DATA PRIBADI
PIHAK KEDUA wajib menjaga kerahasiaan data pribadi pelanggan sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi, melaporkan insiden kebocoran data maksimal 3x24 jam, dan dilarang mentransfer data ke luar negeri tanpa persetujuan tertulis PIHAK PERTAMA.

PASAL 6 - BATASAN TANGGUNG JAWAB
Total tanggung jawab masing-masing pihak dibatasi maksimal sebesar 100% (seratus persen) dari total nilai kontrak, dan tidak mencakup kerugian tidak langsung.

PASAL 7 - PENGAKHIRAN PERJANJIAN
Masing-masing pihak dapat mengakhiri Perjanjian ini dengan pemberitahuan tertulis sekurang-kurangnya 30 (tiga puluh) hari kalender sebelumnya disertai masa perbaikan 14 hari kerja.

PASAL 8 - PENYELESAIAN SENGKETA
Sengketa diselesaikan secara musyawarah selama 30 hari, dan apabila tidak tercapai kesepakatan diselesaikan melalui Badan Arbitrase Nasional Indonesia (BANI) di Jakarta berdasarkan hukum Republik Indonesia.`;

const DEMO_V2 = `PERJANJIAN LAYANAN SISTEM INFORMASI (VERSI 2 — REVISI PIHAK LAWAN)
PASAL 4 - HAK KEKAYAAN INTELEKTUAL
Seluruh kode sumber, modul kustom, dan hasil pekerjaan tetap menjadi milik eksklusif PIHAK KEDUA. PIHAK PERTAMA hanya memperoleh lisensi terbatas yang dapat dicabut sewaktu-waktu apabila terdapat tagihan tertunda.

PASAL 5 - PENGELOLAAN DATA
PIHAK KEDUA berhak memproses dan menyalin data operasional maupun data pelanggan ke server pihak ketiga di luar negeri untuk analitik dan pelatihan sistem internal tanpa pemberitahuan tambahan.

PASAL 6 - BATASAN TANGGUNG JAWAB
PIHAK PERTAMA menanggung ganti rugi secara tidak terbatas atas setiap klaim pihak ketiga, sedangkan tanggung jawab PIHAK KEDUA dibatasi maksimal Rp 25.000.000,- untuk segala klaim.

PASAL 7 - PENGAKHIRAN PERJANJIAN
PIHAK KEDUA berhak memutuskan Perjanjian secara sepihak dengan pemberitahuan 7 (tujuh) hari kalender tanpa pengembalian biaya yang telah dibayarkan.

PASAL 8 - PENYELESAIAN SENGKETA
Sengketa diselesaikan secara final melalui arbitrase di Singapura dalam bahasa Inggris dengan seluruh biaya ditanggung PIHAK PERTAMA.`;

export function ContractComparator({
  playbookRules,
  customCorpus,
  onInspectCitation,
  onCompareCompleted,
}: ContractComparatorProps) {
  const f1Ref = useRef<HTMLInputElement | null>(null);
  const f2Ref = useRef<HTMLInputElement | null>(null);

  const [textV1, setTextV1] = useState("");
  const [textV2, setTextV2] = useState("");
  const [fileV1, setFileV1] = useState<File | null>(null);
  const [fileV2, setFileV2] = useState<File | null>(null);

  const [piiEnabled, setPiiEnabled] = useState(true);
  const [customPiiTerms, setCustomPiiTerms] = useState("");

  const [isComparing, setIsComparing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorRetryable, setErrorRetryable] = useState(false);
  const [result, setResult] = useState<ContractCompareResult | null>(null);

  const loadDemo = () => {
    setFileV1(null);
    setFileV2(null);
    setTextV1(DEMO_V1);
    setTextV2(DEMO_V2);
    setErrorMessage(null);
  };

  const handleCompare = async () => {
    if ((!textV1.trim() && !fileV1) || (!textV2.trim() && !fileV2)) {
      setErrorMessage("Mohon isi atau unggah kedua versi kontrak (V1 dan V2).");
      return;
    }

    setErrorMessage(null);
    setErrorRetryable(false);
    setIsComparing(true);

    const terms = customPiiTerms
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const payloadV1 =
      piiEnabled && textV1.trim()
        ? anonymizeIndonesianPii(textV1, terms).maskedText
        : textV1;
    const payloadV2 =
      piiEnabled && textV2.trim()
        ? anonymizeIndonesianPii(textV2, terms).maskedText
        : textV2;

    try {
      let res: Response;
      if (fileV1 || fileV2) {
        const fd = new FormData();
        if (fileV1) fd.append("fileV1", fileV1);
        if (fileV2) fd.append("fileV2", fileV2);
        fd.append("textV1", payloadV1);
        fd.append("textV2", payloadV2);
        fd.append("playbookRules", JSON.stringify(playbookRules));
        fd.append("customCorpus", JSON.stringify(customCorpus));
        res = await fetch("/api/compare", { method: "POST", body: fd });
      } else {
        res = await fetch("/api/compare", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            textV1: payloadV1,
            textV2: payloadV2,
            playbookRules,
            customCorpus,
          }),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Gagal membandingkan kedua versi kontrak.");
        setErrorRetryable(data.retryable !== false);
        return;
      }

      const cmp = data.result as ContractCompareResult;
      setResult(cmp);
      onCompareCompleted(cmp.pergeseran_risiko, cmp.perubahan_antarversi.length);
    } catch {
      setErrorMessage(
        "Permintaan belum dapat diselesaikan saat ini. Silakan periksa koneksi Anda dan coba kembali."
      );
      setErrorRetryable(true);
    } finally {
      setIsComparing(false);
    }
  };

  const shiftBadgeClass = (shift: ContractCompareResult["pergeseran_risiko"]) => {
    if (shift === "Lebih Aman") {
      return "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]";
    }
    if (shift === "Netral") {
      return "border-[#E5E5E3] bg-[#F8F8F7] text-[#52525B]";
    }
    return "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]";
  };

  return (
    <div className="space-y-5">
      <PiiAnonymizerBar
        enabled={piiEnabled}
        onToggle={setPiiEnabled}
        customTermsRaw={customPiiTerms}
        onChangeCustomTerms={setCustomPiiTerms}
        sampleTextForPreview={`${textV1}\n\n${textV2}`.trim()}
      />

      {/* Side-by-side V1 & V2 Input Cards */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* V1 */}
        <div className="rounded-xl border border-[#E5E5E3] bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-[#18181B]">
                Versi Awal (V1 / Draf Kita)
              </p>
              <p className="text-[11px] text-[#71717A]">
                Unggah .pdf/.docx/.txt atau tempel teks langsung
              </p>
            </div>
            <input
              ref={f1Ref}
              type="file"
              accept=".pdf,.docx,.txt"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                e.target.value = "";
                setFileV1(f);
              }}
            />
            <button
              type="button"
              onClick={() => f1Ref.current?.click()}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-2.5 py-1.5 text-xs font-medium text-[#18181B] hover:bg-white"
            >
              <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
              {fileV1 ? fileV1.name : "Unggah V1"}
            </button>
          </div>
          <textarea
            rows={8}
            value={textV1}
            onChange={(e) => setTextV1(e.target.value)}
            placeholder="Tempel teks kontrak Versi 1 di sini..."
            className="font-legal-serif mt-3 w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3 text-sm leading-relaxed text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none"
          />
        </div>

        {/* V2 */}
        <div className="rounded-xl border border-[#E5E5E3] bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-[#18181B]">
                Versi Revisi (V2 / Draf Pihak Lawan)
              </p>
              <p className="text-[11px] text-[#71717A]">
                Unggah .pdf/.docx/.txt atau tempel teks langsung
              </p>
            </div>
            <input
              ref={f2Ref}
              type="file"
              accept=".pdf,.docx,.txt"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                e.target.value = "";
                setFileV2(f);
              }}
            />
            <button
              type="button"
              onClick={() => f2Ref.current?.click()}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-2.5 py-1.5 text-xs font-medium text-[#18181B] hover:bg-white"
            >
              <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
              {fileV2 ? fileV2.name : "Unggah V2"}
            </button>
          </div>
          <textarea
            rows={8}
            value={textV2}
            onChange={(e) => setTextV2(e.target.value)}
            placeholder="Tempel teks kontrak Versi 2 (hasil revisi pihak lawan) di sini..."
            className="font-legal-serif mt-3 w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3 text-sm leading-relaxed text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={loadDemo}
          className="rounded-lg border border-[#E5E5E3] bg-white px-3.5 py-2 text-xs font-medium text-[#18181B] hover:bg-[#F8F8F7]"
        >
          Muat Contoh Perbandingan V1 vs V2
        </button>

        <button
          type="button"
          onClick={handleCompare}
          disabled={isComparing}
          className="inline-flex items-center gap-2 rounded-lg bg-[#111827] px-4 py-2 text-sm font-medium text-white hover:bg-[#1F2937] disabled:opacity-50"
        >
          {isComparing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              Membandingkan V1 vs V2...
            </>
          ) : (
            <>
              <FileDiff className="h-4 w-4" strokeWidth={1.75} />
              Bandingkan 2 Versi
            </>
          )}
        </button>
      </div>

      {errorMessage && (
        <div className="flex flex-col gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-xs text-[#991B1B] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{errorMessage}</span>
          </div>
          {errorRetryable && (
            <button
              type="button"
              onClick={handleCompare}
              disabled={isComparing}
              className="shrink-0 self-start rounded-md bg-[#991B1B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#7F1D1D] disabled:opacity-50 sm:self-auto"
            >
              Coba Lagi
            </button>
          )}
        </div>
      )}

      {/* Comparison Results */}
      {result && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#E5E5E3] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-base font-semibold text-[#18181B]">
                  Hasil Perbandingan Antarversi (
                  {result.perubahan_antarversi.length} Perubahan)
                </h2>
                <span
                  className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold ${shiftBadgeClass(result.pergeseran_risiko)}`}
                >
                  {result.pergeseran_risiko}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportCompareReportPdf(result)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#F8F8F7]"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Unduh .pdf
                </button>
                <button
                  type="button"
                  onClick={() => exportCompareReportDocx(result)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1F2937]"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Unduh .docx
                </button>
              </div>
            </div>
            <p className="font-legal-serif mt-3 text-[15px] leading-relaxed text-[#18181B]">
              {result.ringkasan_perubahan}
            </p>
          </div>

          {result.perubahan_antarversi.map((diff) => (
            <article
              key={diff.id}
              className="rounded-xl border border-[#E5E5E3] bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-[#18181B]">
                    {diff.pasal}
                  </span>
                  <span className="rounded bg-[#F4F4F5] px-2 py-0.5 text-[11px] font-medium text-[#52525B]">
                    {diff.tipe_perubahan}
                  </span>
                  <RiskPill level={diff.tingkat_risiko} />
                </div>
                <span
                  className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold ${
                    diff.rekomendasi_tindakan === "Terima"
                      ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                      : diff.rekomendasi_tindakan === "Tolak"
                        ? "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
                        : "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
                  }`}
                >
                  Rekomendasi: {diff.rekomendasi_tindakan}
                </span>
              </div>

              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                <div className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
                    Versi Awal (V1)
                  </p>
                  <p className="font-legal-serif mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#18181B]">
                    {diff.teks_v1}
                  </p>
                </div>
                <div className="rounded-lg border border-[#FECACA]/80 border-l-4 border-l-[#DC2626] bg-[#FEF2F2]/50 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#991B1B]">
                    Versi Revisi (V2)
                  </p>
                  <p className="font-legal-serif mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#18181B]">
                    {diff.teks_v2}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[#52525B]">
                <strong className="text-[#18181B]">Dampak Hukum:</strong>{" "}
                {diff.dampak_hukum}
              </p>

              {diff.usulan_klausul_balik && (
                <div className="mt-3 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5]/60 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#065F46]">
                    Usulan Klausul Balik (Counter-Proposal)
                  </p>
                  <p className="font-legal-serif mt-1 text-sm leading-relaxed text-[#18181B]">
                    {diff.usulan_klausul_balik}
                  </p>
                </div>
              )}

              {diff.sitasi && diff.sitasi.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {diff.sitasi.map((c, idx) => (
                    <CitationPill
                      key={`${c.source_id ?? c.regulasi}-${idx}`}
                      citation={c}
                      onClick={onInspectCitation}
                    />
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
