"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Check,
  Clock,
  Download,
  FileText,
  Layers,
  Loader2,
  MessageSquare,
  PenLine,
  Plus,
  Scale,
  Send,
  Upload,
  X,
} from "lucide-react";
import { CitationPill } from "@/components/CitationInspectorDrawer";
import { FourPerspectivePanel } from "@/components/FourPerspectivePanel";
import {
  CompliancePill,
  DecisionPill,
  RiskPill,
  RiskScorePill,
} from "@/components/LegalBadges";
import { getInstitutionProfile } from "@/lib/document-catalog";
import { exportRedlineRiskDocx } from "@/lib/export-redline-docx";
import { SAMPLE_CONTRACTS, type SampleContract } from "@/lib/sample-contracts";
import type {
  ActiveWorkspaceSession,
  InstitutionType,
  LegalDivision,
  LitigationSubMode,
  PlaybookRule,
  RedlineDecisionStatus,
  RiskLevel,
  VerifiedCitation,
} from "@/types/legal";

const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".txt", ".png", ".jpg", ".jpeg"];

const LOADING_STAGES = [
  "Membaca struktur dokumen & mengekstrak klausul...",
  "Mencocokkan dengan Pustaka UU RI & Standar Perusahaan...",
  "Menyusun usulan revisi & bedah 4 perspektif hukum...",
];

const QA_STARTERS = [
  "Apa pasal paling merugikan bagi kami?",
  "Ringkas kewajiban & denda dalam poin",
  "Buat draf email negosiasi revisi ke pihak lawan",
  "Apakah klausul data sudah sesuai UU PDP?",
];

type WorkspaceTab = "redline" | "perspectives" | "summary" | "qa";

interface ReviewWorkspaceProps {
  institution: InstitutionType;
  hideDivisionSelector?: boolean;
  activeSession: ActiveWorkspaceSession | null;
  playbookRules: PlaybookRule[];
  subContextId: string;
  chiefCounselReview: boolean;
  litigationSubMode: LitigationSubMode;
  onChangeSubContext: (id: string) => void;
  onToggleChiefCounsel: (enabled: boolean) => void;
  onChangeLitigationSubMode: (m: LitigationSubMode) => void;
  isAnalyzing: boolean;
  errorMessage: string | null;
  errorRetryable?: boolean;
  onRetryAnalyze?: () => Promise<void>;
  isSendingChat: boolean;
  chatError: string | null;
  onClearError: () => void;
  onAnalyzeFile: (file: File) => Promise<void>;
  onAnalyzeSample: (sample: SampleContract) => Promise<void>;
  onResetWorkspace: () => void;
  onUpdateDecision: (
    findingId: string,
    status: RedlineDecisionStatus,
    finalText: string,
    note?: string
  ) => void;
  onInspectCitation: (citation: VerifiedCitation) => void;
  onSendChat: (question: string) => Promise<void>;
  onExportPdf: () => void;
  onExportDocx: () => Promise<void>;
}

export function ReviewWorkspace({
  institution,
  hideDivisionSelector,
  activeSession,
  playbookRules,
  subContextId,
  chiefCounselReview,
  litigationSubMode,
  onChangeSubContext,
  onToggleChiefCounsel,
  onChangeLitigationSubMode,
  isAnalyzing,
  errorMessage,
  errorRetryable,
  onRetryAnalyze,
  isSendingChat,
  chatError,
  onClearError,
  onAnalyzeFile,
  onAnalyzeSample,
  onResetWorkspace,
  onUpdateDecision,
  onInspectCitation,
  onSendChat,
  onExportPdf,
  onExportDocx,
}: ReviewWorkspaceProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [loadingStageIndex, setLoadingStageIndex] = useState(0);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("redline");
  const [severityFilter, setSeverityFilter] = useState<"ALL" | RiskLevel>(
    "ALL"
  );
  const [editingFindingId, setEditingFindingId] = useState<string | null>(null);
  const [editBuffer, setEditBuffer] = useState("");
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportNotice, setExportNotice] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [chatInput, setChatInput] = useState("");

  useEffect(() => {
    if (!isAnalyzing) {
      setLoadingStageIndex(0);
      return;
    }
    const timer1 = setTimeout(() => setLoadingStageIndex(1), 2200);
    const timer2 = setTimeout(() => setLoadingStageIndex(2), 5200);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [isAnalyzing]);

  useEffect(() => {
    setActiveTab("redline");
    setSeverityFilter("ALL");
    setEditingFindingId(null);
  }, [activeSession?.id]);

  const activeProfile = getInstitutionProfile(institution);

  const institutionSamples = useMemo(
    () => SAMPLE_CONTRACTS.filter((s) => s.institution === institution),
    [institution]
  );

  const activePlaybookCount = useMemo(
    () => playbookRules.filter((r) => r.enabled).length,
    [playbookRules]
  );

  const handleFileSelection = async (file: File | undefined) => {
    if (!file) return;
    setValidationError(null);
    onClearError();

    const lower = file.name.toLowerCase();
    if (!ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      setValidationError(
        `Format berkas "${file.name}" tidak didukung. Gunakan .pdf, .docx, .txt, .jpg, atau .png.`
      );
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      setValidationError(
        `Ukuran berkas (${sizeMb} MB) melebihi batas maksimal 4 MB. Mohon kompres dokumen terlebih dahulu.`
      );
      return;
    }

    await onAnalyzeFile(file);
  };

  const filteredFindings = useMemo(() => {
    if (!activeSession) return [];
    if (severityFilter === "ALL") return activeSession.analysis.redline_findings;
    return activeSession.analysis.redline_findings.filter(
      (f) => f.tingkat_risiko === severityFilter
    );
  }, [activeSession, severityFilter]);

  const handleDocxExport = async () => {
    setIsExportingDocx(true);
    setExportNotice(null);
    try {
      await onExportDocx();
      setExportNotice({
        type: "success",
        text: "Berkas revisi (.docx) siap diunduh.",
      });
    } catch (err) {
      console.error("[LexaNusa Review Export DOCX]", err);
      setExportNotice({
        type: "error",
        text: "Berkas Word belum dapat diunduh. Silakan coba kembali.",
      });
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handlePdfExport = async () => {
    setIsExportingPdf(true);
    setExportNotice(null);
    try {
      await onExportPdf();
      setExportNotice({
        type: "success",
        text: "Laporan PDF (.pdf) siap diunduh.",
      });
    } catch (err) {
      console.error("[LexaNusa Review Export PDF]", err);
      setExportNotice({
        type: "error",
        text: "Laporan PDF belum dapat diunduh. Silakan coba kembali.",
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isSendingChat) return;
    const question = chatInput.trim();
    setChatInput("");
    await onSendChat(question);
  };

  if (isAnalyzing) {
    return (
      <div className="mx-auto flex min-h-[68vh] max-w-xl flex-col items-center justify-center px-4">
        <div className="w-full rounded-xl border border-[#E5E5E3] bg-white p-8 shadow-xs">
          <div className="flex items-center gap-3">
            <Loader2
              className="h-5 w-5 animate-spin text-[#111827]"
              strokeWidth={1.75}
            />
            <h1 className="text-base font-semibold text-[#18181B]">
              Sedang Memeriksa Dokumen ({activeProfile.shortLabel})
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-[#52525B]">
            Menelaah pasal terhadap Pustaka UU RI Terverifikasi serta{" "}
            {activePlaybookCount} Standar Perusahaan aktif.
          </p>

          <ol className="mt-6 space-y-3 border-t border-[#E5E5E3] pt-5">
            {LOADING_STAGES.map((stage, idx) => {
              const isDone = idx < loadingStageIndex;
              const isCurrent = idx === loadingStageIndex;
              return (
                <li key={stage} className="flex items-center gap-3 text-sm">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${
                      isDone
                        ? "border-[#065F46] bg-[#ECFDF5] text-[#065F46]"
                        : isCurrent
                          ? "border-[#111827] bg-[#111827] text-white"
                          : "border-[#E5E5E3] bg-[#F8F8F7] text-[#71717A]"
                    }`}
                  >
                    {isDone ? (
                      <Check className="h-3 w-3" strokeWidth={2} />
                    ) : (
                      idx + 1
                    )}
                  </span>
                  <span
                    className={
                      isDone
                        ? "text-[#52525B]"
                        : isCurrent
                          ? "font-medium text-[#18181B]"
                          : "text-[#71717A]"
                    }
                  >
                    {stage}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    );
  }

  if (!activeSession) {
    return (
      <div className="mx-auto max-w-3xl py-6 sm:py-10">
        <div className="text-center">
          <p className="text-xs font-medium text-[#71717A]">
            {activeProfile.label}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#18181B]">
            Periksa Berkas Hukum
          </h1>
          <p className="mt-2 text-sm text-[#52525B]">
            Fokus peninjauan: {activeProfile.reviewFocusSummary}
          </p>
        </div>

        {(validationError || errorMessage) && (
          <div className="mt-6 flex flex-col gap-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
              />
              <p className="flex-1 leading-relaxed">
                {validationError || errorMessage}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {!validationError && errorRetryable && onRetryAnalyze && (
                <button
                  type="button"
                  onClick={onRetryAnalyze}
                  className="rounded-md bg-[#991B1B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#7F1D1D]"
                >
                  Coba Lagi
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setValidationError(null);
                  onClearError();
                }}
                className="rounded p-0.5 hover:bg-[#FEE2E2]"
                aria-label="Tutup pesan"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        )}

        {/* Dropzone Card */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={async (e) => {
            e.preventDefault();
            setIsDragging(false);
            await handleFileSelection(e.dataTransfer.files?.[0]);
          }}
          className={`mt-4 rounded-xl border bg-white p-8 text-center transition sm:p-10 ${
            isDragging
              ? "border-[#111827] bg-[#F8F8F7]"
              : "border-[#E5E5E3] hover:border-[#D4D4D0]"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt,.png,.jpg,.jpeg"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              await handleFileSelection(file);
            }}
          />

          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] text-[#18181B]">
            <Upload className="h-5 w-5" strokeWidth={1.75} />
          </div>

          <h2 className="mt-4 text-sm font-semibold text-[#18181B]">
            Tarik dan lepas dokumen di sini, atau pilih berkas
          </h2>
          <p className="mt-1 text-xs text-[#71717A]">
            Mendukung PDF, DOCX, TXT, JPG, dan PNG (termasuk hasil pindaian) —
            maksimal 4 MB.
          </p>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#111827] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#1F2937]"
          >
            <FileText className="h-4 w-4" strokeWidth={1.75} />
            Pilih Dokumen
          </button>
        </div>

        {/* Sample Cards for Active Institution */}
        <div className="mt-6">
          <p className="mb-3 text-xs font-medium text-[#71717A]">
            Atau uji alur pemeriksaan ({activeProfile.shortLabel}) dengan
            dokumen contoh:
          </p>
          <div
            className={`grid gap-3 ${
              institutionSamples.length > 1 ? "sm:grid-cols-2" : "grid-cols-1"
            }`}
          >
            {institutionSamples.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => onAnalyzeSample(sample)}
                className="group flex flex-col justify-between rounded-xl border border-[#E5E5E3] bg-white p-4 text-left transition hover:border-[#111827]/40"
              >
                <div>
                  <p className="text-sm font-semibold text-[#18181B] group-hover:text-[#111827]">
                    {sample.label}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">
                    {sample.subtitle}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#111827]">
                  Periksa sekarang
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const { analysis } = activeSession;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Compact Top Bar */}
      <div className="rounded-xl border border-[#E5E5E3] bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold text-[#18181B] break-words">
                {activeSession.documentName}
              </h1>
              <span className="rounded-md border border-[#E5E5E3] bg-[#F8F8F7] px-2 py-0.5 text-xs font-medium text-[#52525B]">
                {analysis.metadata.jenis_kontrak}
              </span>
              <span className="rounded-md border border-[#E5E5E3] bg-white px-2 py-0.5 text-xs font-medium text-[#18181B]">
                {activeSession.division || analysis.divisi_legal || "Legal Corporate"}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <RiskScorePill
                score={analysis.overall_risk_score}
                level={analysis.risk_level}
              />
              <span className="text-xs text-[#71717A]">
                Diperiksa{" "}
                {new Date(activeSession.analyzedAt).toLocaleString("id-ID", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePdfExport}
              disabled={isExportingPdf}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-white px-3 py-2 text-xs font-medium text-[#0B2545] transition hover:border-[#1D4ED8] disabled:opacity-50"
            >
              {isExportingPdf ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
              ) : (
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              {isExportingPdf ? "Menyiapkan PDF..." : "Unduh Laporan (.pdf)"}
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!activeSession) return;
                const findings = activeSession.analysis.redline_findings || [];
                const highCount = findings.filter((f) =>
                  /kritis|tinggi|high/i.test(f.tingkat_risiko)
                ).length;
                const mediumCount = findings.filter((f) =>
                  /sedang|medium/i.test(f.tingkat_risiko)
                ).length;
                const lowCount = Math.max(
                  0,
                  findings.length - highCount - mediumCount
                );
                await exportRedlineRiskDocx({
                  documentName: activeSession.documentName,
                  overallSummary:
                    activeSession.analysis.executive_summary.ringkasan_eksekutif,
                  highCount,
                  mediumCount,
                  lowCount,
                  items: findings.map((f) => ({
                    clauseRef: f.pasal_referensi,
                    severity: f.tingkat_risiko,
                    legalBasis: f.dasar_hukum,
                    problematicText: f.teks_asli,
                    riskAnalysis: f.analisis_risiko,
                    replacementClause: f.usulan_revisi,
                  })),
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2 text-xs font-semibold text-[#1D4ED8] transition hover:bg-[#DBEAFE]"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              Unduh Memo Redline Risiko (.docx)
            </button>
            <button
              type="button"
              onClick={handleDocxExport}
              disabled={isExportingDocx}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {isExportingDocx ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin"
                  strokeWidth={1.75}
                />
              ) : (
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              {isExportingDocx ? "Menyiapkan Word..." : "Unduh Revisi (.docx)"}
            </button>
            <button
              type="button"
              onClick={onResetWorkspace}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-xs font-medium text-[#52525B] transition hover:text-[#18181B]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              Dokumen Baru
            </button>
          </div>
        </div>

        {exportNotice && (
          <div
            role={exportNotice.type === "error" ? "alert" : "status"}
            className={`mt-3 rounded-lg border px-4 py-2 text-xs ${
              exportNotice.type === "error"
                ? "border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]"
                : "border-[#A7F3D0] bg-[#ECFDF5] font-medium text-[#047857]"
            }`}
          >
            {exportNotice.text}
          </div>
        )}

        {/* 4 Clean Horizontal Sub-Tabs */}
        <div className="mt-5 flex flex-wrap gap-1 border-t border-[#E5E5E3] pt-3">
          <button
            type="button"
            onClick={() => setActiveTab("redline")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              activeTab === "redline"
                ? "bg-[#111827] text-white"
                : "text-[#52525B] hover:bg-[#F8F8F7] hover:text-[#18181B]"
            }`}
          >
            <PenLine className="h-4 w-4" strokeWidth={1.75} />
            Temuan &amp; Revisi
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                activeTab === "redline"
                  ? "bg-white/15 text-white"
                  : "bg-[#F4F4F5] text-[#52525B]"
              }`}
            >
              {analysis.redline_findings.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("perspectives")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              activeTab === "perspectives"
                ? "bg-[#111827] text-white"
                : "text-[#52525B] hover:bg-[#F8F8F7] hover:text-[#18181B]"
            }`}
          >
            <Layers className="h-4 w-4" strokeWidth={1.75} />
            Bedah 4 Perspektif
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("summary")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              activeTab === "summary"
                ? "bg-[#111827] text-white"
                : "text-[#52525B] hover:bg-[#F8F8F7] hover:text-[#18181B]"
            }`}
          >
            <BookOpen className="h-4 w-4" strokeWidth={1.75} />
            Ringkasan &amp; Kepatuhan
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("qa")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              activeTab === "qa"
                ? "bg-[#111827] text-white"
                : "text-[#52525B] hover:bg-[#F8F8F7] hover:text-[#18181B]"
            }`}
          >
            <MessageSquare className="h-4 w-4" strokeWidth={1.75} />
            Tanya Dokumen
          </button>
        </div>
      </div>

      {/* TAB 1: Temuan & Revisi */}
      {activeTab === "redline" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#52525B]">
              Menampilkan{" "}
              <span className="font-semibold text-[#18181B]">
                {filteredFindings.length}
              </span>{" "}
              catatan risiko dan usulan perbaikan klausul.
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "ALL", label: "Semua" },
                  { id: "Critical", label: "Kritis" },
                  { id: "High", label: "Tinggi" },
                  { id: "Moderate", label: "Sedang" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSeverityFilter(item.id)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    severityFilter === item.id
                      ? "border-[#111827] bg-[#111827] text-white"
                      : "border-[#E5E5E3] bg-white text-[#52525B] hover:text-[#18181B]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {filteredFindings.length === 0 ? (
            <div className="rounded-xl border border-[#E5E5E3] bg-white p-10 text-center text-sm text-[#52525B]">
              Tidak ada temuan pada tingkat risiko yang dipilih.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredFindings.map((finding) => {
                const decision = activeSession.decisions[finding.id];
                const status: RedlineDecisionStatus =
                  decision?.status ?? "pending";
                const isEditing = editingFindingId === finding.id;
                const activeRevisionText =
                  decision?.status === "edited"
                    ? decision.finalText
                    : finding.usulan_revisi;

                return (
                  <article
                    key={finding.id}
                    className="rounded-xl border border-[#E5E5E3] bg-white p-6"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-[#52525B]">
                            {finding.pasal_referensi}
                          </span>
                          <RiskPill level={finding.tingkat_risiko} />
                          <span className="rounded-md bg-[#F4F4F5] px-2 py-0.5 text-xs text-[#52525B]">
                            {finding.kategori}
                          </span>
                        </div>
                        <h2 className="text-base font-semibold text-[#18181B]">
                          {finding.judul_temuan}
                        </h2>
                      </div>
                      <DecisionPill status={status} />
                    </div>

                    <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#52525B]">
                      <p>{finding.analisis_risiko}</p>
                      <p className="inline-flex items-start gap-1.5 text-xs text-[#52525B]">
                        <Scale
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#71717A]"
                          strokeWidth={1.75}
                        />
                        <span>
                          <strong className="font-semibold text-[#18181B]">
                            Dasar Hukum:
                          </strong>{" "}
                          {finding.dasar_hukum}
                        </span>
                      </p>

                      {/* Clickable Verified Citation Pills */}
                      {finding.sitasi && finding.sitasi.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {finding.sitasi.map((cit, idx) => (
                            <CitationPill
                              key={`${cit.source_id ?? cit.regulasi}-${idx}`}
                              citation={cit}
                              onClick={onInspectCitation}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Bandingkan Teks (Diff) in Editorial Serif */}
                    <div className="mt-5 grid gap-4 lg:grid-cols-2">
                      <div className="rounded-lg border border-[#FECACA]/70 border-l-4 border-l-[#DC2626] bg-[#FEF2F2]/60 p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#991B1B]">
                          Teks Saat Ini
                        </p>
                        <p className="font-legal-serif mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-[#18181B]">
                          {finding.teks_asli}
                        </p>
                      </div>

                      <div className="rounded-lg border border-[#A7F3D0]/80 border-l-4 border-l-[#059669] bg-[#ECFDF5]/60 p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#065F46]">
                          {status === "edited"
                            ? "Usulan Perbaikan (Disunting)"
                            : "Usulan Perbaikan"}
                        </p>

                        {isEditing ? (
                          <div className="mt-2 space-y-2.5">
                            <textarea
                              rows={5}
                              value={editBuffer}
                              onChange={(e) => setEditBuffer(e.target.value)}
                              className="font-legal-serif w-full rounded-lg border border-[#A7F3D0] bg-white p-3 text-[15px] leading-relaxed text-[#18181B] focus:border-[#111827] focus:outline-none"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  if (!editBuffer.trim()) return;
                                  onUpdateDecision(
                                    finding.id,
                                    "edited",
                                    editBuffer.trim(),
                                    "Disunting manual"
                                  );
                                  setEditingFindingId(null);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1F2937]"
                              >
                                <Check
                                  className="h-3.5 w-3.5"
                                  strokeWidth={1.75}
                                />
                                Simpan Revisi
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingFindingId(null)}
                                className="rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs font-medium text-[#52525B] hover:text-[#18181B]"
                              >
                                Batal
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="font-legal-serif mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-[#18181B]">
                            {activeRevisionText}
                          </p>
                        )}
                      </div>
                    </div>

                    {!isEditing && (
                      <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[#E5E5E3] pt-3.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateDecision(
                              finding.id,
                              "approved",
                              finding.usulan_revisi
                            )
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                            status === "approved"
                              ? "border-[#065F46] bg-[#065F46] text-white"
                              : "border-[#E5E5E3] bg-white text-[#18181B] hover:border-[#A7F3D0] hover:bg-[#ECFDF5] hover:text-[#065F46]"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Setujui Revisi
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditBuffer(activeRevisionText);
                            setEditingFindingId(finding.id);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition hover:bg-[#F8F8F7]"
                        >
                          <PenLine className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Edit Sendiri
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onUpdateDecision(
                              finding.id,
                              "rejected",
                              finding.teks_asli
                            )
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                            status === "rejected"
                              ? "border-[#52525B] bg-[#52525B] text-white"
                              : "border-[#E5E5E3] bg-white text-[#71717A] hover:text-[#18181B]"
                          }`}
                        >
                          <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Abaikan
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Bedah 4 Perspektif */}
      {activeTab === "perspectives" && (
        <div className="space-y-5">
          {analysis.perspektif_empat_counsel ? (
            <FourPerspectivePanel
              perspectives={analysis.perspektif_empat_counsel}
            />
          ) : (
            <div className="rounded-xl border border-[#E5E5E3] bg-white p-8 text-center text-sm text-[#71717A]">
              Analisis 4 Perspektif tidak tersedia untuk sesi lama. Unggah ulang
              dokumen untuk memperoleh bedah 4 perspektif hukum terbaru.
            </div>
          )}

          {analysis.daftar_sitasi && analysis.daftar_sitasi.length > 0 && (
            <section className="rounded-xl border border-[#E5E5E3] bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                Daftar Sitasi &amp; Sumber Hukum (Klik untuk Inspeksi /
                Verifikasi JDIH)
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {analysis.daftar_sitasi.map((c, idx) => (
                  <CitationPill
                    key={`${c.source_id ?? c.regulasi}-${idx}`}
                    citation={c}
                    onClick={onInspectCitation}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 3: Ringkasan & Kepatuhan */}
      {activeTab === "summary" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <section className="rounded-xl border border-[#E5E5E3] bg-white p-6">
              <h2 className="text-sm font-semibold text-[#18181B]">
                Ringkasan Eksekutif
              </h2>
              <p className="font-legal-serif mt-2.5 text-[15px] leading-relaxed text-[#18181B]">
                {analysis.executive_summary.ringkasan_eksekutif}
              </p>

              <dl className="mt-5 grid gap-4 border-t border-[#E5E5E3] pt-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium text-[#71717A]">
                    Para Pihak
                  </dt>
                  <dd className="mt-0.5 text-sm text-[#18181B]">
                    {analysis.metadata.para_pihak.length > 0
                      ? analysis.metadata.para_pihak.join(" ; ")
                      : "-"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#71717A]">
                    Nilai Kontrak
                  </dt>
                  <dd className="mt-0.5 text-sm text-[#18181B]">
                    {analysis.metadata.nilai_kontrak}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#71717A]">
                    Tanggal Efektif
                  </dt>
                  <dd className="mt-0.5 text-sm text-[#18181B]">
                    {analysis.metadata.tanggal_efektif}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium text-[#71717A]">
                    Yurisdiksi &amp; Forum Sengketa
                  </dt>
                  <dd className="mt-0.5 text-sm text-[#18181B]">
                    {analysis.metadata.yurisdiksi}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-xl border border-[#E5E5E3] bg-white p-6">
              <h2 className="text-sm font-semibold text-[#18181B]">
                Kewajiban Utama
              </h2>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#52525B]">
                {analysis.executive_summary.kewajiban_utama.length > 0 ? (
                  analysis.executive_summary.kewajiban_utama.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#111827]" />
                      <span>{item}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-xs text-[#71717A]">
                    Tidak ada rincian kewajiban utama terpisah.
                  </li>
                )}
              </ul>

              <div className="mt-5 border-t border-[#E5E5E3] pt-4">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#18181B]">
                  <Clock className="h-4 w-4 text-[#71717A]" strokeWidth={1.75} />
                  Tanggal Kritis
                </h3>
                <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[#52525B]">
                  {analysis.executive_summary.tanggal_kritis.length > 0 ? (
                    analysis.executive_summary.tanggal_kritis.map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#71717A]" />
                        <span>{item}</span>
                      </li>
                    ))
                  ) : (
                    <li className="text-xs text-[#71717A]">
                      Tidak ada tanggal kritis eksplisit dalam dokumen.
                    </li>
                  )}
                </ul>
              </div>
            </section>
          </div>

          <section className="rounded-xl border border-[#E5E5E3] bg-white p-6 lg:col-span-6">
            <div className="border-b border-[#E5E5E3] pb-4">
              <h2 className="text-sm font-semibold text-[#18181B]">
                Kepatuhan Regulasi RI &amp; Standar Perusahaan
              </h2>
              <p className="mt-0.5 text-xs text-[#71717A]">
                Evaluasi terhadap hukum positif Indonesia dan aturan internal.
              </p>
            </div>

            <div className="mt-4 divide-y divide-[#E5E5E3]">
              {analysis.compliance_checks.map((check, idx) => (
                <div
                  key={`${check.regulasi}-${idx}`}
                  className="py-4 first:pt-1"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-[#18181B]">
                      {check.regulasi}
                    </p>
                    <CompliancePill status={check.status} />
                  </div>
                  <p className="mt-1 text-xs font-medium text-[#71717A]">
                    Rujukan: {check.pasal_rujukan}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">
                    {check.catatan}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: Tanya Dokumen */}
      {activeTab === "qa" && (
        <div className="flex min-h-[540px] flex-col rounded-xl border border-[#E5E5E3] bg-white">
          <div className="border-b border-[#E5E5E3] px-6 py-4">
            <h2 className="text-sm font-semibold text-[#18181B]">
              Tanya Isi Dokumen
            </h2>
            <p className="mt-0.5 text-xs text-[#71717A]">
              Ajukan pertanyaan hukum atau minta draf email negosiasi berdasarkan
              isi kontrak yang sedang diperiksa.
            </p>
          </div>

          <div className="border-b border-[#E5E5E3] bg-[#F8F8F7] px-6 py-3">
            <div className="flex flex-wrap gap-2">
              {QA_STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  disabled={isSendingChat}
                  onClick={() => onSendChat(starter)}
                  className="rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-left text-xs font-medium text-[#52525B] transition hover:border-[#111827]/40 hover:text-[#18181B] disabled:opacity-50"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            {activeSession.chatMessages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                <MessageSquare
                  className="h-7 w-7 text-[#A1A1AA]"
                  strokeWidth={1.75}
                />
                <p className="mt-3 text-sm font-medium text-[#18181B]">
                  Belum ada percakapan
                </p>
                <p className="mt-1 max-w-md text-xs text-[#71717A]">
                  Pilih salah satu pertanyaan di atas atau ketik pertanyaan
                  spesifik mengenai pasal dan kewajiban dalam dokumen ini.
                </p>
              </div>
            ) : (
              activeSession.chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-[#111827] text-white"
                        : "border border-[#E5E5E3] bg-[#F8F8F7] text-[#18181B]"
                    }`}
                  >
                    <p
                      className={`mb-1 text-[11px] font-medium ${
                        msg.role === "user" ? "text-zinc-300" : "text-[#71717A]"
                      }`}
                    >
                      {msg.role === "user" ? "Anda" : "LexaNusa"}
                    </p>
                    <div className="whitespace-pre-wrap break-words">
                      {msg.content}
                    </div>
                  </div>
                </div>
              ))
            )}

            {isSendingChat && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-xl border border-[#E5E5E3] bg-[#F8F8F7] px-4 py-2.5 text-xs text-[#52525B]">
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    strokeWidth={1.75}
                  />
                  Menyusun jawaban berdasarkan dokumen...
                </div>
              </div>
            )}

            {chatError && (
              <div className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                />
                <span>{chatError}</span>
              </div>
            )}
          </div>

          <form
            onSubmit={handleChatSubmit}
            className="border-t border-[#E5E5E3] p-4"
          >
            <div className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                disabled={isSendingChat}
                placeholder="Tulis pertanyaan tentang pasal, risiko, atau negosiasi..."
                className="flex-1 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={isSendingChat || !chatInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#1F2937] disabled:opacity-50"
              >
                <Send className="h-4 w-4" strokeWidth={1.75} />
                Kirim
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
