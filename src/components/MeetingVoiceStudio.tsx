"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  Download,
  FileText,
  Loader2,
  Mic,
  Pause,
  Play,
  RefreshCw,
  Send,
  Square,
  Upload,
} from "lucide-react";
import { CitationPill } from "@/components/CitationInspectorDrawer";
import { DocumentPaperPreview } from "@/components/DocumentPaperPreview";
import { PiiAnonymizerBar } from "@/components/PiiAnonymizerBar";
import { VoiceNoteTrigger } from "@/components/VoiceNoteTrigger";
import { anonymizeIndonesianPii } from "@/lib/anonymizer";
import {
  DEFAULT_MAX_UPLOAD_BYTES,
  sliceAudioForUpload,
} from "@/lib/audio-chunker";
import {
  documentASTToPlainText,
  meetingResultToDocumentAST,
} from "@/lib/document-normalizer";
import type { LegalDocumentAST } from "@/types/document-ast";
import type {
  DeadlineCategory,
  InstitutionType,
  LegalDeadlineItem,
  MeetingOutputType,
  MeetingSegmentTranscript,
  MeetingToDocResult,
  PlaybookRule,
  StatuteCorpusEntry,
  VerifiedCitation,
} from "@/types/legal";

const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
const AUTO_SEGMENT_SECONDS = 300; // 5 minutes per segment (~0.9-1.2 MB at 24kbps)

interface OutputOption {
  id: MeetingOutputType;
  label: string;
  desc: string;
}

const OUTPUT_OPTIONS_BY_INSTITUTION: Record<InstitutionType, OutputOption[]> = {
  perusahaan: [
    {
      id: "legal_memo",
      label: "Memo Internal (Manajemen)",
      desc: "Ringkas & mudah dipahami manajemen non-hukum, ketat sesuai isi rapat.",
    },
    {
      id: "risalah_rapat",
      label: "Risalah / Keputusan Rapat",
      desc: "Risalah resmi rapat Direksi, RUPS, atau negosiasi siap tanda tangan.",
    },
    {
      id: "notulen_keputusan",
      label: "Notulen & Rencana Tindak Lanjut",
      desc: "Ringkasan pembahasan, keputusan, PIC, dan target tenggat.",
    },
    {
      id: "draf_berkas",
      label: "Draf Berkas Modul Ini",
      desc: "Langsung susun naskah kontrak/surat/kebijakan dari isi rapat.",
    },
  ],
  lawfirm: [
    {
      id: "legal_memo",
      label: "Legal Memorandum",
      desc: "Memorandum hukum IRAC siap review Partner.",
    },
    {
      id: "notulen_keputusan",
      label: "Catatan Konsultasi Klien",
      desc: "Rekam posisi fakta, nasihat awal, dan langkah tindak lanjut klien.",
    },
    {
      id: "kronologi_lbh",
      label: "Kronologi Perkara",
      desc: "Kronologi berurutan berdasarkan tanggal, pihak, dan bukti.",
    },
    {
      id: "draf_berkas",
      label: "Draf Berkas Modul Ini",
      desc: "Susun draf gugatan, somasi, jawaban, atau kontrak dari diskusi.",
    },
  ],
  lbh: [
    {
      id: "kronologi_lbh",
      label: "Ringkasan Kronologi Warga",
      desc: "Kronologi bahasa sederhana, hak warga, dan daftar bukti awal.",
    },
    {
      id: "notulen_keputusan",
      label: "Catatan Mediasi / Konsultasi",
      desc: "Dokumentasi sesi konsultasi atau jalannya mediasi para pihak.",
    },
    {
      id: "notulen_audit",
      label: "Laporan Investigasi",
      desc: "Temuan fakta lapangan dan identifikasi pelanggaran hak.",
    },
    {
      id: "draf_berkas",
      label: "Draf Berkas Modul Ini",
      desc: "Susun surat kuasa pro bono, formulir, atau draf advokasi.",
    },
  ],
  audit: [
    {
      id: "notulen_audit",
      label: "Notulen Wawancara Audit",
      desc: "Hasil klarifikasi narasumber beserta permintaan bukti susulan.",
    },
    {
      id: "legal_memo",
      label: "Daftar Temuan & Risiko",
      desc: "Pemetaan kondisi, kriteria hukum, dampak, dan tingkat risiko.",
    },
    {
      id: "risalah_rapat",
      label: "Management Letter",
      desc: "Rekomendasi perbaikan pengendalian internal bagi Direksi.",
    },
    {
      id: "notulen_keputusan",
      label: "Rencana Tindak Lanjut",
      desc: "Matriks rencana tindak lanjut lengkap penanggung jawab dan tenggat pemenuhan.",
    },
  ],
  pemerintahan: [
    {
      id: "nota_dinas",
      label: "Nota Dinas",
      desc: "Telaahan staf / laporan resmi untuk pimpinan instansi.",
    },
    {
      id: "notulen_keputusan",
      label: "Notulen Rapat Harmonisasi",
      desc: "Hasil pembahasan penyelarasan pasal & masukan lintas unit.",
    },
    {
      id: "legal_memo",
      label: "Ringkasan Pokok Peraturan",
      desc: "Analisis kewenangan, hierarki UU 12/2011, dan AUPB UU 30/2014.",
    },
    {
      id: "draf_berkas",
      label: "Draf Berkas Modul Ini",
      desc: "Susun draf Raperda, SK, SE, atau jawaban PTUN dari rapat.",
    },
  ],
  kurator_pkpu: [
    {
      id: "risalah_rapat",
      label: "Risalah Rapat Kreditur / Pencocokan",
      desc: "Dokumentasi resmi rapat kreditur, bantahan tagihan, & arahan Hakim Pengawas.",
    },
    {
      id: "notulen_keputusan",
      label: "Laporan Hakim Pengawas",
      desc: "Ringkasan perkembangan PKPU/Pailit, hasil voting, atau evaluasi lelang gagal.",
    },
    {
      id: "legal_memo",
      label: "Analisis Verifikasi Piutang / Boedel",
      desc: "Telaah sifat tagihan separatis/preferen/konkuren & risiko hukum boedel.",
    },
    {
      id: "draf_berkas",
      label: "Draf Berkas Kurator / Pengurus",
      desc: "Susun berita acara, pengumuman, surat pemberitahuan, atau proposal perdamaian.",
    },
  ],
  notaris_ppat: [
    {
      id: "draf_berkas",
      label: "Konsep / Rancangan Akta",
      desc: "Susun konsep awal akta PT, PPJB, AJB, APHT, Fidusia, atau Cover Note dari hasil pertemuan.",
    },
    {
      id: "risalah_rapat",
      label: "Catatan Persiapan Akad / RUPS",
      desc: "Rekam kesepakatan para penghadap, objek transaksi, syarat pajak, dan dokumen kurang.",
    },
    {
      id: "notulen_keputusan",
      label: "Daftar Periksa & Rencana Tindak Lanjut",
      desc: "Rangkum kekurangan berkas penghadap, PIC staf minuta/BPN/AHU, dan tenggat.",
    },
    {
      id: "legal_memo",
      label: "Catatan Kewenangan & Risiko Akta",
      desc: "Telaah kewenangan bertindak, persetujuan pasangan/RUPS, dan kepatuhan UUJN/PPAT.",
    },
  ],
};

const SAMPLE_MEETING_TRANSCRIPTS: Record<
  InstitutionType,
  { title: string; participants: string; outputType: MeetingOutputType; transcript: string }
> = {
  perusahaan: {
    title: "Rapat Direksi: Bagi Hasil Vendor IT 70:30 & Insiden Kebocoran Data",
    participants: "Direktur Utama, Direktur Keuangan, Tim Legal Corporate",
    outputType: "legal_memo",
    transcript:
      "Pembicara 1 (Direktur Utama): Selamat pagi. Hari ini kita bahas dua hal mendesak. Pertama, kerja sama pengembangan platform digital dengan PT Solusi Awan Nusantara. Mereka setuju skema bagi hasil 70% untuk perusahaan kita dan 30% untuk vendor, jangka waktu 2 tahun, nilai awal Rp 850 juta. Namun di draf mereka, batas ganti rugi dihapus dan hak cipta source code masih mereka pegang.\n\nPembicara 2 (Tim Legal): Betul Pak. Selain itu kemarin malam ada laporan 450 data kontak pelanggan kita bocor dari server staging vendor. Sesuai UU PDP No. 27 Tahun 2022 kita punya kewajiban notifikasi 3x24 jam jika terbukti kegagalan pelindungan data.\n\nPembicara 1: Tolong segera susun Legal Memo lengkap risiko dan langkah hukumnya hari ini, siapkan adendum pembatasan tanggung jawab maksimal 100% nilai kontrak, alihkan HKI ke perusahaan kita, dan siapkan surat teguran resmi ke vendor paling lambat 3 hari kerja dari sekarang.",
  },
  lawfirm: {
    title: "Konsultasi Klien: Sengketa Wanprestasi Distribusi Rp 2,4 Miliar",
    participants: "Partner Litigasi, Associate, Direktur PT Klien",
    outputType: "legal_memo",
    transcript:
      "Pembicara 1 (Klien): PT Distributor Utama belum membayar 3 invoice jatuh tempo sejak 90 hari lalu senilai total Rp 2,4 miliar berdasarkan PKS Distribusi tanggal 12 Januari 2025. Kami sudah kirim somasi pertama 14 hari lalu tetapi mereka malah berdalih keadaan kahar karena kenaikan biaya logistik.\n\nPembicara 2 (Partner): Kenaikan biaya operasional bukan merupakan force majeure berdasarkan Pasal 1244-1245 KUHPerdata. Di PKS Pasal 14 dipilih domisili PN Jakarta Selatan. Kita akan layangkan Somasi Kedua & Terakhir dengan tenggat 7 hari kalender, sekaligus menyiapkan gugatan wanprestasi dan permohonan sita jaminan atas aset gudang mereka di Bekasi.",
  },
  lbh: {
    title: "Penerimaan Aduan Warga: PHK Sepihak 12 Pekerja Gudang",
    participants: "Paralegal LBH, Perwakilan Pekerja (Sdr. Andi)",
    outputType: "kronologi_lbh",
    transcript:
      "Pembicara 1 (Pekerja): Pak, saya dan 11 teman kerja sudah bekerja 4 tahun di pabrik pengepakan di Sidoarjo dengan status kontrak terus-menerus yang diperpanjang tiap 6 bulan. Tanggal 10 bulan ini tiba-tiba HRD memanggil kami lisan dan bilang mulai besok tidak usah masuk kerja tanpa surat PHK resmi dan tanpa pesangon ataupun uang kompensasi PKWT.\n\nPembicara 2 (Paralegal): Apakah Bapak membawa fotokopi kontrak kerja, slip gaji, dan KTP/SKTM? Baik, kita catat kronologinya secara rapi. Pemutusan kerja sepihak tanpa pemberitahuan tertulis 14 hari kerja dan tanpa hak pesangon/kompensasi melanggar ketentuan UU Cipta Kerja dan PP 35/2021. Langkah pertama kita siapkan permohonan perundingan bipartit dalam 7 hari ke depan.",
  },
  audit: {
    title: "Wawancara Audit Hukum: Kepatuhan Perizinan OSS & Ketenagakerjaan",
    participants: "Lead Legal Auditor, Manager HRGA, Head of Operations",
    outputType: "notulen_audit",
    transcript:
      "Pembicara 1 (Auditor): Berdasarkan pemeriksaan dokumen OSS, KBLI gudang logistik perusahaan masuk kategori risiko Menengah Tinggi, namun Sertifikat Standar masih berstatus Belum Terverifikasi dan SLF gedung operasional berakhir 2 bulan lalu.\n\nPembicara 2 (Head of Ops): Betul Pak, pengurusan pembaruan SLF tertunda karena revisi gambar teknis. Untuk ketenagakerjaan, kami punya 68 karyawan tetap dan 25 PKWT, namun Peraturan Perusahaan terakhir habis masa berlakunya tahun lalu dan belum disahkan ulang ke Disnaker.\n\nPembicara 1: Ini menjadi dua temuan risiko tinggi yang akan masuk LHA dan Management Letter. Target perbaikan pengajuan ulang PP ke Disnaker dan verifikasi SLF/OSS maksimal 30 hari kalender.",
  },
  pemerintahan: {
    title: "Rapat Harmonisasi Rancangan Peraturan Daerah Retribusi Layanan Digital",
    participants: "Kepala Biro Hukum, Perancang Peraturan, Perwakilan Bapenda",
    outputType: "nota_dinas",
    transcript:
      "Pembicara 1 (Perancang): Dalam draf Raperda Retribusi Layanan Digital Pasal 9 masih memuat pengenaan pungutan tambahan di luar objek retribusi yang ditetapkan UU HKPD No. 1 Tahun 2022, dan belum mencantumkan landasan sosiologis yang memadai pada Naskah Akademik.\n\nPembicara 2 (Kepala Biro Hukum): Sesuai UU No. 12 Tahun 2011 jo. UU No. 13 Tahun 2022 dan asas kecermatan AUPB UU 30/2014, Pasal 9 wajib disesuaikan agar tidak bertentangan secara vertikal dengan UU HKPD dan tidak dibatalkan saat evaluasi Kemendagri. Tolong susun Nota Dinas kepada Sekretaris Daerah untuk revisi Pasal 9 dan jadwalkan rapat harmonisasi ulang dengan Kanwil Kemenkum dalam 10 hari kerja.",
  },
  kurator_pkpu: {
    title: "Rapat Pencocokan Piutang & Evaluasi Lelang Boedel PT Manufaktur Nusantara",
    participants: "Hakim Pengawas, Tim Kurator & Pengurus, Kuasa Kreditur Separatis & Konkuren",
    outputType: "risalah_rapat",
    transcript:
      "Pembicara 1 (Tim Pengurus): Pada rapat pencocokan piutang hari ini tercatat 18 kreditur telah mengajukan tagihan dengan total Rp 42,5 miliar. Sebesar Rp 38,2 miliar diakui dalam Daftar Piutang Sementara, sementara Rp 4,3 miliar masih dibantah karena denda keterlambatan belum didukung bukti perhitungan sesuai perjanjian.\n\nPembicara 2 (Kurator): Untuk perkara pemberesan boedel gudang Bekasi, lelang pertama melalui KPKNL berstatus Lelang Gagal (Tidak Ada Peminat) pada nilai limit Rp 14 miliar. Sesuai arahan Hakim Pengawas, kami akan mengajukan penetapan penyesuaian nilai limit berdasarkan appraisal KJPP terbaru atau permohonan penjualan di bawah tangan dalam 14 hari kerja.",
  },
  notaris_ppat: {
    title: "Pertemuan Pra-Akad Jual Beli Rumah & Pemasangan APHT Bank Mitra",
    participants: "Notaris/PPAT, Penjual (Suami-Istri), Pembeli, Account Officer Bank",
    outputType: "risalah_rapat",
    transcript:
      "Pembicara 1 (Notaris/PPAT): Terima kasih Bapak Ibu sudah hadir untuk persiapan akad jual beli rumah SHM No. 1420/Kebayoran Baru luas tanah 180 m2 dengan harga transaksi Rp 3,2 miliar (NJOP Rp 2,6 miliar). Pengecekan sertifikat di BPN sudah selesai dan bersih dari blokir.\n\nPembicara 2 (Account Officer Bank): Plafon kredit KPR yang disetujui Rp 2,4 miliar dan membutuhkan Cover Note dari kantor Notaris/PPAT untuk pencairan dana, diikuti pemasangan APHT peringkat pertama melalui HT-el dalam batas 7 hari kerja setelah penandatanganan.\n\nPembicara 1: Baik. Sebelum penandatanganan AJB hari Jumat, mohon Penjual memastikan bukti lunas PPh Final 2,5% tervalidasi DJP dan istri hadir menandatangani persetujuan pasangan. Pembeli menyiapkan validasi SSPD BPHTB. Staf BPN segera catat Cover Note di register dan Kalender Tenggat.",
  },
};

function pickSupportedMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
    "audio/ogg",
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return undefined;
}

function formatTimer(seconds: number): string {
  const m = String(Math.floor(seconds / 60)).padStart(2, "0");
  const s = String(seconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

interface MeetingVoiceStudioProps {
  institution: InstitutionType;
  moduleName: string;
  subContextLabel?: string;
  chiefCounselReview?: boolean;
  playbookRules: PlaybookRule[];
  customCorpus: StatuteCorpusEntry[];
  onPushDeadlinesToCalendar: (
    items: Omit<LegalDeadlineItem, "id" | "createdAt">[]
  ) => void;
  onInspectCitation: (citation: VerifiedCitation) => void;
  onDocumentGenerated: (title: string, outputType: MeetingOutputType) => void;
}

export function MeetingVoiceStudio({
  institution,
  moduleName,
  subContextLabel,
  chiefCounselReview,
  playbookRules,
  customCorpus,
  onPushDeadlinesToCalendar,
  onInspectCitation,
  onDocumentGenerated,
}: MeetingVoiceStudioProps) {
  const outputOptions = useMemo(
    () => OUTPUT_OPTIONS_BY_INSTITUTION[institution],
    [institution]
  );

  const [outputType, setOutputType] = useState<MeetingOutputType>(
    outputOptions[0].id
  );
  const [meetingTitle, setMeetingTitle] = useState("");
  const [participants, setParticipants] = useState("");
  const [extraInstruction, setExtraInstruction] = useState("");
  const [transcript, setTranscript] = useState("");
  const [segments, setSegments] = useState<MeetingSegmentTranscript[]>([]);

  // PII Anonymizer
  const [piiEnabled, setPiiEnabled] = useState(true);
  const [customPiiTerms, setCustomPiiTerms] = useState("");

  // Recording state (supports pause/resume & 5-minute auto-segmenting)
  const [recState, setRecState] = useState<"idle" | "recording" | "paused">(
    "idle"
  );
  const [elapsedSec, setElapsedSec] = useState(0);
  const [segmentCounter, setSegmentCounter] = useState(1);
  const [transcribingCount, setTranscribingCount] = useState(0);
  const [uploadProgressText, setUploadProgressText] = useState<string | null>(
    null
  );
  const [failedChunks, setFailedChunks] = useState<
    { file: File; label: string; segIndex: number }[]
  >([]);
  const [audioError, setAudioError] = useState<string | null>(null);

  // Generation & Result state
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [genRetryable, setGenRetryable] = useState(false);
  const [result, setResult] = useState<MeetingToDocResult | null>(null);
  const [meetingAst, setMeetingAst] = useState<LegalDocumentAST | null>(null);
  const [editableBody, setEditableBody] = useState("");
  const [revisionInput, setRevisionInput] = useState("");
  const [isRevising, setIsRevising] = useState(false);
  const [pushedCalendar, setPushedCalendar] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const segmentSecRef = useRef<number>(0);
  const segmentIdxRef = useRef<number>(0);
  const isRotatingRef = useRef<boolean>(false);
  const isCancellingRef = useRef<boolean>(false);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setOutputType(OUTPUT_OPTIONS_BY_INSTITUTION[institution][0].id);
  }, [institution]);

  const stopTracks = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      isCancellingRef.current = true;
      stopTracks();
    };
  }, [stopTracks]);

  const transcribeAudioFile = useCallback(
    async (
      file: File,
      segIndex: number,
      timestampLabel?: string
    ): Promise<boolean> => {
      if (file.size > MAX_AUDIO_BYTES) {
        setAudioError(
          "Ukuran bagian rekaman melebihi batas maksimal 4 MB. Silakan coba kembali."
        );
        return false;
      }
      setAudioError(null);
      setTranscribingCount((c) => c + 1);
      try {
        const fd = new FormData();
        fd.append("audio", file);
        fd.append("segmentIndex", String(segIndex));
        fd.append("institution", institution);

        const res = await fetch("/api/transcribe-segment", {
          method: "POST",
          body: fd,
        });
        const text = await res.text();
        let data: Partial<MeetingSegmentTranscript> & {
          error?: string;
        } = {};
        try {
          data = JSON.parse(text);
        } catch {
          data = {
            error: "Permintaan belum dapat diselesaikan saat ini. Silakan coba kembali.",
          };
        }

        if (!res.ok || !data.transkrip) {
          setAudioError(
            data.error || "Bagian rekaman belum dapat diproses. Silakan coba kembali."
          );
          return false;
        }

        const seg: MeetingSegmentTranscript = {
          segmentIndex: segIndex,
          transkrip: data.transkrip,
          ringkasan_segmen: data.ringkasan_segmen ?? "",
        };

        const headerTag = timestampLabel
          ? `[${timestampLabel}]`
          : `[Segmen ${segIndex + 1}]`;

        setSegments((prev) => [...prev, seg]);
        setTranscript((prev) =>
          prev.trim()
            ? `${prev.trim()}\n\n${headerTag}\n${seg.transkrip}`
            : timestampLabel
              ? `${headerTag}\n${seg.transkrip}`
              : seg.transkrip
        );
        return true;
      } catch {
        setAudioError(
          "Permintaan belum dapat diselesaikan saat ini. Silakan periksa koneksi Anda dan coba kembali."
        );
        return false;
      } finally {
        setTranscribingCount((c) => Math.max(0, c - 1));
      }
    },
    [institution]
  );

  const handleUploadedAudio = useCallback(
    async (file: File) => {
      setAudioError(null);
      setFailedChunks([]);
      setUploadProgressText("Menyiapkan rekaman...");
      try {
        const sliced = await sliceAudioForUpload(
          file,
          DEFAULT_MAX_UPLOAD_BYTES
        );
        const total = sliced.blobs.length;
        const baseSegIdx = segments.length;
        const nextFailed: { file: File; label: string; segIndex: number }[] =
          [];

        for (let i = 0; i < total; i++) {
          const chunkFile =
            sliced.blobs[i] instanceof File
              ? (sliced.blobs[i] as File)
              : new File([sliced.blobs[i]], sliced.fileNames[i], {
                  type: sliced.blobs[i].type || "audio/wav",
                });
          const label = sliced.labels[i];
          setUploadProgressText(
            total > 1
              ? `Menyalin suara bagian ${i + 1} dari ${total} (${label})...`
              : "Menyalin isi rekaman suara..."
          );
          const ok = await transcribeAudioFile(
            chunkFile,
            baseSegIdx + i,
            total > 1 ? label : undefined
          );
          if (!ok) {
            nextFailed.push({
              file: chunkFile,
              label,
              segIndex: baseSegIdx + i,
            });
          }
        }

        if (nextFailed.length > 0) {
          setFailedChunks(nextFailed);
          setAudioError(
            `${nextFailed.length} dari ${total} bagian gagal ditranskripsi. Bagian yang sudah berhasil tetap tersimpan.`
          );
        }
      } catch (err) {
        setAudioError(
          err instanceof Error
            ? err.message
            : "Gagal memproses berkas audio. Pastikan format didukung (MP3, M4A, WAV, OGG/Opus, WebM, AAC)."
        );
      } finally {
        setUploadProgressText(null);
      }
    },
    [segments.length, transcribeAudioFile]
  );

  const handleRetryFailedChunks = async () => {
    if (failedChunks.length === 0) return;
    const toRetry = [...failedChunks];
    setFailedChunks([]);
    setAudioError(null);
    const stillFailed: { file: File; label: string; segIndex: number }[] = [];

    for (let i = 0; i < toRetry.length; i++) {
      const item = toRetry[i];
      setUploadProgressText(
        `Mengulang bagian ${i + 1} dari ${toRetry.length} (${item.label})...`
      );
      const ok = await transcribeAudioFile(
        item.file,
        item.segIndex,
        item.label !== "Audio penuh" ? item.label : undefined
      );
      if (!ok) stillFailed.push(item);
    }

    setUploadProgressText(null);
    if (stillFailed.length > 0) {
      setFailedChunks(stillFailed);
      setAudioError(
        `${stillFailed.length} bagian masih gagal ditranskripsi. Silakan coba kembali sebentar lagi.`
      );
    }
  };

  const startRecorderOnStream = useCallback(
    (stream: MediaStream) => {
      const mimeType = pickSupportedMimeType();
      const options: MediaRecorderOptions = {
        audioBitsPerSecond: 24000,
        ...(mimeType ? { mimeType } : {}),
      };
      const recorder = new MediaRecorder(stream, options);
      chunksRef.current = [];
      segmentSecRef.current = 0;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const wasCancelling = isCancellingRef.current;
        const wasRotating = isRotatingRef.current;
        const currentSeg = segmentIdxRef.current;
        const finalMime = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: finalMime });
        chunksRef.current = [];

        if (!wasCancelling && blob.size > 0) {
          const ext = finalMime.includes("mp4")
            ? "m4a"
            : finalMime.includes("ogg")
              ? "ogg"
              : "webm";
          const file = new File([blob], `rapat-segmen-${currentSeg + 1}.${ext}`, {
            type: finalMime,
          });
          void transcribeAudioFile(file, currentSeg);
        }

        if (wasRotating && streamRef.current && !wasCancelling) {
          isRotatingRef.current = false;
          segmentIdxRef.current += 1;
          setSegmentCounter(segmentIdxRef.current + 1);
          startRecorderOnStream(streamRef.current);
        } else {
          stopTracks();
          setRecState("idle");
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(1000);
    },
    [stopTracks, transcribeAudioFile]
  );

  const handleStartRecording = async () => {
    setAudioError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setAudioError(
        "Perangkat ini belum mendukung perekaman suara langsung. Silakan gunakan tombol Unggah Rekaman."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      isCancellingRef.current = false;
      isRotatingRef.current = false;
      segmentIdxRef.current = segments.length;
      setSegmentCounter(segments.length + 1);
      setElapsedSec(0);
      setRecState("recording");

      startRecorderOnStream(stream);

      timerRef.current = setInterval(() => {
        setElapsedSec((prev) => prev + 1);
        segmentSecRef.current += 1;
        if (
          segmentSecRef.current >= AUTO_SEGMENT_SECONDS &&
          mediaRecorderRef.current?.state === "recording"
        ) {
          // Seamless 5-minute auto-segment rotation to stay well under 4.5MB limit
          isRotatingRef.current = true;
          mediaRecorderRef.current.stop();
        }
      }, 1000);
    } catch {
      setAudioError(
        "Izin mikrofon belum aktif atau tidak tersedia. Aktifkan izin mikrofon atau gunakan tombol Unggah Rekaman."
      );
      stopTracks();
    }
  };

  const handlePauseResume = () => {
    const rec = mediaRecorderRef.current;
    if (!rec) return;
    if (rec.state === "recording") {
      rec.pause();
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setRecState("paused");
    } else if (rec.state === "paused") {
      rec.resume();
      timerRef.current = setInterval(() => {
        setElapsedSec((prev) => prev + 1);
        segmentSecRef.current += 1;
        if (
          segmentSecRef.current >= AUTO_SEGMENT_SECONDS &&
          mediaRecorderRef.current?.state === "recording"
        ) {
          isRotatingRef.current = true;
          mediaRecorderRef.current.stop();
        }
      }, 1000);
      setRecState("recording");
    }
  };

  const handleStopAndTranscribe = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      isRotatingRef.current = false;
      isCancellingRef.current = false;
      mediaRecorderRef.current.stop();
    } else {
      stopTracks();
      setRecState("idle");
    }
  };

  const handleCancelRecording = () => {
    isCancellingRef.current = true;
    isRotatingRef.current = false;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    } else {
      stopTracks();
      setRecState("idle");
    }
  };

  const handleLoadSample = () => {
    const sample = SAMPLE_MEETING_TRANSCRIPTS[institution];
    setMeetingTitle(sample.title);
    setParticipants(sample.participants);
    setOutputType(sample.outputType);
    setTranscript(sample.transcript);
    setAudioError(null);
    setGenError(null);
  };

  const handleGenerateDocument = async () => {
    if (!transcript.trim() || isGenerating) return;
    setGenError(null);
    setGenRetryable(false);
    setIsGenerating(true);

    try {
      const terms = customPiiTerms
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const safeTranscript = piiEnabled
        ? anonymizeIndonesianPii(transcript, terms).maskedText
        : transcript;

      const res = await fetch("/api/meeting-to-doc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: safeTranscript,
          institution,
          moduleName,
          subContext: subContextLabel,
          chiefCounselReview:
            institution === "perusahaan" ? chiefCounselReview : false,
          outputType,
          meetingTitle: meetingTitle.trim() || undefined,
          participants: participants.trim() || undefined,
          extraInstruction: extraInstruction.trim() || undefined,
          playbookRules,
          customCorpus,
        }),
      });

      const rawText = await res.text();
      let data: {
        result?: MeetingToDocResult;
        error?: string;
        retryable?: boolean;
      } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        data = {
          error: "Permintaan belum dapat diselesaikan saat ini. Silakan coba kembali.",
          retryable: true,
        };
      }

      if (!res.ok || !data.result) {
        setGenError(
          data.error || "Dokumen dari transkrip rapat belum dapat disusun saat ini."
        );
        setGenRetryable(data.retryable !== false);
        return;
      }

      setResult(data.result);
      setEditableBody(data.result.isi_dokumen_lengkap);
      setMeetingAst(meetingResultToDocumentAST(data.result));
      setPushedCalendar(false);
      onDocumentGenerated(data.result.judul_dokumen, outputType);

      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        setTimeout(() => {
          previewRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }, 120);
      }
    } catch {
      setGenError("Terjadi gangguan koneksi saat menyusun dokumen rapat.");
      setGenRetryable(true);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleQuickRevise = async (instructionOverride?: string) => {
    const inst = (instructionOverride ?? revisionInput).trim();
    if (!inst || !editableBody.trim() || isRevising) return;
    setIsRevising(true);
    setGenError(null);
    try {
      const res = await fetch("/api/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "revise",
          institution,
          subContext: subContextLabel,
          chiefCounselReview:
            institution === "perusahaan" ? chiefCounselReview : false,
          currentDraft: editableBody,
          revisionInstruction: inst,
          playbookRules,
          customCorpus,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.draftText) {
        setGenError(data.error || "Gagal menerapkan revisi cepat.");
        setGenRetryable(data.retryable !== false);
        return;
      }
      setEditableBody(data.draftText);
      if (data.ast && typeof data.ast === "object") {
        setMeetingAst(data.ast as LegalDocumentAST);
      } else if (result) {
        setMeetingAst(
          meetingResultToDocumentAST(
            result,
            data.draftText,
            meetingAst?.stylePreset
          )
        );
      }
      setRevisionInput("");
    } catch {
      setGenError("Gangguan koneksi saat menerapkan revisi.");
      setGenRetryable(true);
    } finally {
      setIsRevising(false);
    }
  };

  const handlePushActionsToCalendar = () => {
    if (!result || result.daftar_keputusan_dan_tindak_lanjut.length === 0) {
      return;
    }
    const defaultDate = new Date();
    defaultDate.setDate(defaultDate.getDate() + 14);
    const fallbackIso = defaultDate.toISOString().slice(0, 10);

    const cat: DeadlineCategory =
      institution === "audit"
        ? "Kepatuhan Regulasi"
        : institution === "lawfirm"
          ? "Batas Upaya Hukum"
          : "Kepatuhan Regulasi";

    const items = result.daftar_keputusan_dan_tindak_lanjut.map((a) => ({
      title: `${a.tindakan} (${a.pic})`,
      category: cat,
      institution,
      dueDate: /^\d{4}-\d{2}-\d{2}$/.test(a.target_tenggat)
        ? a.target_tenggat
        : fallbackIso,
      reminderDaysBefore: 3,
      notes: `Dari ${result.judul_dokumen}. Target asli: ${a.target_tenggat}. Prioritas: ${a.prioritas}.`,
      completed: false,
    }));
    onPushDeadlinesToCalendar(items);
    setPushedCalendar(true);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Column: Recorder, Upload, Output Format & Editable Transcript */}
      <div className="space-y-4 lg:col-span-5">
        <div className="rounded-xl border border-[#E5E5E3] bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#18181B]">
                Rekam Rapat &amp; Pesan Suara
              </h2>
              <p className="mt-0.5 text-xs text-[#52525B]">
                Mendukung MP3, M4A, WAV, OGG, WebM, dan AAC hingga 50 MB.
                Rekaman berdurasi panjang akan diproses secara bertahap secara
                otomatis.
              </p>
            </div>
            <button
              type="button"
              onClick={handleLoadSample}
              className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-2.5 py-1.5 text-[11px] font-medium text-[#18181B] transition hover:border-[#111827] hover:bg-white"
            >
              Coba Contoh Transkrip Rapat
            </button>
          </div>

          {/* Recorder & Upload Controls */}
          <div className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3.5 space-y-3">
            <input
              ref={uploadInputRef}
              type="file"
              accept="audio/*,.mp3,.m4a,.wav,.ogg,.opus,.webm,.aac,.mp4,.flac,.3gp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleUploadedAudio(file);
                e.target.value = "";
              }}
            />

            {recState === "idle" ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleStartRecording}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#1F2937]"
                >
                  <Mic className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Mulai Rekam Rapat
                </button>
                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E3] bg-white px-3 py-2 text-xs font-medium text-[#18181B] transition hover:border-[#111827]"
                >
                  <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Unggah Rekaman
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#18181B]">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        recState === "recording"
                          ? "bg-[#991B1B] animate-pulse"
                          : "bg-[#92400E]"
                      }`}
                    />
                    <span>
                      {recState === "recording" ? "Merekam" : "Dijeda"} Segmen{" "}
                      {segmentCounter} — {formatTimer(elapsedSec)}
                    </span>
                  </div>
                  <span className="rounded border border-[#E5E5E3] bg-white px-2 py-0.5 text-[10px] font-medium text-[#52525B]">
                    Pemrosesan bertahap otomatis
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePauseResume}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:border-[#111827]"
                  >
                    {recState === "recording" ? (
                      <>
                        <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Jeda
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Lanjutkan
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleStopAndTranscribe}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#111827] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1F2937]"
                  >
                    <Square className="h-3 w-3" strokeWidth={1.75} />
                    Selesai &amp; Transkripsikan
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelRecording}
                    className="rounded-lg border border-[#E5E5E3] bg-white px-2.5 py-1.5 text-xs text-[#52525B] hover:text-[#18181B]"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}

            {(uploadProgressText || transcribingCount > 0) && (
              <div className="flex items-center gap-2 text-xs text-[#52525B]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                <span>
                  {uploadProgressText ??
                    `Menyalin ${transcribingCount} bagian rekaman suara...`}
                </span>
              </div>
            )}

            {audioError && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                <div className="flex items-start gap-2">
                  <AlertCircle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.75}
                  />
                  <span>{audioError}</span>
                </div>
                {failedChunks.length > 0 && (
                  <button
                    type="button"
                    onClick={handleRetryFailedChunks}
                    className="inline-flex items-center gap-1 rounded-md border border-[#991B1B] bg-white px-2.5 py-1 text-[11px] font-medium text-[#991B1B] hover:bg-[#FEF2F2]"
                  >
                    <RefreshCw className="h-3 w-3" strokeWidth={1.75} />
                    Coba Ulang Bagian yang Gagal
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Output Format Selector */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#18181B]">
              Format Keluaran Dokumen
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {outputOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setOutputType(opt.id)}
                  className={`rounded-lg border p-2.5 text-left transition ${
                    outputType === opt.id
                      ? "border-[#111827] bg-[#111827] text-white"
                      : "border-[#E5E5E3] bg-white text-[#18181B] hover:border-[#111827]"
                  }`}
                >
                  <p className="text-xs font-semibold">{opt.label}</p>
                  <p
                    className={`mt-0.5 text-[11px] leading-snug ${
                      outputType === opt.id ? "text-[#D4D4D8]" : "text-[#71717A]"
                    }`}
                  >
                    {opt.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Optional Metadata */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#52525B]">
                Judul Rapat / Perihal (Opsional)
              </label>
              <input
                type="text"
                value={meetingTitle}
                onChange={(e) => setMeetingTitle(e.target.value)}
                placeholder="Contoh: Rapat Negosiasi Vendor IT"
                className="w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-xs text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#52525B]">
                Peserta / Pihak (Opsional)
              </label>
              <input
                type="text"
                value={participants}
                onChange={(e) => setParticipants(e.target.value)}
                placeholder="Contoh: Direksi, Tim Legal, Vendor"
                className="w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-xs text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Editable Transcript */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-[#18181B]">
                Transkrip Rapat / Catatan Suara (Dapat Disunting)
              </label>
              {segments.length > 0 && (
                <span className="text-[11px] text-[#71717A]">
                  {segments.length} segmen terekam
                </span>
              )}
            </div>
            <textarea
              rows={7}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Hasil salinan rekaman suara akan muncul di sini, atau Anda dapat menempelkan transkrip rapat secara langsung..."
              className="w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2.5 text-xs leading-relaxed text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#52525B]">
              Instruksi Tambahan (Opsional)
            </label>
            <input
              type="text"
              value={extraInstruction}
              onChange={(e) => setExtraInstruction(e.target.value)}
              placeholder="Contoh: Tekankan kewajiban notifikasi UU PDP 3x24 jam"
              className="w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-xs text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none"
            />
          </div>

          <PiiAnonymizerBar
            enabled={piiEnabled}
            onToggle={setPiiEnabled}
            customTermsRaw={customPiiTerms}
            onChangeCustomTerms={setCustomPiiTerms}
            sampleTextForPreview={transcript}
          />

          <button
            type="button"
            disabled={isGenerating || !transcript.trim()}
            onClick={handleGenerateDocument}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#111827] px-4 py-2.5 text-xs font-medium text-white transition hover:bg-[#1F2937] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                Menyusun Dokumen Hukum...
              </>
            ) : (
              <>
                <FileText className="h-4 w-4" strokeWidth={1.75} />
                Susun Dokumen dari Rekaman / Transkrip
              </>
            )}
          </button>

          {genError && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]">
              <div className="flex items-start gap-2">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                />
                <span>{genError}</span>
              </div>
              {genRetryable && (
                <button
                  type="button"
                  onClick={handleGenerateDocument}
                  className="inline-flex items-center gap-1 rounded-md border border-[#991B1B] bg-white px-2.5 py-1 text-[11px] font-medium text-[#991B1B]"
                >
                  <RefreshCw className="h-3 w-3" strokeWidth={1.75} />
                  Coba Lagi
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: A4 Paper Output Preview + Action Plan + Citations */}
      <div ref={previewRef} className="space-y-4 lg:col-span-7">
        {!result ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-[#E5E5E3] bg-white p-8 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] text-[#111827]">
              <Mic className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#18181B]">
              Pratinjau Dokumen Hasil Rapat &amp; Rekaman Suara
            </h3>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#52525B]">
              Rekam rapat secara langsung, unggah berkas rekaman suara, atau
              pilih <strong>Coba Contoh Transkrip Rapat</strong> untuk melihat
              penyusunan otomatis Memo Internal, Risalah, Notulen, atau Draf
              Berkas lengkap dengan rujukan terverifikasi.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Calendar Push Bar */}
            {result.daftar_keputusan_dan_tindak_lanjut.length > 0 && (
              <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E5E3] bg-white px-4 py-3">
                <p className="text-xs text-[#52525B]">
                  Terdeteksi{" "}
                  <strong className="text-[#18181B]">
                    {result.daftar_keputusan_dan_tindak_lanjut.length} tindak
                    lanjut
                  </strong>{" "}
                  dari hasil rapat ini.
                </p>
                <button
                  type="button"
                  onClick={handlePushActionsToCalendar}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-1.5 text-xs font-medium text-[#18181B] hover:border-[#111827]"
                >
                  {pushedCalendar ? (
                    <>
                      <Check
                        className="h-3.5 w-3.5 text-[#065F46]"
                        strokeWidth={2}
                      />
                      Terkirim ke Kalender Tenggat
                    </>
                  ) : (
                    <>
                      <Calendar className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Kirim Tindak Lanjut ke Kalender
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Multi-Page A4 Paper Sheet + 3 Templates + Executive Word/PDF Export */}
            {meetingAst && (
              <DocumentPaperPreview
                ast={meetingAst}
                onChangeAst={(next) => {
                  setMeetingAst(next);
                  setEditableBody(documentASTToPlainText(next));
                }}
              />
            )}

            {/* Inline Quick Revision Bar (with VN trigger) + Citations */}
            <div className="no-print rounded-xl border border-[#E5E5E3] bg-white p-4 space-y-4">
              <div className="flex flex-col gap-2 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3 sm:flex-row sm:items-center">
                <input
                  type="text"
                  value={revisionInput}
                  onChange={(e) => setRevisionInput(e.target.value)}
                  placeholder="Minta revisi cepat pada naskah ini... (mis: perketat klausul denda, ringkas bagian kesimpulan)"
                  className="flex-1 rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs text-[#18181B] focus:border-[#111827] focus:outline-none"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleQuickRevise();
                    }
                  }}
                />
                <div className="flex items-center gap-1.5">
                  <VoiceNoteTrigger
                    institution={institution}
                    mode="revise"
                    variant="compact"
                    label="Rekam Revisi"
                    disabled={isRevising}
                    onResult={(vn) => {
                      const safe = anonymizeIndonesianPii(
                        vn.instruksi_rapi
                      ).maskedText;
                      setRevisionInput(safe);
                      void handleQuickRevise(safe);
                    }}
                  />
                  <button
                    type="button"
                    disabled={isRevising || !revisionInput.trim()}
                    onClick={() => handleQuickRevise()}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#111827] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1F2937] disabled:opacity-50"
                  >
                    {isRevising ? (
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        strokeWidth={1.75}
                      />
                    ) : (
                      <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                    Terapkan
                  </button>
                </div>
              </div>

              {result.sitasi_terverifikasi.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#18181B]">
                    Sitasi &amp; Sumber Hukum (Klik untuk Memeriksa Rujukan)
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {result.sitasi_terverifikasi.map((cit, idx) => (
                      <CitationPill
                        key={idx}
                        citation={cit}
                        onClick={onInspectCitation}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
