"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Loader2,
  Mic,
  PenLine,
  Search,
  Send,
} from "lucide-react";
import { DocumentPaperPreview } from "@/components/DocumentPaperPreview";
import { LiveLegalProgress } from "@/components/LiveLegalProgress";
import { LiveMarkdownPaper } from "@/components/LiveMarkdownPaper";
import { PreFlightIntakeModal } from "@/components/PreFlightIntakeModal";
import { VoiceNoteTrigger } from "@/components/VoiceNoteTrigger";
import {
  anonymizeIndonesianPii,
  rehydrateDocumentAST,
  rehydrateSensitiveData,
  tokenizeSensitiveData,
  type PiiReplacement,
} from "@/lib/anonymizer";
import { buildBilingualContractAST } from "@/lib/bilingual-contract";
import {
  analyzePromptIntake,
  buildStructuredIntakePrompt,
  type DocumentIntakeSchema,
} from "@/lib/document-intake-schemas";
import { ENTERPRISE_DEMO_SCENARIOS } from "@/lib/demo-scenarios";
import {
  detectBlueprintFamily,
  getLayoutProfileMeta,
  isNaskahAkademikPrompt,
  mapBlueprintFamilyToLayout,
  resolveSafeFallbackTitle,
  type NaskahAkademikPart,
} from "@/lib/document-blueprints";
import {
  DOCUMENT_CATALOG,
  getCategoriesForInstitution,
  getInstitutionProfile,
} from "@/lib/document-catalog";
import {
  documentASTToPlainText,
  plainTextToDocumentAST,
} from "@/lib/document-normalizer";
import { parseLegalMarkdownToAST } from "@/lib/markdown-to-ast";
import { streamDraftEndpoint } from "@/lib/stream-client";
import type { LegalDocumentAST } from "@/types/document-ast";
import type {
  CatalogDocumentItem,
  DocumentFormSchemaType,
  InstitutionType,
  PlaybookRule,
  StatuteCorpusEntry,
  StudioDraftPayload,
} from "@/types/legal";

interface DraftingStudioProps {
  institution: InstitutionType;
  subContextLabel?: string;
  chiefCounselReview?: boolean;
  playbookRules: PlaybookRule[];
  customCorpus: StatuteCorpusEntry[];
  preselectedDocId?: string | null;
  pendingVoiceDraft?: {
    id: number;
    prompt: string;
    transcript: string;
    documentTypeHint?: string | null;
    mode: "draft" | "revise";
  } | null;
  onConsumeVoiceDraft?: () => void;
  onClearPreselected?: () => void;
  onGoToCompleteness?: () => void;
  onDraftGenerated: (documentName: string, category: string) => void;
  onDraftRevised: (documentName: string, instruction: string) => void;
  onExportLogged: (format: "DOCX" | "PDF", title: string) => void;
}

interface FieldDef {
  key: string;
  label: string;
  placeholder: string;
  multiline?: boolean;
  required?: boolean;
  options?: string[];
}

const NA_CHAPTER_STAGES: { part: NaskahAkademikPart; label: string }[] = [
  { part: "na_part_1", label: "Tahap 1/5: Kata Pengantar & BAB I Pendahuluan" },
  { part: "na_part_2", label: "Tahap 2/5: BAB II Kajian Teoretis & Praktik Empiris" },
  { part: "na_part_3", label: "Tahap 3/5: BAB III Evaluasi Peraturan Terkait" },
  { part: "na_part_4", label: "Tahap 4/5: BAB IV Landasan & BAB V Materi Muatan" },
  { part: "na_part_5", label: "Tahap 5/5: BAB VI Penutup & Daftar Pustaka" },
];

const QUICK_REVISION_CHIPS = [
  "Perluas pasal & dasar hukum",
  "Tambahkan pasal denda keterlambatan",
  "Rapikan bahasa lebih formal",
  "Tambahkan lampiran tabel rincian",
];

const QUICK_CUSTOM_CHIPS = [
  "Perjanjian bagi hasil 70% Pihak 1 dan 30% Pihak 2",
  "Somasi keterlambatan pembayaran invoice 60 hari",
  "Surat kuasa khusus gugatan wanprestasi perdata",
];

const CUSTOM_DOC_TYPE_HINTS = [
  "Sesuaikan Otomatis dari Instruksi",
  "Perjanjian Kerja Sama / Bagi Hasil",
  "Konsep Akta Notaris / PPAT (PPJB / AJB / PT)",
  "Naskah Akademik (Standar BPHN UU 12/2011)",
  "Surat Somasi / Teguran Hukum",
  "Surat Kuasa Khusus",
  "Gugatan / Jawaban / Memori Pengadilan",
  "Surat Keputusan (SK) / Naskah Dinas",
  "Rancangan Peraturan (RUU / Raperda / Permen)",
  "Memo Internal / Legal Opinion / Audit LHA",
  "Berita Acara Rapat / PKPU / Lelang",
];

const CUSTOM_POSTURES = ["Seimbang", "Lindungi Pihak 1", "Lindungi Pihak 2"];

const SCHEMA_FIELDS: Record<DocumentFormSchemaType, FieldDef[]> = {
  contract: [
    {
      key: "Pihak Pertama",
      label: "Pihak Pertama (Perusahaan / Instansi Anda)",
      placeholder: "Contoh: PT Nusantara Digital Teknologi",
      required: true,
    },
    {
      key: "Pihak Kedua",
      label: "Pihak Kedua (Mitra / Rekanan)",
      placeholder: "Contoh: PT Mitra Solusi Integrasi",
      required: true,
    },
    {
      key: "Objek & Ruang Lingkup",
      label: "Objek & Ruang Lingkup Perjanjian",
      placeholder:
        "Uraikan ruang lingkup pekerjaan, barang, atau kerja sama...",
      multiline: true,
      required: true,
    },
    {
      key: "Nilai & Pembayaran",
      label: "Nilai & Ketentuan Pembayaran",
      placeholder: "Contoh: Rp 500.000.000,- (belum PPN), termin 30/40/30",
    },
    {
      key: "Jangka Waktu",
      label: "Jangka Waktu",
      placeholder: "Contoh: 12 (dua belas) bulan sejak penandatanganan",
      required: true,
    },
    {
      key: "Domisili Hukum",
      label: "Domisili Hukum / Forum Sengketa",
      placeholder: "Contoh: Pengadilan Negeri Jakarta Selatan / BANI",
    },
    {
      key: "Posisi Negosiasi",
      label: "Posisi Negosiasi",
      placeholder: "",
      options: ["Lindungi Perusahaan", "Seimbang", "Standar Umum"],
    },
    {
      key: "Catatan Tambahan",
      label: "Ketentuan Khusus / Catatan Tambahan",
      placeholder:
        "Opsional: SLA, HKI, UU PDP, atau syarat khusus lainnya...",
      multiline: true,
    },
  ],
  corporate_governance: [
    {
      key: "Nama Perusahaan / PT",
      label: "Nama Perusahaan / Badan Usaha",
      placeholder: "Contoh: PT Nusantara Digital Teknologi",
      required: true,
    },
    {
      key: "Nomor & Tanggal Rapat / Dokumen",
      label: "Nomor & Tanggal Rapat atau Keputusan",
      placeholder: "Contoh: 012/RUPS-LB/NDT/IV/2026 — 20 April 2026",
    },
    {
      key: "Agenda / Objek Keputusan",
      label: "Agenda / Objek Keputusan atau Perizinan",
      placeholder:
        "Uraikan mata acara RUPS, perubahan AD, pengangkatan Direksi, atau objek perizinan...",
      multiline: true,
      required: true,
    },
    {
      key: "Kuorum & Pemegang Saham",
      label: "Kuorum / Susunan Pemegang Saham / Organ PT",
      placeholder:
        "Contoh: Dihadiri 100% pemegang saham (PT A 60%, PT B 40%)",
      multiline: true,
    },
    {
      key: "Ketentuan Khusus",
      label: "Ketentuan Khusus / Instruksi Tambahan",
      placeholder:
        "Contoh: Pemberian kuasa kepada Direksi untuk menyatakan keputusan di hadapan Notaris...",
      multiline: true,
    },
  ],
  litigation: [
    {
      key: "Instansi / Pengadilan Tujuan",
      label: "Instansi / Pengadilan Tujuan",
      placeholder:
        "Contoh: Ketua Pengadilan Negeri Jakarta Selatan / PTUN Jakarta / Polda Metro Jaya",
      required: true,
    },
    {
      key: "Pihak Klien",
      label: "Pihak Klien (Penggugat / Tergugat / Terdakwa / Pemohon)",
      placeholder: "Contoh: PT Karya Mandiri Sentosa selaku Penggugat",
      required: true,
    },
    {
      key: "Pihak Lawan",
      label: "Pihak Lawan (Tergugat / Termohon / Terlapor)",
      placeholder: "Contoh: PT Mitra Logistik Abadi selaku Tergugat",
      required: true,
    },
    {
      key: "Nomor Perkara",
      label: "Nomor Perkara (Opsional)",
      placeholder:
        "Contoh: 412/Pdt.G/2026/PN Jkt.Sel (kosongkan jika gugatan baru)",
    },
    {
      key: "Ringkasan Fakta / Posita",
      label: "Ringkasan Fakta / Posita / Kronologi",
      placeholder:
        "Uraikan kronologi hubungan hukum, wanprestasi/PMH/tindak pidana, dan dasar hukumnya...",
      multiline: true,
      required: true,
    },
    {
      key: "Tuntutan / Petitum Utama",
      label: "Tuntutan / Petitum / Permohonan Utama",
      placeholder:
        "Uraikan amar putusan, nilai ganti rugi, atau permohonan yang dimintakan...",
      multiline: true,
      required: true,
    },
  ],
  audit: [
    {
      key: "Nama Entitas Diaudit",
      label: "Nama Entitas yang Diaudit",
      placeholder: "Contoh: PT Sentosa Manufaktur Nusantara",
      required: true,
    },
    {
      key: "Periode & Ruang Lingkup Audit",
      label: "Periode & Ruang Lingkup Audit",
      placeholder:
        "Contoh: Tahun Buku 2024–2026 (Cut-off 31 Maret 2026) — Korporasi, Izin OSS, Kontrak & Sengketa",
      required: true,
    },
    {
      key: "Tim Auditor / Penanggung Jawab",
      label: "Tim Auditor / Penanggung Jawab",
      placeholder: "Contoh: Tim Audit Hukum Independen / Divisi Legal Audit",
    },
    {
      key: "Objek Dokumen & Temuan Utama",
      label: "Objek Dokumen / Temuan Utama",
      placeholder:
        "Uraikan dokumen yang diperiksa, deviasi regulasi, atau red flags yang ditemukan...",
      multiline: true,
      required: true,
    },
    {
      key: "Standar Acuan Audit",
      label: "Standar Acuan Audit",
      placeholder:
        "Contoh: UU PT No. 40/2007, PP No. 5/2021 (OSS RBA), UU PDP No. 27/2022, Standar HKHPM",
    },
  ],
  government_reg: [
    {
      key: "Instansi / Kementerian / Pemda",
      label: "Instansi / Kementerian / Pemerintah Daerah",
      placeholder:
        "Contoh: Pemerintah Provinsi DKI Jakarta / Kementerian Perdagangan",
      required: true,
    },
    {
      key: "Judul Peraturan / Naskah Dinas",
      label: "Judul Peraturan / Naskah Dinas",
      placeholder:
        "Contoh: Peraturan Gubernur tentang Penyelenggaraan Layanan Perizinan Digital",
      required: true,
    },
    {
      key: "Pejabat Penandatangan",
      label: "Pejabat Penandatangan",
      placeholder: "Contoh: Gubernur / Menteri / Kepala Dinas",
      required: true,
    },
    {
      key: "Dasar Hukum / Konsiderans Utama",
      label: "Dasar Hukum / Konsiderans Utama",
      placeholder:
        "Uraikan urgensi filosofis/sosiologis/yuridis dan peraturan perundang-undangan yang lebih tinggi...",
      multiline: true,
    },
    {
      key: "Pokok Muatan / Diktum",
      label: "Pokok Muatan / Diktum yang Diatur",
      placeholder:
        "Uraikan norma pokok, kewenangan, prosedur, sanksi administratif, atau diktum keputusan...",
      multiline: true,
      required: true,
    },
  ],
  advocacy_admin: [
    {
      key: "Instansi / Penerima",
      label: "Instansi / Pihak Penerima",
      placeholder:
        "Contoh: Direktur Eksekutif LBH / Majelis Hakim / Managing Partner",
      required: true,
    },
    {
      key: "Identitas Pemohon / Klien / Subjek",
      label: "Identitas Pemohon / Klien / Subjek",
      placeholder: "Nama pemohon, kelompok masyarakat, atau klien korporasi",
      required: true,
    },
    {
      key: "Isu Hukum & Kronologi",
      label: "Isu Hukum & Kronologi Singkat",
      placeholder:
        "Uraikan latar belakang peristiwa, isu hukum/HAM, atau pokok administrasi...",
      multiline: true,
      required: true,
    },
    {
      key: "Tujuan / Rekomendasi Utama",
      label: "Tujuan / Rekomendasi Utama",
      placeholder:
        "Uraikan rekomendasi kebijakan, layanan bantuan hukum, atau tindak lanjut...",
      multiline: true,
    },
    {
      key: "Lampiran / Bukti Pendukung",
      label: "Lampiran / Bukti Pendukung",
      placeholder:
        "Contoh: KTP, SKTM, bukti transfer, korespondensi, atau berita acara...",
    },
  ],
};

export function DraftingStudio({
  institution,
  subContextLabel,
  chiefCounselReview = false,
  playbookRules,
  customCorpus,
  preselectedDocId,
  pendingVoiceDraft,
  onConsumeVoiceDraft,
  onClearPreselected,
  onGoToCompleteness,
  onDraftGenerated,
  onDraftRevised,
  onExportLogged,
}: DraftingStudioProps) {
  const previewRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [studioMode, setStudioMode] = useState<"custom" | "structured">(
    "custom"
  );
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);

  // Custom Prompt Mode state
  const [customPrompt, setCustomPrompt] = useState("");
  const [documentTypeHint, setDocumentTypeHint] = useState(
    CUSTOM_DOC_TYPE_HINTS[0]
  );
  const [customPosture, setCustomPosture] = useState(CUSTOM_POSTURES[0]);

  // Structured Catalog Mode state
  const [showAllInstitutions, setShowAllInstitutions] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedDoc, setSelectedDoc] = useState<CatalogDocumentItem | null>(
    null
  );
  const [fields, setFields] = useState<Record<string, string>>({});

  // Shared Output & Inline Revision state
  const [activeDocTitle, setActiveDocTitle] = useState("Draf Dokumen Hukum");
  const [draftText, setDraftText] = useState("");
  const [draftAst, setDraftAst] = useState<LegalDocumentAST | null>(null);
  const [preFlightOpen, setPreFlightOpen] = useState(false);
  const [preFlightSchema, setPreFlightSchema] =
    useState<DocumentIntakeSchema | null>(null);
  const [preFlightValues, setPreFlightValues] = useState<
    Record<string, string>
  >({});
  const [streamingMarkdown, setStreamingMarkdown] = useState("");
  const [streamStatusText, setStreamStatusText] = useState(
    "Menyusun kerangka & dasar hukum..."
  );
  const [rawMarkdown, setRawMarkdown] = useState("");
  const [preferredTier, setPreferredTier] = useState<"pro" | "standard">("pro");
  const [roleDepth, setRoleDepth] = useState<"praktisi" | "senior">("senior");
  const [bilingualMode, setBilingualMode] = useState(false);
  const [prevailingLang, setPrevailingLang] = useState<
    "English" | "Bahasa Indonesia"
  >("English");
  const [piiVaultEnabled, setPiiVaultEnabled] = useState(true);
  const [piiVaultMappings, setPiiVaultMappings] = useState<PiiReplacement[]>(
    []
  );
  const [piiPopoverOpen, setPiiPopoverOpen] = useState(false);
  const [demoMenuOpen, setDemoMenuOpen] = useState(false);
  const [naMultiChapter, setNaMultiChapter] = useState(true);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState<"input" | "preview">("input");
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorRetryable, setErrorRetryable] = useState(false);
  const [lastFailedAction, setLastFailedAction] = useState<
    "custom" | "structured" | "revise" | null
  >(null);

  const [revisionInput, setRevisionInput] = useState("");
  const [isRevising, setIsRevising] = useState(false);
  const [revisionSavedNotice, setRevisionSavedNotice] = useState(false);

  const activeProfile = getInstitutionProfile(institution);

  useEffect(() => {
    setSelectedCategory("ALL");
  }, [institution, showAllInstitutions]);

  useEffect(() => {
    if (!preselectedDocId) return;
    const found = DOCUMENT_CATALOG.find(
      (d) => d.id === preselectedDocId && d.mode === "draft_and_check"
    );
    if (found) {
      setStudioMode("structured");
      handleSelectDocument(found);
      onClearPreselected?.();
    }
  }, [preselectedDocId, onClearPreselected]);

  const categories = useMemo(
    () =>
      getCategoriesForInstitution(showAllInstitutions ? "all" : institution),
    [institution, showAllInstitutions]
  );

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DOCUMENT_CATALOG.filter((item) => {
      if (item.mode !== "draft_and_check") return false;
      if (!showAllInstitutions && item.institution !== institution) {
        return false;
      }
      if (selectedCategory !== "ALL" && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.shortDesc.toLowerCase().includes(q)
      );
    });
  }, [institution, showAllInstitutions, selectedCategory, searchQuery]);

  const matchedAgencyOnlyDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return DOCUMENT_CATALOG.filter(
      (item) =>
        item.mode === "manage_and_check_only" &&
        (item.name.toLowerCase().includes(q) ||
          item.shortDesc.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  const handleSelectDocument = (doc: CatalogDocumentItem) => {
    setSelectedDoc(doc);
    setActiveDocTitle(doc.name);
    setDraftText("");
    setDraftAst(null);
    setErrorMessage(null);
    const initial: Record<string, string> = {};
    for (const f of SCHEMA_FIELDS[doc.formSchemaType]) {
      initial[f.key] = f.options ? f.options[0] : "";
    }
    setFields(initial);
  };

  const scrollToPreviewOnMobile = () => {
    setMobilePane("preview");
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      window.setTimeout(() => {
        previewRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 100);
    }
  };

  const parseDraftApiResponse = async (
    res: Response,
    fallbackMsg: string
  ): Promise<{
    ok: boolean;
    data: Record<string, unknown> | null;
    error: string | null;
    retryable: boolean;
  }> => {
    const rawText = await res.text();
    let parsed: Record<string, unknown> | null = null;
    if (rawText.trim()) {
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        parsed = null;
      }
    }

    if (!res.ok) {
      const serverErr =
        parsed && typeof parsed.error === "string" && parsed.error.trim()
          ? parsed.error.trim()
          : fallbackMsg;
      const retryable =
        parsed && typeof parsed.retryable === "boolean"
          ? parsed.retryable
          : res.status >= 500 || res.status === 429;
      return { ok: false, data: parsed, error: serverErr, retryable };
    }

    if (!parsed) {
      return {
        ok: false,
        data: null,
        error:
          "Respons server tidak berformat JSON yang valid. Silakan coba kembali.",
        retryable: true,
      };
    }

    return { ok: true, data: parsed, error: null, retryable: false };
  };

  const consumeDraftResponse = async (
    res: Response,
    fallbackMsg: string,
    onTokenChunk: (chunk: string) => void
  ): Promise<{
    ok: boolean;
    data: Record<string, unknown> | null;
    error: string | null;
    retryable: boolean;
  }> => {
    const ct = (res.headers.get("content-type") ?? "").toLowerCase();
    if (res.ok && ct.includes("text/event-stream") && res.body) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";
      let currentEvent = "message";
      let doneData: Record<string, unknown> | null = null;
      let streamError: { error: string; retryable: boolean } | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) {
            currentEvent = "message";
            continue;
          }
          if (line.startsWith("event:")) {
            currentEvent = line.slice(6).trim();
            continue;
          }
          if (line.startsWith("data:")) {
            const payloadStr = line.slice(5).trim();
            try {
              const payload = JSON.parse(payloadStr) as Record<string, unknown>;
              if (currentEvent === "token" && typeof payload.chunk === "string") {
                onTokenChunk(payload.chunk);
              } else if (currentEvent === "done") {
                doneData = payload;
              } else if (currentEvent === "error") {
                streamError = {
                  error:
                    typeof payload.error === "string"
                      ? payload.error
                      : fallbackMsg,
                  retryable:
                    typeof payload.retryable === "boolean"
                      ? payload.retryable
                      : true,
                };
              }
            } catch {
              // ignore partial SSE JSON
            }
          }
        }
      }

      if (streamError) {
        return {
          ok: false,
          data: null,
          error: streamError.error,
          retryable: streamError.retryable,
        };
      }
      if (doneData) {
        return { ok: true, data: doneData, error: null, retryable: false };
      }
      return {
        ok: false,
        data: null,
        error: fallbackMsg,
        retryable: true,
      };
    }

    return parseDraftApiResponse(res, fallbackMsg);
  };

  const handleStopStream = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsGenerating(false);
    setIsRevising(false);
  };

  const runCustomDraft = async (
    overridePrompt?: string,
    overrideDocTypeHint?: string
  ) => {
    const promptToUse = (overridePrompt ?? customPrompt).trim();
    if (isGenerating || !promptToUse) return;
    setErrorMessage(null);
    setErrorRetryable(false);
    setLastFailedAction(null);
    setStreamingMarkdown("");
    setStreamStatusText("Menyusun kerangka & dasar hukum...");
    setIsGenerating(true);
    scrollToPreviewOnMobile();

    const effectiveHint = overrideDocTypeHint || documentTypeHint;
    const isNaRequest = isNaskahAkademikPrompt(`${effectiveHint} ${promptToUse}`);
    const resolvedNaTitle = resolveSafeFallbackTitle(effectiveHint, promptToUse);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      // Multi-Chapter 5-Stage BPHN Naskah Akademik Streaming (Zero Vercel Timeout!)
      if (isNaRequest && naMultiChapter) {
        let combinedMarkdown = "";
        let lastSummary = "";

        for (const stage of NA_CHAPTER_STAGES) {
          setStreamStatusText(`Menyusun Naskah Akademik (${stage.label})...`);
          let stageMarkdown = "";
          const prefix = combinedMarkdown ? `${combinedMarkdown}\n\n` : "";

          const stageRes = await streamDraftEndpoint({
            body: {
              mode: "custom",
              preferredTier,
              sectionPart: stage.part,
              resolvedTitle: resolvedNaTitle,
              previousSummary: lastSummary || undefined,
              customPrompt: promptToUse,
              documentTypeHint: effectiveHint,
              negotiationPosture: customPosture,
              institution,
              subContext: subContextLabel,
              playbookRules,
              customCorpus,
            },
            signal: controller.signal,
            onStatus: (txt) =>
              setStreamStatusText(`${stage.label} — ${txt}`),
            onDelta: (delta) => {
              stageMarkdown += delta;
              setStreamingMarkdown(prefix + stageMarkdown);
            },
          });

          if (stageRes.aborted) {
            // Preserve whatever chapters finished cleanly before stop!
            if (combinedMarkdown.trim()) {
              const partialAst = parseLegalMarkdownToAST(combinedMarkdown, {
                fallbackTitle: resolvedNaTitle,
                category: "naskah_akademik",
              });
              setActiveDocTitle(partialAst.title);
              setDraftAst(partialAst);
              setDraftText(documentASTToPlainText(partialAst));
              setRawMarkdown(combinedMarkdown);
            }
            return;
          }

          if (!stageRes.ok || !stageRes.data) {
            if (combinedMarkdown.trim()) {
              const partialAst = parseLegalMarkdownToAST(combinedMarkdown, {
                fallbackTitle: resolvedNaTitle,
                category: "naskah_akademik",
              });
              setActiveDocTitle(partialAst.title);
              setDraftAst(partialAst);
              setDraftText(documentASTToPlainText(partialAst));
              setRawMarkdown(combinedMarkdown);
            }
            setErrorMessage(
              stageRes.error ||
                `Penyusunan terhenti pada ${stage.label}. Silakan coba kembali.`
            );
            setErrorRetryable(stageRes.retryable);
            setLastFailedAction("custom");
            return;
          }

          const partRaw = (
            stageRes.data.rawMarkdown ||
            stageMarkdown ||
            stageRes.data.draftText ||
            ""
          ).trim();
          combinedMarkdown = prefix + partRaw;
          lastSummary += `\n- ${stage.label}: selesai (${partRaw.slice(0, 260).replace(/\s+/g, " ")})`;
        }

        const fullAst = parseLegalMarkdownToAST(combinedMarkdown, {
          fallbackTitle: resolvedNaTitle,
          category: "naskah_akademik",
        });
        const fullPlain = documentASTToPlainText(fullAst);
        setActiveDocTitle(fullAst.title);
        setDraftAst(fullAst);
        setDraftText(fullPlain);
        setRawMarkdown(combinedMarkdown);
        onDraftGenerated(fullAst.title, "Naskah Akademik (Standar BPHN)");
        return;
      }

      // Standard Single-Pass Live SSE Streaming
      const depthDirective =
        roleDepth === "senior"
          ? "\n\n[KEDALAMAN ANALISIS: MODE SENIOR PARTNER / COUNSEL — Gunakan argumentasi hukum institusional yang padat, referensi silang peraturan & yurisprudensi yang terverifikasi, serta sertakan alternatif klausul/mitigasi risiko. DILARANG mengarang nomor putusan MA/PN atau pasal yang tidak ada; gunakan [Verifikasi Nomor Putusan / Pasal Terkait] bila perlu.]"
          : "\n\n[KEDALAMAN ANALISIS: MODE PRAKTISI / JUNIOR — Susun naskah lengkap, sistematis, mudah dipahami, disertai catatan singkat implikasi hukum dan daftar kelengkapan berkas/lampiran di bagian akhir. DILARANG mengarang nomor perkara atau pasal.]";

      const bilingualDirective = bilingualMode
        ? `\n\n[FORMAT WAJIB BILINGUAL 2 KOLOM (EN | ID) — UU No. 24 Tahun 2009 & Perpres No. 63 Tahun 2019]\nSusun seluruh recital, definisi, pasal-pasal utama, dan Governing Language Clause (Prevailing Language: ${prevailingLang}) dalam pasangan blok tepat berdampingan menggunakan pemisah EKSPLISIT berikut untuk setiap klausul:\n<<<EN>>>\n(Teks Bahasa Inggris klausul ini)\n<<<ID>>>\n(Terjemahan resmi Bahasa Indonesia klausul ini)\nUlangi pasangan <<<EN>>> dan <<<ID>>> untuk setiap pasal.`
        : "";

      const vaultRes = piiVaultEnabled
        ? tokenizeSensitiveData(promptToUse)
        : { maskedText: promptToUse, replacements: [], count: 0 };
      setPiiVaultMappings(vaultRes.replacements);

      const result = await streamDraftEndpoint({
        body: {
          mode: "custom",
          preferredTier,
          customPrompt: `${vaultRes.maskedText}${depthDirective}${bilingualDirective}`,
          documentTypeHint: effectiveHint,
          negotiationPosture: customPosture,
          institution,
          subContext: subContextLabel,
          playbookRules,
          customCorpus,
        },
        signal: controller.signal,
        onStatus: (txt) => setStreamStatusText(txt),
        onDelta: (delta) => setStreamingMarkdown((prev) => prev + delta),
      });

      if (result.aborted) return;

      if (!result.ok || !result.data) {
        setErrorMessage(
          result.error || "Gagal menyusun draf dokumen. Silakan coba kembali."
        );
        setErrorRetryable(result.retryable);
        setLastFailedAction("custom");
        return;
      }

      const data = result.data;
      const title =
        typeof data.documentTitle === "string" &&
        data.documentTitle.trim() &&
        !/deteksi otomatis/i.test(data.documentTitle)
          ? data.documentTitle.trim()
          : resolvedNaTitle;
      const rawNextDraft =
        typeof data.draftText === "string" ? data.draftText : "";
      if (!rawNextDraft.trim()) {
        setErrorMessage(
          "Naskah belum berhasil disusun. Silakan perjelas instruksi lalu coba lagi."
        );
        setErrorRetryable(true);
        setLastFailedAction("custom");
        return;
      }

      // Re-hydrate real client PII locally (AI server NEVER saw raw values!)
      const nextDraft = rehydrateSensitiveData(
        rawNextDraft,
        vaultRes.replacements
      );
      const restoredMarkdown = rehydrateSensitiveData(
        data.rawMarkdown || rawNextDraft,
        vaultRes.replacements
      );

      setActiveDocTitle(title);
      setDraftText(nextDraft);
      setRawMarkdown(restoredMarkdown);

      const bilingualAst = bilingualMode
        ? buildBilingualContractAST(restoredMarkdown, {
            title,
            prevailingLanguage: prevailingLang,
          })
        : null;

      const baseAst =
        bilingualAst ??
        (data.ast && typeof data.ast === "object"
          ? rehydrateDocumentAST(data.ast, vaultRes.replacements)
          : plainTextToDocumentAST(nextDraft, { title }));
      setDraftAst(baseAst);
      onDraftGenerated(title, bilingualMode ? "Bilingual EN | ID" : "Instruksi Langsung");
    } finally {
      abortRef.current = null;
      setIsGenerating(false);
    }
  };

  const handleGenerateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customPrompt.trim();
    if (!trimmed || isGenerating) return;

    const analysis = analyzePromptIntake(trimmed, documentTypeHint);
    if (analysis.needsPreFlight) {
      setPreFlightSchema(analysis.schema);
      setPreFlightValues((prev) => ({
        ...analysis.initialValues,
        ...prev,
      }));
      setPreFlightOpen(true);
      return;
    }

    await runCustomDraft();
  };

  const handleOpenPreFlightManual = () => {
    const analysis = analyzePromptIntake(
      customPrompt.trim() || "Perjanjian kerja sama",
      documentTypeHint
    );
    setPreFlightSchema(analysis.schema);
    setPreFlightValues((prev) => ({
      ...analysis.initialValues,
      ...prev,
    }));
    setPreFlightOpen(true);
  };

  const runStructuredDraft = async () => {
    if (isGenerating || !selectedDoc) return;
    setErrorMessage(null);
    setErrorRetryable(false);
    setLastFailedAction(null);
    setStreamingMarkdown("");
    setStreamStatusText("Menyusun kerangka & dasar hukum...");
    setIsGenerating(true);
    scrollToPreviewOnMobile();

    const payload: StudioDraftPayload = {
      documentId: selectedDoc.id,
      documentName: selectedDoc.name,
      institution: selectedDoc.institution,
      category: selectedDoc.category,
      formSchemaType: selectedDoc.formSchemaType,
      structureGuide: selectedDoc.structureGuide,
      fields,
    };

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await streamDraftEndpoint({
        body: {
          mode: "structured",
          preferredTier,
          studioPayload: payload,
          institution: selectedDoc.institution,
          playbookRules,
          customCorpus,
        },
        signal: controller.signal,
        onStatus: (txt) => setStreamStatusText(txt),
        onDelta: (delta) => setStreamingMarkdown((prev) => prev + delta),
      });

      if (result.aborted) return;

      if (!result.ok || !result.data) {
        setErrorMessage(
          result.error || "Gagal menyusun naskah berkas. Silakan coba kembali."
        );
        setErrorRetryable(result.retryable);
        setLastFailedAction("structured");
        return;
      }

      const data = result.data;
      const nextDraft = typeof data.draftText === "string" ? data.draftText : "";
      if (!nextDraft.trim()) {
        setErrorMessage(
          "Naskah belum berhasil disusun. Silakan lengkapi parameter lalu coba lagi."
        );
        setErrorRetryable(true);
        setLastFailedAction("structured");
        return;
      }

      setActiveDocTitle(selectedDoc.name);
      setDraftText(nextDraft);
      setRawMarkdown(data.rawMarkdown || nextDraft);
      const nextAst =
        data.ast && typeof data.ast === "object"
          ? data.ast
          : plainTextToDocumentAST(nextDraft, { title: selectedDoc.name });
      setDraftAst(nextAst);
      onDraftGenerated(selectedDoc.name, selectedDoc.category);
    } finally {
      abortRef.current = null;
      setIsGenerating(false);
    }
  };

  const handleGenerateStructured = async (e: React.FormEvent) => {
    e.preventDefault();
    await runStructuredDraft();
  };

  const runApplyRevision = async (overrideInstruction?: string) => {
    const instruction = (overrideInstruction ?? revisionInput).trim();
    if (!draftText.trim() || !instruction || isRevising) return;
    setErrorMessage(null);
    setErrorRetryable(false);
    setLastFailedAction(null);
    setStreamingMarkdown("");
    setStreamStatusText("Menerapkan revisi pada naskah dokumen...");
    setIsRevising(true);
    scrollToPreviewOnMobile();

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await streamDraftEndpoint({
        body: {
          mode: "revise",
          preferredTier,
          currentDraft: rawMarkdown || draftText,
          currentAst: draftAst ?? undefined,
          revisionInstruction: instruction,
          documentTitle: activeDocTitle,
          institution,
          subContext: subContextLabel,
          playbookRules,
          customCorpus,
        },
        signal: controller.signal,
        onStatus: (txt) => setStreamStatusText(txt),
        onDelta: (delta) => setStreamingMarkdown((prev) => prev + delta),
      });

      if (result.aborted) return;

      if (!result.ok || !result.data) {
        setErrorMessage(
          result.error ||
            "Gagal menerapkan revisi pada draf. Silakan coba lagi."
        );
        setErrorRetryable(result.retryable);
        setLastFailedAction("revise");
        return;
      }

      const data = result.data;
      if (typeof data.draftText === "string" && data.draftText.trim()) {
        setDraftText(data.draftText);
        setRawMarkdown(data.rawMarkdown || data.draftText);
      }
      if (data.ast && typeof data.ast === "object") {
        setDraftAst(data.ast);
      } else if (typeof data.draftText === "string" && data.draftText.trim()) {
        setDraftAst(
          plainTextToDocumentAST(data.draftText, {
            title: activeDocTitle,
            stylePreset: draftAst?.stylePreset,
          })
        );
      }
      setRevisionInput("");
      setRevisionSavedNotice(true);
      setTimeout(() => setRevisionSavedNotice(false), 2200);
      onDraftRevised(activeDocTitle, instruction);
    } finally {
      abortRef.current = null;
      setIsRevising(false);
    }
  };

  const handleApplyRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    await runApplyRevision();
  };

  const handleRetryLastAction = async () => {
    if (lastFailedAction === "custom") await runCustomDraft();
    else if (lastFailedAction === "structured") await runStructuredDraft();
    else if (lastFailedAction === "revise") await runApplyRevision();
  };

  useEffect(() => {
    if (!pendingVoiceDraft) return;
    setVoiceTranscript(pendingVoiceDraft.transcript);
    setShowTranscript(false);
    onConsumeVoiceDraft?.();

    if (pendingVoiceDraft.mode === "revise" && draftText.trim()) {
      setRevisionInput(pendingVoiceDraft.prompt);
      void runApplyRevision(pendingVoiceDraft.prompt);
      return;
    }

    setStudioMode("custom");
    setCustomPrompt(pendingVoiceDraft.prompt);
    void runCustomDraft(
      pendingVoiceDraft.prompt,
      pendingVoiceDraft.documentTypeHint || undefined
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingVoiceDraft?.id]);

  const renderModeSwitcher = () => (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-lg border border-[#E5E5E3] bg-white p-1">
        <button
          type="button"
          onClick={() => setStudioMode("custom")}
          className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
            studioMode === "custom"
              ? "bg-[#111827] text-white"
              : "text-[#52525B] hover:text-[#18181B]"
          }`}
        >
          Instruksi Langsung
        </button>
        <button
          type="button"
          onClick={() => setStudioMode("structured")}
          className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
            studioMode === "structured"
              ? "bg-[#111827] text-white"
              : "text-[#52525B] hover:text-[#18181B]"
          }`}
        >
          Formulir Terstruktur
        </button>
      </div>

      <div
        className="inline-flex rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] p-1"
        role="group"
        aria-label="Mode kecepatan penyusunan"
      >
        <button
          type="button"
          onClick={() => setPreferredTier("pro")}
          className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
            preferredTier === "pro"
              ? "bg-[#1D4ED8] text-white"
              : "text-[#475569] hover:text-[#0B2545]"
          }`}
        >
          Mode Presisi
        </button>
        <button
          type="button"
          onClick={() => setPreferredTier("standard")}
          className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
            preferredTier === "standard"
              ? "bg-[#1D4ED8] text-white"
              : "text-[#475569] hover:text-[#0B2545]"
          }`}
        >
          Mode Cepat
        </button>
      </div>

      {isNaskahAkademikPrompt(`${documentTypeHint} ${customPrompt}`) && (
        <div
          className="inline-flex rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] p-1"
          role="group"
          aria-label="Mode kedalaman Naskah Akademik"
        >
          <button
            type="button"
            onClick={() => setNaMultiChapter(true)}
            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
              naMultiChapter
                ? "bg-[#0B2545] text-white"
                : "text-[#1D4ED8] hover:bg-white/60"
            }`}
          >
            Lengkap Multi-Bab (Standar BPHN)
          </button>
          <button
            type="button"
            onClick={() => setNaMultiChapter(false)}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
              !naMultiChapter
                ? "bg-[#0B2545] text-white"
                : "text-[#1D4ED8] hover:bg-white/60"
            }`}
          >
            Ringkas Cepat (1 Tahap)
          </button>
        </div>
      )}
    </div>
  );

  const renderInlineErrorAlert = () =>
    errorMessage ? (
      <div
        role="alert"
        className="flex flex-col gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs leading-relaxed text-[#991B1B] sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-2">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span className="break-words">{errorMessage}</span>
        </div>
        {errorRetryable && lastFailedAction && (
          <button
            type="button"
            onClick={handleRetryLastAction}
            disabled={isGenerating || isRevising}
            className="shrink-0 self-start rounded-md bg-[#991B1B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#7F1D1D] disabled:opacity-50 sm:self-auto"
          >
            Coba Lagi
          </button>
        )}
      </div>
    ) : null;

  const detectedFamily = detectBlueprintFamily(
    institution,
    "contract",
    `${documentTypeHint} ${customPrompt}`
  );
  const detectedLayout = mapBlueprintFamilyToLayout(
    detectedFamily,
    `${documentTypeHint} ${customPrompt}`
  );
  const detectedLayoutMeta = getLayoutProfileMeta(detectedLayout);
  const showPostureSelector =
    detectedLayout === "contract_agreement" ||
    detectedLayout === "notarial_deed";

  const renderPaperPreviewPanel = () => (
    <div
      ref={previewRef}
      className={`min-w-0 flex-1 flex-col overflow-hidden bg-[#EEF2F7] lg:flex lg:h-full ${
        mobilePane === "preview" ? "flex min-h-[70vh]" : "hidden"
      }`}
    >
      {/* Quiet Collapsible Voice Note Transcript Strip */}
      {voiceTranscript && (
        <div className="shrink-0 border-b border-[#DCE4EF] bg-white px-4 py-2 text-xs">
          <button
            type="button"
            onClick={() => setShowTranscript((p) => !p)}
            className="flex w-full items-center justify-between gap-2 text-left text-[#52525B] hover:text-[#18181B]"
          >
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Mic className="h-3.5 w-3.5 text-[#0F766E]" strokeWidth={1.75} />
              Disusun dari pesan suara
            </span>
            {showTranscript ? (
              <ChevronDown className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            )}
          </button>
          {showTranscript && (
            <p className="mt-1.5 border-t border-[#E5E5E3] pt-1.5 text-xs leading-relaxed text-[#52525B]">
              &ldquo;{voiceTranscript}&rdquo;
            </p>
          )}
        </div>
      )}

      {errorMessage && (
        <div className="shrink-0 p-3">{renderInlineErrorAlert()}</div>
      )}

      {/* Multi-Page A4 Legal Paper Sheet */}
      {isGenerating || isRevising ? (
        streamingMarkdown.trim().length < 60 ? (
          <div className="flex flex-1 items-center justify-center overflow-y-auto bg-[#F4F7FB] p-4 sm:p-6">
            <LiveLegalProgress
              active={isGenerating || isRevising}
              variant="full"
              title={
                isRevising
                  ? "Sedang Menerapkan Revisi pada Naskah..."
                  : activeDocTitle
                    ? `Sedang Menyusun ${activeDocTitle}...`
                    : "Sedang Menyusun Dokumen Hukum Resmi..."
              }
              subtitle={
                streamStatusText ||
                "Mohon tunggu sebentar — Bapak/Ibu tidak perlu menutup halaman ini."
              }
              stages={
                /naskah akademik|bab|tahap/i.test(
                  `${activeDocTitle} ${streamStatusText}`
                )
                  ? [
                      "Tahap 1/5: Halaman Sampul, Kata Pengantar & Bab I",
                      "Tahap 2/5: Bab II Kajian Teoretis & Praktik Empiris",
                      "Tahap 3/5: Bab III Evaluasi & Analisis Peraturan Terkait",
                      "Tahap 4/5: Bab IV Landasan Filosofis, Sosiologis & Yuridis",
                      "Tahap 5/5: Bab V–VI, Draf Pasal & Daftar Pustaka",
                    ]
                  : [
                      "Mengamankan data pribadi (UU No. 27/2022)",
                      "Memeriksa dasar hukum & pasal berlaku",
                      "Menyusun isi & struktur resmi instansi",
                      "Merapikan tata letak A4 siap cetak (Word & PDF)",
                    ]
              }
              onCancel={handleStopStream}
            />
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="shrink-0 border-b border-[#DCE4EF] bg-[#F4F7FB] p-2.5">
              <LiveLegalProgress
                active={isGenerating || isRevising}
                variant="compact"
                title={
                  isRevising
                    ? "Sedang Menerapkan Revisi Naskah..."
                    : streamStatusText || "Sedang Menyusun Lembar Naskah A4..."
                }
                stages={[
                  "Mengamankan data pribadi (UU No. 27/2022)",
                  "Menulis pasal dan uraian hukum secara langsung",
                  "Menyiapkan format A4 siap ekspor Word & PDF",
                ]}
                onCancel={handleStopStream}
              />
            </div>
            <LiveMarkdownPaper
              markdown={streamingMarkdown}
              statusText={streamStatusText}
              onStop={handleStopStream}
              fillHeight
            />
          </div>
        )
      ) : draftAst ? (
        <DocumentPaperPreview
          ast={draftAst}
          artifactMode
          onChangeAst={(nextAst) => {
            setDraftAst(nextAst);
            setDraftText(documentASTToPlainText(nextAst));
            setActiveDocTitle(nextAst.title);
          }}
          onExportLogged={onExportLogged}
        />
      ) : (
        <div className="flex min-h-[420px] flex-1 flex-col items-center justify-center p-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#DCE4EF] bg-white text-[#94A3B8] shadow-xs">
            <FileText className="h-6 w-6" strokeWidth={1.5} />
          </div>
          <p className="mt-3 text-sm font-semibold text-[#0B2545]">
            Lembar Naskah A4 Siap Disusun
          </p>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#64748B]">
            {studioMode === "custom"
              ? "Tulis instruksi di sisi kiri atau gunakan pesan suara, lalu klik Susun Draf Dokumen. Naskah akan mengalir langsung ke lembar A4 ini."
              : "Lengkapi formulir di sisi kiri lalu klik Susun Berkas untuk menampilkan naskah A4 lengkap siap ekspor Word & PDF."}
          </p>
        </div>
      )}

      {/* Slim Sticky Follow-Up Revision Bar (Pinned at bottom of Right Pane, Claude-style!) */}
      {draftText && !isGenerating && (
        <form
          onSubmit={handleApplyRevision}
          className="no-print shrink-0 space-y-2 border-t border-[#DCE4EF] bg-white px-3.5 py-2.5"
        >
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {QUICK_REVISION_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={isRevising}
                onClick={() => {
                  setRevisionInput(chip);
                  void runApplyRevision(chip);
                }}
                className="shrink-0 rounded-full border border-[#DCE4EF] bg-[#F4F7FB] px-2.5 py-0.5 text-[11px] font-medium text-[#0B2545] transition hover:border-[#1D4ED8] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <PenLine
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={revisionInput}
                onChange={(e) => setRevisionInput(e.target.value)}
                disabled={isRevising}
                placeholder="Minta revisi lanjutan (contoh: tambah pasal denda, perluas dasar hukum)..."
                className="w-full rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] py-1.5 pl-8 pr-3 text-xs text-[#0B2545] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:bg-white focus:outline-none disabled:opacity-50"
              />
            </div>
            <VoiceNoteTrigger
              institution={institution}
              mode="revise"
              variant="compact"
              disabled={isRevising}
              onResult={(vn) => {
                const safeRev = anonymizeIndonesianPii(
                  vn.instruksi_rapi
                ).maskedText;
                setVoiceTranscript(vn.transkrip_asli);
                setRevisionInput(safeRev);
                void runApplyRevision(safeRev);
              }}
            />
            <button
              type="submit"
              disabled={isRevising || !revisionInput.trim()}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0B2545] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {isRevising ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.8} />
              ) : (
                <Send className="h-3.5 w-3.5" strokeWidth={1.8} />
              )}
              Revisi
            </button>
          </div>
          {revisionSavedNotice && (
            <p className="text-[11px] font-medium text-[#047857]">
              Revisi berhasil diterapkan pada naskah.
            </p>
          )}
        </form>
      )}
    </div>
  );

  // MODE A: PERINTAH BEBAS — Locked 100dvh Claude-Artifacts Split-Screen!
  if (studioMode === "custom") {
    return (
      <div className="flex flex-col gap-2">
        {/* Mobile 2-Tab Switcher (< lg) */}
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#DCE4EF] bg-white p-1 lg:hidden">
          <button
            type="button"
            onClick={() => setMobilePane("input")}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mobilePane === "input"
                ? "bg-[#1D4ED8] text-white"
                : "text-[#475569]"
            }`}
          >
            1. Tulis Perintah
          </button>
          <button
            type="button"
            onClick={() => setMobilePane("preview")}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mobilePane === "preview"
                ? "bg-[#1D4ED8] text-white"
                : "text-[#475569]"
            }`}
          >
            2. Hasil Dokumen A4
          </button>
        </div>

        {/* Locked 100dvh Split-Screen Shell */}
        <div className="flex flex-col overflow-hidden rounded-xl border border-[#DCE4EF] bg-white shadow-xs lg:h-[calc(100dvh-116px)] lg:flex-row">
          {/* LEFT COLUMN: Fixed 390-410px with Sticky Top Bar + Scrollable Form + Pinned Bottom Submit */}
          <form
            onSubmit={handleGenerateCustom}
            className={`flex h-full shrink-0 flex-col border-[#DCE4EF] bg-white lg:flex lg:w-[390px] lg:border-r xl:w-[410px] ${
              mobilePane === "input" ? "flex" : "hidden"
            }`}
          >
            {/* Compact Top Bar (1 tight row) */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#DCE4EF] px-3.5 py-2.5">
              <div className="inline-flex rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] p-0.5">
                <button
                  type="button"
                  onClick={() => setStudioMode("custom")}
                  className="rounded-md bg-[#0B2545] px-2.5 py-1 text-[11px] font-semibold text-white"
                >
                  Langsung
                </button>
                <button
                  type="button"
                  onClick={() => setStudioMode("structured")}
                  className="rounded-md px-2.5 py-1 text-[11px] font-medium text-[#475569] hover:text-[#0B2545]"
                >
                  Terstruktur
                </button>
              </div>

              <div className="inline-flex rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] p-0.5">
                <button
                  type="button"
                  onClick={() => setPreferredTier("pro")}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                    preferredTier === "pro"
                      ? "bg-[#1D4ED8] text-white"
                      : "text-[#475569] hover:text-[#0B2545]"
                  }`}
                >
                  Presisi
                </button>
                <button
                  type="button"
                  onClick={() => setPreferredTier("standard")}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                    preferredTier === "standard"
                      ? "bg-[#1D4ED8] text-white"
                      : "text-[#475569] hover:text-[#0B2545]"
                  }`}
                >
                  Cepat
                </button>
              </div>
            </div>

            {/* Scrollable Middle Form */}
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
              {/* Role Depth Toggle (Praktisi vs Senior Partner) + 1-Click Enterprise Demo Picker */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DCE4EF] bg-[#F8FAFC] px-2.5 py-2">
                <div className="inline-flex rounded-md border border-[#DCE4EF] bg-white p-0.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setRoleDepth("praktisi")}
                    className={`rounded px-2 py-1 font-semibold transition ${
                      roleDepth === "praktisi"
                        ? "bg-[#0F766E] text-white"
                        : "text-[#475569] hover:text-[#0B2545]"
                    }`}
                  >
                    Mode Praktisi
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoleDepth("senior")}
                    className={`rounded px-2 py-1 font-semibold transition ${
                      roleDepth === "senior"
                        ? "bg-[#0B2545] text-white"
                        : "text-[#475569] hover:text-[#0B2545]"
                    }`}
                  >
                    Senior Partner
                  </button>
                </div>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setDemoMenuOpen((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-1 text-[10px] font-bold text-[#1D4ED8] hover:bg-[#DBEAFE]"
                  >
                    Skenario Demo
                    <ChevronDown className="h-3 w-3" strokeWidth={2} />
                  </button>

                  {demoMenuOpen && (
                    <div className="absolute right-0 top-full z-30 mt-1.5 w-[310px] rounded-xl border border-[#DCE4EF] bg-white p-2 shadow-xl">
                      <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                        6 Skenario Demo Enterprise (1-Klik)
                      </p>
                      <div className="mt-1 space-y-1">
                        {ENTERPRISE_DEMO_SCENARIOS.map((sc) => (
                          <button
                            key={sc.id}
                            type="button"
                            onClick={() => {
                              setCustomPrompt(sc.prompt);
                              setDocumentTypeHint(sc.documentTypeHint);
                              setRoleDepth(sc.depthMode);
                              setBilingualMode(Boolean(sc.bilingual));
                              if (sc.prevailingLanguage) {
                                setPrevailingLang(sc.prevailingLanguage);
                              }
                              setDemoMenuOpen(false);
                            }}
                            className="block w-full rounded-lg border border-transparent p-2 text-left transition hover:border-[#BFDBFE] hover:bg-[#EFF6FF]/60"
                          >
                            <p className="text-[10px] font-bold text-[#1D4ED8]">
                              {sc.badge}
                            </p>
                            <p className="text-xs font-semibold text-[#0B2545]">
                              {sc.title}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-[10px] text-[#64748B]">
                              {sc.subtitle}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Bilingual Dual-Column Toggle (EN | ID — UU 24/2009) & Reversible PII Vault */}
              <div className="space-y-2 rounded-lg border border-[#DCE4EF] bg-[#F8FAFC] p-2.5 text-[11px]">
                {(institution === "perusahaan" || institution === "lawfirm") && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex rounded-md border border-[#DCE4EF] bg-white p-0.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setBilingualMode(false)}
                        className={`rounded px-2 py-0.5 font-semibold ${
                          !bilingualMode
                            ? "bg-[#0B2545] text-white"
                            : "text-[#475569]"
                        }`}
                      >
                        Bahasa Indonesia
                      </button>
                      <button
                        type="button"
                        onClick={() => setBilingualMode(true)}
                        className={`rounded px-2 py-0.5 font-semibold ${
                          bilingualMode
                            ? "bg-[#1D4ED8] text-white"
                            : "text-[#475569]"
                        }`}
                      >
                        Bilingual 2 Kolom (EN | ID)
                      </button>
                    </div>

                    {bilingualMode && (
                      <select
                        value={prevailingLang}
                        onChange={(e) =>
                          setPrevailingLang(
                            e.target.value as "English" | "Bahasa Indonesia"
                          )
                        }
                        className="rounded border border-[#BFDBFE] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#0B2545]"
                        title="Bahasa yang Berlaku (UU No. 24/2009 & Perpres No. 63/2019)"
                      >
                        <option value="English">Prevailing: English</option>
                        <option value="Bahasa Indonesia">
                          Prevailing: Bahasa Indonesia
                        </option>
                      </select>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#047857]">
                    <input
                      type="checkbox"
                      checked={piiVaultEnabled}
                      onChange={(e) => setPiiVaultEnabled(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-[#047857] text-[#047857]"
                    />
                    <span>Brankas Privasi PII (UU PDP)</span>
                  </label>
                  {piiVaultMappings.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setPiiPopoverOpen((v) => !v)}
                      className="rounded bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#047857] hover:bg-[#D1FAE5]"
                    >
                      {piiVaultMappings.length} Entitas Disamarkan Sebelum AI
                    </button>
                  )}
                </div>

                {piiPopoverOpen && piiVaultMappings.length > 0 && (
                  <div className="space-y-1 rounded-md border border-[#A7F3D0] bg-white p-2 text-[10px]">
                    <p className="font-bold text-[#065F46]">
                      Pemetaan Brankas Lokal (AI Tidak Pernah Melihat Data Asli):
                    </p>
                    {piiVaultMappings.slice(0, 6).map((m) => (
                      <div
                        key={m.token}
                        className="flex items-center justify-between gap-2 text-[#334155]"
                      >
                        <span className="font-mono font-semibold text-[#1D4ED8]">
                          {m.token}
                        </span>
                        <span className="truncate text-[#64748B]">
                          {m.category} · Dipulihkan otomatis di pratinjau lokal
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Compact Inline Voice Row */}
              <VoiceNoteTrigger
                institution={institution}
                mode="draft"
                label="Rekam Suara"
                disabled={isGenerating}
                onResult={(vn) => {
                  const safePrompt = anonymizeIndonesianPii(
                    vn.instruksi_rapi
                  ).maskedText;
                  setVoiceTranscript(vn.transkrip_asli);
                  setCustomPrompt(safePrompt);
                  void runCustomDraft(
                    safePrompt,
                    vn.jenis_dokumen_terdeteksi || undefined
                  );
                }}
              />

              {/* Main Prompt Textarea */}
              <div>
                <label className="block text-xs font-semibold text-[#0B2545]">
                  Instruksi Penyusunan Dokumen
                </label>
                <textarea
                  rows={5}
                  required
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Contoh: Buatkan perjanjian kerja sama bagi hasil Pihak 1 70% dan Pihak 2 30%, jangka waktu 2 tahun, domisili PN Surabaya..."
                  className="mt-1.5 w-full resize-none rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] p-3 text-xs leading-relaxed text-[#0B2545] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Single-Row Horizontal Scrollable Quick Chips */}
              <div className="space-y-1">
                <p className="text-[11px] font-medium text-[#64748B]">
                  Contoh cepat:
                </p>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {QUICK_CUSTOM_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setCustomPrompt(chip)}
                      className="shrink-0 rounded-full border border-[#DCE4EF] bg-[#F4F7FB] px-2.5 py-1 text-[11px] text-[#475569] transition hover:border-[#1D4ED8] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              {/* Compact NA Multi-Chapter Toggle (only when NA detected) */}
              {isNaskahAkademikPrompt(`${documentTypeHint} ${customPrompt}`) && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2 text-[11px]">
                  <span className="font-semibold text-[#0B2545]">
                    Naskah Akademik BPHN:
                  </span>
                  <div className="inline-flex rounded-md bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => setNaMultiChapter(true)}
                      className={`rounded px-2 py-0.5 font-semibold ${
                        naMultiChapter
                          ? "bg-[#0B2545] text-white"
                          : "text-[#475569]"
                      }`}
                    >
                      Multi-Bab
                    </button>
                    <button
                      type="button"
                      onClick={() => setNaMultiChapter(false)}
                      className={`rounded px-2 py-0.5 font-medium ${
                        !naMultiChapter
                          ? "bg-[#0B2545] text-white"
                          : "text-[#475569]"
                      }`}
                    >
                      Ringkas
                    </button>
                  </div>
                </div>
              )}

              {/* Opsi Lanjutan Accordion (COLLAPSED by default!) */}
              <div className="rounded-lg border border-[#DCE4EF] bg-[#F8FAFC]">
                <button
                  type="button"
                  onClick={() => setAdvancedOpen((v) => !v)}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[11px]"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-[#0B2545]">
                      Opsi Lanjutan
                    </span>
                    <span className="ml-1.5 truncate text-[#475569]">
                      · {detectedLayoutMeta.shortBadge}
                      {showPostureSelector ? ` · ${customPosture}` : ""}
                    </span>
                  </div>
                  {advancedOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#475569]" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#475569]" />
                  )}
                </button>

                {advancedOpen && (
                  <div className="space-y-3 border-t border-[#DCE4EF] p-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#0B2545]">
                        Jenis Berkas (Opsional)
                      </label>
                      <select
                        value={documentTypeHint}
                        onChange={(e) => setDocumentTypeHint(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                      >
                        {CUSTOM_DOC_TYPE_HINTS.map((hint) => (
                          <option key={hint} value={hint}>
                            {hint}
                          </option>
                        ))}
                      </select>
                    </div>

                    {showPostureSelector && (
                      <div>
                        <label className="block text-[11px] font-semibold text-[#0B2545]">
                          Posisi Negosiasi
                        </label>
                        <div className="mt-1 grid grid-cols-3 gap-1.5">
                          {CUSTOM_POSTURES.map((posture) => (
                            <button
                              key={posture}
                              type="button"
                              onClick={() => setCustomPosture(posture)}
                              className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition ${
                                customPosture === posture
                                  ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                                  : "border-[#DCE4EF] bg-white text-[#475569] hover:text-[#0B2545]"
                              }`}
                            >
                              {posture}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {renderInlineErrorAlert()}
            </div>

            {/* PINNED STICKY FOOTER — Always Visible with ZERO Scrolling! */}
            <div className="shrink-0 space-y-2 border-t border-[#DCE4EF] bg-white px-4 py-3">
              {isGenerating ? (
                <button
                  type="button"
                  onClick={handleStopStream}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-4 py-2.5 text-xs font-semibold text-[#BE123C] transition hover:bg-[#FFE4E6]"
                >
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.8} />
                  Hentikan Penyusunan
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenPreFlightManual}
                    title="Lengkapi data faktual wajib atau unggah berkas sumber"
                    className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg border border-[#DCE4EF] bg-[#F8FAFC] px-2.5 py-2.5 text-[11px] font-semibold text-[#0B2545] transition hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                  >
                    <PenLine className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Data Wajib
                  </button>
                  <button
                    type="submit"
                    disabled={!customPrompt.trim()}
                    className="btn-tactile flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1E40AF] disabled:opacity-50"
                  >
                    <FileText className="h-4 w-4" strokeWidth={1.8} />
                    Susun Draf Dokumen
                  </button>
                </div>
              )}
            </div>
          </form>

          {/* RIGHT COLUMN: Independent Scrollable A4 Artifact Stage + Sticky Toolbar + Sticky Revision Bar */}
          {renderPaperPreviewPanel()}
        </div>

        {/* SMART PRE-FLIGHT DATA INTAKE MODAL */}
        {preFlightOpen && preFlightSchema && (
          <PreFlightIntakeModal
            schema={preFlightSchema}
            initialValues={preFlightValues}
            onClose={() => setPreFlightOpen(false)}
            onSkipToBlank={() => {
              setPreFlightOpen(false);
              void runCustomDraft();
            }}
            onSubmitFacts={(vals) => {
              setPreFlightValues(vals);
              setPreFlightOpen(false);
              const enriched = buildStructuredIntakePrompt(
                customPrompt,
                preFlightSchema,
                vals
              );
              void runCustomDraft(enriched);
            }}
          />
        )}
      </div>
    );
  }

  // MODE B: FORM TERSTRUKTUR — Step 1 Catalog Picker
  if (!selectedDoc) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#18181B]">
              Studio Berkas
            </h1>
            <p className="mt-1 text-sm text-[#52525B]">
              Pilih templat terstruktur untuk{" "}
              <span className="font-medium text-[#18181B]">
                {showAllInstitutions
                  ? "Semua Instansi (5 Sektor)"
                  : activeProfile.label}
              </span>{" "}
              — {filteredCatalog.length} berkas tersedia.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {renderModeSwitcher()}
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory("ALL")}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                selectedCategory === "ALL"
                  ? "border-[#111827] bg-[#111827] text-white"
                  : "border-[#E5E5E3] bg-white text-[#52525B] hover:text-[#18181B]"
              }`}
            >
              Semua Kategori
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                  selectedCategory === cat
                    ? "border-[#111827] bg-[#111827] text-white"
                    : "border-[#E5E5E3] bg-white text-[#52525B] hover:text-[#18181B]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari jenis berkas..."
                className="w-52 rounded-lg border border-[#E5E5E3] bg-white py-1.5 pl-8 pr-3 text-xs text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowAllInstitutions((prev) => !prev)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                showAllInstitutions
                  ? "border-[#111827] bg-[#111827] text-white"
                  : "border-[#E5E5E3] bg-white text-[#52525B] hover:text-[#18181B]"
              }`}
            >
              {showAllInstitutions ? "Semua Instansi" : "Tampilkan Semua"}
            </button>
          </div>
        </div>

        {/* Agency-Issued Document Guardrail Notice */}
        {matchedAgencyOnlyDocs.length > 0 && (
          <div className="flex flex-col gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-[#92400E]">
              <p className="font-semibold">
                Dokumen Terbitan Instansi Tidak Dapat Dibuat oleh AI
              </p>
              <p className="mt-0.5 leading-relaxed">
                Pencarian Anda cocok dengan berkas resmi terbitan instansi/notaris (
                {matchedAgencyOnlyDocs
                  .slice(0, 3)
                  .map((d) => d.name)
                  .join(", ")}
                ). Berkas resmi dikelola dan diperiksa melalui menu Kelengkapan
                Berkas.
              </p>
            </div>
            {onGoToCompleteness && (
              <button
                type="button"
                onClick={onGoToCompleteness}
                className="shrink-0 rounded-lg border border-[#FDE68A] bg-white px-3 py-1.5 text-xs font-medium text-[#92400E] hover:bg-[#FEF3C7]"
              >
                Buka Kelengkapan Berkas
              </button>
            )}
          </div>
        )}

        {/* Document Cards Grid */}
        {filteredCatalog.length === 0 ? (
          <div className="rounded-xl border border-[#E5E5E3] bg-white p-10 text-center text-sm text-[#71717A]">
            Tidak ditemukan berkas yang cocok dengan pencarian Anda.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCatalog.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectDocument(item)}
                className="group flex flex-col justify-between rounded-xl border border-[#E5E5E3] bg-white p-4 text-left transition hover:border-[#111827]/50"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-[#F4F4F5] px-2 py-0.5 text-[11px] font-medium text-[#52525B]">
                      {item.category}
                    </span>
                    {showAllInstitutions && (
                      <span className="rounded border border-[#E5E5E3] px-1.5 py-0.5 text-[10px] text-[#71717A]">
                        {getInstitutionProfile(item.institution).shortLabel}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 text-sm font-semibold text-[#18181B] group-hover:text-[#111827]">
                    {item.name}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                    {item.shortDesc}
                  </p>
                </div>
                <span className="mt-3 text-xs font-medium text-[#111827]">
                  Susun berkas
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // MODE B: FORM TERSTRUKTUR — Step 2 Tailored Form + Paper Preview
  const currentFields = SCHEMA_FIELDS[selectedDoc.formSchemaType];

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <button
            type="button"
            onClick={() => setSelectedDoc(null)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#52525B] hover:text-[#18181B]"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Kembali ke Katalog Berkas
          </button>
          <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-[#18181B]">
            {selectedDoc.name}
          </h1>
          <p className="mt-0.5 text-xs text-[#71717A]">
            {getInstitutionProfile(selectedDoc.institution).label} —{" "}
            {selectedDoc.category}
          </p>
        </div>
        {renderModeSwitcher()}
      </div>

      {errorMessage && (
        <div className="flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="flex flex-col overflow-hidden rounded-xl border border-[#DCE4EF] bg-white shadow-xs lg:h-[calc(100dvh-160px)] lg:flex-row">
        <form
          onSubmit={handleGenerateStructured}
          className={`flex h-full shrink-0 flex-col border-[#DCE4EF] bg-white lg:flex lg:w-[390px] lg:border-r xl:w-[410px] ${
            mobilePane === "input" ? "flex" : "hidden"
          }`}
        >
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
          <div className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3 text-xs leading-relaxed text-[#52525B]">
            <span className="font-semibold text-[#18181B]">
              Struktur Resmi:{" "}
            </span>
            {selectedDoc.structureGuide}
          </div>

          {currentFields.map((field) => (
            <div key={field.key}>
              <label className="block text-xs font-medium text-[#18181B]">
                {field.label}
              </label>

              {field.options ? (
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {field.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setFields((prev) => ({ ...prev, [field.key]: opt }))
                      }
                      className={`rounded-lg border px-2 py-2 text-xs font-medium transition ${
                        fields[field.key] === opt
                          ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                          : "border-[#DCE4EF] bg-[#F4F7FB] text-[#475569] hover:text-[#0B2545]"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : field.multiline ? (
                <textarea
                  rows={3}
                  required={field.required}
                  value={fields[field.key] ?? ""}
                  onChange={(e) =>
                    setFields((prev) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }))
                  }
                  placeholder={field.placeholder}
                  className="mt-1.5 w-full rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2 text-xs text-[#0B2545] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              ) : (
                <input
                  type="text"
                  required={field.required}
                  value={fields[field.key] ?? ""}
                  onChange={(e) =>
                    setFields((prev) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }))
                  }
                  placeholder={field.placeholder}
                  className="mt-1.5 w-full rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2 text-xs text-[#0B2545] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              )}
            </div>
          ))}
          {renderInlineErrorAlert()}
          </div>

          <div className="shrink-0 border-t border-[#DCE4EF] bg-white p-4">
            <button
              type="submit"
              disabled={isGenerating}
              className="btn-tactile flex w-full items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                  Menyusun Naskah Resmi...
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4" strokeWidth={1.75} />
                  Susun Berkas
                </>
              )}
            </button>
          </div>
        </form>

        {renderPaperPreviewPanel()}
      </div>
    </div>
  );
}
