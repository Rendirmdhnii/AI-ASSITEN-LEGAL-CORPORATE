"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CalendarPlus,
  Download,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { CitationPill } from "@/components/CitationInspectorDrawer";
import { DocumentPaperPreview } from "@/components/DocumentPaperPreview";
import { RiskPill } from "@/components/LegalBadges";
import { PiiAnonymizerBar } from "@/components/PiiAnonymizerBar";
import { anonymizeIndonesianPii } from "@/lib/anonymizer";
import { auditResultToDocumentAST } from "@/lib/document-normalizer";
import { exportLegalDocx } from "@/lib/export-docx";
import { exportLegalPdf } from "@/lib/export-pdf";
import type { DocumentStylePreset } from "@/types/document-ast";
import type {
  ActionPlanStatus,
  LegalAuditSession,
  LegalDeadlineItem,
  StatuteCorpusEntry,
  VerifiedCitation,
} from "@/types/legal";

interface LegalAuditStudioProps {
  activeAudit: LegalAuditSession | null;
  customCorpus: StatuteCorpusEntry[];
  onAuditCreated: (session: LegalAuditSession) => void;
  onUpdateActionStatus: (
    auditId: string,
    actionId: string,
    status: ActionPlanStatus
  ) => void;
  onPushDeadlinesToCalendar: (
    items: Omit<LegalDeadlineItem, "id" | "createdAt">[]
  ) => void;
  onInspectCitation: (citation: VerifiedCitation) => void;
}

const AUDIT_SCOPES = [
  "Akta & Korporasi",
  "Perizinan OSS/Sektoral",
  "Kontrak Material",
  "Ketenagakerjaan",
  "Aset & HKI",
  "Pajak & Perkara",
];

const DEMO_AUDIT_TEXT = `1. Akta Perubahan Susunan Pemegang Saham No. 32 tanggal 8 Februari 2025 belum memperoleh surat penerimaan pemberitahuan dari Kemenkum (SABH), dan masa jabatan Direksi telah berakhir Desember 2024 tanpa pengangkatan kembali melalui RUPS.
2. Perusahaan mengoperasikan fasilitas produksi bahan kimia (Risiko Tinggi) hanya dengan NIB KBLI Perdagangan Besar tanpa Sertifikat Standar terverifikasi, tanpa UKL-UPL/AMDAL, dan tanpa SLF bangunan pabrik.
3. Direktur Utama menjaminkan pabrik senilai Rp 58 miliar (61% dari total kekayaan bersih) untuk kredit bank tanpa persetujuan RUPS sebagaimana disyaratkan Pasal 102 UU PT.
4. Sebanyak 28 karyawan operasional dipekerjakan dengan PKWT selama 6 tahun berturut-turut tanpa pembayaran uang kompensasi PKWT dan belum terdaftar penuh di BPJS Ketenagakerjaan.
5. Belum ada kebijakan pelindungan data pribadi (UU PDP No. 27/2022 & PP No. 33/2026) untuk 15.000 data pelanggan di portal ERP.`;

export function LegalAuditStudio({
  activeAudit,
  customCorpus,
  onAuditCreated,
  onUpdateActionStatus,
  onPushDeadlinesToCalendar,
  onInspectCitation,
}: LegalAuditStudioProps) {
  const [namaEntitas, setNamaEntitas] = useState("");
  const [periodeAudit, setPeriodeAudit] = useState("Tahun Buku 2025–2026");
  const [selectedScopes, setSelectedScopes] = useState<string[]>([
    "Akta & Korporasi",
    "Perizinan OSS/Sektoral",
    "Kontrak Material",
    "Ketenagakerjaan",
  ]);
  const [catatanTemuan, setCatatanTemuan] = useState("");

  const [piiEnabled, setPiiEnabled] = useState(true);
  const [customPiiTerms, setCustomPiiTerms] = useState("");

  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorRetryable, setErrorRetryable] = useState(false);
  const [lastArgs, setLastArgs] = useState<{
    entitas: string;
    periode: string;
    scopes: string[];
    temuan: string;
  } | null>(null);
  const [calendarPushed, setCalendarPushed] = useState(false);

  const toggleScope = (scope: string) => {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]
    );
  };

  const runAudit = async (
    entitas: string,
    periode: string,
    scopes: string[],
    temuan: string
  ) => {
    setLastArgs({ entitas, periode, scopes, temuan });
    setErrorMessage(null);
    setErrorRetryable(false);
    setIsGenerating(true);

    const terms = customPiiTerms
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const safeTemuan = piiEnabled
      ? anonymizeIndonesianPii(temuan, terms).maskedText
      : temuan;

    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          namaEntitas: entitas,
          periodeAudit: periode,
          ruangLingkup: scopes,
          catatanTemuan: safeTemuan,
          customCorpus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(
          data.error || "Gagal menyusun Laporan Hasil Audit Hukum."
        );
        setErrorRetryable(data.retryable !== false);
        return;
      }

      const session: LegalAuditSession = {
        id: `LAUD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: data.createdAt || new Date().toISOString(),
        audit: data.audit,
      };
      onAuditCreated(session);
      setCalendarPushed(false);
    } catch {
      setErrorMessage(
        "Permintaan belum dapat diselesaikan saat ini. Silakan periksa koneksi Anda dan coba kembali."
      );
      setErrorRetryable(true);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaEntitas.trim() || !catatanTemuan.trim()) return;
    await runAudit(
      namaEntitas.trim(),
      periodeAudit.trim(),
      selectedScopes,
      catatanTemuan.trim()
    );
  };

  const handleDemo = async () => {
    setNamaEntitas("PT Maju Nusantara Industri");
    setPeriodeAudit("Cut-off 31 Maret 2026");
    setSelectedScopes(AUDIT_SCOPES);
    setCatatanTemuan(DEMO_AUDIT_TEXT);
    await runAudit(
      "PT Maju Nusantara Industri",
      "Cut-off 31 Maret 2026",
      AUDIT_SCOPES,
      DEMO_AUDIT_TEXT
    );
  };

  const handlePushToCalendar = () => {
    if (!activeAudit) return;
    const mapped: Omit<LegalDeadlineItem, "id" | "createdAt">[] =
      activeAudit.audit.rencana_tindak_lanjut.map((row) => ({
        title: `[Audit ${activeAudit.audit.nama_entitas}] ${row.temuan}`,
        category: "Kepatuhan Regulasi",
        institution: "audit",
        dueDate: /^\d{4}-\d{2}-\d{2}$/.test(row.target_tenggat)
          ? row.target_tenggat
          : new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        reminderDaysBefore: 7,
        notes: `${row.langkah_perbaikan} (PIC: ${row.penanggung_jawab})`,
        completed: row.status === "Selesai",
      }));
    onPushDeadlinesToCalendar(mapped);
    setCalendarPushed(true);
  };

  const [auditStylePreset, setAuditStylePreset] =
    useState<DocumentStylePreset>("korporat_modern");
  const [showPrintA4, setShowPrintA4] = useState(false);
  const [exportingFmt, setExportingFmt] = useState<"pdf" | "docx" | null>(null);
  const [exportNotice, setExportNotice] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const handleExportAudit = async (fmt: "pdf" | "docx") => {
    if (!activeAudit || exportingFmt) return;
    setExportingFmt(fmt);
    setExportNotice(null);
    try {
      const ast = auditResultToDocumentAST(activeAudit.audit, auditStylePreset);
      if (fmt === "pdf") {
        await exportLegalPdf(ast, `LHA_${activeAudit.audit.nama_entitas}`);
        setExportNotice({ type: "success", text: "Berkas LHA (.pdf) siap diunduh." });
      } else {
        await exportLegalDocx(ast, `LHA_${activeAudit.audit.nama_entitas}`);
        setExportNotice({ type: "success", text: "Berkas LHA (.docx) siap diunduh." });
      }
    } catch (err) {
      console.error("[LexaNusa Audit Export]", err);
      setExportNotice({
        type: "error",
        text: "Berkas LHA belum dapat diunduh. Silakan coba kembali atau gunakan Pratinjau Cetak A4.",
      });
    } finally {
      setExportingFmt(null);
    }
  };

  return (
    <div className="space-y-6">
      <PiiAnonymizerBar
        enabled={piiEnabled}
        onToggle={setPiiEnabled}
        customTermsRaw={customPiiTerms}
        onChangeCustomTerms={setCustomPiiTerms}
        sampleTextForPreview={catatanTemuan}
      />

      {errorMessage && (
        <div className="flex flex-col gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-xs text-[#991B1B] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{errorMessage}</span>
          </div>
          {errorRetryable && lastArgs && (
            <button
              type="button"
              onClick={() =>
                runAudit(
                  lastArgs.entitas,
                  lastArgs.periode,
                  lastArgs.scopes,
                  lastArgs.temuan
                )
              }
              disabled={isGenerating}
              className="shrink-0 self-start rounded-md bg-[#991B1B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#7F1D1D] disabled:opacity-50 sm:self-auto"
            >
              Coba Lagi
            </button>
          )}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-[#E5E5E3] bg-white p-6 xl:col-span-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#18181B]">
              Parameter Audit Hukum (LHA)
            </h2>
            <button
              type="button"
              onClick={handleDemo}
              disabled={isGenerating}
              className="rounded-md border border-[#E5E5E3] bg-[#F8F8F7] px-2.5 py-1 text-[11px] font-medium text-[#18181B] hover:bg-white disabled:opacity-50"
            >
              Muat Contoh Audit PT Maju Nusantara
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#18181B]">
              Nama Entitas yang Diaudit
            </label>
            <input
              type="text"
              required
              value={namaEntitas}
              onChange={(e) => setNamaEntitas(e.target.value)}
              placeholder="Contoh: PT Maju Nusantara Industri"
              className="mt-1.5 w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#18181B]">
              Periode / Cut-off Audit
            </label>
            <input
              type="text"
              value={periodeAudit}
              onChange={(e) => setPeriodeAudit(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-sm text-[#18181B] focus:border-[#111827] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#18181B]">
              Ruang Lingkup Objek Audit
            </label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {AUDIT_SCOPES.map((scope) => {
                const active = selectedScopes.includes(scope);
                return (
                  <button
                    key={scope}
                    type="button"
                    onClick={() => toggleScope(scope)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? "border-[#111827] bg-[#111827] text-white"
                        : "border-[#E5E5E3] bg-[#F8F8F7] text-[#52525B]"
                    }`}
                  >
                    {scope}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#18181B]">
              Temuan Awal / Ringkasan Dokumen Entitas
            </label>
            <textarea
              rows={7}
              required
              value={catatanTemuan}
              onChange={(e) => setCatatanTemuan(e.target.value)}
              placeholder="Tempel ringkasan hasil pemeriksaan akta, izin OSS, kontrak material, ketenagakerjaan, atau perkara aktif..."
              className="mt-1.5 w-full rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-3 text-sm leading-relaxed text-[#18181B] placeholder:text-[#71717A] focus:border-[#111827] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isGenerating}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1F2937] disabled:opacity-50"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                Menyusun Laporan Hasil Audit...
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
                Susun LHA &amp; Management Letter
              </>
            )}
          </button>
        </form>

        {/* Output LHA */}
        <div className="xl:col-span-7">
          {isGenerating ? (
            <div className="flex min-h-[520px] flex-col items-center justify-center rounded-xl border border-[#E5E5E3] bg-white p-10 text-center">
              <Loader2
                className="h-6 w-6 animate-spin text-[#111827]"
                strokeWidth={1.75}
              />
              <p className="mt-3 text-sm font-semibold text-[#18181B]">
                Menyusun Laporan Hasil Audit Hukum (LHA)...
              </p>
            </div>
          ) : activeAudit ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handlePushToCalendar}
                  disabled={calendarPushed}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1.5 text-xs font-medium text-[#065F46] hover:bg-[#D1FAE5] disabled:opacity-70"
                >
                  <CalendarPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {calendarPushed
                    ? "Tenggat Terkirim ke Kalender"
                    : "Kirim Tenggat ke Kalender"}
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPrintA4((p) => !p)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:border-[#111827]"
                  >
                    {showPrintA4 ? "Tampilan Interaktif" : "Pratinjau Cetak A4"}
                  </button>
                  <button
                    type="button"
                    disabled={exportingFmt !== null}
                    onClick={() => handleExportAudit("pdf")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-white px-3 py-1.5 text-xs font-medium text-[#0B2545] hover:border-[#1D4ED8] disabled:opacity-50"
                  >
                    {exportingFmt === "pdf" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                    ) : (
                      <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                    {exportingFmt === "pdf" ? "Menyiapkan PDF..." : "Unduh LHA (.pdf)"}
                  </button>
                  <button
                    type="button"
                    disabled={exportingFmt !== null}
                    onClick={() => handleExportAudit("docx")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50"
                  >
                    {exportingFmt === "docx" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                    ) : (
                      <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                    {exportingFmt === "docx" ? "Menyiapkan Word..." : "Unduh LHA (.docx)"}
                  </button>
                </div>
              </div>

              {exportNotice && (
                <div
                  role={exportNotice.type === "error" ? "alert" : "status"}
                  className={`rounded-lg border px-4 py-2 text-xs ${
                    exportNotice.type === "error"
                      ? "border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]"
                      : "border-[#A7F3D0] bg-[#ECFDF5] font-medium text-[#047857]"
                  }`}
                >
                  {exportNotice.text}
                </div>
              )}

              {showPrintA4 ? (
                <DocumentPaperPreview
                  ast={auditResultToDocumentAST(
                    activeAudit.audit,
                    auditStylePreset
                  )}
                  onChangeAst={(next) => setAuditStylePreset(next.stylePreset)}
                  allowManualEdit={false}
                />
              ) : (
              <article className="space-y-7 rounded-xl border border-[#E5E5E3] bg-white p-6 sm:p-8">
                <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#111827] pb-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-[#71717A]">
                      Laporan Hasil Audit Hukum (LHA)
                    </p>
                    <h2 className="mt-1 text-lg font-semibold text-[#18181B]">
                      {activeAudit.audit.nama_entitas}
                    </h2>
                    <p className="text-xs text-[#52525B]">
                      Periode: {activeAudit.audit.periode_audit}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2 text-right">
                    <p className="text-[10px] font-semibold uppercase text-[#71717A]">
                      Skor Kepatuhan
                    </p>
                    <p className="text-lg font-bold text-[#18181B]">
                      {activeAudit.audit.skor_kepatuhan}/100
                    </p>
                  </div>
                </header>

                <section className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                    1. Ringkasan Eksekutif
                  </h3>
                  <p className="font-legal-serif text-[15px] leading-relaxed text-[#18181B]">
                    {activeAudit.audit.ringkasan_eksekutif}
                  </p>
                </section>

                <section className="space-y-3 border-t border-[#E5E5E3] pt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                    2. Daftar Temuan &amp; Tingkat Risiko (
                    {activeAudit.audit.daftar_temuan.length})
                  </h3>
                  <div className="space-y-3">
                    {activeAudit.audit.daftar_temuan.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#52525B]">
                            {t.objek_pemeriksaan}
                          </span>
                          <RiskPill level={t.tingkat_risiko} />
                        </div>
                        <p className="mt-1 text-sm font-semibold text-[#18181B]">
                          {t.judul_temuan}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">
                          <strong className="text-[#18181B]">Kondisi:</strong>{" "}
                          {t.kondisi}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                          <strong className="text-[#18181B]">Kriteria:</strong>{" "}
                          {t.kriteria_hukum}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                          <strong className="text-[#18181B]">Dampak:</strong>{" "}
                          {t.dampak}
                        </p>
                        {t.sitasi && t.sitasi.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {t.sitasi.map((c, idx) => (
                              <CitationPill
                                key={`${c.source_id ?? c.regulasi}-${idx}`}
                                citation={c}
                                onClick={onInspectCitation}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>

                {/* Interactive Action Plan Table */}
                <section className="space-y-3 border-t border-[#E5E5E3] pt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                    3. Rencana Tindak Lanjut
                  </h3>
                  <div className="overflow-x-auto rounded-lg border border-[#E5E5E3]">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E5E5E3] bg-[#F8F8F7] font-semibold text-[#52525B]">
                          <th className="px-3 py-2.5">Temuan &amp; Langkah Perbaikan</th>
                          <th className="px-3 py-2.5">PIC</th>
                          <th className="px-3 py-2.5">Target</th>
                          <th className="px-3 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E5E3]">
                        {activeAudit.audit.rencana_tindak_lanjut.map((row) => (
                          <tr key={row.id}>
                            <td className="px-3 py-2.5">
                              <p className="font-medium text-[#18181B]">
                                {row.temuan}
                              </p>
                              <p className="mt-0.5 text-[#52525B]">
                                {row.langkah_perbaikan}
                              </p>
                            </td>
                            <td className="px-3 py-2.5 text-[#18181B]">
                              {row.penanggung_jawab}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5 text-[#52525B]">
                              {row.target_tenggat}
                            </td>
                            <td className="px-3 py-2.5">
                              <select
                                value={row.status}
                                onChange={(e) =>
                                  onUpdateActionStatus(
                                    activeAudit.id,
                                    row.id,
                                    e.target.value as ActionPlanStatus
                                  )
                                }
                                className="rounded border border-[#E5E5E3] bg-white px-2 py-1 text-[11px] font-medium text-[#18181B]"
                              >
                                <option value="Belum Dimulai">
                                  Belum Dimulai
                                </option>
                                <option value="Proses">Proses</option>
                                <option value="Selesai">Selesai</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Management Letter */}
                <section className="space-y-2 border-t border-[#E5E5E3] pt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                    4. Draf Management Letter untuk Direksi
                  </h3>
                  <div className="font-legal-serif whitespace-pre-wrap rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-5 text-[14.5px] leading-[1.8] text-[#18181B]">
                    {activeAudit.audit.draf_management_letter}
                  </div>
                </section>
              </article>
              )}
            </div>
          ) : (
            <div className="flex min-h-[520px] flex-col items-center justify-center rounded-xl border border-[#E5E5E3] bg-white p-10 text-center">
              <ShieldCheck
                className="h-9 w-9 text-[#D4D4D0]"
                strokeWidth={1.5}
              />
              <p className="mt-3 text-sm font-semibold text-[#18181B]">
                Laporan Hasil Audit Hukum (LHA)
              </p>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-[#71717A]">
                Lengkapi data entitas dan temuan awal di sebelah kiri atau klik{" "}
                <strong className="text-[#18181B]">
                  Muat Contoh Audit PT Maju Nusantara
                </strong>{" "}
                untuk menyusun LHA, Rencana Tindak Lanjut, dan Management Letter.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
