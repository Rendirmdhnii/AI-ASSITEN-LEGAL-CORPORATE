"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  ClipboardCheck,
  FileSearch,
  Info,
  Loader2,
  Plus,
} from "lucide-react";
import { CitationPill } from "@/components/CitationInspectorDrawer";
import { RiskPill } from "@/components/LegalBadges";
import {
  CASE_BUNDLE_PRESETS,
  DOCUMENT_CATALOG,
  getInstitutionProfile,
} from "@/lib/document-catalog";
import { LegalStorageService } from "@/lib/storage";
import type {
  CompletenessAnalysisResult,
  CompletenessDocStatus,
  CompletenessItemState,
  InstitutionType,
  StatuteCorpusEntry,
  VerifiedCitation,
} from "@/types/legal";

interface CompletenessWorkspaceProps {
  institution: InstitutionType;
  customCorpus: StatuteCorpusEntry[];
  onDraftDocument: (docId: string) => void;
  onGoToReview: () => void;
  onInspectCitation: (citation: VerifiedCitation) => void;
  onCompletenessChecked: (matterTitle: string, score: number) => void;
}

const STATUS_OPTIONS: CompletenessDocStatus[] = [
  "Lengkap",
  "Belum Ada",
  "Perlu Pembaruan",
];

function buildInitialItems(docIds: string[]): CompletenessItemState[] {
  return docIds
    .map((id) => DOCUMENT_CATALOG.find((d) => d.id === id))
    .filter((d): d is NonNullable<typeof d> => Boolean(d))
    .map((doc, idx) => ({
      docId: doc.id,
      name: doc.name,
      category: doc.category,
      mode: doc.mode,
      status: idx < 2 ? "Lengkap" : "Belum Ada",
      note: "",
    }));
}

export function CompletenessWorkspace({
  institution,
  customCorpus,
  onDraftDocument,
  onGoToReview,
  onInspectCitation,
  onCompletenessChecked,
}: CompletenessWorkspaceProps) {
  const activeProfile = getInstitutionProfile(institution);
  const bundles = useMemo(
    () => CASE_BUNDLE_PRESETS.filter((b) => b.institution === institution),
    [institution]
  );

  const [selectedBundleId, setSelectedBundleId] = useState<string>(
    bundles[0]?.id ?? CASE_BUNDLE_PRESETS[0].id
  );
  const [savedMap, setSavedMap] = useState<
    Record<string, CompletenessItemState[]>
  >({});
  const [customNotes, setCustomNotes] = useState("");
  const [newItemName, setNewItemName] = useState("");
  const [newItemIsAgency, setNewItemIsAgency] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] =
    useState<CompletenessAnalysisResult | null>(null);

  useEffect(() => {
    setSavedMap(LegalStorageService.getCompletenessMap());
  }, []);

  useEffect(() => {
    if (bundles.length > 0 && !bundles.some((b) => b.id === selectedBundleId)) {
      setSelectedBundleId(bundles[0].id);
      setAnalysisResult(null);
    }
  }, [bundles, selectedBundleId]);

  const currentBundle =
    CASE_BUNDLE_PRESETS.find((b) => b.id === selectedBundleId) ?? bundles[0];

  const items: CompletenessItemState[] = useMemo(() => {
    if (!currentBundle) return [];
    const existing = savedMap[currentBundle.id];
    if (existing && existing.length > 0) return existing;
    return buildInitialItems(currentBundle.requiredDocIds);
  }, [currentBundle, savedMap]);

  const updateItems = (nextItems: CompletenessItemState[]) => {
    if (!currentBundle) return;
    const nextMap = { ...savedMap, [currentBundle.id]: nextItems };
    setSavedMap(nextMap);
    LegalStorageService.saveCompletenessMap(nextMap);
  };

  const handleStatusChange = (docId: string, status: CompletenessDocStatus) => {
    updateItems(
      items.map((item) => (item.docId === docId ? { ...item, status } : item))
    );
  };

  const handleNoteChange = (docId: string, note: string) => {
    updateItems(
      items.map((item) => (item.docId === docId ? { ...item, note } : item))
    );
  };

  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    const added: CompletenessItemState = {
      docId: `custom-${Date.now()}`,
      name: newItemName.trim(),
      category: "Tambahan Khusus",
      mode: newItemIsAgency ? "manage_and_check_only" : "draft_and_check",
      status: "Belum Ada",
      note: "",
    };
    updateItems([...items, added]);
    setNewItemName("");
  };

  const completedCount = items.filter((i) => i.status === "Lengkap").length;
  const missingCount = items.length - completedCount;

  const handleAnalyzeGaps = async () => {
    if (!currentBundle) return;
    setErrorMessage(null);
    setIsAnalyzing(true);
    try {
      const res = await fetch("/api/check-completeness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          institution,
          matterTitle: currentBundle.title,
          notes: customNotes,
          items,
          customCorpus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(
          data.error || "Gagal menganalisis kekurangan berkas."
        );
        return;
      }
      setAnalysisResult(data.result as CompletenessAnalysisResult);
      onCompletenessChecked(
        currentBundle.title,
        data.result?.skor_kesiapan ?? 0
      );
    } catch {
      setErrorMessage(
        "Permintaan belum dapat diselesaikan saat ini. Silakan periksa koneksi Anda dan coba kembali."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#71717A]">
            {activeProfile.label}
          </p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-[#18181B]">
            Pemeriksa Kelengkapan Berkas
          </h1>
          <p className="mt-1 text-sm text-[#52525B]">
            Pantau dokumen wajib perkara/transaksi, bedakan berkas terbitan
            instansi dari draf AI, dan identifikasi risiko kekurangan berkas.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAnalyzeGaps}
          disabled={isAnalyzing}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#111827] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#1F2937] disabled:opacity-50"
        >
          {isAnalyzing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
          ) : (
            <ClipboardCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
          )}
          Analisis Kekurangan Berkas
        </button>
      </div>

      {/* Case Bundle Selector */}
      <div className="grid gap-3 sm:grid-cols-2">
        {bundles.map((bundle) => {
          const active = currentBundle?.id === bundle.id;
          return (
            <button
              key={bundle.id}
              type="button"
              onClick={() => {
                setSelectedBundleId(bundle.id);
                setAnalysisResult(null);
              }}
              className={`rounded-xl border p-4 text-left transition ${
                active
                  ? "border-[#111827] bg-white shadow-xs"
                  : "border-[#E5E5E3] bg-white/70 hover:border-[#D4D4D0]"
              }`}
            >
              <p className="text-sm font-semibold text-[#18181B]">
                {bundle.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                {bundle.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Summary Progress Bar */}
      <div className="rounded-xl border border-[#E5E5E3] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-[#18181B]">
            {completedCount} dari {items.length} berkas lengkap
            {missingCount > 0
              ? ` — ${missingCount} berkas masih kurang atau perlu pembaruan`
              : " — Seluruh berkas wajib telah tersedia"}
          </p>
          <span className="text-xs font-medium text-[#52525B]">
            {Math.round((completedCount / Math.max(1, items.length)) * 100)}%
            Siap
          </span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#F4F4F5]">
          <div
            className="h-full bg-[#111827] transition-all duration-300"
            style={{
              width: `${Math.round((completedCount / Math.max(1, items.length)) * 100)}%`,
            }}
          />
        </div>

        {/* Agency-Issued Boundary Notice */}
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3 text-xs text-[#52525B]">
          <Info
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#71717A]"
            strokeWidth={1.75}
          />
          <p>
            <strong>Pemisahan Dokumen Resmi:</strong> Berkas bertanda{" "}
            <span className="font-medium text-[#18181B]">
              Terbitan Instansi — Kelola &amp; Periksa
            </span>{" "}
            (Akta Notaris, NIB/OSS, NPWP, Sertifikat Tanah, KTP/SKTM, dll.)
            diterbitkan oleh pejabat/instansi berwenang sehingga hanya dikelola
            dan diperiksa — tidak dibuat oleh AI.
          </p>
        </div>
      </div>

      {/* Checklist Table */}
      <div className="divide-y divide-[#E5E5E3] rounded-xl border border-[#E5E5E3] bg-white">
        {items.map((item) => {
          const isAgency = item.mode === "manage_and_check_only";
          const isMissing = item.status !== "Lengkap";
          return (
            <div
              key={item.docId}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-[#18181B]">
                    {item.name}
                  </p>
                  <span
                    className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                      isAgency
                        ? "border-[#E5E5E3] bg-[#F8F8F7] text-[#52525B]"
                        : "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                    }`}
                  >
                    {isAgency
                      ? "Terbitan Instansi — Kelola & Periksa"
                      : "Draf — Bisa Disusun AI"}
                  </span>
                </div>
                <input
                  type="text"
                  value={item.note}
                  onChange={(e) => handleNoteChange(item.docId, e.target.value)}
                  placeholder="Catatan berkas / nomor dokumen / nama file..."
                  className="w-full max-w-md rounded border border-transparent bg-transparent py-0.5 text-xs text-[#52525B] placeholder:text-[#A1A1AA] hover:border-[#E5E5E3] focus:border-[#111827] focus:bg-[#F8F8F7] focus:px-2 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={item.status}
                  onChange={(e) =>
                    handleStatusChange(
                      item.docId,
                      e.target.value as CompletenessDocStatus
                    )
                  }
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium focus:outline-none ${
                    item.status === "Lengkap"
                      ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                      : item.status === "Perlu Pembaruan"
                        ? "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
                        : "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
                  }`}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>

                {isAgency ? (
                  <button
                    type="button"
                    onClick={
                      isMissing
                        ? () => handleStatusChange(item.docId, "Lengkap")
                        : onGoToReview
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5E3] bg-white px-2.5 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#F8F8F7]"
                  >
                    {isMissing ? (
                      <>
                        <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Tandai Tersedia
                      </>
                    ) : (
                      <>
                        <FileSearch className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Periksa Berkas
                      </>
                    )}
                  </button>
                ) : (
                  isMissing && (
                    <button
                      type="button"
                      onClick={() => onDraftDocument(item.docId)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#1F2937]"
                    >
                      Susun Draf
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  )
                )}
              </div>
            </div>
          );
        })}

        {/* Add Custom Document Row */}
        <form
          onSubmit={handleAddCustomItem}
          className="flex flex-col gap-2 bg-[#F8F8F7] p-4 sm:flex-row sm:items-center"
        >
          <input
            type="text"
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            placeholder="Tambah item berkas khusus untuk perkara ini..."
            className="flex-1 rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:outline-none"
          />
          <label className="inline-flex items-center gap-1.5 text-xs text-[#52525B]">
            <input
              type="checkbox"
              checked={newItemIsAgency}
              onChange={(e) => setNewItemIsAgency(e.target.checked)}
              className="rounded border-[#E5E5E3]"
            />
            Terbitan Instansi
          </label>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#F4F4F5]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            Tambah
          </button>
        </form>
      </div>

      {/* Optional Case Context Note for AI Gap Analysis */}
      <div className="rounded-xl border border-[#E5E5E3] bg-white p-5">
        <label className="block text-xs font-semibold text-[#18181B]">
          Konteks Tambahan untuk Analisis Kekurangan (Opsional)
        </label>
        <textarea
          rows={2}
          value={customNotes}
          onChange={(e) => setCustomNotes(e.target.value)}
          placeholder="Contoh: Rencana penandatanganan transaksi 14 hari lagi, lokasi pabrik di kawasan industri Cikarang..."
          className="mt-2 w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-xs text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none"
        />
      </div>

      {errorMessage && (
        <div className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-xs text-[#991B1B]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* AI Gap Analysis Output */}
      {analysisResult && (
        <section className="space-y-5 rounded-xl border border-[#E5E5E3] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E5E3] pb-3">
            <h2 className="text-base font-semibold text-[#18181B]">
              Hasil Analisis Kekurangan Berkas
            </h2>
            <span className="rounded-md border border-[#E5E5E3] bg-[#F8F8F7] px-2.5 py-1 text-xs font-semibold text-[#18181B]">
              Skor Kesiapan: {analysisResult.skor_kesiapan}/100
            </span>
          </div>

          <p className="font-legal-serif text-[15px] leading-relaxed text-[#18181B]">
            {analysisResult.ringkasan_kesiapan}
          </p>

          {analysisResult.risiko_kekurangan.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                Risiko Kekurangan Dokumen
              </p>
              {analysisResult.risiko_kekurangan.map((r, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#18181B]">
                      {r.dokumen}
                    </p>
                    <RiskPill level={r.tingkat_risiko} />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">
                    <strong>Dampak:</strong> {r.dampak}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#18181B]">
                    <strong>Tindakan:</strong> {r.tindakan_disarankan}
                  </p>
                </div>
              ))}
            </div>
          )}

          {analysisResult.langkah_berikutnya.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                Prioritas Langkah Berikutnya
              </p>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-[#18181B]">
                {analysisResult.langkah_berikutnya.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ol>
            </div>
          )}

          {analysisResult.daftar_sitasi.length > 0 && (
            <div className="border-t border-[#E5E5E3] pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                Dasar Hukum Terverifikasi
              </p>
              <div className="flex flex-wrap gap-1.5">
                {analysisResult.daftar_sitasi.map((c, idx) => (
                  <CitationPill
                    key={`${c.source_id ?? c.regulasi}-${idx}`}
                    citation={c}
                    onClick={onInspectCitation}
                  />
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
