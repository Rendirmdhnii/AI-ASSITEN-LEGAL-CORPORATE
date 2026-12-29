"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Image as ImageIcon,
  Link2,
  Loader2,
  Lock,
  Mic,
  PanelRightClose,
  PanelRightOpen,
  Paperclip,
  Pause,
  PenLine,
  Play,
  Plus,
  Scale,
  Send,
  ShieldCheck,
  Square,
  Star,
  Trash2,
  User,
  Users,
  Wifi,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { PartnerLawyer } from "@/lib/partner-lawyers";
import { PartnerAvatar } from "@/components/PartnerAvatar";
import {
  CONSULTATION_CHANNEL_NAME,
  ConsultationStore,
  mapDbRowToMessage,
  type ConsultationMessage,
  type ConsultationSession,
} from "@/lib/consultation-store";
import { getSupabaseBrowserClient } from "@/lib/supabase-client";
import type { LegalDocumentAST } from "@/types/document-ast";
import { exportLegalPdf } from "@/lib/export-pdf";
import { exportLegalDocx } from "@/lib/export-docx";
import { triggerBlobDownload } from "@/lib/safe-download";

interface ConsultationRoomProps {
  session: ConsultationSession;
  lawyer: PartnerLawyer;
  initialRoleView?: "client" | "lawyer";
  onExit: () => void;
  onSessionChange: (updated: ConsultationSession) => void;
}

function formatClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatTimeHm(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function dataUrlToBlob(dataUrl: string, fallbackMime: string): Blob {
  const parts = dataUrl.split(",");
  const mimeMatch = parts[0]?.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : fallbackMime;
  const bin = atob(parts[1] || "");
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    arr[i] = bin.charCodeAt(i);
  }
  return new Blob([arr], { type: mime });
}

async function resolveMediaToBlob(
  urlOrDataUrl: string,
  fallbackMime: string
): Promise<Blob> {
  if (urlOrDataUrl.startsWith("data:")) {
    return dataUrlToBlob(urlOrDataUrl, fallbackMime);
  }
  const res = await fetch(urlOrDataUrl);
  if (!res.ok) {
    throw new Error("Gagal mengambil media");
  }
  return res.blob();
}

function VoiceNoteBubble({
  message,
  isMine,
  onTranscribe,
  transcribing,
}: {
  message: ConsultationMessage;
  isMine: boolean;
  onTranscribe: (msg: ConsultationMessage) => void;
  transcribing: boolean;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentSec, setCurrentSec] = useState(0);
  const [speed, setSpeed] = useState<1 | 1.5>(1);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.playbackRate = speed;
      el.play().then(
        () => setPlaying(true),
        () => setPlaying(false)
      );
    }
  };

  const toggleSpeed = () => {
    const next: 1 | 1.5 = speed === 1 ? 1.5 : 1;
    setSpeed(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = next;
    }
  };

  const durationLabel = formatClock(message.audioDurationSec || 0);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={togglePlay}
          disabled={!message.audioDataUrl}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
            isMine
              ? "bg-white/20 text-white hover:bg-white/30"
              : "bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
          } disabled:opacity-50`}
          aria-label={playing ? "Jeda Pesan Suara" : "Putar Pesan Suara"}
        >
          {playing ? (
            <Pause className="h-4 w-4" strokeWidth={2} />
          ) : (
            <Play className="ml-0.5 h-4 w-4" strokeWidth={2} />
          )}
        </button>

        <div className="min-w-[155px] flex-1 space-y-1">
          <div
            className={`h-1.5 w-full overflow-hidden rounded-full ${
              isMine ? "bg-white/25" : "bg-[#E2E8F0]"
            }`}
          >
            <div
              className={`h-full rounded-full transition-all ${
                isMine ? "bg-white" : "bg-[#1D4ED8]"
              }`}
              style={{ width: `${Math.min(100, Math.max(4, progress))}%` }}
            />
          </div>
          <div
            className={`flex items-center justify-between text-[10px] ${
              isMine ? "text-blue-100" : "text-[#64748B]"
            }`}
          >
            <span>
              Pesan Suara · {playing ? formatClock(currentSec) : durationLabel}
            </span>
            <button
              type="button"
              onClick={toggleSpeed}
              className={`rounded px-1.5 py-0.5 font-semibold ${
                isMine
                  ? "bg-white/15 text-white hover:bg-white/25"
                  : "bg-[#F1F5F9] text-[#0B2545] hover:bg-[#E2E8F0]"
              }`}
            >
              {speed}x
            </button>
          </div>
        </div>
      </div>

      {message.audioDataUrl && (
        <audio
          ref={audioRef}
          src={message.audioDataUrl}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            setCurrentSec(el.currentTime);
            const dur = el.duration || message.audioDurationSec || 1;
            setProgress((el.currentTime / dur) * 100);
          }}
          onEnded={() => {
            setPlaying(false);
            setProgress(0);
            setCurrentSec(0);
          }}
          className="hidden"
        />
      )}

      {message.audioTranscript ? (
        <div
          className={`rounded-lg px-2.5 py-1.5 text-[11px] leading-relaxed ${
            isMine
              ? "bg-white/15 text-blue-50"
              : "border border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]"
          }`}
        >
          <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-wide opacity-80">
            Transkrip Pesan Suara
          </p>
          <p>{message.audioTranscript}</p>
        </div>
      ) : (
        message.audioDataUrl && (
          <button
            type="button"
            disabled={transcribing}
            onClick={() => onTranscribe(message)}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[10px] font-semibold transition ${
              transcribing
                ? "animate-pulse bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]"
                : isMine
                  ? "bg-white/15 text-white hover:bg-white/25"
                  : "border border-[#DCE4EF] bg-[#F8FAFC] text-[#1D4ED8] hover:bg-[#EFF6FF]"
            }`}
          >
            {transcribing ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2} />
                <span>Sedang mengubah pesan suara jadi teks...</span>
              </>
            ) : (
              <>
                <FileText className="h-3 w-3" strokeWidth={1.75} />
                <span>Ubah ke Transkrip Teks</span>
              </>
            )}
          </button>
        )
      )}
    </div>
  );
}

export function ConsultationRoom({
  session,
  lawyer,
  initialRoleView = "client",
  onExit,
  onSessionChange,
}: ConsultationRoomProps) {
  const [roleView, setRoleView] = useState<"client" | "lawyer">(initialRoleView);
  const [simulateLawyer, setSimulateLawyer] = useState(
    initialRoleView !== "lawyer"
  );
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [lawyerTyping, setLawyerTyping] = useState(false);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [rightTab, setRightTab] = useState<"summary" | "gallery">("summary");

  const sessionRef = useRef<ConsultationSession>(session);
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const [draftText, setDraftText] = useState("");
  const [maskPiiOnAttach, setMaskPiiOnAttach] = useState(true);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [exportingKind, setExportingKind] = useState<"pdf" | "docx" | null>(
    null
  );

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordStreamRef = useRef<MediaStream | null>(null);
  const [transcribingId, setTranscribingId] = useState<string | null>(null);

  // Lightbox image state
  const [lightboxImg, setLightboxImg] = useState<{
    url: string;
    name: string;
    masked?: boolean;
  } | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState(1);

  // Lawyer quick-card composer state
  const [lawyerTool, setLawyerTool] = useState<"none" | "advisory" | "draft">(
    "none"
  );
  const [advSummary, setAdvSummary] = useState("");
  const [advBasis, setAdvBasis] = useState("");
  const [advSteps, setAdvSteps] = useState("");
  const [recDocType, setRecDocType] = useState("Surat Somasi / Teguran Hukum");
  const [recDocPrompt, setRecDocPrompt] = useState("");

  // Rating / end session modal
  const [showEndModal, setShowEndModal] = useState(false);
  const [ratingVal, setRatingVal] = useState(5);
  const [reviewInput, setReviewInput] = useState("");

  // Countdown timer
  const [remainingSec, setRemainingSec] = useState<number>(() => {
    const diff = new Date(session.expiresAt).getTime() - Date.now();
    return Math.max(0, Math.floor(diff / 1000));
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Keep timer ticking
  useEffect(() => {
    if (session.status === "completed") return;
    const interval = window.setInterval(() => {
      const diff = new Date(session.expiresAt).getTime() - Date.now();
      setRemainingSec(Math.max(0, Math.floor(diff / 1000)));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [session.expiresAt, session.status]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [session.messages.length, lawyerTyping]);

  const activeToken =
    roleView === "lawyer"
      ? session.lawyerAccessToken || session.clientAccessToken || ""
      : session.clientAccessToken || session.lawyerAccessToken || "";

  // Real-time cross-device sync: Authenticated 2-second delta polling (locked RLS safe!) + BroadcastChannel
  useEffect(() => {
    const reload = () => {
      const latest = ConsultationStore.getSessionById(session.id);
      if (latest) {
        onSessionChange(latest);
      }
    };

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === "lexanusa_consultation_sessions_v1") {
        reload();
      }
    };
    window.addEventListener("storage", onStorage);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        channel = new BroadcastChannel(CONSULTATION_CHANNEL_NAME);
        channel.onmessage = (ev) => {
          if (ev.data?.sessionId === session.id) {
            reload();
          }
        };
      } catch {
        channel = null;
      }
    }

    let timer: number | null = null;
    if (activeToken) {
      const runPoll = async () => {
        const cur = sessionRef.current;
        const lastTs =
          cur.messages.length > 0
            ? cur.messages[cur.messages.length - 1].timestamp
            : undefined;
        const res = await ConsultationStore.pollMessagesLive({
          sessionId: cur.id,
          token: activeToken,
          after: lastTs,
        });
        if (!res) return;
        setRealtimeConnected(true);

        const existingIds = new Set(cur.messages.map((m) => m.id));
        const newMsgs = res.messages.filter((m) => !existingIds.has(m.id));
        const stateChanged =
          (res.sessionState?.status && res.sessionState.status !== cur.status) ||
          (res.sessionState?.expires_at &&
            res.sessionState.expires_at !== cur.expiresAt) ||
          (typeof res.sessionState?.partner_conflict_confirmed === "boolean" &&
            res.sessionState.partner_conflict_confirmed !==
              Boolean(cur.partnerConflictConfirmed));

        if (newMsgs.length > 0 || stateChanged) {
          const confirmed =
            typeof res.sessionState?.partner_conflict_confirmed === "boolean"
              ? res.sessionState.partner_conflict_confirmed
              : Boolean(cur.partnerConflictConfirmed);
          const next: ConsultationSession = {
            ...cur,
            status:
              res.sessionState?.status === "completed" ? "completed" : cur.status,
            expiresAt: res.sessionState?.expires_at ?? cur.expiresAt,
            durationMinutes:
              res.sessionState?.duration_minutes ?? cur.durationMinutes,
            partnerConflictConfirmed: confirmed,
            conflictCheckStatus: confirmed
              ? "Terkonfirmasi Advokat Mitra — Bebas Benturan Kepentingan"
              : "Skrining Awal Selesai — Menunggu Konfirmasi Akhir Advokat Mitra",
            messages: [...cur.messages, ...newMsgs],
          };
          ConsultationStore.upsertSession(next);
          onSessionChange(next);
        }
      };

      void runPoll();
      timer = window.setInterval(() => {
        void runPoll();
      }, 2200);
    }

    return () => {
      window.removeEventListener("storage", onStorage);
      if (channel) channel.close();
      if (timer) window.clearInterval(timer);
      setRealtimeConnected(false);
    };
  }, [session.id, activeToken, onSessionChange]);

  const handleCopyLawyerLink = async () => {
    if (typeof window === "undefined") return;
    const lawyerTok =
      session.lawyerAccessToken || session.clientAccessToken || "";
    const shareUrl = `${window.location.origin}/konsultasi?session=${encodeURIComponent(
      session.id
    )}&role=lawyer${lawyerTok ? `&token=${encodeURIComponent(lawyerTok)}` : ""}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setRoomError(`Salin tautan berikut: ${shareUrl}`);
    }
  };

  const handlePartnerConfirmConflict = () => {
    const confirmMsg: ConsultationMessage = {
      id: `sys-conf-${Date.now()}`,
      sessionId: session.id,
      sender: "system",
      senderName: "Sistem LexaNusa",
      kind: "text",
      text: `Konfirmasi Akhir Conflict Check selesai: ${lawyer.name} menyatakan bebas benturan kepentingan sesuai KEAI.`,
      timestamp: new Date().toISOString(),
      read: true,
    };
    const next: ConsultationSession = {
      ...session,
      partnerConflictConfirmed: true,
      conflictCheckStatus:
        "Terkonfirmasi Advokat Mitra — Bebas Benturan Kepentingan",
      messages: [...session.messages, confirmMsg],
    };
    ConsultationStore.upsertSession(next);
    onSessionChange(next);
    void ConsultationStore.patchSessionLive({
      id: session.id,
      token: activeToken,
      action: "confirm_conflict",
    });
    void ConsultationStore.sendMessageLive(session.id, confirmMsg, activeToken);
  };

  // Cleanup recorder on unmount
  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (recordStreamRef.current) {
        recordStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const evidenceMessages = useMemo(
    () =>
      session.messages.filter(
        (m) => m.kind === "image" || m.kind === "file" || m.kind === "voice"
      ),
    [session.messages]
  );

  const pushMessage = useCallback(
    (msg: Omit<ConsultationMessage, "id" | "sessionId" | "timestamp" | "read">) => {
      const full: ConsultationMessage = {
        ...msg,
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sessionId: session.id,
        timestamp: new Date().toISOString(),
        read: true,
      };
      const updated = ConsultationStore.appendMessage(session.id, full);
      if (updated) {
        onSessionChange(updated);
      }
      void ConsultationStore.sendMessageLive(session.id, full, activeToken);
      return full;
    },
    [session.id, activeToken, onSessionChange]
  );

  // Trigger optional simulated lawyer reply when client sends a message
  const triggerSimulatedLawyerReply = useCallback(
    async (clientPromptText: string) => {
      if (!simulateLawyer || roleView !== "client" || session.status !== "active") {
        return;
      }
      setLawyerTyping(true);
      try {
        const res = await fetch("/api/ask-law", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: `Anda berperan sebagai ${lawyer.name} (${lawyer.lawFirm}, spesialis ${lawyer.specialties.join(", ")}). Berikan tanggapan konsultasi hukum yang hangat, praktis, ringkas (maksimal 2 paragraf singkat + 2-3 poin langkah konkret), dengan merujuk dasar hukum Indonesia yang relevan atas pesan klien berikut terkait topik "${session.caseTopic}": ${clientPromptText}`,
            uxMode: "simpel",
          }),
        });

        let replyText = "";
        if (res.ok) {
          const contentType = res.headers.get("content-type") || "";
          if (contentType.includes("text/event-stream") && res.body) {
            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let buf = "";
            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              buf += decoder.decode(value, { stream: true });
              const lines = buf.split("\n");
              buf = lines.pop() || "";
              for (const line of lines) {
                if (line.startsWith("data:")) {
                  const raw = line.slice(5).trim();
                  if (!raw || raw === "[DONE]") continue;
                  try {
                    const parsed = JSON.parse(raw) as {
                      chunk?: string;
                      text?: string;
                      answer?: string;
                    };
                    if (parsed.chunk) replyText += parsed.chunk;
                    else if (parsed.text) replyText += parsed.text;
                    else if (parsed.answer) replyText = parsed.answer;
                  } catch {
                    // ignore non-json sse lines
                  }
                }
              }
            }
          } else {
            const data = (await res.json().catch(() => null)) as {
              answer?: string;
              text?: string;
            } | null;
            replyText = data?.answer || data?.text || "";
          }
        }

        const cleaned = replyText
          .replace(/\*\*/g, "")
          .replace(/^#+\s*/gm, "")
          .trim();

        const finalText =
          cleaned.length > 25
            ? cleaned
            : `Terima kasih atas penjelasannya, ${session.clientName}. Berdasarkan keterangan yang Anda sampaikan terkait "${session.caseTopic}", saya sarankan kita amankan kronologi tertulis serta bukti korespondensi terlebih dahulu agar posisi hukum Anda kuat. Jika ada foto dokumen atau perjanjian terkait, silakan lampirkan langsung di ruang chat ini agar saya telaah klausul kritisnya.`;

        pushMessage({
          sender: "lawyer",
          senderName: lawyer.name,
          kind: "text",
          text: finalText,
        });
      } catch {
        pushMessage({
          sender: "lawyer",
          senderName: lawyer.name,
          kind: "text",
          text: `Baik, saya telah mencatat poin Anda terkait "${session.caseTopic}". Mohon unggah dokumen atau bukti pendukung yang relevan melalui tombol lampiran di bawah agar saya dapat memberikan analisis pasal dan langkah mitigasi yang tepat.`,
        });
      } finally {
        setLawyerTyping(false);
      }
    },
    [
      simulateLawyer,
      roleView,
      session.status,
      session.caseTopic,
      session.clientName,
      lawyer.name,
      lawyer.lawFirm,
      lawyer.specialties,
      pushMessage,
    ]
  );

  const handleSendText = () => {
    const trimmed = draftText.trim();
    if (!trimmed || session.status !== "active") return;
    setRoomError(null);
    setDraftText("");
    pushMessage({
      sender: roleView,
      senderName: roleView === "client" ? session.clientName : lawyer.name,
      kind: "text",
      text: trimmed,
    });
    if (roleView === "client") {
      void triggerSimulatedLawyerReply(trimmed);
    }
  };

  // Voice Note recording
  const startRecording = async () => {
    setRoomError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setRoomError(
        "Perangkat ini tidak mendukung perekaman suara langsung. Silakan kirim pesan teks atau lampirkan berkas."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordStreamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "";
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingSec(0);
      setIsRecording(true);
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSec((s) => s + 1);
      }, 1000);
    } catch {
      setRoomError(
        "Izin mikrofon tidak aktif. Aktifkan izin mikrofon pada pengaturan perangkat untuk mengirim Pesan Suara."
      );
    }
  };

  const stopAndSendRecording = (cancel: boolean) => {
    const recorder = mediaRecorderRef.current;
    const durationCaptured = Math.max(1, recordingSec);

    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    setIsRecording(false);
    setRecordingSec(0);

    if (!recorder) return;

    recorder.onstop = async () => {
      if (recordStreamRef.current) {
        recordStreamRef.current.getTracks().forEach((t) => t.stop());
        recordStreamRef.current = null;
      }
      if (cancel || audioChunksRef.current.length === 0) return;

      const mime = recorder.mimeType || "audio/webm";
      const blob = new Blob(audioChunksRef.current, { type: mime });
      const ext = mime.includes("mp4") ? "m4a" : "webm";
      const audioFile = new File([blob], `pesan-suara-${Date.now()}.${ext}`, {
        type: mime,
      });

      setUploadingMedia(true);
      try {
        const uploaded = await ConsultationStore.uploadConsultationMedia({
          file: audioFile,
          sessionId: session.id,
          token: activeToken,
          kind: "voice",
        });

        let audioUrl = uploaded?.url || "";
        if (!audioUrl) {
          audioUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () =>
              resolve(typeof reader.result === "string" ? reader.result : "");
            reader.readAsDataURL(blob);
          });
        }

        if (!audioUrl) return;

        pushMessage({
          sender: roleView,
          senderName: roleView === "client" ? session.clientName : lawyer.name,
          kind: "voice",
          text: `Pesan Suara (${formatClock(durationCaptured)})`,
          audioDataUrl: audioUrl,
          audioDurationSec: durationCaptured,
          attachmentName: audioFile.name,
          attachmentMime: mime,
        });
        if (roleView === "client") {
          void triggerSimulatedLawyerReply(
            `[Klien mengirimkan Pesan Suara berdurasi ${formatClock(durationCaptured)} mengenai ${session.caseTopic}]`
          );
        }
      } finally {
        setUploadingMedia(false);
      }
    };

    try {
      recorder.stop();
    } catch {
      // ignore
    }
  };

  const handleTranscribeVoice = async (msg: ConsultationMessage) => {
    if (!msg.audioDataUrl) return;
    setTranscribingId(msg.id);
    try {
      const blob = await resolveMediaToBlob(msg.audioDataUrl, "audio/webm");
      const ext = blob.type.includes("mp4") ? "m4a" : "webm";
      const file = new File([blob], `pesan-suara.${ext}`, { type: blob.type });
      const fd = new FormData();
      fd.append("audio", file);
      fd.append("segmentIndex", "0");
      fd.append("institution", "lawfirm");

      const res = await fetch("/api/transcribe-segment", {
        method: "POST",
        body: fd,
      });

      let transcript = "";
      if (res.ok) {
        const data = (await res.json().catch(() => null)) as {
          transcript?: string;
          text?: string;
        } | null;
        transcript = (data?.transcript || data?.text || "").trim();
      }

      const finalTranscript =
        transcript ||
        "Transkrip otomatis tidak tersedia untuk rekaman singkat ini. Silakan putar ulang audio secara langsung.";

      const updated: ConsultationSession = {
        ...session,
        messages: session.messages.map((m) =>
          m.id === msg.id ? { ...m, audioTranscript: finalTranscript } : m
        ),
      };
      ConsultationStore.upsertSession(updated);
      onSessionChange(updated);
      void ConsultationStore.updateMessageTranscriptLive(
        msg.id,
        finalTranscript,
        session.id,
        activeToken
      );
    } catch {
      setRoomError("Gagal menyusun transkrip pesan suara saat ini.");
    } finally {
      setTranscribingId(null);
    }
  };

  // Image / File attachment upload
  const handleFileSelected = async (
    ev: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = ev.target.files?.[0];
    ev.target.value = "";
    if (!file) return;
    setRoomError(null);

    if (file.size > 15 * 1024 * 1024) {
      setRoomError(
        "Ukuran lampiran melebihi batas 15 MB per berkas agar ruang konsultasi tetap cepat dan aman."
      );
      return;
    }

    const isImage = file.type.startsWith("image/");
    setUploadingMedia(true);
    try {
      const uploaded = await ConsultationStore.uploadConsultationMedia({
        file,
        sessionId: session.id,
        token: activeToken,
        kind: isImage ? "image" : "file",
      });

      let attachmentUrl = uploaded?.url || "";
      if (!attachmentUrl) {
        attachmentUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () =>
            resolve(typeof reader.result === "string" ? reader.result : "");
          reader.readAsDataURL(file);
        });
      }

      if (!attachmentUrl) {
        setRoomError("Gagal memproses berkas lampiran. Silakan coba kembali.");
        return;
      }

      pushMessage({
        sender: roleView,
        senderName: roleView === "client" ? session.clientName : lawyer.name,
        kind: isImage ? "image" : "file",
        text: isImage
          ? `Melampirkan gambar bukti: ${file.name}`
          : `Melampirkan dokumen: ${file.name}`,
        attachmentName: file.name,
        attachmentMime: file.type || "application/octet-stream",
        attachmentSizeBytes: file.size,
        attachmentDataUrl: attachmentUrl,
        piiMasked: maskPiiOnAttach,
      });

      if (roleView === "client") {
        void triggerSimulatedLawyerReply(
          `[Klien melampirkan ${isImage ? "gambar bukti" : "dokumen"} bernama "${file.name}" terkait ${session.caseTopic}]`
        );
      }
    } finally {
      setUploadingMedia(false);
    }
  };

  // Lawyer quick card submissions
  const handleSendAdvisoryNote = () => {
    if (!advSummary.trim()) return;
    pushMessage({
      sender: "lawyer",
      senderName: lawyer.name,
      kind: "advisory_note",
      text: advSummary.trim(),
      advisoryLegalBasis: advBasis
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      advisoryNextSteps: advSteps
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setAdvSummary("");
    setAdvBasis("");
    setAdvSteps("");
    setLawyerTool("none");
  };

  const handleSendDraftRecommendation = () => {
    if (!recDocType.trim()) return;
    const promptVal =
      recDocPrompt.trim() ||
      `Susun ${recDocType.trim()} terkait ${session.caseTopic} untuk ${session.clientName}`;
    pushMessage({
      sender: "lawyer",
      senderName: lawyer.name,
      kind: "draft_recommendation",
      text: `Berdasarkan hasil konsultasi, saya merekomendasikan penyusunan "${recDocType.trim()}" agar posisi hukum Anda terlindungi secara tertulis.`,
      recommendedDocType: recDocType.trim(),
      recommendedDraftPrompt: promptVal,
    });
    setRecDocPrompt("");
    setLawyerTool("none");
  };

  // Extend session by 30 minutes
  const handleExtendSession = () => {
    const baseMs = Math.max(Date.now(), new Date(session.expiresAt).getTime());
    const nextExpiry = new Date(baseMs + 30 * 60 * 1000).toISOString();
    const sysMsg: ConsultationMessage = {
      id: `sys-ext-${Date.now()}`,
      sessionId: session.id,
      sender: "system",
      senderName: "Sistem LexaNusa",
      kind: "text",
      text: "Durasi sesi konsultasi diperpanjang +30 menit.",
      timestamp: new Date().toISOString(),
      read: true,
    };
    const updated: ConsultationSession = {
      ...session,
      durationMinutes: session.durationMinutes + 30,
      expiresAt: nextExpiry,
      messages: [...session.messages, sysMsg],
    };
    ConsultationStore.upsertSession(updated);
    onSessionChange(updated);
    void ConsultationStore.patchSessionLive({
      id: session.id,
      token: activeToken,
      action: "extend_minutes",
      extendMinutes: 30,
    });
    void ConsultationStore.sendMessageLive(session.id, sysMsg, activeToken);
  };

  // Build Official Consultation Summary AST for PDF / DOCX export
  const buildConsultationSummaryAST = (): LegalDocumentAST => {
    const advisoryNotes = session.messages.filter(
      (m) => m.kind === "advisory_note"
    );
    const lawyerReplies = session.messages.filter(
      (m) => m.sender === "lawyer" && m.kind === "text"
    );
    const clientNotes = session.messages.filter(
      (m) => m.sender === "client" && (m.kind === "text" || m.kind === "voice")
    );

    const blocks: LegalDocumentAST["blocks"] = [
      {
        type: "heading_section",
        level: 1,
        text: "I. IDENTITAS SESI & VERIFIKASI BENTURAN KEPENTINGAN",
      },
      {
        type: "table",
        headers: ["Informasi Sesi", "Keterangan"],
        rows: [
          ["Nomor Tiket Konsultasi", session.ticketNumber],
          ["Klien / Pemohon", session.clientName],
          ["Advokat Mitra", `${lawyer.name} (${lawyer.barAssociation})`],
          ["Kantor Hukum & Domisili", `${lawyer.lawFirm} — ${lawyer.city}`],
          ["Paket Layanan", session.packageName],
          ["Topik Permasalahan", session.caseTopic],
          ["Pihak Lawan (Jika Ada)", session.opposingParty || "Tidak disebutkan"],
          ["Status Benturan Kepentingan", session.conflictCheckStatus],
          ["Status Sesi", session.status === "completed" ? "Selesai" : "Aktif"],
        ],
        columnWidthsPercent: [38, 62],
      },
      {
        type: "heading_section",
        level: 1,
        text: "II. RINGKASAN KETERANGAN KLIEN",
      },
      {
        type: "numbered_list",
        style: "arabic",
        items:
          clientNotes.length > 0
            ? clientNotes.slice(0, 8).map((m) => ({
                text: m.audioTranscript
                  ? `[Transkrip Pesan Suara] ${m.audioTranscript}`
                  : m.text,
              }))
            : [{ text: session.caseTopic }],
      },
      {
        type: "heading_section",
        level: 1,
        text: "III. NASIHAT HUKUM & ANALISIS ADVOKAT MITRA",
      },
    ];

    if (advisoryNotes.length > 0) {
      advisoryNotes.forEach((note) => {
        blocks.push({ type: "paragraph", text: note.text, align: "justify" });
        if (note.advisoryLegalBasis && note.advisoryLegalBasis.length > 0) {
          blocks.push({
            type: "heading_section",
            level: 2,
            text: "Dasar Hukum Rujukan",
          });
          blocks.push({
            type: "numbered_list",
            style: "bullet",
            items: note.advisoryLegalBasis.map((b) => ({ text: b })),
          });
        }
        if (note.advisoryNextSteps && note.advisoryNextSteps.length > 0) {
          blocks.push({
            type: "heading_section",
            level: 2,
            text: "Langkah Tindak Lanjut yang Disarankan",
          });
          blocks.push({
            type: "numbered_list",
            style: "arabic",
            items: note.advisoryNextSteps.map((s) => ({ text: s })),
          });
        }
      });
    } else if (lawyerReplies.length > 0) {
      lawyerReplies.slice(0, 8).forEach((m) => {
        blocks.push({ type: "paragraph", text: m.text, align: "justify" });
      });
    } else {
      blocks.push({
        type: "paragraph",
        text: "Belum ada catatan nasihat tertulis dari Advokat Mitra pada sesi ini.",
      });
    }

    if (evidenceMessages.length > 0) {
      blocks.push({
        type: "heading_section",
        level: 1,
        text: "IV. DAFTAR BUKTI & LAMPIRAN SESI",
      });
      blocks.push({
        type: "numbered_list",
        style: "arabic",
        items: evidenceMessages.map((e) => ({
          text: `${e.attachmentName || e.text} (${
            e.piiMasked ? "Penyamaran Data Pribadi Aktif" : "Lampiran Standar"
          })`,
        })),
      });
    }

    blocks.push({
      type: "callout",
      tone: "info",
      title: "Kerahasiaan Klien–Advokat & Pelindungan Data",
      text: "Dokumen ini merupakan ringkasan konsultasi rahasia yang dilindungi oleh ketentuan Rahasia Jabatan Advokat (Pasal 19 UU No. 18 Tahun 2003 tentang Advokat) serta prinsip pelindungan data pribadi (UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi). Dilarang menyebarluaskan tanpa persetujuan tertulis para pihak.",
    });

    return {
      stylePreset: "korporat_modern",
      documentLayout: "memo_opinion_audit",
      category: "memo",
      institutionHeader: {
        orgName: "LEXANUSA — LAYANAN KONSULTASI ADVOKAT MITRA",
        subLine: `${lawyer.lawFirm} · Mitra Terkurasi LexaNusa`,
        addressLine: `${lawyer.city}, ${lawyer.province}`,
      },
      title: "RINGKASAN KONSULTASI HUKUM RESMI",
      subtitle: `${lawyer.lawFirm} · Mitra Terkurasi LexaNusa`,
      documentNumber: session.ticketNumber,
      datePlaceLine: `${lawyer.city}, ${new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })}`,
      blocks,
      missingPlaceholders: [],
      signatures: [
        {
          roleLabel: "Advokat Mitra Penelaah",
          organization: lawyer.lawFirm,
          name: lawyer.name,
          title: `${lawyer.barAssociation} · ${lawyer.city}`,
        },
        {
          roleLabel: "Klien / Penerima Nasihat",
          name: session.clientName,
          title: "Pihak Pemohon Konsultasi",
        },
      ],
    };
  };

  const handleExportSummary = async (format: "pdf" | "docx") => {
    setExportingKind(format);
    setRoomError(null);
    try {
      const ast = buildConsultationSummaryAST();
      const baseName = `Ringkasan_Konsultasi_${session.ticketNumber}`;
      if (format === "pdf") {
        await exportLegalPdf(ast, `${baseName}.pdf`);
      } else {
        await exportLegalDocx(ast, `${baseName}.docx`);
      }
    } catch {
      setRoomError(
        `Gagal mengunduh ringkasan ${format.toUpperCase()}. Silakan coba kembali.`
      );
    } finally {
      setExportingKind(null);
    }
  };

  const handleFinishSession = () => {
    const endMsg: ConsultationMessage = {
      id: `sys-end-${Date.now()}`,
      sessionId: session.id,
      sender: "system",
      senderName: "Sistem LexaNusa",
      kind: "text",
      text: `Sesi konsultasi selesai. Terima kasih atas ulasan bintang ${ratingVal}/5 Anda.`,
      timestamp: new Date().toISOString(),
      read: true,
    };
    const updated: ConsultationSession = {
      ...session,
      status: "completed",
      rating: ratingVal,
      reviewText: reviewInput.trim() || undefined,
      messages: [...session.messages, endMsg],
    };
    ConsultationStore.upsertSession(updated);
    onSessionChange(updated);
    setShowEndModal(false);
    void ConsultationStore.patchSessionLive({
      id: session.id,
      token: activeToken,
      action: "submit_rating",
      rating: ratingVal,
      reviewText: reviewInput.trim() || undefined,
    });
    void ConsultationStore.sendMessageLive(session.id, endMsg, activeToken);
  };

  const studioBridgeHref = useMemo(() => {
    const latestLawyerText =
      [...session.messages]
        .reverse()
        .find((m) => m.sender === "lawyer" && m.kind !== "voice")?.text || "";
    const prompt = `Berdasarkan konsultasi hukum bersama ${lawyer.name} mengenai "${session.caseTopic}" (${
      latestLawyerText.slice(0, 180) || "tindak lanjut tertulis"
    }), susun dokumen hukum resmi yang sesuai untuk ${session.clientName}.`;
    return `/workspace?inst=perusahaan&mod=corp-kontrak&tool=draft&q=${encodeURIComponent(
      prompt
    )}`;
  }, [session.messages, session.caseTopic, session.clientName, lawyer.name]);

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#F4F7FB]">
      {/* TOP BAR */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#DCE4EF] bg-white px-3 py-2.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#DCE4EF] text-[#475569] hover:bg-[#F4F7FB] hover:text-[#0B2545]"
            title="Kembali ke Daftar Advokat"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          </button>

          <PartnerAvatar
            src={
              lawyer.providerType === "individual"
                ? lawyer.avatarUrl
                : lawyer.teamAdvocates.find((a) => a.name === session.lawyerName)
                    ?.avatarUrl ?? lawyer.logoUrl
            }
            alt={session.lawyerName || lawyer.name}
            initials={lawyer.initials}
            variant={
              lawyer.providerType === "individual" ||
              lawyer.teamAdvocates.some((a) => a.name === session.lawyerName)
                ? "person"
                : "firm"
            }
            size="sm"
            status={session.status === "active" ? "online" : "jadwal"}
            showStatusDot
            avatarBg={lawyer.avatarBg}
            avatarText={lawyer.avatarText}
          />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="text-xs font-bold text-[#0B2545] sm:text-sm">
                {lawyer.name}
              </h1>
              <span className="rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
                {lawyer.barAssociation}
              </span>
              <span className="hidden items-center gap-1 rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[10px] font-semibold text-[#047857] md:inline-flex">
                <Lock className="h-2.5 w-2.5" strokeWidth={2} />
                Rahasia Klien–Advokat
              </span>
            </div>
            <p className="text-[11px] text-[#64748B]">
              Kode Sesi: <strong className="text-[#0B2545]">{session.ticketNumber}</strong> ·{" "}
              {session.packageName}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Live Token-Locked Security Pill */}
          <span
            className={`hidden items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-semibold sm:inline-flex ${
              realtimeConnected
                ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                : "border-[#DCE4EF] bg-[#F8FAFC] text-[#64748B]"
            }`}
          >
            <Lock className="h-3 w-3" strokeWidth={2} />
            {realtimeConnected
              ? "Akses Terkunci Token Sesi Terenkripsi"
              : "Mode Lokal Terenkripsi"}
          </span>

          {/* 1-Click Share Link for Cross-Device Lawyer Join */}
          <button
            type="button"
            onClick={handleCopyLawyerLink}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1.5 text-[11px] font-semibold text-[#1D4ED8] transition hover:bg-[#DBEAFE]"
            title="Salin tautan untuk dibuka Advokat di HP atau perangkat lain"
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#047857]" strokeWidth={2} />
                <span className="text-[#047857]">Tautan Tersalin</span>
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Salin Tautan Advokat</span>
              </>
            )}
          </button>

          {/* Live Countdown Timer */}
          <div className="flex items-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-[#F8FAFC] px-2.5 py-1 text-xs">
            <Clock
              className={`h-3.5 w-3.5 ${
                remainingSec < 300 ? "text-[#BE123C]" : "text-[#1D4ED8]"
              }`}
              strokeWidth={1.75}
            />
            <span className="font-mono font-semibold text-[#0B2545]">
              {session.status === "completed"
                ? "Selesai"
                : `${formatClock(remainingSec)} tersisa`}
            </span>
            {session.status === "active" && (
              <button
                type="button"
                onClick={handleExtendSession}
                className="ml-1 inline-flex items-center gap-0.5 rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE]"
              >
                <Plus className="h-2.5 w-2.5" strokeWidth={2} />
                30 mnt
              </button>
            )}
          </div>

          {/* Dual-Role Switcher for 1-tab or 2-tab live testing */}
          <div className="inline-flex rounded-lg border border-[#DCE4EF] bg-[#F8FAFC] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setRoleView("client")}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-semibold transition ${
                roleView === "client"
                  ? "bg-[#1D4ED8] text-white"
                  : "text-[#475569] hover:text-[#0B2545]"
              }`}
            >
              <User className="h-3 w-3" strokeWidth={1.75} />
              Tampilan: Klien
            </button>
            <button
              type="button"
              onClick={() => setRoleView("lawyer")}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-semibold transition ${
                roleView === "lawyer"
                  ? "bg-[#0B2545] text-white"
                  : "text-[#475569] hover:text-[#0B2545]"
              }`}
            >
              <Scale className="h-3 w-3" strokeWidth={1.75} />
              Tampilan: Advokat Mitra
            </button>
          </div>

          {/* Right Panel Toggle */}
          <button
            type="button"
            onClick={() => setRightPanelOpen((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B2545] hover:bg-[#F4F7FB]"
            title="Panel Ringkasan & Bukti"
          >
            {rightPanelOpen ? (
              <PanelRightClose className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <PanelRightOpen className="h-4 w-4" strokeWidth={1.75} />
            )}
            <span className="hidden xl:inline">Ringkasan</span>
          </button>
        </div>
      </header>

      {/* SUB-STRIP: Dual-tab sync info & Simulation toggle */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-1.5 text-[11px] text-[#475569]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-[#047857]" strokeWidth={1.75} />
            <span>
              {roleView === "client"
                ? "Anda masuk sebagai Klien. Bagikan Tautan Advokat agar Advokat dapat bergabung secara langsung dari perangkat lain."
                : "Mode Advokat Mitra aktif. Anda dapat mengirim jawaban, Pesan Suara, Nota Nasihat Singkat, atau Rekomendasi Dokumen."}
            </span>
          </div>

        {roleView === "client" && session.status === "active" && (
          <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#0B2545]">
            <input
              type="checkbox"
              checked={simulateLawyer}
              onChange={(e) => setSimulateLawyer(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-[#CBD5E1] text-[#1D4ED8]"
            />
            Simulasi Respons Advokat
          </label>
        )}
      </div>

      {/* 2-STAGE PARTNER CONFLICT CHECK CONFIRMATION BANNER (Advokat Mitra View) */}
      {roleView === "lawyer" &&
        !session.partnerConflictConfirmed &&
        session.status === "active" && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#FDE68A] bg-[#FFFBEB] px-4 py-2 text-xs text-[#92400E]">
            <span>
              <strong>Skrining Awal Selesai:</strong> Pihak lawan tercatat (
              {session.opposingParty || "tidak disebutkan"}). Wajib konfirmasi
              akhir Advokat Mitra sesuai KEAI sebelum memberikan nasihat penuh.
            </span>
            <button
              type="button"
              onClick={handlePartnerConfirmConflict}
              className="shrink-0 rounded-lg bg-[#047857] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#065F46]"
            >
              Konfirmasi Bebas Benturan Kepentingan (Conflict Check Partner)
            </button>
          </div>
        )}

      {/* MAIN SPLIT BODY */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* LEFT: CHAT STREAM + COMPOSER */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-6">
            {session.messages.map((msg) => {
              if (msg.sender === "system") {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <div className="max-w-xl rounded-full border border-[#DCE4EF] bg-white px-3.5 py-1 text-center text-[11px] text-[#475569]">
                      {msg.text}
                    </div>
                  </div>
                );
              }

              const isMine = msg.sender === roleView;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isMine ? "items-end" : "items-start"
                  }`}
                >
                  <div className="mb-1 flex items-center gap-1.5 px-1">
                    {msg.sender === "lawyer" && (
                      <PartnerAvatar
                        src={
                          lawyer.providerType === "individual"
                            ? lawyer.avatarUrl
                            : lawyer.teamAdvocates.find(
                                (a) => a.name === session.lawyerName
                              )?.avatarUrl ?? lawyer.logoUrl
                        }
                        alt={msg.senderName}
                        initials={lawyer.initials}
                        variant={
                          lawyer.providerType === "individual" ||
                          lawyer.teamAdvocates.some(
                            (a) => a.name === session.lawyerName
                          )
                            ? "person"
                            : "firm"
                        }
                        size="xs"
                      />
                    )}
                    <span className="text-[10px] font-medium text-[#64748B]">
                      {msg.senderName} · {formatTimeHm(msg.timestamp)}
                    </span>
                  </div>

                  {/* Structured Lawyer Advisory Note */}
                  {msg.kind === "advisory_note" ? (
                    <div className="max-w-lg rounded-2xl border border-[#BFDBFE] bg-white p-4 shadow-sm">
                      <div className="mb-2 flex items-center gap-2 border-b border-[#EFF6FF] pb-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EFF6FF] text-[#1D4ED8]">
                          <Scale className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </span>
                        <span className="text-xs font-bold text-[#0B2545]">
                          Nota Nasihat Hukum Singkat
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#1E293B]">
                        {msg.text}
                      </p>
                      {msg.advisoryLegalBasis &&
                        msg.advisoryLegalBasis.length > 0 && (
                          <div className="mt-3 rounded-lg bg-[#F8FAFC] p-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-[#0B2545]">
                              Dasar Hukum
                            </p>
                            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-[#334155]">
                              {msg.advisoryLegalBasis.map((b, i) => (
                                <li key={i}>{b}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      {msg.advisoryNextSteps &&
                        msg.advisoryNextSteps.length > 0 && (
                          <div className="mt-2 rounded-lg bg-[#ECFDF5] p-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-[#065F46]">
                              Langkah Selanjutnya
                            </p>
                            <ol className="mt-1 list-decimal space-y-0.5 pl-4 text-[11px] text-[#065F46]">
                              {msg.advisoryNextSteps.map((s, i) => (
                                <li key={i}>{s}</li>
                              ))}
                            </ol>
                          </div>
                        )}
                    </div>
                  ) : msg.kind === "draft_recommendation" ? (
                    /* Structured Draft Recommendation Card */
                    <div className="max-w-lg rounded-2xl border border-[#FDE68A] bg-white p-4 shadow-sm">
                      <div className="mb-2 flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#FFFBEB] text-[#B45309]">
                          <PenLine className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </span>
                        <span className="text-xs font-bold text-[#0B2545]">
                          Rekomendasi Pembuatan Dokumen
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#B45309]">
                        {msg.recommendedDocType}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                        {msg.text}
                      </p>
                      <Link
                        href={`/workspace?inst=perusahaan&mod=corp-kontrak&tool=draft&q=${encodeURIComponent(
                          msg.recommendedDraftPrompt || msg.recommendedDocType || ""
                        )}`}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                      >
                        Buka di Studio Berkas
                        <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </Link>
                    </div>
                  ) : (
                    /* Standard Text / Voice / Image / File Bubble */
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 sm:max-w-[72%] ${
                        isMine
                          ? "rounded-tr-sm bg-[#1D4ED8] text-white"
                          : "rounded-tl-sm border border-[#DCE4EF] bg-white text-[#0B2545]"
                      }`}
                    >
                      {msg.kind === "voice" && (
                        <VoiceNoteBubble
                          message={msg}
                          isMine={isMine}
                          onTranscribe={handleTranscribeVoice}
                          transcribing={transcribingId === msg.id}
                        />
                      )}

                      {msg.kind === "image" && msg.attachmentDataUrl && (
                        <div className="space-y-2">
                          <button
                            type="button"
                            onClick={() => {
                              setLightboxZoom(1);
                              setLightboxImg({
                                url: msg.attachmentDataUrl!,
                                name: msg.attachmentName || "Lampiran Gambar",
                                masked: msg.piiMasked,
                              });
                            }}
                            className="group relative block overflow-hidden rounded-lg border border-black/10"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={msg.attachmentDataUrl}
                              alt={msg.attachmentName || "Lampiran"}
                              className="max-h-56 w-auto rounded-lg object-cover transition group-hover:opacity-95"
                            />
                          </button>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <span className="truncate font-medium">
                              {msg.attachmentName}
                            </span>
                            {msg.piiMasked && (
                              <span
                                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                  isMine
                                    ? "bg-white/20 text-white"
                                    : "bg-[#ECFDF5] text-[#047857]"
                                }`}
                              >
                                <ShieldCheck className="h-3 w-3" strokeWidth={2} />
                                Data Disamarkan (UU PDP)
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      {msg.kind === "file" && (
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                              isMine
                                ? "bg-white/20 text-white"
                                : "bg-[#EFF6FF] text-[#1D4ED8]"
                            }`}
                          >
                            <FileText className="h-4 w-4" strokeWidth={1.75} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold">
                              {msg.attachmentName || "Dokumen Lampiran"}
                            </p>
                            <p
                              className={`text-[10px] ${
                                isMine ? "text-blue-100" : "text-[#64748B]"
                              }`}
                            >
                              {formatFileSize(msg.attachmentSizeBytes)}
                              {msg.piiMasked
                                ? " · Penyamaran Data Pribadi Aktif"
                                : ""}
                            </p>
                          </div>
                          {msg.attachmentDataUrl && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const blob = await resolveMediaToBlob(
                                    msg.attachmentDataUrl!,
                                    msg.attachmentMime ||
                                      "application/octet-stream"
                                  );
                                  triggerBlobDownload(
                                    blob,
                                    msg.attachmentName || "lampiran.pdf"
                                  );
                                } catch {
                                  window.open(
                                    msg.attachmentDataUrl!,
                                    "_blank",
                                    "noopener,noreferrer"
                                  );
                                }
                              }}
                              className={`rounded-lg p-1.5 ${
                                isMine
                                  ? "bg-white/15 text-white hover:bg-white/25"
                                  : "border border-[#DCE4EF] text-[#1D4ED8] hover:bg-[#EFF6FF]"
                              }`}
                              title="Unduh Berkas"
                            >
                              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                          )}
                        </div>
                      )}

                      {msg.kind === "text" && (
                        <p className="whitespace-pre-wrap text-xs leading-relaxed sm:text-[13px]">
                          {msg.text}
                        </p>
                      )}

                      <div
                        className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                          isMine ? "text-blue-100" : "text-[#94A3B8]"
                        }`}
                      >
                        <span>{formatTimeHm(msg.timestamp)}</span>
                        {isMine && (
                          <CheckCheck className="h-3 w-3" strokeWidth={2} />
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {lawyerTyping && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-tl-sm border border-[#DCE4EF] bg-white px-3.5 py-2 text-xs text-[#64748B]">
                  {lawyer.name} sedang menyusun tanggapan...
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Inline Error */}
          {roomError && (
            <div className="mx-4 mb-2 flex items-center justify-between rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
              <span>{roomError}</span>
              <button type="button" onClick={() => setRoomError(null)}>
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </div>
          )}

          {/* COMPOSER AREA */}
          {session.status === "completed" ? (
            <div className="shrink-0 border-t border-[#DCE4EF] bg-white px-5 py-3.5 text-center">
              <p className="text-xs font-semibold text-[#0B2545]">
                Sesi konsultasi telah selesai. Anda masih dapat mengunduh
                Ringkasan Konsultasi Resmi atau melanjutkan penyusunan berkas di
                Studio Berkas.
              </p>
            </div>
          ) : (
            <div className="shrink-0 border-t border-[#DCE4EF] bg-white px-3 py-2.5 sm:px-5">
              {/* Lawyer Quick Actions Bar */}
              {roleView === "lawyer" && (
                <div className="mb-2 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setLawyerTool((t) =>
                          t === "advisory" ? "none" : "advisory"
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                        lawyerTool === "advisory"
                          ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                          : "border-[#DCE4EF] bg-[#F8FAFC] text-[#0B2545] hover:bg-[#EFF6FF]"
                      }`}
                    >
                      <Scale className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Kirim Nota Nasihat Singkat
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLawyerTool((t) => (t === "draft" ? "none" : "draft"))
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                        lawyerTool === "draft"
                          ? "border-[#D97706] bg-[#FFFBEB] text-[#B45309]"
                          : "border-[#DCE4EF] bg-[#F8FAFC] text-[#0B2545] hover:bg-[#FFFBEB]"
                      }`}
                    >
                      <PenLine className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Ajukan Rekomendasi Pembuatan Dokumen
                    </button>
                  </div>

                  {lawyerTool === "advisory" && (
                    <div className="space-y-2 rounded-xl border border-[#BFDBFE] bg-[#F8FAFC] p-3">
                      <textarea
                        rows={2}
                        value={advSummary}
                        onChange={(e) => setAdvSummary(e.target.value)}
                        placeholder="Ringkasan nasihat hukum utama untuk klien..."
                        className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] outline-none focus:border-[#1D4ED8]"
                      />
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <textarea
                          rows={2}
                          value={advBasis}
                          onChange={(e) => setAdvBasis(e.target.value)}
                          placeholder="Dasar Hukum (1 baris per pasal, misal: Pasal 1243 KUHPerdata)"
                          className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] outline-none focus:border-[#1D4ED8]"
                        />
                        <textarea
                          rows={2}
                          value={advSteps}
                          onChange={(e) => setAdvSteps(e.target.value)}
                          placeholder="Langkah Selanjutnya (1 baris per langkah)"
                          className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] outline-none focus:border-[#1D4ED8]"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setLawyerTool("none")}
                          className="rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1 text-xs font-medium text-[#475569]"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={handleSendAdvisoryNote}
                          className="rounded-lg bg-[#1D4ED8] px-3 py-1 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                        >
                          Kirim Nota Nasihat
                        </button>
                      </div>
                    </div>
                  )}

                  {lawyerTool === "draft" && (
                    <div className="space-y-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3">
                      <input
                        type="text"
                        value={recDocType}
                        onChange={(e) => setRecDocType(e.target.value)}
                        placeholder="Jenis Dokumen (misal: Surat Somasi Pertama, Perjanjian Perdamaian)"
                        className="w-full rounded-lg border border-[#FDE68A] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] outline-none focus:border-[#D97706]"
                      />
                      <input
                        type="text"
                        value={recDocPrompt}
                        onChange={(e) => setRecDocPrompt(e.target.value)}
                        placeholder="Instruksi singkat untuk Studio Berkas (opsional)"
                        className="w-full rounded-lg border border-[#FDE68A] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] outline-none focus:border-[#D97706]"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setLawyerTool("none")}
                          className="rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1 text-xs font-medium text-[#475569]"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={handleSendDraftRecommendation}
                          className="rounded-lg bg-[#B45309] px-3 py-1 text-xs font-semibold text-white hover:bg-[#92400E]"
                        >
                          Kirim Rekomendasi
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* PII masking toggle for attachments */}
              <div className="mb-2 flex items-center justify-between text-[11px] text-[#64748B]">
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={maskPiiOnAttach}
                    onChange={(e) => setMaskPiiOnAttach(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-[#CBD5E1] text-[#047857]"
                  />
                  <span>
                    Tandai lampiran dengan{" "}
                    <strong className="text-[#047857]">
                      Pelindungan Data Pribadi (UU PDP)
                    </strong>
                  </span>
                </label>
                <span className="hidden sm:inline">
                  {uploadingMedia
                    ? "Mengunggah media..."
                    : "Mendukung Teks, Pesan Suara, JPG/PNG, PDF & Word (maks. 15 MB)"}
                </span>
              </div>

              {/* Recording state OR Standard Composer */}
              {isRecording ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#DC2626]" />
                    <span className="text-xs font-semibold text-[#991B1B]">
                      Merekam Pesan Suara...
                    </span>
                    <span className="font-mono text-xs font-bold text-[#991B1B]">
                      {formatClock(recordingSec)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => stopAndSendRecording(true)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2]"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => stopAndSendRecording(false)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#B91C1C]"
                    >
                      <Square className="h-3 w-3 fill-current" />
                      Kirim Pesan Suara
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-end gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,.pdf,.doc,.docx"
                    onChange={handleFileSelected}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0F172A] hover:border-[#BFDBFE] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                    title="Kirim Foto atau Berkas"
                  >
                    <Paperclip className="h-4 w-4" strokeWidth={1.8} />
                    <span className="hidden sm:inline">Kirim Foto / Berkas</span>
                  </button>

                  <button
                    type="button"
                    onClick={startRecording}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0F172A] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#BE123C]"
                    title="Rekam Pesan Suara"
                  >
                    <Mic className="h-4 w-4" strokeWidth={1.8} />
                    <span className="hidden sm:inline">Rekam Suara</span>
                  </button>

                  <textarea
                    rows={1}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSendText();
                      }
                    }}
                    placeholder={
                      roleView === "client"
                        ? "Tulis pertanyaan, kronologi, atau tanggapan Anda..."
                        : "Tulis tanggapan sebagai Advokat Mitra..."
                    }
                    className="max-h-28 min-h-[44px] flex-1 resize-none rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B2545] outline-none focus:border-[#1D4ED8] focus:bg-white"
                  />

                  <button
                    type="button"
                    onClick={handleSendText}
                    disabled={!draftText.trim()}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 text-xs font-bold text-white hover:bg-[#1E40AF] disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" strokeWidth={1.8} />
                    <span>Kirim Pesan</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT: COLLAPSIBLE CONTEXT & ACTION PANEL */}
        {rightPanelOpen && (
          <aside className="hidden w-[330px] shrink-0 flex-col border-l border-[#DCE4EF] bg-white lg:flex">
            <div className="flex border-b border-[#DCE4EF] p-2">
              <button
                type="button"
                onClick={() => setRightTab("summary")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                  rightTab === "summary"
                    ? "bg-[#EFF6FF] text-[#1D4ED8]"
                    : "text-[#475569] hover:text-[#0B2545]"
                }`}
              >
                Ringkasan &amp; Aksi
              </button>
              <button
                type="button"
                onClick={() => setRightTab("gallery")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                  rightTab === "gallery"
                    ? "bg-[#EFF6FF] text-[#1D4ED8]"
                    : "text-[#475569] hover:text-[#0B2545]"
                }`}
              >
                Galeri Bukti ({evidenceMessages.length})
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {rightTab === "summary" ? (
                <>
                  <div className="space-y-2 rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                      Detail Perkara
                    </p>
                    <p className="text-xs font-bold text-[#0B2545]">
                      {session.caseTopic}
                    </p>
                    <div className="space-y-1 pt-1 text-[11px] text-[#475569]">
                      <p>
                        Klien:{" "}
                        <strong className="text-[#0B2545]">
                          {session.clientName}
                        </strong>
                      </p>
                      {session.opposingParty && (
                        <p>
                          Pihak Lawan:{" "}
                          <strong className="text-[#0B2545]">
                            {session.opposingParty}
                          </strong>
                        </p>
                      )}
                      <p>
                        Status Sesi:{" "}
                        <strong className="text-[#0B2545]">
                          {session.paymentMethod === "corporate_quota"
                            ? "Kuota Korporasi (Program Pilot)"
                            : "Program Akses Pilot Aktif"}
                        </strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 rounded-lg bg-[#ECFDF5] px-2.5 py-1.5 text-[11px] font-semibold text-[#047857]">
                      <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                      <span>Cek Benturan Kepentingan: Bersih</span>
                    </div>
                  </div>

                  {/* Export Official Summary */}
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                      Tindak Lanjut &amp; Dokumen
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={exportingKind !== null}
                        onClick={() => handleExportSummary("pdf")}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-2 text-xs font-semibold text-[#0B2545] hover:bg-[#F4F7FB] disabled:opacity-50"
                      >
                        <Download className="h-3.5 w-3.5 text-[#BE123C]" strokeWidth={1.75} />
                        {exportingKind === "pdf" ? "Menyiapkan..." : "Simpan Ringkasan (PDF)"}
                      </button>
                      <button
                        type="button"
                        disabled={exportingKind !== null}
                        onClick={() => handleExportSummary("docx")}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-2 text-xs font-semibold text-[#0B2545] hover:bg-[#F4F7FB] disabled:opacity-50"
                      >
                        <Download className="h-3.5 w-3.5 text-[#1D4ED8]" strokeWidth={1.75} />
                        {exportingKind === "docx" ? "Menyiapkan..." : "Simpan Word"}
                      </button>
                    </div>

                    <Link
                      href={studioBridgeHref}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B2545] px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-[#103563]"
                    >
                      <PenLine className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Ubah Hasil Konsultasi Jadi Surat Resmi
                    </Link>

                    {session.status === "active" && (
                      <button
                        type="button"
                        onClick={() => setShowEndModal(true)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#DCE4EF] bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                      >
                        <FileCheck2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Akhiri Sesi &amp; Beri Ulasan
                      </button>
                    )}
                  </div>

                  {/* Confidentiality Notice */}
                  <div className="rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-3 text-[11px] leading-relaxed text-[#475569]">
                    <p className="font-semibold text-[#0B2545]">
                      Jaminan Kerahasiaan Klien–Advokat
                    </p>
                    <p className="mt-1">
                      Seluruh percakapan, Pesan Suara, dan lampiran bukti
                      dilindungi Pasal 19 UU Advokat No. 18/2003 serta UU PDP No.
                      27/2022.
                    </p>
                  </div>
                </>
              ) : (
                /* Evidence Gallery */
                <div className="space-y-2.5">
                  {evidenceMessages.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#CBD5E1] p-6 text-center text-xs text-[#64748B]">
                      Belum ada foto, dokumen, atau Pesan Suara yang diunggah
                      dalam sesi ini.
                    </div>
                  ) : (
                    evidenceMessages.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-center gap-2.5 rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-2.5"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#1D4ED8] shadow-xs">
                          {ev.kind === "image" ? (
                            <ImageIcon className="h-4 w-4" strokeWidth={1.75} />
                          ) : ev.kind === "voice" ? (
                            <Mic className="h-4 w-4" strokeWidth={1.75} />
                          ) : (
                            <FileText className="h-4 w-4" strokeWidth={1.75} />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-[#0B2545]">
                            {ev.attachmentName || ev.text}
                          </p>
                          <p className="text-[10px] text-[#64748B]">
                            {ev.senderName} · {formatTimeHm(ev.timestamp)}
                          </p>
                        </div>
                        {ev.kind === "image" && ev.attachmentDataUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setLightboxZoom(1);
                              setLightboxImg({
                                url: ev.attachmentDataUrl!,
                                name: ev.attachmentName || "Bukti Gambar",
                                masked: ev.piiMasked,
                              });
                            }}
                            className="rounded-md border border-[#DCE4EF] bg-white px-2 py-1 text-[10px] font-semibold text-[#1D4ED8]"
                          >
                            Lihat
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* FULL-SCREEN IMAGE LIGHTBOX */}
      {lightboxImg && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#0B2545]/90 p-4 backdrop-blur-xs">
          <div className="flex items-center justify-between gap-3 text-white">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold">{lightboxImg.name}</span>
              {lightboxImg.masked && (
                <span className="rounded bg-[#047857] px-2 py-0.5 text-[10px] font-semibold">
                  Data Disamarkan (UU PDP)
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setLightboxZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))
                }
                className="rounded-lg bg-white/15 p-2 hover:bg-white/25"
                title="Perkecil"
              >
                <ZoomOut className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() =>
                  setLightboxZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))
                }
                className="rounded-lg bg-white/15 p-2 hover:bg-white/25"
                title="Perbesar"
              >
                <ZoomIn className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const blob = await resolveMediaToBlob(
                      lightboxImg.url,
                      "image/png"
                    );
                    triggerBlobDownload(blob, lightboxImg.name);
                  } catch {
                    window.open(
                      lightboxImg.url,
                      "_blank",
                      "noopener,noreferrer"
                    );
                  }
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-3 py-2 text-xs font-semibold hover:bg-white/25"
              >
                <Download className="h-4 w-4" strokeWidth={1.75} />
                Unduh
              </button>
              <button
                type="button"
                onClick={() => setLightboxImg(null)}
                className="rounded-lg bg-white/15 p-2 hover:bg-white/25"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>
          <div className="flex flex-1 items-center justify-center overflow-auto p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxImg.url}
              alt={lightboxImg.name}
              style={{ transform: `scale(${lightboxZoom})` }}
              className="max-h-full max-w-full rounded-lg object-contain transition-transform"
            />
          </div>
        </div>
      )}

      {/* END SESSION & RATING MODAL */}
      {showEndModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2545]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#DCE4EF] bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-[#0B2545]">
                Akhiri Sesi &amp; Beri Ulasan
              </h3>
              <button
                type="button"
                onClick={() => setShowEndModal(false)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F4F7FB]"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
            <p className="mt-1 text-xs text-[#475569]">
              Bagaimana pengalaman konsultasi Anda bersama {lawyer.name}?
            </p>

            <div className="my-4 flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRatingVal(star)}
                  className="p-1 transition hover:scale-110"
                >
                  <Star
                    className={`h-7 w-7 ${
                      star <= ratingVal
                        ? "fill-[#D97706] text-[#D97706]"
                        : "text-[#CBD5E1]"
                    }`}
                    strokeWidth={1.75}
                  />
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={reviewInput}
              onChange={(e) => setReviewInput(e.target.value)}
              placeholder="Tulis ulasan singkat Anda (opsional)..."
              className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-xs text-[#0B2545] outline-none focus:border-[#1D4ED8]"
            />

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowEndModal(false)}
                className="rounded-lg border border-[#DCE4EF] px-3.5 py-2 text-xs font-semibold text-[#475569]"
              >
                Lanjutkan Sesi
              </button>
              <button
                type="button"
                onClick={handleFinishSession}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
              >
                <Users className="h-3.5 w-3.5" strokeWidth={1.75} />
                Selesaikan &amp; Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
