"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Loader2,
  Mic,
  MicOff,
  PanelRight,
  Plus,
  RefreshCw,
  Scale,
  Send,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { CitationInspectorDrawer } from "@/components/CitationInspectorDrawer";
import { PortalHeader } from "@/components/PortalHeader";
import { anonymizeIndonesianPii } from "@/lib/anonymizer";
import { exportLegalDocx } from "@/lib/export-docx";
import { exportLegalPdf } from "@/lib/export-pdf";
import {
  mergeAndNormalizeLegalBasis,
  type NormalizedLegalBasis,
} from "@/lib/legal-citations";
import { LegalStorageService } from "@/lib/storage";
import { useUxMode } from "@/lib/ux-mode";
import type { AskLawResponse } from "@/app/api/ask-law/route";
import type { LegalDocumentAST } from "@/types/document-ast";
import type { StatuteCorpusEntry, VerifiedCitation } from "@/types/legal";

interface KlinikSampleCard {
  category: string;
  badgeClass: string;
  question: string;
}

const SAMPLE_CARDS: KlinikSampleCard[] = [
  {
    category: "Ketenagakerjaan",
    badgeClass: "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]",
    question:
      "Bagaimana ketentuan pesangon apabila terjadi PHK tanpa surat peringatan terlebih dahulu?",
  },
  {
    category: "Sewa & Properti",
    badgeClass: "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]",
    question:
      "Penyewa ruko menunggak sewa 3 bulan, apakah pemilik dapat langsung melakukan pengosongan?",
  },
  {
    category: "Korporasi PT",
    badgeClass: "border-[#C7D2FE] bg-[#EEF2FF] text-[#3730A3]",
    question:
      "Apa syarat dasar pendirian Perseroan Terbatas (PT) dan pengurusan NIB melalui sistem OSS?",
  },
  {
    category: "Litigasi Perdata",
    badgeClass: "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]",
    question:
      "Berapa batas waktu pengajuan banding dalam perkara perdata setelah putusan diucapkan?",
  },
];

interface KlinikThreadTurn {
  id: string;
  question: string;
  maskedQuestion: string;
  timestamp: string;
  response: AskLawResponse | null;
  error?: string;
  errorRetryable?: boolean;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function renderFormattedLegalText(text: string): React.ReactNode {
  const cleaned = text.replace(/#{1,6}\s*/g, "").replace(/`/g, "");
  const parts = cleaned.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#0B2545]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part.replace(/\*\*/g, "")}</React.Fragment>;
  });
}

function stripBoldMarkers(text: string): string {
  return text.replace(/\*\*/g, "").replace(/#{1,6}\s*/g, "").trim();
}

function buildKlinikMemoAst(turn: KlinikThreadTurn): LegalDocumentAST {
  const res = turn.response!;
  const todayStr = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const blocks: LegalDocumentAST["blocks"] = [
    {
      type: "heading_section",
      text: "I. PERTANYAAN & POKOK PERMASALAHAN",
    },
    {
      type: "paragraph",
      text: turn.question,
      align: "justify",
    },
    {
      type: "heading_section",
      text: "II. KESIMPULAN UTAMA",
    },
    {
      type: "callout",
      title: "Kesimpulan Hukum Eksekutif",
      tone: "info",
      text: stripBoldMarkers(res.kesimpulan_utama),
    },
  ];

  if (res.analisis_hukum.length > 0) {
    blocks.push({
      type: "heading_section",
      text: "III. ANALISIS HUKUM & PASAL TERKAIT",
    });
    for (const para of res.analisis_hukum) {
      blocks.push({
        type: "paragraph",
        text: stripBoldMarkers(para),
        align: "justify",
      });
    }
  }

  if (res.langkah_taktis.length > 0) {
    blocks.push({
      type: "heading_section",
      text: "IV. LANGKAH TAKTIS PRIORITAS",
    });
    blocks.push({
      type: "numbered_list",
      style: "arabic",
      items: res.langkah_taktis.map((s) => ({
        label: s.judul || undefined,
        text: stripBoldMarkers(s.uraian),
      })),
    });
  }

  if (res.catatan_risiko.length > 0) {
    blocks.push({
      type: "heading_section",
      text: "V. CATATAN RISIKO & BATASAN PROSEDURAL",
    });
    blocks.push({
      type: "callout",
      title: "Perhatian Risiko Hukum",
      tone: "risk",
      text: res.catatan_risiko.map(stripBoldMarkers).join(" "),
    });
  }

  if (res.dasar_hukum.length > 0) {
    blocks.push({
      type: "heading_section",
      text: "VI. DASAR HUKUM & RUJUKAN PERATURAN",
    });
    blocks.push({
      type: "table",
      caption: "Daftar Peraturan Perundang-undangan Terkait",
      headers: ["Peraturan", "Pasal Terkait", "Status Verifikasi"],
      rows: res.dasar_hukum.map((c) => [
        c.regulasi,
        c.pasal_terkait || "Lihat substansi pasal",
        c.status_verifikasi === "Terverifikasi Pustaka"
          ? "Aktif / Terverifikasi"
          : "Perlu Verifikasi Manual",
      ]),
      columnWidthsPercent: [42, 33, 25],
    });
  }

  if (res.dokumen_wajib.length > 0) {
    blocks.push({
      type: "heading_section",
      text: "VII. DOKUMEN & BUKTI YANG WAJIB DISIAPKAN",
    });
    blocks.push({
      type: "numbered_list",
      style: "bullet",
      items: res.dokumen_wajib.map((d) => ({ text: d })),
    });
  }

  blocks.push({
    type: "callout",
    title: "Catatan Batasan Tanggung Jawab",
    tone: "neutral",
    text: "Ringkasan ini merupakan informasi dan analisis awal berbasis peraturan perundang-undangan Indonesia, bukan nasihat hukum formal pengganti Advokat berizin.",
  });

  return {
    stylePreset: "korporat_modern",
    documentLayout: "memo_opinion_audit",
    category: "memo",
    institutionHeader: {
      orgName: "LEXANUSA — KLINIK RISET & TANYA JAWAB HUKUM",
      subLine: `Memo Jawaban Hukum Eksekutif · Bidang ${res.bidang_hukum}`,
      addressLine: "Platform Kerja Hukum Indonesia · PT Digital Nusantara",
    },
    title: `MEMO JAWABAN HUKUM — ${res.bidang_hukum.toUpperCase()}`,
    documentNumber: `Tanggal: ${todayStr}`,
    metadataTable: [
      { label: "Bidang Hukum", value: res.bidang_hukum },
      { label: "Rujukan Utama", value: res.ringkasan_regulasi_utama },
      { label: "Tanggal Penyusunan", value: todayStr },
    ],
    blocks,
    signatures: [],
    missingPlaceholders: [],
  };
}

function KlinikInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [uxMode] = useUxMode();

  const [initialQuestion, setInitialQuestion] = useState("");
  const [followUpInput, setFollowUpInput] = useState("");
  const [turns, setTurns] = useState<KlinikThreadTurn[]>([]);

  const [piiEnabled, setPiiEnabled] = useState(true);
  const [customPii, setCustomPii] = useState("");
  const [privacyPopoverOpen, setPrivacyPopoverOpen] = useState(false);
  const [showMaskedPreview, setShowMaskedPreview] = useState(false);
  const [customCorpus, setCustomCorpus] = useState<StatuteCorpusEntry[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [loadingStageIdx, setLoadingStageIdx] = useState(0);
  const [inspectedCitation, setInspectedCitation] =
    useState<VerifiedCitation | null>(null);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});
  const [exportingType, setExportingType] = useState<"pdf" | "docx" | null>(
    null
  );

  // Voice dictation + audio upload
  const [isDictating, setIsDictating] = useState(false);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const latestTurnRef = useRef<HTMLDivElement | null>(null);
  const followUpInputRef = useRef<HTMLInputElement | null>(null);

  const isActiveThread = turns.length > 0;

  useEffect(() => {
    setCustomCorpus(LegalStorageService.getCustomCorpus());
  }, []);

  // Cycle loading stages smoothly while generating
  useEffect(() => {
    if (!isLoading) {
      setLoadingStageIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setLoadingStageIdx((prev) => (prev < 2 ? prev + 1 : 2));
    }, 1800);
    return () => window.clearInterval(timer);
  }, [isLoading]);

  // Auto-scroll thread smoothly to latest answer whenever turns update
  useEffect(() => {
    if (turns.length === 0) return;
    const raf = window.requestAnimationFrame(() => {
      if (latestTurnRef.current) {
        latestTurnRef.current.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      } else {
        threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [turns.length, isLoading]);

  const latestCompletedTurn = useMemo(() => {
    for (let i = turns.length - 1; i >= 0; i--) {
      if (turns[i].response) return turns[i];
    }
    return null;
  }, [turns]);

  const activeResponse = latestCompletedTurn?.response ?? null;

  // Client-side safety net: guarantees EVERY statute mentioned in the answer appears on the right panel (NEVER 0 rujukan!)
  const resolvedLegalBasis: NormalizedLegalBasis[] = useMemo(() => {
    if (!activeResponse) return [];
    const combinedText = [
      activeResponse.kesimpulan_utama,
      ...activeResponse.analisis_hukum,
      ...activeResponse.langkah_taktis.map((s) => `${s.judul} ${s.uraian}`),
      ...activeResponse.catatan_risiko,
    ].join("\n");
    return mergeAndNormalizeLegalBasis(
      activeResponse.legal_basis && activeResponse.legal_basis.length > 0
        ? activeResponse.legal_basis
        : activeResponse.dasar_hukum,
      combinedText
    );
  }, [activeResponse]);

  const resolvedRequiredDocs: string[] = useMemo(() => {
    if (!activeResponse) return [];
    const list =
      activeResponse.required_documents &&
      activeResponse.required_documents.length > 0
        ? activeResponse.required_documents
        : activeResponse.dokumen_wajib;
    return Array.isArray(list) ? list.filter(Boolean) : [];
  }, [activeResponse]);

  const checkedDocsCount = useMemo(
    () =>
      resolvedRequiredDocs.filter(
        (doc) => checkedDocs[`${latestCompletedTurn?.id ?? "t"}:${doc}`]
      ).length,
    [resolvedRequiredDocs, checkedDocs, latestCompletedTurn?.id]
  );

  const customPiiTerms = useMemo(
    () =>
      customPii
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    [customPii]
  );

  const activeInputForPreview = isActiveThread ? followUpInput : initialQuestion;
  const piiPreviewResult = useMemo(() => {
    if (!piiEnabled || !activeInputForPreview.trim()) return null;
    return anonymizeIndonesianPii(activeInputForPreview, customPiiTerms);
  }, [piiEnabled, activeInputForPreview, customPiiTerms]);

  const submitQuestion = async (rawTextOverride?: string) => {
    const rawQ = (
      rawTextOverride ?? (isActiveThread ? followUpInput : initialQuestion)
    ).trim();
    if (!rawQ || isLoading) return;

    setPrivacyPopoverOpen(false);
    setVoiceError(null);

    const safeQ = piiEnabled
      ? anonymizeIndonesianPii(rawQ, customPiiTerms).maskedText
      : rawQ;

    const turnId = `turn-${Date.now()}`;
    const timestamp = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });

    // Build prior conversation history from completed turns
    const priorHistory: { role: "user" | "assistant"; content: string }[] = [];
    for (const t of turns) {
      if (t.response) {
        priorHistory.push({ role: "user", content: t.maskedQuestion });
        priorHistory.push({
          role: "assistant",
          content: `${stripBoldMarkers(t.response.kesimpulan_utama)} ${t.response.analisis_hukum.map(stripBoldMarkers).join(" ")}`.slice(
            0,
            1000
          ),
        });
      }
    }

    // Immediately transition to State B and show skeleton at top/latest
    setTurns((prev) => [
      ...prev,
      {
        id: turnId,
        question: rawQ,
        maskedQuestion: safeQ,
        timestamp,
        response: null,
      },
    ]);
    setInitialQuestion("");
    setFollowUpInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/ask-law", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: safeQ,
          history: priorHistory,
          uxMode,
          customCorpus,
        }),
      });

      const text = await res.text();
      let data: {
        result?: AskLawResponse;
        error?: string;
        retryable?: boolean;
      } = {};
      try {
        data = JSON.parse(text);
      } catch {
        data = {
          error:
            "Permintaan belum dapat diselesaikan saat ini. Silakan coba kembali.",
          retryable: true,
        };
      }

      if (!res.ok || !data.result) {
        setTurns((prev) =>
          prev.map((t) =>
            t.id === turnId
              ? {
                  ...t,
                  error:
                    data.error ||
                    "Pertanyaan hukum belum dapat diproses saat ini.",
                  errorRetryable: data.retryable !== false,
                }
              : t
          )
        );
        return;
      }

      setTurns((prev) =>
        prev.map((t) =>
          t.id === turnId ? { ...t, response: data.result! } : t
        )
      );
    } catch {
      setTurns((prev) =>
        prev.map((t) =>
          t.id === turnId
            ? {
                ...t,
                error:
                  "Permintaan belum dapat diselesaikan saat ini. Silakan periksa koneksi Anda dan coba kembali.",
                errorRetryable: true,
              }
            : t
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleRetryTurn = (turn: KlinikThreadTurn) => {
    setTurns((prev) => prev.filter((t) => t.id !== turn.id));
    void submitQuestion(turn.question);
  };

  const handleResetThread = () => {
    if (isDictating) stopDictation();
    setTurns([]);
    setInitialQuestion("");
    setFollowUpInput("");
    setMobilePanelOpen(false);
    setPrivacyPopoverOpen(false);
    setVoiceError(null);
  };

  // Auto-submit ?q=... from Homepage or deep-link
  useEffect(() => {
    const initialQ = searchParams.get("q");
    if (initialQ && initialQ.trim()) {
      void submitQuestion(initialQ.trim());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live Indonesian Web Speech Dictation
  const stopDictation = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    setIsDictating(false);
  };

  const toggleDictation = () => {
    setVoiceError(null);
    if (isDictating) {
      stopDictation();
      return;
    }

    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceError(
        "Dikte suara langsung belum tersedia pada perangkat ini. Gunakan tombol Unggah Rekaman."
      );
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = "id-ID";
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (event) => {
        let finalText = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const item = event.results[i];
          if (item.isFinal && item[0]?.transcript) {
            finalText += `${item[0].transcript.trim()} `;
          }
        }
        if (finalText.trim()) {
          if (isActiveThread) {
            setFollowUpInput((prev) =>
              `${prev.trim()} ${finalText.trim()}`.trim()
            );
          } else {
            setInitialQuestion((prev) =>
              `${prev.trim()} ${finalText.trim()}`.trim()
            );
          }
        }
      };
      rec.onerror = () => {
        setVoiceError(
          "Akses mikrofon tidak tersedia. Pastikan izin mikrofon aktif atau gunakan Unggah Rekaman."
        );
        setIsDictating(false);
      };
      rec.onend = () => {
        setIsDictating(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setIsDictating(true);
    } catch {
      setVoiceError(
        "Tidak dapat memulai perekaman suara. Silakan coba kembali."
      );
      setIsDictating(false);
    }
  };

  // Upload Audio / Voice Note file -> /api/voice-command
  const handleAudioFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setVoiceError(null);
    setIsUploadingAudio(true);
    try {
      const formData = new FormData();
      formData.append("audio", file);
      formData.append("institution", "perusahaan");
      formData.append("mode", "chat");

      const res = await fetch("/api/voice-command", {
        method: "POST",
        body: formData,
      });
      const text = await res.text();
      let data: {
        result?: { instruksi_rapi?: string; transkrip_asli?: string };
        error?: string;
      } = {};
      try {
        data = JSON.parse(text);
      } catch {
        data = { error: "Rekaman suara belum dapat diproses saat ini." };
      }

      const transcript = (
        data.result?.instruksi_rapi ||
        data.result?.transkrip_asli ||
        ""
      ).trim();

      if (!res.ok || !transcript) {
        setVoiceError(
          data.error || "Rekaman suara belum dapat ditranskripsi saat ini."
        );
        return;
      }

      const safe = piiEnabled
        ? anonymizeIndonesianPii(transcript, customPiiTerms).maskedText
        : transcript;
      void submitQuestion(safe);
    } catch {
      setVoiceError("Gagal mengunggah rekaman suara. Silakan coba kembali.");
    } finally {
      setIsUploadingAudio(false);
    }
  };

  // 1-Click Workflow Bridges
  const handleBridgeToStudio = () => {
    if (!latestCompletedTurn?.response) return;
    const res = latestCompletedTurn.response;
    const legalBasisList = res.dasar_hukum
      .map((c) =>
        c.pasal_terkait ? `${c.regulasi} (${c.pasal_terkait})` : c.regulasi
      )
      .join("; ");

    const richPrompt = [
      res.saran_fitur_lanjutan.saran_dokumen_prompt ||
        `Buatkan draf dokumen hukum resmi untuk kasus: ${latestCompletedTurn.question}`,
      `\nKonteks Kasus: ${latestCompletedTurn.question}`,
      `Ringkasan Analisis: ${stripBoldMarkers(res.kesimpulan_utama)}`,
      legalBasisList ? `Dasar Hukum Terkait: ${legalBasisList}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(
          "lexanusa_klinik_handoff",
          JSON.stringify({
            prompt: richPrompt,
            bidang: res.bidang_hukum,
          })
        );
      } catch {
        // ignore storage error
      }
    }

    const baseHref = res.saran_fitur_lanjutan.href.startsWith("/workspace")
      ? res.saran_fitur_lanjutan.href
      : "/workspace?inst=perusahaan&mod=corp-kontrak&tool=draft";
    const sep = baseHref.includes("?") ? "&" : "?";
    router.push(`${baseHref}${sep}mode=pro&handoff=klinik`);
  };

  const handleBridgeToAdvocate = () => {
    const spec = activeResponse?.specialty_id || "perdata";
    router.push(`/konsultasi?specialty=${encodeURIComponent(spec)}`);
  };

  const handleExportMemo = async (format: "pdf" | "docx") => {
    if (!latestCompletedTurn?.response || exportingType) return;
    setExportingType(format);
    try {
      const ast = buildKlinikMemoAst(latestCompletedTurn);
      const slug = latestCompletedTurn.response.bidang_hukum
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "");
      const baseName = `Memo_Klinik_Hukum_${slug || "LexaNusa"}`;
      if (format === "pdf") {
        await exportLegalPdf(ast, `${baseName}.pdf`);
      } else {
        await exportLegalDocx(ast, `${baseName}.docx`);
      }
    } finally {
      setExportingType(null);
    }
  };

  const handleCopySummary = async () => {
    if (!latestCompletedTurn?.response) return;
    const res = latestCompletedTurn.response;
    const plainText = [
      `MEMO JAWABAN HUKUM LEXANUSA — ${res.bidang_hukum}`,
      `Pertanyaan: ${latestCompletedTurn.question}`,
      "",
      `KESIMPULAN UTAMA:\n${stripBoldMarkers(res.kesimpulan_utama)}`,
      "",
      res.analisis_hukum.length > 0
        ? `ANALISIS HUKUM:\n${res.analisis_hukum.map(stripBoldMarkers).join("\n\n")}`
        : "",
      "",
      res.langkah_taktis.length > 0
        ? `LANGKAH TAKTIS PRIORITAS:\n${res.langkah_taktis.map((s, i) => `${i + 1}. ${s.judul}: ${stripBoldMarkers(s.uraian)}`).join("\n")}`
        : "",
      "",
      res.dasar_hukum.length > 0
        ? `DASAR HUKUM:\n${res.dasar_hukum.map((c) => `- ${c.regulasi}${c.pasal_terkait ? ` (${c.pasal_terkait})` : ""}`).join("\n")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await navigator.clipboard.writeText(plainText);
      setCopiedId(latestCompletedTurn.id);
      window.setTimeout(() => setCopiedId(null), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const renderPrivacyPopover = (align: "bottom" | "top") => {
    if (!privacyPopoverOpen) return null;
    return (
      <div
        className={`absolute left-0 z-30 w-full max-w-md rounded-xl border border-[#A7F3D0] bg-white p-3.5 shadow-xl ${
          align === "bottom" ? "top-full mt-2" : "bottom-full mb-2"
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#065F46]">
            <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.8} />
            <span>Pelindungan Data Pribadi (UU No. 27/2022)</span>
          </div>
          <button
            type="button"
            onClick={() => setPrivacyPopoverOpen(false)}
            className="rounded p-0.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            aria-label="Tutup pengaturan privasi"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-2.5 space-y-2.5 text-xs">
          <label className="flex cursor-pointer items-center justify-between gap-2">
            <span className="font-medium text-[#0F172A]">
              Samarkan otomatis NIK, nomor HP, rekening &amp; email
            </span>
            <input
              type="checkbox"
              checked={piiEnabled}
              onChange={(e) => setPiiEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-[#CBD5E1] accent-[#047857]"
            />
          </label>

          {piiEnabled && (
            <>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-[#475569]">
                  Istilah / nama khusus tambahan (pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={customPii}
                  onChange={(e) => setCustomPii(e.target.value)}
                  placeholder="Contoh: PT Maju Bersama, Budi Santoso"
                  className="w-full rounded-lg border border-[#DCE4EF] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowMaskedPreview((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                >
                  <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {showMaskedPreview
                    ? "Sembunyikan Teks Tersamar"
                    : "Lihat Teks Tersamar"}
                </button>
                <span className="text-[11px] text-[#047857]">
                  Diproses lokal sebelum dikirim
                </span>
              </div>

              {showMaskedPreview && (
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[11px] leading-relaxed text-[#334155]">
                  {piiPreviewResult ? (
                    piiPreviewResult.maskedText
                  ) : (
                    <span className="text-[#64748B]">
                      Ketik pertanyaan terlebih dahulu untuk melihat pratinjau
                      penyamaran data.
                    </span>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  const renderRightPanelContent = () => (
    <div className="space-y-4">
      {/* Card 1: Dasar Hukum Terverifikasi */}
      <section className="rounded-xl border border-[#DCE4EF] bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2.5">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-[#1D4ED8]" strokeWidth={1.8} />
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#0B2545]">
              Dasar Hukum Terverifikasi
            </h2>
          </div>
          {activeResponse && (
            <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-bold text-[#1D4ED8]">
              {resolvedLegalBasis.length} rujukan
            </span>
          )}
        </div>

        <div className="mt-3 space-y-2.5">
          {!activeResponse ? (
            <div className="space-y-2">
              <div className="h-14 animate-pulse rounded-lg bg-[#F1F5F9]" />
              <div className="h-14 animate-pulse rounded-lg bg-[#F1F5F9]" />
            </div>
          ) : resolvedLegalBasis.length === 0 ? (
            <p className="text-xs leading-relaxed text-[#475569]">
              Analisis mengacu pada asas dan ketentuan hukum positif Indonesia
              yang relevan dengan pokok pertanyaan Anda.
            </p>
          ) : (
            resolvedLegalBasis.map((lb) => {
              const badgeStyle =
                lb.status === "berlaku"
                  ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                  : lb.status === "diubah"
                    ? "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
                    : "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]";
              const inspectable: VerifiedCitation = {
                source_id: lb.source_id ?? null,
                regulasi: lb.title
                  ? `${lb.regulation} — ${lb.title}`
                  : lb.regulation,
                status_verifikasi:
                  lb.status === "berlaku"
                    ? "Terverifikasi Pustaka"
                    : "Perlu Verifikasi Manual",
                kutipan_relevan:
                  lb.note ||
                  (lb.articles.length > 0
                    ? `Ketentuan terkait pada ${lb.articles.join(", ")}.`
                    : lb.title),
              };
              return (
                <button
                  key={lb.id}
                  type="button"
                  onClick={() => setInspectedCitation(inspectable)}
                  className="group w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-left transition hover:border-[#1D4ED8] hover:bg-[#EFF6FF]/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold leading-snug text-[#0B2545] group-hover:text-[#1D4ED8]">
                      {lb.regulation}
                    </p>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeStyle}`}
                    >
                      {lb.statusLabel}
                    </span>
                  </div>
                  {lb.title && (
                    <p className="mt-0.5 text-[11px] font-medium leading-snug text-[#334155]">
                      {lb.title}
                    </p>
                  )}
                  {lb.articles.length > 0 && (
                    <div className="mt-1.5 inline-flex flex-wrap items-center gap-1 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
                      <span>{lb.articles.join(" · ")}</span>
                    </div>
                  )}
                  {lb.note && (
                    <p className="mt-1 text-[10px] leading-relaxed text-[#64748B]">
                      {lb.note}
                    </p>
                  )}
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Card 2: Dokumen / Bukti yang Wajib Disiapkan */}
      <section className="rounded-xl border border-[#DCE4EF] bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2.5">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-[#047857]" strokeWidth={1.8} />
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#0B2545]">
              Dokumen / Bukti Wajib Disiapkan
            </h2>
          </div>
          {activeResponse && resolvedRequiredDocs.length > 0 && (
            <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#047857]">
              {checkedDocsCount}/{resolvedRequiredDocs.length} siap
            </span>
          )}
        </div>

        <div className="mt-3">
          {!activeResponse ? (
            <div className="space-y-2">
              <div className="h-6 animate-pulse rounded bg-[#F1F5F9]" />
              <div className="h-6 animate-pulse rounded bg-[#F1F5F9]" />
              <div className="h-6 animate-pulse rounded bg-[#F1F5F9]" />
            </div>
          ) : (
            <ul className="space-y-2">
              {resolvedRequiredDocs.map((doc, idx) => {
                const checkKey = `${latestCompletedTurn?.id ?? "t"}:${doc}`;
                const isChecked = Boolean(checkedDocs[checkKey]);
                return (
                  <li key={idx}>
                    <label className="flex cursor-pointer items-start gap-2 rounded-lg p-1 text-xs leading-snug transition hover:bg-[#F8FAFC]">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() =>
                          setCheckedDocs((prev) => ({
                            ...prev,
                            [checkKey]: !prev[checkKey],
                          }))
                        }
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-[#CBD5E1] accent-[#047857]"
                      />
                      <span
                        className={
                          isChecked
                            ? "text-[#64748B] line-through"
                            : "text-[#0F172A]"
                        }
                      >
                        {doc}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Card 3: Tindak Lanjut 1-Klik */}
      <section className="rounded-xl border border-[#BFDBFE] bg-white p-4 shadow-2xs">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2.5">
          <Briefcase className="h-4 w-4 text-[#1D4ED8]" strokeWidth={1.8} />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#0B2545]">
            Tindak Lanjut 1-Klik
          </h2>
        </div>

        <div className="mt-3 space-y-2.5">
          <button
            type="button"
            disabled={!activeResponse}
            onClick={handleBridgeToStudio}
            className="btn-tactile flex w-full items-center justify-between gap-2 rounded-xl bg-[#1D4ED8] px-3.5 py-2.5 text-left text-xs font-semibold text-white transition hover:bg-[#1E40AF] disabled:opacity-50"
          >
            <span className="flex items-center gap-2">
              <FileText className="h-4 w-4 shrink-0" strokeWidth={1.8} />
              <span>Buat Surat / Dokumen Kasus Ini</span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          </button>

          <button
            type="button"
            disabled={!activeResponse}
            onClick={handleBridgeToAdvocate}
            className="btn-tactile flex w-full items-center justify-between gap-2 rounded-xl bg-[#0B2545] px-3.5 py-2.5 text-left text-xs font-semibold text-white transition hover:bg-[#103563] disabled:opacity-50"
          >
            <span className="flex items-center gap-2">
              <Scale className="h-4 w-4 shrink-0 text-[#34D399]" strokeWidth={1.8} />
              <span>Konsultasi ke Advokat Bidang Ini</span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          </button>

          {/* Utility Export Row */}
          <div className="grid grid-cols-3 gap-1.5 pt-1">
            <button
              type="button"
              disabled={!activeResponse || exportingType !== null}
              onClick={() => void handleExportMemo("pdf")}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#DCE4EF] bg-[#F8FAFC] px-2 py-2 text-[11px] font-semibold text-[#0B2545] transition hover:border-[#1D4ED8] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] disabled:opacity-50"
            >
              {exportingType === "pdf" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" strokeWidth={1.8} />
              )}
              <span>PDF</span>
            </button>

            <button
              type="button"
              disabled={!activeResponse || exportingType !== null}
              onClick={() => void handleExportMemo("docx")}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#DCE4EF] bg-[#F8FAFC] px-2 py-2 text-[11px] font-semibold text-[#0B2545] transition hover:border-[#1D4ED8] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] disabled:opacity-50"
            >
              {exportingType === "docx" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileText className="h-3.5 w-3.5" strokeWidth={1.8} />
              )}
              <span>Word</span>
            </button>

            <button
              type="button"
              disabled={!activeResponse}
              onClick={() => void handleCopySummary()}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#DCE4EF] bg-[#F8FAFC] px-2 py-2 text-[11px] font-semibold text-[#0B2545] transition hover:border-[#047857] hover:bg-[#ECFDF5] hover:text-[#047857] disabled:opacity-50"
            >
              {copiedId && copiedId === latestCompletedTurn?.id ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#047857]" strokeWidth={2} />
                  <span className="text-[#047857]">Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.8} />
                  <span>Salin</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>
    </div>
  );

  const loadingStages = [
    "Menyamarkan data sensitif (UU PDP)",
    "Memeriksa dasar hukum berlaku",
    "Menyusun analisis eksekutif...",
  ];

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#F4F7FB] text-[#0F172A]">
      <PortalHeader />

      {/* Hidden audio file input */}
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm,.aac"
        onChange={handleAudioFileSelected}
        className="hidden"
      />

      {/* STATE A: Empty / Ready State — Zero-Scroll 100vh Centered Executive Prompt */}
      {!isActiveThread ? (
        <main className="flex h-[calc(100dvh-56px)] flex-1 items-start justify-center overflow-y-auto px-3.5 py-5 sm:items-center sm:px-6 lg:h-[calc(100dvh-64px)]">
          <div className="w-full max-w-3xl space-y-5">
            {/* Compact Authoritative Header */}
            <div className="space-y-2 text-center">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1 text-[11px] font-semibold text-[#1D4ED8]">
                <Scale className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>
                  Klinik Hukum LexaNusa ·{" "}
                  {uxMode === "pro" ? "Mode Lengkap (Pro)" : "Mode Mudah"}
                </span>
              </div>
              <h1 className="font-legal-serif text-2xl font-bold tracking-tight text-[#0B2545] sm:text-3xl">
                Klinik Riset &amp; Tanya Jawab Hukum Indonesia
              </h1>
              <p className="mx-auto max-w-2xl text-sm text-[#475569]">
                Tanyakan kasus hukum secara tertulis atau lewat suara — dapatkan
                analisis pasal berlaku dan langkah taktis dalam hitungan detik.
              </p>
            </div>

            {/* Compact Rounded Prompt Box with Inside Bottom Toolbar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitQuestion();
              }}
              className="relative rounded-2xl border border-[#CBD5E1] bg-white shadow-md transition focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/15"
            >
              <textarea
                rows={3}
                value={initialQuestion}
                onChange={(e) => setInitialQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void submitQuestion();
                  }
                }}
                placeholder="Tuliskan permasalahan hukum Anda... Contoh: Bagaimana ketentuan pesangon jika terjadi PHK tanpa surat peringatan?"
                className="min-h-[108px] w-full resize-none rounded-t-2xl bg-transparent px-4 pt-3.5 pb-2 text-sm leading-relaxed text-[#0F172A] placeholder:text-[#64748B] focus:outline-none"
              />

              {/* Inside Bottom Toolbar */}
              <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 rounded-b-2xl">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isLoading || isUploadingAudio}
                    onClick={toggleDictation}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                      isDictating
                        ? "border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]"
                        : "border-[#DCE4EF] bg-white text-[#0B2545] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                    }`}
                  >
                    {isDictating ? (
                      <>
                        <MicOff className="h-3.5 w-3.5 animate-pulse" strokeWidth={1.8} />
                        <span>Hentikan Suara</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5 text-[#1D4ED8]" strokeWidth={1.8} />
                        <span>Rekam Suara</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isLoading || isUploadingAudio}
                    onClick={() => audioInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] transition hover:border-[#1D4ED8] hover:text-[#1D4ED8] disabled:opacity-50"
                  >
                    {isUploadingAudio ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1D4ED8]" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 text-[#475569]" strokeWidth={1.8} />
                    )}
                    <span>Unggah Rekaman / Berkas</span>
                  </button>

                  {/* 1-Line Collapsible Privacy Pill */}
                  <button
                    type="button"
                    onClick={() => setPrivacyPopoverOpen((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                      piiEnabled
                        ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                        : "border-[#E2E8F0] bg-white text-[#64748B]"
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
                    <span>
                      {piiEnabled
                        ? "Privasi UU PDP Aktif (Atur)"
                        : "Privasi UU PDP Nonaktif"}
                    </span>
                    {privacyPopoverOpen ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || !initialQuestion.trim()}
                  className="btn-tactile inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1E40AF] disabled:opacity-50 sm:h-auto sm:w-auto"
                >
                  <span>Ajukan Pertanyaan</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                </button>

                {renderPrivacyPopover("bottom")}
              </div>
            </form>

            {voiceError && (
              <div className="flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs text-[#991B1B]">
                <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                <span>{voiceError}</span>
              </div>
            )}

            {/* 2x2 Compact Grid of 4 Example Cards */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Contoh Pertanyaan Hukum Populer
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {SAMPLE_CARDS.map((card) => (
                  <button
                    key={card.category}
                    type="button"
                    disabled={isLoading}
                    onClick={() => void submitQuestion(card.question)}
                    className="group flex flex-col items-start gap-1.5 rounded-xl border border-[#DCE4EF] bg-white p-3.5 text-left transition hover:border-[#1D4ED8] hover:bg-[#EFF6FF]/35 hover:shadow-xs"
                  >
                    <span
                      className={`inline-flex rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${card.badgeClass}`}
                    >
                      {card.category}
                    </span>
                    <span className="line-clamp-2 text-xs font-medium leading-relaxed text-[#0F172A] group-hover:text-[#1D4ED8]">
                      {card.question}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </main>
      ) : (
        /* STATE B: Active Research Thread — Locked 100dvh 2-Column Split Layout */
        <div className="grid h-[calc(100dvh-56px)] flex-1 grid-cols-1 overflow-hidden lg:h-[calc(100dvh-64px)] lg:grid-cols-[1fr_340px]">
          {/* LEFT COLUMN: Main Research Thread */}
          <div className="flex h-full flex-col overflow-hidden">
            {/* 1. Compact Sticky Top Context Bar */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#DCE4EF] bg-white px-4 py-2.5 sm:px-6">
              <div className="flex min-w-0 items-center gap-2">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8]">
                  <BookOpen className="h-3.5 w-3.5" strokeWidth={1.8} />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-[#0B2545]">
                      {activeResponse
                        ? activeResponse.bidang_hukum
                        : "Analisis Hukum Aktif"}
                    </span>
                    {activeResponse?.ringkasan_regulasi_utama && (
                      <span className="truncate rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
                        {activeResponse.ringkasan_regulasi_utama}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobilePanelOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1.5 text-xs font-semibold text-[#1D4ED8] lg:hidden"
                >
                  <PanelRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                  <span>
                    Dasar Hukum ({resolvedLegalBasis.length}) &amp; Aksi
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleResetThread}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B2545] transition hover:border-[#1D4ED8] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Pertanyaan Baru</span>
                </button>
              </div>
            </div>

            {/* 2. Scrollable Thread Area */}
            <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
              <div className="mx-auto max-w-3xl space-y-6">
                {turns.map((turn, idx) => {
                  const isLatest = idx === turns.length - 1;
                  return (
                    <div
                      key={turn.id}
                      ref={isLatest ? latestTurnRef : undefined}
                      className="space-y-4"
                    >
                      {/* Executive User Question Bubble */}
                      <div className="flex items-start justify-between gap-3 rounded-xl border border-[#DCE4EF] bg-white px-4 py-3 shadow-2xs">
                        <div className="space-y-0.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                            Pertanyaan Anda · {turn.timestamp}
                          </p>
                          <p className="text-sm font-semibold leading-snug text-[#0B2545]">
                            {turn.question}
                          </p>
                        </div>
                      </div>

                      {/* Loading Skeleton Card with Live Stage Indicator */}
                      {!turn.response && !turn.error && (
                        <div className="space-y-4 rounded-2xl border border-[#BFDBFE] bg-white p-5 shadow-xs">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
                            <Loader2
                              className="h-4 w-4 animate-spin shrink-0"
                              strokeWidth={2}
                            />
                            <span>
                              {loadingStages.map((stage, sIdx) => (
                                <React.Fragment key={stage}>
                                  <span
                                    className={
                                      sIdx <= loadingStageIdx
                                        ? "text-[#1D4ED8]"
                                        : "text-[#94A3B8]"
                                    }
                                  >
                                    {stage}
                                  </span>
                                  {sIdx < loadingStages.length - 1 && (
                                    <span className="mx-1.5 text-[#94A3B8]">
                                      →
                                    </span>
                                  )}
                                </React.Fragment>
                              ))}
                            </span>
                          </div>
                          <div className="space-y-2.5 border-l-4 border-[#BFDBFE] bg-[#F8FAFC] p-4 rounded-r-xl">
                            <div className="h-3.5 w-32 animate-pulse rounded bg-[#DCE4EF]" />
                            <div className="h-3.5 w-full animate-pulse rounded bg-[#E2E8F0]" />
                            <div className="h-3.5 w-5/6 animate-pulse rounded bg-[#E2E8F0]" />
                          </div>
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className="h-16 animate-pulse rounded-xl bg-[#F1F5F9]" />
                            <div className="h-16 animate-pulse rounded-xl bg-[#F1F5F9]" />
                          </div>
                        </div>
                      )}

                      {/* Error Card */}
                      {turn.error && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]">
                          <span className="flex items-start gap-2">
                            <AlertCircle
                              className="mt-0.5 h-4 w-4 shrink-0"
                              strokeWidth={1.8}
                            />
                            <span>{turn.error}</span>
                          </span>
                          {turn.errorRetryable && (
                            <button
                              type="button"
                              onClick={() => handleRetryTurn(turn)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#991B1B] bg-white px-3 py-1.5 text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
                            >
                              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.8} />
                              <span>Coba Lagi</span>
                            </button>
                          )}
                        </div>
                      )}

                      {/* Upgraded Executive Legal Brief Answer Card */}
                      {turn.response && (
                        <article className="space-y-5 rounded-2xl border border-[#DCE4EF] bg-white p-5 sm:p-6 font-sans shadow-xs">
                          {/* A. KESIMPULAN UTAMA */}
                          <section className="rounded-r-xl border-l-4 border-[#1D4ED8] bg-[#EFF6FF]/60 p-4">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                              Kesimpulan Utama
                            </p>
                            <p className="mt-1.5 text-[15px] leading-[1.65] text-[#0F172A]">
                              {renderFormattedLegalText(
                                turn.response.kesimpulan_utama
                              )}
                            </p>
                          </section>

                          {/* B. ANALISIS HUKUM & PASAL TERKAIT */}
                          {turn.response.analisis_hukum.length > 0 && (
                            <section className="space-y-2.5">
                              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0B2545]">
                                Analisis Hukum &amp; Pasal Terkait
                              </h3>
                              <div className="space-y-2.5 text-sm leading-[1.65] text-[#1E293B]">
                                {turn.response.analisis_hukum.map((para, pIdx) => (
                                  <p key={pIdx}>
                                    {renderFormattedLegalText(para)}
                                  </p>
                                ))}
                              </div>
                            </section>
                          )}

                          {/* C. LANGKAH TAKTIS PRIORITAS */}
                          {turn.response.langkah_taktis.length > 0 && (
                            <section className="space-y-2.5">
                              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0B2545]">
                                Langkah Taktis Prioritas
                              </h3>
                              <ol className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                {turn.response.langkah_taktis.map(
                                  (step, sIdx) => (
                                    <li
                                      key={sIdx}
                                      className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                                    >
                                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#0B2545] text-xs font-bold text-white">
                                        {sIdx + 1}
                                      </span>
                                      <div className="min-w-0 space-y-0.5">
                                        <p className="text-xs font-bold leading-snug text-[#0B2545]">
                                          {step.judul}
                                        </p>
                                        <p className="text-xs leading-[1.6] text-[#334155]">
                                          {renderFormattedLegalText(step.uraian)}
                                        </p>
                                      </div>
                                    </li>
                                  )
                                )}
                              </ol>
                            </section>
                          )}

                          {/* D. CATATAN RISIKO & BATASAN */}
                          {turn.response.catatan_risiko.length > 0 && (
                            <section className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4">
                              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#92400E]">
                                <AlertTriangle
                                  className="h-4 w-4 shrink-0"
                                  strokeWidth={1.8}
                                />
                                <span>Catatan Risiko &amp; Batasan</span>
                              </div>
                              <ul className="mt-2 space-y-1.5 text-xs leading-[1.6] text-[#78350F]">
                                {turn.response.catatan_risiko.map((r, rIdx) => (
                                  <li key={rIdx} className="flex items-start gap-2">
                                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B45309]" />
                                    <span>{renderFormattedLegalText(r)}</span>
                                  </li>
                                ))}
                              </ul>
                            </section>
                          )}

                          {/* E. PERTANYAAN LANJUTAN DISARANKAN (Only on latest turn) */}
                          {isLatest &&
                            turn.response.pertanyaan_lanjutan.length > 0 && (
                              <section className="space-y-2 border-t border-[#E2E8F0] pt-4">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                                  Pertanyaan Lanjutan Disarankan
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  {turn.response.pertanyaan_lanjutan.map(
                                    (fq, fqIdx) => (
                                      <button
                                        key={fqIdx}
                                        type="button"
                                        disabled={isLoading}
                                        onClick={() => void submitQuestion(fq)}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF]/60 px-3 py-1.5 text-left text-xs font-medium text-[#1D4ED8] transition hover:border-[#1D4ED8] hover:bg-[#EFF6FF] disabled:opacity-50"
                                      >
                                        <span>{fq}</span>
                                        <ArrowRight
                                          className="h-3 w-3 shrink-0"
                                          strokeWidth={2}
                                        />
                                      </button>
                                    )
                                  )}
                                </div>
                              </section>
                            )}

                          {/* F. Subtle Institutional Disclaimer Footer */}
                          <footer className="border-t border-[#E2E8F0] pt-3 text-[11px] leading-relaxed text-[#64748B]">
                            Ringkasan ini merupakan informasi dan analisis awal
                            berbasis peraturan perundang-undangan Indonesia,
                            bukan nasihat hukum formal pengganti Advokat berizin.
                          </footer>
                        </article>
                      )}
                    </div>
                  );
                })}
                <div ref={threadEndRef} />
              </div>
            </div>

            {/* 3. Compact Sticky Bottom Follow-Up Bar */}
            <div className="relative shrink-0 border-t border-[#DCE4EF] bg-white px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:px-6">
              <div className="relative mx-auto max-w-3xl">
                {renderPrivacyPopover("top")}

                {voiceError && (
                  <p className="mb-2 text-xs text-[#991B1B]">{voiceError}</p>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void submitQuestion();
                  }}
                  className="flex items-center gap-1.5 sm:gap-2"
                >
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={toggleDictation}
                    aria-label={isDictating ? "Hentikan rekaman" : "Rekam suara"}
                    className={`inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition sm:px-3 ${
                      isDictating
                        ? "border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]"
                        : "border-[#DCE4EF] bg-[#F8FAFC] text-[#0B2545] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                    }`}
                  >
                    {isDictating ? (
                      <>
                        <MicOff className="h-4 w-4 animate-pulse" strokeWidth={1.8} />
                        <span className="hidden sm:inline">Hentikan</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4 text-[#1D4ED8]" strokeWidth={1.8} />
                        <span className="hidden sm:inline">Rekam Suara</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setPrivacyPopoverOpen((v) => !v)}
                    aria-label="Pengaturan privasi UU PDP"
                    className={`hidden h-11 shrink-0 items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition sm:inline-flex ${
                      piiEnabled
                        ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                        : "border-[#DCE4EF] bg-[#F8FAFC] text-[#64748B]"
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                    <span className="hidden md:inline">Privasi UU PDP</span>
                  </button>

                  <input
                    ref={followUpInputRef}
                    type="text"
                    value={followUpInput}
                    onChange={(e) => setFollowUpInput(e.target.value)}
                    disabled={isLoading}
                    placeholder="Tanyakan lanjutan dari kasus ini..."
                    className="h-11 min-w-0 flex-1 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-base text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:bg-white focus:outline-none disabled:opacity-60 sm:px-3.5 sm:text-sm"
                  />

                  <button
                    type="submit"
                    disabled={isLoading || !followUpInput.trim()}
                    className="btn-tactile inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-3.5 text-xs font-semibold text-white transition hover:bg-[#1E40AF] disabled:opacity-50 sm:px-4"
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" strokeWidth={2} />
                    )}
                    <span>Kirim</span>
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Sticky Executive Action & Legal Basis Panel (Desktop) */}
          <aside className="hidden h-full flex-col overflow-y-auto border-l border-[#DCE4EF] bg-slate-50/80 p-4 lg:flex">
            {renderRightPanelContent()}
          </aside>
        </div>
      )}

      {/* Mobile Drawer for Right Executive Panel */}
      {mobilePanelOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#0B2545]/50 lg:hidden">
          <div className="flex h-full w-full max-w-sm flex-col bg-[#F4F7FB] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#DCE4EF] bg-white px-4 py-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0B2545]">
                Dasar Hukum &amp; Tindak Lanjut
              </span>
              <button
                type="button"
                onClick={() => setMobilePanelOpen(false)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EF] px-2.5 py-1 text-xs font-semibold text-[#0B2545]"
              >
                <X className="h-3.5 w-3.5" />
                <span>Tutup</span>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {renderRightPanelContent()}
            </div>
          </div>
        </div>
      )}

      <CitationInspectorDrawer
        citation={inspectedCitation}
        customCorpus={customCorpus}
        onClose={() => setInspectedCitation(null)}
      />
    </div>
  );
}

export default function KlinikPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh items-center justify-center bg-[#F4F7FB] text-xs font-medium text-[#475569]">
          Memuat Klinik Riset &amp; Tanya Jawab Hukum...
        </div>
      }
    >
      <KlinikInner />
    </Suspense>
  );
}
