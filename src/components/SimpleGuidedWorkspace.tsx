"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCheck2,
  FileSearch,
  FileText,
  FileUp,
  HelpCircle,
  Landmark,
  Loader2,
  Mic,
  PenLine,
  Printer,
  Scale,
  ShieldCheck,
  Square,
  Users,
} from "lucide-react";
import { useAccessibility } from "@/components/AccessibilityProvider";
import { DocumentPaperPreview } from "@/components/DocumentPaperPreview";
import { LexaNusaLogo } from "@/components/LexaNusaLogo";
import {
  rehydrateDocumentAST,
  rehydrateSensitiveData,
  tokenizeSensitiveData,
} from "@/lib/anonymizer";
import { buildBilingualContractAST } from "@/lib/bilingual-contract";
import { buildCitationScorecard } from "@/lib/citation-scorecard";
import {
  DOCUMENT_INTAKE_SCHEMAS,
  buildStructuredIntakePrompt,
  type IntakeSchemaId,
} from "@/lib/document-intake-schemas";
import { plainTextToDocumentAST } from "@/lib/document-normalizer";
import { exportLegalDocx } from "@/lib/export-docx";
import { exportLegalPdf } from "@/lib/export-pdf";
import { exportRedlineRiskDocx } from "@/lib/export-redline-docx";
import { exportVectorPrintPdf } from "@/lib/print-pdf-bridge";
import { streamDraftEndpoint } from "@/lib/stream-client";
import type { LegalDocumentAST } from "@/types/document-ast";
import type { ContractAnalysisResult } from "@/types/legal";

interface SimpleDocChoice {
  id: string;
  label: string;
  desc: string;
  schemaId: IntakeSchemaId;
  docTypeHint: string;
  supportsBilingual?: boolean;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const SIMPLE_DOC_CHOICES: SimpleDocChoice[] = [
  {
    id: "somasi",
    label: "Surat Somasi / Teguran",
    desc: "Teguran resmi untuk keterlambatan pembayaran, utang, atau ingkar janji.",
    schemaId: "formal_letter_somasi",
    docTypeHint: "Surat Somasi / Teguran Hukum",
    icon: FileText,
  },
  {
    id: "kontrak",
    label: "Kontrak / Perjanjian Kerja Sama",
    desc: "Perjanjian bisnis, bagi hasil, sewa menyewa, jual beli, atau vendor.",
    schemaId: "contract_agreement",
    docTypeHint: "Perjanjian Kerja Sama / Bagi Hasil",
    supportsBilingual: true,
    icon: FileCheck2,
  },
  {
    id: "kuasa",
    label: "Surat Kuasa Khusus",
    desc: "Pemberian kuasa resmi kepada Advokat untuk mewakili perkara di pengadilan.",
    schemaId: "surat_kuasa",
    docTypeHint: "Surat Kuasa Khusus",
    icon: PenLine,
  },
  {
    id: "pleidoi",
    label: "Pleidoi / Nota Pembelaan",
    desc: "Nota pembelaan terdakwa di Pengadilan Negeri lengkap dengan Petitum.",
    schemaId: "pleidoi",
    docTypeHint: "Gugatan / Jawaban / Memori Pengadilan",
    icon: Scale,
  },
  {
    id: "gugatan",
    label: "Gugatan / Jawaban Pengadilan",
    desc: "Gugatan perdata, PTUN, PHI, atau jawaban & eksepsi perkara.",
    schemaId: "gugatan_perdata_tun_phi",
    docTypeHint: "Gugatan / Jawaban / Memori Pengadilan",
    icon: Scale,
  },
  {
    id: "akta",
    label: "Konsep Akta Notaris / PPAT (PPJB, AJB, PT)",
    desc: "Rancangan akta tanah/bangunan atau pendirian PT standar UUJN (margin 4 cm).",
    schemaId: "notarial_deed",
    docTypeHint: "Konsep Akta Notaris / PPAT (PPJB / AJB / PT)",
    icon: Building2,
  },
  {
    id: "sk_na",
    label: "SK Pejabat / Peraturan / Naskah Akademik",
    desc: "Naskah dinas Kementerian/Pemda standar UU No. 12/2011 (Bookman Old Style).",
    schemaId: "government_decree_sk",
    docTypeHint: "Surat Keputusan (SK) / Naskah Dinas",
    icon: Landmark,
  },
  {
    id: "bebas",
    label: "Dokumen Lainnya (Tulis Bebas)",
    desc: "Ceritakan surat atau laporan hukum apa pun yang Bapak/Ibu perlukan.",
    schemaId: "contract_agreement",
    docTypeHint: "Sesuaikan Otomatis dari Instruksi",
    icon: BookOpen,
  },
];

const DEMO_SAMPLE_SOMASI_AST: LegalDocumentAST = {
  stylePreset: "klasik_hukum",
  documentLayout: "formal_letter",
  category: "letter",
  institutionHeader: {
    orgName: "KANTOR HUKUM PRATAMA, WIJAYA & REKAN",
    subLine: "Advokat & Konsultan Hukum Korporasi",
    addressLine: "Jl. Basuki Rahmat No. 88, Surabaya · Telp. (031) 534-2190",
  },
  title: "SURAT TEGURAN HUKUM (SOMASI PERTAMA)",
  documentNumber: "Nomor: 014/SOM-I/PWR/IV/2026",
  datePlaceLine: "Surabaya, 14 April 2026",
  metadataTable: [
    { label: "Nomor", value: "014/SOM-I/PWR/IV/2026" },
    { label: "Lampiran", value: "1 (satu) berkas salinan Invoice & PKS" },
    {
      label: "Perihal",
      value: "Somasi Pertama atas Keterlambatan Pembayaran Kewajiban Kontrak",
    },
    {
      label: "Kepada Yth.",
      value: "Direktur Utama PT Mitra Niaga Abadi, di Jakarta Selatan",
    },
  ],
  blocks: [
    {
      type: "paragraph",
      text: "Dengan hormat, bertindak untuk dan atas nama Klien kami, PT Nusantara Distribusi Utama (selanjutnya disebut Klien Kami), berdasarkan Surat Kuasa Khusus tertanggal 10 April 2026, dengan ini kami menyampaikan Surat Teguran Hukum (Somasi Pertama) sebagai berikut:",
      align: "justify",
    },
    {
      type: "numbered_list",
      style: "arabic",
      items: [
        {
          text: "Bahwa antara Klien Kami dan perusahaan Saudara telah terikat dalam Perjanjian Kerja Sama Pengadaan Barang tertanggal 15 Oktober 2025 yang sah dan mengikat sesuai Pasal 1320 dan Pasal 1338 KUHPerdata.",
        },
        {
          text: "Bahwa Klien Kami telah melaksanakan seluruh kewajiban pengiriman barang secara lengkap dan telah menerbitkan Invoice No. INV/2026/0118 sebesar Rp 320.000.000,- (tiga ratus dua puluh juta rupiah) yang jatuh tempo pada tanggal 15 Februari 2026.",
        },
        {
          text: "Bahwa hingga surat ini diterbitkan, Saudara belum melakukan pelunasan sehingga memenuhi unsur kelalaian (wanprestasi) sebagaimana diatur dalam Pasal 1243 KUHPerdata.",
        },
      ],
    },
    {
      type: "paragraph",
      text: "Berdasarkan hal tersebut, kami meminta Saudara segera melunasi seluruh kewajiban pembayaran sebesar Rp 320.000.000,- selambat-lambatnya dalam waktu 7 (tujuh) hari kalender sejak surat ini diterima. Apabila hingga batas waktu tersebut tidak ada penyelesaian, Klien Kami akan menempuh upaya hukum perdata maupun pidana yang tersedia menurut hukum yang berlaku.",
      align: "justify",
    },
    {
      type: "paragraph",
      text: "Demikian surat teguran hukum ini kami sampaikan agar menjadi perhatian serius. Atas kerja sama Saudara, kami ucapkan terima kasih.",
      align: "justify",
    },
  ],
  missingPlaceholders: [],
  signatures: [
    {
      roleLabel: "Hormat kami, Kuasa Hukum Klien",
      organization: "Kantor Hukum Pratama, Wijaya & Rekan",
      name: "Hendra Wijaya Pratama, S.H., M.H.",
      title: "Managing Partner",
    },
  ],
  tembusan: ["Direksi PT Nusantara Distribusi Utama (sebagai laporan)", "Arsip"],
};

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
interface SpeechRecognitionInstanceLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SimpleGuidedWorkspaceProps {
  onSwitchToPro: () => void;
  initialDemoSample?: boolean;
}

export function SimpleGuidedWorkspace({
  onSwitchToPro,
  initialDemoSample = false,
}: SimpleGuidedWorkspaceProps) {
  const { fontScale, setFontScale, setHelpOpen } = useAccessibility();

  const [flow, setFlow] = useState<"home" | "draft" | "review">(
    initialDemoSample ? "draft" : "home"
  );
  const [draftStep, setDraftStep] = useState<1 | 2 | 3>(
    initialDemoSample ? 3 : 1
  );

  // Draft Flow State
  const [selectedChoice, setSelectedChoice] = useState<SimpleDocChoice>(
    SIMPLE_DOC_CHOICES[0]
  );
  const [bilingualEnabled, setBilingualEnabled] = useState(false);
  const [storyText, setStoryText] = useState("");
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamStatus, setStreamStatus] = useState(
    "Sedang menyusun dokumen resmi Bapak/Ibu..."
  );
  const [draftError, setDraftError] = useState<string | null>(null);
  const [generatedAst, setGeneratedAst] = useState<LegalDocumentAST | null>(
    initialDemoSample ? DEMO_SAMPLE_SOMASI_AST : null
  );
  const [rawDraftText, setRawDraftText] = useState<string>("");

  // Voice Dictation (SpeechRecognition)
  const [isListening, setIsListening] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);

  // Source File Auto-Fill
  const [extractingSource, setExtractingSource] = useState(false);
  const [sourceNotice, setSourceNotice] = useState<string | null>(null);
  const sourceFileRef = useRef<HTMLInputElement | null>(null);

  // Step 3 1-Click Revision & Citation Check
  const [customRevOpen, setCustomRevOpen] = useState(false);
  const [customRevText, setCustomRevText] = useState("");
  const [showCitationPanel, setShowCitationPanel] = useState(false);
  const [exportingKind, setExportingKind] = useState<"docx" | "pdf" | null>(
    null
  );

  // Review Flow State
  const [reviewFile, setReviewFile] = useState<File | null>(null);
  const [reviewPasteText, setReviewPasteText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewResult, setReviewResult] =
    useState<ContractAnalysisResult | null>(null);
  const [reviewDocName, setReviewDocName] = useState("Dokumen Diperiksa");
  const [copiedClauseId, setCopiedClauseId] = useState<string | null>(null);
  const reviewFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const activeSchema = useMemo(
    () => DOCUMENT_INTAKE_SCHEMAS[selectedChoice.schemaId],
    [selectedChoice.schemaId]
  );

  const citationSummary = useMemo(() => {
    if (!generatedAst) return null;
    const text =
      rawDraftText ||
      generatedAst.blocks
        .map((b) => ("text" in b && typeof b.text === "string" ? b.text : ""))
        .join("\n");
    return buildCitationScorecard(text);
  }, [generatedAst, rawDraftText]);

  // Real Indonesian Speech-to-Text Dictation
  const toggleDictation = (target: "story" | "revision" = "story") => {
    setSpeechNotice(null);
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstanceLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstanceLike;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SpeechRec) {
      setSpeechNotice(
        "Perangkat atau browser ini belum mendukung dikte suara langsung. Silakan ketik singkat di kotak bawah atau unggah foto/PDF surat lama."
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = "id-ID";
      rec.continuous = true;
      rec.interimResults = true;

      rec.onresult = (ev: SpeechRecognitionEventLike) => {
        let finalTranscript = "";
        for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
          if (ev.results[i].isFinal) {
            finalTranscript += ev.results[i][0].transcript + " ";
          }
        }
        if (finalTranscript.trim()) {
          if (target === "revision") {
            setCustomRevText((prev) =>
              prev ? `${prev} ${finalTranscript.trim()}` : finalTranscript.trim()
            );
          } else {
            setStoryText((prev) =>
              prev ? `${prev} ${finalTranscript.trim()}` : finalTranscript.trim()
            );
          }
        }
      };

      rec.onerror = () => {
        setIsListening(false);
        setSpeechNotice(
          "Mikrofon belum aktif. Mohon izinkan akses mikrofon pada browser Bapak/Ibu, lalu tekan tombol Rekam Suara lagi."
        );
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setSpeechNotice(
        "Tidak dapat memulai mikrofon. Silakan ketik singkat atau unggah berkas."
      );
    }
  };

  // Source File Auto-Fill via /api/intake-extract
  const handleUploadSourceAutoFill = async (
    ev: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = ev.target.files?.[0];
    ev.target.value = "";
    if (!file) return;
    setExtractingSource(true);
    setSourceNotice(null);
    setDraftError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("schemaId", selectedChoice.schemaId);
      const res = await fetch("/api/intake-extract", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json().catch(() => null)) as {
        fields?: Record<string, string>;
        extractedCount?: number;
        error?: string;
      } | null;
      if (!res.ok) {
        setDraftError(
          data?.error ||
            "Berkas belum terbaca. Data yang Bapak/Ibu tulis tetap aman — silakan coba foto/PDF yang lebih jelas."
        );
        return;
      }
      if (data?.fields) {
        setFieldValues((prev) => ({ ...prev, ...data.fields }));
        setSourceNotice(
          `Berhasil mengisi ${data.extractedCount ?? Object.keys(data.fields).length} bagian otomatis dari "${file.name}".`
        );
      }
    } catch {
      setDraftError(
        "Koneksi sedang melambat. Data yang Bapak/Ibu tulis tetap aman — silakan coba kembali."
      );
    } finally {
      setExtractingSource(false);
    }
  };

  // Generate or Revise Document (Transparently uses Reversible PII Vault!)
  const runSimpleDraft = async (revisionInstruction?: string, forceBilingual?: boolean) => {
    setDraftError(null);
    setIsGenerating(true);
    setStreamStatus(
      revisionInstruction
        ? "Sedang menyesuaikan isi dokumen sesuai permintaan Bapak/Ibu..."
        : "Sedang menyusun dokumen resmi yang rapi dan siap cetak..."
    );

    const useBilingual = Boolean(forceBilingual ?? bilingualEnabled);
    const baseInstruction =
      storyText.trim() ||
      `Buatkan ${selectedChoice.label} yang lengkap, rapi, dan formal sesuai hukum Indonesia.`;

    const structuredPrompt = buildStructuredIntakePrompt(
      baseInstruction,
      activeSchema,
      fieldValues
    );

    const bilingualSuffix = useBilingual
      ? `\n\n[FORMAT WAJIB BILINGUAL 2 KOLOM (EN | ID) — UU No. 24 Tahun 2009 & Perpres No. 63 Tahun 2019]\nSusun seluruh pasal utama dan Governing Language Clause dalam pasangan blok berdampingan menggunakan pemisah EKSPLISIT:\n<<<EN>>>\n(Teks Bahasa Inggris)\n<<<ID>>>\n(Terjemahan Bahasa Indonesia)`
      : "";

    const combinedPrompt = revisionInstruction && rawDraftText
      ? `Revisi dokumen berikut sesuai instruksi: "${revisionInstruction}".\n\n=== DOKUMEN SEBELUMNYA ===\n${rawDraftText}${bilingualSuffix}`
      : `${structuredPrompt}${bilingualSuffix}`;

    const vault = tokenizeSensitiveData(combinedPrompt);

    try {
      const result = await streamDraftEndpoint({
        body: {
          mode: "custom",
          preferredTier: "pro",
          customPrompt: vault.maskedText,
          documentTypeHint: selectedChoice.docTypeHint,
          institution: "perusahaan",
        },
        onStatus: (txt) => setStreamStatus(txt),
        onDelta: () => undefined,
      });

      if (!result.ok || !result.data) {
        setDraftError(
          "Koneksi sedang melambat. Data yang Bapak/Ibu tulis tetap aman — silakan klik tombol biru Coba Lagi."
        );
        return;
      }

      const data = result.data;
      const restoredDraft = rehydrateSensitiveData(
        data.draftText || "",
        vault.replacements
      );
      const restoredMd = rehydrateSensitiveData(
        data.rawMarkdown || data.draftText || "",
        vault.replacements
      );
      const title =
        data.documentTitle && !/deteksi otomatis/i.test(data.documentTitle)
          ? data.documentTitle
          : selectedChoice.label;

      const biAst = useBilingual
        ? buildBilingualContractAST(restoredMd, {
            title,
            prevailingLanguage: "Bahasa Indonesia",
          })
        : null;

      const nextAst =
        biAst ??
        (data.ast
          ? rehydrateDocumentAST(data.ast, vault.replacements)
          : plainTextToDocumentAST(restoredDraft, { title }));

      setRawDraftText(restoredMd);
      setGeneratedAst(nextAst);
      setDraftStep(3);
      setCustomRevOpen(false);
      setCustomRevText("");
    } catch {
      setDraftError(
        "Koneksi sedang melambat. Data yang Bapak/Ibu tulis tetap aman — silakan klik tombol biru Coba Lagi."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  // Run Document Review (Flow B)
  const runSimpleReview = async () => {
    if (!reviewFile && !reviewPasteText.trim()) {
      setReviewError(
        "Silakan pilih berkas PDF/Word/Foto atau tempelkan teks surat terlebih dahulu."
      );
      return;
    }
    setReviewError(null);
    setIsAnalyzing(true);
    try {
      const fd = new FormData();
      if (reviewFile) {
        fd.append("file", reviewFile);
        setReviewDocName(reviewFile.name);
      } else {
        const blob = new Blob([reviewPasteText], { type: "text/plain" });
        fd.append("file", new File([blob], "Dokumen_Teks.txt", { type: "text/plain" }));
        setReviewDocName("Dokumen yang Ditempel");
      }
      fd.append("institution", "perusahaan");

      const res = await fetch("/api/analyze", { method: "POST", body: fd });
      const data = (await res.json().catch(() => null)) as {
        analysis?: ContractAnalysisResult;
        error?: string;
      } | null;

      if (!res.ok || !data?.analysis) {
        setReviewError(
          data?.error ||
            "Koneksi sedang melambat. Dokumen Bapak/Ibu tetap aman — silakan klik tombol Periksa Lagi."
        );
        return;
      }
      setReviewResult(data.analysis);
    } catch {
      setReviewError(
        "Koneksi sedang melambat. Dokumen Bapak/Ibu tetap aman — silakan coba kembali."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const reviewCounts = useMemo(() => {
    const list = reviewResult?.redline_findings ?? [];
    const high = list.filter((f) => /kritis|tinggi|high/i.test(f.tingkat_risiko)).length;
    const med = list.filter((f) => /sedang|medium/i.test(f.tingkat_risiko)).length;
    const low = Math.max(0, list.length - high - med);
    return { high, med, low };
  }, [reviewResult]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* TOP BAR — Clean, Spacious, High-Contrast */}
      <header className="sticky top-0 z-40 border-b border-[#CBD5E1] bg-white px-4 py-3 shadow-2xs sm:px-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <Link href="/" title="Kembali ke Beranda LexaNusa">
            <LexaNusaLogo variant="light" />
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Mudah vs Mode Lengkap (Pro) Switcher */}
            <div className="inline-flex rounded-xl border border-[#CBD5E1] bg-[#F1F5F9] p-1">
              <button
                type="button"
                className="rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-bold text-white shadow-2xs"
              >
                Mode Mudah
              </button>
              <button
                type="button"
                onClick={onSwitchToPro}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-[#334155] hover:text-[#0F172A]"
              >
                Mode Lengkap (Pro)
              </button>
            </div>

            {/* A- | Normal | A+ Font Scaler */}
            <div
              className="inline-flex items-center rounded-xl border border-[#CBD5E1] bg-white p-0.5 text-xs font-bold"
              aria-label="Ukuran Huruf"
            >
              <button
                type="button"
                onClick={() => setFontScale(100)}
                className={`rounded-lg px-2.5 py-1.5 ${
                  fontScale === 100
                    ? "bg-[#0F172A] text-white"
                    : "text-[#334155] hover:bg-[#F1F5F9]"
                }`}
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => setFontScale(112)}
                className={`rounded-lg px-2.5 py-1.5 ${
                  fontScale === 112
                    ? "bg-[#0F172A] text-white"
                    : "text-[#334155] hover:bg-[#F1F5F9]"
                }`}
              >
                Normal
              </button>
              <button
                type="button"
                onClick={() => setFontScale(125)}
                className={`rounded-lg px-2.5 py-1.5 ${
                  fontScale === 125
                    ? "bg-[#0F172A] text-white"
                    : "text-[#334155] hover:bg-[#F1F5F9]"
                }`}
              >
                A+
              </button>
            </div>

            {/* Friendly Help Button */}
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2 text-xs font-bold text-[#1D4ED8] hover:bg-[#DBEAFE]"
            >
              <HelpCircle className="h-4 w-4" strokeWidth={2} />
              Butuh Bantuan?
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-10">
        {/* ============================================================ */}
        {/* HOME SCREEN: 3 LARGE UNMISTAKABLE ACTION CARDS               */}
        {/* ============================================================ */}
        {flow === "home" && (
          <div className="space-y-8">
            <div className="space-y-2 text-center">
              <p className="text-sm font-bold uppercase tracking-wider text-[#1D4ED8]">
                Mode Mudah · Tanpa Istilah Rumit
              </p>
              <h1 className="font-serif text-3xl font-bold text-[#0F172A] sm:text-4xl">
                Apa yang ingin Bapak/Ibu kerjakan hari ini?
              </h1>
              <p className="mx-auto max-w-2xl text-base text-[#334155]">
                Pilih salah satu tombol besar di bawah ini. Bapak/Ibu cukup
                mengetik singkat, berbicara lewat mikrofon, atau mengunggah
                foto surat.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <button
                type="button"
                onClick={() => {
                  setFlow("draft");
                  setDraftStep(1);
                }}
                className="flex min-h-[190px] flex-col items-start justify-between rounded-2xl border-2 border-[#BFDBFE] bg-white p-6 text-left shadow-sm transition hover:border-[#1D4ED8] hover:bg-[#EFF6FF]/40"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1D4ED8] text-white">
                  <FileText className="h-7 w-7" strokeWidth={1.8} />
                </span>
                <div className="mt-4 space-y-1.5">
                  <h2 className="text-xl font-bold text-[#0F172A]">
                    Buat Surat atau Dokumen Baru
                  </h2>
                  <p className="text-sm leading-relaxed text-[#334155]">
                    Buat Somasi, Kontrak, Pleidoi, Gugatan, Konsep Akta, atau SK
                    resmi siap cetak.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#1D4ED8]">
                  Mulai Buat Surat <ArrowRight className="h-4 w-4" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFlow("review");
                  setReviewResult(null);
                  setReviewError(null);
                }}
                className="flex min-h-[190px] flex-col items-start justify-between rounded-2xl border-2 border-[#FDE68A] bg-white p-6 text-left shadow-sm transition hover:border-[#D97706] hover:bg-[#FFFBEB]/50"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#B45309] text-white">
                  <FileSearch className="h-7 w-7" strokeWidth={1.8} />
                </span>
                <div className="mt-4 space-y-1.5">
                  <h2 className="text-xl font-bold text-[#0F172A]">
                    Periksa / Cek Dokumen yang Sudah Ada
                  </h2>
                  <p className="text-sm leading-relaxed text-[#334155]">
                    Unggah foto atau PDF kontrak/surat lawan, sistem langsung
                    menemukan pasal berbahaya dan solusinya.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#B45309]">
                  Mulai Periksa Dokumen <ArrowRight className="h-4 w-4" />
                </span>
              </button>

              <Link
                href="/konsultasi"
                className="flex min-h-[190px] flex-col items-start justify-between rounded-2xl border-2 border-[#A7F3D0] bg-white p-6 text-left shadow-sm transition hover:border-[#047857] hover:bg-[#ECFDF5]/50"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#047857] text-white">
                  <Users className="h-7 w-7" strokeWidth={1.8} />
                </span>
                <div className="mt-4 space-y-1.5">
                  <h2 className="text-xl font-bold text-[#0F172A]">
                    Konsultasi Langsung dengan Advokat
                  </h2>
                  <p className="text-sm leading-relaxed text-[#334155]">
                    Tanya langsung lewat chat, rekam suara, atau kirim foto
                    bukti ke advokat mitra.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#047857]">
                  Pilih Advokat Mitra <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            </div>

            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#CBD5E1] bg-white p-5 text-center sm:flex-row sm:justify-between sm:text-left">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-6 w-6 shrink-0 text-[#047857]" />
                <p className="text-sm text-[#334155]">
                  <strong className="text-[#0F172A]">
                    Baru pertama kali mencoba?
                  </strong>{" "}
                  Lihat langsung contoh surat resmi yang sudah jadi tanpa perlu
                  mengetik apa pun.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setGeneratedAst(DEMO_SAMPLE_SOMASI_AST);
                  setFlow("draft");
                  setDraftStep(3);
                }}
                className="inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-xl border-2 border-[#0F172A] bg-white px-5 py-2.5 text-sm font-bold text-[#0F172A] hover:bg-[#0F172A] hover:text-white"
              >
                <FileText className="h-4 w-4" />
                Coba Lihat Contoh Hasil
              </button>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* FLOW A: 3-STEP GUIDED WIZARD — BUAT SURAT / DOKUMEN BARU     */}
        {/* ============================================================ */}
        {flow === "draft" && (
          <div className="space-y-6">
            {/* Step Progress Header + Large Back Button */}
            <div className="flex flex-col gap-4 rounded-2xl border border-[#CBD5E1] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => {
                  if (draftStep === 1) setFlow("home");
                  else if (draftStep === 2) setDraftStep(1);
                  else setDraftStep(2);
                }}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm font-bold text-[#0F172A] hover:bg-[#E2E8F0]"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={2} />
                Kembali
              </button>

              <div className="flex flex-wrap items-center gap-2 text-xs font-bold sm:text-sm">
                {[
                  { n: 1, label: "Langkah 1: Pilih Jenis" },
                  { n: 2, label: "Langkah 2: Isi atau Ceritakan" },
                  { n: 3, label: "Langkah 3: Dokumen Siap Cetak" },
                ].map((s) => (
                  <span
                    key={s.n}
                    className={`rounded-xl px-3 py-1.5 ${
                      draftStep === s.n
                        ? "bg-[#1D4ED8] text-white"
                        : draftStep > s.n
                          ? "bg-[#ECFDF5] text-[#047857]"
                          : "bg-[#F1F5F9] text-[#475569]"
                    }`}
                  >
                    {s.label}
                  </span>
                ))}
              </div>
            </div>

            {/* STEP 1: CHOOSE DOCUMENT TYPE (8 BIG CARDS) */}
            {draftStep === 1 && (
              <div className="space-y-5">
                <h1 className="font-serif text-2xl font-bold text-[#0F172A] sm:text-3xl">
                  Langkah 1: Dokumen apa yang ingin Bapak/Ibu buat?
                </h1>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {SIMPLE_DOC_CHOICES.map((choice) => {
                    const Icon = choice.icon;
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => {
                          setSelectedChoice(choice);
                          setBilingualEnabled(false);
                          setFieldValues({});
                          setSourceNotice(null);
                          setDraftStep(2);
                        }}
                        className="flex min-h-[112px] items-start gap-4 rounded-2xl border-2 border-[#CBD5E1] bg-white p-5 text-left transition hover:border-[#1D4ED8] hover:bg-[#EFF6FF]/40"
                      >
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                          <Icon className="h-6 w-6" strokeWidth={1.8} />
                        </span>
                        <div>
                          <p className="text-lg font-bold text-[#0F172A]">
                            {choice.label}
                          </p>
                          <p className="mt-1 text-sm leading-relaxed text-[#334155]">
                            {choice.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 2: TELL YOUR STORY — 3 EASIEST WAYS */}
            {draftStep === 2 && (
              <div className="space-y-6 rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-xs">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                    Jenis Dokumen: {selectedChoice.label}
                  </p>
                  <h1 className="mt-1 font-serif text-2xl font-bold text-[#0F172A]">
                    Langkah 2: Ceritakan Kasus atau Unggah Surat Lama
                  </h1>
                  <p className="mt-1 text-sm text-[#334155]">
                    Pilih cara yang paling nyaman bagi Bapak/Ibu: tekan tombol
                    suara, unggah foto/PDF, atau ketik singkat di kotak bawah.
                  </p>
                </div>

                {/* 2 BIG ASSISTIVE BUTTONS: VOICE DICTATION + UPLOAD SOURCE */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => toggleDictation("story")}
                    className={`flex min-h-[64px] items-center justify-center gap-3 rounded-2xl border-2 px-5 py-4 text-base font-bold transition ${
                      isListening
                        ? "border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]"
                        : "border-[#0F766E] bg-[#F0FDFA] text-[#0F766E] hover:bg-[#CCFBF1]"
                    }`}
                  >
                    {isListening ? (
                      <>
                        <Square className="h-5 w-5 fill-current" />
                        Sedang Mendengarkan... Klik Selesai
                      </>
                    ) : (
                      <>
                        <Mic className="h-6 w-6" strokeWidth={2} />
                        Tekan &amp; Bicara (Dikte Lewat Mikrofon)
                      </>
                    )}
                  </button>

                  <div>
                    <input
                      ref={sourceFileRef}
                      type="file"
                      accept=".pdf,.docx,.txt,.jpg,.jpeg,.png,.webp"
                      onChange={handleUploadSourceAutoFill}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={extractingSource}
                      onClick={() => sourceFileRef.current?.click()}
                      className="flex min-h-[64px] w-full items-center justify-center gap-3 rounded-2xl border-2 border-[#1D4ED8] bg-[#EFF6FF] px-5 py-4 text-base font-bold text-[#1D4ED8] transition hover:bg-[#DBEAFE] disabled:opacity-60"
                    >
                      {extractingSource ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" />
                          Sedang Membaca Berkas...
                        </>
                      ) : (
                        <>
                          <FileUp className="h-6 w-6" strokeWidth={2} />
                          Unggah Foto / PDF Surat Lama (Isi Otomatis)
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {speechNotice && (
                  <p className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E]">
                    {speechNotice}
                  </p>
                )}
                {sourceNotice && (
                  <p className="flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-sm font-semibold text-[#065F46]">
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    {sourceNotice}
                  </p>
                )}

                {/* Large Comfortable Story Textbox */}
                <div>
                  <label className="mb-2 block text-base font-bold text-[#0F172A]">
                    Ceritakan Singkat Keperluan Surat Bapak/Ibu:
                  </label>
                  <textarea
                    rows={4}
                    value={storyText}
                    onChange={(e) => setStoryText(e.target.value)}
                    placeholder="Contoh: Buatkan somasi pertama untuk PT Mitra Abadi karena terlambat membayar tagihan Rp 200 juta selama 60 hari, beri batas waktu pelunasan 7 hari..."
                    className="w-full rounded-xl border-2 border-[#CBD5E1] bg-white p-4 text-[17px] leading-relaxed text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                {/* Simple Bilingual Option for Contracts */}
                {selectedChoice.supportsBilingual && (
                  <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-4 text-base font-semibold text-[#0F172A]">
                    <input
                      type="checkbox"
                      checked={bilingualEnabled}
                      onChange={(e) => setBilingualEnabled(e.target.checked)}
                      className="h-5 w-5 rounded border-[#1D4ED8] text-[#1D4ED8]"
                    />
                    <span>
                      Buat 2 Bahasa Berdampingan: Inggris &amp; Indonesia (UU
                      No. 24 Tahun 2009)
                    </span>
                  </label>
                )}

                {/* Essential Plain-Label Data Boxes (Top 4 fields) */}
                <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <p className="text-sm font-bold text-[#0F172A]">
                    Lengkapi Data Surat (Opsional — boleh dikosongkan jika sudah
                    diceritakan di atas):
                  </p>
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {activeSchema.fields.slice(0, 4).map((f) => (
                      <div key={f.key}>
                        <label className="mb-1 block text-sm font-semibold text-[#0F172A]">
                          {f.label}
                        </label>
                        <input
                          type="text"
                          value={fieldValues[f.key] ?? ""}
                          onChange={(e) =>
                            setFieldValues((prev) => ({
                              ...prev,
                              [f.key]: e.target.value,
                            }))
                          }
                          placeholder={f.placeholder}
                          className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-3 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Calm Privacy Reassurance Pill */}
                <div className="flex items-center gap-2.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-sm font-semibold text-[#065F46]">
                  <ShieldCheck className="h-5 w-5 shrink-0" />
                  <span>
                    Amankan Nama &amp; NIK Otomatis — Nama, NIK, dan nomor
                    rekening Bapak/Ibu otomatis dilindungi.
                  </span>
                </div>

                {draftError && (
                  <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm font-semibold text-[#991B1B]">
                    {draftError}
                  </div>
                )}

                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => void runSimpleDraft()}
                  className="flex h-[56px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#1D4ED8] px-6 text-lg font-bold text-white shadow-sm transition hover:bg-[#1E40AF] disabled:opacity-60"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      {streamStatus}
                    </>
                  ) : (
                    <>
                      Buat Dokumen Sekarang
                      <ArrowRight className="h-5 w-5" strokeWidth={2.2} />
                    </>
                  )}
                </button>
              </div>
            )}

            {/* STEP 3: DOCUMENT READY TO PRINT + 1-CLICK REVISIONS */}
            {draftStep === 3 && generatedAst && (
              <div className="space-y-5">
                {/* Giant Labeled Action Bar */}
                <div className="space-y-3 rounded-2xl border border-[#CBD5E1] bg-white p-5 shadow-xs">
                  <h2 className="font-serif text-2xl font-bold text-[#0F172A]">
                    Langkah 3: Dokumen Bapak/Ibu Sudah Siap!
                  </h2>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <button
                      type="button"
                      disabled={exportingKind !== null}
                      onClick={async () => {
                        setExportingKind("docx");
                        try {
                          await exportLegalDocx(generatedAst);
                        } finally {
                          setExportingKind(null);
                        }
                      }}
                      className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 py-3 text-sm font-bold text-white hover:bg-[#065F46] disabled:opacity-60"
                    >
                      <Download className="h-5 w-5" />
                      {exportingKind === "docx"
                        ? "Menyiapkan Word..."
                        : "Simpan ke Word (Bisa Diedit)"}
                    </button>

                    <button
                      type="button"
                      disabled={exportingKind !== null}
                      onClick={async () => {
                        setExportingKind("pdf");
                        try {
                          await exportLegalPdf(generatedAst);
                        } finally {
                          setExportingKind(null);
                        }
                      }}
                      className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#0B2545] px-4 py-3 text-sm font-bold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                    >
                      <Download className="h-5 w-5" />
                      {exportingKind === "pdf"
                        ? "Menyiapkan PDF..."
                        : "Simpan ke PDF (Siap Cetak)"}
                    </button>

                    <button
                      type="button"
                      onClick={() => exportVectorPrintPdf(generatedAst)}
                      className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border-2 border-[#0F172A] bg-white px-4 py-3 text-sm font-bold text-[#0F172A] hover:bg-[#F1F5F9]"
                    >
                      <Printer className="h-5 w-5" />
                      Cetak Langsung
                    </button>

                    <Link
                      href="/konsultasi"
                      className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border-2 border-[#1D4ED8] bg-[#EFF6FF] px-4 py-3 text-sm font-bold text-[#1D4ED8] hover:bg-[#DBEAFE]"
                    >
                      <Users className="h-5 w-5" />
                      Kirim ke Advokat untuk Dicek
                    </Link>
                  </div>

                  {/* 1-Click Revision Chips (ZERO Prompt Engineering!) */}
                  <div className="space-y-2.5 border-t border-[#E2E8F0] pt-4">
                    <p className="text-sm font-bold text-[#0F172A]">
                      Ingin Ubah Hasilnya? Klik Saja:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isGenerating}
                        onClick={() =>
                          void runSimpleDraft(
                            "Buat bahasanya lebih tegas, lugas, dan kuat secara hukum."
                          )
                        }
                        className="min-h-[44px] rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2 text-sm font-semibold text-[#0F172A] hover:border-[#1D4ED8] hover:bg-[#EFF6FF]"
                      >
                        Buat Bahasanya Lebih Tegas
                      </button>
                      <button
                        type="button"
                        disabled={isGenerating}
                        onClick={() =>
                          void runSimpleDraft(
                            "Buat bahasanya lebih halus, sopan, dan diplomatis agar menjaga hubungan baik."
                          )
                        }
                        className="min-h-[44px] rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2 text-sm font-semibold text-[#0F172A] hover:border-[#1D4ED8] hover:bg-[#EFF6FF]"
                      >
                        Buat Lebih Halus &amp; Diplomatis
                      </button>
                      <button
                        type="button"
                        disabled={isGenerating}
                        onClick={() => {
                          setBilingualEnabled(true);
                          void runSimpleDraft(
                            "Ubah dokumen ini menjadi format 2 Bahasa berdampingan: Inggris dan Indonesia sesuai UU No. 24 Tahun 2009.",
                            true
                          );
                        }}
                        className="min-h-[44px] rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2 text-sm font-semibold text-[#0F172A] hover:border-[#1D4ED8] hover:bg-[#EFF6FF]"
                      >
                        Ubah Jadi 2 Bahasa (Inggris – Indonesia)
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCitationPanel((v) => !v)}
                        className="min-h-[44px] rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2 text-sm font-bold text-[#065F46] hover:bg-[#D1FAE5]"
                      >
                        Periksa Keabsahan Pasal &amp; UU
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomRevOpen((v) => !v)}
                        className="min-h-[44px] rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2 text-sm font-bold text-[#1D4ED8] hover:bg-[#DBEAFE]"
                      >
                        Ubah Bagian Tertentu (Ketik / Dikte)
                      </button>
                    </div>

                    {isGenerating && (
                      <p className="flex items-center gap-2 text-sm font-semibold text-[#1D4ED8]">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {streamStatus}
                      </p>
                    )}

                    {customRevOpen && (
                      <div className="flex flex-col gap-2.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-3.5 sm:flex-row">
                        <input
                          type="text"
                          value={customRevText}
                          onChange={(e) => setCustomRevText(e.target.value)}
                          placeholder="Ketik atau dikte perubahan yang diinginkan (misal: ganti batas waktu jadi 14 hari)..."
                          className="flex-1 rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm text-[#0F172A]"
                        />
                        <button
                          type="button"
                          onClick={() => toggleDictation("revision")}
                          className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[#0F766E] bg-white px-4 text-sm font-bold text-[#0F766E]"
                        >
                          <Mic className="h-4 w-4" />
                          {isListening ? "Selesai" : "Dikte"}
                        </button>
                        <button
                          type="button"
                          disabled={!customRevText.trim() || isGenerating}
                          onClick={() => void runSimpleDraft(customRevText)}
                          className="min-h-[48px] rounded-xl bg-[#1D4ED8] px-5 text-sm font-bold text-white hover:bg-[#1E40AF] disabled:opacity-50"
                        >
                          Terapkan Perubahan
                        </button>
                      </div>
                    )}

                    {showCitationPanel && citationSummary && (
                      <div className="space-y-2 rounded-xl border border-[#A7F3D0] bg-[#F8FAFC] p-4">
                        <p className="text-sm font-bold text-[#0F172A]">
                          Hasil Cek Keabsahan Pasal &amp; Undang-Undang:
                        </p>
                        <div className="flex flex-wrap gap-2 text-xs font-bold">
                          <span className="rounded-lg bg-[#ECFDF5] px-3 py-1 text-[#065F46]">
                            {citationSummary.aktifCount} Pasal Aktif &amp; Berlaku
                          </span>
                          <span className="rounded-lg bg-[#FFFBEB] px-3 py-1 text-[#92400E]">
                            {citationSummary.perluPenyesuaianCount} Perlu Penyesuaian
                          </span>
                          <span className="rounded-lg bg-[#F1F5F9] px-3 py-1 text-[#334155]">
                            {citationSummary.verifikasiManualCount} Perlu Cek Manual
                          </span>
                        </div>
                        {citationSummary.items.map((it) => (
                          <p key={it.id} className="text-xs text-[#334155]">
                            <strong className="text-[#0F172A]">
                              {it.citationText}:
                            </strong>{" "}
                            {it.note}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Full A4 Document Preview */}
                <DocumentPaperPreview
                  ast={generatedAst}
                  onChangeAst={setGeneratedAst}
                />
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* FLOW B: PERIKSA / CEK DOKUMEN YANG SUDAH ADA                 */}
        {/* ============================================================ */}
        {flow === "review" && (
          <div className="space-y-6">
            <button
              type="button"
              onClick={() => setFlow("home")}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-bold text-[#0F172A] hover:bg-[#F1F5F9]"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2} />
              Kembali ke Menu Utama
            </button>

            {!reviewResult ? (
              <div className="space-y-5 rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-xs">
                <h1 className="font-serif text-2xl font-bold text-[#0F172A] sm:text-3xl">
                  Periksa Pasal Berbahaya dalam Dokumen
                </h1>
                <p className="text-base text-[#334155]">
                  Unggah foto atau berkas PDF/Word kontrak, surat perjanjian,
                  atau somasi. Sistem akan menunjukkan pasal yang berisiko
                  beserta kalimat penggantinya.
                </p>

                <input
                  ref={reviewFileRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.jpg,.jpeg,.png"
                  onChange={(e) => setReviewFile(e.target.files?.[0] ?? null)}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => reviewFileRef.current?.click()}
                  className="flex min-h-[150px] w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-[#1D4ED8] bg-[#EFF6FF]/60 p-6 text-center transition hover:bg-[#DBEAFE]/60"
                >
                  <FileUp className="h-10 w-10 text-[#1D4ED8]" strokeWidth={1.8} />
                  <span className="text-lg font-bold text-[#0F172A]">
                    {reviewFile
                      ? `Berkas Dipilih: ${reviewFile.name}`
                      : "Klik di Sini untuk Pilih File PDF / Word / Foto Dokumen"}
                  </span>
                  <span className="text-sm text-[#334155]">
                    Mendukung PDF, Microsoft Word (.docx), dan Foto Kamera (JPG/PNG)
                  </span>
                </button>

                <div>
                  <label className="mb-1.5 block text-sm font-bold text-[#0F172A]">
                    Atau Tempelkan Teks Dokumen di Sini (Jika Tidak Ada File):
                  </label>
                  <textarea
                    rows={4}
                    value={reviewPasteText}
                    onChange={(e) => setReviewPasteText(e.target.value)}
                    placeholder="Tempelkan isi pasal kontrak atau surat yang ingin diperiksa..."
                    className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 text-base text-[#0F172A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                  />
                </div>

                {reviewError && (
                  <p className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm font-semibold text-[#991B1B]">
                    {reviewError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => void runSimpleReview()}
                  className="flex h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1D4ED8] px-6 text-lg font-bold text-white hover:bg-[#1E40AF] disabled:opacity-60"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Sedang Memeriksa Pasal Berbahaya...
                    </>
                  ) : (
                    <>
                      Periksa Pasal Berbahaya Sekarang
                      <ArrowRight className="h-5 w-5" />
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Traffic-Light Summary Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border-2 border-[#FECACA] bg-[#FEF2F2] p-5">
                    <p className="text-sm font-bold text-[#991B1B]">
                      Pasal Bahaya (Merah)
                    </p>
                    <p className="mt-1 text-3xl font-bold text-[#991B1B]">
                      {reviewCounts.high} Pasal
                    </p>
                  </div>
                  <div className="rounded-2xl border-2 border-[#FDE68A] bg-[#FFFBEB] p-5">
                    <p className="text-sm font-bold text-[#92400E]">
                      Perlu Hati-Hati (Kuning)
                    </p>
                    <p className="mt-1 text-3xl font-bold text-[#92400E]">
                      {reviewCounts.med} Pasal
                    </p>
                  </div>
                  <div className="rounded-2xl border-2 border-[#A7F3D0] bg-[#ECFDF5] p-5">
                    <p className="text-sm font-bold text-[#065F46]">
                      Sudah Aman / Rendah (Hijau)
                    </p>
                    <p className="mt-1 text-3xl font-bold text-[#065F46]">
                      {reviewCounts.low} Pasal
                    </p>
                  </div>
                </div>

                {/* Export Button */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#CBD5E1] bg-white p-5">
                  <p className="text-base font-bold text-[#0F172A]">
                    Daftar Pasal Berbahaya &amp; Solusinya — {reviewDocName}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      void exportRedlineRiskDocx({
                        documentName: reviewDocName,
                        overallSummary:
                          reviewResult.executive_summary.ringkasan_eksekutif,
                        highCount: reviewCounts.high,
                        mediumCount: reviewCounts.med,
                        lowCount: reviewCounts.low,
                        items: reviewResult.redline_findings.map((f) => ({
                          clauseRef: f.pasal_referensi,
                          severity: f.tingkat_risiko,
                          legalBasis: f.dasar_hukum,
                          problematicText: f.teks_asli,
                          riskAnalysis: f.analisis_risiko,
                          replacementClause: f.usulan_revisi,
                        })),
                      })
                    }
                    className="inline-flex min-h-[50px] items-center gap-2 rounded-xl bg-[#047857] px-5 py-3 text-sm font-bold text-white hover:bg-[#065F46]"
                  >
                    <Download className="h-5 w-5" />
                    Simpan Laporan Pemeriksaan ke Word (.docx)
                  </button>
                </div>

                {/* Plain Indonesian Clause Cards */}
                <div className="space-y-4">
                  {reviewResult.redline_findings.map((f) => (
                    <article
                      key={f.id}
                      className="space-y-3 rounded-2xl border border-[#CBD5E1] bg-white p-5 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-lg font-bold text-[#0F172A]">
                          {f.pasal_referensi} — {f.judul_temuan}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                            /kritis|tinggi|high/i.test(f.tingkat_risiko)
                              ? "bg-[#FEF2F2] text-[#991B1B]"
                              : /sedang|medium/i.test(f.tingkat_risiko)
                                ? "bg-[#FFFBEB] text-[#92400E]"
                                : "bg-[#ECFDF5] text-[#065F46]"
                          }`}
                        >
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Risiko {f.tingkat_risiko}
                        </span>
                      </div>

                      <p className="text-sm leading-relaxed text-[#334155]">
                        <strong className="text-[#0F172A]">
                          Mengapa Berisiko:
                        </strong>{" "}
                        {f.analisis_risiko}
                      </p>

                      <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/70 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-bold text-[#065F46]">
                            Kalimat Pengganti yang Lebih Aman:
                          </p>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(
                                  f.usulan_revisi
                                );
                                setCopiedClauseId(f.id);
                                window.setTimeout(
                                  () => setCopiedClauseId(null),
                                  2000
                                );
                              } catch {
                                // ignore
                              }
                            }}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#047857] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#065F46]"
                          >
                            {copiedClauseId === f.id ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                Tersalin!
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Salin Kalimat Pengganti
                              </>
                            )}
                          </button>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-[#0F172A]">
                          {f.usulan_revisi}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
