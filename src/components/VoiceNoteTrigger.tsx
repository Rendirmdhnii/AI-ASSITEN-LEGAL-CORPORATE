"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Loader2, Mic, Send, Upload, X } from "lucide-react";
import { sliceAudioForUpload } from "@/lib/audio-chunker";
import type {
  InstitutionType,
  VoiceCommandMode,
  VoiceCommandResult,
} from "@/types/legal";

const MAX_QUICK_VN_BYTES = 15 * 1024 * 1024; // 15 MB with client-side chunking

function pickSupportedAudioMime(): string {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return "";
  }
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg",
  ];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch {
      // ignore unsupported check
    }
  }
  return "";
}

function extensionForMime(mime: string): string {
  const base = mime.split(";")[0].toLowerCase();
  if (base.includes("mp4")) return "m4a";
  if (base.includes("ogg")) return "ogg";
  if (base.includes("mpeg") || base.includes("mp3")) return "mp3";
  if (base.includes("wav")) return "wav";
  return "webm";
}

function formatTimer(seconds: number): string {
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

interface VoiceNoteTriggerProps {
  institution: InstitutionType;
  mode: VoiceCommandMode;
  onResult: (result: VoiceCommandResult) => void;
  variant?: "bar" | "compact";
  label?: string;
  disabled?: boolean;
}

export function VoiceNoteTrigger({
  institution,
  mode,
  onResult,
  variant = "bar",
  label = "Rekam Suara",
  disabled = false,
}: VoiceNoteTriggerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cancelledRef = useRef(false);

  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingLabel, setProcessingLabel] = useState(
    "Menyiapkan rekaman..."
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorRetryable, setErrorRetryable] = useState(false);
  const [lastAudioFile, setLastAudioFile] = useState<File | null>(null);

  const cleanupStream = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
  };

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      cleanupStream();
    };
  }, []);

  const submitAudioFile = async (audioFile: File) => {
    setLastAudioFile(audioFile);
    setErrorMessage(null);
    setErrorRetryable(false);
    setIsProcessing(true);
    setProcessingLabel("Menyiapkan rekaman...");

    try {
      const sliced = await sliceAudioForUpload(audioFile, MAX_QUICK_VN_BYTES);

      // Fast path (single file <= 3.5 MB): direct /api/voice-command
      if (sliced.blobs.length === 1) {
        setProcessingLabel("Menyalin isi rekaman suara...");
        const singleFile =
          sliced.blobs[0] instanceof File
            ? (sliced.blobs[0] as File)
            : new File([sliced.blobs[0]], sliced.fileNames[0], {
                type: sliced.blobs[0].type || "audio/wav",
              });

        const fd = new FormData();
        fd.append("audio", singleFile);
        fd.append("institution", institution);
        fd.append("mode", mode);

        const res = await fetch("/api/voice-command", {
          method: "POST",
          body: fd,
        });

        const rawText = await res.text();
        let parsed: Record<string, unknown> | null = null;
        if (rawText.trim()) {
          try {
            parsed = JSON.parse(rawText) as Record<string, unknown>;
          } catch {
            parsed = null;
          }
        }

        if (!res.ok || !parsed?.result) {
          const msg =
            parsed && typeof parsed.error === "string"
              ? parsed.error
              : "Rekaman suara belum dapat diproses. Silakan coba kembali.";
          setErrorMessage(msg);
          setErrorRetryable(
            parsed && typeof parsed.retryable === "boolean"
              ? parsed.retryable
              : res.status >= 500 || res.status === 429
          );
          return;
        }

        onResult(parsed.result as VoiceCommandResult);
        return;
      }

      // Multi-chunk path (long forwarded VN up to 15 MB): transcribe segments sequentially
      const parts: string[] = [];
      for (let i = 0; i < sliced.blobs.length; i++) {
        setProcessingLabel(
          `Menyalin suara bagian ${i + 1} dari ${sliced.blobs.length} (${sliced.labels[i]})...`
        );
        const chunkFile = new File([sliced.blobs[i]], sliced.fileNames[i], {
          type: sliced.blobs[i].type || "audio/wav",
        });
        const fd = new FormData();
        fd.append("audio", chunkFile);
        fd.append("segmentIndex", String(i));
        fd.append("institution", institution);

        const res = await fetch("/api/transcribe-segment", {
          method: "POST",
          body: fd,
        });
        const text = await res.text();
        let parsed: { transkrip?: string; error?: string; retryable?: boolean } =
          {};
        try {
          parsed = JSON.parse(text);
        } catch {
          parsed = {
            error: "Permintaan belum dapat diselesaikan saat ini. Silakan coba kembali.",
            retryable: true,
          };
        }
        if (!res.ok || !parsed.transkrip) {
          setErrorMessage(
            parsed.error ||
              `Bagian ${i + 1} belum dapat diproses. Silakan coba kembali.`
          );
          setErrorRetryable(parsed.retryable !== false);
          return;
        }
        parts.push(`[${sliced.labels[i]}] ${parsed.transkrip}`);
      }

      const combined = parts.join("\n\n");
      const resolvedIntent: VoiceCommandResult["intent"] =
        mode === "revise" || mode === "memo" || mode === "lbh" || mode === "chat"
          ? mode
          : "draft";
      onResult({
        transkrip_asli: combined,
        instruksi_rapi: combined,
        intent: resolvedIntent,
        jenis_dokumen_terdeteksi: null,
        rekomendasi_instansi: institution,
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Permintaan belum dapat diselesaikan saat ini. Silakan periksa koneksi Anda dan coba kembali."
      );
      setErrorRetryable(true);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleStartRecording = async () => {
    if (disabled || isProcessing || isRecording) return;
    setErrorMessage(null);
    setErrorRetryable(false);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setErrorMessage(
        "Perangkat ini belum mendukung perekaman suara langsung. Gunakan tombol Unggah Rekaman untuk mengirim berkas audio."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      cancelledRef.current = false;

      const mimeType = pickSupportedAudioMime();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const recordedMime = recorder.mimeType || mimeType || "audio/webm";
        const recordedChunks = [...chunksRef.current];
        chunksRef.current = [];
        cleanupStream();
        setIsRecording(false);
        setElapsedSec(0);

        if (cancelledRef.current || recordedChunks.length === 0) {
          return;
        }

        const ext = extensionForMime(recordedMime);
        const blob = new Blob(recordedChunks, { type: recordedMime });
        const file = new File([blob], `voice-note-${Date.now()}.${ext}`, {
          type: recordedMime,
        });
        void submitAudioFile(file);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setElapsedSec(0);
      timerRef.current = setInterval(() => {
        setElapsedSec((prev) => prev + 1);
      }, 1000);
    } catch {
      cleanupStream();
      setErrorMessage(
        "Izin mikrofon belum aktif atau tidak tersedia. Aktifkan izin mikrofon atau gunakan tombol Unggah Rekaman."
      );
    }
  };

  const handleCancelRecording = () => {
    cancelledRef.current = true;
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    } else {
      cleanupStream();
      setIsRecording(false);
      setElapsedSec(0);
    }
  };

  const handleStopAndSend = () => {
    cancelledRef.current = false;
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
  };

  const handleUploadChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    void submitAudioFile(file);
  };

  return (
    <div className={variant === "compact" ? "inline-flex flex-col gap-1.5" : "space-y-2"}>
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.wav,.ogg,.opus,.webm,.aac,.mp4,.flac,.3gp"
        className="hidden"
        onChange={handleUploadChange}
      />

      {isProcessing ? (
        <div className="inline-flex items-center gap-2 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-1.5 text-xs font-medium text-[#18181B]">
          <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
          <span>{processingLabel}</span>
        </div>
      ) : isRecording ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#991B1B]">
            <span className="h-2 w-2 rounded-full bg-[#991B1B]" />
            Merekam {formatTimer(elapsedSec)}
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCancelRecording}
              className="inline-flex items-center gap-1 rounded-md border border-[#E5E5E3] bg-white px-2.5 py-1 text-[11px] font-medium text-[#52525B] hover:text-[#18181B]"
            >
              <X className="h-3 w-3" strokeWidth={1.75} />
              Batal
            </button>
            <button
              type="button"
              onClick={handleStopAndSend}
              className="inline-flex items-center gap-1 rounded-md bg-[#111827] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#1F2937]"
            >
              <Send className="h-3 w-3" strokeWidth={1.75} />
              Kirim &amp; Proses
            </button>
          </div>
        </div>
      ) : variant === "compact" ? (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            disabled={disabled}
            onClick={handleStartRecording}
            title="Rekam instruksi revisi melalui suara"
            aria-label="Rekam instruksi revisi melalui suara"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] text-[#18181B] transition hover:border-[#111827]/40 hover:bg-white disabled:opacity-50"
          >
            <Mic className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => fileInputRef.current?.click()}
            title="Unggah berkas rekaman suara (.ogg, .m4a, .mp3, .wav)"
            aria-label="Unggah berkas rekaman suara"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] text-[#52525B] transition hover:border-[#111827]/40 hover:bg-white hover:text-[#18181B] disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={handleStartRecording}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-1.5 text-xs font-medium text-[#18181B] transition hover:border-[#111827]/40 hover:bg-white disabled:opacity-50"
          >
            <Mic className="h-3.5 w-3.5" strokeWidth={1.75} />
            {label}
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs font-medium text-[#52525B] transition hover:border-[#111827]/40 hover:text-[#18181B] disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
            Unggah Rekaman
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
          <span className="flex items-start gap-1.5">
            <AlertCircle
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
              strokeWidth={1.75}
            />
            <span>{errorMessage}</span>
          </span>
          {errorRetryable && lastAudioFile && (
            <button
              type="button"
              onClick={() => submitAudioFile(lastAudioFile)}
              className="rounded bg-[#991B1B] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#7F1D1D]"
            >
              Coba Lagi
            </button>
          )}
        </div>
      )}
    </div>
  );
}
