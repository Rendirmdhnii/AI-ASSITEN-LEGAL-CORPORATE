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
  ChevronDown,
  ChevronUp,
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
import { LiveLegalProgress } from "@/components/LiveLegalProgress";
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
} from "@/lib/document-intake-schemas";
import {
  SIMPLE_DOC_PRESETS,
  type GovSubTypeId,
  type SimpleDocPreset,
  type SimpleDocPresetId,
} from "@/lib/simple-doc-presets";
import { plainTextToDocumentAST } from "@/lib/document-normalizer";
import { exportLegalDocx } from "@/lib/export-docx";
import { exportLegalPdf } from "@/lib/export-pdf";
import { exportRedlineRiskDocx } from "@/lib/export-redline-docx";
import { exportVectorPrintPdf } from "@/lib/print-pdf-bridge";
import { streamDraftEndpoint } from "@/lib/stream-client";
import {
  DOCUMENT_STYLE_PRESETS,
  type LegalDocumentAST,
} from "@/types/document-ast";
import type { ContractAnalysisResult } from "@/types/legal";

const PRESET_ICON_MAP: Record<
  SimpleDocPresetId,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  somasi: FileText,
  kontrak: FileCheck2,
  surat_kuasa: PenLine,
  sk_peraturan_na: Landmark,
  pleidoi: Scale,
  gugatan: Scale,
  akta_notaris: Building2,
  lainnya: BookOpen,
};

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
  const [selectedPreset, setSelectedPreset] = useState<SimpleDocPreset>(
    SIMPLE_DOC_PRESETS[0]
  );
  const [govSubType, setGovSubType] = useState<GovSubTypeId>("sk");
  const [bilingualEnabled, setBilingualEnabled] = useState(false);
  const [storyText, setStoryText] = useState("");
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRevising, setIsRevising] = useState(false);
  const [activeRevisionLabel, setActiveRevisionLabel] = useState("");
  const [lastDurationSec, setLastDurationSec] = useState<number | null>(null);
  const [revisionsMenuOpen, setRevisionsMenuOpen] = useState(false);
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

  const effectiveSchemaId = useMemo(() => {
    if (selectedPreset.supportsGovSubTypes && selectedPreset.subTypeSchemas) {
      return selectedPreset.subTypeSchemas[govSubType];
    }
    return selectedPreset.schemaId;
  }, [selectedPreset, govSubType]);

  const effectiveDocTypeHint = useMemo(() => {
    if (selectedPreset.supportsGovSubTypes && selectedPreset.subTypeDocHints) {
      return selectedPreset.subTypeDocHints[govSubType];
    }
    return selectedPreset.docTypeHint;
  }, [selectedPreset, govSubType]);

  const effectivePlaceholder = useMemo(() => {
    if (
      selectedPreset.supportsGovSubTypes &&
      selectedPreset.subTypePlaceholders
    ) {
      return selectedPreset.subTypePlaceholders[govSubType];
    }
    return selectedPreset.textareaPlaceholder;
  }, [selectedPreset, govSubType]);

  const activeSchema = useMemo(
    () => DOCUMENT_INTAKE_SCHEMAS[effectiveSchemaId],
    [effectiveSchemaId]
  );

  const filledFieldsCount = useMemo(
    () =>
      selectedPreset.fields.filter(
        (f) => (fieldValues[f.key] ?? "").trim().length > 0
      ).length,
    [selectedPreset.fields, fieldValues]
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
      fd.append("schemaId", effectiveSchemaId);
      const res = await fetch("/api/intake-extract", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json().catch(() => null)) as {
        fields?: Record<string, string>;
        extractedCount?: number;
        summary?: string;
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
        const extractedEntries = Object.entries(data.fields).filter(
          ([, v]) => typeof v === "string" && v.trim().length > 0
        );
        const mappedFields: Record<string, string> = { ...data.fields };
        // Also map extracted values sequentially onto the 4 visible preset fields if keys differ
        selectedPreset.fields.forEach((pf, idx) => {
          if (!mappedFields[pf.key] && extractedEntries[idx]) {
            mappedFields[pf.key] = extractedEntries[idx][1];
          }
        });
        setFieldValues((prev) => ({ ...prev, ...mappedFields }));
        if (extractedEntries.length > 0 && !storyText.trim()) {
          const autoSummary = extractedEntries
            .slice(0, 6)
            .map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`)
            .join("; ");
          setStoryText(
            `Buatkan ${selectedPreset.cardLabel} berdasarkan berkas "${file.name}" dengan data: ${autoSummary}.`
          );
        }
        setSourceNotice(
          `Berhasil mengisi ${data.extractedCount ?? extractedEntries.length} bagian otomatis dari "${file.name}".`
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
  const runSimpleDraft = async (
    revisionInstruction?: string,
    forceBilingual?: boolean,
    revisionChipLabel?: string
  ) => {
    const startedAt = Date.now();
    setDraftError(null);
    setIsGenerating(true);
    if (revisionInstruction) {
      setIsRevising(true);
      setActiveRevisionLabel(revisionChipLabel || revisionInstruction);
      setRevisionsMenuOpen(false);
    } else {
      setIsRevising(false);
      setActiveRevisionLabel("");
      setGeneratedAst(null);
      setDraftStep(3);
    }
    setStreamStatus(
      revisionInstruction
        ? "Sedang menyesuaikan isi dokumen sesuai permintaan Bapak/Ibu..."
        : "Sedang menyusun dokumen resmi yang rapi dan siap cetak..."
    );

    const useBilingual = Boolean(forceBilingual ?? bilingualEnabled);
    const baseInstruction =
      storyText.trim() ||
      `Buatkan ${effectiveDocTypeHint} yang lengkap, rapi, dan formal sesuai hukum Indonesia.`;

    const presetFieldLines = selectedPreset.fields
      .map((f) => {
        const val = (fieldValues[f.key] ?? "").trim();
        return val ? `- ${f.label}: ${val}` : "";
      })
      .filter(Boolean);

    const enrichedBase =
      presetFieldLines.length > 0
        ? `${baseInstruction}\n\n[DATA WAJIB DOKUMEN]\n${presetFieldLines.join("\n")}`
        : baseInstruction;

    const structuredPrompt = buildStructuredIntakePrompt(
      enrichedBase,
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
          documentTypeHint: effectiveDocTypeHint,
          institution:
            selectedPreset.id === "sk_peraturan_na"
              ? "pemerintahan"
              : selectedPreset.id === "akta_notaris"
                ? "notaris_ppat"
                : selectedPreset.id === "pleidoi" ||
                    selectedPreset.id === "gugatan" ||
                    selectedPreset.id === "surat_kuasa"
                  ? "lawfirm"
                  : "perusahaan",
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
          : selectedPreset.cardLabel;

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
      setLastDurationSec(Math.max(1, Math.round((Date.now() - startedAt) / 1000)));
      setDraftStep(3);
      setCustomRevOpen(false);
      setCustomRevText("");
    } catch {
      setDraftError(
        "Koneksi sedang melambat. Data yang Bapak/Ibu tulis tetap aman — silakan klik tombol biru Coba Lagi."
      );
    } finally {
      setIsGenerating(false);
      setIsRevising(false);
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

      <main
        className={
          flow === "draft" && draftStep === 2
            ? "w-full"
            : "mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-10"
        }
      >
        {/* ============================================================ */}
        {/* HOME SCREEN: 3 LARGE UNMISTAKABLE ACTION CARDS               */}
        {/* ============================================================ */}
        {flow === "home" && (
          <div className="space-y-8">
            <div className="space-y-2 text-center">
              <p className="text-sm font-bold uppercase tracking-wider text-[#1D4ED8]">
                Mode Mudah · Tanpa Istilah Rumit
              </p>
              <h1 className="font-sans text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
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
          <div className={draftStep === 2 ? "" : "space-y-6"}>
            {/* Compact Single-Row Top Stepper Bar */}
            <div
              className={
                draftStep === 2
                  ? "border-b border-[#DCE4EF] bg-white px-4 py-2 sm:px-6"
                  : "flex flex-col gap-3 rounded-2xl border border-[#CBD5E1] bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              }
            >
              <div
                className={
                  draftStep === 2
                    ? "mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2"
                    : "flex w-full flex-wrap items-center justify-between gap-3"
                }
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (draftStep === 1) setFlow("home");
                      else if (draftStep === 2) setDraftStep(1);
                      else setDraftStep(2);
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0B2545] transition hover:border-[#1D4ED8] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>
                      {draftStep === 2
                        ? "Ganti Jenis Dokumen"
                        : "Kembali"}
                    </span>
                  </button>

                  {draftStep >= 2 && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1D4ED8]">
                      <span>{selectedPreset.cardLabel}</span>
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                  {[
                    { n: 1, label: "1. Pilih Jenis" },
                    { n: 2, label: "2. Lengkapi Data" },
                    { n: 3, label: "3. Hasil Siap Cetak" },
                  ].map((s, idx) => (
                    <React.Fragment key={s.n}>
                      <span
                        className={`rounded-lg px-2.5 py-1 ${
                          draftStep === s.n
                            ? "bg-[#1D4ED8] text-white"
                            : draftStep > s.n
                              ? "bg-[#ECFDF5] text-[#047857]"
                              : "bg-[#F1F5F9] text-[#475569]"
                        }`}
                      >
                        {s.label}
                      </span>
                      {idx < 2 && (
                        <span className="text-[#94A3B8]" aria-hidden="true">
                          →
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>

            {/* STEP 1: CHOOSE DOCUMENT TYPE (8 BIG CARDS) */}
            {draftStep === 1 && (
              <div className="space-y-5">
                <h1 className="font-sans text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                  Langkah 1: Dokumen apa yang ingin Bapak/Ibu buat?
                </h1>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {SIMPLE_DOC_PRESETS.map((preset) => {
                    const Icon = PRESET_ICON_MAP[preset.id];
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setSelectedPreset(preset);
                          setGovSubType("sk");
                          setBilingualEnabled(false);
                          setStoryText("");
                          setFieldValues({});
                          setSourceNotice(null);
                          setDraftError(null);
                          setDraftStep(2);
                        }}
                        className="flex min-h-[112px] items-start gap-4 rounded-2xl border-2 border-[#CBD5E1] bg-white p-5 text-left transition hover:border-[#1D4ED8] hover:bg-[#EFF6FF]/40"
                      >
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                          <Icon className="h-6 w-6" strokeWidth={1.8} />
                        </span>
                        <div>
                          <p className="text-base font-bold text-[#0F172A]">
                            {preset.cardLabel}
                          </p>
                          <p className="mt-1 text-sm leading-relaxed text-[#334155]">
                            {preset.cardDesc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 2: ZERO-SCROLL 2-COLUMN EXECUTIVE COCKPIT (Desktop) / Natural Scroll + Sticky CTA (Mobile) */}
            {draftStep === 2 && (
              <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-3.5 py-4 sm:px-6 lg:h-[calc(100dvh-116px)] lg:grid-cols-12 lg:gap-5 lg:overflow-hidden">
                {/* LEFT COLUMN (7/12): Document-Specific Brief, Voice/Upload & Quick Examples */}
                <div className="flex flex-col gap-3.5 rounded-2xl border border-[#DCE4EF] bg-white p-4 shadow-xs sm:p-5 lg:col-span-7 lg:overflow-y-auto">
                  {/* Heading + Institutional Print Format Badge */}
                  <div className="space-y-1.5">
                    <h1 className="font-sans text-xl font-bold tracking-tight text-[#0F172A]">
                      {selectedPreset.step2Title}
                    </h1>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
                        <FileCheck2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
                        <span>{selectedPreset.formatBadge}</span>
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#475569]">
                      {selectedPreset.step2Subtitle}
                    </p>
                  </div>

                  {/* Sub-Type Selector Tabs for SK / Peraturan / Naskah Akademik */}
                  {selectedPreset.supportsGovSubTypes && (
                    <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-1">
                      {(
                        [
                          { id: "sk", label: "Keputusan (SK) Pejabat" },
                          { id: "peraturan", label: "Peraturan (Permen/Perda)" },
                          { id: "naskah_akademik", label: "Naskah Akademik" },
                        ] as { id: GovSubTypeId; label: string }[]
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setGovSubType(tab.id)}
                          className={`rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                            govSubType === tab.id
                              ? "bg-[#0B2545] text-white shadow-2xs"
                              : "text-[#334155] hover:bg-white hover:text-[#0B2545]"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Compact Action Strip (2 Sleek h-10 Buttons Side-by-Side) */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => toggleDictation("story")}
                      className={`flex h-10 items-center justify-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition ${
                        isListening
                          ? "border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]"
                          : "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857] hover:bg-[#D1FAE5]"
                      }`}
                    >
                      {isListening ? (
                        <>
                          <Square className="h-3.5 w-3.5 fill-current" />
                          <span>Sedang Mendengarkan · Klik Selesai</span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-4 w-4 shrink-0" strokeWidth={1.9} />
                          <span>Dikte Suara (Mikrofon)</span>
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
                        className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 text-xs font-semibold text-[#1D4ED8] transition hover:bg-[#DBEAFE] disabled:opacity-60"
                      >
                        {extractingSource ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Membaca Berkas...</span>
                          </>
                        ) : (
                          <>
                            <FileUp className="h-4 w-4 shrink-0" strokeWidth={1.9} />
                            <span>Unggah Foto / PDF (Isi Otomatis)</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {extractingSource && (
                    <LiveLegalProgress
                      active={extractingSource}
                      variant="compact"
                      title="Sedang Membaca & Mengekstrak Isi Foto / PDF Berkas..."
                      stages={[
                        "Membaca berkas yang diunggah secara aman",
                        "Mengekstrak nama pihak, nomor, dan pokok masalah",
                        "Mengisi kolom data wajib secara otomatis",
                      ]}
                    />
                  )}
                  {speechNotice && (
                    <p className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
                      {speechNotice}
                    </p>
                  )}
                  {sourceNotice && (
                    <p className="flex items-center gap-2 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-xs font-semibold text-[#065F46]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{sourceNotice}</span>
                    </p>
                  )}

                  {/* Main Description Textarea — 100% Document-Specific Placeholder */}
                  <div className="flex flex-1 flex-col gap-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-[#334155]">
                      Uraian Kebutuhan &amp; Pokok Substansi Dokumen
                    </label>
                    <textarea
                      rows={5}
                      value={storyText}
                      onChange={(e) => setStoryText(e.target.value)}
                      placeholder={effectivePlaceholder}
                      className="min-h-[150px] w-full flex-1 resize-none rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-[15px] leading-relaxed text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                    />
                  </div>

                  {/* 2 Clickable 1-Click Example Chips */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Isi Contoh Cepat (1-Klik Mengisi Uraian &amp; Data Wajib):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {selectedPreset.quickExamples.map((ex) => (
                        <button
                          key={ex.label}
                          type="button"
                          onClick={() => {
                            if (ex.govSubType) setGovSubType(ex.govSubType);
                            setStoryText(ex.storyText);
                            setFieldValues(ex.fields);
                            setDraftError(null);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0B2545] transition hover:border-[#1D4ED8] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                        >
                          <FileText className="h-3.5 w-3.5 text-[#1D4ED8]" strokeWidth={1.8} />
                          <span>{ex.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Optional Bilingual Toggle for Contracts */}
                  {selectedPreset.supportsBilingual && (
                    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 px-3.5 py-2.5 text-xs font-semibold text-[#0B2545]">
                      <input
                        type="checkbox"
                        checked={bilingualEnabled}
                        onChange={(e) => setBilingualEnabled(e.target.checked)}
                        className="h-4 w-4 rounded border-[#1D4ED8] accent-[#1D4ED8]"
                      />
                      <span>
                        Buat 2 Bahasa Berdampingan: Inggris &amp; Indonesia (UU
                        No. 24 Tahun 2009)
                      </span>
                    </label>
                  )}

                  {/* Compact 1-Line Green Privacy Pill */}
                  <div className="flex items-center gap-2 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-[11px] font-semibold text-[#065F46]">
                    <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                    <span>
                      Privasi UU No. 27/2022 Aktif — Nama, NIK &amp; Rekening
                      Disamarkan Otomatis Sebelum Diproses.
                    </span>
                  </div>
                </div>

                {/* RIGHT COLUMN (5/12): 4 Mandatory Fields + Mini Blueprint + Sticky CTA */}
                <div className="flex flex-col rounded-2xl border border-[#DCE4EF] bg-slate-50/80 p-4 shadow-xs sm:p-5 lg:col-span-5 lg:overflow-hidden">
                  <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                    <h2 className="font-sans text-sm font-bold text-[#0B2545]">
                      Data Wajib Dokumen
                    </h2>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        filledFieldsCount === selectedPreset.fields.length
                          ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                          : "border-[#CBD5E1] bg-white text-[#475569]"
                      }`}
                    >
                      {filledFieldsCount}/{selectedPreset.fields.length} terisi
                    </span>
                  </div>

                  {/* Scrollable Compact 4-Field Form */}
                  <div className="mt-3 flex-1 space-y-3 lg:overflow-y-auto lg:pr-1">
                    {selectedPreset.fields.map((f) => (
                      <div key={f.key} className="space-y-1">
                        <label className="block text-xs font-semibold text-[#0F172A]">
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
                          className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2.5 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                        />
                      </div>
                    ))}

                    {/* Mini Institutional Blueprint Card */}
                    <div className="rounded-xl border border-[#DCE4EF] bg-white p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                        Standar Format Cetak A4 Otomatis
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#475569]">
                        {selectedPreset.blueprintSummary}
                      </p>
                    </div>
                  </div>

                  {/* Sticky Bottom Action Footer — Always 1 Thumb-Tap Away on Mobile & Desktop */}
                  <div className="sticky bottom-0 z-20 -mx-4 mt-4 shrink-0 space-y-2.5 border-t border-[#DCE4EF] bg-white/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:-mx-5 sm:px-5 lg:static lg:mx-0 lg:mt-3 lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-3">
                    {draftError && (
                      <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#991B1B]">
                        {draftError}
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => void runSimpleDraft()}
                      className="btn-tactile flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E40AF] disabled:opacity-60"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span className="truncate">{streamStatus}</span>
                        </>
                      ) : (
                        <>
                          <span>Susun Dokumen Resmi Siap Cetak</span>
                          <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: LIVE PROGRESS (WHILE GENERATING) OR UNIFIED STICKY ACTION BAR + A4 PAPER */}
            {draftStep === 3 && (
              <div className="space-y-4">
                {/* Brand-new generation: Unmistakable Center-Stage Live Progress (ZERO premature "Sudah Siap!") */}
                {isGenerating && !isRevising && (
                  <LiveLegalProgress
                    active={isGenerating && !isRevising}
                    variant="full"
                    title={`Sedang Menyusun ${selectedPreset.cardLabel}...`}
                    subtitle="Mohon tunggu sebentar — Bapak/Ibu tidak perlu menutup halaman ini."
                    stages={[
                      "Mengamankan data pribadi (UU No. 27/2022)",
                      "Memeriksa dasar hukum & pasal berlaku",
                      "Menyusun isi & struktur resmi instansi",
                      "Merapikan tata letak A4 siap cetak (Word & PDF)",
                    ]}
                    onCancel={() => {
                      setIsGenerating(false);
                      setDraftStep(2);
                    }}
                  />
                )}

                {/* Error state when generation fails on Step 3 */}
                {!isGenerating && !generatedAst && draftError && (
                  <div className="mx-auto max-w-2xl space-y-3 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 text-sm text-[#991B1B]">
                    <p className="font-bold">{draftError}</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void runSimpleDraft()}
                        className="rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                      >
                        Coba Lagi Sekarang
                      </button>
                      <button
                        type="button"
                        onClick={() => setDraftStep(2)}
                        className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#0B2545]"
                      >
                        Kembali ke Data Dokumen
                      </button>
                    </div>
                  </div>
                )}

                {/* Active 1-Click Revision Banner above slightly dimmed paper */}
                {isGenerating && isRevising && (
                  <LiveLegalProgress
                    active={isGenerating && isRevising}
                    variant="compact"
                    title={`Sedang Menerapkan Revisi: ${activeRevisionLabel || "Menyesuaikan Naskah"}...`}
                    stages={[
                      "Mengamankan data pribadi (UU No. 27/2022)",
                      "Menyesuaikan bahasa & klausul sesuai instruksi",
                      "Memperbarui tata letak A4 resmi",
                    ]}
                  />
                )}

                {/* Finished Document: ONE Unified Sleek Sticky Action Bar (ZERO Duplicate Export Toolbars!) */}
                {generatedAst && (!isGenerating || isRevising) && (
                  <>
                    <div className="sticky top-14 z-20 space-y-2.5 rounded-2xl border border-[#DCE4EF] bg-white/95 px-4 py-3 shadow-sm backdrop-blur lg:top-16">
                      {/* Compact Top Row: Completion Pill + Template Style Selector */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#047857]">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                          <span>
                            {lastDurationSec
                              ? `Selesai dalam ${lastDurationSec} detik · Dokumen Siap Cetak`
                              : "Dokumen Resmi Siap Cetak"}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="font-semibold text-[#64748B]">Gaya:</span>
                          <div className="inline-flex rounded-lg border border-[#DCE4EF] bg-[#F8FAFC] p-0.5">
                            {DOCUMENT_STYLE_PRESETS.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                disabled={isGenerating}
                                onClick={() =>
                                  setGeneratedAst({
                                    ...generatedAst,
                                    stylePreset: p.id,
                                  })
                                }
                                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                                  generatedAst.stylePreset === p.id
                                    ? "bg-[#0B2545] text-white"
                                    : "text-[#475569] hover:text-[#0B2545]"
                                }`}
                              >
                                {p.label.split(" ")[0]}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Primary Unified Export + Revision Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
                          <button
                            type="button"
                            disabled={exportingKind !== null || isGenerating}
                            onClick={async () => {
                              setExportingKind("docx");
                              try {
                                await exportLegalDocx(generatedAst);
                              } finally {
                                setExportingKind(null);
                              }
                            }}
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#047857] px-3.5 text-xs font-bold text-white transition hover:bg-[#065F46] disabled:opacity-60"
                          >
                            {exportingKind === "docx" ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Download className="h-4 w-4" strokeWidth={2} />
                            )}
                            <span>
                              {exportingKind === "docx"
                                ? "Menyiapkan..."
                                : "Simpan Word (.docx)"}
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={exportingKind !== null || isGenerating}
                            onClick={async () => {
                              setExportingKind("pdf");
                              try {
                                await exportLegalPdf(generatedAst);
                              } finally {
                                setExportingKind(null);
                              }
                            }}
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#0B2545] px-3.5 text-xs font-bold text-white transition hover:bg-[#1D4ED8] disabled:opacity-60"
                          >
                            {exportingKind === "pdf" ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Download className="h-4 w-4" strokeWidth={2} />
                            )}
                            <span>
                              {exportingKind === "pdf"
                                ? "Menyiapkan..."
                                : "Simpan PDF (.pdf)"}
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={isGenerating}
                            onClick={() => exportVectorPrintPdf(generatedAst)}
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0B2545] transition hover:bg-[#F8FAFC] disabled:opacity-50"
                          >
                            <Printer className="h-3.5 w-3.5" strokeWidth={1.8} />
                            <span>Cetak</span>
                          </button>

                          <Link
                            href="/konsultasi"
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 text-xs font-semibold text-[#1D4ED8] transition hover:bg-[#DBEAFE]"
                          >
                            <Users className="h-3.5 w-3.5" strokeWidth={1.8} />
                            <span>Kirim ke Advokat</span>
                          </Link>
                        </div>

                        <div className="flex w-full items-center gap-1.5 sm:w-auto">
                          <button
                            type="button"
                            disabled={isGenerating}
                            onClick={() => setRevisionsMenuOpen((v) => !v)}
                            className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition sm:flex-none ${
                              revisionsMenuOpen
                                ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                                : "border-[#CBD5E1] bg-[#F8FAFC] text-[#0B2545] hover:border-[#1D4ED8]"
                            }`}
                          >
                            <PenLine className="h-3.5 w-3.5" strokeWidth={1.8} />
                            <span>Ubah / Revisi</span>
                            {revisionsMenuOpen ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setShowCitationPanel((v) => !v)}
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 text-xs font-semibold text-[#065F46] hover:bg-[#D1FAE5]"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.8} />
                            <span>Cek Pasal</span>
                          </button>
                        </div>
                      </div>

                      {/* Collapsible 1-Click Revision Chips */}
                      {revisionsMenuOpen && (
                        <div className="space-y-2.5 border-t border-[#E2E8F0] pt-2.5">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              disabled={isGenerating}
                              onClick={() =>
                                void runSimpleDraft(
                                  "Buat bahasanya lebih tegas, lugas, dan kuat secara hukum.",
                                  undefined,
                                  "Buat Bahasanya Lebih Tegas"
                                )
                              }
                              className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#1D4ED8] hover:bg-[#EFF6FF]"
                            >
                              Buat Bahasanya Lebih Tegas
                            </button>
                            <button
                              type="button"
                              disabled={isGenerating}
                              onClick={() =>
                                void runSimpleDraft(
                                  "Buat bahasanya lebih halus, sopan, dan diplomatis agar menjaga hubungan baik.",
                                  undefined,
                                  "Buat Lebih Halus & Diplomatis"
                                )
                              }
                              className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#1D4ED8] hover:bg-[#EFF6FF]"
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
                                  true,
                                  "Ubah Jadi 2 Bahasa (Inggris – Indonesia)"
                                );
                              }}
                              className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#1D4ED8] hover:bg-[#EFF6FF]"
                            >
                              Ubah Jadi 2 Bahasa (EN – ID)
                            </button>
                            <button
                              type="button"
                              onClick={() => setCustomRevOpen((v) => !v)}
                              className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE]"
                            >
                              Ubah Bagian Tertentu (Ketik / Dikte)
                            </button>
                          </div>

                          {customRevOpen && (
                            <div className="flex flex-col gap-2 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-3 sm:flex-row">
                              <input
                                type="text"
                                value={customRevText}
                                onChange={(e) => setCustomRevText(e.target.value)}
                                placeholder="Ketik atau dikte perubahan (misal: ganti batas waktu jadi 14 hari)..."
                                className="flex-1 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A]"
                              />
                              <button
                                type="button"
                                onClick={() => toggleDictation("revision")}
                                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#0F766E] bg-white px-3.5 text-xs font-bold text-[#0F766E]"
                              >
                                <Mic className="h-4 w-4" />
                                <span>{isListening ? "Selesai" : "Dikte"}</span>
                              </button>
                              <button
                                type="button"
                                disabled={!customRevText.trim() || isGenerating}
                                onClick={() =>
                                  void runSimpleDraft(
                                    customRevText,
                                    undefined,
                                    customRevText.slice(0, 48)
                                  )
                                }
                                className="h-10 rounded-xl bg-[#1D4ED8] px-4 text-xs font-bold text-white hover:bg-[#1E40AF] disabled:opacity-50"
                              >
                                Terapkan Perubahan
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {showCitationPanel && citationSummary && (
                        <div className="space-y-2 border-t border-[#E2E8F0] pt-2.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                            <span className="rounded-lg bg-[#ECFDF5] px-2.5 py-1 text-[#065F46]">
                              {citationSummary.aktifCount} Pasal Aktif &amp; Berlaku
                            </span>
                            <span className="rounded-lg bg-[#FFFBEB] px-2.5 py-1 text-[#92400E]">
                              {citationSummary.perluPenyesuaianCount} Perlu Penyesuaian
                            </span>
                            <span className="rounded-lg bg-[#F1F5F9] px-2.5 py-1 text-[#334155]">
                              {citationSummary.verifikasiManualCount} Perlu Cek Manual
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Full A4 Document Preview — Immediately Visible Above the Fold (ZERO Duplicate Toolbar!) */}
                    <div
                      className={
                        isRevising ? "pointer-events-none opacity-50 transition" : ""
                      }
                    >
                      <DocumentPaperPreview
                        ast={generatedAst}
                        onChangeAst={setGeneratedAst}
                        hideExportToolbar
                      />
                    </div>
                  </>
                )}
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
                <h1 className="font-sans text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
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

                {isAnalyzing && (
                  <LiveLegalProgress
                    active={isAnalyzing}
                    variant="full"
                    title="Sedang Memeriksa Pasal Berbahaya & Menyusun Solusi Redline..."
                    stages={[
                      "Membaca berkas dan mengamankan data sensitif (UU PDP)",
                      "Mengidentifikasi klausul berisiko tinggi & timpang",
                      "Mencocokkan dengan peraturan perundang-undangan RI",
                      "Menyusun saran perbaikan pasal & laporan Word Redline",
                    ]}
                  />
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
