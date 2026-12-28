import type { PricingPackageId } from "@/lib/partner-lawyers";

export type ConsultationSenderRole = "client" | "lawyer" | "system";

export type ConsultationMessageKind =
  | "text"
  | "voice"
  | "image"
  | "file"
  | "advisory_note"
  | "draft_recommendation";

export interface ConsultationMessage {
  id: string;
  sessionId: string;
  sender: ConsultationSenderRole;
  senderName: string;
  kind: ConsultationMessageKind;
  text: string;
  timestamp: string;
  read: boolean;
  // Voice note payload (data URL for cross-tab/localStorage playback)
  audioDataUrl?: string;
  audioDurationSec?: number;
  audioTranscript?: string;
  // Image / File attachment payload
  attachmentName?: string;
  attachmentMime?: string;
  attachmentSizeBytes?: number;
  attachmentDataUrl?: string;
  piiMasked?: boolean;
  // Structured Lawyer Cards
  advisoryLegalBasis?: string[];
  advisoryNextSteps?: string[];
  recommendedDocType?: string;
  recommendedDraftPrompt?: string;
}

export type ConsultationPaymentMethod =
  | "qris"
  | "virtual_account"
  | "ewallet"
  | "corporate_quota";

export interface ConsultationSession {
  id: string;
  ticketNumber: string;
  lawyerId: string;
  lawyerName: string;
  lawyerFirm: string;
  lawyerCity: string;
  lawyerBar: string;
  packageId: PricingPackageId;
  packageName: string;
  durationMinutes: number;
  lawyerFeeIdr: number;
  platformFeeIdr: number;
  totalIdr: number;
  paymentMethod: ConsultationPaymentMethod;
  clientName: string;
  caseTopic: string;
  opposingParty?: string;
  conflictCheckStatus: "Bersih — Tidak Ditemukan Benturan Kepentingan";
  startedAt: string;
  expiresAt: string;
  status: "active" | "completed";
  rating?: number;
  reviewText?: string;
  messages: ConsultationMessage[];
}

export interface CorporateWalletState {
  companyName: string;
  totalQuota: number;
  usedQuota: number;
  monthlyBudgetIdr: number;
  departmentAllocations: {
    department: string;
    allocated: number;
    used: number;
  }[];
  usageLog: {
    id: string;
    date: string;
    department: string;
    ticketNumber: string;
    lawyerName: string;
    packageName: string;
    valueIdr: number;
  }[];
}

export interface AdvocateApplicationRecord {
  id: string;
  fullName: string;
  barAssociation: string;
  licenseNumber: string;
  city: string;
  specialties: string;
  proposedRate30: number;
  proposedRate60: number;
  bankAccountInfo: string;
  ktpaFileName?: string;
  basFileName?: string;
  submittedAt: string;
  status: "Menunggu Verifikasi Tim LexaNusa";
}

const SESSIONS_KEY = "lexanusa_consultation_sessions_v1";
const WALLET_KEY = "lexanusa_corporate_wallet_v1";
const APPLICATIONS_KEY = "lexanusa_advocate_applications_v1";
export const CONSULTATION_CHANNEL_NAME = "lexanusa_consultation_room";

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

export function generateTicketNumber(): string {
  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const rand = String(Math.floor(100 + Math.random() * 900));
  return `LXN-KONSUL-${ymd}-${rand}`;
}

export function getDefaultCorporateWallet(): CorporateWalletState {
  return {
    companyName: "PT Digital Nusantara (Korporasi)",
    totalQuota: 12,
    usedQuota: 2,
    monthlyBudgetIdr: 5_000_000,
    departmentAllocations: [
      { department: "Divisi Legal & Kepatuhan", allocated: 5, used: 1 },
      { department: "HRD & Ketenagakerjaan", allocated: 4, used: 1 },
      { department: "Procurement & Operasional", allocated: 3, used: 0 },
    ],
    usageLog: [
      {
        id: "wl-1",
        date: new Date(Date.now() - 4 * 86400000).toISOString().slice(0, 10),
        department: "Divisi Legal & Kepatuhan",
        ticketNumber: "LXN-KONSUL-20261224-418",
        lawyerName: "Ratna Kusuma Wijaya, S.H., M.H.",
        packageName: "Telaah 1 Dokumen + Diskusi (60 Menit)",
        valueIdr: 670_000,
      },
      {
        id: "wl-2",
        date: new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10),
        department: "HRD & Ketenagakerjaan",
        ticketNumber: "LXN-KONSUL-20261226-702",
        lawyerName: "Arif Budiman Santoso, S.H., M.H.",
        packageName: "Konsultasi Mendalam (60 Menit)",
        valueIdr: 180_000,
      },
    ],
  };
}

export function broadcastConsultationSync(sessionId: string): void {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return;
  }
  try {
    const ch = new BroadcastChannel(CONSULTATION_CHANNEL_NAME);
    ch.postMessage({ type: "SESSION_UPDATED", sessionId, at: Date.now() });
    ch.close();
  } catch {
    // ignore BroadcastChannel restrictions
  }
}

export const ConsultationStore = {
  getSessions(): ConsultationSession[] {
    if (!isBrowser()) return [];
    return safeParse<ConsultationSession[]>(
      window.localStorage.getItem(SESSIONS_KEY),
      []
    );
  },

  getSessionById(id: string): ConsultationSession | null {
    return this.getSessions().find((s) => s.id === id) ?? null;
  },

  saveSessions(sessions: ConsultationSession[]): void {
    if (!isBrowser()) return;
    try {
      window.localStorage.setItem(
        SESSIONS_KEY,
        JSON.stringify(sessions.slice(0, 20))
      );
    } catch {
      // Storage quota fallback: strip large audio/image blobs from older sessions
      const trimmed = sessions.slice(0, 10).map((s, idx) =>
        idx === 0
          ? s
          : {
              ...s,
              messages: s.messages.map((m) => ({
                ...m,
                audioDataUrl: undefined,
                attachmentDataUrl: undefined,
              })),
            }
      );
      try {
        window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(trimmed));
      } catch {
        // ignore
      }
    }
  },

  upsertSession(session: ConsultationSession): void {
    const existing = this.getSessions();
    const idx = existing.findIndex((s) => s.id === session.id);
    const next =
      idx >= 0
        ? existing.map((s) => (s.id === session.id ? session : s))
        : [session, ...existing];
    this.saveSessions(next);
    broadcastConsultationSync(session.id);
  },

  appendMessage(sessionId: string, msg: ConsultationMessage): ConsultationSession | null {
    const sessions = this.getSessions();
    const target = sessions.find((s) => s.id === sessionId);
    if (!target) return null;
    const updated: ConsultationSession = {
      ...target,
      messages: [...target.messages, msg],
    };
    this.upsertSession(updated);
    return updated;
  },

  getWallet(): CorporateWalletState {
    if (!isBrowser()) return getDefaultCorporateWallet();
    const saved = safeParse<CorporateWalletState | null>(
      window.localStorage.getItem(WALLET_KEY),
      null
    );
    if (!saved) {
      const def = getDefaultCorporateWallet();
      window.localStorage.setItem(WALLET_KEY, JSON.stringify(def));
      return def;
    }
    return saved;
  },

  consumeWalletQuota(params: {
    department: string;
    ticketNumber: string;
    lawyerName: string;
    packageName: string;
    valueIdr: number;
  }): CorporateWalletState {
    const wallet = this.getWallet();
    const next: CorporateWalletState = {
      ...wallet,
      usedQuota: Math.min(wallet.totalQuota, wallet.usedQuota + 1),
      departmentAllocations: wallet.departmentAllocations.map((d) =>
        d.department === params.department
          ? { ...d, used: Math.min(d.allocated, d.used + 1) }
          : d
      ),
      usageLog: [
        {
          id: `wl-${Date.now()}`,
          date: new Date().toISOString().slice(0, 10),
          ...params,
        },
        ...wallet.usageLog,
      ],
    };
    if (isBrowser()) {
      window.localStorage.setItem(WALLET_KEY, JSON.stringify(next));
    }
    return next;
  },

  getApplications(): AdvocateApplicationRecord[] {
    if (!isBrowser()) return [];
    return safeParse<AdvocateApplicationRecord[]>(
      window.localStorage.getItem(APPLICATIONS_KEY),
      []
    );
  },

  submitApplication(
    app: Omit<AdvocateApplicationRecord, "id" | "submittedAt" | "status">
  ): AdvocateApplicationRecord {
    const record: AdvocateApplicationRecord = {
      ...app,
      id: `app-${Date.now()}`,
      submittedAt: new Date().toISOString(),
      status: "Menunggu Verifikasi Tim LexaNusa",
    };
    const next = [record, ...this.getApplications()];
    if (isBrowser()) {
      window.localStorage.setItem(APPLICATIONS_KEY, JSON.stringify(next));
    }
    return record;
  },
};
