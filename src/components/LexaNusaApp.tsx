"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  ClipboardCheck,
  FileSearch,
  HeartHandshake,
  Menu,
  Mic,
  PenLine,
  Scale,
  X,
} from "lucide-react";
import { CitationInspectorDrawer } from "@/components/CitationInspectorDrawer";
import { CompletenessWorkspace } from "@/components/CompletenessWorkspace";
import { ContractComparator } from "@/components/ContractComparator";
import { DeadlineCalendar } from "@/components/DeadlineCalendar";
import { DraftingStudio } from "@/components/DraftingStudio";
import { HistoryAuditView } from "@/components/HistoryAuditView";
import { LbhIntakeStudio } from "@/components/LbhIntakeStudio";
import { LegalAuditStudio } from "@/components/LegalAuditStudio";
import { LegalMemoStudio } from "@/components/LegalMemoStudio";
import { PiiAnonymizerBar } from "@/components/PiiAnonymizerBar";
import { PlaybookManager } from "@/components/PlaybookManager";
import { ReviewWorkspace } from "@/components/ReviewWorkspace";
import { VoiceNoteTrigger } from "@/components/VoiceNoteTrigger";
import { anonymizeIndonesianPii } from "@/lib/anonymizer";
import {
  INSTITUTION_PROFILES,
  getInstitutionProfile,
} from "@/lib/document-catalog";
import {
  getDefaultSubContext,
  getSubContextOption,
} from "@/lib/institution-context";
import {
  exportExecutiveReportPdf,
  exportRedlineMemoDocx,
} from "@/lib/exporters";
import { LEGAL_DISCLAIMER_ID } from "@/lib/legal-prompts";
import {
  DEFAULT_PLAYBOOK_RULES,
  type SampleContract,
} from "@/lib/sample-contracts";
import { LegalStorageService, getDefaultDeadlines } from "@/lib/storage";
import type {
  ActionPlanStatus,
  ActiveNavView,
  ActiveWorkspaceSession,
  AuditActionType,
  AuditLogEntry,
  ChatMessage,
  ContractAnalysisResult,
  InstitutionType,
  LegalAuditSession,
  LegalDeadlineItem,
  LegalDivision,
  LegalMemoSession,
  LitigationSubMode,
  PlaybookRule,
  RedlineDecisionStatus,
  StatuteCorpusEntry,
  VerifiedCitation,
  VoiceCommandResult,
} from "@/types/legal";

const WORKFLOW_NAV: {
  id: ActiveNavView;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: "completeness", label: "Kelengkapan Berkas", icon: ClipboardCheck },
  { id: "review", label: "Periksa & Bandingkan", icon: FileSearch },
  { id: "drafting", label: "Studio Draf", icon: PenLine },
  { id: "memo_audit", label: "Memo & Audit", icon: Briefcase },
  { id: "lbh", label: "Mode LBH", icon: HeartHandshake },
  { id: "calendar", label: "Kalender Tenggat", icon: Calendar },
];

const REFERENCE_NAV: {
  id: ActiveNavView;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [{ id: "library_history", label: "Pustaka & Riwayat", icon: BookOpen }];

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function LexaNusaApp() {
  const [activeView, setActiveView] = useState<ActiveNavView>("review");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sub-tabs for combined workspaces
  const [reviewSubMode, setReviewSubMode] = useState<"single" | "compare">(
    "single"
  );
  const [memoAuditTab, setMemoAuditTab] = useState<"memo" | "audit">("memo");
  const [libraryHistoryTab, setLibraryHistoryTab] = useState<
    "library" | "history"
  >("library");

  // Institution & Sub-Context Hierarchy
  const [institution, setInstitution] = useState<InstitutionType>("perusahaan");
  const [subContextId, setSubContextId] = useState<string>(
    getDefaultSubContext("perusahaan")
  );
  const [chiefCounselReview, setChiefCounselReview] = useState<boolean>(false);
  const [litigationSubMode, setLitigationSubMode] =
    useState<LitigationSubMode>("Perdata");

  // Global Voice Note Command Modal & Pending Auto-Executions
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

  // PII Anonymizer state for Single Document Review
  const [reviewPiiEnabled, setReviewPiiEnabled] = useState(true);
  const [reviewCustomPii, setReviewCustomPii] = useState("");

  // Deep-link preselected doc from Completeness -> Studio Draf
  const [preselectedDraftDocId, setPreselectedDraftDocId] = useState<
    string | null
  >(null);

  // Persisted Data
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

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [analyzeRetryable, setAnalyzeRetryable] = useState(false);
  const [lastAnalyzeTarget, setLastAnalyzeTarget] = useState<
    { type: "file"; file: File } | { type: "sample"; sample: SampleContract } | null
  >(null);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);

  useEffect(() => {
    const savedInstitution = LegalStorageService.getInstitution();
    const savedRules = LegalStorageService.getPlaybookRules();
    const savedCorpus = LegalStorageService.getCustomCorpus();
    const savedSessions = LegalStorageService.getWorkspaceSessions();
    const savedMemos = LegalStorageService.getMemoSessions();
    const savedAudits = LegalStorageService.getLegalAuditSessions();
    const savedDeadlines = LegalStorageService.getDeadlines();
    const savedLogs = LegalStorageService.getAuditLogs();
    const savedActiveId = LegalStorageService.getActiveSessionId();
    const savedActiveMemoId = LegalStorageService.getActiveMemoId();

    setInstitution(savedInstitution);
    setSubContextId(getDefaultSubContext(savedInstitution));
    setChiefCounselReview(false);
    setPlaybookRules(savedRules);
    setCustomCorpus(savedCorpus);
    setSessions(savedSessions);
    setMemoSessions(savedMemos);
    setAuditSessions(savedAudits);
    setDeadlines(savedDeadlines);
    setAuditLogs(savedLogs);

    if (
      savedActiveId &&
      savedSessions.some((session) => session.id === savedActiveId)
    ) {
      setActiveSessionId(savedActiveId);
    }
    if (
      savedActiveMemoId &&
      savedMemos.some((m) => m.id === savedActiveMemoId)
    ) {
      setActiveMemoId(savedActiveMemoId);
    } else if (savedMemos.length > 0) {
      setActiveMemoId(savedMemos[0].id);
    }
    if (savedAudits.length > 0) {
      setActiveAuditId(savedAudits[0].id);
    }

    fetch("/api/health")
      .then((res) => res.json())
      .then((data) => setHasApiKey(Boolean(data.hasApiKey)))
      .catch(() => setHasApiKey(true));
  }, []);

  const handleInstitutionChange = (nextInst: InstitutionType) => {
    setInstitution(nextInst);
    LegalStorageService.saveInstitution(nextInst);
    setSubContextId(getDefaultSubContext(nextInst));
    if (nextInst !== "perusahaan") {
      setChiefCounselReview(false);
    }
  };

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
    return getInstitutionProfile(institution).defaultDivision;
  }, [institution, subContextId]);

  const handleGlobalVoiceCommand = (vn: VoiceCommandResult) => {
    const safePrompt = anonymizeIndonesianPii(vn.instruksi_rapi).maskedText;
    const triggerId = Date.now();
    setVnModalOpen(false);

    if (vn.intent === "memo") {
      setMemoAuditTab("memo");
      setActiveView("memo_audit");
      setPendingVoiceMemo({
        id: triggerId,
        prompt: safePrompt,
        transcript: vn.transkrip_asli,
      });
      return;
    }

    if (vn.intent === "lbh") {
      setActiveView("lbh");
      setPendingVoiceLbh({
        id: triggerId,
        prompt: safePrompt,
        transcript: vn.transkrip_asli,
      });
      return;
    }

    if (vn.intent === "chat" && activeSession) {
      setReviewSubMode("single");
      setActiveView("review");
      void handleSendChat(safePrompt);
      return;
    }

    // Default: "draft" or "revise" -> Studio Draf auto-execution
    setActiveView("drafting");
    setPendingVoiceDraft({
      id: triggerId,
      prompt: safePrompt,
      transcript: vn.transkrip_asli,
      documentTypeHint: vn.jenis_dokumen_terdeteksi,
      mode: vn.intent === "revise" ? "revise" : "draft",
    });
  };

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
          data.error || "Gagal memeriksa berkas. Silakan coba kembali."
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
        "Terjadi gangguan koneksi saat mengirim berkas ke server."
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

  // Memo & Legal Audit Handlers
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

  // Deadline Calendar Handlers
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
      `${created.length} tenggat Action Plan Audit dikirim ke Kalender.`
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

  // Playbook & Corpus Handlers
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
    appendAuditLog("PLAYBOOK_UPDATED", "Standar Legal", `Menambah "${created.title}".`);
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
    appendAuditLog("CORPUS_UPDATED", entry.regulasi, `Menambah ${entry.source_id}.`);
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
      `Mengindeks ${entries.length} bagian ke Pustaka RAG.`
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

  const allNavItems = [...WORKFLOW_NAV, ...REFERENCE_NAV];

  const renderSidebar = (isMobile = false) => (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-[#E5E5E3] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#111827] text-white">
            <Scale className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-[#18181B]">
              LexaNusa
            </p>
            <p className="text-[11px] text-[#71717A]">
              Alur Kerja Hukum Indonesia
            </p>
          </div>
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-md p-1 text-[#71717A] hover:bg-[#F8F8F7] hover:text-[#18181B]"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        )}
      </div>

      {/* Profil Instansi Switcher */}
      <div className="border-b border-[#E5E5E3] px-3 py-3">
        <label
          htmlFor={isMobile ? "inst-select-mobile" : "inst-select-desktop"}
          className="mb-1.5 flex items-center gap-1.5 px-1 text-[11px] font-medium text-[#71717A]"
        >
          <Building2 className="h-3 w-3" strokeWidth={1.75} />
          Profil Instansi
        </label>
        <select
          id={isMobile ? "inst-select-mobile" : "inst-select-desktop"}
          value={institution}
          onChange={(e) =>
            handleInstitutionChange(e.target.value as InstitutionType)
          }
          className="w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-2.5 py-2 text-xs font-medium text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none"
        >
          {INSTITUTION_PROFILES.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      {/* 2 Clean Sidebar Groups */}
      <nav className="flex-1 space-y-5 overflow-y-auto p-3">
        <div>
          <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
            Alur Kerja
          </p>
          <div className="space-y-0.5">
            {WORKFLOW_NAV.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveView(item.id);
                    if (isMobile) setMobileMenuOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition ${
                    active
                      ? "bg-[#111827] text-white"
                      : "text-[#52525B] hover:bg-[#F8F8F7] hover:text-[#18181B]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
            Referensi &amp; Log
          </p>
          <div className="space-y-0.5">
            {REFERENCE_NAV.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveView(item.id);
                    if (isMobile) setMobileMenuOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition ${
                    active
                      ? "bg-[#111827] text-white"
                      : "text-[#52525B] hover:bg-[#F8F8F7] hover:text-[#18181B]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      <div className="border-t border-[#E5E5E3] px-5 py-3.5 text-[11px] text-[#71717A]">
        <p className="font-medium text-[#52525B]">Dari Berkas ke Laporan</p>
        <p className="mt-0.5 leading-relaxed">
          UU 27/2022 &amp; PP 33/2026 PII Anonymizer Aktif
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F8F7] text-[#18181B]">
      {/* Desktop Slim Sidebar (236px) */}
      <aside className="hidden w-[236px] shrink-0 border-r border-[#E5E5E3] bg-white lg:block">
        <div className="sticky top-0 h-screen">{renderSidebar(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#18181B]/30"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[236px] border-r border-[#E5E5E3] bg-white">
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Desktop Slim Top Bar with Global Perintah VN */}
        <div className="hidden items-center justify-between border-b border-[#E5E5E3] bg-white px-8 py-2.5 lg:flex">
          <p className="text-xs text-[#71717A]">
            <span className="font-medium text-[#18181B]">
              {getInstitutionProfile(institution).label}
            </span>{" "}
            — {activeSubContext.label}
            {institution === "perusahaan" && chiefCounselReview
              ? " (Supervisi Chief Legal Counsel)"
              : ""}
          </p>
          <button
            type="button"
            onClick={() => setVnModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#1F2937]"
          >
            <Mic className="h-3.5 w-3.5" strokeWidth={1.75} />
            Perintah VN
          </button>
        </div>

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
              <p className="text-sm font-semibold text-[#18181B]">LexaNusa</p>
              <p className="text-[10px] text-[#71717A]">
                {allNavItems.find((n) => n.id === activeView)?.label}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setVnModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-md bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-white"
            >
              <Mic className="h-3.5 w-3.5" strokeWidth={1.75} />
              VN
            </button>
            <select
              aria-label="Pilih Profil Instansi"
              value={institution}
              onChange={(e) =>
                handleInstitutionChange(e.target.value as InstitutionType)
              }
              className="rounded-md border border-[#E5E5E3] bg-[#F8F8F7] px-2 py-1 text-xs font-medium text-[#18181B]"
            >
              {INSTITUTION_PROFILES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.shortLabel}
                </option>
              ))}
            </select>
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
                <strong>Konfigurasi diperlukan:</strong> Tambahkan{" "}
                <code className="font-mono">GEMINI_API_KEY</code> pada{" "}
                <code className="font-mono">.env.local</code> atau Environment
                Variables Vercel agar seluruh fitur AI dapat berjalan.
              </p>
            </div>
          </div>
        )}

        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {/* 1. KELENGKAPAN BERKAS */}
          {activeView === "completeness" && (
            <CompletenessWorkspace
              institution={institution}
              customCorpus={customCorpus}
              onDraftDocument={(docId) => {
                setPreselectedDraftDocId(docId);
                setActiveView("drafting");
              }}
              onGoToReview={() => {
                setReviewSubMode("single");
                setActiveView("review");
              }}
              onInspectCitation={setInspectedCitation}
              onCompletenessChecked={(matter, score) =>
                appendAuditLog(
                  "COMPLETENESS_CHECKED",
                  matter,
                  `Skor kesiapan berkas: ${score}/100.`
                )
              }
            />
          )}

          {/* 2. PERIKSA & BANDINGKAN */}
          {activeView === "review" && (
            <div className="mx-auto max-w-5xl space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-lg border border-[#E5E5E3] bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setReviewSubMode("single")}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
                      reviewSubMode === "single"
                        ? "bg-[#111827] text-white"
                        : "text-[#52525B] hover:text-[#18181B]"
                    }`}
                  >
                    Periksa Satu Berkas
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewSubMode("compare")}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
                      reviewSubMode === "compare"
                        ? "bg-[#111827] text-white"
                        : "text-[#52525B] hover:text-[#18181B]"
                    }`}
                  >
                    Bandingkan 2 Versi Kontrak
                  </button>
                </div>
              </div>

              {reviewSubMode === "single" ? (
                <div className="space-y-4">
                  {!activeSession && (
                    <PiiAnonymizerBar
                      enabled={reviewPiiEnabled}
                      onToggle={setReviewPiiEnabled}
                      customTermsRaw={reviewCustomPii}
                      onChangeCustomTerms={setReviewCustomPii}
                      sampleTextForPreview=""
                    />
                  )}
                  <ReviewWorkspace
                    institution={institution}
                    activeSession={activeSession}
                    playbookRules={playbookRules}
                    subContextId={subContextId}
                    chiefCounselReview={chiefCounselReview}
                    litigationSubMode={litigationSubMode}
                    onChangeSubContext={setSubContextId}
                    onToggleChiefCounsel={setChiefCounselReview}
                    onChangeLitigationSubMode={setLitigationSubMode}
                    isAnalyzing={isAnalyzing}
                    errorMessage={analyzeError}
                    errorRetryable={analyzeRetryable && Boolean(lastAnalyzeTarget)}
                    onRetryAnalyze={handleRetryAnalyze}
                    isSendingChat={isSendingChat}
                    chatError={chatError}
                    onClearError={() => {
                      setAnalyzeError(null);
                      setAnalyzeRetryable(false);
                    }}
                    onAnalyzeFile={handleAnalyzeFile}
                    onAnalyzeSample={handleAnalyzeSample}
                    onResetWorkspace={handleResetWorkspace}
                    onUpdateDecision={handleUpdateDecision}
                    onInspectCitation={setInspectedCitation}
                    onSendChat={handleSendChat}
                    onExportPdf={handleExportPdf}
                    onExportDocx={handleExportDocx}
                  />
                </div>
              ) : (
                <ContractComparator
                  playbookRules={playbookRules}
                  customCorpus={customCorpus}
                  onInspectCitation={setInspectedCitation}
                  onCompareCompleted={(shift, count) =>
                    appendAuditLog(
                      "DOCUMENT_COMPARED",
                      "Perbandingan V1 vs V2",
                      `${count} perubahan terdeteksi — Pergeseran risiko: ${shift}.`
                    )
                  }
                />
              )}
            </div>
          )}

          {/* 3. STUDIO DRAF */}
          {activeView === "drafting" && (
            <DraftingStudio
              institution={institution}
              subContextLabel={activeSubContext.label}
              chiefCounselReview={
                institution === "perusahaan" ? chiefCounselReview : false
              }
              playbookRules={playbookRules}
              customCorpus={customCorpus}
              preselectedDocId={preselectedDraftDocId}
              pendingVoiceDraft={pendingVoiceDraft}
              onConsumeVoiceDraft={() => setPendingVoiceDraft(null)}
              onClearPreselected={() => setPreselectedDraftDocId(null)}
              onGoToCompleteness={() => setActiveView("completeness")}
              onDraftGenerated={(docName, category) =>
                appendAuditLog(
                  "CONTRACT_DRAFTED",
                  docName,
                  `Naskah ${category} (${getInstitutionProfile(institution).shortLabel}) disusun.`
                )
              }
              onDraftRevised={(docName, instruction) =>
                appendAuditLog(
                  "REDLINE_EDITED",
                  docName,
                  `Revisi cepat diterapkan: "${instruction.slice(0, 100)}"`
                )
              }
              onExportLogged={(format, title) =>
                appendAuditLog(
                  format === "DOCX" ? "DOCX_EXPORTED" : "REPORT_EXPORTED",
                  title,
                  `Berkas diunduh (.${format.toLowerCase()}).`
                )
              }
            />
          )}

          {/* 4. MEMO & AUDIT */}
          {activeView === "memo_audit" && (
            <div className="mx-auto max-w-6xl space-y-5">
              <div className="inline-flex rounded-lg border border-[#E5E5E3] bg-white p-1">
                <button
                  type="button"
                  onClick={() => setMemoAuditTab("memo")}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
                    memoAuditTab === "memo"
                      ? "bg-[#111827] text-white"
                      : "text-[#52525B] hover:text-[#18181B]"
                  }`}
                >
                  Legal Memo &amp; 4 Perspektif
                </button>
                <button
                  type="button"
                  onClick={() => setMemoAuditTab("audit")}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
                    memoAuditTab === "audit"
                      ? "bg-[#111827] text-white"
                      : "text-[#52525B] hover:text-[#18181B]"
                  }`}
                >
                  Mode Audit Hukum (LHA)
                </button>
              </div>

              {memoAuditTab === "memo" ? (
                <LegalMemoStudio
                  institution={institution}
                  activeMemo={activeMemo}
                  playbookRules={playbookRules}
                  customCorpus={customCorpus}
                  pendingVoiceMemo={pendingVoiceMemo}
                  onConsumeVoiceMemo={() => setPendingVoiceMemo(null)}
                  onMemoCreated={handleMemoCreated}
                  onInspectCitation={setInspectedCitation}
                  onExportLogged={(format, perihal) =>
                    appendAuditLog(
                      format === "DOCX" ? "DOCX_EXPORTED" : "REPORT_EXPORTED",
                      perihal,
                      `Legal Memorandum diunduh (.${format.toLowerCase()}).`
                    )
                  }
                />
              ) : (
                <LegalAuditStudio
                  activeAudit={activeAudit}
                  customCorpus={customCorpus}
                  onAuditCreated={handleAuditCreated}
                  onUpdateActionStatus={handleUpdateAuditActionStatus}
                  onPushDeadlinesToCalendar={handlePushDeadlinesFromAudit}
                  onInspectCitation={setInspectedCitation}
                />
              )}
            </div>
          )}

          {/* 5. MODE LBH */}
          {activeView === "lbh" && (
            <LbhIntakeStudio
              customCorpus={customCorpus}
              pendingVoiceLbh={pendingVoiceLbh}
              onConsumeVoiceLbh={() => setPendingVoiceLbh(null)}
              onInspectCitation={setInspectedCitation}
              onCaseProcessed={(title) =>
                appendAuditLog(
                  "LBH_CASE_PROCESSED",
                  title,
                  "Ringkasan kronologi dan checklist berkas LBH disusun."
                )
              }
            />
          )}

          {/* 6. KALENDER TENGGAT */}
          {activeView === "calendar" && (
            <DeadlineCalendar
              institution={institution}
              deadlines={deadlines}
              onAddDeadline={handleAddDeadline}
              onToggleComplete={handleToggleDeadline}
              onDeleteDeadline={handleDeleteDeadline}
            />
          )}

          {/* 7. PUSTAKA & RIWAYAT */}
          {activeView === "library_history" && (
            <div className="mx-auto max-w-5xl space-y-5">
              <div className="inline-flex rounded-lg border border-[#E5E5E3] bg-white p-1">
                <button
                  type="button"
                  onClick={() => setLibraryHistoryTab("library")}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
                    libraryHistoryTab === "library"
                      ? "bg-[#111827] text-white"
                      : "text-[#52525B] hover:text-[#18181B]"
                  }`}
                >
                  Pustaka UU &amp; Standar Perusahaan
                </button>
                <button
                  type="button"
                  onClick={() => setLibraryHistoryTab("history")}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
                    libraryHistoryTab === "history"
                      ? "bg-[#111827] text-white"
                      : "text-[#52525B] hover:text-[#18181B]"
                  }`}
                >
                  Riwayat &amp; Log Audit ({auditLogs.length})
                </button>
              </div>

              {libraryHistoryTab === "library" ? (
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
                />
              ) : (
                <HistoryAuditView
                  sessions={sessions}
                  memoSessions={memoSessions}
                  auditLogs={auditLogs}
                  onReopenSession={(id) => {
                    setActiveSessionId(id);
                    LegalStorageService.setActiveSessionId(id);
                    setReviewSubMode("single");
                    setActiveView("review");
                  }}
                  onReopenMemo={(id) => {
                    setActiveMemoId(id);
                    LegalStorageService.setActiveMemoId(id);
                    setMemoAuditTab("memo");
                    setActiveView("memo_audit");
                  }}
                  onClearHistory={handleClearHistory}
                />
              )}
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
                  Perintah Suara (Voice Note)
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                  Rekam perintah langsung atau unggah VN WhatsApp. LexaNusa akan
                  mentranskripsi, menyamarkan PII, lalu langsung mengeksekusi
                  draf, memo, atau kronologi LBH tanpa perlu mengetik.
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
                label="Mulai Rekam VN"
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
