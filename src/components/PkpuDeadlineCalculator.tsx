"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  Check,
  Download,
  Info,
  Scale,
} from "lucide-react";
import { exportDeadlinesIcs } from "@/lib/exporters";
import type { LegalDeadlineItem } from "@/types/legal";

type CaseMode = "pkpu" | "kepailitan";

interface MilestoneRow {
  id: string;
  title: string;
  basis: string;
  daysOffset: number;
  dueDate: string;
  note: string;
  critical?: boolean;
}

function addDays(baseIso: string, days: number, workingDaysOnly: boolean): string {
  const parts = baseIso.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return new Date().toISOString().slice(0, 10);
  }
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  if (!workingDaysOnly) {
    date.setDate(date.getDate() + days);
  } else {
    let added = 0;
    const step = days >= 0 ? 1 : -1;
    const target = Math.abs(days);
    while (added < target) {
      date.setDate(date.getDate() + step);
      const day = date.getDay();
      if (day !== 0 && day !== 6) {
        added += 1;
      }
    }
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDateId(iso: string): string {
  try {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

interface PkpuDeadlineCalculatorProps {
  onPushDeadlinesToCalendar: (
    items: Omit<LegalDeadlineItem, "id" | "createdAt">[]
  ) => void;
}

export function PkpuDeadlineCalculator({
  onPushDeadlinesToCalendar,
}: PkpuDeadlineCalculatorProps) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [caseMode, setCaseMode] = useState<CaseMode>("pkpu");
  const [caseName, setCaseName] = useState("PT Debitor Contoh");
  const [rulingDate, setRulingDate] = useState(todayIso);
  const [useWorkingDaysForAdmin, setUseWorkingDaysForAdmin] = useState(false);

  // PKPU editable parameters
  const [pkpuSementaraDays, setPkpuSementaraDays] = useState(45);
  const [pkpuTagihanDays, setPkpuTagihanDays] = useState(14);
  const [pkpuPencocokanDays, setPkpuPencocokanDays] = useState(28);
  const [pkpuPerpanjanganDays, setPkpuPerpanjanganDays] = useState(90);
  const [pkpuVotingDays, setPkpuVotingDays] = useState(120);

  // Kepailitan editable parameters
  const [pailitPengumumanDays, setPailitPengumumanDays] = useState(5);
  const [pailitRapatPertamaDays, setPailitRapatPertamaDays] = useState(30);
  const [pailitBatasTagihanDays, setPailitBatasTagihanDays] = useState(45);
  const [pailitPencocokanDays, setPailitPencocokanDays] = useState(60);
  const [pailitLaporanBerkalaDays, setPailitLaporanBerkalaDays] = useState(90);
  const [pailitEvaluasiLelangDays, setPailitEvaluasiLelangDays] = useState(120);

  const [pushed, setPushed] = useState(false);
  const [icsNotice, setIcsNotice] = useState<string | null>(null);

  const totalPkpuDays = pkpuSementaraDays + pkpuPerpanjanganDays;
  const exceeds270 = caseMode === "pkpu" && totalPkpuDays > 270;

  const milestones: MilestoneRow[] = useMemo(() => {
    if (caseMode === "pkpu") {
      const clampedTotal = Math.min(270, pkpuSementaraDays + pkpuPerpanjanganDays);
      return [
        {
          id: "pkpu-pengumuman",
          title: `Pengumuman Putusan & Pemberitahuan Rapat (${caseName})`,
          basis: "Pasal 226 UU No. 37/2004",
          daysOffset: 3,
          dueDate: addDays(rulingDate, 3, useWorkingDaysForAdmin),
          note: "Wajib diumumkan di 2 surat kabar harian dan Berita Negara RI sesuai penetapan.",
        },
        {
          id: "pkpu-batas-tagihan",
          title: `Batas Akhir Pengajuan Tagihan Kreditur (${caseName})`,
          basis: "Penetapan Hakim Pengawas",
          daysOffset: pkpuTagihanDays,
          dueDate: addDays(rulingDate, pkpuTagihanDays, useWorkingDaysForAdmin),
          note: "Terima berkas tagihan dan catat dalam Berita Acara Batas Akhir.",
        },
        {
          id: "pkpu-pencocokan",
          title: `Rapat Pencocokan Piutang / Verifikasi (${caseName})`,
          basis: "Pasal 268–272 UU No. 37/2004",
          daysOffset: pkpuPencocokanDays,
          dueDate: addDays(rulingDate, pkpuPencocokanDays, false),
          note: "Susun Daftar Piutang Sementara (DPS) dan Daftar Piutang Tetap (DPT).",
        },
        {
          id: "pkpu-sementara",
          title: `Batas Akhir PKPU Sementara (${pkpuSementaraDays} Hari — ${caseName})`,
          basis: "Pasal 225 ayat (4) UU No. 37/2004 (maks. 45 hari kalender)",
          daysOffset: pkpuSementaraDays,
          dueDate: addDays(rulingDate, pkpuSementaraDays, false),
          note: "Sidang permusyawaratan Hakim untuk menentukan PKPU Tetap atau Pailit.",
          critical: true,
        },
        {
          id: "pkpu-voting",
          title: `Agenda Pemungutan Suara (Voting) Rencana Perdamaian (${caseName})`,
          basis: "Pasal 281 UU No. 37/2004",
          daysOffset: pkpuVotingDays,
          dueDate: addDays(rulingDate, pkpuVotingDays, false),
          note: "Verifikasi kuorum kreditur separatis & konkuren (>1/2 kepala & >=2/3 nilai piutang).",
        },
        {
          id: "pkpu-tetap-max",
          title: `Batas Akhir PKPU Tetap Kumulatif (${clampedTotal}/270 Hari — ${caseName})`,
          basis: "Pasal 228 ayat (6) UU No. 37/2004 (kumulatif maks. 270 hari kalender)",
          daysOffset: clampedTotal,
          dueDate: addDays(rulingDate, clampedTotal, false),
          note: "Total PKPU Sementara + seluruh perpanjangan tidak boleh melebihi 270 hari kalender.",
          critical: true,
        },
      ];
    }

    return [
      {
        id: "pailit-pengumuman",
        title: `Pengumuman Putusan Pailit di 2 Koran & Berita Negara (${caseName})`,
        basis: "Pasal 15 ayat (4) UU No. 37/2004 (paling lambat 5 hari)",
        daysOffset: pailitPengumumanDays,
        dueDate: addDays(rulingDate, pailitPengumumanDays, useWorkingDaysForAdmin),
        note: "Segera publikasikan putusan dan susunan Kurator & Hakim Pengawas.",
        critical: true,
      },
      {
        id: "pailit-rapat-1",
        title: `Rapat Kreditur Pertama (${caseName})`,
        basis: "Pasal 86 UU No. 37/2004 (paling lambat 30 hari sejak putusan)",
        daysOffset: pailitRapatPertamaDays,
        dueDate: addDays(rulingDate, pailitRapatPertamaDays, false),
        note: "Koordinasikan penetapan jadwal rapat dengan Hakim Pengawas.",
      },
      {
        id: "pailit-batas-tagihan",
        title: `Batas Akhir Pengajuan Tagihan Pailit (${caseName})`,
        basis: "Pasal 113 UU No. 37/2004 (sesuai penetapan Hakim Pengawas)",
        daysOffset: pailitBatasTagihanDays,
        dueDate: addDays(rulingDate, pailitBatasTagihanDays, false),
        note: "Himpun bukti tagihan kreditur separatis, preferen, dan konkuren.",
      },
      {
        id: "pailit-pencocokan",
        title: `Rapat Pencocokan Piutang & Awal Insolvensi (${caseName})`,
        basis: "Pasal 113 & 178 UU No. 37/2004",
        daysOffset: pailitPencocokanDays,
        dueDate: addDays(rulingDate, pailitPencocokanDays, false),
        note: "Finalisasi DPT dan masuk tahap pemberesan apabila tidak ada perdamaian.",
      },
      {
        id: "pailit-lap-3bln",
        title: `Laporan Berkala Kurator Triwulan I (${caseName})`,
        basis: "Pasal 74 UU No. 37/2004 (wajib setiap 3 bulan)",
        daysOffset: pailitLaporanBerkalaDays,
        dueDate: addDays(rulingDate, pailitLaporanBerkalaDays, false),
        note: "Laporkan keadaan harta pailit, posisi kas, dan pelaksanaan tugas ke Hakim Pengawas.",
        critical: true,
      },
      {
        id: "pailit-lelang-eval",
        title: `Evaluasi Lelang & Tindak Lanjut Lelang Gagal (${caseName})`,
        basis: "Pasal 185 UU No. 37/2004",
        daysOffset: pailitEvaluasiLelangDays,
        dueDate: addDays(rulingDate, pailitEvaluasiLelangDays, false),
        note: "Jika lelang pertama tidak ada peminat, ajukan penjadwalan ulang / penjualan di bawah tangan atas izin Hakim Pengawas.",
      },
    ];
  }, [
    caseMode,
    caseName,
    rulingDate,
    useWorkingDaysForAdmin,
    pkpuSementaraDays,
    pkpuTagihanDays,
    pkpuPencocokanDays,
    pkpuPerpanjanganDays,
    pkpuVotingDays,
    pailitPengumumanDays,
    pailitRapatPertamaDays,
    pailitBatasTagihanDays,
    pailitPencocokanDays,
    pailitLaporanBerkalaDays,
    pailitEvaluasiLelangDays,
  ]);

  const handlePushAll = () => {
    const items: Omit<LegalDeadlineItem, "id" | "createdAt">[] = milestones.map(
      (m) => ({
        title: m.title,
        category: "Batas Upaya Hukum",
        institution: "kurator_pkpu",
        dueDate: m.dueDate,
        reminderDaysBefore: m.critical ? 7 : 3,
        notes: `${m.basis}. ${m.note}`,
        completed: false,
      })
    );
    onPushDeadlinesToCalendar(items);
    setPushed(true);
    setTimeout(() => setPushed(false), 5000);
  };

  const handleDownloadIcs = async () => {
    setIcsNotice(null);
    try {
      const fakeItems: LegalDeadlineItem[] = milestones.map((m) => ({
        id: `${m.id}-${rulingDate}`,
        title: m.title,
        category: "Batas Upaya Hukum",
        institution: "kurator_pkpu",
        dueDate: m.dueDate,
        reminderDaysBefore: 3,
        notes: `${m.basis}. ${m.note}`,
        completed: false,
        createdAt: new Date().toISOString(),
      }));
      await exportDeadlinesIcs(fakeItems);
      setIcsNotice("Jadwal kalender (.ics) siap diunduh.");
    } catch (err) {
      console.error("[LexaNusa PKPU ICS Export]", err);
      setIcsNotice("Berkas kalender belum dapat diunduh. Silakan coba kembali.");
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Disclaimer */}
      <div className="rounded-xl border border-[#DCE4EF] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-[#1D4ED8]" strokeWidth={1.8} />
              <h2 className="text-base font-semibold text-[#0B2545]">
                Kalkulator Tenggat UU No. 37/2004 (PKPU &amp; Kepailitan)
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#475569]">
              Hitung jadwal otomatis berdasarkan tanggal putusan secara presisi
              dan kirim langsung ke Kalender Tenggat atau ekspor ke `.ics`.
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] p-0.5">
            <button
              type="button"
              onClick={() => setCaseMode("pkpu")}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                caseMode === "pkpu"
                  ? "bg-[#1D4ED8] text-white"
                  : "text-[#475569] hover:text-[#0B2545]"
              }`}
            >
              Mode PKPU (45 / 270 Hari)
            </button>
            <button
              type="button"
              onClick={() => setCaseMode("kepailitan")}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                caseMode === "kepailitan"
                  ? "bg-[#1D4ED8] text-white"
                  : "text-[#475569] hover:text-[#0B2545]"
              }`}
            >
              Mode Kepailitan
            </button>
          </div>
        </div>

        {/* Legal Disclaimer Notice */}
        <div className="flex items-start gap-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-[#92400E]">
          <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>
            Perhitungan estimasi awal mengacu pada ketentuan umum UU No.
            37/2004; wajib dicocokkan dengan penetapan Hakim Pengawas &amp; hari
            libur pengadilan resmi di JDIH/Pengadilan Niaga.
          </span>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#0B2545]">
              Nama Debitor / Perkara
            </label>
            <input
              type="text"
              value={caseName}
              onChange={(e) => setCaseName(e.target.value)}
              className="w-full rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#0B2545]">
              Tanggal Putusan Diucapkan
            </label>
            <input
              type="date"
              value={rulingDate}
              onChange={(e) => setRulingDate(e.target.value)}
              className="w-full rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2 text-xs text-[#0B2545]">
              <input
                type="checkbox"
                checked={useWorkingDaysForAdmin}
                onChange={(e) => setUseWorkingDaysForAdmin(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#1D4ED8]"
              />
              <span>Gunakan hari kerja untuk jadwal administratif</span>
            </label>
          </div>
        </div>

        {/* Editable Day Offsets */}
        {caseMode === "pkpu" ? (
          <div className="grid grid-cols-2 gap-3 border-t border-[#DCE4EF] pt-4 sm:grid-cols-5">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                PKPU Sementara (maks 45)
              </label>
              <input
                type="number"
                min={1}
                max={45}
                value={pkpuSementaraDays}
                onChange={(e) =>
                  setPkpuSementaraDays(
                    Math.min(45, Math.max(1, Number(e.target.value) || 45))
                  )
                }
                className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B2545]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                Batas Tagihan (H+)
              </label>
              <input
                type="number"
                min={1}
                max={260}
                value={pkpuTagihanDays}
                onChange={(e) =>
                  setPkpuTagihanDays(Math.max(1, Number(e.target.value) || 14))
                }
                className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B2545]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                Rapat Pencocokan (H+)
              </label>
              <input
                type="number"
                min={1}
                max={265}
                value={pkpuPencocokanDays}
                onChange={(e) =>
                  setPkpuPencocokanDays(
                    Math.max(1, Number(e.target.value) || 28)
                  )
                }
                className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B2545]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                Perpanjangan Tetap (1–225)
              </label>
              <input
                type="number"
                min={0}
                max={225}
                value={pkpuPerpanjanganDays}
                onChange={(e) =>
                  setPkpuPerpanjanganDays(
                    Math.max(0, Number(e.target.value) || 0)
                  )
                }
                className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B2545]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                Agenda Voting (H+)
              </label>
              <input
                type="number"
                min={1}
                max={270}
                value={pkpuVotingDays}
                onChange={(e) =>
                  setPkpuVotingDays(Math.max(1, Number(e.target.value) || 120))
                }
                className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B2545]"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 border-t border-[#DCE4EF] pt-4 sm:grid-cols-6">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                Pengumuman (H+)
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={pailitPengumumanDays}
                onChange={(e) =>
                  setPailitPengumumanDays(
                    Math.max(1, Number(e.target.value) || 5)
                  )
                }
                className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B2545]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                Rapat I (H+)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={pailitRapatPertamaDays}
                onChange={(e) =>
                  setPailitRapatPertamaDays(
                    Math.max(1, Number(e.target.value) || 30)
                  )
                }
                className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B2545]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                Batas Tagihan (H+)
              </label>
              <input
                type="number"
                min={1}
                max={180}
                value={pailitBatasTagihanDays}
                onChange={(e) =>
                  setPailitBatasTagihanDays(
                    Math.max(1, Number(e.target.value) || 45)
                  )
                }
                className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B2545]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                Pencocokan (H+)
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={pailitPencocokanDays}
                onChange={(e) =>
                  setPailitPencocokanDays(
                    Math.max(1, Number(e.target.value) || 60)
                  )
                }
                className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B2545]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                Laporan 3 Bln (H+)
              </label>
              <input
                type="number"
                min={30}
                max={180}
                value={pailitLaporanBerkalaDays}
                onChange={(e) =>
                  setPailitLaporanBerkalaDays(
                    Math.max(30, Number(e.target.value) || 90)
                  )
                }
                className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B2545]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                Evaluasi Lelang (H+)
              </label>
              <input
                type="number"
                min={30}
                max={365}
                value={pailitEvaluasiLelangDays}
                onChange={(e) =>
                  setPailitEvaluasiLelangDays(
                    Math.max(30, Number(e.target.value) || 120)
                  )
                }
                className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B2545]"
              />
            </div>
          </div>
        )}

        {/* Automatic 270-day Validation Alert */}
        {exceeds270 && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-3.5 py-2.5 text-xs font-medium text-[#BE123C]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} />
            <span>
              Total kumulatif PKPU ({totalPkpuDays} hari) melebihi batas maksimal{" "}
              <strong>270 hari kalender</strong> sesuai Pasal 228 ayat (6) UU
              No. 37/2004. Jadwal otomatis dibatasi pada hari ke-270; kurangi
              durasi perpanjangan menjadi maksimal {270 - pkpuSementaraDays}{" "}
              hari.
            </span>
          </div>
        )}
      </div>

      {/* Calculated Milestones Table */}
      <div className="rounded-xl border border-[#DCE4EF] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#0B2545]">
            Jadwal Tahapan &amp; Tenggat Terhitung
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadIcs}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-white px-3 py-1.5 text-xs font-medium text-[#0B2545] hover:border-[#1D4ED8]"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              Unduh Kalender (.ics)
            </button>
            <button
              type="button"
              onClick={handlePushAll}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
            >
              {pushed ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  Semua Ditambahkan ke Kalender Tenggat
                </>
              ) : (
                <>
                  <Calendar className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Tambahkan Semua ke Kalender Tenggat
                </>
              )}
            </button>
          </div>
        </div>

        {icsNotice && (
          <p className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-xs font-medium text-[#047857]">
            {icsNotice}
          </p>
        )}

        <div className="divide-y divide-[#DCE4EF] rounded-lg border border-[#DCE4EF]">
          {milestones.map((m) => (
            <div
              key={m.id}
              className="flex flex-col gap-2 p-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-semibold text-[#0B2545]">
                    {m.title}
                  </p>
                  {m.critical && (
                    <span className="rounded bg-[#FFF1F2] px-1.5 py-0.5 text-[10px] font-semibold text-[#BE123C]">
                      Batas Kritis UU 37/2004
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-medium text-[#1D4ED8]">
                  {m.basis}
                </p>
                <p className="text-[11px] text-[#475569]">{m.note}</p>
              </div>
              <div className="shrink-0 text-left sm:text-right">
                <p className="text-xs font-bold text-[#0B2545]">
                  {formatDateId(m.dueDate)}
                </p>
                <p className="text-[11px] text-[#64748B]">H+{m.daysOffset}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
