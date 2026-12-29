"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  FileUp,
  Loader2,
  Scale,
  X,
} from "lucide-react";
import type { DocumentIntakeSchema } from "@/lib/document-intake-schemas";
import { LiveLegalProgress } from "@/components/LiveLegalProgress";

interface PreFlightIntakeModalProps {
  schema: DocumentIntakeSchema;
  initialValues: Record<string, string>;
  onClose: () => void;
  onSkipToBlank: () => void;
  onSubmitFacts: (values: Record<string, string>) => void;
}

export function PreFlightIntakeModal({
  schema,
  initialValues,
  onClose,
  onSkipToBlank,
  onSubmitFacts,
}: PreFlightIntakeModalProps) {
  const [values, setValues] = useState<Record<string, string>>(initialValues);
  const [extracting, setExtracting] = useState(false);
  const [extractNotice, setExtractNotice] = useState<string | null>(null);
  const [extractError, setExtractError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const mandatoryFields = useMemo(
    () => schema.fields.filter((f) => f.required),
    [schema.fields]
  );

  const filledMandatory = useMemo(
    () =>
      mandatoryFields.filter((f) => (values[f.key] || "").trim().length > 0)
        .length,
    [mandatoryFields, values]
  );

  const handleFieldChange = (key: string, val: string) => {
    setValues((prev) => ({ ...prev, [key]: val }));
  };

  const handleSourceFileUpload = async (
    ev: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = ev.target.files?.[0];
    ev.target.value = "";
    if (!file) return;

    setExtracting(true);
    setExtractError(null);
    setExtractNotice(null);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("schemaId", schema.id);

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
        setExtractError(
          data?.error ||
            "Gagal mengekstrak data dari berkas sumber. Silakan isi manual atau coba berkas lain."
        );
        return;
      }

      if (data?.fields && Object.keys(data.fields).length > 0) {
        setValues((prev) => {
          const next = { ...prev };
          for (const [k, v] of Object.entries(data.fields!)) {
            if (v && v.trim()) {
              next[k] = v.trim();
            }
          }
          return next;
        });
        setExtractNotice(
          `Berhasil mengisi ${data.extractedCount ?? Object.keys(data.fields).length} kolom otomatis dari "${file.name}". Periksa kembali sebelum menyusun berkas.`
        );
      } else {
        setExtractNotice(
          `Berkas "${file.name}" terbaca, namun belum ada kolom wajib yang cocok secara langsung. Silakan lengkapi secara manual.`
        );
      }
    } catch {
      setExtractError(
        "Koneksi terputus saat membaca berkas sumber. Silakan coba kembali."
      );
    } finally {
      setExtracting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B2545]/55 p-0 backdrop-blur-xs sm:items-center sm:p-5">
      <div className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-[#DCE4EF] bg-white shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#DCE4EF] bg-[#F8FAFC] px-5 py-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#1D4ED8]">
                <Scale className="h-3 w-3" strokeWidth={1.75} />
                Standar Kelengkapan: {schema.title}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  filledMandatory === mandatoryFields.length
                    ? "bg-[#ECFDF5] text-[#047857]"
                    : "bg-[#FFFBEB] text-[#B45309]"
                }`}
              >
                {filledMandatory} dari {mandatoryFields.length} data wajib terisi
              </span>
            </div>
            <h2 className="text-base font-bold text-[#0B2545]">
              Lengkapi Data Wajib Berkas Sebelum Disusun
            </h2>
            <p className="text-xs text-[#475569]">
              {schema.familyLabel} — Data faktual ini mencegah kolom kosong dan
              memastikan dokumen siap cetak tanpa karangan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#0B2545]"
            aria-label="Tutup modal kelengkapan data"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* 1-Click Source Document Auto-Fill Dropzone */}
          <div className="rounded-xl border border-dashed border-[#93C5FD] bg-[#EFF6FF]/50 p-3.5">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1D4ED8] text-white">
                  {extracting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileUp className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </span>
                <div>
                  <p className="text-xs font-bold text-[#0B2545]">
                    Unggah Berkas Sumber (Auto-Isi Otomatis)
                  </p>
                  <p className="text-[11px] leading-snug text-[#475569]">
                    {schema.sourceDocHint}
                  </p>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,.jpg,.jpeg,.png,.webp"
                onChange={handleSourceFileUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={extracting}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0B2545] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                {extracting ? "Membaca Berkas..." : "Pilih PDF / Word / Foto"}
              </button>
            </div>

            {extracting && (
              <div className="mt-3">
                <LiveLegalProgress
                  active={extracting}
                  variant="compact"
                  title="Sedang Membaca & Mengekstrak Isi Foto / PDF Berkas..."
                  stages={[
                    "Membaca isi berkas sumber secara aman",
                    "Mengekstrak nama pihak, nomor & pokok perkara",
                    "Mengisi kolom data wajib otomatis",
                  ]}
                />
              </div>
            )}

            {extractNotice && (
              <p className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-[#ECFDF5] px-2.5 py-1.5 text-[11px] font-semibold text-[#047857]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                {extractNotice}
              </p>
            )}
            {extractError && (
              <p className="mt-2.5 rounded-lg bg-[#FEF2F2] px-2.5 py-1.5 text-[11px] font-medium text-[#991B1B]">
                {extractError}
              </p>
            )}
          </div>

          {/* Mandatory & Key Fields Compact Grid */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {schema.fields.map((field) => {
              const isWide = Boolean(field.multiline);
              const val = values[field.key] ?? "";
              return (
                <div
                  key={field.key}
                  className={isWide ? "sm:col-span-2" : undefined}
                >
                  <label className="mb-1 flex items-center justify-between text-xs font-semibold text-[#0B2545]">
                    <span>
                      {field.label}
                      {field.required && (
                        <span className="ml-1 text-[#BE123C]">*</span>
                      )}
                    </span>
                    {!field.required && (
                      <span className="text-[10px] font-normal text-[#64748B]">
                        Opsional
                      </span>
                    )}
                  </label>

                  {field.options ? (
                    <select
                      value={val}
                      onChange={(e) =>
                        handleFieldChange(field.key, e.target.value)
                      }
                      className="w-full rounded-lg border border-[#DCE4EF] bg-white px-3 py-2 text-xs text-[#0B2545] outline-none focus:border-[#1D4ED8]"
                    >
                      <option value="">-- Pilih --</option>
                      {field.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : field.multiline ? (
                    <textarea
                      rows={2}
                      value={val}
                      onChange={(e) =>
                        handleFieldChange(field.key, e.target.value)
                      }
                      placeholder={field.placeholder}
                      className="w-full rounded-lg border border-[#DCE4EF] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0B2545] outline-none focus:border-[#1D4ED8] focus:bg-white"
                    />
                  ) : (
                    <input
                      type="text"
                      value={val}
                      onChange={(e) =>
                        handleFieldChange(field.key, e.target.value)
                      }
                      placeholder={field.placeholder}
                      className="w-full rounded-lg border border-[#DCE4EF] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0B2545] outline-none focus:border-[#1D4ED8] focus:bg-white"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#DCE4EF] bg-[#F8FAFC] px-5 py-3.5">
          <button
            type="button"
            onClick={onSkipToBlank}
            className="text-xs font-medium text-[#64748B] underline-offset-2 hover:text-[#0B2545] hover:underline"
          >
            Lewati &amp; Buat Kerangka Kosong
          </button>

          <button
            type="button"
            onClick={() => onSubmitFacts(values)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1E40AF]"
          >
            <FileCheck2 className="h-4 w-4" strokeWidth={1.75} />
            Susun Berkas Final Siap Cetak
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
        </div>
      </div>
    </div>
  );
}
