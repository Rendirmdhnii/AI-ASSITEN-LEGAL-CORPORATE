"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeftRight,
  BookOpen,
  Calendar,
  Clock,
  FileText,
  Home,
  Menu,
  MessageSquare,
  Mic,
  Scale,
  Users,
  X,
} from "lucide-react";
import { CitationInspectorDrawer } from "@/components/CitationInspectorDrawer";
import { DeadlineCalendar } from "@/components/DeadlineCalendar";
import { HistoryAuditView } from "@/components/HistoryAuditView";
import { InstitutionPortal } from "@/components/InstitutionPortal";
import { LexaNusaLogo } from "@/components/LexaNusaLogo";
import { SimpleGuidedWorkspace } from "@/components/SimpleGuidedWorkspace";
import {
  ModuleWorkspace,
  type ModuleToolView,
} from "@/components/ModuleWorkspace";
import { PlaybookManager } from "@/components/PlaybookManager";
import { PracticeOpsPanel } from "@/components/PracticeOpsPanel";
import { VoiceNoteTrigger } from "@/components/VoiceNoteTrigger";
import { anonymizeIndonesianPii } from "@/lib/anonymizer";
import {
  getDefaultModuleForInstitution,
  getInstitutionProfile,
  getModuleById,
  getModulesForInstitution,
} from "@/lib/document-catalog";
import {
  exportExecutiveReportPdf,
  exportRedlineMemoDocx,
} from "@/lib/exporters";
import {
  getDefaultSubContext,
  getSubContextOption,
} from "@/lib/institution-context";
import { LEGAL_DISCLAIMER_ID } from "@/lib/legal-prompts";
import {
  DEFAULT_PLAYBOOK_RULES,
  type SampleContract,
} from "@/lib/sample-contracts";
import { LegalStorageService, getDefaultDeadlines } from "@/lib/storage";
import { useUxMode } from "@/lib/ux-mode";
import type {
  ActionPlanStatus,
  ActiveNavView,
  ActiveWorkspaceSession,
  AuditActionType,
  AuditLogEntry,
  ChatMessage,
  ContractAnalysisResult,
  InstitutionModuleDef,
  InstitutionType,
  LegalAuditSession,
  LegalDeadlineItem,
  LegalDivision,
  LegalMemoSession,
  LitigationSubMode,
  ModuleDocRecord,
  ModuleDocStatus,
  PlaybookRule,
  RedlineDecisionStatus,
  StatuteCorpusEntry,
  VerifiedCitation,
  VoiceCommandResult,
} from "@/types/legal";

const UTILITY_NAV: {
  id: Exclude<ActiveNavView, "module">;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: "practice_ops", label: "Tim & Agenda Perkara", icon: Users },
  { id: "calendar", label: "Kalender Tenggat", icon: Calendar },
  { id: "library", label: "Pustaka & Standar", icon: BookOpen },
  { id: "history", label: "Riwayat & Audit", icon: Clock },
];

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getDefaultToolViewForModule(
  mod: InstitutionModuleDef
): ModuleToolView {
  if (mod.shortcut === "lbh_intake") return "lbh_intake";
  if (mod.shortcut === "audit_lha") return "audit_lha";
  if (mod.id === "kur-register") return "kurator_registers";
  if (mod.id === "not-protokol") return "notaris_komparisi";
  return "directory";
}

function getSmartCorporateDivisionForModule(moduleId: string): string {
  if (moduleId === "corp-kontrak" || moduleId === "corp-ketenagakerjaan") {
    return "legal_operation";
  }
  if (moduleId === "corp-kepatuhan") {
    return "legal_litigasi";
  }
  return "legal_corporate";
}

export function LexaNusaApp() {
  const searchParams = useSearchParams();
  const [uxMode, setUxMode] = useUxMode();
  const [hydrated, setHydrated] = useState(false);
  const [showPortal, setShowPortal] = useState(true);
  const [institution, setInstitution] = useState<InstitutionType>("perusahaan");
  const [activeNav, setActiveNav] = useState<ActiveNavView>("module");
  const [activeModuleId, setActiveModuleId] = useState<string>(
    getDefaultModuleForInstitution("perusahaan").id
  );
  const [moduleToolView, setModuleToolView] =
    useState<ModuleToolView>("directory");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Corporate Division Hierarchy (Perusahaan only)
  const [subContextId, setSubContextId] = useState<string>(
    getDefaultSubContext("perusahaan")
  );
  const [chiefCounselReview, setChiefCounselReview] = useState<boolean>(false);
  const [litigationSubMode, setLitigationSubMode] =
    useState<LitigationSubMode>("Perdata");

  // Global Voice Note Modal & Pending Auto-Executions
  const [vnModalOpen, setVnModalOpen] = useState(false);
  const [pendingVoiceDraft, setPendingVoiceDraft] = useState<{
    id: number;
    prompt: string;
    transcript: string;
    documentTypeHint?: string | null;
    mode: "draft" | "revise";
  } | null>(null);
  const [pendingVoiceMemo, setPendingVoiceMemo] = useState<{
    id: number;
    prompt: string;
    transcript: string;
  } | null>(null);
  const [pendingVoiceLbh, setPendingVoiceLbh] = useState<{
    id: number;
    prompt: string;
    transcript: string;
  } | null>(null);

  // PII Anonymizer state for Review
  const [reviewPiiEnabled, setReviewPiiEnabled] = useState(true);
  const [reviewCustomPii, setReviewCustomPii] = useState("");
  const [preselectedDraftDocId, setPreselectedDraftDocId] = useState<
    string | null
  >(null);

  // Persisted Data
  const [moduleDocRecords, setModuleDocRecords] = useState<
    Record<string, ModuleDocRecord>
  >({});
  const [playbookRules, setPlaybookRules] = useState<PlaybookRule[]>(
    DEFAULT_PLAYBOOK_RULES
  );
  const [customCorpus, setCustomCorpus] = useState<StatuteCorpusEntry[]>([]);
  const [sessions, setSessions] = useState<ActiveWorkspaceSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [memoSessions, setMemoSessions] = useState<LegalMemoSession[]>([]);
  const [activeMemoId, setActiveMemoId] = useState<string | null>(null);
  const [auditSessions, setAuditSessions] = useState<LegalAuditSession[]>([]);
  const [activeAuditId, setActiveAuditId] = useState<string | null>(null);
  const [deadlines, setDeadlines] = useState<LegalDeadlineItem[]>(
    getDefaultDeadlines()
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [inspectedCitation, setInspectedCitation] =
    useState<VerifiedCitation | null>(null);

  // Async Review / Chat States
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [analyzeRetryable, setAnalyzeRetryable] = useState(false);
  const [lastAnalyzeTarget, setLastAnalyzeTarget] = useState<
    | { type: "file"; file: File }
    | { type: "sample"; sample: SampleContract }
    | null
  >(null);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);

  useEffect(() => {
    const savedInst = LegalStorageService.getSavedInstitutionOrNull();
    const savedDocs = LegalStorageService.getModuleDocRecords();
    const savedRules = LegalStorageService.getPlaybookRules();
    const savedCorpus = LegalStorageService.getCustomCorpus();
    const savedSessions = LegalStorageService.getWorkspaceSessions();
    const savedMemos = LegalStorageService.getMemoSessions();
    const savedAudits = LegalStorageService.getLegalAuditSessions();
    const savedDeadlines = LegalStorageService.getDeadlines();
    const savedLogs = LegalStorageService.getAuditLogs();
    const savedActiveId = LegalStorageService.getActiveSessionId();
    const savedActiveMemoId = LegalStorageService.getActiveMemoId();

    const paramInst = searchParams.get("inst");
    const paramMod = searchParams.get("mod");
    const paramTool = searchParams.get("tool");
    const paramNav = searchParams.get("nav");
    const paramMode = searchParams.get("mode");
    const paramQ = searchParams.get("q");

    if (paramMode === "simpel" || paramMode === "pro") {
      setUxMode(paramMode);
    }

    const validInsts: InstitutionType[] = [
      "perusahaan",
      "lawfirm",
      "lbh",
      "audit",
      "pemerintahan",
      "kurator_pkpu",
      "notaris_ppat",
    ];
    const resolvedInst: InstitutionType | null =
      paramInst && validInsts.includes(paramInst as InstitutionType)
        ? (paramInst as InstitutionType)
        : savedInst;

    if (resolvedInst) {
      setInstitution(resolvedInst);
      LegalStorageService.saveInstitution(resolvedInst);
      setShowPortal(false);
      const targetMod =
        (paramMod ? getModuleById(paramMod) : undefined) ??
        getDefaultModuleForInstitution(resolvedInst);
      const safeMod =
        targetMod.institution === resolvedInst
          ? targetMod
          : getDefaultModuleForInstitution(resolvedInst);
      setActiveModuleId(safeMod.id);

      const validTools: ModuleToolView[] = [
        "directory",
        "draft",
        "review",
        "meeting",
        "compare",
        "lbh_intake",
        "audit_lha",
        "legal_memo",
        "kurator_registers",
        "kurator_calc",
        "kurator_forms",
        "kurator_training",
        "notaris_komparisi",
        "notaris_tax",
        "notaris_registers",
        "notaris_deadlines",
      ];
      if (paramTool && validTools.includes(paramTool as ModuleToolView)) {
        setModuleToolView(paramTool as ModuleToolView);
      } else {
        setModuleToolView(getDefaultToolViewForModule(safeMod));
      }

      if (resolvedInst === "perusahaan") {
        setSubContextId(getSmartCorporateDivisionForModule(safeMod.id));
      } else {
        setSubContextId(getDefaultSubContext(resolvedInst));
      }

      if (
        paramNav === "practice_ops" ||
        paramNav === "calendar" ||
        paramNav === "library" ||
        paramNav === "history"
      ) {
        setActiveNav(paramNav);
      }

      const paramHandoff = searchParams.get("handoff");
      let handoffPrompt = paramQ && paramQ.trim() ? paramQ.trim() : "";
      if (!handoffPrompt && paramHandoff === "klinik" && typeof window !== "undefined") {
        try {
          const raw = window.sessionStorage.getItem("lexanusa_klinik_handoff");
          if (raw) {
            const parsed = JSON.parse(raw) as { prompt?: string };
            if (parsed.prompt && parsed.prompt.trim()) {
              handoffPrompt = parsed.prompt.trim();
            }
            window.sessionStorage.removeItem("lexanusa_klinik_handoff");
          }
        } catch {
          // ignore storage parse error
        }
      }

      if (handoffPrompt) {
        const cleanQ = handoffPrompt;
        const tid = Date.now();
        if (paramTool === "lbh_intake") {
          setPendingVoiceLbh({ id: tid, prompt: cleanQ, transcript: cleanQ });
        } else if (paramTool === "legal_memo") {
          setPendingVoiceMemo({ id: tid, prompt: cleanQ, transcript: cleanQ });
        } else {
          setModuleToolView("draft");
          setPendingVoiceDraft({
            id: tid,
            prompt: cleanQ,
            transcript: cleanQ,
            mode: "draft",
          });
        }
      }
    } else if (
      paramNav === "calendar" ||
      paramNav === "library" ||
      paramNav === "history"
    ) {
      setShowPortal(false);
      setActiveNav(paramNav);
    } else {
      setShowPortal(true);
    }

    setModuleDocRecords(savedDocs);
    setPlaybookRules(savedRules);
    setCustomCorpus(savedCorpus);
    setSessions(savedSessions);
    setMemoSessions(savedMemos);
    setAuditSessions(savedAudits);
    setDeadlines(savedDeadlines);
    setAuditLogs(savedLogs);

    if (savedActiveId && savedSessions.some((s) => s.id === savedActiveId)) {
      setActiveSessionId(savedActiveId);
    }
    if (savedActiveMemoId && savedMemos.some((m) => m.id === savedActiveMemoId)) {
      setActiveMemoId(savedActiveMemoId);
    } else if (savedMemos.length > 0) {
      setActiveMemoId(savedMemos[0].id);
    }
    if (savedAudits.length > 0) {
      setActiveAuditId(savedAudits[0].id);
    }

    setHydrated(true);

    fetch("/api/health")
      .then((res) => res.json())
      .then((data) =>
        setHasApiKey(
          Boolean(data?.services?.ai_configured ?? data?.hasApiKey ?? true)
        )
      )
      .catch(() => setHasApiKey(true));
  }, []);

  const institutionProfile = useMemo(
    () => getInstitutionProfile(institution),
    [institution]
  );

  const institutionModules = useMemo(
    () => getModulesForInstitution(institution),
    [institution]
  );

  const activeModule = useMemo(() => {
    const found = getModuleById(activeModuleId);
    if (found && found.institution === institution) return found;
    return getDefaultModuleForInstitution(institution);
  }, [activeModuleId, institution]);

  const activeSubContext = useMemo(
    () => getSubContextOption(institution, subContextId),
    [institution, subContextId]
  );

  const resolvedDivision: LegalDivision = useMemo(() => {
    if (institution === "perusahaan") {
      if (subContextId === "legal_operation") return "Legal Operation";
      if (subContextId === "legal_litigasi") return "Legal Litigasi";
      return "Legal Corporate";
    }
    return institutionProfile.defaultDivision;
  }, [institution, subContextId, institutionProfile.defaultDivision]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? null,
    [sessions, activeSessionId]
  );

  const activeMemo = useMemo(
    () => memoSessions.find((m) => m.id === activeMemoId) ?? null,
    [memoSessions, activeMemoId]
  );

  const activeAudit = useMemo(
    () => auditSessions.find((a) => a.id === activeAuditId) ?? null,
    [auditSessions, activeAuditId]
  );

  const syncWorkspaceUrl = (
    inst: InstitutionType,
    modId: string,
    tool?: ModuleToolView
  ) => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    params.set("inst", inst);
    params.set("mod", modId);
    if (tool && tool !== "directory") params.set("tool", tool);
    window.history.replaceState(null, "", `/workspace?${params.toString()}`);
  };

  const handleSelectInstitution = (nextInst: InstitutionType) => {
    setInstitution(nextInst);
    LegalStorageService.saveInstitution(nextInst);
    setSubContextId(getDefaultSubContext(nextInst));
    if (nextInst !== "perusahaan") {
      setChiefCounselReview(false);
    }
    const defMod = getDefaultModuleForInstitution(nextInst);
    const defTool = getDefaultToolViewForModule(defMod);
    setActiveModuleId(defMod.id);
    setModuleToolView(defTool);
    setActiveNav("module");
    setShowPortal(false);
    setMobileMenuOpen(false);
    syncWorkspaceUrl(nextInst, defMod.id, defTool);
  };

  const handleSelectModule = (mod: InstitutionModuleDef) => {
    const defTool = getDefaultToolViewForModule(mod);
    setActiveModuleId(mod.id);
    setActiveNav("module");
    setModuleToolView(defTool);
    if (mod.institution === "perusahaan") {
      setSubContextId(getSmartCorporateDivisionForModule(mod.id));
    }
    setMobileMenuOpen(false);
    syncWorkspaceUrl(mod.institution, mod.id, defTool);
  };

  const appendAuditLog = useCallback(
    (action: AuditActionType, documentName: string, details: string) => {
      const entry: AuditLogEntry = {
        id: createId("AUD"),
        timestamp: new Date().toISOString(),
        action,
        documentName,
        actor: getInstitutionProfile(institution).shortLabel,
        details,
      };
      setAuditLogs((prev) => {
        const next = [entry, ...prev];
        LegalStorageService.saveAuditLogs(next);
        return next;
      });
    },
    [institution]
  );

  const handleUpdateModuleDocRecord = (
    docId: string,
    patch: Partial<ModuleDocRecord> & { status: ModuleDocStatus }
  ) => {
    setModuleDocRecords((prev) => {
      const current = prev[docId];
      const next: Record<string, ModuleDocRecord> = {
        ...prev,
        [docId]: {
          docId,
          fileName: current?.fileName,
          note: current?.note,
          expiryDate: current?.expiryDate,
          ...patch,
          updatedAt: new Date().toISOString(),
        },
      };
      LegalStorageService.saveModuleDocRecords(next);
      return next;
    });
  };

  const handleGlobalVoiceCommand = (vn: VoiceCommandResult) => {
    const safePrompt = anonymizeIndonesianPii(vn.instruksi_rapi).maskedText;
    const triggerId = Date.now();
    setVnModalOpen(false);
    setShowPortal(false);

    // Determine target institution
    let targetInst: InstitutionType = institution;
    if (vn.intent === "lbh") {
      targetInst = "lbh";
    } else if (showPortal && vn.rekomendasi_instansi) {
      targetInst = vn.rekomendasi_instansi;
    }

    if (targetInst !== institution || showPortal) {
      setInstitution(targetInst);
      LegalStorageService.saveInstitution(targetInst);
      setSubContextId(getDefaultSubContext(targetInst));
      if (targetInst !== "perusahaan") setChiefCounselReview(false);
    }

    setActiveNav("module");

    if (vn.intent === "lbh") {
      setActiveModuleId("lbh-penerimaan");
      setModuleToolView("lbh_intake");
      setPendingVoiceLbh({
        id: triggerId,
        prompt: safePrompt,
        transcript: vn.transkrip_asli,
      });
      return;
    }

    if (vn.intent === "memo") {
      const memoModId =
        targetInst === "lawfirm"
          ? "lf-non-litigasi"
          : targetInst === "perusahaan"
            ? "corp-kepatuhan"
            : getDefaultModuleForInstitution(targetInst).id;
      setActiveModuleId(memoModId);
      setModuleToolView("legal_memo");
      setPendingVoiceMemo({
        id: triggerId,
        prompt: safePrompt,
        transcript: vn.transkrip_asli,
      });
      return;
    }

    if (vn.intent === "chat" && activeSession) {
      setModuleToolView("review");
      void handleSendChat(safePrompt);
      return;
    }

    // Default: "draft" or "revise" -> jump to best drafting module and auto-run!
    const draftModId =
      targetInst === "perusahaan"
        ? "corp-kontrak"
        : targetInst === "lawfirm"
          ? "lf-non-litigasi"
          : targetInst === "pemerintahan"
            ? "gov-peraturan"
            : getDefaultModuleForInstitution(targetInst).id;

    setActiveModuleId(draftModId);
    setPreselectedDraftDocId(null);
    setModuleToolView("draft");
    setPendingVoiceDraft({
      id: triggerId,
      prompt: safePrompt,
      transcript: vn.transkrip_asli,
      documentTypeHint: vn.jenis_dokumen_terdeteksi,
      mode: vn.intent === "revise" ? "revise" : "draft",
    });
  };

  const registerSession = useCallback(
    (
      documentName: string,
      sourceType: "upload" | "sample",
      analysis: ContractAnalysisResult,
      rawText: string,
      analyzedAt: string,
      sessionInstitution: InstitutionType,
      sessionDivision: LegalDivision,
      sessionSubMode?: LitigationSubMode,
      fileSizeBytes?: number
    ) => {
      const newSession: ActiveWorkspaceSession = {
        id: createId("SES"),
        documentName,
        sourceType,
        institution: sessionInstitution,
        division: sessionDivision,
        litigationSubMode: sessionSubMode,
        fileSizeBytes,
        analyzedAt,
        analysis,
        rawText,
        decisions: {},
        chatMessages: [],
      };
      setSessions((prev) => {
        const next = [newSession, ...prev].slice(0, 12);
        LegalStorageService.saveWorkspaceSessions(next);
        return next;
      });
      setActiveSessionId(newSession.id);
      LegalStorageService.setActiveSessionId(newSession.id);

      appendAuditLog(
        "DOCUMENT_ANALYZED",
        documentName,
        `${getInstitutionProfile(sessionInstitution).shortLabel} (${sessionDivision}) — Skor risiko ${analysis.overall_risk_score}/100, ${analysis.redline_findings.length} temuan.`
      );
    },
    [appendAuditLog]
  );

  const handleAnalyzeFile = async (file: File) => {
    setLastAnalyzeTarget({ type: "file", file });
    setAnalyzeError(null);
    setAnalyzeRetryable(false);
    setIsAnalyzing(true);
    try {
      const isTxt = file.name.toLowerCase().endsWith(".txt");
      let res: Response;

      if (isTxt && reviewPiiEnabled) {
        const raw = await file.text();
        const terms = reviewCustomPii
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        const masked = anonymizeIndonesianPii(raw, terms).maskedText;
        res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            documentName: file.name,
            textContent: masked,
            institution,
            subContext: activeSubContext.label,
            chiefCounselReview:
              institution === "perusahaan" ? chiefCounselReview : false,
            division: resolvedDivision,
            litigationSubMode:
              institution === "perusahaan" && subContextId === "legal_litigasi"
                ? litigationSubMode
                : undefined,
            playbookRules,
            customCorpus,
          }),
        });
      } else {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("institution", institution);
        formData.append("subContext", activeSubContext.label);
        formData.append(
          "chiefCounselReview",
          String(institution === "perusahaan" && chiefCounselReview)
        );
        formData.append("division", resolvedDivision);
        if (institution === "perusahaan" && subContextId === "legal_litigasi") {
          formData.append("litigationSubMode", litigationSubMode);
        }
        formData.append("playbookRules", JSON.stringify(playbookRules));
        formData.append("customCorpus", JSON.stringify(customCorpus));
        res = await fetch("/api/analyze", { method: "POST", body: formData });
      }

      const data = await res.json();
      if (!res.ok) {
        setAnalyzeError(
          data.error || "Berkas belum dapat diperiksa saat ini. Silakan coba kembali."
        );
        setAnalyzeRetryable(data.retryable !== false);
        return;
      }

      registerSession(
        data.documentName || file.name,
        "upload",
        data.analysis,
        data.rawText || "",
        data.analyzedAt || new Date().toISOString(),
        institution,
        resolvedDivision,
        institution === "perusahaan" && subContextId === "legal_litigasi"
          ? litigationSubMode
          : undefined,
        file.size
      );
    } catch {
      setAnalyzeError(
        "Permintaan belum dapat diselesaikan saat ini. Silakan periksa koneksi Anda dan coba kembali."
      );
      setAnalyzeRetryable(true);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeSample = async (sample: SampleContract) => {
    setLastAnalyzeTarget({ type: "sample", sample });
    setAnalyzeError(null);
    setAnalyzeRetryable(false);
    setIsAnalyzing(true);
    try {
      const terms = reviewCustomPii
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const safeContent = reviewPiiEnabled
        ? anonymizeIndonesianPii(sample.content, terms).maskedText
        : sample.content;

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentName: sample.fileName,
          textContent: safeContent,
          institution,
          subContext: activeSubContext.label,
          chiefCounselReview:
            institution === "perusahaan" ? chiefCounselReview : false,
          division: resolvedDivision,
          litigationSubMode:
            institution === "perusahaan" && subContextId === "legal_litigasi"
              ? litigationSubMode
              : undefined,
          playbookRules,
          customCorpus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAnalyzeError(
          data.error || "Gagal memeriksa berkas contoh. Silakan coba kembali."
        );
        setAnalyzeRetryable(data.retryable !== false);
        return;
      }

      registerSession(
        sample.fileName,
        "sample",
        data.analysis,
        safeContent,
        data.analyzedAt || new Date().toISOString(),
        institution,
        resolvedDivision,
        institution === "perusahaan" && subContextId === "legal_litigasi"
          ? litigationSubMode
          : undefined
      );
    } catch {
      setAnalyzeError("Terjadi gangguan koneksi saat memeriksa berkas contoh.");
      setAnalyzeRetryable(true);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRetryAnalyze = async () => {
    if (!lastAnalyzeTarget || isAnalyzing) return;
    if (lastAnalyzeTarget.type === "file") {
      await handleAnalyzeFile(lastAnalyzeTarget.file);
    } else {
      await handleAnalyzeSample(lastAnalyzeTarget.sample);
    }
  };

  const handleResetWorkspace = () => {
    setActiveSessionId(null);
    LegalStorageService.setActiveSessionId(null);
    setAnalyzeError(null);
    setChatError(null);
  };

  const handleUpdateDecision = (
    findingId: string,
    status: RedlineDecisionStatus,
    finalText: string,
    note?: string
  ) => {
    if (!activeSession) return;
    const finding = activeSession.analysis.redline_findings.find(
      (f) => f.id === findingId
    );
    const updatedAt = new Date().toISOString();

    setSessions((prev) => {
      const next = prev.map((session) =>
        session.id !== activeSession.id
          ? session
          : {
              ...session,
              decisions: {
                ...session.decisions,
                [findingId]: {
                  findingId,
                  status,
                  finalText,
                  updatedAt,
                  note,
                },
              },
            }
      );
      LegalStorageService.saveWorkspaceSessions(next);
      return next;
    });

    const action: AuditActionType =
      status === "approved"
        ? "REDLINE_APPROVED"
        : status === "edited"
          ? "REDLINE_EDITED"
          : "REDLINE_REJECTED";

    appendAuditLog(
      action,
      activeSession.documentName,
      `${finding ? `${finding.pasal_referensi} — ${finding.judul_temuan}` : findingId}`
    );
  };

  const handleSendChat = async (question: string) => {
    if (!activeSession) return;
    setChatError(null);
    setIsSendingChat(true);

    const terms = reviewCustomPii
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const safeQuestion = reviewPiiEnabled
      ? anonymizeIndonesianPii(question, terms).maskedText
      : question;

    const userMsg: ChatMessage = {
      id: createId("MSG"),
      role: "user",
      content: question,
      timestamp: new Date().toISOString(),
    };
    const history = activeSession.chatMessages;

    setSessions((prev) => {
      const next = prev.map((s) =>
        s.id === activeSession.id
          ? { ...s, chatMessages: [...s.chatMessages, userMsg] }
          : s
      );
      LegalStorageService.saveWorkspaceSessions(next);
      return next;
    });

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentName: activeSession.documentName,
          analysis: activeSession.analysis,
          rawText: activeSession.rawText,
          playbookRules,
          customCorpus,
          history,
          question: safeQuestion,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setChatError(data.error || "Gagal memproses pertanyaan.");
        return;
      }

      const assistantMsg: ChatMessage = {
        id: createId("MSG"),
        role: "assistant",
        content: data.reply,
        timestamp: data.timestamp || new Date().toISOString(),
      };

      setSessions((prev) => {
        const next = prev.map((s) =>
          s.id === activeSession.id
            ? { ...s, chatMessages: [...s.chatMessages, assistantMsg] }
            : s
        );
        LegalStorageService.saveWorkspaceSessions(next);
        return next;
      });

      appendAuditLog(
        "QA_CONSULTATION",
        activeSession.documentName,
        question.slice(0, 100)
      );
    } catch {
      setChatError("Terjadi gangguan jaringan saat mengirim pertanyaan.");
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleExportPdf = async () => {
    if (!activeSession) return;
    await exportExecutiveReportPdf(activeSession, auditLogs);
    appendAuditLog(
      "REPORT_EXPORTED",
      activeSession.documentName,
      "Laporan Audit Risiko (.pdf) diunduh."
    );
  };

  const handleExportDocx = async () => {
    if (!activeSession) return;
    await exportRedlineMemoDocx(activeSession);
    appendAuditLog(
      "DOCX_EXPORTED",
      activeSession.documentName,
      "Memo Revisi (.docx) diunduh."
    );
  };

  const handleMemoCreated = (session: LegalMemoSession) => {
    setMemoSessions((prev) => {
      const next = [session, ...prev].slice(0, 15);
      LegalStorageService.saveMemoSessions(next);
      return next;
    });
    setActiveMemoId(session.id);
    LegalStorageService.setActiveMemoId(session.id);
    appendAuditLog(
      "MEMO_GENERATED",
      session.memo.perihal,
      `Divisi ${session.memo.divisi} — Rekomendasi: ${session.memo.rekomendasi_keputusan}.`
    );
  };

  const handleAuditCreated = (session: LegalAuditSession) => {
    setAuditSessions((prev) => {
      const next = [session, ...prev].slice(0, 10);
      LegalStorageService.saveLegalAuditSessions(next);
      return next;
    });
    setActiveAuditId(session.id);
    appendAuditLog(
      "LEGAL_AUDIT_GENERATED",
      session.audit.nama_entitas,
      `LHA selesai — Skor kepatuhan ${session.audit.skor_kepatuhan}/100, ${session.audit.daftar_temuan.length} temuan.`
    );
  };

  const handleUpdateAuditActionStatus = (
    auditId: string,
    actionId: string,
    status: ActionPlanStatus
  ) => {
    setAuditSessions((prev) => {
      const next = prev.map((session) =>
        session.id !== auditId
          ? session
          : {
              ...session,
              audit: {
                ...session.audit,
                rencana_tindak_lanjut: session.audit.rencana_tindak_lanjut.map(
                  (row) => (row.id === actionId ? { ...row, status } : row)
                ),
              },
            }
      );
      LegalStorageService.saveLegalAuditSessions(next);
      return next;
    });
  };

  const handleAddDeadline = (
    item: Omit<LegalDeadlineItem, "id" | "createdAt">
  ) => {
    const created: LegalDeadlineItem = {
      ...item,
      id: createId("DL"),
      createdAt: new Date().toISOString(),
    };
    setDeadlines((prev) => {
      const next = [created, ...prev];
      LegalStorageService.saveDeadlines(next);
      return next;
    });
    appendAuditLog(
      "DEADLINE_UPDATED",
      created.title,
      `Tenggat baru ditambahkan (${created.dueDate}).`
    );
  };

  const handlePushDeadlinesFromAudit = (
    items: Omit<LegalDeadlineItem, "id" | "createdAt">[]
  ) => {
    const created = items.map((item) => ({
      ...item,
      id: createId("DL"),
      createdAt: new Date().toISOString(),
    }));
    setDeadlines((prev) => {
      const next = [...created, ...prev];
      LegalStorageService.saveDeadlines(next);
      return next;
    });
    appendAuditLog(
      "DEADLINE_UPDATED",
      "Kalender Tenggat",
      `${created.length} tenggat rencana tindak lanjut audit dikirim ke Kalender.`
    );
  };

  const handleToggleDeadline = (id: string) => {
    setDeadlines((prev) => {
      const next = prev.map((d) =>
        d.id === id ? { ...d, completed: !d.completed } : d
      );
      LegalStorageService.saveDeadlines(next);
      return next;
    });
  };

  const handleDeleteDeadline = (id: string) => {
    setDeadlines((prev) => {
      const next = prev.filter((d) => d.id !== id);
      LegalStorageService.saveDeadlines(next);
      return next;
    });
  };

  const handleToggleRule = (ruleId: string) => {
    setPlaybookRules((prev) => {
      const next = prev.map((r) =>
        r.id === ruleId ? { ...r, enabled: !r.enabled } : r
      );
      LegalStorageService.savePlaybookRules(next);
      return next;
    });
  };

  const handleAddRule = (rule: Omit<PlaybookRule, "id" | "createdAt">) => {
    const created: PlaybookRule = {
      ...rule,
      id: createId("PB"),
      createdAt: new Date().toISOString(),
    };
    setPlaybookRules((prev) => {
      const next = [created, ...prev];
      LegalStorageService.savePlaybookRules(next);
      return next;
    });
    appendAuditLog(
      "PLAYBOOK_UPDATED",
      "Standar Legal",
      `Menambah "${created.title}".`
    );
  };

  const handleDeleteRule = (ruleId: string) => {
    setPlaybookRules((prev) => {
      const next = prev.filter((r) => r.id !== ruleId);
      LegalStorageService.savePlaybookRules(next);
      return next;
    });
  };

  const handleResetPlaybook = () => {
    setPlaybookRules(DEFAULT_PLAYBOOK_RULES);
    LegalStorageService.savePlaybookRules(DEFAULT_PLAYBOOK_RULES);
  };

  const handleAddCustomCorpus = (entry: StatuteCorpusEntry) => {
    setCustomCorpus((prev) => {
      const next = [entry, ...prev];
      LegalStorageService.saveCustomCorpus(next);
      return next;
    });
    appendAuditLog(
      "CORPUS_UPDATED",
      entry.regulasi,
      `Menambah ${entry.source_id}.`
    );
  };

  const handleAddBulkCustomCorpus = (entries: StatuteCorpusEntry[]) => {
    setCustomCorpus((prev) => {
      const next = [...entries, ...prev];
      LegalStorageService.saveCustomCorpus(next);
      return next;
    });
    appendAuditLog(
      "CORPUS_UPDATED",
      entries[0]?.regulasi || "Pustaka Referensi",
      `Menambahkan ${entries.length} bagian ke Pustaka Hukum.`
    );
  };

  const handleDeleteCustomCorpus = (sourceId: string) => {
    setCustomCorpus((prev) => {
      const next = prev.filter((e) => e.source_id !== sourceId);
      LegalStorageService.saveCustomCorpus(next);
      return next;
    });
  };

  const handleClearHistory = () => {
    LegalStorageService.clearAllLocalData();
    setSessions([]);
    setActiveSessionId(null);
    setMemoSessions([]);
    setActiveMemoId(null);
    setAuditSessions([]);
    setActiveAuditId(null);
    setAuditLogs([]);
  };

  // Step 1: 5-Card Institution Portal (first load or when user clicks "Ganti")
  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F8F7] text-xs text-[#71717A]">
        Memuat ruang kerja LexaNusa...
      </div>
    );
  }

  // Senior-Friendly "Mode Mudah" 3-Step Guided Wizard (Default unless deep-linked into Pro/Institution)
  const hasExplicitProLink = Boolean(
    searchParams.get("inst") ||
      searchParams.get("nav") ||
      searchParams.get("mode") === "pro"
  );
  const isDemoSample = searchParams.get("demo") === "contoh-hasil";

  if (uxMode === "simpel" && (!hasExplicitProLink || isDemoSample)) {
    return (
      <SimpleGuidedWorkspace
        initialDemoSample={isDemoSample}
        onSwitchToPro={() => setUxMode("pro")}
      />
    );
  }

  if (showPortal) {
    const savedInst = LegalStorageService.getSavedInstitutionOrNull();
    return (
      <InstitutionPortal
        currentInstitution={savedInst}
        onSelectInstitution={handleSelectInstitution}
        onVoiceCommand={handleGlobalVoiceCommand}
        onCancelSwitch={savedInst ? () => setShowPortal(false) : undefined}
      />
    );
  }

  // Step 2: Dedicated Dynamic Sidebar Per Institution (248px)
  const renderSidebar = (isMobile = false) => (
    <div className="flex h-full flex-col bg-white">
      {/* Sidebar Header: Brand + Active Institution + Ganti button */}
      <div className="border-b border-[#DCE4EF] px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="transition hover:opacity-85"
            title="Kembali ke Beranda LexaNusa"
          >
            <LexaNusaLogo variant="light" subtitle="Alur Kerja Hukum Indonesia" />
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-md p-1 text-[#64748B] hover:bg-[#F4F7FB] hover:text-[#0B2545]"
              aria-label="Tutup menu"
            >
              <X className="h-5 w-5" strokeWidth={1.75} />
            </button>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
              Instansi Aktif
            </p>
            <p className="text-xs font-semibold text-[#0B2545]">
              {institutionProfile.shortLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setShowPortal(true);
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#BFDBFE] bg-white px-2 py-1 text-[11px] font-medium text-[#1D4ED8] transition hover:border-[#1D4ED8]"
          >
            <ArrowLeftRight className="h-3 w-3" strokeWidth={1.75} />
            Ganti
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            setUxMode("simpel");
          }}
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] font-semibold text-[#0F172A] transition hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
        >
          Kembali ke Mode Mudah (3 Langkah)
        </button>
      </div>

      {/* Group 1: MODUL [NAMA INSTANSI] + Group 2: ALAT BANTU */}
      <nav className="flex-1 space-y-5 overflow-y-auto p-3">
        <div>
          <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
            MODUL {institutionProfile.shortLabel.toUpperCase()}
          </p>
          <div className="space-y-0.5">
            {institutionModules.map((mod) => {
              const active =
                activeNav === "module" && activeModule.id === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => handleSelectModule(mod)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition ${
                    active
                      ? "bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#BFDBFE]"
                      : "text-[#475569] hover:bg-[#F4F7FB] hover:text-[#0B2545]"
                  }`}
                >
                  <FileText className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>{mod.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
            ALAT BANTU
          </p>
          <div className="space-y-0.5">
            <Link
              href="/konsultasi"
              onClick={() => setMobileMenuOpen(false)}
              className="mb-1.5 flex w-full items-center justify-between gap-2 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-left text-[13px] font-semibold text-[#047857] transition hover:bg-[#D1FAE5]"
            >
              <span className="flex items-center gap-2">
                <Scale className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>Konsultasi Advokat</span>
              </span>
              <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#047857]">
                Mitra
              </span>
            </Link>
            {UTILITY_NAV.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveNav(item.id);
                    if (isMobile) setMobileMenuOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition ${
                    active
                      ? "bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#BFDBFE]"
                      : "text-[#475569] hover:bg-[#F4F7FB] hover:text-[#0B2545]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <Link
              href="/klinik"
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-[#475569] transition hover:bg-[#F4F7FB] hover:text-[#0B2545]"
            >
              <MessageSquare className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>Klinik Tanya Jawab Hukum</span>
            </Link>
            <Link
              href="/"
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-[#475569] transition hover:bg-[#F4F7FB] hover:text-[#0B2545]"
            >
              <Home className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>Beranda Portal</span>
            </Link>
          </div>
        </div>
      </nav>

      <div className="border-t border-[#DCE4EF] bg-[#ECFDF5]/60 px-4 py-3 text-[11px] text-[#047857]">
        <p className="font-semibold">Data Pribadi Terlindungi</p>
        <p className="mt-0.5 leading-relaxed text-[#065F46]">
          Penyamaran Otomatis Aktif (UU No. 27/2022 PDP)
        </p>
      </div>
    </div>
  );

  const currentHeaderTitle =
    activeNav === "module"
      ? activeModule.label
      : UTILITY_NAV.find((u) => u.id === activeNav)?.label ?? "LexaNusa";

  return (
    <div className="flex min-h-screen bg-[#F4F7FB] text-[#0B2545]">
      {/* Desktop Sidebar (248px) */}
      <aside className="hidden w-[248px] shrink-0 border-r border-[#DCE4EF] bg-white lg:block">
        <div className="sticky top-0 h-screen">{renderSidebar(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0B2545]/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[248px] border-r border-[#DCE4EF] bg-white">
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Header (Desktop) */}
        <header className="sticky top-0 z-30 hidden items-center justify-between border-b border-[#DCE4EF] bg-white/90 px-8 py-2.5 backdrop-blur-md lg:flex">
          <div className="flex items-center gap-2 text-xs text-[#71717A]">
            <span className="font-semibold text-[#18181B]">
              {institutionProfile.label}
            </span>
            <span>/</span>
            <span className="font-medium text-[#52525B]">
              {currentHeaderTitle}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              className="inline-flex items-center rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-0.5"
              role="group"
              aria-label="Mode tampilan bahasa"
            >
              <button
                type="button"
                onClick={() => setUxMode("simpel")}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                  uxMode === "simpel"
                    ? "bg-[#1D4ED8] text-white"
                    : "text-[#475569] hover:text-[#0B2545]"
                }`}
              >
                Simpel
              </button>
              <button
                type="button"
                onClick={() => setUxMode("pro")}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                  uxMode === "pro"
                    ? "bg-[#1D4ED8] text-white"
                    : "text-[#475569] hover:text-[#0B2545]"
                }`}
              >
                Pro
              </button>
            </div>
            <button
              type="button"
              onClick={() => setVnModalOpen(true)}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#115E59]"
            >
              <Mic className="h-3.5 w-3.5" strokeWidth={1.75} />
              Pesan Suara
            </button>
          </div>
        </header>

        {/* Sticky Top Header (Mobile) */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[#E5E5E3] bg-white px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-[#E5E5E3] p-1.5 text-[#18181B]"
              aria-label="Buka menu"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>
            <div>
              <p className="text-sm font-semibold text-[#18181B]">
                {institutionProfile.shortLabel}
              </p>
              <p className="text-[11px] text-[#71717A]">{currentHeaderTitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setVnModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-md bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-white"
            >
              <Mic className="h-3.5 w-3.5" strokeWidth={1.75} />
              Suara
            </button>
            <button
              type="button"
              onClick={() => setShowPortal(true)}
              className="inline-flex items-center gap-1 rounded-md border border-[#E5E5E3] bg-[#F8F8F7] px-2 py-1.5 text-xs font-medium text-[#18181B]"
            >
              Ganti
            </button>
          </div>
        </header>

        {hasApiKey === false && (
          <div className="border-b border-[#FDE68A] bg-[#FFFBEB] px-4 py-2.5 sm:px-8">
            <div className="mx-auto flex max-w-6xl items-start gap-2 text-xs text-[#92400E]">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
              />
              <p>
                <strong>Pemberitahuan Layanan:</strong> Layanan analisis belum
                aktif saat ini. Silakan hubungi pengelola sistem.
              </p>
            </div>
          </div>
        )}

        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {/* Calm 3-Step Visual Progress Banner in Mode Simpel */}
          {uxMode === "simpel" && (
            <div className="mx-auto mb-5 max-w-6xl rounded-xl border border-[#E5E5E3] bg-white px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#0F172A]">
                  Panduan Mode Simpel:
                </span>
                <div className="flex flex-wrap items-center gap-2 text-[#475569]">
                  <span className="rounded-md bg-[#F8F8F7] px-2.5 py-1 font-medium text-[#0F172A]">
                    1. Masukkan Berkas / Cerita
                  </span>
                  <span>→</span>
                  <span className="rounded-md bg-[#F8F8F7] px-2.5 py-1 font-medium text-[#0F172A]">
                    2. Periksa &amp; Setujui
                  </span>
                  <span>→</span>
                  <span className="rounded-md bg-[#F8F8F7] px-2.5 py-1 font-medium text-[#0F172A]">
                    3. Unduh Hasil Rapi (Word/PDF)
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Active Institution Module Workspace */}
          {activeNav === "module" && (
            <ModuleWorkspace
              institution={institution}
              activeModule={activeModule}
              toolView={moduleToolView}
              onChangeToolView={setModuleToolView}
              subContextId={subContextId}
              subContextLabel={activeSubContext.label}
              chiefCounselReview={chiefCounselReview}
              litigationSubMode={litigationSubMode}
              onChangeSubContext={setSubContextId}
              onToggleChiefCounsel={setChiefCounselReview}
              onChangeLitigationSubMode={setLitigationSubMode}
              moduleDocRecords={moduleDocRecords}
              onUpdateModuleDocRecord={handleUpdateModuleDocRecord}
              onAddDeadlineFromDoc={handleAddDeadline}
              activeSession={activeSession}
              playbookRules={playbookRules}
              customCorpus={customCorpus}
              reviewPiiEnabled={reviewPiiEnabled}
              onToggleReviewPii={setReviewPiiEnabled}
              reviewCustomPii={reviewCustomPii}
              onChangeReviewCustomPii={setReviewCustomPii}
              isAnalyzing={isAnalyzing}
              analyzeError={analyzeError}
              analyzeRetryable={analyzeRetryable && Boolean(lastAnalyzeTarget)}
              onRetryAnalyze={handleRetryAnalyze}
              isSendingChat={isSendingChat}
              chatError={chatError}
              onClearAnalyzeError={() => {
                setAnalyzeError(null);
                setAnalyzeRetryable(false);
              }}
              onAnalyzeFile={handleAnalyzeFile}
              onAnalyzeSample={handleAnalyzeSample}
              onResetWorkspace={handleResetWorkspace}
              onUpdateDecision={handleUpdateDecision}
              onSendChat={handleSendChat}
              onExportPdf={handleExportPdf}
              onExportDocx={handleExportDocx}
              preselectedDraftDocId={preselectedDraftDocId}
              onSelectDraftDoc={setPreselectedDraftDocId}
              pendingVoiceDraft={pendingVoiceDraft}
              onConsumeVoiceDraft={() => setPendingVoiceDraft(null)}
              onDraftGenerated={(docName, category) =>
                appendAuditLog(
                  "CONTRACT_DRAFTED",
                  docName,
                  `Naskah ${category} (${institutionProfile.shortLabel}) disusun.`
                )
              }
              onDraftRevised={(docName, instruction) =>
                appendAuditLog(
                  "REDLINE_EDITED",
                  docName,
                  `Revisi cepat diterapkan: "${instruction.slice(0, 100)}"`
                )
              }
              onDraftExportLogged={(format, title) =>
                appendAuditLog(
                  format === "DOCX" ? "DOCX_EXPORTED" : "REPORT_EXPORTED",
                  title,
                  `Berkas diunduh (.${format.toLowerCase()}).`
                )
              }
              activeMemo={activeMemo}
              pendingVoiceMemo={pendingVoiceMemo}
              onConsumeVoiceMemo={() => setPendingVoiceMemo(null)}
              onMemoCreated={handleMemoCreated}
              onMemoExportLogged={(format, perihal) =>
                appendAuditLog(
                  format === "DOCX" ? "DOCX_EXPORTED" : "REPORT_EXPORTED",
                  perihal,
                  `Legal Memorandum diunduh (.${format.toLowerCase()}).`
                )
              }
              activeAudit={activeAudit}
              onAuditCreated={handleAuditCreated}
              onUpdateAuditActionStatus={handleUpdateAuditActionStatus}
              onPushDeadlinesToCalendar={handlePushDeadlinesFromAudit}
              pendingVoiceLbh={pendingVoiceLbh}
              onConsumeVoiceLbh={() => setPendingVoiceLbh(null)}
              onLbhCaseProcessed={(title) =>
                appendAuditLog(
                  "LBH_CASE_PROCESSED",
                  title,
                  "Ringkasan kronologi dan daftar periksa berkas LBH disusun."
                )
              }
              onMeetingDocGenerated={(title, outputType) =>
                appendAuditLog(
                  "MEETING_DOC_GENERATED",
                  title,
                  `Dokumen hasil rekaman rapat/suara (${outputType}) disusun pada modul ${activeModule.label}.`
                )
              }
              onCompareCompleted={(shift, count) =>
                appendAuditLog(
                  "DOCUMENT_COMPARED",
                  `Perbandingan Dokumen (${activeModule.label})`,
                  `${count} poin perbandingan terdeteksi — Penilaian: ${shift}.`
                )
              }
              onSendCompareToMemo={(briefText, title) => {
                setPendingVoiceMemo({
                  id: Date.now(),
                  prompt: `${title}\n\n${briefText}`,
                  transcript: `Ringkasan dari Perbandingan Dokumen: ${title}`,
                });
                setModuleToolView("legal_memo");
              }}
              onCompletenessChecked={(matter, score) =>
                appendAuditLog(
                  "COMPLETENESS_CHECKED",
                  matter,
                  `Skor kesiapan berkas: ${score}/100.`
                )
              }
              onInspectCitation={setInspectedCitation}
            />
          )}

          {/* Utility 0: Tim, Agenda & Invoice */}
          {activeNav === "practice_ops" && (
            <PracticeOpsPanel institution={institution} />
          )}

          {/* Utility 1: Kalender Tenggat */}
          {activeNav === "calendar" && (
            <DeadlineCalendar
              institution={institution}
              deadlines={deadlines}
              onAddDeadline={handleAddDeadline}
              onToggleComplete={handleToggleDeadline}
              onDeleteDeadline={handleDeleteDeadline}
            />
          )}

          {/* Utility 2: Pustaka & Standar */}
          {activeNav === "library" && (
            <div className="mx-auto max-w-5xl">
              <PlaybookManager
                playbookRules={playbookRules}
                customCorpus={customCorpus}
                onToggleRule={handleToggleRule}
                onAddRule={handleAddRule}
                onDeleteRule={handleDeleteRule}
                onResetDefaults={handleResetPlaybook}
                onAddCustomCorpus={handleAddCustomCorpus}
                onAddBulkCustomCorpus={handleAddBulkCustomCorpus}
                onDeleteCustomCorpus={handleDeleteCustomCorpus}
                onInspectCitation={setInspectedCitation}
                onUseClauseInDraft={(clauseText, clauseTitle) => {
                  setActiveNav("module");
                  setModuleToolView("draft");
                  setPendingVoiceDraft({
                    id: Date.now(),
                    prompt: `Susun draf dokumen dengan memasukkan klausul "${clauseTitle}" berikut:\n\n${clauseText}`,
                    transcript: `Klausul dari Bank Klausul: ${clauseTitle}`,
                    mode: "draft",
                  });
                }}
              />
            </div>
          )}

          {/* Utility 3: Riwayat & Audit */}
          {activeNav === "history" && (
            <div className="mx-auto max-w-5xl">
              <HistoryAuditView
                sessions={sessions}
                memoSessions={memoSessions}
                auditLogs={auditLogs}
                onReopenSession={(id) => {
                  setActiveSessionId(id);
                  LegalStorageService.setActiveSessionId(id);
                  setActiveNav("module");
                  setModuleToolView("review");
                }}
                onReopenMemo={(id) => {
                  setActiveMemoId(id);
                  LegalStorageService.setActiveMemoId(id);
                  setActiveNav("module");
                  setModuleToolView("legal_memo");
                }}
                onClearHistory={handleClearHistory}
              />
            </div>
          )}
        </main>

        {/* Compliance & Professional Boundary Footer */}
        <footer className="border-t border-[#E5E5E3] px-4 py-4 sm:px-8">
          <div className="mx-auto max-w-6xl text-[11px] leading-relaxed text-[#71717A]">
            {LEGAL_DISCLAIMER_ID}
          </div>
        </footer>
      </div>

      {/* Global Perintah VN Modal */}
      {vnModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#18181B]/30"
            onClick={() => setVnModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-xl border border-[#E5E5E3] bg-white p-6 shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#18181B]">
                  Pesan Suara (Rekam / Unggah Rekaman)
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                  Rekam instruksi secara langsung atau unggah berkas rekaman
                  suara. LexaNusa akan menyalin ucapan, menyamarkan data
                  pribadi, lalu langsung menyusun draf, memo, atau kronologi
                  sesuai kebutuhan Anda.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVnModalOpen(false)}
                className="rounded p-1 text-[#71717A] hover:bg-[#F8F8F7] hover:text-[#18181B]"
                aria-label="Tutup modal perintah suara"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="mt-4 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3 text-xs text-[#52525B]">
              Contoh ucapan: &ldquo;Buatkan perjanjian kerja sama bagi hasil
              Pihak 1 sebesar 70% dan Pihak 2 sebesar 30% jangka waktu 2 tahun
              sengketa di PN Surabaya.&rdquo;
            </div>

            <div className="mt-4">
              <VoiceNoteTrigger
                institution={institution}
                mode="auto"
                label="Mulai Rekam Suara"
                onResult={handleGlobalVoiceCommand}
              />
            </div>
          </div>
        </div>
      )}

      {/* Global Citation Inspector Slide-Over Drawer */}
      <CitationInspectorDrawer
        citation={inspectedCitation}
        customCorpus={customCorpus}
        onClose={() => setInspectedCitation(null)}
        onLiveVerified={(regulasi) =>
          appendAuditLog(
            "CITATION_VERIFIED",
            regulasi,
            "Verifikasi live keberlakuan pasal melalui portal JDIH selesai."
          )
        }
      />
    </div>
  );
}
