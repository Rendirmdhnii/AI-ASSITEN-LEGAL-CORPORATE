"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  X,
} from "lucide-react";
import { getCorpusMap } from "@/lib/rag-retriever";
import type {
  LiveCitationVerification,
  StatuteCorpusEntry,
  VerifiedCitation,
} from "@/types/legal";

interface CitationInspectorDrawerProps {
  citation: VerifiedCitation | null;
  customCorpus: StatuteCorpusEntry[];
  onClose: () => void;
  onLiveVerified?: (regulasi: string) => void;
}

export function CitationPill({
  citation,
  onClick,
}: {
  citation: VerifiedCitation;
  onClick: (citation: VerifiedCitation) => void;
}) {
  const isVerified = citation.status_verifikasi === "Terverifikasi Pustaka";
  return (
    <button
      type="button"
      onClick={() => onClick(citation)}
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-left text-xs font-medium transition ${
        isVerified
          ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] hover:border-[#059669]"
          : "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] hover:border-[#D97706]"
      }`}
    >
      <BookOpen className="h-3 w-3 shrink-0" strokeWidth={1.75} />
      <span>{citation.regulasi}</span>
      <span className="text-[10px] opacity-80">
        {isVerified
          ? citation.status_berlaku || "Berlaku"
          : "Verifikasi Manual"}
      </span>
    </button>
  );
}

export function CitationInspectorDrawer({
  citation,
  customCorpus,
  onClose,
  onLiveVerified,
}: CitationInspectorDrawerProps) {
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [liveResult, setLiveResult] = useState<LiveCitationVerification | null>(
    null
  );

  const corpusEntry = useMemo(() => {
    if (!citation?.source_id) return null;
    return getCorpusMap(customCorpus).get(citation.source_id) ?? null;
  }, [citation, customCorpus]);

  useEffect(() => {
    setLiveResult(null);
    setVerifyError(null);
    setIsVerifying(false);
  }, [citation]);

  if (!citation) return null;

  const isVerified = citation.status_verifikasi === "Terverifikasi Pustaka";

  const handleLiveVerify = async () => {
    setIsVerifying(true);
    setVerifyError(null);
    try {
      const res = await fetch("/api/verify-citation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          regulasi: corpusEntry
            ? `${corpusEntry.regulasi} ${corpusEntry.pasal}`
            : citation.regulasi,
          context: citation.kutipan_relevan,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVerifyError(
          data.error || "Gagal memverifikasi regulasi secara langsung."
        );
        return;
      }
      setLiveResult(data as LiveCitationVerification);
      onLiveVerified?.(citation.regulasi);
    } catch {
      setVerifyError(
        "Permintaan belum dapat diselesaikan saat ini. Silakan periksa koneksi Anda dan coba kembali."
      );
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#18181B]/25"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-[#E5E5E3] bg-white shadow-lg">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E5E3] px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
              Inspector Sumber Hukum
            </p>
            <h2 className="mt-0.5 text-base font-semibold text-[#18181B]">
              {corpusEntry
                ? `${corpusEntry.regulasi} — ${corpusEntry.pasal}`
                : citation.regulasi}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#71717A] hover:bg-[#F8F8F7] hover:text-[#18181B]"
            aria-label="Tutup inspector"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Verification Status Banner */}
          <div
            className={`flex items-start gap-2.5 rounded-lg border p-3.5 text-xs ${
              isVerified
                ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                : "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
            }`}
          >
            {isVerified ? (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
              />
            ) : (
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
              />
            )}
            <div className="space-y-0.5">
              <p className="font-semibold">{citation.status_verifikasi}</p>
              <p className="leading-relaxed">
                {isVerified
                  ? `Tercocokkan secara eksak dengan Pustaka Hukum Terverifikasi (${citation.source_id}).`
                  : "Rujukan ini tidak ditemukan pada pustaka lokal terverifikasi. Gunakan verifikasi langsung JDIH di bawah ini sebelum dijadikan dasar keputusan."}
              </p>
            </div>
          </div>

          {/* Verbatim / Substantive Text */}
          {corpusEntry ? (
            <div className="space-y-3 rounded-xl border border-[#E5E5E3] bg-[#F8F8F7] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#18181B]">
                  {corpusEntry.judul}
                </span>
                <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] text-[#52525B] border border-[#E5E5E3]">
                  {corpusEntry.source_id}
                </span>
              </div>
              <p className="text-xs text-[#065F46]">
                <strong>Status: {corpusEntry.status_berlaku}</strong> —{" "}
                {corpusEntry.keterangan_status}
              </p>
              <p className="font-legal-serif text-[15px] leading-[1.75] text-[#18181B]">
                {corpusEntry.teks_substansi}
              </p>
              {corpusEntry.url_resmi && (
                <a
                  href={corpusEntry.url_resmi}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111827] underline underline-offset-2 hover:text-[#52525B]"
                >
                  Buka Portal Peraturan Resmi
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                </a>
              )}
            </div>
          ) : (
            <div className="space-y-2 rounded-xl border border-[#E5E5E3] bg-[#F8F8F7] p-4">
              <p className="text-xs font-semibold text-[#18181B]">
                Kutipan / Konteks Rujukan
              </p>
              <p className="font-legal-serif text-sm leading-relaxed text-[#52525B]">
                {citation.kutipan_relevan}
              </p>
            </div>
          )}

          {/* Live JDIH Verification Action */}
          <div className="space-y-3 border-t border-[#E5E5E3] pt-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[#18181B]">
                  Verifikasi Live via JDIH
                </p>
                <p className="text-xs text-[#71717A]">
                  Cek status keberlakuan terkini di peraturan.bpk.go.id &amp;
                  jdih.setneg.go.id.
                </p>
              </div>
              <button
                type="button"
                onClick={handleLiveVerify}
                disabled={isVerifying}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#111827] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#1F2937] disabled:opacity-50"
              >
                {isVerifying ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    strokeWidth={1.75}
                  />
                ) : (
                  <Globe className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
                {isVerifying ? "Memeriksa..." : "Verifikasi Live"}
              </button>
            </div>

            {verifyError && (
              <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                {verifyError}
              </div>
            )}

            {liveResult && (
              <div className="space-y-3 rounded-xl border border-[#E5E5E3] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#065F46]">
                  Hasil Verifikasi Web Resmi
                </p>
                <div className="whitespace-pre-wrap text-xs leading-relaxed text-[#18181B]">
                  {liveResult.report}
                </div>

                {liveResult.sources.length > 0 && (
                  <div className="border-t border-[#E5E5E3] pt-3">
                    <p className="mb-2 text-[11px] font-semibold text-[#52525B]">
                      Sumber Web Terverifikasi:
                    </p>
                    <ul className="space-y-1.5">
                      {liveResult.sources.map((src) => (
                        <li key={src.url}>
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-start gap-1.5 text-xs text-[#111827] underline underline-offset-2 hover:text-[#52525B] break-all"
                          >
                            <ExternalLink
                              className="mt-0.5 h-3 w-3 shrink-0"
                              strokeWidth={1.75}
                            />
                            <span>{src.title}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
