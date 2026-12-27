import { DEFAULT_PLAYBOOK_RULES } from "@/lib/sample-contracts";
import type {
  ActiveWorkspaceSession,
  AuditLogEntry,
  InstitutionType,
  LegalMemoSession,
  PlaybookRule,
  StatuteCorpusEntry,
} from "@/types/legal";

const KEYS = {
  INSTITUTION: "lexara_institution_profile_v1",
  PLAYBOOK: "lexara_playbook_rules_v1",
  AUDIT_TRAIL: "lexara_audit_trail_v1",
  WORKSPACE_HISTORY: "lexara_workspace_history_v1",
  ACTIVE_SESSION_ID: "lexara_active_session_id_v1",
  CUSTOM_CORPUS: "lexara_custom_corpus_v1",
  MEMO_HISTORY: "lexara_memo_history_v1",
  ACTIVE_MEMO_ID: "lexara_active_memo_id_v1",
} as const;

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
  getInstitution(): InstitutionType {
    if (!isBrowser()) return "perusahaan";
    const raw = window.localStorage.getItem(KEYS.INSTITUTION);
    if (
      raw === "perusahaan" ||
      raw === "lawfirm" ||
      raw === "lbh" ||
      raw === "audit" ||
      raw === "pemerintahan"
    ) {
      return raw;
    }
    return "perusahaan";
  },

  saveInstitution(institution: InstitutionType): void {
    if (!isBrowser()) return;
    window.localStorage.setItem(KEYS.INSTITUTION, institution);
  },

  getPlaybookRules(): PlaybookRule[] {
    if (!isBrowser()) return DEFAULT_PLAYBOOK_RULES;
    const saved = safeParse<PlaybookRule[] | null>(
      window.localStorage.getItem(KEYS.PLAYBOOK),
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
      window.localStorage.getItem(KEYS.CUSTOM_CORPUS),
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
      window.localStorage.getItem(KEYS.AUDIT_TRAIL),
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
      window.localStorage.getItem(KEYS.WORKSPACE_HISTORY),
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
        // Ignore storage quota errors gracefully
      }
    }
  },

  getActiveSessionId(): string | null {
    if (!isBrowser()) return null;
    return window.localStorage.getItem(KEYS.ACTIVE_SESSION_ID);
  },

  setActiveSessionId(id: string | null): void {
    if (!isBrowser()) return;
    if (!id) {
      window.localStorage.removeItem(KEYS.ACTIVE_SESSION_ID);
    } else {
      window.localStorage.setItem(KEYS.ACTIVE_SESSION_ID, id);
    }
  },

  getMemoSessions(): LegalMemoSession[] {
    if (!isBrowser()) return [];
    return safeParse<LegalMemoSession[]>(
      window.localStorage.getItem(KEYS.MEMO_HISTORY),
      []
    );
  },

  saveMemoSessions(memos: LegalMemoSession[]): void {
    if (!isBrowser()) return;
    const capped = memos.slice(0, 15);
    try {
      window.localStorage.setItem(KEYS.MEMO_HISTORY, JSON.stringify(capped));
    } catch {
      try {
        window.localStorage.setItem(
          KEYS.MEMO_HISTORY,
          JSON.stringify(capped.slice(0, 5))
        );
      } catch {
        // Ignore quota errors
      }
    }
  },

  getActiveMemoId(): string | null {
    if (!isBrowser()) return null;
    return window.localStorage.getItem(KEYS.ACTIVE_MEMO_ID);
  },

  setActiveMemoId(id: string | null): void {
    if (!isBrowser()) return;
    if (!id) {
      window.localStorage.removeItem(KEYS.ACTIVE_MEMO_ID);
    } else {
      window.localStorage.setItem(KEYS.ACTIVE_MEMO_ID, id);
    }
  },

  clearAllLocalData(): void {
    if (!isBrowser()) return;
    window.localStorage.removeItem(KEYS.AUDIT_TRAIL);
    window.localStorage.removeItem(KEYS.WORKSPACE_HISTORY);
    window.localStorage.removeItem(KEYS.ACTIVE_SESSION_ID);
    window.localStorage.removeItem(KEYS.MEMO_HISTORY);
    window.localStorage.removeItem(KEYS.ACTIVE_MEMO_ID);
  },
};
