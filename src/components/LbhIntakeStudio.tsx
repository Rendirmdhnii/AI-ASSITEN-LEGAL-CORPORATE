"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckSquare,
  Download,
  FileText,
  Loader2,
  Mic,
  MicOff,
} from "lucide-react";
import { CitationPill } from "@/components/CitationInspectorDrawer";
import { DocumentPaperPreview } from "@/components/DocumentPaperPreview";
import { PiiAnonymizerBar } from "@/components/PiiAnonymizerBar";
import { VoiceNoteTrigger } from "@/components/VoiceNoteTrigger";
import { anonymizeIndonesianPii } from "@/lib/anonymizer";
import { lbhResultToDocumentAST } from "@/lib/document-normalizer";
import { exportLegalDocx } from "@/lib/export-docx";
import { exportLegalPdf } from "@/lib/export-pdf";
import type { DocumentStylePreset } from "@/types/document-ast";
import type {
  LbhIntakeInput,
  LbhIntakeResult,
  StatuteCorpusEntry,
  VerifiedCitation,
} from "@/types/legal";

interface LbhIntakeStudioProps {
  customCorpus: StatuteCorpusEntry[];
  pendingVoiceLbh?: {
    id: number;
    prompt: string;
    transcript: string;
  } | null;
  onConsumeVoiceLbh?: () => void;
  onInspectCitation: (citation: VerifiedCitation) => void;
  onCaseProcessed: (title: string) => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string };
    };
  };
}

const DEMO_LBH_INPUT: LbhIntakeInput = {
  siapaMengalami:
    "Bapak Slamet Riyadi (NIK 3174051204850004, No HP 0812-8899-4455), buruh gudang bersama 12 rekan kerja",
  pihakBermasalah: "PT Logistik Maju Bersama (alamat Jl. Raya Cakung Cilincing No. 45)",
  ceritaKejadian:
    "Saya sudah bekerja 3 tahun 6 bulan di gudang PT Logistik Maju Bersama sejak Oktober 2022 dengan gaji Rp 4.800.000 per bulan. Selama bekerja kontrak diperpanjang lisan setiap 6 bulan. Pada tanggal 10 Maret 2026 gaji bulan Februari belum dibayar sama sekali. Ketika kami menanyakan upah pada 25 Maret 2026, mandor langsung memberhentikan kami secara lisan hari itu juga tanpa surat PHK, tanpa uang pesangon, dan tanpa uang kompensasi kontrak.",
  buktiDimiliki:
    "Tangkapan layar chat WhatsApp jadwal kerja, mutasi rekening bank penerimaan gaji bulanan, kartu identitas gudang, dan KTP.",
  harapanBantuan:
    "Ingin upah bulan Februari dibayarkan penuh dan hak pesangon/kompensasi PHK kami diberikan sesuai aturan hukum.",
};

export function LbhIntakeStudio({
  customCorpus,
  pendingVoiceLbh,
  onConsumeVoiceLbh,
  onInspectCitation,
  onCaseProcessed,
}: LbhIntakeStudioProps) {
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const [form, setForm] = useState<LbhIntakeInput>({
    siapaMengalami: "",
    ceritaKejadian: "",
    pihakBermasalah: "",
    buktiDimiliki: "",
    harapanBantuan: "",
  });

  const [piiEnabled, setPiiEnabled] = useState(true);
  const [customPiiTerms, setCustomPiiTerms] = useState("");

  const [speechSupported, setSpeechSupported] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorRetryable, setErrorRetryable] = useState(false);
  const [lastInput, setLastInput] = useState<LbhIntakeInput | null>(null);
  const [result, setResult] = useState<LbhIntakeResult | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    setSpeechSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleVoiceRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechCtor) return;

    const recognition = new SpeechCtor();
    recognition.lang = "id-ID";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let finalChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalChunk += event.results[i][0].transcript + " ";
        }
      }
      if (finalChunk.trim()) {
        setForm((prev) => ({
          ...prev,
          ceritaKejadian: prev.ceritaKejadian
            ? `${prev.ceritaKejadian.trim()} ${finalChunk.trim()}`
            : finalChunk.trim(),
        }));
      }
    };
    recognition.onerror = () => setIsRecording(false);
    recognition.onend = () => setIsRecording(false);

    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
  };

  const processLbhCase = async (inputData: LbhIntakeInput) => {
    setLastInput(inputData);
    setErrorMessage(null);
    setErrorRetryable(false);
    setIsProcessing(true);

    const terms = customPiiTerms
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const mask = (s: string) =>
      piiEnabled && s.trim()
        ? anonymizeIndonesianPii(s, terms).maskedText
        : s;

    const safePayload: LbhIntakeInput = {
      siapaMengalami: mask(inputData.siapaMengalami),
      ceritaKejadian: mask(inputData.ceritaKejadian),
      pihakBermasalah: mask(inputData.pihakBermasalah),
      buktiDimiliki: mask(inputData.buktiDimiliki),
      harapanBantuan: mask(inputData.harapanBantuan),
    };

    try {
      const res = await fetch("/api/lbh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: safePayload,
          customCorpus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(
          data.error || "Gagal menyusun ringkasan perkara LBH."
        );
        setErrorRetryable(data.retryable !== false);
        return;
      }

      const parsed = data.result as LbhIntakeResult;
      setResult(parsed);
      onCaseProcessed(parsed.judul_kasus);
    } catch {
      setErrorMessage(
        "Permintaan belum dapat diselesaikan saat ini. Silakan periksa koneksi Anda dan coba kembali."
      );
      setErrorRetryable(true);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.ceritaKejadian.trim()) return;
    await processLbhCase(form);
  };

  const handleLoadDemo = async () => {
    setForm(DEMO_LBH_INPUT);
    await processLbhCase(DEMO_LBH_INPUT);
  };

  useEffect(() => {
    if (!pendingVoiceLbh) return;
    const nextInput: LbhIntakeInput = {
      siapaMengalami: "Pemohon Bantuan Hukum (melalui Pesan Suara)",
      ceritaKejadian: pendingVoiceLbh.prompt,
      pihakBermasalah: "",
      buktiDimiliki: "",
      harapanBantuan: "Pendampingan dan nasihat hukum dari LBH",
    };
    setForm(nextInput);
    setVoiceTranscript(pendingVoiceLbh.transcript);
    onConsumeVoiceLbh?.();
    void processLbhCase(nextInput);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingVoiceLbh?.id]);

  const combinedTextForPreview = [
    form.siapaMengalami,
    form.pihakBermasalah,
    form.ceritaKejadian,
  ]
    .filter(Boolean)
    .join("\n");

  const [lbhStylePreset, setLbhStylePreset] =
    useState<DocumentStylePreset>("klasik_hukum");
  const [showPrintA4, setShowPrintA4] = useState(false);
  const [exportingFmt, setExportingFmt] = useState<"pdf" | "docx" | null>(null);
  const [exportNotice, setExportNotice] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const handleExportLbh = async (fmt: "pdf" | "docx") => {
    if (!result || exportingFmt) return;
    setExportingFmt(fmt);
    setExportNotice(null);
    try {
      const ast = lbhResultToDocumentAST(result, lbhStylePreset);
      if (fmt === "pdf") {
        await exportLegalPdf(ast, `Ringkasan_LBH_${result.judul_kasus}`);
        setExportNotice({ type: "success", text: "Berkas PDF (.pdf) siap diunduh." });
      } else {
        await exportLegalDocx(ast, `Ringkasan_LBH_${result.judul_kasus}`);
        setExportNotice({ type: "success", text: "Berkas Word (.docx) siap diunduh." });
      }
    } catch (err) {
      console.error("[LexaNusa LBH Export]", err);
      setExportNotice({
        type: "error",
        text: "Berkas belum dapat diunduh. Silakan coba kembali atau gunakan Pratinjau Cetak A4.",
      });
    } finally {
      setExportingFmt(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#18181B]">
            Mode LBH — Penerimaan &amp; Kronologi Warga
          </h1>
          <p className="mt-1 text-sm text-[#52525B]">
            Formulir berbahasa sehari-hari dengan dukungan rekam suara (Bahasa
            Indonesia) untuk menyusun kronologi rapi, hak hukum warga, dan
            daftar periksa penerimaan LBH (UU No. 16/2011).
          </p>
        </div>

        <button
          type="button"
          onClick={handleLoadDemo}
          disabled={isProcessing}
          className="shrink-0 rounded-lg border border-[#E5E5E3] bg-white px-3.5 py-2 text-xs font-medium text-[#18181B] hover:bg-[#F8F8F7] disabled:opacity-50"
        >
          Muat Contoh Kasus Warga (PHK Sepihak &amp; Upah Tidak Dibayar)
        </button>
      </div>

      <PiiAnonymizerBar
        enabled={piiEnabled}
        onToggle={setPiiEnabled}
        customTermsRaw={customPiiTerms}
        onChangeCustomTerms={setCustomPiiTerms}
        sampleTextForPreview={combinedTextForPreview}
      />

      {errorMessage && (
        <div className="flex flex-col gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-xs text-[#991B1B] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{errorMessage}</span>
          </div>
          {errorRetryable && lastInput && (
            <button
              type="button"
              onClick={() => processLbhCase(lastInput)}
              disabled={isProcessing}
              className="shrink-0 self-start rounded-md bg-[#991B1B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#7F1D1D] disabled:opacity-50 sm:self-auto"
            >
              Coba Lagi
            </button>
          )}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left: Plain-Language Intake Form + Voice Note & Dictation */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-[#E5E5E3] bg-white p-6 xl:col-span-5"
        >
          <div className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3">
            <p className="mb-2 text-[11px] font-medium text-[#52525B]">
              Rekam suara secara langsung atau unggah rekaman suara:
            </p>
            <VoiceNoteTrigger
              institution="lbh"
              mode="lbh"
              label="Rekam Suara Warga"
              disabled={isProcessing}
              onResult={(vn) => {
                setVoiceTranscript(vn.transkrip_asli);
                const nextForm: LbhIntakeInput = {
                  ...form,
                  ceritaKejadian: form.ceritaKejadian.trim()
                    ? `${form.ceritaKejadian.trim()}\n\n${vn.instruksi_rapi}`
                    : vn.instruksi_rapi,
                };
                setForm(nextForm);
              }}
            />
          </div>

          {voiceTranscript && (
            <div className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-[11px] text-[#52525B]">
              <strong className="text-[#18181B]">
                Disusun dari pesan suara:
              </strong>{" "}
              {voiceTranscript}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-[#18181B]">
              Siapa yang mengalami masalah?
            </label>
            <input
              type="text"
              value={form.siapaMengalami}
              onChange={(e) =>
                setForm((p) => ({ ...p, siapaMengalami: e.target.value }))
              }
              placeholder="Contoh: Saya sendiri / keluarga / 10 pekerja pabrik..."
              className="mt-1.5 w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-medium text-[#18181B]">
                Ceritakan kejadiannya dari awal sampai sekarang
              </label>
              {speechSupported ? (
                <button
                  type="button"
                  onClick={toggleVoiceRecording}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                    isRecording
                      ? "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
                      : "border-[#E5E5E3] bg-[#F8F8F7] text-[#18181B] hover:bg-white"
                  }`}
                >
                  {isRecording ? (
                    <>
                      <MicOff className="h-3 w-3" strokeWidth={1.75} />
                      Mendengarkan... Klik untuk berhenti
                    </>
                  ) : (
                    <>
                      <Mic className="h-3 w-3" strokeWidth={1.75} />
                      Rekam Suara (Bahasa Indonesia)
                    </>
                  )}
                </button>
              ) : (
                <span className="text-[11px] text-[#71717A]">
                  Dikte suara tersedia di Chrome / Edge
                </span>
              )}
            </div>
            <textarea
              rows={6}
              required
              value={form.ceritaKejadian}
              onChange={(e) =>
                setForm((p) => ({ ...p, ceritaKejadian: e.target.value }))
              }
              placeholder="Tulis atau ucapkan urutan kejadian dengan bahasa sehari-hari..."
              className="mt-1.5 w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3 text-sm leading-relaxed text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#18181B]">
              Siapa pihak yang bermasalah dengan Anda?
            </label>
            <input
              type="text"
              value={form.pihakBermasalah}
              onChange={(e) =>
                setForm((p) => ({ ...p, pihakBermasalah: e.target.value }))
              }
              placeholder="Nama perusahaan, pemilik lahan, atau pihak lawan..."
              className="mt-1.5 w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#18181B]">
              Bukti atau surat apa yang sudah dimiliki?
            </label>
            <textarea
              rows={2}
              value={form.buktiDimiliki}
              onChange={(e) =>
                setForm((p) => ({ ...p, buktiDimiliki: e.target.value }))
              }
              placeholder="Misal: KTP, slip gaji, chat WA, foto, kwitansi, surat pemecatan..."
              className="mt-1.5 w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#18181B]">
              Apa harapan atau bantuan yang diinginkan?
            </label>
            <textarea
              rows={2}
              value={form.harapanBantuan}
              onChange={(e) =>
                setForm((p) => ({ ...p, harapanBantuan: e.target.value }))
              }
              placeholder="Misal: gaji dibayar, pendampingan mediasi, perlindungan dari penggusuran..."
              className="mt-1.5 w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isProcessing || !form.ceritaKejadian.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1F2937] disabled:opacity-50"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                Menyusun Ringkasan Kronologi LBH...
              </>
            ) : (
              <>
                <FileText className="h-4 w-4" strokeWidth={1.75} />
                Susun Ringkasan Perkara LBH
              </>
            )}
          </button>
        </form>

        {/* Right: Structured Chronology & Citizen Rights Brief */}
        <div className="xl:col-span-7">
          {isProcessing ? (
            <div className="flex min-h-[540px] flex-col items-center justify-center rounded-xl border border-[#E5E5E3] bg-white p-10 text-center">
              <Loader2
                className="h-6 w-6 animate-spin text-[#111827]"
                strokeWidth={1.75}
              />
              <p className="mt-3 text-sm font-semibold text-[#18181B]">
                Menyusun Kronologi &amp; Hak Hukum Warga...
              </p>
            </div>
          ) : result ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-end gap-2">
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
                  disabled={exportingFmt !== null}
                  onClick={() => handleExportLbh("pdf")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-white px-3 py-1.5 text-xs font-medium text-[#0B2545] hover:border-[#1D4ED8] disabled:opacity-50"
                >
                  {exportingFmt === "pdf" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                  ) : (
                    <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                  {exportingFmt === "pdf" ? "Menyiapkan PDF..." : "Unduh Ringkasan (.pdf)"}
                </button>
                <button
                  type="button"
                  disabled={exportingFmt !== null}
                  onClick={() => handleExportLbh("docx")}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50"
                >
                  {exportingFmt === "docx" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                  ) : (
                    <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                  {exportingFmt === "docx" ? "Menyiapkan Word..." : "Unduh Ringkasan (.docx)"}
                </button>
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
                  ast={lbhResultToDocumentAST(result, lbhStylePreset)}
                  onChangeAst={(next) => setLbhStylePreset(next.stylePreset)}
                  allowManualEdit={false}
                />
              ) : (
              <article className="space-y-6 rounded-xl border border-[#E5E5E3] bg-white p-6 sm:p-8">
                <header className="border-b border-[#E5E5E3] pb-4">
                  <span className="rounded bg-[#F4F4F5] px-2 py-0.5 text-xs font-medium text-[#52525B]">
                    {result.klasifikasi_perkara}
                  </span>
                  <h2 className="mt-2 text-lg font-semibold text-[#18181B]">
                    {result.judul_kasus}
                  </h2>
                </header>

                {/* 1. Ringkasan Kronologi Terstruktur */}
                <section className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                    1. Ringkasan Kronologi Terstruktur
                  </h3>
                  <ol className="space-y-2.5 border-l-2 border-[#E5E5E3] pl-4">
                    {result.ringkasan_kronologi.map((k, idx) => (
                      <li key={idx} className="space-y-0.5">
                        <p className="text-xs font-semibold text-[#18181B]">
                          {k.waktu}
                        </p>
                        <p className="font-legal-serif text-sm leading-relaxed text-[#52525B]">
                          {k.peristiwa}
                        </p>
                      </li>
                    ))}
                  </ol>
                </section>

                {/* 2. Penjelasan Sederhana & Hak Hukum Warga */}
                <section className="space-y-3 border-t border-[#E5E5E3] pt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                    2. Hak Hukum Warga (Bahasa Sederhana)
                  </h3>
                  <p className="font-legal-serif text-[15px] leading-relaxed text-[#18181B]">
                    {result.penjelasan_sederhana}
                  </p>
                  <ul className="space-y-1.5 text-sm text-[#52525B]">
                    {result.hak_hukum_warga.map((hak, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#065F46]" />
                        <span>{hak}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                {/* 3. Checklist Berkas Penerimaan LBH */}
                <section className="space-y-2.5 border-t border-[#E5E5E3] pt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                    3. Daftar Periksa Berkas Penerimaan LBH (UU No. 16/2011)
                  </h3>
                  <div className="space-y-2">
                    {result.checklist_berkas_lbh.map((c, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3"
                      >
                        <CheckSquare
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#52525B]"
                          strokeWidth={1.75}
                        />
                        <div className="text-xs">
                          <p className="font-semibold text-[#18181B]">
                            {c.dokumen}{" "}
                            <span className="font-normal text-[#71717A]">
                              ({c.wajib ? "Wajib" : "Pendukung"})
                            </span>
                          </p>
                          <p className="mt-0.5 text-[#52525B]">{c.catatan}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 4. Langkah Awal Pendampingan */}
                <section className="grid gap-4 border-t border-[#E5E5E3] pt-5 sm:grid-cols-2">
                  <div className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-4">
                    <p className="text-xs font-semibold text-[#18181B]">
                      Jalur Non-Litigasi (Mediasi / Bipartit)
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#52525B]">
                      {result.langkah_awal_pendampingan.jalur_non_litigasi.map(
                        (s, i) => (
                          <li key={i}>• {s}</li>
                        )
                      )}
                    </ul>
                  </div>
                  <div className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-4">
                    <p className="text-xs font-semibold text-[#18181B]">
                      Jalur Litigasi (Pengadilan / PHI)
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#52525B]">
                      {result.langkah_awal_pendampingan.jalur_litigasi.map(
                        (s, i) => (
                          <li key={i}>• {s}</li>
                        )
                      )}
                    </ul>
                  </div>
                </section>

                {result.daftar_sitasi.length > 0 && (
                  <section className="border-t border-[#E5E5E3] pt-4">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      Dasar Hukum Terverifikasi
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {result.daftar_sitasi.map((c, idx) => (
                        <CitationPill
                          key={`${c.source_id ?? c.regulasi}-${idx}`}
                          citation={c}
                          onClick={onInspectCitation}
                        />
                      ))}
                    </div>
                  </section>
                )}
              </article>
              )}
            </div>
          ) : (
            <div className="flex min-h-[540px] flex-col items-center justify-center rounded-xl border border-[#E5E5E3] bg-white p-10 text-center">
              <FileText
                className="h-9 w-9 text-[#D4D4D0]"
                strokeWidth={1.5}
              />
              <p className="mt-3 text-sm font-semibold text-[#18181B]">
                Ringkasan Kronologi &amp; Berkas LBH
              </p>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-[#71717A]">
                Ketik atau rekam cerita warga di sisi kiri untuk secara otomatis
                menyusun kronologi terstruktur, penjelasan hak hukum, dan
                daftar periksa berkas bantuan hukum.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
