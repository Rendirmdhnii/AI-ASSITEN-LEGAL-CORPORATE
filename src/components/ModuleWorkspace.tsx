"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  ClipboardCheck,
  FileCheck2,
  FileSearch,
  FileText,
  GitCompareArrows,
  HeartHandshake,
  Loader2,
  Mic,
  PenLine,
  RefreshCw,
  Scale,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { CaseRegistersView } from "@/components/CaseRegistersView";
import { CitationPill } from "@/components/CitationInspectorDrawer";
import { DraftingStudio } from "@/components/DraftingStudio";
import { LbhIntakeStudio } from "@/components/LbhIntakeStudio";
import { LegalAuditStudio } from "@/components/LegalAuditStudio";
import { LegalMemoStudio } from "@/components/LegalMemoStudio";
import { MeetingVoiceStudio } from "@/components/MeetingVoiceStudio";
import { NotarisDeadlinePresets } from "@/components/NotarisDeadlinePresets";
import { NotarisKomparisiBuilder } from "@/components/NotarisKomparisiBuilder";
import { NotarisRegistersView } from "@/components/NotarisRegistersView";
import { NotarisTaxCalculator } from "@/components/NotarisTaxCalculator";
import { PiiAnonymizerBar } from "@/components/PiiAnonymizerBar";
import { PkpuDeadlineCalculator } from "@/components/PkpuDeadlineCalculator";
import { ReviewWorkspace } from "@/components/ReviewWorkspace";
import { StaffTrainingGuide } from "@/components/StaffTrainingGuide";
import { UniversalComparator } from "@/components/UniversalComparator";
import { AnimatedCounter } from "@/components/motion/AnimatedCounter";
import { SlidingPillTabs } from "@/components/motion/SlidingPillTabs";
import { getDocumentsForModule } from "@/lib/document-catalog";
import { KURATOR_18_FORMS } from "@/lib/kurator-catalog";
import type { SampleContract } from "@/lib/sample-contracts";
import type {
  ActionPlanStatus,
  ActiveWorkspaceSession,
  CatalogDocumentItem,
  CompletenessAnalysisResult,
  DeadlineCategory,
  InstitutionModuleDef,
  InstitutionType,
  LegalAuditSession,
  LegalDeadlineItem,
  LegalMemoSession,
  LitigationSubMode,
  MeetingOutputType,
  ModuleDocRecord,
  ModuleDocStatus,
  PlaybookRule,
  RedlineDecisionStatus,
  StatuteCorpusEntry,
  VerifiedCitation,
} from "@/types/legal";

export type ModuleToolView =
  | "directory"
  | "draft"
  | "review"
  | "meeting"
  | "compare"
  | "lbh_intake"
  | "audit_lha"
  | "legal_memo"
  | "kurator_registers"
  | "kurator_calc"
  | "kurator_forms"
  | "kurator_training"
  | "notaris_komparisi"
  | "notaris_tax"
  | "notaris_registers"
  | "notaris_deadlines";

interface ModuleWorkspaceProps {
  institution: InstitutionType;
  activeModule: InstitutionModuleDef;
  toolView: ModuleToolView;
  onChangeToolView: (view: ModuleToolView) => void;
  // Corporate hierarchy (Perusahaan only)
  subContextId: string;
  subContextLabel: string;
  chiefCounselReview: boolean;
  litigationSubMode: LitigationSubMode;
  onChangeSubContext: (id: string) => void;
  onToggleChiefCounsel: (enabled: boolean) => void;
  onChangeLitigationSubMode: (mode: LitigationSubMode) => void;
  // Module doc tracking
  moduleDocRecords: Record<string, ModuleDocRecord>;
  onUpdateModuleDocRecord: (
    docId: string,
    patch: Partial<ModuleDocRecord> & { status: ModuleDocStatus }
  ) => void;
  onAddDeadlineFromDoc: (
    item: Omit<LegalDeadlineItem, "id" | "createdAt">
  ) => void;
  // Review workspace props
  activeSession: ActiveWorkspaceSession | null;
  playbookRules: PlaybookRule[];
  customCorpus: StatuteCorpusEntry[];
  reviewPiiEnabled: boolean;
  onToggleReviewPii: (enabled: boolean) => void;
  reviewCustomPii: string;
  onChangeReviewCustomPii: (val: string) => void;
  isAnalyzing: boolean;
  analyzeError: string | null;
  analyzeRetryable: boolean;
  onRetryAnalyze: () => Promise<void>;
  isSendingChat: boolean;
  chatError: string | null;
  onClearAnalyzeError: () => void;
  onAnalyzeFile: (file: File) => Promise<void>;
  onAnalyzeSample: (sample: SampleContract) => Promise<void>;
  onResetWorkspace: () => void;
  onUpdateDecision: (
    findingId: string,
    status: RedlineDecisionStatus,
    finalText: string,
    note?: string
  ) => void;
  onSendChat: (question: string) => Promise<void>;
  onExportPdf: () => Promise<void>;
  onExportDocx: () => Promise<void>;
  // Drafting studio props
  preselectedDraftDocId: string | null;
  onSelectDraftDoc: (docId: string | null) => void;
  pendingVoiceDraft: {
    id: number;
    prompt: string;
    transcript: string;
    documentTypeHint?: string | null;
    mode: "draft" | "revise";
  } | null;
  onConsumeVoiceDraft: () => void;
  onDraftGenerated: (docName: string, category: string) => void;
  onDraftRevised: (docName: string, instruction: string) => void;
  onDraftExportLogged: (format: "DOCX" | "PDF", title: string) => void;
  // Memo & Audit & LBH props
  activeMemo: LegalMemoSession | null;
  pendingVoiceMemo: {
    id: number;
    prompt: string;
    transcript: string;
  } | null;
  onConsumeVoiceMemo: () => void;
  onMemoCreated: (session: LegalMemoSession) => void;
  onMemoExportLogged: (format: "DOCX" | "PDF", perihal: string) => void;
  activeAudit: LegalAuditSession | null;
  onAuditCreated: (session: LegalAuditSession) => void;
  onUpdateAuditActionStatus: (
    auditId: string,
    actionId: string,
    status: ActionPlanStatus
  ) => void;
  onPushDeadlinesToCalendar: (
    items: Omit<LegalDeadlineItem, "id" | "createdAt">[]
  ) => void;
  pendingVoiceLbh: {
    id: number;
    prompt: string;
    transcript: string;
  } | null;
  onConsumeVoiceLbh: () => void;
  onLbhCaseProcessed: (title: string) => void;
  // Compare, Meeting, Completeness & Citations
  onMeetingDocGenerated: (title: string, outputType: MeetingOutputType) => void;
  onCompareCompleted: (shift: string, count: number) => void;
  onSendCompareToMemo: (briefText: string, title: string) => void;
  onCompletenessChecked: (matterTitle: string, score: number) => void;
  onInspectCitation: (citation: VerifiedCitation) => void;
}

const STATUS_BADGE: Record<ModuleDocStatus, string> = {
  Tersedia: "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]",
  "Perlu Diperbarui": "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]",
  "Belum Ada": "border-[#E5E5E3] bg-[#F8F8F7] text-[#52525B]",
};

function getDeadlineCategoryForModule(
  moduleId: string
): DeadlineCategory {
  if (moduleId.includes("legalitas") || moduleId.includes("izin")) {
    return "Perizinan & OSS";
  }
  if (moduleId.includes("kontrak") || moduleId.includes("kerjasama")) {
    return "Masa Kontrak";
  }
  if (
    moduleId.includes("upaya") ||
    moduleId.includes("perdata") ||
    moduleId.includes("pidana") ||
    moduleId.includes("perkara")
  ) {
    return "Batas Upaya Hukum";
  }
  return "Kepatuhan Regulasi";
}

export function ModuleWorkspace({
  institution,
  activeModule,
  toolView,
  onChangeToolView,
  subContextId,
  subContextLabel,
  chiefCounselReview,
  litigationSubMode,
  onChangeSubContext,
  onToggleChiefCounsel,
  onChangeLitigationSubMode,
  moduleDocRecords,
  onUpdateModuleDocRecord,
  onAddDeadlineFromDoc,
  activeSession,
  playbookRules,
  customCorpus,
  reviewPiiEnabled,
  onToggleReviewPii,
  reviewCustomPii,
  onChangeReviewCustomPii,
  isAnalyzing,
  analyzeError,
  analyzeRetryable,
  onRetryAnalyze,
  isSendingChat,
  chatError,
  onClearAnalyzeError,
  onAnalyzeFile,
  onAnalyzeSample,
  onResetWorkspace,
  onUpdateDecision,
  onSendChat,
  onExportPdf,
  onExportDocx,
  preselectedDraftDocId,
  onSelectDraftDoc,
  pendingVoiceDraft,
  onConsumeVoiceDraft,
  onDraftGenerated,
  onDraftRevised,
  onDraftExportLogged,
  activeMemo,
  pendingVoiceMemo,
  onConsumeVoiceMemo,
  onMemoCreated,
  onMemoExportLogged,
  activeAudit,
  onAuditCreated,
  onUpdateAuditActionStatus,
  onPushDeadlinesToCalendar,
  pendingVoiceLbh,
  onConsumeVoiceLbh,
  onLbhCaseProcessed,
  onMeetingDocGenerated,
  onCompareCompleted,
  onSendCompareToMemo,
  onCompletenessChecked,
  onInspectCitation,
}: ModuleWorkspaceProps) {
  const moduleDocs = useMemo(
    () => getDocumentsForModule(institution, activeModule.category),
    [institution, activeModule.category]
  );

  // Completeness Check state per module
  const [isCheckingGaps, setIsCheckingGaps] = useState(false);
  const [gapError, setGapError] = useState<string | null>(null);
  const [gapRetryable, setGapRetryable] = useState(false);
  const [gapResult, setGapResult] = useState<CompletenessAnalysisResult | null>(
    null
  );

  // Manage-only inline editor state (for attaching filename/expiry date)
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [editFileName, setEditFileName] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editExpiry, setEditExpiry] = useState("");
  const [pushedDeadlineDocId, setPushedDeadlineDocId] = useState<string | null>(
    null
  );
  const fileInspectRef = useRef<HTMLInputElement | null>(null);
  const [pendingInspectDoc, setPendingInspectDoc] =
    useState<CatalogDocumentItem | null>(null);

  // Reset gap result when switching modules
  useEffect(() => {
    setGapResult(null);
    setGapError(null);
    setGapRetryable(false);
    setEditingDocId(null);
  }, [activeModule.id]);

  const availableCount = useMemo(
    () =>
      moduleDocs.filter(
        (doc) => moduleDocRecords[doc.id]?.status === "Tersedia"
      ).length,
    [moduleDocs, moduleDocRecords]
  );

  const progressPct =
    moduleDocs.length > 0
      ? Math.round((availableCount / moduleDocs.length) * 100)
      : 0;

  const handleCheckCompleteness = async () => {
    setGapError(null);
    setGapRetryable(false);
    setIsCheckingGaps(true);
    try {
      const itemsPayload = moduleDocs.map((doc) => {
        const rec = moduleDocRecords[doc.id];
        const status =
          rec?.status === "Tersedia"
            ? "Lengkap"
            : rec?.status === "Perlu Diperbarui"
              ? "Perlu Pembaruan"
              : "Belum Ada";
        return {
          docId: doc.id,
          name: doc.name,
          category: doc.category,
          mode: doc.mode,
          status,
          note: [rec?.fileName, rec?.note].filter(Boolean).join(" — "),
        };
      });

      const res = await fetch("/api/check-completeness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          institution,
          matterTitle: `Modul ${activeModule.label}`,
          items: itemsPayload,
          customCorpus,
        }),
      });
      const text = await res.text();
      let data: {
        result?: CompletenessAnalysisResult;
        error?: string;
        retryable?: boolean;
      } = {};
      try {
        data = JSON.parse(text);
      } catch {
        data = {
          error:
            "Permintaan belum dapat diselesaikan saat ini. Silakan coba kembali.",
          retryable: true,
        };
      }

      if (!res.ok || !data.result) {
        setGapError(
          data.error ||
            "Gagal menganalisis kekurangan berkas. Silakan coba kembali."
        );
        setGapRetryable(data.retryable !== false);
        return;
      }

      setGapResult(data.result);
      onCompletenessChecked(activeModule.label, data.result.skor_kesiapan);
    } catch {
      setGapError(
        "Permintaan belum dapat diselesaikan saat ini. Silakan periksa koneksi Anda dan coba kembali."
      );
      setGapRetryable(true);
    } finally {
      setIsCheckingGaps(false);
    }
  };

  const openManageDrawer = (doc: CatalogDocumentItem) => {
    const existing = moduleDocRecords[doc.id];
    setEditingDocId(doc.id);
    setEditFileName(existing?.fileName ?? "");
    setEditNote(existing?.note ?? "");
    setEditExpiry(existing?.expiryDate ?? "");
  };

  const saveManageRecord = (doc: CatalogDocumentItem) => {
    onUpdateModuleDocRecord(doc.id, {
      status: "Tersedia",
      fileName: editFileName.trim() || `${doc.name} (Tersedia)`,
      note: editNote.trim(),
      expiryDate: editExpiry || undefined,
    });
    setEditingDocId(null);
  };

  const handlePushDocExpiryToCalendar = (doc: CatalogDocumentItem) => {
    if (!editExpiry) return;
    onAddDeadlineFromDoc({
      title: `Pembaruan / Masa Berlaku: ${doc.name}`,
      category: getDeadlineCategoryForModule(activeModule.id),
      institution,
      dueDate: editExpiry,
      reminderDaysBefore: 14,
      notes:
        editNote.trim() ||
        `Tenggat dari modul ${activeModule.label} (${editFileName || doc.name}).`,
      completed: false,
    });
    setPushedDeadlineDocId(doc.id);
    setTimeout(() => setPushedDeadlineDocId(null), 3000);
  };

  const handleOpenDraftForDoc = (docId: string | null) => {
    onSelectDraftDoc(docId);
    onChangeToolView("draft");
  };

  const handleOpenReviewForDoc = (doc?: CatalogDocumentItem) => {
    if (doc && doc.mode === "manage_and_check_only") {
      setPendingInspectDoc(doc);
      onChangeToolView("review");
      return;
    }
    setPendingInspectDoc(null);
    onChangeToolView("review");
  };

  const isFlagshipToolModule =
    activeModule.shortcut === "lbh_intake" ||
    activeModule.shortcut === "audit_lha";

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Hidden file picker for quick manage_and_check_only attach */}
      <input
        ref={fileInspectRef}
        type="file"
        accept=".pdf,.docx,.txt,.png,.jpg,.jpeg"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && editingDocId) {
            setEditFileName(file.name);
          }
          e.target.value = "";
        }}
      />

      {/* Focused Slim 1-Row Top Bar when Studio Berkas (draft) is active -> Zero Vertical Waste! */}
      {toolView === "draft" ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE4EF] bg-white px-3.5 py-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onChangeToolView("directory")}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-2.5 py-1 text-xs font-medium text-[#0B2545] transition hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
              Daftar Berkas
            </button>
            <span className="text-xs font-semibold text-[#0B2545]">
              Studio Berkas · {activeModule.label}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleOpenReviewForDoc()}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1 text-[11px] font-medium text-[#475569] hover:border-[#1D4ED8] hover:text-[#0B2545]"
            >
              <FileSearch className="h-3 w-3" strokeWidth={1.75} />
              Periksa
            </button>
            <button
              type="button"
              onClick={() => onChangeToolView("meeting")}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1 text-[11px] font-medium text-[#475569] hover:border-[#1D4ED8] hover:text-[#0B2545]"
            >
              <Mic className="h-3 w-3" strokeWidth={1.75} />
              Rekam Rapat
            </button>
            <button
              type="button"
              onClick={() => onChangeToolView("compare")}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1 text-[11px] font-medium text-[#475569] hover:border-[#1D4ED8] hover:text-[#0B2545]"
            >
              <GitCompareArrows className="h-3 w-3" strokeWidth={1.75} />
              Bandingkan
            </button>
          </div>
        </div>
      ) : (
        <>
      {/* 1. Module Header + Kelengkapan Strip */}
      <section className="rounded-xl border border-[#E5E5E3] bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
              Modul Aktif
            </p>
            <h1 className="text-xl font-semibold tracking-tight text-[#18181B]">
              {activeModule.label}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-[#52525B]">
              {activeModule.description}
            </p>
          </div>

          {/* Kelengkapan Berkas Strip */}
          <div className="flex flex-col gap-2 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-4 py-3 lg:min-w-[300px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#18181B]">
                Kelengkapan Berkas
              </span>
              <span className="text-xs font-semibold text-[#18181B]">
                <AnimatedCounter value={availableCount} /> / {moduleDocs.length}{" "}
                tersedia
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5E5E3]">
              <motion.div
                className="h-full rounded-full bg-[#111827]"
                initial={{ width: 0 }}
                animate={{ width: `${progressPct}%` }}
                transition={{ type: "spring", stiffness: 220, damping: 28 }}
              />
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[11px] text-[#71717A]">
                {moduleDocs.length - availableCount > 0
                  ? `${moduleDocs.length - availableCount} berkas belum ditandai`
                  : "Seluruh jenis berkas tersedia"}
              </span>
              <button
                type="button"
                disabled={isCheckingGaps}
                onClick={handleCheckCompleteness}
                className="inline-flex items-center gap-1 rounded-md border border-[#111827] bg-white px-2.5 py-1 text-[11px] font-medium text-[#111827] transition hover:bg-[#111827] hover:text-white disabled:opacity-60"
              >
                {isCheckingGaps ? (
                  <Loader2
                    className="h-3 w-3 animate-spin"
                    strokeWidth={1.75}
                  />
                ) : (
                  <ClipboardCheck className="h-3 w-3" strokeWidth={1.75} />
                )}
                Cek Kekurangan Berkas
              </button>
            </div>
          </div>
        </div>

        {/* Inline Completeness Error */}
        {gapError && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]">
            <div className="flex items-start gap-2">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
              />
              <span>{gapError}</span>
            </div>
            {gapRetryable && (
              <button
                type="button"
                onClick={handleCheckCompleteness}
                className="inline-flex items-center gap-1 rounded-md border border-[#991B1B] bg-white px-2.5 py-1 text-[11px] font-medium text-[#991B1B] hover:bg-[#FEF2F2]"
              >
                <RefreshCw className="h-3 w-3" strokeWidth={1.75} />
                Coba Lagi
              </button>
            )}
          </div>
        )}

        {/* Inline Completeness Result */}
        {gapResult && (
          <div className="mt-4 space-y-3 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#18181B]">
                  Hasil Analisis Kekurangan Berkas — Skor Kesiapan:{" "}
                  {gapResult.skor_kesiapan}/100
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                  {gapResult.ringkasan_kesiapan}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGapResult(null)}
                className="text-[11px] font-medium text-[#71717A] hover:text-[#18181B]"
              >
                Tutup Ringkasan
              </button>
            </div>

            {gapResult.risiko_kekurangan.length > 0 && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {gapResult.risiko_kekurangan.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-[#E5E5E3] bg-white p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#18181B]">
                        {item.dokumen}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                          item.tingkat_risiko === "Critical" ||
                          item.tingkat_risiko === "High"
                            ? "bg-[#FEF2F2] text-[#991B1B]"
                            : "bg-[#FFFBEB] text-[#92400E]"
                        }`}
                      >
                        {item.tingkat_risiko}
                      </span>
                    </div>
                    <p className="mt-1 text-[#52525B]">{item.dampak}</p>
                    <p className="mt-1 font-medium text-[#18181B]">
                      Tindakan: {item.tindakan_disarankan}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {gapResult.daftar_sitasi.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {gapResult.daftar_sitasi.map((cit, idx) => (
                  <CitationPill
                    key={idx}
                    citation={cit}
                    onClick={onInspectCitation}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. Universal 3-Pillar Workspace Switch (Available in EVERY module across ALL 7 institutions) */}
      <SlidingPillTabs
        layoutId="module-3pillar-tabs"
        fullWidth
        value={
          toolView === "meeting"
            ? "meeting"
            : toolView === "compare"
              ? "compare"
              : "directory"
        }
        onChange={(next) => onChangeToolView(next)}
        options={[
          { id: "directory", label: "Kelola & Draf", icon: FileText },
          { id: "meeting", label: "Rekam Rapat & Suara", icon: Mic },
          {
            id: "compare",
            label: "Bandingkan Dokumen",
            icon: GitCompareArrows,
          },
        ]}
      />

      {/* Sub-Action Bar inside Pillar 1 (Kelola & Draf) */}
      {toolView !== "meeting" && toolView !== "compare" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E5E3] bg-white p-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeToolView("directory")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                toolView === "directory"
                  ? "bg-[#111827] text-white"
                  : "border border-[#E5E5E3] bg-white text-[#18181B] hover:border-[#111827]"
              }`}
            >
              <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
              Daftar Berkas ({moduleDocs.length})
            </button>

            <button
              type="button"
              onClick={() => handleOpenDraftForDoc(null)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition hover:border-[#111827]"
            >
              <PenLine className="h-3.5 w-3.5" strokeWidth={1.75} />
              Instruksi Langsung / Suara
            </button>

            <button
              type="button"
              onClick={() => handleOpenReviewForDoc()}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                toolView === "review"
                  ? "bg-[#111827] text-white"
                  : "border border-[#E5E5E3] bg-white text-[#18181B] hover:border-[#111827]"
              }`}
            >
              <FileSearch className="h-3.5 w-3.5" strokeWidth={1.75} />
              Periksa Berkas
            </button>

            {activeModule.shortcut === "lbh_intake" && (
              <button
                type="button"
                onClick={() => onChangeToolView("lbh_intake")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  toolView === "lbh_intake"
                    ? "bg-[#111827] text-white"
                    : "border border-[#E5E5E3] bg-white text-[#18181B] hover:border-[#111827]"
                }`}
              >
                <HeartHandshake className="h-3.5 w-3.5" strokeWidth={1.75} />
                Formulir Bahasa Sederhana &amp; Suara
              </button>
            )}

            {activeModule.shortcut === "audit_lha" && (
              <button
                type="button"
                onClick={() => onChangeToolView("audit_lha")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  toolView === "audit_lha"
                    ? "bg-[#111827] text-white"
                    : "border border-[#E5E5E3] bg-white text-[#18181B] hover:border-[#111827]"
                }`}
              >
                <ClipboardCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                Penyusunan LHA &amp; Rencana Tindak Lanjut
              </button>
            )}

            {activeModule.shortcut === "legal_memo" && (
              <button
                type="button"
                onClick={() => onChangeToolView("legal_memo")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  toolView === "legal_memo"
                    ? "bg-[#1D4ED8] text-white"
                    : "border border-[#DCE4EF] bg-white text-[#0B2545] hover:border-[#1D4ED8]"
                }`}
              >
                <Scale className="h-3.5 w-3.5" strokeWidth={1.75} />
                Memo Internal Manajemen / LO
              </button>
            )}

            {institution === "kurator_pkpu" && (
              <>
                <button
                  type="button"
                  onClick={() => onChangeToolView("kurator_registers")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    toolView === "kurator_registers"
                      ? "bg-[#1D4ED8] text-white"
                      : "border border-[#DCE4EF] bg-white text-[#0B2545] hover:border-[#1D4ED8]"
                  }`}
                >
                  10 Register &amp; Dasbor
                </button>
                <button
                  type="button"
                  onClick={() => onChangeToolView("kurator_calc")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    toolView === "kurator_calc"
                      ? "bg-[#1D4ED8] text-white"
                      : "border border-[#DCE4EF] bg-white text-[#0B2545] hover:border-[#1D4ED8]"
                  }`}
                >
                  Kalkulator UU 37/2004
                </button>
                <button
                  type="button"
                  onClick={() => onChangeToolView("kurator_forms")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    toolView === "kurator_forms"
                      ? "bg-[#1D4ED8] text-white"
                      : "border border-[#DCE4EF] bg-white text-[#0B2545] hover:border-[#1D4ED8]"
                  }`}
                >
                  18 Formulir Siap Isi
                </button>
                <button
                  type="button"
                  onClick={() => onChangeToolView("kurator_training")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    toolView === "kurator_training"
                      ? "bg-[#1D4ED8] text-white"
                      : "border border-[#DCE4EF] bg-white text-[#0B2545] hover:border-[#1D4ED8]"
                  }`}
                >
                  8 Modul Panduan Staf
                </button>
              </>
            )}

            {institution === "notaris_ppat" && (
              <>
                <button
                  type="button"
                  onClick={() => onChangeToolView("notaris_komparisi")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    toolView === "notaris_komparisi"
                      ? "bg-[#1D4ED8] text-white"
                      : "border border-[#DCE4EF] bg-white text-[#0B2545] hover:border-[#1D4ED8]"
                  }`}
                >
                  Generator Komparisi
                </button>
                <button
                  type="button"
                  onClick={() => onChangeToolView("notaris_tax")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    toolView === "notaris_tax"
                      ? "bg-[#1D4ED8] text-white"
                      : "border border-[#DCE4EF] bg-white text-[#0B2545] hover:border-[#1D4ED8]"
                  }`}
                >
                  Kalkulator Pajak &amp; Biaya
                </button>
                <button
                  type="button"
                  onClick={() => onChangeToolView("notaris_registers")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    toolView === "notaris_registers"
                      ? "bg-[#1D4ED8] text-white"
                      : "border border-[#DCE4EF] bg-white text-[#0B2545] hover:border-[#1D4ED8]"
                  }`}
                >
                  7 Register Wajib
                </button>
                <button
                  type="button"
                  onClick={() => onChangeToolView("notaris_deadlines")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    toolView === "notaris_deadlines"
                      ? "bg-[#1D4ED8] text-white"
                      : "border border-[#DCE4EF] bg-white text-[#0B2545] hover:border-[#1D4ED8]"
                  }`}
                >
                  Preset Tenggat Lapor
                </button>
              </>
            )}
          </div>

          {toolView !== "directory" && !isFlagshipToolModule && (
            <button
              type="button"
              onClick={() => onChangeToolView("directory")}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#52525B] hover:text-[#18181B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              Kembali ke Daftar Berkas
            </button>
          )}
        </div>
      )}
        </>
      )}

      {/* 4. Active View Body */}
      {toolView === "notaris_komparisi" && (
        <NotarisKomparisiBuilder
          onSendToDraft={() => {
            handleOpenDraftForDoc(null);
          }}
        />
      )}

      {toolView === "notaris_tax" && <NotarisTaxCalculator />}

      {toolView === "notaris_registers" && (
        <NotarisRegistersView onAddDeadline={onAddDeadlineFromDoc} />
      )}

      {toolView === "notaris_deadlines" && (
        <NotarisDeadlinePresets onAddDeadline={onAddDeadlineFromDoc} />
      )}

      {toolView === "kurator_registers" && <CaseRegistersView />}

      {toolView === "kurator_calc" && (
        <PkpuDeadlineCalculator
          onPushDeadlinesToCalendar={onPushDeadlinesToCalendar}
        />
      )}

      {toolView === "kurator_training" && (
        <StaffTrainingGuide onJumpToDraftDoc={handleOpenDraftForDoc} />
      )}

      {toolView === "kurator_forms" && (
        <section className="space-y-4">
          <div className="rounded-xl border border-[#DCE4EF] bg-white p-5">
            <h2 className="text-base font-semibold text-[#0B2545]">
              Daftar 18 Formulir Siap Isi — Kurator &amp; Pengurus PKPU
            </h2>
            <p className="mt-1 text-xs text-[#475569]">
              Pilih formulir operasional di bawah ini untuk langsung membuka
              Studio Draf dengan panduan penyusunan lengkap.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {KURATOR_18_FORMS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  onSelectDraftDoc(null);
                  onChangeToolView("draft");
                }}
                className="flex flex-col justify-between rounded-xl border border-[#DCE4EF] bg-white p-4 text-left transition hover:border-[#1D4ED8] hover:bg-[#EFF6FF]/40"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-bold text-[#1D4ED8]">
                      Form #{String(f.number).padStart(2, "0")}
                    </span>
                    <span className="rounded bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-medium text-[#475569]">
                      {f.stage}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#0B2545]">
                    {f.title}
                  </p>
                  <p className="text-[11px] leading-relaxed text-[#475569]">
                    {f.promptTemplate}
                  </p>
                </div>
                <p className="mt-3 text-[11px] font-semibold text-[#1D4ED8]">
                  Buka di Studio Draf →
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {toolView === "directory" && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#18181B]">
                Direktori Berkas — {activeModule.label}
              </h2>
              <p className="mt-0.5 text-xs text-[#71717A]">
                {institution === "perusahaan"
                  ? "Daftar ini berisi dokumen standar yang paling umum digunakan. Gunakan 'Instruksi Langsung / Suara' atau '+ Kebutuhan / Berkas Kustom' untuk kebutuhan lain di luar daftar."
                  : "Pilih berkas untuk langsung menyusun draf, mengelola dokumen resmi, atau memeriksa isi berkas."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleOpenDraftForDoc(null)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#111827] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] transition hover:bg-[#111827] hover:text-white"
            >
              + Kebutuhan / Berkas Kustom
            </button>
          </div>

          <div className="space-y-2.5">
            {moduleDocs.map((doc) => {
              const rec = moduleDocRecords[doc.id];
              const status: ModuleDocStatus = rec?.status ?? "Belum Ada";
              const isManageOnly = doc.mode === "manage_and_check_only";
              const isEditing = editingDocId === doc.id;

              return (
                <div
                  key={doc.id}
                  className="rounded-xl border border-[#E5E5E3] bg-white p-4 transition hover:border-[#D4D4D2]"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-[#18181B]">
                          {doc.name}
                        </h3>
                        {isManageOnly ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[11px] font-medium text-[#92400E]">
                            <ShieldCheck
                              className="h-3 w-3"
                              strokeWidth={1.75}
                            />
                            Dokumen Resmi — Kelola &amp; Periksa
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-medium text-[#1D4ED8]">
                            <PenLine className="h-3 w-3" strokeWidth={1.75} />
                            Draf &amp; Periksa
                          </span>
                        )}
                        <select
                          aria-label={`Status ${doc.name}`}
                          value={status}
                          onChange={(e) =>
                            onUpdateModuleDocRecord(doc.id, {
                              status: e.target.value as ModuleDocStatus,
                            })
                          }
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-medium focus:outline-none ${STATUS_BADGE[status]}`}
                        >
                          <option value="Belum Ada">Belum Ada</option>
                          <option value="Tersedia">Tersedia</option>
                          <option value="Perlu Diperbarui">
                            Perlu Diperbarui
                          </option>
                        </select>
                      </div>

                      <p className="text-xs leading-relaxed text-[#52525B]">
                        {doc.shortDesc}
                      </p>

                      {isManageOnly && (
                        <p className="text-[11px] leading-relaxed text-[#71717A]">
                          <strong className="font-medium text-[#52525B]">
                            Hasil pemeriksaan:
                          </strong>{" "}
                          Daftar periksa kelengkapan, validasi kewenangan dan
                          masa berlaku, serta catatan risiko (dokumen resmi
                          tidak dibuat ulang oleh sistem).
                        </p>
                      )}

                      {(rec?.fileName || rec?.expiryDate || rec?.note) && (
                        <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-[#52525B]">
                          {rec.fileName && (
                            <span className="inline-flex items-center gap-1 font-medium text-[#18181B]">
                              <FileCheck2
                                className="h-3.5 w-3.5 text-[#065F46]"
                                strokeWidth={1.75}
                              />
                              {rec.fileName}
                            </span>
                          )}
                          {rec.expiryDate && (
                            <span className="inline-flex items-center gap-1 text-[#92400E]">
                              <Calendar
                                className="h-3 w-3"
                                strokeWidth={1.75}
                              />
                              Berlaku s.d. {rec.expiryDate}
                            </span>
                          )}
                          {rec.note && <span>Catatan: {rec.note}</span>}
                        </div>
                      )}
                    </div>

                    {/* Direct 1-Click Actions per Document */}
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {isManageOnly ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              isEditing
                                ? setEditingDocId(null)
                                : openManageDrawer(doc)
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#1E40AF]"
                          >
                            <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Unggah / Tandai Tersedia
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenReviewForDoc(doc)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition hover:border-[#111827]"
                          >
                            <FileSearch
                              className="h-3.5 w-3.5"
                              strokeWidth={1.75}
                            />
                            Periksa Isi
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenDraftForDoc(doc.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#1E40AF]"
                          >
                            <PenLine
                              className="h-3.5 w-3.5"
                              strokeWidth={1.75}
                            />
                            Susun Draf
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenReviewForDoc(doc)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition hover:border-[#111827]"
                          >
                            <FileSearch
                              className="h-3.5 w-3.5"
                              strokeWidth={1.75}
                            />
                            Periksa Berkas
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Inline Manage-Only Attachment & Expiry Panel */}
                  {isManageOnly && isEditing && (
                    <div className="mt-4 space-y-3 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3.5">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-[#52525B]">
                            Nama Berkas / Nomor Dokumen
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={editFileName}
                              onChange={(e) => setEditFileName(e.target.value)}
                              placeholder={`Contoh: ${doc.name}_2026.pdf`}
                              className="w-full rounded-lg border border-[#E5E5E3] bg-white px-2.5 py-1.5 text-xs text-[#18181B] focus:border-[#111827] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => fileInspectRef.current?.click()}
                              className="shrink-0 rounded-lg border border-[#E5E5E3] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#18181B] hover:border-[#111827]"
                            >
                              Pilih File
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-[#52525B]">
                            Masa Berlaku / Tenggat (Opsional)
                          </label>
                          <input
                            type="date"
                            value={editExpiry}
                            onChange={(e) => setEditExpiry(e.target.value)}
                            className="w-full rounded-lg border border-[#E5E5E3] bg-white px-2.5 py-1.5 text-xs text-[#18181B] focus:border-[#111827] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-[#52525B]">
                            Catatan Verifikasi
                          </label>
                          <input
                            type="text"
                            value={editNote}
                            onChange={(e) => setEditNote(e.target.value)}
                            placeholder="Nomor SK, lokasi arsip, atau catatan..."
                            className="w-full rounded-lg border border-[#E5E5E3] bg-white px-2.5 py-1.5 text-xs text-[#18181B] focus:border-[#111827] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          {editExpiry && (
                            <button
                              type="button"
                              onClick={() => handlePushDocExpiryToCalendar(doc)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E5E5E3] bg-white px-2.5 py-1 text-[11px] font-medium text-[#18181B] hover:border-[#111827]"
                            >
                              {pushedDeadlineDocId === doc.id ? (
                                <>
                                  <Check
                                    className="h-3 w-3 text-[#065F46]"
                                    strokeWidth={2}
                                  />
                                  Tersimpan di Kalender Tenggat
                                </>
                              ) : (
                                <>
                                  <Calendar
                                    className="h-3 w-3"
                                    strokeWidth={1.75}
                                  />
                                  Kirim ke Kalender Tenggat
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingDocId(null)}
                            className="rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs font-medium text-[#52525B] hover:text-[#18181B]"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() => saveManageRecord(doc)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#111827] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1F2937]"
                          >
                            <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Simpan &amp; Tandai Tersedia
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {toolView === "draft" && (
        <DraftingStudio
          institution={institution}
          subContextLabel={subContextLabel}
          chiefCounselReview={
            institution === "perusahaan" ? chiefCounselReview : false
          }
          playbookRules={playbookRules}
          customCorpus={customCorpus}
          preselectedDocId={preselectedDraftDocId}
          pendingVoiceDraft={pendingVoiceDraft}
          onConsumeVoiceDraft={onConsumeVoiceDraft}
          onClearPreselected={() => onSelectDraftDoc(null)}
          onGoToCompleteness={() => onChangeToolView("directory")}
          onDraftGenerated={onDraftGenerated}
          onDraftRevised={onDraftRevised}
          onExportLogged={onDraftExportLogged}
        />
      )}

      {toolView === "review" && (
        <div className="space-y-4">
          {pendingInspectDoc && !activeSession && (
            <div className="rounded-lg border border-[#E5E5E3] bg-white px-4 py-3 text-xs text-[#52525B]">
              Siap memeriksa isi berkas{" "}
              <strong className="text-[#18181B]">
                {pendingInspectDoc.name}
              </strong>
              . Unggah salinan PDF, DOCX, TXT, atau hasil pindai di bawah ini.
            </div>
          )}
          {!activeSession && (
            <PiiAnonymizerBar
              enabled={reviewPiiEnabled}
              onToggle={onToggleReviewPii}
              customTermsRaw={reviewCustomPii}
              onChangeCustomTerms={onChangeReviewCustomPii}
              sampleTextForPreview=""
            />
          )}
          <ReviewWorkspace
            institution={institution}
            hideDivisionSelector
            activeSession={activeSession}
            playbookRules={playbookRules}
            subContextId={subContextId}
            chiefCounselReview={chiefCounselReview}
            litigationSubMode={litigationSubMode}
            onChangeSubContext={onChangeSubContext}
            onToggleChiefCounsel={onToggleChiefCounsel}
            onChangeLitigationSubMode={onChangeLitigationSubMode}
            isAnalyzing={isAnalyzing}
            errorMessage={analyzeError}
            errorRetryable={analyzeRetryable}
            onRetryAnalyze={onRetryAnalyze}
            isSendingChat={isSendingChat}
            chatError={chatError}
            onClearError={onClearAnalyzeError}
            onAnalyzeFile={onAnalyzeFile}
            onAnalyzeSample={onAnalyzeSample}
            onResetWorkspace={onResetWorkspace}
            onUpdateDecision={onUpdateDecision}
            onInspectCitation={onInspectCitation}
            onSendChat={onSendChat}
            onExportPdf={onExportPdf}
            onExportDocx={onExportDocx}
          />
        </div>
      )}

      {toolView === "meeting" && (
        <MeetingVoiceStudio
          institution={institution}
          moduleName={activeModule.label}
          subContextLabel={subContextLabel}
          chiefCounselReview={
            institution === "perusahaan" ? chiefCounselReview : false
          }
          playbookRules={playbookRules}
          customCorpus={customCorpus}
          onPushDeadlinesToCalendar={onPushDeadlinesToCalendar}
          onInspectCitation={onInspectCitation}
          onDocumentGenerated={onMeetingDocGenerated}
        />
      )}

      {toolView === "compare" && (
        <UniversalComparator
          institution={institution}
          moduleId={activeModule.id}
          moduleName={activeModule.label}
          subContextLabel={subContextLabel}
          chiefCounselReview={
            institution === "perusahaan" ? chiefCounselReview : false
          }
          playbookRules={playbookRules}
          customCorpus={customCorpus}
          onInspectCitation={onInspectCitation}
          onCompareCompleted={onCompareCompleted}
          onSendToLegalMemo={onSendCompareToMemo}
          onPushDeadlinesToCalendar={onPushDeadlinesToCalendar}
        />
      )}

      {toolView === "lbh_intake" && (
        <LbhIntakeStudio
          customCorpus={customCorpus}
          pendingVoiceLbh={pendingVoiceLbh}
          onConsumeVoiceLbh={onConsumeVoiceLbh}
          onInspectCitation={onInspectCitation}
          onCaseProcessed={onLbhCaseProcessed}
        />
      )}

      {toolView === "audit_lha" && (
        <LegalAuditStudio
          activeAudit={activeAudit}
          customCorpus={customCorpus}
          onAuditCreated={onAuditCreated}
          onUpdateActionStatus={onUpdateAuditActionStatus}
          onPushDeadlinesToCalendar={onPushDeadlinesToCalendar}
          onInspectCitation={onInspectCitation}
        />
      )}

      {toolView === "legal_memo" && (
        <LegalMemoStudio
          institution={institution}
          hideDivisionSelector
          activeMemo={activeMemo}
          playbookRules={playbookRules}
          customCorpus={customCorpus}
          pendingVoiceMemo={pendingVoiceMemo}
          onConsumeVoiceMemo={onConsumeVoiceMemo}
          onMemoCreated={onMemoCreated}
          onInspectCitation={onInspectCitation}
          onExportLogged={onMemoExportLogged}
        />
      )}
    </div>
  );
}
