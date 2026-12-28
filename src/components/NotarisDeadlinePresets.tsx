"use client";

import React, { useState } from "react";
import { Calendar, CalendarPlus, Check, Clock } from "lucide-react";
import type { LegalDeadlineItem } from "@/types/legal";

function nextMonthDayIso(dayOfMonth: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() + 1, dayOfMonth);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, "0");
  const d = String(target.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addCalendarDaysIso(baseDateIso: string, days: number): string {
  const d = new Date(baseDateIso ? `${baseDateIso}T00:00:00` : Date.now());
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function addWorkingDaysIso(baseDateIso: string, workingDays: number): string {
  const d = new Date(baseDateIso ? `${baseDateIso}T00:00:00` : Date.now());
  let added = 0;
  while (added < workingDays) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay();
    if (day !== 0 && day !== 6) added++;
  }
  return d.toISOString().slice(0, 10);
}

interface NotarisDeadlinePresetsProps {
  onAddDeadline: (item: Omit<LegalDeadlineItem, "id" | "createdAt">) => void;
}

export function NotarisDeadlinePresets({
  onAddDeadline,
}: NotarisDeadlinePresetsProps) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [aktaDate, setAktaDate] = useState(todayIso);
  const [coverNoteDate, setCoverNoteDate] = useState(
    addCalendarDaysIso(todayIso, 30)
  );
  const [coverNoteLabel, setCoverNoteLabel] = useState("");
  const [addedKey, setAddedKey] = useState<string | null>(null);

  const triggerAdd = (
    key: string,
    item: Omit<LegalDeadlineItem, "id" | "createdAt">
  ) => {
    onAddDeadline(item);
    setAddedKey(key);
    setTimeout(() => setAddedKey(null), 2200);
  };

  const presets = [
    {
      key: "lapor-wasiat-5",
      title: "Laporan Daftar Wasiat Bulanan ke AHU (Maks. Tgl 5)",
      dueDate: nextMonthDayIso(5),
      reminderDaysBefore: 3,
      basis: "Pasal 16 ayat (1) huruf j UUJN",
      notes: "Kirim laporan akta wasiat atau laporan nihil ke Daftar Pusat Wasiat Kemenkum AHU paling lambat tanggal 5.",
    },
    {
      key: "lapor-ppat-10",
      title: "Laporan Bulanan Akta PPAT ke Kantor Pertanahan (Maks. Tgl 10)",
      dueDate: nextMonthDayIso(10),
      reminderDaysBefore: 3,
      basis: "PP No. 24 Tahun 2016 tentang Perubahan Peraturan Jabatan PPAT",
      notes: "Sampaikan laporan bulanan daftar akta PPAT ke Kantor Pertanahan (BPN) setempat paling lambat tanggal 10.",
    },
    {
      key: "lapor-mpd-15",
      title: "Laporan Bulanan Akta Notaris ke MPD (Maks. Tgl 15)",
      dueDate: nextMonthDayIso(15),
      reminderDaysBefore: 4,
      basis: "Pasal 61 ayat (1) UUJN",
      notes: "Kirim salinan daftar akta & daftar protes bulan sebelumnya yang telah disahkan ke Majelis Pengawas Daerah paling lambat tanggal 15.",
    },
    {
      key: "daftar-ppat-7hk",
      title: "Pendaftaran Akta PPAT / APHT ke BPN (7 Hari Kerja)",
      dueDate: addWorkingDaysIso(aktaDate, 7),
      reminderDaysBefore: 2,
      basis: "Pasal 13 ayat (2) UU No. 4/1996 (UUHT) & Ketentuan PPAT",
      notes: `Dihitung 7 hari kerja sejak tanggal penandatanganan akta (${aktaDate}).`,
    },
    {
      key: "skmht-1bln",
      title: "Batas Tindak Lanjut SKMHT -> APHT (1 Bulan — Tanah Terdaftar)",
      dueDate: addCalendarDaysIso(aktaDate, 30),
      reminderDaysBefore: 7,
      basis: "Pasal 15 ayat (3) UU No. 4/1996 tentang Hak Tanggungan",
      notes: `SKMHT untuk tanah terdaftar wajib diikuti pembuatan APHT dalam 1 bulan sejak ${aktaDate}.`,
    },
    {
      key: "skmht-3bln",
      title: "Batas Tindak Lanjut SKMHT -> APHT (3 Bulan — Belum Terdaftar)",
      dueDate: addCalendarDaysIso(aktaDate, 90),
      reminderDaysBefore: 14,
      basis: "Pasal 15 ayat (4) UU No. 4/1996 tentang Hak Tanggungan",
      notes: `SKMHT untuk hak atas tanah yang belum terdaftar wajib diikuti APHT dalam 3 bulan sejak ${aktaDate}.`,
    },
    {
      key: "pt-perubahan-30",
      title: "Pengajuan Persetujuan / Pemberitahuan Perubahan AD PT (30 Hari)",
      dueDate: addCalendarDaysIso(aktaDate, 30),
      reminderDaysBefore: 7,
      basis: "Pasal 21 ayat (7) UU No. 40/2007 tentang Perseroan Terbatas",
      notes: `Permohonan persetujuan/pemberitahuan perubahan AD ke Kemenkum AHU paling lambat 30 hari sejak tanggal akta (${aktaDate}).`,
    },
    {
      key: "pt-pendirian-60",
      title: "Batas Pengajuan Pengesahan Pendirian PT di AHU (60 Hari)",
      dueDate: addCalendarDaysIso(aktaDate, 60),
      reminderDaysBefore: 10,
      basis: "Pasal 10 ayat (1) UU No. 40/2007 tentang Perseroan Terbatas",
      notes: `Pengajuan pengesahan badan hukum PT melalui SABH paling lambat 60 hari sejak tanggal akta pendirian (${aktaDate}).`,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#DCE4EF] bg-white p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFF1F2] text-[#BE123C] ring-1 ring-[#FECDD3]">
            <Clock className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#0B2545]">
              Preset Tenggat Wajib Notaris &amp; PPAT (1-Klik ke Kalender)
            </h2>
            <p className="mt-1 text-xs text-[#475569]">
              Tambahkan otomatis jadwal pelaporan wajib bulanan (Wasiat tgl 5, PPAT tgl
              10, MPD tgl 15), batas 7 hari kerja BPN, SKMHT 1/3 bulan, AHU PT 30/60
              hari, dan target Cover Note Bank ke Kalender Tenggat.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2">
          <Calendar className="h-4 w-4 text-[#1D4ED8]" strokeWidth={1.75} />
          <label className="text-xs font-medium text-[#0B2545]">
            Tanggal Penandatanganan Akta:
          </label>
          <input
            type="date"
            value={aktaDate}
            onChange={(e) => setAktaDate(e.target.value)}
            className="rounded border border-[#DCE4EF] bg-white px-2 py-1 text-xs text-[#0B2545]"
          />
        </div>
      </div>

      {/* Preset Cards Grid */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {presets.map((p) => (
          <div
            key={p.key}
            className="flex flex-col justify-between rounded-xl border border-[#DCE4EF] bg-white p-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
                  Jatuh Tempo: {p.dueDate}
                </span>
                <span className="text-[11px] text-[#64748B]">
                  Pengingat H-{p.reminderDaysBefore}
                </span>
              </div>
              <h3 className="mt-2.5 text-sm font-semibold text-[#0B2545]">
                {p.title}
              </h3>
              <p className="mt-1 text-[11px] font-medium text-[#047857]">
                {p.basis}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                {p.notes}
              </p>
            </div>
            <div className="mt-3 border-t border-[#DCE4EF] pt-3">
              <button
                type="button"
                onClick={() =>
                  triggerAdd(p.key, {
                    title: p.title,
                    category: "Kepatuhan Regulasi",
                    institution: "notaris_ppat",
                    dueDate: p.dueDate,
                    reminderDaysBefore: p.reminderDaysBefore,
                    notes: `${p.basis}. ${p.notes}`,
                    completed: false,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2545] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                {addedKey === p.key ? (
                  <>
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                    Ditambahkan ke Kalender
                  </>
                ) : (
                  <>
                    <CalendarPlus className="h-3.5 w-3.5" strokeWidth={1.8} />
                    Tambah ke Kalender Tenggat
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Custom Cover Note Target */}
      <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-4">
        <p className="text-xs font-semibold text-[#0B2545]">
          Tambahkan Tenggat Cover Note Bank (Tanggal Kustom)
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={coverNoteLabel}
            onChange={(e) => setCoverNoteLabel(e.target.value)}
            placeholder="Contoh: Cover Note Bank BCA — Balik Nama & HT-el Debitur PT Maju"
            className="min-w-[240px] flex-1 rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-xs text-[#0B2545]"
          />
          <input
            type="date"
            value={coverNoteDate}
            onChange={(e) => setCoverNoteDate(e.target.value)}
            className="rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-xs text-[#0B2545]"
          />
          <button
            type="button"
            onClick={() => {
              if (!coverNoteLabel.trim()) return;
              triggerAdd("cover-note-custom", {
                title: `Cover Note: ${coverNoteLabel.trim()}`,
                category: "Kepatuhan Regulasi",
                institution: "notaris_ppat",
                dueDate: coverNoteDate,
                reminderDaysBefore: 5,
                notes: "Pantau penyelesaian berkas BPN/AHU sesuai janji penyelesaian pada Cover Note Bank.",
                completed: false,
              });
              setCoverNoteLabel("");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
          >
            {addedKey === "cover-note-custom" ? (
              <>
                <Check className="h-3.5 w-3.5" strokeWidth={2} />
                Tersimpan
              </>
            ) : (
              <>
                <CalendarPlus className="h-3.5 w-3.5" strokeWidth={1.8} />
                Simpan Tenggat Cover Note
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
