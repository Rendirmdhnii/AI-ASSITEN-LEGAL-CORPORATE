"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CalendarPlus,
  Check,
  Download,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { triggerBlobDownload } from "@/lib/safe-download";
import type { LegalDeadlineItem } from "@/types/legal";

export type NotarisRegisterType =
  | "repertorium"
  | "akta_ppat"
  | "legalisasi"
  | "waarmerking"
  | "daftar_wasiat"
  | "daftar_protes"
  | "cover_note";

interface RegisterMeta {
  id: NotarisRegisterType;
  label: string;
  shortLabel: string;
  basis: string;
  placeholderJudul: string;
}

const REGISTERS: RegisterMeta[] = [
  {
    id: "repertorium",
    label: "1. Repertorium Akta Notaris",
    shortLabel: "Repertorium",
    basis: "Pasal 58 UUJN — Lapor MPD maks. tanggal 15",
    placeholderJudul: "Akta Pendirian PT / PKS / Kuasa",
  },
  {
    id: "akta_ppat",
    label: "2. Buku Daftar Akta PPAT",
    shortLabel: "Daftar PPAT",
    basis: "PP No. 24/2016 — Lapor Kantor Pertanahan maks. tanggal 10",
    placeholderJudul: "AJB / Hibah / APHB / APHT",
  },
  {
    id: "legalisasi",
    label: "3. Buku Daftar Legalisasi",
    shortLabel: "Legalisasi",
    basis: "Pasal 15 ayat (2) huruf a UUJN — Surat di bawah tangan disahkan",
    placeholderJudul: "Legalisasi Surat Kuasa / Pernyataan",
  },
  {
    id: "waarmerking",
    label: "4. Buku Daftar Waarmerking",
    shortLabel: "Waarmerking",
    basis: "Pasal 15 ayat (2) huruf b UUJN — Pembukuan surat di bawah tangan",
    placeholderJudul: "Waarmerking Perjanjian Sewa / Utang",
  },
  {
    id: "daftar_wasiat",
    label: "5. Buku Daftar Wasiat",
    shortLabel: "Daftar Wasiat",
    basis: "Pasal 16 ayat (1) huruf j UUJN — Lapor AHU maks. tanggal 5",
    placeholderJudul: "Akta Wasiat Umum / Tertutup",
  },
  {
    id: "daftar_protes",
    label: "6. Buku Daftar Protes",
    shortLabel: "Daftar Protes",
    basis: "Pasal 58 UUJN — Protes non-akseptasi / non-pembayaran wesel/cek",
    placeholderJudul: "Akta Protes Wesel / Cek",
  },
  {
    id: "cover_note",
    label: "7. Register Cover Note & BPN/AHU",
    shortLabel: "Cover Note",
    basis: "Kontrol janji penyelesaian berkas ke Bank & tenggat BPN/AHU",
    placeholderJudul: "Cover Note Bank Mandiri — Balik Nama & HT-el",
  },
];

interface NotarisRegisterEntry {
  id: string;
  registerType: NotarisRegisterType;
  nomorUrut: string;
  nomorBulanan: string;
  tanggal: string; // YYYY-MM-DD
  sifatAkta: string;
  paraPihak: string;
  objekAtauBank: string;
  targetSelesai?: string; // YYYY-MM-DD (for cover note)
  status: "Proses" | "Selesai" | "Terlapor";
  catatan: string;
}

const STORAGE_KEY = "lexanusa_notaris_registers_v1";

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function getDefaultEntries(): NotarisRegisterEntry[] {
  const ym = getTodayIso().slice(0, 7);
  return [
    {
      id: "reg-sample-1",
      registerType: "repertorium",
      nomorUrut: "01",
      nomorBulanan: "01",
      tanggal: `${ym}-04`,
      sifatAkta: "Akta Pendirian PT Nusantara Karya Bersama",
      paraPihak: "Budi Santoso; Rina Wijaya",
      objekAtauBank: "Modal Dasar Rp 1.000.000.000",
      status: "Terlapor",
      catatan: "SK AHU terbit, siap lapor MPD",
    },
    {
      id: "reg-sample-2",
      registerType: "akta_ppat",
      nomorUrut: "12",
      nomorBulanan: "02",
      tanggal: `${ym}-08`,
      sifatAkta: "Akta Jual Beli (AJB)",
      paraPihak: "Hendra Kusuma (Penjual); PT Graha Sejahtera (Pembeli)",
      objekAtauBank: "SHM No. 1420/Kebayoran Baru — 180 m2",
      status: "Proses",
      catatan: "PPh & BPHTB tervalidasi, masuk loket BPN",
    },
    {
      id: "reg-sample-3",
      registerType: "cover_note",
      nomorUrut: "CN-04",
      nomorBulanan: "01",
      tanggal: `${ym}-10`,
      sifatAkta: "Cover Note Pengikatan KPR & APHT",
      paraPihak: "Debitur Sdr. Andi Pratama",
      objekAtauBank: "Bank Mandiri Cabang Sudirman — SHM 2210",
      targetSelesai: `${ym}-28`,
      status: "Proses",
      catatan: "Proses balik nama & pendaftaran HT-el 7 hari kerja",
    },
  ];
}

interface NotarisRegistersViewProps {
  onAddDeadline?: (item: Omit<LegalDeadlineItem, "id" | "createdAt">) => void;
}

export function NotarisRegistersView({
  onAddDeadline,
}: NotarisRegistersViewProps) {
  const [activeReg, setActiveReg] = useState<NotarisRegisterType>("repertorium");
  const [entries, setEntries] = useState<NotarisRegisterEntry[]>([]);
  const [search, setSearch] = useState("");
  const [monthFilter, setMonthFilter] = useState(getTodayIso().slice(0, 7));
  const [showAllMonths, setShowAllMonths] = useState(true);
  const [pushedId, setPushedId] = useState<string | null>(null);

  // Add form state
  const [nomorUrut, setNomorUrut] = useState("");
  const [nomorBulanan, setNomorBulanan] = useState("");
  const [tanggal, setTanggal] = useState(getTodayIso());
  const [sifatAkta, setSifatAkta] = useState("");
  const [paraPihak, setParaPihak] = useState("");
  const [objekAtauBank, setObjekAtauBank] = useState("");
  const [targetSelesai, setTargetSelesai] = useState("");
  const [status, setStatus] = useState<"Proses" | "Selesai" | "Terlapor">("Proses");
  const [catatan, setCatatan] = useState("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as NotarisRegisterEntry[];
        if (Array.isArray(parsed)) {
          setEntries(parsed);
          return;
        }
      }
      const defaults = getDefaultEntries();
      setEntries(defaults);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
    } catch {
      setEntries(getDefaultEntries());
    }
  }, []);

  const persist = (next: NotarisRegisterEntry[]) => {
    setEntries(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const activeMeta =
    REGISTERS.find((r) => r.id === activeReg) ?? REGISTERS[0];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (e.registerType !== activeReg) return false;
      if (!showAllMonths && monthFilter && !e.tanggal.startsWith(monthFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        e.nomorUrut.toLowerCase().includes(q) ||
        e.sifatAkta.toLowerCase().includes(q) ||
        e.paraPihak.toLowerCase().includes(q) ||
        e.objekAtauBank.toLowerCase().includes(q) ||
        e.catatan.toLowerCase().includes(q)
      );
    });
  }, [entries, activeReg, showAllMonths, monthFilter, search]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sifatAkta.trim() || !paraPihak.trim()) return;
    const nextNum = String(
      entries.filter((x) => x.registerType === activeReg).length + 1
    ).padStart(2, "0");

    const item: NotarisRegisterEntry = {
      id: `reg-${Date.now()}`,
      registerType: activeReg,
      nomorUrut: nomorUrut.trim() || nextNum,
      nomorBulanan: nomorBulanan.trim() || nextNum,
      tanggal: tanggal || getTodayIso(),
      sifatAkta: sifatAkta.trim(),
      paraPihak: paraPihak.trim(),
      objekAtauBank: objekAtauBank.trim(),
      targetSelesai: activeReg === "cover_note" ? targetSelesai : undefined,
      status,
      catatan: catatan.trim(),
    };
    persist([item, ...entries]);
    setNomorUrut("");
    setNomorBulanan("");
    setSifatAkta("");
    setParaPihak("");
    setObjekAtauBank("");
    setTargetSelesai("");
    setCatatan("");
  };

  const handleDelete = (id: string) => {
    persist(entries.filter((x) => x.id !== id));
  };

  const handleCycleStatus = (id: string) => {
    const order: ("Proses" | "Selesai" | "Terlapor")[] = [
      "Proses",
      "Selesai",
      "Terlapor",
    ];
    persist(
      entries.map((x) => {
        if (x.id !== id) return x;
        const next = order[(order.indexOf(x.status) + 1) % order.length];
        return { ...x, status: next };
      })
    );
  };

  const handleExportCsv = () => {
    const headers = [
      "No. Urut",
      "No. Bulanan",
      "Tanggal",
      "Sifat Akta / Uraian",
      "Para Pihak",
      "Objek / Bank / Nilai",
      "Target Selesai",
      "Status",
      "Catatan",
    ];
    const escapeCsv = (val: string) =>
      `"${String(val || "").replace(/"/g, '""')}"`;
    const rows = filtered.map((r) =>
      [
        r.nomorUrut,
        r.nomorBulanan,
        r.tanggal,
        r.sifatAkta,
        r.paraPihak,
        r.objekAtauBank,
        r.targetSelesai || "-",
        r.status,
        r.catatan,
      ]
        .map(escapeCsv)
        .join(",")
    );
    const csv = `\uFEFF${headers.map(escapeCsv).join(",")}\n${rows.join("\n")}`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    triggerBlobDownload(
      blob,
      `register-${activeReg}-${showAllMonths ? "semua" : monthFilter}.csv`
    );
  };

  const handleExportPrintableHtml = () => {
    const periodLabel = showAllMonths ? "Seluruh Periode" : `Bulan ${monthFilter}`;
    const rowsHtml =
      filtered.length === 0
        ? `<tr><td colspan="7" style="text-align:center;padding:14px;">NIHIL (Tidak ada pencatatan pada periode ini)</td></tr>`
        : filtered
            .map(
              (r) => `<tr>
                <td>${r.nomorUrut}</td>
                <td>${r.nomorBulanan}</td>
                <td>${r.tanggal}</td>
                <td>${r.sifatAkta}</td>
                <td>${r.paraPihak}</td>
                <td>${r.objekAtauBank || "-"}</td>
                <td>${r.status}${r.catatan ? ` — ${r.catatan}` : ""}</td>
              </tr>`
            )
            .join("");

    const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>Laporan ${activeMeta.label}</title>
<style>
  body { font-family: Georgia, serif; color: #111; margin: 28px; font-size: 12px; }
  h1 { font-size: 16px; margin-bottom: 4px; text-transform: uppercase; }
  p.meta { margin: 2px 0 14px; color: #444; font-family: Arial, sans-serif; font-size: 11px; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; }
  th, td { border: 1px solid #222; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #f3f4f6; font-family: Arial, sans-serif; font-size: 11px; }
  .sign { margin-top: 36px; width: 260px; margin-left: auto; text-align: center; }
</style>
</head>
<body>
  <h1>${activeMeta.label}</h1>
  <p class="meta">Periode: ${periodLabel} | Dasar: ${activeMeta.basis} | Jumlah Entri: ${filtered.length}</p>
  <table>
    <thead>
      <tr>
        <th>No. Urut</th>
        <th>No. Bulanan</th>
        <th>Tanggal</th>
        <th>Sifat Akta / Uraian</th>
        <th>Para Pihak</th>
        <th>Objek / Bank / Nilai</th>
        <th>Status &amp; Catatan</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="sign">
    <p>[Kota], ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>
    <p style="margin-top:56px;font-weight:bold;">[Nama Lengkap Notaris / PPAT]</p>
    <p>Notaris / PPAT</p>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    triggerBlobDownload(
      blob,
      `laporan-bulanan-${activeReg}-${showAllMonths ? "semua" : monthFilter}.html`
    );
  };

  const handlePushCoverNoteDeadline = (entry: NotarisRegisterEntry) => {
    if (!onAddDeadline) return;
    onAddDeadline({
      title: `Tenggat Cover Note: ${entry.sifatAkta} (${entry.objekAtauBank || entry.paraPihak})`,
      category: "Kepatuhan Regulasi",
      institution: "notaris_ppat",
      dueDate: entry.targetSelesai || getTodayIso(),
      reminderDaysBefore: 5,
      notes: `No. ${entry.nomorUrut} | Pihak: ${entry.paraPihak}. ${entry.catatan}`,
      completed: false,
    });
    setPushedId(entry.id);
    setTimeout(() => setPushedId(null), 2500);
  };

  return (
    <div className="space-y-5">
      {/* Header & KPI */}
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#DCE4EF] bg-white p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#BFDBFE]">
            <BookOpen className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#0B2545]">
              7 Buku Register &amp; Repertorium Wajib Notaris / PPAT
            </h2>
            <p className="mt-1 text-xs text-[#475569]">
              Pencatatan terstruktur untuk laporan bulanan MPD, Kantor Pertanahan (BPN),
              Daftar Pusat Wasiat AHU, serta pemantauan tenggat Cover Note Bank.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B2545] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" strokeWidth={1.8} />
            Unduh Rekap Excel (.csv)
          </button>
          <button
            type="button"
            onClick={handleExportPrintableHtml}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2545] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.8} />
            Unduh Laporan Siap Cetak (.html)
          </button>
        </div>
      </div>

      {/* 7 Register Selector Pills */}
      <div className="flex flex-wrap gap-1.5">
        {REGISTERS.map((reg) => {
          const count = entries.filter((e) => e.registerType === reg.id).length;
          const active = activeReg === reg.id;
          return (
            <button
              key={reg.id}
              type="button"
              onClick={() => setActiveReg(reg.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                active
                  ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                  : "border-[#DCE4EF] bg-white text-[#475569] hover:border-[#1D4ED8] hover:text-[#0B2545]"
              }`}
            >
              <span>{reg.shortLabel}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-[#F4F7FB] text-[#0B2545]"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Register Info & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE4EF] bg-white p-4">
        <div>
          <p className="text-sm font-semibold text-[#0B2545]">
            {activeMeta.label}
          </p>
          <p className="text-xs text-[#475569]">{activeMeta.basis}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nomor, pihak, objek..."
              className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] py-1.5 pl-8 pr-3 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
            />
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs text-[#475569]">
            <input
              type="checkbox"
              checked={showAllMonths}
              onChange={(e) => setShowAllMonths(e.target.checked)}
              className="rounded border-[#DCE4EF]"
            />
            Semua Bulan
          </label>
          {!showAllMonths && (
            <input
              type="month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="rounded-lg border border-[#DCE4EF] px-2.5 py-1.5 text-xs text-[#0B2545]"
            />
          )}
        </div>
      </div>

      {/* Add Entry Form */}
      <form
        onSubmit={handleAdd}
        className="space-y-3 rounded-xl border border-[#DCE4EF] bg-white p-4"
      >
        <p className="text-xs font-semibold text-[#0B2545]">
          Tambah Catatan Baru ke {activeMeta.shortLabel}
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            value={nomorUrut}
            onChange={(e) => setNomorUrut(e.target.value)}
            placeholder="No. Urut (otomatis jika kosong)"
            className="rounded-lg border border-[#DCE4EF] px-2.5 py-1.5 text-xs text-[#0B2545]"
          />
          <input
            type="text"
            value={nomorBulanan}
            onChange={(e) => setNomorBulanan(e.target.value)}
            placeholder="No. Bulanan"
            className="rounded-lg border border-[#DCE4EF] px-2.5 py-1.5 text-xs text-[#0B2545]"
          />
          <input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="rounded-lg border border-[#DCE4EF] px-2.5 py-1.5 text-xs text-[#0B2545]"
          />
          <select
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as "Proses" | "Selesai" | "Terlapor")
            }
            className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-2.5 py-1.5 text-xs text-[#0B2545]"
          >
            <option value="Proses">Status: Proses</option>
            <option value="Selesai">Status: Selesai</option>
            <option value="Terlapor">Status: Terlapor</option>
          </select>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          <input
            type="text"
            required
            value={sifatAkta}
            onChange={(e) => setSifatAkta(e.target.value)}
            placeholder={`Sifat Akta / Uraian (mis. ${activeMeta.placeholderJudul})`}
            className="rounded-lg border border-[#DCE4EF] px-2.5 py-1.5 text-xs text-[#0B2545]"
          />
          <input
            type="text"
            required
            value={paraPihak}
            onChange={(e) => setParaPihak(e.target.value)}
            placeholder="Nama Para Pihak / Penghadap"
            className="rounded-lg border border-[#DCE4EF] px-2.5 py-1.5 text-xs text-[#0B2545]"
          />
          <input
            type="text"
            value={objekAtauBank}
            onChange={(e) => setObjekAtauBank(e.target.value)}
            placeholder="Objek Sertifikat / Bank / Nilai"
            className="rounded-lg border border-[#DCE4EF] px-2.5 py-1.5 text-xs text-[#0B2545]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeReg === "cover_note" && (
            <div className="flex items-center gap-1.5">
              <label className="text-[11px] font-medium text-[#475569]">
                Target Selesai:
              </label>
              <input
                type="date"
                value={targetSelesai}
                onChange={(e) => setTargetSelesai(e.target.value)}
                className="rounded-lg border border-[#DCE4EF] px-2.5 py-1.5 text-xs text-[#0B2545]"
              />
            </div>
          )}
          <input
            type="text"
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="Catatan progres / nomor SK / bukti lapor"
            className="min-w-[220px] flex-1 rounded-lg border border-[#DCE4EF] px-2.5 py-1.5 text-xs text-[#0B2545]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.8} />
            Simpan Catatan
          </button>
        </div>
      </form>

      {/* Register Table */}
      <div className="overflow-x-auto rounded-xl border border-[#DCE4EF] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#DCE4EF] bg-[#F4F7FB] text-[11px] font-semibold text-[#475569]">
            <tr>
              <th className="px-3.5 py-2.5">No. Urut / Bln</th>
              <th className="px-3.5 py-2.5">Tanggal</th>
              <th className="px-3.5 py-2.5">Sifat Akta &amp; Para Pihak</th>
              <th className="px-3.5 py-2.5">Objek / Bank / Catatan</th>
              <th className="px-3.5 py-2.5">Status</th>
              <th className="px-3.5 py-2.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE4EF]">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-xs text-[#64748B]"
                >
                  Belum ada catatan pada {activeMeta.shortLabel} untuk filter ini
                  (Nihil).
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} className="hover:bg-[#F8FAFC]">
                  <td className="whitespace-nowrap px-3.5 py-3 font-semibold text-[#0B2545]">
                    {item.nomorUrut}
                    <span className="ml-1 text-[11px] font-normal text-[#64748B]">
                      (Bln {item.nomorBulanan})
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3 text-[#475569]">
                    {item.tanggal}
                    {item.targetSelesai && (
                      <div className="text-[11px] text-[#B45309]">
                        Target: {item.targetSelesai}
                      </div>
                    )}
                  </td>
                  <td className="px-3.5 py-3">
                    <p className="font-semibold text-[#0B2545]">
                      {item.sifatAkta}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#475569]">
                      {item.paraPihak}
                    </p>
                  </td>
                  <td className="px-3.5 py-3 text-[#475569]">
                    {item.objekAtauBank && (
                      <p className="font-medium text-[#0B2545]">
                        {item.objekAtauBank}
                      </p>
                    )}
                    {item.catatan && (
                      <p className="mt-0.5 text-[11px] text-[#64748B]">
                        {item.catatan}
                      </p>
                    )}
                  </td>
                  <td className="px-3.5 py-3">
                    <button
                      type="button"
                      onClick={() => handleCycleStatus(item.id)}
                      title="Klik untuk ubah status"
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                        item.status === "Terlapor"
                          ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                          : item.status === "Selesai"
                            ? "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]"
                            : "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                      }`}
                    >
                      {item.status}
                    </button>
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {activeReg === "cover_note" && onAddDeadline && (
                        <button
                          type="button"
                          onClick={() => handlePushCoverNoteDeadline(item)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-1 text-[11px] font-medium text-[#1D4ED8] hover:bg-[#DBEAFE]"
                        >
                          {pushedId === item.id ? (
                            <>
                              <Check className="h-3 w-3" strokeWidth={2} />
                              Masuk Kalender
                            </>
                          ) : (
                            <>
                              <CalendarPlus className="h-3 w-3" strokeWidth={1.8} />
                              Ke Kalender
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="rounded-md p-1 text-[#BE123C] hover:bg-[#FFF1F2]"
                        aria-label="Hapus catatan"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
