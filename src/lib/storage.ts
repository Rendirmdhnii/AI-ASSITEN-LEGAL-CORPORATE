import { DEFAULT_PLAYBOOK_RULES } from "@/lib/sample-contracts";
import type {
  ActiveWorkspaceSession,
  AuditLogEntry,
  CompletenessItemState,
  InstitutionType,
  LegalAuditSession,
  LegalDeadlineItem,
  LegalMemoSession,
  ModuleDocRecord,
  PlaybookRule,
  StatuteCorpusEntry,
} from "@/types/legal";

const KEYS = {
  INSTITUTION: "lexanusa_institution_profile_v1",
  PLAYBOOK: "lexanusa_playbook_rules_v1",
  AUDIT_TRAIL: "lexanusa_audit_trail_v1",
  WORKSPACE_HISTORY: "lexanusa_workspace_history_v1",
  ACTIVE_SESSION_ID: "lexanusa_active_session_id_v1",
  CUSTOM_CORPUS: "lexanusa_custom_corpus_v1",
  MEMO_HISTORY: "lexanusa_memo_history_v1",
  ACTIVE_MEMO_ID: "lexanusa_active_memo_id_v1",
  LEGAL_AUDIT_HISTORY: "lexanusa_legal_audit_history_v1",
  DEADLINES: "lexanusa_deadlines_v1",
  COMPLETENESS: "lexanusa_completeness_v1",
  MODULE_DOCS: "lexanusa_module_docs_v1",
} as const;

function addDaysIso(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

export function getDefaultDeadlines(): LegalDeadlineItem[] {
  return [
    {
      id: "dl-pp33-2026",
      title:
        "Kepatuhan Penuh UU PDP No. 27/2022 tentang Pelindungan Data Pribadi (UU PDP)",
      category: "Kepatuhan Regulasi",
      institution: "perusahaan",
      dueDate: "2027-01-16",
      reminderDaysBefore: 30,
      notes:
        "Pastikan seluruh kontrak vendor, DPIA, SOP notifikasi 3x24 jam, dan perlindungan data pribadi telah aktif penuh.",
      completed: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: "dl-banding-14",
      title: "Batas Pengajuan Memori Banding Perkara Perdata (14 Hari)",
      category: "Batas Upaya Hukum",
      institution: "lawfirm",
      dueDate: addDaysIso(5),
      reminderDaysBefore: 3,
      notes:
        "Verifikasi tanggal relaas pemberitahuan putusan PN dan daftarkan akta pernyataan banding tepat waktu.",
      completed: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: "dl-kontrak-vendor-30",
      title: "Batas Pemberitahuan Non-Perpanjangan Kontrak Vendor IT (H-30)",
      category: "Masa Kontrak",
      institution: "perusahaan",
      dueDate: addDaysIso(14),
      reminderDaysBefore: 7,
      notes:
        "Kirim surat pemberitahuan tertulis sebelum klausul perpanjangan otomatis berlaku.",
      completed: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: "dl-oss-sertifikat",
      title: "Pembaruan Verifikasi Sertifikat Standar & Komitmen UKL-UPL (OSS)",
      category: "Perizinan & OSS",
      institution: "perusahaan",
      dueDate: addDaysIso(24),
      reminderDaysBefore: 14,
      notes:
        "Lengkapi dokumen pemenuhan komitmen risiko menengah tinggi pada portal OSS RBA (PP 5/2021).",
      completed: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: "dl-ptun-90",
      title: "Tenggang Waktu Gugatan PTUN (90 Hari — Pasal 55 UU PTUN)",
      category: "Batas Upaya Hukum",
      institution: "pemerintahan",
      dueDate: addDaysIso(42),
      reminderDaysBefore: 14,
      notes:
        "Monitor penyelesaian upaya administratif dan hitung tenggang waktu sejak SK diterima.",
      completed: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: "dl-pdp-breach-72",
      title: "Simulasi & Audit SOP Notifikasi Kegagalan Data Pribadi (3x24 Jam)",
      category: "Kepatuhan Regulasi",
      institution: "audit",
      dueDate: addDaysIso(60),
      reminderDaysBefore: 14,
      notes:
        "Uji kesiapan pelaporan insiden data ke Subjek Data dan Lembaga PDP sesuai Pasal 46 UU PDP.",
      completed: false,
      createdAt: new Date().toISOString(),
    },
  ];
}

function isBrowser(): boolean {
  return (
    typeof window !== "undefined" && typeof window.localStorage !== "undefined"
  );
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const LegalStorageService = {
  getSavedInstitutionOrNull(): InstitutionType | null {
    if (!isBrowser()) return null;
    const raw = window.localStorage.getItem(KEYS.INSTITUTION);
    if (
      raw === "perusahaan" ||
      raw === "lawfirm" ||
      raw === "lbh" ||
      raw === "audit" ||
      raw === "pemerintahan" ||
      raw === "kurator_pkpu" ||
      raw === "notaris_ppat"
    ) {
      return raw;
    }
    return null;
  },

  getInstitution(): InstitutionType {
    if (!isBrowser()) return "perusahaan";
    const raw =
      window.localStorage.getItem(KEYS.INSTITUTION) ??
      window.localStorage.getItem("lexara_institution_profile_v1");
    if (
      raw === "perusahaan" ||
      raw === "lawfirm" ||
      raw === "lbh" ||
      raw === "audit" ||
      raw === "pemerintahan" ||
      raw === "kurator_pkpu" ||
      raw === "notaris_ppat"
    ) {
      return raw;
    }
    return "perusahaan";
  },

  saveInstitution(institution: InstitutionType): void {
    if (!isBrowser()) return;
    window.localStorage.setItem(KEYS.INSTITUTION, institution);
  },

  getModuleDocRecords(): Record<string, ModuleDocRecord> {
    if (!isBrowser()) return {};
    return safeParse<Record<string, ModuleDocRecord>>(
      window.localStorage.getItem(KEYS.MODULE_DOCS),
      {}
    );
  },

  saveModuleDocRecords(records: Record<string, ModuleDocRecord>): void {
    if (!isBrowser()) return;
    window.localStorage.setItem(KEYS.MODULE_DOCS, JSON.stringify(records));
  },

  getPlaybookRules(): PlaybookRule[] {
    if (!isBrowser()) return DEFAULT_PLAYBOOK_RULES;
    const saved = safeParse<PlaybookRule[] | null>(
      window.localStorage.getItem(KEYS.PLAYBOOK) ??
        window.localStorage.getItem("lexara_playbook_rules_v1"),
      null
    );
    if (!saved || !Array.isArray(saved) || saved.length === 0) {
      window.localStorage.setItem(
        KEYS.PLAYBOOK,
        JSON.stringify(DEFAULT_PLAYBOOK_RULES)
      );
      return DEFAULT_PLAYBOOK_RULES;
    }
    return saved;
  },

  savePlaybookRules(rules: PlaybookRule[]): void {
    if (!isBrowser()) return;
    window.localStorage.setItem(KEYS.PLAYBOOK, JSON.stringify(rules));
  },

  getCustomCorpus(): StatuteCorpusEntry[] {
    if (!isBrowser()) return [];
    return safeParse<StatuteCorpusEntry[]>(
      window.localStorage.getItem(KEYS.CUSTOM_CORPUS) ??
        window.localStorage.getItem("lexara_custom_corpus_v1"),
      []
    );
  },

  saveCustomCorpus(entries: StatuteCorpusEntry[]): void {
    if (!isBrowser()) return;
    window.localStorage.setItem(KEYS.CUSTOM_CORPUS, JSON.stringify(entries));
  },

  getAuditLogs(): AuditLogEntry[] {
    if (!isBrowser()) return [];
    return safeParse<AuditLogEntry[]>(
      window.localStorage.getItem(KEYS.AUDIT_TRAIL) ??
        window.localStorage.getItem("lexara_audit_trail_v1"),
      []
    );
  },

  saveAuditLogs(logs: AuditLogEntry[]): void {
    if (!isBrowser()) return;
    window.localStorage.setItem(
      KEYS.AUDIT_TRAIL,
      JSON.stringify(logs.slice(0, 300))
    );
  },

  getWorkspaceSessions(): ActiveWorkspaceSession[] {
    if (!isBrowser()) return [];
    return safeParse<ActiveWorkspaceSession[]>(
      window.localStorage.getItem(KEYS.WORKSPACE_HISTORY) ??
        window.localStorage.getItem("lexara_workspace_history_v1"),
      []
    );
  },

  saveWorkspaceSessions(sessions: ActiveWorkspaceSession[]): void {
    if (!isBrowser()) return;
    const capped = sessions.slice(0, 12);
    try {
      window.localStorage.setItem(
        KEYS.WORKSPACE_HISTORY,
        JSON.stringify(capped)
      );
    } catch {
      try {
        window.localStorage.setItem(
          KEYS.WORKSPACE_HISTORY,
          JSON.stringify(capped.slice(0, 3))
        );
      } catch {
        // Ignore quota errors
      }
    }
  },

  getActiveSessionId(): string | null {
    if (!isBrowser()) return null;
    return window.localStorage.getItem(KEYS.ACTIVE_SESSION_ID);
  },

  setActiveSessionId(id: string | null): void {
    if (!isBrowser()) return;
    if (!id) window.localStorage.removeItem(KEYS.ACTIVE_SESSION_ID);
    else window.localStorage.setItem(KEYS.ACTIVE_SESSION_ID, id);
  },

  getMemoSessions(): LegalMemoSession[] {
    if (!isBrowser()) return [];
    return safeParse<LegalMemoSession[]>(
      window.localStorage.getItem(KEYS.MEMO_HISTORY) ??
        window.localStorage.getItem("lexara_memo_history_v1"),
      []
    );
  },

  saveMemoSessions(memos: LegalMemoSession[]): void {
    if (!isBrowser()) return;
    try {
      window.localStorage.setItem(
        KEYS.MEMO_HISTORY,
        JSON.stringify(memos.slice(0, 15))
      );
    } catch {
      // Ignore quota errors
    }
  },

  getActiveMemoId(): string | null {
    if (!isBrowser()) return null;
    return window.localStorage.getItem(KEYS.ACTIVE_MEMO_ID);
  },

  setActiveMemoId(id: string | null): void {
    if (!isBrowser()) return;
    if (!id) window.localStorage.removeItem(KEYS.ACTIVE_MEMO_ID);
    else window.localStorage.setItem(KEYS.ACTIVE_MEMO_ID, id);
  },

  getLegalAuditSessions(): LegalAuditSession[] {
    if (!isBrowser()) return [];
    return safeParse<LegalAuditSession[]>(
      window.localStorage.getItem(KEYS.LEGAL_AUDIT_HISTORY),
      []
    );
  },

  saveLegalAuditSessions(audits: LegalAuditSession[]): void {
    if (!isBrowser()) return;
    try {
      window.localStorage.setItem(
        KEYS.LEGAL_AUDIT_HISTORY,
        JSON.stringify(audits.slice(0, 10))
      );
    } catch {
      // Ignore quota errors
    }
  },

  getDeadlines(): LegalDeadlineItem[] {
    if (!isBrowser()) return getDefaultDeadlines();
    const saved = safeParse<LegalDeadlineItem[] | null>(
      window.localStorage.getItem(KEYS.DEADLINES),
      null
    );
    if (!saved || !Array.isArray(saved)) {
      const defaults = getDefaultDeadlines();
      window.localStorage.setItem(KEYS.DEADLINES, JSON.stringify(defaults));
      return defaults;
    }
    return saved;
  },

  saveDeadlines(items: LegalDeadlineItem[]): void {
    if (!isBrowser()) return;
    window.localStorage.setItem(KEYS.DEADLINES, JSON.stringify(items));
  },

  getCompletenessMap(): Record<string, CompletenessItemState[]> {
    if (!isBrowser()) return {};
    return safeParse<Record<string, CompletenessItemState[]>>(
      window.localStorage.getItem(KEYS.COMPLETENESS),
      {}
    );
  },

  saveCompletenessMap(map: Record<string, CompletenessItemState[]>): void {
    if (!isBrowser()) return;
    window.localStorage.setItem(KEYS.COMPLETENESS, JSON.stringify(map));
  },

  clearAllLocalData(): void {
    if (!isBrowser()) return;
    window.localStorage.removeItem(KEYS.AUDIT_TRAIL);
    window.localStorage.removeItem(KEYS.WORKSPACE_HISTORY);
    window.localStorage.removeItem(KEYS.ACTIVE_SESSION_ID);
    window.localStorage.removeItem(KEYS.MEMO_HISTORY);
    window.localStorage.removeItem(KEYS.ACTIVE_MEMO_ID);
    window.localStorage.removeItem(KEYS.LEGAL_AUDIT_HISTORY);
  },
};
