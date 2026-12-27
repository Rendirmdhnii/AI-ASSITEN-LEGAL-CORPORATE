"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  Loader2,
  MessageSquare,
  RefreshCw,
  Send,
} from "lucide-react";
import {
  CitationInspectorDrawer,
  CitationPill,
} from "@/components/CitationInspectorDrawer";
import { PiiAnonymizerBar } from "@/components/PiiAnonymizerBar";
import { PortalFooter } from "@/components/PortalFooter";
import { PortalHeader } from "@/components/PortalHeader";
import { VoiceNoteTrigger } from "@/components/VoiceNoteTrigger";
import { PaperShimmer } from "@/components/motion/PaperShimmer";
import { RevealSection } from "@/components/motion/RevealSection";
import { anonymizeIndonesianPii } from "@/lib/anonymizer";
import { PLAIN_LEGAL_GLOSSARY } from "@/lib/plain-terms";
import { LegalStorageService } from "@/lib/storage";
import { useUxMode } from "@/lib/ux-mode";
import type { AskLawResponse } from "@/app/api/ask-law/route";
import type { StatuteCorpusEntry, VerifiedCitation } from "@/types/legal";

const SAMPLE_QUESTIONS = [
  "Bagaimana ketentuan pesangon apabila terjadi pemutusan hubungan kerja tanpa surat peringatan?",
  "Penyewa ruko menunggak pembayaran sewa selama 3 bulan, apakah pemilik dapat langsung melakukan pengosongan?",
  "Apa syarat dasar pendirian Perseroan Terbatas (PT) dan pengurusan NIB melalui sistem OSS?",
  "Berapa batas waktu pengajuan banding dalam perkara perdata setelah putusan diucapkan?",
];

function KlinikInner() {
  const searchParams = useSearchParams();
  const [uxMode] = useUxMode();
  const [question, setQuestion] = useState("");
  const [piiEnabled, setPiiEnabled] = useState(true);
  const [customPii, setCustomPii] = useState("");
  const [customCorpus, setCustomCorpus] = useState<StatuteCorpusEntry[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorRetryable, setErrorRetryable] = useState(false);
  const [result, setResult] = useState<AskLawResponse | null>(null);
  const [inspectedCitation, setInspectedCitation] =
    useState<VerifiedCitation | null>(null);

  useEffect(() => {
    setCustomCorpus(LegalStorageService.getCustomCorpus());
  }, []);

  const askQuestion = async (qOverride?: string) => {
    const rawQ = (qOverride ?? question).trim();
    if (!rawQ || isLoading) return;
    setErrorMsg(null);
    setErrorRetryable(false);
    setIsLoading(true);
    try {
      const terms = customPii
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const safeQ = piiEnabled
        ? anonymizeIndonesianPii(rawQ, terms).maskedText
        : rawQ;

      const res = await fetch("/api/ask-law", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: safeQ,
          uxMode,
          customCorpus,
        }),
      });
      const text = await res.text();
      let data: {
        result?: AskLawResponse;
        error?: string;
        retryable?: boolean;
      } = {};
      try {
        data = JSON.parse(text);
      } catch {
        data = {
          error: "Permintaan belum dapat diselesaikan saat ini. Silakan coba kembali.",
          retryable: true,
        };
      }

      if (!res.ok || !data.result) {
        setErrorMsg(data.error || "Pertanyaan hukum belum dapat diproses saat ini.");
        setErrorRetryable(data.retryable !== false);
        return;
      }
      setResult(data.result);
    } catch {
      setErrorMsg("Permintaan belum dapat diselesaikan saat ini. Silakan periksa koneksi Anda dan coba kembali.");
      setErrorRetryable(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const initialQ = searchParams.get("q");
    if (initialQ && initialQ.trim()) {
      setQuestion(initialQ.trim());
      void askQuestion(initialQ.trim());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FB] text-[#0B2545]">
      <PortalHeader />

      {/* Compact Corporate Navy Page Banner */}
      <section className="hero-navy-surface px-4 py-10 sm:px-8">
        <div
          aria-hidden="true"
          className="hero-navy-grid pointer-events-none absolute inset-0"
        />
        <div className="relative z-10 mx-auto max-w-4xl space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#BFDBFE]">
            <Link href="/" className="hover:text-white">
              Beranda
            </Link>
            <span>/</span>
            <span className="text-white">Klinik Tanya Jawab Hukum</span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-[#EFF6FF]">
            <MessageSquare className="h-3.5 w-3.5 text-[#93C5FD]" strokeWidth={1.75} />
            Klinik Tanya Jawab Hukum —{" "}
            {uxMode === "simpel" ? "Mode Bahasa Awam" : "Mode Profesional"}
          </span>
          <h1 className="font-legal-serif text-3xl font-bold text-white">
            Tanya Masalah Hukum dengan Bahasa Sehari-hari
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#DBEAFE]">
            Sampaikan pertanyaan Anda melalui tulisan atau rekaman suara.
            Jawaban dilengkapi langkah praktis, penjelasan istilah sederhana,
            dan rujukan pasal resmi yang berlaku.
          </p>
        </div>
      </section>

      <main className="flex-1 px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-4xl space-y-6">
          {/* Input Box */}
          <div className="space-y-4 rounded-xl border border-[#DCE4EF] bg-white p-5 shadow-xs">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void askQuestion();
              }}
              className="space-y-3"
            >
              <textarea
                rows={4}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Tuliskan pertanyaan hukum Anda secara singkat. Contoh: Bagaimana ketentuan pesangon jika terjadi PHK tanpa surat peringatan?"
                className="w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3.5 text-sm leading-relaxed text-[#0F172A] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <VoiceNoteTrigger
                  institution="perusahaan"
                  mode="chat"
                  label="Rekam Suara"
                  disabled={isLoading}
                  onResult={(vn) => {
                    const safe = anonymizeIndonesianPii(
                      vn.instruksi_rapi
                    ).maskedText;
                    setQuestion(safe);
                    void askQuestion(safe);
                  }}
                />
                <button
                  type="submit"
                  disabled={isLoading || !question.trim()}
                  className="btn-tactile inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1E40AF] disabled:opacity-50"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                      Menyiapkan Jawaban...
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Ajukan Pertanyaan
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* 4 Sample Questions */}
            <div className="space-y-1.5 border-t border-[#E5E5E3] pt-3">
              <p className="text-[11px] font-medium text-[#71717A]">
                Contoh pertanyaan:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_QUESTIONS.map((sq) => (
                  <button
                    key={sq}
                    type="button"
                    disabled={isLoading}
                    onClick={() => {
                      setQuestion(sq);
                      void askQuestion(sq);
                    }}
                    className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-1.5 text-left text-xs text-[#475569] transition hover:border-[#1D4ED8] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                  >
                    {sq}
                  </button>
                ))}
              </div>
            </div>

            <PiiAnonymizerBar
              enabled={piiEnabled}
              onToggle={setPiiEnabled}
              customTermsRaw={customPii}
              onChangeCustomTerms={setCustomPii}
              sampleTextForPreview={question}
            />

            {errorMsg && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]">
                <span className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>{errorMsg}</span>
                </span>
                {errorRetryable && (
                  <button
                    type="button"
                    onClick={() => askQuestion()}
                    className="inline-flex items-center gap-1 rounded-md border border-[#991B1B] bg-white px-2.5 py-1 text-[11px] font-medium text-[#991B1B]"
                  >
                    <RefreshCw className="h-3 w-3" strokeWidth={1.75} />
                    Coba Lagi
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Structured Answer Card */}
          {isLoading && !result && (
            <PaperShimmer
              title="Mencari dasar hukum & menyusun jawaban..."
              subtitle="LexaNusa sedang mencocokkan pertanyaan dengan pustaka peraturan terverifikasi."
              lines={5}
            />
          )}

          {result && (
            <RevealSection className="surface-elevated space-y-4 rounded-xl border border-[#E5E5E3] bg-white p-6">
              <div className="space-y-2 border-b border-[#E5E5E3] pb-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#065F46]">
                  Jawaban Singkat
                </p>
                <p className="font-legal-serif text-base leading-relaxed text-[#0F172A]">
                  {result.jawaban_singkat}
                </p>
              </div>

              {result.penjelasan_langkah_demi_langkah.length > 0 && (
                <div className="space-y-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                    Langkah yang Dapat Dilakukan
                  </h2>
                  <ol className="space-y-2">
                    {result.penjelasan_langkah_demi_langkah.map((step, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3.5 py-2.5 text-xs leading-relaxed text-[#0F172A]"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#111827] text-[10px] font-semibold text-white">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {result.istilah_penting.length > 0 && (
                <div className="space-y-2 border-t border-[#E5E5E3] pt-4">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                    Kamus Istilah Penting
                  </h2>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {result.istilah_penting.map((it, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3 text-xs"
                      >
                        <p className="font-semibold text-[#0F172A]">
                          {it.istilah}
                        </p>
                        <p className="mt-0.5 text-[#475569]">
                          {it.arti_sederhana}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2 border-t border-[#E5E5E3] pt-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                  Dasar Hukum &amp; Verifikasi Pasal
                </h2>
                <p className="text-xs text-[#475569]">{result.catatan_sumber}</p>
                {result.dasar_hukum.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {result.dasar_hukum.map((cit, idx) => (
                      <CitationPill
                        key={idx}
                        citation={cit}
                        onClick={setInspectedCitation}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* 1-Click Next Action into Workspace */}
              <div className="flex flex-col gap-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#0B2545]">
                    {result.saran_fitur_lanjutan.label}
                  </p>
                  <p className="mt-0.5 text-xs text-[#475569]">
                    {result.saran_fitur_lanjutan.deskripsi}
                  </p>
                </div>
                <Link
                  href={result.saran_fitur_lanjutan.href}
                  className="btn-tactile inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                >
                  Buka di Ruang Kerja
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            </RevealSection>
          )}

          {/* Mini Plain-Language Glossary Reference */}
          <div className="rounded-xl border border-[#E5E5E3] bg-white p-5 space-y-3">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#0F172A]" strokeWidth={1.75} />
              <h2 className="text-sm font-semibold text-[#0F172A]">
                Panduan Istilah Hukum
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {PLAIN_LEGAL_GLOSSARY.map((item) => (
                <div
                  key={item.legalTerm}
                  className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3 text-xs"
                >
                  <p className="font-semibold text-[#0F172A]">
                    {item.plainLabel}{" "}
                    <span className="font-normal text-[#71717A]">
                      ({item.legalTerm})
                    </span>
                  </p>
                  <p className="mt-0.5 text-[#475569]">{item.shortExplain}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      <PortalFooter />

      <CitationInspectorDrawer
        citation={inspectedCitation}
        customCorpus={customCorpus}
        onClose={() => setInspectedCitation(null)}
      />
    </div>
  );
}

export default function KlinikPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8F8F7] text-xs text-[#71717A]">
          Memuat Klinik Tanya Hukum...
        </div>
      }
    >
      <KlinikInner />
    </Suspense>
  );
}
