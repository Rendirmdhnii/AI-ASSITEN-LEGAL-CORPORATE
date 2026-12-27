"use client";

export const FAST_PATH_MAX_BYTES = Math.floor(3.5 * 1024 * 1024); // 3.5 MB
export const DEFAULT_MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB
const TARGET_SAMPLE_RATE = 16000; // 16 kHz mono 16-bit PCM = 32 KB/sec (~1.92 MB/min)
const SEGMENT_DURATION_SEC = 75; // ~2.4 MB per WAV chunk (safely under Vercel 4.5MB limit)

export interface SlicedAudioResult {
  blobs: Blob[];
  labels: string[];
  fileNames: string[];
  wasChunked: boolean;
}

function formatMmSs(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i++) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}

/**
 * Downmixes & linearly resamples ONLY the requested [startSample, endSample)
 * slice of an AudioBuffer into a 16kHz 16-bit mono PCM WAV Blob.
 * Keeps peak RAM usage low on mobile devices.
 */
function encodeMonoWavSlice(
  audioBuffer: AudioBuffer,
  startSec: number,
  endSec: number
): Blob {
  const srcRate = audioBuffer.sampleRate;
  const numChannels = audioBuffer.numberOfChannels;
  const srcStart = Math.min(
    audioBuffer.length,
    Math.max(0, Math.floor(startSec * srcRate))
  );
  const srcEnd = Math.min(
    audioBuffer.length,
    Math.max(srcStart + 1, Math.floor(endSec * srcRate))
  );
  const srcCount = srcEnd - srcStart;

  const outLength = Math.max(
    1,
    Math.floor((srcCount * TARGET_SAMPLE_RATE) / srcRate)
  );
  const dataByteLength = outLength * 2; // 16-bit mono
  const wavBuffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(wavBuffer);

  // RIFF / WAVE header
  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + dataByteLength, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, TARGET_SAMPLE_RATE, true);
  view.setUint32(28, TARGET_SAMPLE_RATE * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeAscii(view, 36, "data");
  view.setUint32(40, dataByteLength, true);

  // Cache channel views
  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(audioBuffer.getChannelData(c));
  }

  const ratio = srcRate / TARGET_SAMPLE_RATE;
  let offset = 44;

  for (let i = 0; i < outLength; i++) {
    const pos = srcStart + i * ratio;
    const idx0 = Math.min(audioBuffer.length - 1, Math.floor(pos));
    const idx1 = Math.min(audioBuffer.length - 1, idx0 + 1);
    const frac = pos - idx0;

    let sample = 0;
    for (let c = 0; c < numChannels; c++) {
      const ch = channels[c];
      sample += ch[idx0] + (ch[idx1] - ch[idx0]) * frac;
    }
    sample /= numChannels;

    const clamped = Math.max(-1, Math.min(1, sample));
    const int16 = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    view.setInt16(offset, int16, true);
    offset += 2;
  }

  return new Blob([wavBuffer], { type: "audio/wav" });
}

export async function sliceAudioForUpload(
  file: File,
  maxUploadBytes: number = DEFAULT_MAX_UPLOAD_BYTES
): Promise<SlicedAudioResult> {
  if (file.size === 0) {
    throw new Error("Berkas audio kosong dan tidak dapat diproses.");
  }

  const maxMb = Math.round(maxUploadBytes / (1024 * 1024));
  if (file.size > maxUploadBytes) {
    const fileMb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(
      `Ukuran berkas (${fileMb} MB) melebihi batas maksimal ${maxMb} MB. Mohon kompres berkas ke format MP3 atau M4A, atau gunakan fitur Rekam Rapat Langsung.`
    );
  }

  // Fast Path: <= 3.5 MB sends original file directly with zero re-encoding
  if (file.size <= FAST_PATH_MAX_BYTES) {
    return {
      blobs: [file],
      labels: ["Audio penuh"],
      fileNames: [file.name || "audio.webm"],
      wasChunked: false,
    };
  }

  // Chunked Path: > 3.5 MB up to maxUploadBytes
  const AudioCtx =
    typeof window !== "undefined"
      ? window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext
      : undefined;

  if (!AudioCtx) {
    throw new Error(
      "Perangkat ini belum mendukung pemrosesan rekaman berukuran besar secara otomatis. Mohon gunakan berkas di bawah 3,5 MB (MP3/M4A) atau fitur Rekam Rapat Langsung."
    );
  }

  const ctx = new AudioCtx();
  try {
    const arrayBuffer = await file.arrayBuffer();
    let decoded: AudioBuffer;
    try {
      decoded = await ctx.decodeAudioData(arrayBuffer);
    } catch {
      throw new Error(
        `Format rekaman "${file.name}" belum dapat diproses secara langsung. Mohon ubah berkas ke format MP3 atau M4A, atau gunakan fitur Rekam Rapat Langsung.`
      );
    }

    const duration = decoded.duration;
    if (!Number.isFinite(duration) || duration <= 0) {
      throw new Error("Durasi berkas audio tidak terbaca. Mohon coba berkas lain.");
    }

    const blobs: Blob[] = [];
    const labels: string[] = [];
    const fileNames: string[] = [];

    let startSec = 0;
    let index = 1;
    while (startSec < duration) {
      const endSec = Math.min(duration, startSec + SEGMENT_DURATION_SEC);
      // Avoid tiny trailing sliver < 0.5s
      if (endSec - startSec < 0.5 && blobs.length > 0) break;
      const wavBlob = encodeMonoWavSlice(decoded, startSec, endSec);
      blobs.push(wavBlob);
      labels.push(`${formatMmSs(startSec)} – ${formatMmSs(endSec)}`);
      fileNames.push(`segmen-${index}.wav`);
      startSec = endSec;
      index += 1;
    }

    return { blobs, labels, fileNames, wasChunked: true };
  } finally {
    try {
      await ctx.close();
    } catch {
      // ignore AudioContext close errors
    }
  }
}
