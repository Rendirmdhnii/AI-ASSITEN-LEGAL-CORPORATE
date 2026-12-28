import {
  PARTNER_LAWYERS,
  type PartnerLawyer,
  type PricingPackageId,
} from "@/lib/partner-lawyers";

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

  // =========================================================================
  // LIVE SUPABASE-FIRST ASYNC METHODS (with automatic localStorage fallback)
  // =========================================================================

  async fetchLawyersLive(): Promise<PartnerLawyer[]> {
    try {
      const res = await fetch("/api/konsultasi/lawyers", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { lawyers?: PartnerLawyer[] };
        if (Array.isArray(data.lawyers) && data.lawyers.length > 0) {
          return data.lawyers;
        }
      }
    } catch {
      // fallback to local catalog
    }
    return PARTNER_LAWYERS;
  },

  async fetchWalletLive(): Promise<CorporateWalletState> {
    const local = this.getWallet();
    try {
      const res = await fetch("/api/konsultasi/wallet", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          wallet?: {
            company_name?: string;
            remaining_sessions?: number;
            total_sessions?: number;
            monthly_budget_idr?: number;
          } | null;
        };
        if (data.wallet) {
          const total = Number(data.wallet.total_sessions ?? local.totalQuota);
          const rem = Number(
            data.wallet.remaining_sessions ?? Math.max(0, total - local.usedQuota)
          );
          const merged: CorporateWalletState = {
            ...local,
            companyName: data.wallet.company_name || local.companyName,
            totalQuota: total,
            usedQuota: Math.max(0, total - rem),
            monthlyBudgetIdr: Number(
              data.wallet.monthly_budget_idr ?? local.monthlyBudgetIdr
            ),
          };
          if (isBrowser()) {
            window.localStorage.setItem(WALLET_KEY, JSON.stringify(merged));
          }
          return merged;
        }
      }
    } catch {
      // fallback
    }
    return local;
  },

  async fetchSessionsLive(): Promise<ConsultationSession[]> {
    const local = this.getSessions();
    try {
      const res = await fetch("/api/konsultasi/sessions", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          source?: string;
          sessions?: Record<string, unknown>[];
        };
        if (data.source === "supabase" && Array.isArray(data.sessions)) {
          const remote = data.sessions.map((r) => {
            const existing = local.find((l) => l.id === String(r.id));
            return mapDbRowToSession(r, existing?.messages ?? []);
          });
          // Merge any local-only sessions not yet in remote
          const remoteIds = new Set(remote.map((r) => r.id));
          const merged = [
            ...remote,
            ...local.filter((l) => !remoteIds.has(l.id)),
          ];
          this.saveSessions(merged);
          return merged;
        }
      }
    } catch {
      // fallback
    }
    return local;
  },

  async fetchSessionByIdOrTicket(params: {
    id?: string;
    ticket?: string;
  }): Promise<ConsultationSession | null> {
    const qs = new URLSearchParams();
    if (params.id) qs.set("id", params.id);
    if (params.ticket) qs.set("ticket", params.ticket);

    try {
      const res = await fetch(`/api/konsultasi/sessions?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as {
          session?: Record<string, unknown>;
          messages?: Record<string, unknown>[];
        };
        if (data.session) {
          const msgs = Array.isArray(data.messages)
            ? data.messages.map(mapDbRowToMessage)
            : [];
          const mapped = mapDbRowToSession(data.session, msgs);
          this.upsertSession(mapped);
          return mapped;
        }
      }
    } catch {
      // fallback to localStorage
    }

    const local = this.getSessions();
    if (params.id) return local.find((s) => s.id === params.id) ?? null;
    if (params.ticket) {
      const upper = params.ticket.toUpperCase();
      return (
        local.find((s) => s.ticketNumber.toUpperCase() === upper) ?? null
      );
    }
    return null;
  },

  async createSessionLive(
    session: ConsultationSession
  ): Promise<ConsultationSession> {
    try {
      const res = await fetch("/api/konsultasi/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: session.id,
          ticketCode: session.ticketNumber,
          lawyerId: session.lawyerId,
          lawyerName: session.lawyerName,
          lawyerFirm: session.lawyerFirm,
          clientName: session.clientName,
          packageId: session.packageId,
          packageName: session.packageName,
          durationMinutes: session.durationMinutes,
          priceIdr: session.lawyerFeeIdr,
          platformFeeIdr: session.platformFeeIdr,
          totalIdr: session.totalIdr,
          paymentMethod: session.paymentMethod,
          caseTopic: session.caseTopic,
          opposingParty: session.opposingParty,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          session?: Record<string, unknown>;
          messages?: Record<string, unknown>[];
        };
        if (data.session) {
          const msgs = Array.isArray(data.messages)
            ? data.messages.map(mapDbRowToMessage)
            : session.messages;
          const synced = mapDbRowToSession(data.session, msgs);
          this.upsertSession(synced);
          return synced;
        }
      }
    } catch {
      // fallback to localStorage
    }

    this.upsertSession(session);
    return session;
  },

  async sendMessageLive(
    sessionId: string,
    msg: ConsultationMessage
  ): Promise<ConsultationMessage> {
    try {
      const metadata: Record<string, unknown> = {};
      if (msg.advisoryLegalBasis) {
        metadata.advisoryLegalBasis = msg.advisoryLegalBasis;
      }
      if (msg.advisoryNextSteps) {
        metadata.advisoryNextSteps = msg.advisoryNextSteps;
      }
      if (msg.recommendedDocType) {
        metadata.recommendedDocType = msg.recommendedDocType;
      }
      if (msg.recommendedDraftPrompt) {
        metadata.recommendedDraftPrompt = msg.recommendedDraftPrompt;
      }
      if (msg.attachmentSizeBytes) {
        metadata.attachmentSizeBytes = msg.attachmentSizeBytes;
      }

      const mediaUrl =
        msg.kind === "voice"
          ? msg.audioDataUrl && msg.audioDataUrl.startsWith("http")
            ? msg.audioDataUrl
            : undefined
          : msg.attachmentDataUrl && msg.attachmentDataUrl.startsWith("http")
            ? msg.attachmentDataUrl
            : undefined;

      const res = await fetch("/api/konsultasi/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: msg.id,
          sessionId,
          senderRole: msg.sender,
          senderName: msg.senderName,
          messageType: msg.kind,
          content: msg.text,
          mediaUrl,
          mediaName: msg.attachmentName,
          mediaMime: msg.attachmentMime,
          durationSeconds: msg.audioDurationSec,
          transcript: msg.audioTranscript,
          pdpMasked: msg.piiMasked,
          metadata,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          message?: Record<string, unknown>;
        };
        if (data.message) {
          return mapDbRowToMessage(data.message);
        }
      }
    } catch {
      // fallback handled by local upsert
    }
    return msg;
  },

  async updateMessageTranscriptLive(
    messageId: string,
    transcript: string
  ): Promise<void> {
    try {
      await fetch("/api/konsultasi/messages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: messageId, transcript }),
      });
    } catch {
      // ignore offline
    }
  },

  async patchSessionLive(params: {
    id: string;
    action: "extend_minutes" | "end_session" | "submit_rating" | "update_status";
    extendMinutes?: number;
    rating?: number;
    reviewText?: string;
    status?: string;
  }): Promise<Record<string, unknown> | null> {
    try {
      const res = await fetch("/api/konsultasi/sessions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          session?: Record<string, unknown>;
        };
        return data.session ?? null;
      }
    } catch {
      // ignore offline
    }
    return null;
  },

  async uploadConsultationMedia(params: {
    file: File;
    sessionId: string;
    kind: "voice" | "image" | "file" | "onboarding";
  }): Promise<{
    url: string;
    path: string;
    mime: string;
    size: number;
    name: string;
  } | null> {
    try {
      const fd = new FormData();
      fd.append("file", params.file);
      fd.append("sessionId", params.sessionId);
      fd.append("kind", params.kind);
      const res = await fetch("/api/konsultasi/upload", {
        method: "POST",
        body: fd,
      });
      if (res.ok) {
        const data = (await res.json()) as {
          url?: string;
          path?: string;
          mime?: string;
          size?: number;
          name?: string;
        };
        if (data.url) {
          return {
            url: data.url,
            path: data.path || "",
            mime: data.mime || params.file.type,
            size: data.size ?? params.file.size,
            name: data.name || params.file.name,
          };
        }
      }
    } catch {
      // fallback to local DataURL
    }
    return null;
  },

  async submitApplicationLive(
    app: Omit<AdvocateApplicationRecord, "id" | "submittedAt" | "status"> & {
      providerType?: "law_firm" | "individual";
      ktpaUrl?: string;
      basUrl?: string;
      lawFirmName?: string;
      practiceGroups?: string[];
      specialtyIds?: string[];
    }
  ): Promise<AdvocateApplicationRecord> {
    const localRec = this.submitApplication(app);
    try {
      await fetch("/api/konsultasi/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providerType: app.providerType || "individual",
          fullName: app.fullName,
          lawFirmName: app.lawFirmName,
          barAssociation: app.barAssociation,
          licenseNumber: app.licenseNumber,
          city: app.city,
          specialties: app.specialties,
          practiceGroups: app.practiceGroups,
          specialtyIds: app.specialtyIds,
          proposedRate30: app.proposedRate30,
          proposedRate60: app.proposedRate60,
          bankAccountInfo: app.bankAccountInfo,
          ktpaUrl: app.ktpaUrl,
          basUrl: app.basUrl,
        }),
      });
    } catch {
      // keep local fallback record
    }
    return localRec;
  },
};

export function mapDbRowToMessage(
  row: Record<string, unknown>
): ConsultationMessage {
  const rawType = String(row.message_type || "text");
  const kind: ConsultationMessageKind =
    rawType === "advice_card"
      ? "advisory_note"
      : rawType === "draft_bridge"
        ? "draft_recommendation"
        : (rawType as ConsultationMessageKind);

  const meta =
    row.metadata && typeof row.metadata === "object"
      ? (row.metadata as Record<string, unknown>)
      : {};

  const mediaUrl =
    typeof row.media_url === "string" && row.media_url ? row.media_url : undefined;

  return {
    id: String(row.id),
    sessionId: String(row.session_id),
    sender: (row.sender_role as ConsultationSenderRole) || "system",
    senderName: String(row.sender_name || "Sistem LexaNusa"),
    kind,
    text: String(row.content ?? ""),
    timestamp: String(row.created_at || new Date().toISOString()),
    read: true,
    audioDataUrl: kind === "voice" ? mediaUrl : undefined,
    audioDurationSec:
      typeof row.duration_seconds === "number"
        ? row.duration_seconds
        : undefined,
    audioTranscript:
      typeof row.transcript === "string" && row.transcript
        ? row.transcript
        : undefined,
    attachmentName:
      typeof row.media_name === "string" && row.media_name
        ? row.media_name
        : undefined,
    attachmentMime:
      typeof row.media_mime === "string" && row.media_mime
        ? row.media_mime
        : undefined,
    attachmentSizeBytes:
      typeof meta.attachmentSizeBytes === "number"
        ? meta.attachmentSizeBytes
        : undefined,
    attachmentDataUrl: kind === "image" || kind === "file" ? mediaUrl : undefined,
    piiMasked: Boolean(row.pdp_masked),
    advisoryLegalBasis: Array.isArray(meta.advisoryLegalBasis)
      ? (meta.advisoryLegalBasis as string[])
      : undefined,
    advisoryNextSteps: Array.isArray(meta.advisoryNextSteps)
      ? (meta.advisoryNextSteps as string[])
      : undefined,
    recommendedDocType:
      typeof meta.recommendedDocType === "string"
        ? meta.recommendedDocType
        : undefined,
    recommendedDraftPrompt:
      typeof meta.recommendedDraftPrompt === "string"
        ? meta.recommendedDraftPrompt
        : undefined,
  };
}

export function mapDbRowToSession(
  row: Record<string, unknown>,
  messages: ConsultationMessage[] = []
): ConsultationSession {
  const lawyerId = String(row.lawyer_id || "");
  const catalogLawyer = PARTNER_LAWYERS.find((l) => l.id === lawyerId);

  return {
    id: String(row.id),
    ticketNumber: String(row.ticket_code || row.id),
    lawyerId,
    lawyerName: String(
      row.lawyer_name || catalogLawyer?.name || "Advokat Mitra LexaNusa"
    ),
    lawyerFirm: String(
      row.lawyer_firm || catalogLawyer?.lawFirm || "Kantor Hukum Mitra"
    ),
    lawyerCity: catalogLawyer?.city || "Indonesia",
    lawyerBar: catalogLawyer?.barAssociation || "PERADI",
    packageId: (row.package_id as PricingPackageId) || "chat_30",
    packageName: String(row.package_name || "Konsultasi Cepat (30 Menit)"),
    durationMinutes: Number(row.duration_minutes || 30),
    lawyerFeeIdr: Number(row.price_idr || 0),
    platformFeeIdr: Number(row.platform_fee_idr || 0),
    totalIdr: Number(row.total_idr || 0),
    paymentMethod:
      (row.payment_method as ConsultationPaymentMethod) || "qris",
    clientName: String(row.client_name || "Klien LexaNusa"),
    caseTopic: String(row.case_topic || "Konsultasi Hukum"),
    opposingParty:
      typeof row.opposing_party === "string" && row.opposing_party
        ? row.opposing_party
        : undefined,
    conflictCheckStatus: "Bersih — Tidak Ditemukan Benturan Kepentingan",
    startedAt: String(row.started_at || new Date().toISOString()),
    expiresAt: String(
      row.expires_at || new Date(Date.now() + 30 * 60 * 1000).toISOString()
    ),
    status: row.status === "completed" ? "completed" : "active",
    rating: typeof row.rating === "number" ? row.rating : undefined,
    reviewText:
      typeof row.review_text === "string" && row.review_text
        ? row.review_text
        : undefined,
    messages,
  };
}
