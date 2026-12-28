"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  ExternalLink,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { ClauseBankAndJurisprudence } from "@/components/ClauseBankAndJurisprudence";
import { RiskPill } from "@/components/LegalBadges";
import { VERIFIED_STATUTE_CORPUS } from "@/lib/legal-corpus";
import type {
  PlaybookRule,
  RiskLevel,
  StatuteCorpusEntry,
  VerifiedCitation,
} from "@/types/legal";

interface PlaybookManagerProps {
  playbookRules: PlaybookRule[];
  customCorpus: StatuteCorpusEntry[];
  onToggleRule: (ruleId: string) => void;
  onAddRule: (rule: Omit<PlaybookRule, "id" | "createdAt">) => void;
  onDeleteRule: (ruleId: string) => void;
  onResetDefaults: () => void;
  onAddCustomCorpus: (entry: StatuteCorpusEntry) => void;
  onAddBulkCustomCorpus: (entries: StatuteCorpusEntry[]) => void;
  onDeleteCustomCorpus: (sourceId: string) => void;
  onInspectCitation: (citation: VerifiedCitation) => void;
  onUseClauseInDraft?: (clauseText: string, clauseTitle: string) => void;
}

const CATEGORIES = [
  "Kewajiban & Ganti Rugi",
  "Kerahasiaan & Data",
  "Pemutusan Sepihak",
  "HKI",
  "Pembayaran",
  "Force Majeure",
  "Lainnya",
];

export function PlaybookManager({
  playbookRules,
  customCorpus,
  onToggleRule,
  onAddRule,
  onDeleteRule,
  onResetDefaults,
  onAddCustomCorpus,
  onAddBulkCustomCorpus,
  onDeleteCustomCorpus,
  onInspectCitation,
  onUseClauseInDraft,
}: PlaybookManagerProps) {
  const libFileRef = useRef<HTMLInputElement | null>(null);
  const [activeTab, setActiveTab] = useState<
    "playbook" | "corpus" | "clauses"
  >("playbook");

  // Playbook Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [severity, setSeverity] = useState<RiskLevel>("High");
  const [savedNotice, setSavedNotice] = useState(false);

  // Custom Corpus Form State
  const [corpusSearch, setCorpusSearch] = useState("");
  const [sopRegulasi, setSopRegulasi] = useState("");
  const [sopPasal, setSopPasal] = useState("");
  const [sopJudul, setSopJudul] = useState("");
  const [sopSubstansi, setSopSubstansi] = useState("");
  const [sopSaved, setSopSaved] = useState(false);

  // Custom Corpus Upload State (PDF/DOCX/TXT Book, Journal, SOP)
  const [libTitle, setLibTitle] = useState("");
  const [libAuthor, setLibAuthor] = useState("");
  const [libCategory, setLibCategory] = useState("Buku / Doktrin Ahli");
  const [libFile, setLibFile] = useState<File | null>(null);
  const [isIngesting, setIsIngesting] = useState(false);
  const [ingestError, setIngestError] = useState<string | null>(null);
  const [ingestSuccess, setIngestSuccess] = useState<string | null>(null);

  const activeCount = playbookRules.filter((r) => r.enabled).length;

  const allCorpus = useMemo(
    () => [...customCorpus, ...VERIFIED_STATUTE_CORPUS],
    [customCorpus]
  );

  const filteredCorpus = useMemo(() => {
    const q = corpusSearch.trim().toLowerCase();
    if (!q) return allCorpus;
    return allCorpus.filter(
      (entry) =>
        entry.regulasi.toLowerCase().includes(q) ||
        entry.pasal.toLowerCase().includes(q) ||
        entry.judul.toLowerCase().includes(q) ||
        entry.teks_substansi.toLowerCase().includes(q) ||
        entry.kategori.toLowerCase().includes(q)
    );
  }, [allCorpus, corpusSearch]);

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    onAddRule({
      title: title.trim(),
      description: description.trim(),
      category,
      severity,
      enabled: true,
    });
    setTitle("");
    setDescription("");
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleAddSop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sopRegulasi.trim() || !sopJudul.trim() || !sopSubstansi.trim()) return;
    const entry: StatuteCorpusEntry = {
      source_id: `SRC-INTERNAL-${Date.now().toString().slice(-5)}`,
      regulasi: sopRegulasi.trim(),
      pasal: sopPasal.trim() || "Ketentuan Internal",
      judul: sopJudul.trim(),
      kategori: "SOP / Regulasi Internal",
      status_berlaku: "Berlaku",
      keterangan_status: "Berlaku sebagai pedoman internal perusahaan/instansi",
      teks_substansi: sopSubstansi.trim(),
      url_resmi: "",
      kata_kunci: [
        ...sopRegulasi.toLowerCase().split(/\s+/),
        ...sopJudul.toLowerCase().split(/\s+/),
      ].filter((w) => w.length > 2),
      isCustom: true,
      createdAt: new Date().toISOString(),
    };
    onAddCustomCorpus(entry);
    setSopRegulasi("");
    setSopPasal("");
    setSopJudul("");
    setSopSubstansi("");
    setSopSaved(true);
    setTimeout(() => setSopSaved(false), 1800);
  };

  const handleIngestLibrary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!libFile || !libTitle.trim()) return;
    setIngestError(null);
    setIngestSuccess(null);
    setIsIngesting(true);

    try {
      const fd = new FormData();
      fd.append("file", libFile);
      fd.append("title", libTitle.trim());
      fd.append("author", libAuthor.trim());
      fd.append("category", libCategory);

      const res = await fetch("/api/ingest-library", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setIngestError(
          data.error || "Gagal memproses berkas pustaka. Silakan coba lagi."
        );
        return;
      }

      if (Array.isArray(data.entries) && data.entries.length > 0) {
        onAddBulkCustomCorpus(data.entries as StatuteCorpusEntry[]);
        setIngestSuccess(
          `${data.entries.length} bagian dari "${libTitle.trim()}" berhasil ditambahkan ke Pustaka Hukum.`
        );
        setLibTitle("");
        setLibAuthor("");
        setLibFile(null);
      }
    } catch {
      setIngestError(
        "Permintaan belum dapat diselesaikan saat ini. Silakan periksa koneksi Anda dan coba kembali."
      );
    } finally {
      setIsIngesting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#18181B]">
            Pustaka &amp; Standar Legal
          </h1>
          <p className="mt-1 text-sm text-[#52525B]">
            Kelola Standar Perusahaan (Corporate Playbook), Pustaka UU
            Terverifikasi &amp; SOP Internal, Bank Klausul Siap Pakai, serta
            Catatan Yurisprudensi LexaNusa.
          </p>
        </div>

        <div className="flex flex-wrap rounded-lg border border-[#DCE4EF] bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab("playbook")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
              activeTab === "playbook"
                ? "bg-[#1D4ED8] text-white"
                : "text-[#475569] hover:text-[#0B2545]"
            }`}
          >
            Standar ({activeCount}/{playbookRules.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("corpus")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
              activeTab === "corpus"
                ? "bg-[#1D4ED8] text-white"
                : "text-[#475569] hover:text-[#0B2545]"
            }`}
          >
            Pustaka UU &amp; SOP ({allCorpus.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("clauses")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
              activeTab === "clauses"
                ? "bg-[#1D4ED8] text-white"
                : "text-[#475569] hover:text-[#0B2545]"
            }`}
          >
            Bank Klausul &amp; Yurisprudensi
          </button>
        </div>
      </div>

      {/* TAB 1: Corporate Playbook */}
      {activeTab === "playbook" && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddRule}
            className="rounded-xl border border-[#E5E5E3] bg-white p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#18181B]">
                Tambah Aturan Perusahaan Baru
              </p>
              <button
                type="button"
                onClick={onResetDefaults}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#71717A] hover:text-[#18181B]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                Kembalikan Standar Awal
              </button>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-12">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Judul aturan (contoh: Termin pembayaran maksimal Net 30)"
                className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none sm:col-span-6"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none sm:col-span-3"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as RiskLevel)}
                className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none sm:col-span-3"
              >
                <option value="Critical">Prioritas: Kritis</option>
                <option value="High">Prioritas: Tinggi</option>
                <option value="Moderate">Prioritas: Sedang</option>
                <option value="Low">Prioritas: Rendah</option>
              </select>
            </div>

            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan ketentuan klausul yang wajib dipenuhi atau dibatasi..."
                className="flex-1 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#1F2937]"
              >
                <Plus className="h-4 w-4" strokeWidth={1.75} />
                {savedNotice ? "Tersimpan" : "Tambah Aturan"}
              </button>
            </div>
          </form>

          <div className="divide-y divide-[#E5E5E3] rounded-xl border border-[#E5E5E3] bg-white">
            {playbookRules.map((rule) => (
              <div
                key={rule.id}
                className={`flex flex-col gap-4 p-5 transition sm:flex-row sm:items-start sm:justify-between ${
                  rule.enabled ? "opacity-100" : "opacity-55"
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-[#18181B]">
                      {rule.title}
                    </h2>
                    <RiskPill level={rule.severity} />
                    <span className="rounded bg-[#F4F4F5] px-2 py-0.5 text-[11px] font-medium text-[#52525B]">
                      {rule.category}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#52525B]">
                    {rule.description}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.enabled}
                    onClick={() => onToggleRule(rule.id)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${
                      rule.enabled ? "bg-[#111827]" : "bg-[#D4D4D8]"
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${
                        rule.enabled ? "translate-x-4.5" : "translate-x-1"
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRule(rule.id)}
                    className="rounded-md p-1.5 text-[#71717A] transition hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                    aria-label={`Hapus ${rule.title}`}
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: Verified Indonesian Statute Corpus + Book/Journal/SOP Upload */}
      {activeTab === "corpus" && (
        <div className="space-y-5">
          {/* Upload PDF/DOCX/TXT Books, Journals & SOPs */}
          <form
            onSubmit={handleIngestLibrary}
            className="space-y-3 rounded-xl border border-[#E5E5E3] bg-white p-5"
          >
            <div>
              <p className="text-xs font-semibold text-[#18181B]">
                Unggah Buku Hukum, Jurnal, atau SOP Internal (.pdf, .docx, .txt — maks 4 MB)
              </p>
              <p className="mt-0.5 text-xs text-[#71717A]">
                Sistem mengambil bagian penting secara otomatis sehingga rujukan
                hukum dapat mencantumkan penulis, judul, dan kutipan sumber
                Anda.
              </p>
            </div>

            {ingestError && (
              <div className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                <AlertCircle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  strokeWidth={1.75}
                />
                <span>{ingestError}</span>
              </div>
            )}

            {ingestSuccess && (
              <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs font-medium text-[#065F46]">
                {ingestSuccess}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={libTitle}
                onChange={(e) => setLibTitle(e.target.value)}
                placeholder="Judul Sumber (mis. Hukum Perjanjian)"
                className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none"
              />
              <input
                type="text"
                value={libAuthor}
                onChange={(e) => setLibAuthor(e.target.value)}
                placeholder="Penulis / Penerbit (mis. Prof. Subekti)"
                className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none"
              />
              <select
                value={libCategory}
                onChange={(e) => setLibCategory(e.target.value)}
                className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none"
              >
                <option value="Buku / Doktrin Ahli">Buku / Doktrin Ahli</option>
                <option value="Jurnal Hukum">Jurnal Hukum</option>
                <option value="Peraturan / SOP Internal">
                  Peraturan / SOP Internal
                </option>
              </select>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <input
                  ref={libFileRef}
                  type="file"
                  accept=".pdf,.docx,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    e.target.value = "";
                    if (f && f.size > 4 * 1024 * 1024) {
                      setIngestError("Ukuran berkas maksimal 4 MB.");
                      return;
                    }
                    setIngestError(null);
                    setLibFile(f);
                  }}
                />
                <button
                  type="button"
                  onClick={() => libFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-xs font-medium text-[#18181B] hover:bg-white"
                >
                  <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {libFile ? libFile.name : "Pilih Berkas (.pdf / .docx / .txt)"}
                </button>
              </div>

              <button
                type="submit"
                disabled={isIngesting || !libFile || !libTitle.trim()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#1F2937] disabled:opacity-50"
              >
                {isIngesting ? (
                  <>
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      strokeWidth={1.75}
                    />
                    Mengekstrak &amp; Mengindeks...
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Indeks ke Pustaka
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Manual Quick Add Custom SOP / Internal Regulation for RAG */}
          <form
            onSubmit={handleAddSop}
            className="rounded-xl border border-[#E5E5E3] bg-white p-5"
          >
            <p className="text-xs font-semibold text-[#18181B]">
              Tambah Dokumen SOP / Regulasi Internal ke Pustaka Hukum
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={sopRegulasi}
                onChange={(e) => setSopRegulasi(e.target.value)}
                placeholder="Nama Dokumen (mis. SOP Pengadaan 2026)"
                className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none"
              />
              <input
                type="text"
                value={sopPasal}
                onChange={(e) => setSopPasal(e.target.value)}
                placeholder="Pasal / Bagian (mis. Bagian 4.2)"
                className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none"
              />
              <input
                type="text"
                required
                value={sopJudul}
                onChange={(e) => setSopJudul(e.target.value)}
                placeholder="Judul Ketentuan"
                className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start">
              <textarea
                rows={2}
                required
                value={sopSubstansi}
                onChange={(e) => setSopSubstansi(e.target.value)}
                placeholder="Tulis isi atau substansi ketentuan internal yang akan dijadikan rujukan oleh sistem..."
                className="flex-1 rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2 text-sm font-medium text-white hover:bg-[#1F2937]"
              >
                <Plus className="h-4 w-4" strokeWidth={1.75} />
                {sopSaved ? "Tersimpan" : "Tambah ke Pustaka"}
              </button>
            </div>
          </form>

          {/* Search & Verified Corpus List */}
          <div className="rounded-xl border border-[#E5E5E3] bg-white">
            <div className="flex flex-col gap-3 border-b border-[#E5E5E3] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <BookOpen
                  className="h-4 w-4 text-[#52525B]"
                  strokeWidth={1.75}
                />
                <h2 className="text-sm font-semibold text-[#18181B]">
                  Pustaka Hukum Terverifikasi ({filteredCorpus.length})
                </h2>
              </div>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]"
                  strokeWidth={1.75}
                />
                <input
                  type="text"
                  value={corpusSearch}
                  onChange={(e) => setCorpusSearch(e.target.value)}
                  placeholder="Cari pasal, UU, atau kata kunci..."
                  className="w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] py-1.5 pl-8 pr-3 text-xs text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none sm:w-64"
                />
              </div>
            </div>

            <div className="divide-y divide-[#E5E5E3]">
              {filteredCorpus.map((entry) => (
                <div
                  key={entry.source_id}
                  className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-[#E5E5E3] bg-[#F8F8F7] px-2 py-0.5 font-mono text-[11px] text-[#52525B]">
                        {entry.source_id}
                      </span>
                      <span className="rounded bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-medium text-[#065F46]">
                        {entry.status_berlaku}
                      </span>
                      <span className="rounded bg-[#F4F4F5] px-2 py-0.5 text-[11px] font-medium text-[#52525B]">
                        {entry.kategori}
                      </span>
                      {entry.isCustom && (
                        <span className="rounded bg-[#F4F4F5] px-2 py-0.5 text-[11px] font-medium text-[#18181B]">
                          Internal
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-[#18181B]">
                      {entry.regulasi} — {entry.pasal}: {entry.judul}
                    </h3>
                    <p className="text-[11px] text-[#71717A]">
                      {entry.keterangan_status}
                    </p>
                    <p className="font-legal-serif text-sm leading-relaxed text-[#52525B]">
                      {entry.teks_substansi}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onInspectCitation({
                          source_id: entry.source_id,
                          regulasi: `${entry.regulasi} (${entry.pasal})`,
                          status_verifikasi: "Terverifikasi Pustaka",
                          kutipan_relevan: entry.teks_substansi,
                          url_resmi: entry.url_resmi || undefined,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5E3] bg-white px-2.5 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#F8F8F7]"
                    >
                      Inspeksi / JDIH
                      <ExternalLink
                        className="h-3 w-3"
                        strokeWidth={1.75}
                      />
                    </button>
                    {entry.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomCorpus(entry.source_id)}
                        className="rounded-md p-1.5 text-[#71717A] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                        aria-label={`Hapus ${entry.judul}`}
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Bank Klausul & Catatan Yurisprudensi */}
      {activeTab === "clauses" && (
        <ClauseBankAndJurisprudence onUseClauseInDraft={onUseClauseInDraft} />
      )}
    </div>
  );
}
