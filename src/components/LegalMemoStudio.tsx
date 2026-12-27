"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Download,
  FileText,
  Loader2,
  Paperclip,
  Scale,
  X,
} from "lucide-react";
import { CitationPill } from "@/components/CitationInspectorDrawer";
import { DivisionSelector } from "@/components/DivisionSelector";
import { DocumentPaperPreview } from "@/components/DocumentPaperPreview";
import { FourPerspectivePanel } from "@/components/FourPerspectivePanel";
import { RiskPill } from "@/components/LegalBadges";
import { VoiceNoteTrigger } from "@/components/VoiceNoteTrigger";
import { anonymizeIndonesianPii } from "@/lib/anonymizer";
import { getInstitutionProfile } from "@/lib/document-catalog";
import { memoResultToDocumentAST } from "@/lib/document-normalizer";
import { exportLegalDocx } from "@/lib/export-docx";
import { exportLegalPdf } from "@/lib/export-pdf";
import type { DocumentStylePreset } from "@/types/document-ast";
import {
  getDefaultSubContext,
  getSubContextOption,
} from "@/lib/institution-context";
import { SAMPLE_MEMO_CASES } from "@/lib/sample-contracts";
import type {
  InstitutionType,
  LegalDivision,
  LegalMemoDecision,
  LegalMemoFormat,
  LegalMemoInput,
  LegalMemoSession,
  LitigationSubMode,
  PlaybookRule,
  StatuteCorpusEntry,
  VerifiedCitation,
} from "@/types/legal";

interface LegalMemoStudioProps {
  institution: InstitutionType;
  hideDivisionSelector?: boolean;
  activeMemo: LegalMemoSession | null;
  playbookRules: PlaybookRule[];
  customCorpus: StatuteCorpusEntry[];
  pendingVoiceMemo?: {
    id: number;
    prompt: string;
    transcript: string;
  } | null;
  onConsumeVoiceMemo?: () => void;
  onMemoCreated: (session: LegalMemoSession) => void;
  onInspectCitation: (citation: VerifiedCitation) => void;
  onExportLogged: (format: "DOCX" | "PDF", perihal: string) => void;
}

function decisionBadgeStyle(decision: LegalMemoDecision): string {
  if (decision === "Lanjutkan") {
    return "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]";
  }
  if (decision === "Lanjutkan dengan Syarat") {
    return "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]";
  }
  return "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]";
}

export function LegalMemoStudio({
  institution,
  hideDivisionSelector,
  activeMemo,
  playbookRules,
  customCorpus,
  pendingVoiceMemo,
  onConsumeVoiceMemo,
  onMemoCreated,
  onInspectCitation,
  onExportLogged,
}: LegalMemoStudioProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [subContextId, setSubContextId] = useState<string>(
    getDefaultSubContext(institution)
  );
  const [chiefCounselReview, setChiefCounselReview] = useState(false);
  const [litigationSubMode, setLitigationSubMode] =
    useState<LitigationSubMode>("Perdata");
  const [memoFormat, setMemoFormat] = useState<LegalMemoFormat>(
    institution === "perusahaan" ? "memo_internal" : "legal_opinion"
  );
  const [includeFourPerspectives, setIncludeFourPerspectives] = useState(false);
  const [strictInputOnly, setStrictInputOnly] = useState(true);
  const [perihal, setPerihal] = useState("");
  const [posisiKlien, setPosisiKlien] = useState("");
  const [kronologiFakta, setKronologiFakta] = useState("");
  const [supportingFile, setSupportingFile] = useState<File | null>(null);
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);

  useEffect(() => {
    setSubContextId(getDefaultSubContext(institution));
    setMemoFormat(
      institution === "perusahaan" ? "memo_internal" : "legal_opinion"
    );
    if (institution !== "perusahaan") setChiefCounselReview(false);
  }, [institution]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorRetryable, setErrorRetryable] = useState(false);
  const [lastPayload, setLastPayload] = useState<{
    input: LegalMemoInput;
    file?: File | null;
  } | null>(null);
  const [isExportingDocx, setIsExportingDocx] = useState(false);

  const runMemoGeneration = async (
    payloadInput: LegalMemoInput,
    file?: File | null
  ) => {
    setLastPayload({ input: payloadInput, file });
    setErrorMessage(null);
    setErrorRetryable(false);
    setIsGenerating(true);

    try {
      let res: Response;
      if (file) {
        const fd = new FormData();
        fd.append("input", JSON.stringify(payloadInput));
        fd.append("playbookRules", JSON.stringify(playbookRules));
        fd.append("customCorpus", JSON.stringify(customCorpus));
        fd.append("file", file);
        res = await fetch("/api/memo", { method: "POST", body: fd });
      } else {
        res = await fetch("/api/memo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            input: payloadInput,
            playbookRules,
            customCorpus,
          }),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(
          data.error || "Gagal menyusun Legal Memorandum. Silakan coba lagi."
        );
        setErrorRetryable(data.retryable !== false);
        return;
      }

      const newSession: LegalMemoSession = {
        id: `MEM-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: data.createdAt || new Date().toISOString(),
        input: data.input || payloadInput,
        memo: data.memo,
      };
      onMemoCreated(newSession);
    } catch {
      setErrorMessage(
        "Permintaan belum dapat diselesaikan saat ini. Silakan periksa koneksi Anda dan coba kembali."
      );
      setErrorRetryable(true);
    } finally {
      setIsGenerating(false);
    }
  };

  const resolveDivisionFromContext = (): LegalDivision => {
    if (institution === "perusahaan") {
      if (subContextId === "legal_operation") return "Legal Operation";
      if (subContextId === "legal_litigasi") return "Legal Litigasi";
      return "Legal Corporate";
    }
    return getInstitutionProfile(institution).defaultDivision;
  };

  useEffect(() => {
    if (!pendingVoiceMemo) return;
    const safePrompt = anonymizeIndonesianPii(pendingVoiceMemo.prompt).maskedText;
    const autoPerihal = safePrompt.slice(0, 90);
    setPerihal(autoPerihal);
    setPosisiKlien(getInstitutionProfile(institution).label);
    setKronologiFakta(safePrompt);
    setVoiceTranscript(pendingVoiceMemo.transcript);
    onConsumeVoiceMemo?.();
    void runMemoGeneration(
      {
        institution,
        subContext: getSubContextOption(institution, subContextId).label,
        chiefCounselReview:
          institution === "perusahaan" ? chiefCounselReview : false,
        memoFormat,
        includeFourPerspectives,
        strictInputOnly,
        divisi: resolveDivisionFromContext(),
        litigationSubMode:
          institution === "perusahaan" && subContextId === "legal_litigasi"
            ? litigationSubMode
            : undefined,
        perihal: autoPerihal,
        posisiKlien: getInstitutionProfile(institution).label,
        kronologiFakta: safePrompt,
      },
      null
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingVoiceMemo?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!perihal.trim() || !kronologiFakta.trim()) return;
    await runMemoGeneration(
      {
        institution,
        subContext: getSubContextOption(institution, subContextId).label,
        chiefCounselReview:
          institution === "perusahaan" ? chiefCounselReview : false,
        memoFormat,
        includeFourPerspectives,
        strictInputOnly,
        divisi: resolveDivisionFromContext(),
        litigationSubMode:
          institution === "perusahaan" && subContextId === "legal_litigasi"
            ? litigationSubMode
            : undefined,
        perihal: perihal.trim(),
        posisiKlien: posisiKlien.trim() || "Perusahaan Klien",
        kronologiFakta: kronologiFakta.trim(),
      },
      supportingFile
    );
  };

  const handleSampleClick = async (sampleIndex: number) => {
    const sample = SAMPLE_MEMO_CASES[sampleIndex];
    if (!sample) return;
    if (institution === "perusahaan") {
      setSubContextId(
        sample.input.divisi === "Legal Litigasi"
          ? "legal_litigasi"
          : "legal_corporate"
      );
    }
    if (sample.input.litigationSubMode) {
      setLitigationSubMode(sample.input.litigationSubMode);
    }
    setPerihal(sample.input.perihal);
    setPosisiKlien(sample.input.posisiKlien);
    setKronologiFakta(sample.input.kronologiFakta);
    setSupportingFile(null);
    await runMemoGeneration(
      {
        ...sample.input,
        institution,
        subContext: getSubContextOption(institution, subContextId).label,
        chiefCounselReview:
          institution === "perusahaan" ? chiefCounselReview : false,
        memoFormat,
        includeFourPerspectives,
        strictInputOnly,
      },
      null
    );
  };

  const [memoStylePreset, setMemoStylePreset] =
    useState<DocumentStylePreset>("korporat_modern");
  const [showPrintA4, setShowPrintA4] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportNotice, setExportNotice] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const handleExportDocx = async () => {
    if (!activeMemo) return;
    setIsExportingDocx(true);
    setExportNotice(null);
    try {
      await exportLegalDocx(
        memoResultToDocumentAST(activeMemo.memo, memoStylePreset),
        `Legal_Memo_${activeMemo.memo.perihal}`
      );
      onExportLogged("DOCX", activeMemo.memo.perihal);
      setExportNotice({
        type: "success",
        text: "Berkas Word (.docx) siap diunduh.",
      });
    } catch (err) {
      console.error("[LexaNusa Memo Export DOCX]", err);
      setExportNotice({
        type: "error",
        text: "Berkas Word belum dapat diunduh. Silakan coba kembali atau gunakan Pratinjau Cetak A4.",
      });
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handleExportPdf = async () => {
    if (!activeMemo) return;
    setIsExportingPdf(true);
    setExportNotice(null);
    try {
      await exportLegalPdf(
        memoResultToDocumentAST(activeMemo.memo, memoStylePreset),
        `Legal_Memo_${activeMemo.memo.perihal}`
      );
      onExportLogged("PDF", activeMemo.memo.perihal);
      setExportNotice({
        type: "success",
        text: "Berkas PDF (.pdf) siap diunduh.",
      });
    } catch (err) {
      console.error("[LexaNusa Memo Export PDF]", err);
      setExportNotice({
        type: "error",
        text: "Berkas PDF belum dapat diunduh. Silakan coba kembali atau gunakan Pratinjau Cetak A4.",
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#18181B]">
          Legal Memo &amp; Mitigasi Risiko
        </h1>
        <p className="mt-1 text-sm text-[#52525B]">
          Susun opini hukum formal berformat IRAC, bedah 4 perspektif penasihat
          senior, matriks mitigasi risiko, dan lampiran sitasi terverifikasi.
        </p>
      </div>

      {errorMessage && (
        <div className="flex flex-col gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{errorMessage}</span>
          </div>
          {errorRetryable && lastPayload && (
            <button
              type="button"
              onClick={() =>
                runMemoGeneration(lastPayload.input, lastPayload.file)
              }
              disabled={isGenerating}
              className="shrink-0 self-start rounded-md bg-[#991B1B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#7F1D1D] disabled:opacity-50 sm:self-auto"
            >
              Coba Lagi
            </button>
          )}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left Column: Case Input Form */}
        <div className="space-y-4 xl:col-span-5">
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-xl border border-[#E5E5E3] bg-white p-6"
          >
            {!hideDivisionSelector && (
              <DivisionSelector
                institution={institution}
                subContextId={subContextId}
                chiefCounselReview={chiefCounselReview}
                litigationSubMode={litigationSubMode}
                onChangeSubContext={setSubContextId}
                onToggleChiefCounsel={setChiefCounselReview}
                onChangeLitigationSubMode={setLitigationSubMode}
              />
            )}

            {/* Document Format Switcher: Memo Internal vs Legal Opinion */}
            <div className="space-y-2 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3">
              <p className="text-[11px] font-semibold text-[#18181B]">
                Jenis Dokumen
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setMemoFormat("memo_internal")}
                  className={`rounded-md border px-2.5 py-2 text-left text-xs font-medium transition ${
                    memoFormat === "memo_internal"
                      ? "border-[#111827] bg-[#111827] text-white"
                      : "border-[#E5E5E3] bg-white text-[#52525B] hover:border-[#111827]"
                  }`}
                >
                  Memo Internal (Manajemen)
                </button>
                <button
                  type="button"
                  onClick={() => setMemoFormat("legal_opinion")}
                  className={`rounded-md border px-2.5 py-2 text-left text-xs font-medium transition ${
                    memoFormat === "legal_opinion"
                      ? "border-[#111827] bg-[#111827] text-white"
                      : "border-[#E5E5E3] bg-white text-[#52525B] hover:border-[#111827]"
                  }`}
                >
                  Legal Opinion (LO Lengkap)
                </button>
              </div>
              <p className="text-[11px] leading-relaxed text-[#52525B]">
                {memoFormat === "memo_internal"
                  ? "Ringkas & bahasa mudah dipahami manajemen non-hukum. Hanya merangkum konteks yang Anda masukkan."
                  : "Analisis hukum mendalam format formal (IRAC) untuk tim hukum / klien."}
              </p>

              <div className="space-y-1.5 border-t border-[#E5E5E3] pt-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#18181B]">
                  <input
                    type="checkbox"
                    checked={strictInputOnly}
                    onChange={(e) => setStrictInputOnly(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-[#D4D4D0] accent-[#111827]"
                  />
                  <span>Ketat Sesuai Input (Tanpa Asumsi Tambahan)</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#52525B]">
                  <input
                    type="checkbox"
                    checked={includeFourPerspectives}
                    onChange={(e) =>
                      setIncludeFourPerspectives(e.target.checked)
                    }
                    className="h-3.5 w-3.5 rounded border-[#D4D4D0] accent-[#111827]"
                  />
                  <span>Sertakan 4 Perspektif Hukum &amp; Strategi</span>
                </label>
              </div>
            </div>

            <div className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3">
              <p className="mb-2 text-[11px] font-medium text-[#52525B]">
                Atau kirim pesan suara kronologi perkara:
              </p>
              <VoiceNoteTrigger
                institution={institution}
                mode="memo"
                label="Rekam Suara Perkara"
                disabled={isGenerating}
                onResult={(vn) => {
                  const safe = anonymizeIndonesianPii(vn.instruksi_rapi).maskedText;
                  setVoiceTranscript(vn.transkrip_asli);
                  if (!perihal.trim()) setPerihal(safe.slice(0, 90));
                  setKronologiFakta((prev) =>
                    prev.trim() ? `${prev.trim()}\n\n${safe}` : safe
                  );
                }}
              />
            </div>

            {voiceTranscript && (
              <div className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-[11px] text-[#52525B]">
                <strong className="text-[#18181B]">
                  Salinan Pesan Suara:
                </strong>{" "}
                {voiceTranscript}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#18181B]">
                Judul / Perihal Memo
              </label>
              <input
                type="text"
                required
                value={perihal}
                onChange={(e) => setPerihal(e.target.value)}
                placeholder="Contoh: Mitigasi Risiko Akuisisi Vendor & Sengketa Wanprestasi"
                className="mt-1.5 w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#18181B]">
                Posisi Klien / Perusahaan
              </label>
              <input
                type="text"
                required
                value={posisiKlien}
                onChange={(e) => setPosisiKlien(e.target.value)}
                placeholder="Contoh: Pihak Pembeli / Pemberi Kerja — PT Nusantara Energi"
                className="mt-1.5 w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#18181B]">
                Kronologi Fakta &amp; Permasalahan Hukum
              </label>
              <textarea
                rows={7}
                required
                value={kronologiFakta}
                onChange={(e) => setKronologiFakta(e.target.value)}
                placeholder="Uraikan kronologi kejadian, nilai transaksi/sengketa, klausul bermasalah, dan pertanyaan hukum yang perlu dijawab..."
                className="mt-1.5 w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm leading-relaxed text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none"
              />
            </div>

            {/* Optional Supporting File */}
            <div>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.docx,.txt"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  e.target.value = "";
                  if (f && f.size > 4 * 1024 * 1024) {
                    setErrorMessage(
                      "Ukuran dokumen pendukung maksimal 4 MB."
                    );
                    return;
                  }
                  setSupportingFile(f);
                }}
              />
              {supportingFile ? (
                <div className="flex items-center justify-between rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-xs">
                  <span className="flex items-center gap-1.5 text-[#18181B] break-all">
                    <Paperclip className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    {supportingFile.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSupportingFile(null)}
                    className="ml-2 text-[#71717A] hover:text-[#18181B]"
                    aria-label="Hapus lampiran"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52525B] hover:text-[#18181B]"
                >
                  <Paperclip className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Lampirkan dokumen pendukung (.pdf, .docx, .txt — opsional)
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isGenerating}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#1F2937] disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                  Menyusun Memorandum Hukum...
                </>
              ) : (
                <>
                  <Scale className="h-4 w-4" strokeWidth={1.75} />
                  Susun Legal Memorandum
                </>
              )}
            </button>
          </form>

          {/* 2 Built-in 1-Click Sample Cases */}
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-[#71717A]">
              Contoh Kasus Siap Uji (1-Klik):
            </p>
            {SAMPLE_MEMO_CASES.map((sample, idx) => (
              <button
                key={sample.id}
                type="button"
                disabled={isGenerating}
                onClick={() => handleSampleClick(idx)}
                className="w-full rounded-xl border border-[#E5E5E3] bg-white p-4 text-left transition hover:border-[#111827]/40 disabled:opacity-50"
              >
                <p className="text-xs font-semibold text-[#18181B]">
                  {sample.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                  {sample.subtitle}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Right Column: Formal Law-Firm Legal Memorandum Paper View */}
        <div className="xl:col-span-7">
          {isGenerating ? (
            <div className="flex min-h-[600px] flex-col items-center justify-center rounded-xl border border-[#E5E5E3] bg-white p-10 text-center">
              <Loader2
                className="h-6 w-6 animate-spin text-[#111827]"
                strokeWidth={1.75}
              />
              <p className="mt-3 text-sm font-semibold text-[#18181B]">
                Menyusun Analisis IRAC &amp; Panel 4 Perspektif Hukum...
              </p>
              <p className="mt-1 max-w-md text-xs text-[#71717A]">
                Memeriksa pustaka undang-undang terverifikasi, menyusun matriks
                mitigasi risiko, dan memvalidasi seluruh sitasi.
              </p>
            </div>
          ) : activeMemo ? (
            <div className="space-y-4">
              {/* Export Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[#71717A]">
                  Disusun{" "}
                  {new Date(activeMemo.createdAt).toLocaleString("id-ID", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPrintA4((p) => !p)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:border-[#111827]"
                  >
                    <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {showPrintA4 ? "Tampilan Interaktif" : "Pratinjau Cetak A4"}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportPdf}
                    disabled={isExportingPdf}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-white px-3 py-1.5 text-xs font-medium text-[#0B2545] hover:border-[#1D4ED8] disabled:opacity-50"
                  >
                    {isExportingPdf ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                    ) : (
                      <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                    {isExportingPdf ? "Menyiapkan PDF..." : "Unduh Memo (.pdf)"}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportDocx}
                    disabled={isExportingDocx}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50"
                  >
                    {isExportingDocx ? (
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        strokeWidth={1.75}
                      />
                    ) : (
                      <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                    {isExportingDocx ? "Menyiapkan Word..." : "Unduh Memo (.docx)"}
                  </button>
                </div>
              </div>

              {exportNotice && (
                <div
                  role={exportNotice.type === "error" ? "alert" : "status"}
                  className={`rounded-lg border px-4 py-2 text-xs ${
                    exportNotice.type === "error"
                      ? "border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]"
                      : "border-[#A7F3D0] bg-[#ECFDF5] font-medium text-[#047857]"
                  }`}
                >
                  {exportNotice.text}
                </div>
              )}

              {showPrintA4 ? (
                <DocumentPaperPreview
                  ast={memoResultToDocumentAST(activeMemo.memo, memoStylePreset)}
                  onChangeAst={(next) => setMemoStylePreset(next.stylePreset)}
                  onExportLogged={onExportLogged}
                  allowManualEdit={false}
                />
              ) : (
              /* Paper Sheet */
              <article className="space-y-8 rounded-xl border border-[#E5E5E3] bg-white p-6 shadow-xs sm:p-9">
                {/* Formal Memo Header */}
                <header className="space-y-4 border-b border-[#111827] pb-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-widest text-[#71717A]">
                      Memorandum Hukum Korporat
                    </p>
                    <span
                      className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold ${decisionBadgeStyle(activeMemo.memo.rekomendasi_keputusan)}`}
                    >
                      Rekomendasi: {activeMemo.memo.rekomendasi_keputusan}
                    </span>
                  </div>

                  <dl className="grid gap-2 text-xs sm:grid-cols-12">
                    <dt className="font-semibold text-[#71717A] sm:col-span-3">
                      KEPADA
                    </dt>
                    <dd className="text-[#18181B] sm:col-span-9">
                      {activeMemo.memo.kepada}
                    </dd>
                    <dt className="font-semibold text-[#71717A] sm:col-span-3">
                      DARI
                    </dt>
                    <dd className="text-[#18181B] sm:col-span-9">
                      {activeMemo.memo.dari}
                    </dd>
                    <dt className="font-semibold text-[#71717A] sm:col-span-3">
                      TANGGAL / DIVISI
                    </dt>
                    <dd className="text-[#18181B] sm:col-span-9">
                      {activeMemo.memo.tanggal} — {activeMemo.memo.divisi}
                    </dd>
                    <dt className="font-semibold text-[#71717A] sm:col-span-3">
                      PERIHAL
                    </dt>
                    <dd className="font-semibold text-[#18181B] sm:col-span-9">
                      {activeMemo.memo.perihal}
                    </dd>
                  </dl>
                </header>

                {/* 1. Ringkasan Eksekutif */}
                <section className="space-y-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                    1. Ringkasan Eksekutif
                  </h2>
                  <p className="font-legal-serif text-[15.5px] leading-[1.8] text-[#18181B]">
                    {activeMemo.memo.ringkasan_eksekutif}
                  </p>
                </section>

                {/* 2. Isi Utama: Memo Internal Ringkas vs IRAC Lengkap */}
                {activeMemo.memo.memo_format === "memo_internal" ? (
                  <section className="space-y-5 border-t border-[#E5E5E3] pt-6">
                    {activeMemo.memo.poin_utama &&
                      activeMemo.memo.poin_utama.length > 0 && (
                        <div className="space-y-2">
                          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                            Poin Utama dari Berkas / Sidang / Rapat
                          </h2>
                          <ol className="list-decimal space-y-1.5 pl-5 font-legal-serif text-[15px] leading-[1.7] text-[#18181B]">
                            {activeMemo.memo.poin_utama.map((pt, idx) => (
                              <li key={idx}>{pt}</li>
                            ))}
                          </ol>
                        </div>
                      )}

                    {activeMemo.memo.arti_bagi_keputusan && (
                      <div className="space-y-1.5 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-4">
                        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#18181B]">
                          Artinya bagi Keputusan / Proses Selanjutnya
                        </h2>
                        <p className="font-legal-serif whitespace-pre-wrap text-[15px] leading-[1.75] text-[#18181B]">
                          {activeMemo.memo.arti_bagi_keputusan}
                        </p>
                      </div>
                    )}

                    {activeMemo.memo.langkah_berikutnya &&
                      activeMemo.memo.langkah_berikutnya.length > 0 && (
                        <div className="space-y-2">
                          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                            Langkah Berikutnya
                          </h2>
                          <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-[#18181B]">
                            {activeMemo.memo.langkah_berikutnya.map(
                              (step, idx) => (
                                <li key={idx}>{step}</li>
                              )
                            )}
                          </ol>
                        </div>
                      )}
                  </section>
                ) : (
                  <section className="space-y-4 border-t border-[#E5E5E3] pt-6">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      2. Analisis Hukum (Metode IRAC)
                    </h2>

                    <div className="space-y-1.5">
                      <h3 className="text-sm font-semibold text-[#18181B]">
                        Issue (Pokok Permasalahan Hukum)
                      </h3>
                      <ol className="list-decimal space-y-1.5 pl-5 font-legal-serif text-[15px] leading-relaxed text-[#18181B]">
                        {activeMemo.memo.irac.issue.map((iss, idx) => (
                          <li key={idx}>{iss}</li>
                        ))}
                      </ol>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold text-[#18181B]">
                        Rule (Dasar Hukum &amp; Norma Berlaku)
                      </h3>
                      <p className="font-legal-serif whitespace-pre-wrap text-[15px] leading-[1.8] text-[#18181B]">
                        {activeMemo.memo.irac.rule}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-sm font-semibold text-[#18181B]">
                        Application (Penerapan Hukum terhadap Fakta)
                      </h3>
                      <p className="font-legal-serif whitespace-pre-wrap text-[15px] leading-[1.8] text-[#18181B]">
                        {activeMemo.memo.irac.application}
                      </p>
                    </div>

                    <div className="space-y-1.5 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-4">
                      <h3 className="text-sm font-semibold text-[#18181B]">
                        Conclusion (Kesimpulan Hukum)
                      </h3>
                      <p className="font-legal-serif whitespace-pre-wrap text-[15px] leading-[1.8] text-[#18181B]">
                        {activeMemo.memo.irac.conclusion}
                      </p>
                    </div>
                  </section>
                )}

                {/* 3. Bedah Panel 4 Perspektif Hukum (Hanya jika diaktifkan) */}
                {activeMemo.memo.perspektif_empat_counsel && (
                  <section className="space-y-3 border-t border-[#E5E5E3] pt-6">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      Bedah Panel 4 Perspektif Hukum &amp; Strategi
                    </h2>
                    <FourPerspectivePanel
                      perspectives={activeMemo.memo.perspektif_empat_counsel}
                      compact
                    />
                  </section>
                )}

                {/* 4. Matriks Mitigasi Risiko */}
                {activeMemo.memo.matriks_mitigasi.length > 0 && (
                  <section className="space-y-3 border-t border-[#E5E5E3] pt-6">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      Matriks Mitigasi Risiko &amp; Rencana Aksi
                    </h2>
                    <div className="overflow-x-auto rounded-lg border border-[#E5E5E3]">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#E5E5E3] bg-[#F8F8F7] font-semibold text-[#52525B]">
                            <th className="px-3.5 py-2.5">Risiko</th>
                            <th className="px-3.5 py-2.5">Dampak</th>
                            <th className="px-3.5 py-2.5">Langkah Mitigasi</th>
                            <th className="px-3.5 py-2.5">Penanggung Jawab</th>
                            <th className="px-3.5 py-2.5">Target</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5E5E3]">
                          {activeMemo.memo.matriks_mitigasi.map((row, idx) => (
                            <tr key={idx}>
                              <td className="px-3.5 py-3 font-medium text-[#18181B]">
                                {row.risiko}
                              </td>
                              <td className="px-3.5 py-3">
                                <RiskPill level={row.tingkat_dampak} />
                              </td>
                              <td className="px-3.5 py-3 leading-relaxed text-[#52525B]">
                                {row.langkah_mitigasi}
                              </td>
                              <td className="px-3.5 py-3 text-[#18181B]">
                                {row.penanggung_jawab}
                              </td>
                              <td className="whitespace-nowrap px-3.5 py-3 text-[#52525B]">
                                {row.target_waktu}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                {/* 5. Mandatory Citation Cross-Check Strip */}
                <section className="space-y-3 border-t border-[#E5E5E3] pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      Catatan Dasar Hukum &amp; Status Berlaku
                    </h2>
                    <span className="text-[11px] text-[#71717A]">
                      Klik untuk cek bunyi asli / verifikasi live JDIH
                    </span>
                  </div>
                  {activeMemo.memo.daftar_sitasi.length > 0 ? (
                    <div className="space-y-2">
                      {activeMemo.memo.daftar_sitasi.map((c, idx) => {
                        const statusText =
                          c.status_berlaku ||
                          (c.status_verifikasi === "Terverifikasi Pustaka"
                            ? "Berlaku"
                            : "Perlu Verifikasi Manual");
                        const pillCls =
                          statusText === "Berlaku"
                            ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                            : statusText === "Dicabut / Digantikan"
                              ? "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
                              : "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]";
                        return (
                          <div
                            key={`${c.source_id ?? c.regulasi}-${idx}`}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-xs"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-medium text-[#18181B]">
                                {c.regulasi}
                              </span>
                              <span
                                className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${pillCls}`}
                              >
                                {statusText}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onInspectCitation(c)}
                              className="rounded-md border border-[#111827] bg-white px-2.5 py-1 text-[11px] font-medium text-[#111827] hover:bg-[#111827] hover:text-white"
                            >
                              Cek Live JDIH
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-[#71717A]">
                      Tidak ada pasal spesifik yang dikutip pada ringkasan ini.
                    </p>
                  )}
                  <p className="text-[11px] text-[#71717A]">
                    Cek silang status berlaku regulasi (masih berlaku / diubah /
                    dicabut) melalui JDIH resmi sebelum keputusan akhir.
                  </p>
                </section>
              </article>
              )}
            </div>
          ) : (
            <div className="flex min-h-[600px] flex-col items-center justify-center rounded-xl border border-[#E5E5E3] bg-white p-10 text-center">
              <FileText
                className="h-9 w-9 text-[#D4D4D0]"
                strokeWidth={1.5}
              />
              <h2 className="mt-3 text-sm font-semibold text-[#18181B]">
                Lembar Memorandum Hukum
              </h2>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-[#71717A]">
                Isi kronologi perkara di sisi kiri atau pilih salah satu contoh
                kasus untuk menyusun Legal Memorandum IRAC lengkap dengan Panel
                4 Perspektif dan Matriks Mitigasi Risiko.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
