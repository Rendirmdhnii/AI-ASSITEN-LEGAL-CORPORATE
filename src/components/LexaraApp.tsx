"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Briefcase,
  Building2,
  Clock,
  FileText,
  Menu,
  PenLine,
  Scale,
  X,
} from "lucide-react";
import { CitationInspectorDrawer } from "@/components/CitationInspectorDrawer";
import { DraftingStudio } from "@/components/DraftingStudio";
import { HistoryAuditView } from "@/components/HistoryAuditView";
import { LegalMemoStudio } from "@/components/LegalMemoStudio";
import { PlaybookManager } from "@/components/PlaybookManager";
import { ReviewWorkspace } from "@/components/ReviewWorkspace";
import {
  INSTITUTION_PROFILES,
  getInstitutionProfile,
} from "@/lib/document-catalog";
import {
  exportExecutiveReportPdf,
  exportRedlineMemoDocx,
} from "@/lib/exporters";
import { LEGAL_DISCLAIMER_ID } from "@/lib/legal-prompts";
import {
  DEFAULT_PLAYBOOK_RULES,
  type SampleContract,
} from "@/lib/sample-contracts";
import { LegalStorageService } from "@/lib/storage";
import type {
  ActiveNavView,
  ActiveWorkspaceSession,
  AuditActionType,
  AuditLogEntry,
  ChatMessage,
  ContractAnalysisResult,
  InstitutionType,
  LegalDivision,
  LegalMemoSession,
  LitigationSubMode,
  PlaybookRule,
  RedlineDecisionStatus,
  StatuteCorpusEntry,
  VerifiedCitation,
} from "@/types/legal";

const NAV_ITEMS: {
  id: ActiveNavView;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: "review", label: "Periksa Berkas", icon: FileText },
  { id: "drafting", label: "Studio Berkas", icon: PenLine },
  { id: "memo", label: "Legal Memo & Mitigasi", icon: Briefcase },
  { id: "playbook", label: "Pustaka & Standar", icon: BookOpen },
  { id: "history", label: "Riwayat & Audit", icon: Clock },
];

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function LexaraApp() {
  const [activeView, setActiveView] = useState<ActiveNavView>("review");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [institution, setInstitution] = useState<InstitutionType>("perusahaan");
  const [division, setDivision] = useState<LegalDivision>("Legal Corporate");
  const [litigationSubMode, setLitigationSubMode] =
    useState<LitigationSubMode>("Perdata");

  const [playbookRules, setPlaybookRules] = useState<PlaybookRule[]>(
    DEFAULT_PLAYBOOK_RULES
  );
  const [customCorpus, setCustomCorpus] = useState<StatuteCorpusEntry[]>([]);
  const [sessions, setSessions] = useState<ActiveWorkspaceSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [memoSessions, setMemoSessions] = useState<LegalMemoSession[]>([]);
  const [activeMemoId, setActiveMemoId] = useState<string | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [inspectedCitation, setInspectedCitation] =
    useState<VerifiedCitation | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);

  useEffect(() => {
    const savedInstitution = LegalStorageService.getInstitution();
    const savedRules = LegalStorageService.getPlaybookRules();
    const savedCorpus = LegalStorageService.getCustomCorpus();
    const savedSessions = LegalStorageService.getWorkspaceSessions();
    const savedMemos = LegalStorageService.getMemoSessions();
    const savedLogs = LegalStorageService.getAuditLogs();
    const savedActiveId = LegalStorageService.getActiveSessionId();
    const savedActiveMemoId = LegalStorageService.getActiveMemoId();

    setInstitution(savedInstitution);
    setDivision(getInstitutionProfile(savedInstitution).defaultDivision);
    setPlaybookRules(savedRules);
    setCustomCorpus(savedCorpus);
    setSessions(savedSessions);
    setMemoSessions(savedMemos);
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

    fetch("/api/health")
      .then((res) => res.json())
      .then((data) => setHasApiKey(Boolean(data.hasApiKey)))
      .catch(() => setHasApiKey(true));
  }, []);

  const handleInstitutionChange = (nextInst: InstitutionType) => {
    setInstitution(nextInst);
    LegalStorageService.saveInstitution(nextInst);
    setDivision(getInstitutionProfile(nextInst).defaultDivision);
  };

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? null,
    [sessions, activeSessionId]
  );

  const activeMemo = useMemo(
    () => memoSessions.find((m) => m.id === activeMemoId) ?? null,
    [memoSessions, activeMemoId]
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
    setAnalyzeError(null);
    setIsAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("institution", institution);
      formData.append("division", division);
      if (division === "Legal Litigasi") {
        formData.append("litigationSubMode", litigationSubMode);
      }
      formData.append("playbookRules", JSON.stringify(playbookRules));
      formData.append("customCorpus", JSON.stringify(customCorpus));

      const res = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setAnalyzeError(
          data.error || "Gagal memeriksa berkas. Silakan coba kembali."
        );
        return;
      }

      registerSession(
        data.documentName || file.name,
        "upload",
        data.analysis,
        data.rawText || "",
        data.analyzedAt || new Date().toISOString(),
        institution,
        division,
        division === "Legal Litigasi" ? litigationSubMode : undefined,
        file.size
      );
    } catch {
      setAnalyzeError(
        "Terjadi gangguan koneksi saat mengirim berkas ke server."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeSample = async (sample: SampleContract) => {
    setAnalyzeError(null);
    setIsAnalyzing(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentName: sample.fileName,
          textContent: sample.content,
          institution,
          division,
          litigationSubMode:
            division === "Legal Litigasi" ? litigationSubMode : undefined,
          playbookRules,
          customCorpus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAnalyzeError(
          data.error || "Gagal memeriksa berkas contoh. Silakan coba kembali."
        );
        return;
      }

      registerSession(
        sample.fileName,
        "sample",
        data.analysis,
        sample.content,
        data.analyzedAt || new Date().toISOString(),
        institution,
        division,
        division === "Legal Litigasi" ? litigationSubMode : undefined
      );
    } catch {
      setAnalyzeError("Terjadi gangguan koneksi saat memeriksa berkas contoh.");
    } finally {
      setIsAnalyzing(false);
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
          question,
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

  const handleToggleRule = (ruleId: string) => {
    setPlaybookRules((prev) => {
      const next = prev.map((r) =>
        r.id === ruleId ? { ...r, enabled: !r.enabled } : r
      );
      LegalStorageService.savePlaybookRules(next);
      const target = next.find((r) => r.id === ruleId);
      if (target) {
        appendAuditLog(
          "PLAYBOOK_UPDATED",
          "Standar Legal",
          `"${target.title}" ${target.enabled ? "diaktifkan" : "dinonaktifkan"}.`
        );
      }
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
      `Menambahkan aturan "${created.title}".`
    );
  };

  const handleDeleteRule = (ruleId: string) => {
    setPlaybookRules((prev) => {
      const target = prev.find((r) => r.id === ruleId);
      const next = prev.filter((r) => r.id !== ruleId);
      LegalStorageService.savePlaybookRules(next);
      if (target) {
        appendAuditLog(
          "PLAYBOOK_UPDATED",
          "Standar Legal",
          `Menghapus aturan "${target.title}".`
        );
      }
      return next;
    });
  };

  const handleResetPlaybook = () => {
    setPlaybookRules(DEFAULT_PLAYBOOK_RULES);
    LegalStorageService.savePlaybookRules(DEFAULT_PLAYBOOK_RULES);
    appendAuditLog(
      "PLAYBOOK_UPDATED",
      "Standar Legal",
      "Standar perusahaan dikembalikan ke pengaturan awal."
    );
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
      `Menambahkan rujukan internal ${entry.source_id} (${entry.judul}).`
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
      `Mengindeks ${entries.length} bagian dari berkas unggahan ke Pustaka RAG.`
    );
  };

  const handleDeleteCustomCorpus = (sourceId: string) => {
    setCustomCorpus((prev) => {
      const target = prev.find((e) => e.source_id === sourceId);
      const next = prev.filter((e) => e.source_id !== sourceId);
      LegalStorageService.saveCustomCorpus(next);
      if (target) {
        appendAuditLog(
          "CORPUS_UPDATED",
          target.regulasi,
          `Menghapus rujukan internal ${target.source_id}.`
        );
      }
      return next;
    });
  };

  const handleReopenSession = (sessionId: string) => {
    setActiveSessionId(sessionId);
    LegalStorageService.setActiveSessionId(sessionId);
    setActiveView("review");
  };

  const handleReopenMemo = (memoId: string) => {
    setActiveMemoId(memoId);
    LegalStorageService.setActiveMemoId(memoId);
    setActiveView("memo");
  };

  const handleClearHistory = () => {
    LegalStorageService.clearAllLocalData();
    setSessions([]);
    setActiveSessionId(null);
    setMemoSessions([]);
    setActiveMemoId(null);
    setAuditLogs([]);
  };

  const renderSidebar = (isMobile = false) => (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-[#E5E5E3] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#111827] text-white">
            <Scale className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-[#18181B]">
              Lexara
            </p>
            <p className="text-[11px] text-[#71717A]">Ruang Kerja Hukum RI</p>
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

      {/* Compact Profil Instansi Switcher */}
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

      <nav className="flex-1 space-y-1 p-3">
        {NAV_ITEMS.map((item) => {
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
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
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
      </nav>

      <div className="border-t border-[#E5E5E3] px-5 py-3.5 text-[11px] text-[#71717A]">
        <p className="font-medium text-[#52525B]">5 Sektor Hukum RI</p>
        <p className="mt-0.5 leading-relaxed">
          Perusahaan, Law Firm, LBH, Audit Hukum &amp; Pemerintahan
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F8F7] text-[#18181B]">
      {/* Desktop Slim Sidebar (232px) */}
      <aside className="hidden w-[232px] shrink-0 border-r border-[#E5E5E3] bg-white lg:block">
        <div className="sticky top-0 h-screen">{renderSidebar(false)}</div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#18181B]/30"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[232px] border-r border-[#E5E5E3] bg-white">
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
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
            <span className="text-sm font-semibold text-[#18181B]">Lexara</span>
          </div>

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
                <code className="font-mono">GEMINI_API_KEY</code> pada berkas{" "}
                <code className="font-mono">.env.local</code> atau Environment
                Variables Vercel agar pemeriksaan dan penyusunan dokumen dapat
                dijalankan.
              </p>
            </div>
          </div>
        )}

        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {activeView === "review" && (
            <ReviewWorkspace
              institution={institution}
              activeSession={activeSession}
              playbookRules={playbookRules}
              division={division}
              litigationSubMode={litigationSubMode}
              onChangeDivision={setDivision}
              onChangeLitigationSubMode={setLitigationSubMode}
              isAnalyzing={isAnalyzing}
              errorMessage={analyzeError}
              isSendingChat={isSendingChat}
              chatError={chatError}
              onClearError={() => setAnalyzeError(null)}
              onAnalyzeFile={handleAnalyzeFile}
              onAnalyzeSample={handleAnalyzeSample}
              onResetWorkspace={handleResetWorkspace}
              onUpdateDecision={handleUpdateDecision}
              onInspectCitation={setInspectedCitation}
              onSendChat={handleSendChat}
              onExportPdf={handleExportPdf}
              onExportDocx={handleExportDocx}
            />
          )}

          {activeView === "drafting" && (
            <DraftingStudio
              institution={institution}
              playbookRules={playbookRules}
              customCorpus={customCorpus}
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

          {activeView === "memo" && (
            <LegalMemoStudio
              institution={institution}
              activeMemo={activeMemo}
              playbookRules={playbookRules}
              customCorpus={customCorpus}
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
          )}

          {activeView === "playbook" && (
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
          )}

          {activeView === "history" && (
            <HistoryAuditView
              sessions={sessions}
              memoSessions={memoSessions}
              auditLogs={auditLogs}
              onReopenSession={handleReopenSession}
              onReopenMemo={handleReopenMemo}
              onClearHistory={handleClearHistory}
            />
          )}
        </main>

        <footer className="border-t border-[#E5E5E3] px-4 py-4 sm:px-8">
          <div className="mx-auto max-w-6xl text-[11px] leading-relaxed text-[#71717A]">
            {LEGAL_DISCLAIMER_ID}
          </div>
        </footer>
      </div>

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
