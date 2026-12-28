"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Download,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { AnimatedCounter } from "@/components/motion/AnimatedCounter";
import { triggerBlobDownload } from "@/lib/safe-download";

export type RegisterKey =
  | "perkara"
  | "kreditur"
  | "boedel"
  | "rapat"
  | "lelang"
  | "korespondensi"
  | "sengketa"
  | "kas"
  | "pembagian"
  | "tenggat";

interface RegisterColumn {
  key: string;
  label: string;
  type?: "text" | "number" | "date" | "select";
  options?: string[];
  placeholder?: string;
}

interface RegisterDef {
  id: RegisterKey;
  label: string;
  shortLabel: string;
  columns: RegisterColumn[];
}

const REGISTERS: RegisterDef[] = [
  {
    id: "perkara",
    label: "1. Register Perkara",
    shortLabel: "Perkara",
    columns: [
      { key: "nomor", label: "Nomor Perkara", placeholder: "Mis. 12/Pdt.Sus-PKPU/2026" },
      { key: "debitor", label: "Debitor", placeholder: "Nama PT / Perorangan" },
      { key: "jenis", label: "Jenis", type: "select", options: ["PKPU Sementara", "PKPU Tetap", "Kepailitan", "Homologasi"] },
      { key: "hp", label: "Hakim Pengawas", placeholder: "Nama Hakim Pengawas" },
      { key: "status", label: "Status", type: "select", options: ["Aktif", "Pemberesan", "Selesai"] },
    ],
  },
  {
    id: "kreditur",
    label: "2. Register Kreditur & Tagihan",
    shortLabel: "Kreditur",
    columns: [
      { key: "nama", label: "Nama Kreditur", placeholder: "Nama Bank / Vendor" },
      { key: "sifat", label: "Sifat Tagihan", type: "select", options: ["Separatis", "Preferen", "Konkuren"] },
      { key: "diajukan", label: "Diajukan (Rp)", type: "number", placeholder: "0" },
      { key: "diakui", label: "Diakui (Rp)", type: "number", placeholder: "0" },
      { key: "dibantah", label: "Dibantah (Rp)", type: "number", placeholder: "0" },
      { key: "status", label: "Status", type: "select", options: ["Diakui", "Dibantah Sebagian", "Dibantah Penuh", "Menunggu Bukti"] },
    ],
  },
  {
    id: "boedel",
    label: "3. Register Aset / Boedel",
    shortLabel: "Boedel",
    columns: [
      { key: "jenis", label: "Jenis Aset", placeholder: "Tanah/Gudang/Mesin" },
      { key: "lokasi", label: "Lokasi / Identitas", placeholder: "No. SHM / Alamat" },
      { key: "jaminan", label: "Status Jaminan", type: "select", options: ["Bebas Jaminan", "Hak Tanggungan", "Fidusia", "Sita"] },
      { key: "nilai", label: "Estimasi Nilai (Rp)", type: "number", placeholder: "0" },
      { key: "status", label: "Status Likuidasi", type: "select", options: ["Inventarisasi", "Appraisal KJPP", "Proses Lelang", "Terjual"] },
    ],
  },
  {
    id: "rapat",
    label: "4. Register Rapat Kreditur",
    shortLabel: "Rapat",
    columns: [
      { key: "tanggal", label: "Tanggal", type: "date" },
      { key: "agenda", label: "Agenda Rapat", placeholder: "Pencocokan / Voting" },
      { key: "kuorum", label: "Kuorum / Hadir", placeholder: "Mis. 18 Kreditur" },
      { key: "keputusan", label: "Keputusan Pokok", placeholder: "Ringkasan hasil rapat" },
    ],
  },
  {
    id: "lelang",
    label: "5. Register Lelang & Lelang Gagal",
    shortLabel: "Lelang",
    columns: [
      { key: "objek", label: "Objek Lelang", placeholder: "Gudang / SHM ..." },
      { key: "tanggal", label: "Tanggal Lelang", type: "date" },
      { key: "kpknl", label: "Kantor Lelang", placeholder: "KPKNL Jakarta / Bekasi" },
      { key: "limit", label: "Nilai Limit (Rp)", type: "number", placeholder: "0" },
      { key: "hasil", label: "Hasil", type: "select", options: ["Terjadwal", "Laku", "Lelang Gagal"] },
      { key: "tindakLanjut", label: "Rencana Tindak Lanjut", placeholder: "Penyesuaian limit / Di bawah tangan" },
    ],
  },
  {
    id: "korespondensi",
    label: "6. Register Korespondensi",
    shortLabel: "Surat",
    columns: [
      { key: "arah", label: "Jenis", type: "select", options: ["Surat Masuk", "Surat Keluar"] },
      { key: "nomor", label: "Nomor Surat", placeholder: "001/KUR/XII/2026" },
      { key: "pihak", label: "Pihak", placeholder: "Hakim Pengawas / Kreditur" },
      { key: "perihal", label: "Perihal", placeholder: "Ringkasan surat" },
      { key: "tanggal", label: "Tanggal", type: "date" },
    ],
  },
  {
    id: "sengketa",
    label: "7. Register Gugatan Lain-Lain",
    shortLabel: "Sengketa",
    columns: [
      { key: "nomor", label: "Nomor Perkara", placeholder: "Nomor gugatan" },
      { key: "pihak", label: "Para Pihak", placeholder: "Penggugat vs Kurator" },
      { key: "objek", label: "Objek Sengketa", placeholder: "Renvoi / Actio Pauliana" },
      { key: "tahap", label: "Tahap", placeholder: "Pembuktian / Putusan" },
      { key: "sidang", label: "Jadwal Sidang", type: "date" },
    ],
  },
  {
    id: "kas",
    label: "8. Register Kas & Biaya Pemberesan",
    shortLabel: "Kas Boedel",
    columns: [
      { key: "tanggal", label: "Tanggal", type: "date" },
      { key: "keterangan", label: "Keterangan", placeholder: "Pengumuman Koran / KJPP" },
      { key: "tipe", label: "Arus Kas", type: "select", options: ["Masuk", "Keluar"] },
      { key: "nominal", label: "Nominal (Rp)", type: "number", placeholder: "0" },
      { key: "kategori", label: "Kategori", placeholder: "Pengumuman / Operasional" },
      { key: "bukti", label: "Nomor Bukti", placeholder: "Kwitansi / Transfer" },
    ],
  },
  {
    id: "pembagian",
    label: "9. Register Pembagian Boedel",
    shortLabel: "Pembagian",
    columns: [
      { key: "tahap", label: "Tahap", type: "select", options: ["Pembagian I", "Pembagian Lanjutan", "Pembagian Akhir"] },
      { key: "kreditur", label: "Kreditur", placeholder: "Nama Kreditur" },
      { key: "persen", label: "Porsi (%)", type: "number", placeholder: "0" },
      { key: "nominal", label: "Nominal (Rp)", type: "number", placeholder: "0" },
      { key: "status", label: "Status Transfer", type: "select", options: ["Direncanakan", "Disahkan HP", "Sudah Ditransfer"] },
    ],
  },
  {
    id: "tenggat",
    label: "10. Register Tenggat & Laporan Berkala",
    shortLabel: "Tenggat",
    columns: [
      { key: "kewajiban", label: "Item Kewajiban", placeholder: "Laporan 3 Bulanan" },
      { key: "dasar", label: "Dasar", placeholder: "Pasal 74 UU 37/2004" },
      { key: "jatuhTempo", label: "Jatuh Tempo", type: "date" },
      { key: "pic", label: "Penanggung Jawab", placeholder: "Nama Tim" },
      { key: "status", label: "Status", type: "select", options: ["Belum", "Proses", "Selesai"] },
    ],
  },
];

type RegisterRow = Record<string, string> & { id: string };
type AllRegistersState = Record<RegisterKey, RegisterRow[]>;

const STORAGE_KEY = "lexanusa_case_registers_v1";

function createEmptyRegisters(): AllRegistersState {
  return {
    perkara: [],
    kreditur: [],
    boedel: [],
    rapat: [],
    lelang: [],
    korespondensi: [],
    sengketa: [],
    kas: [],
    pembagian: [],
    tenggat: [],
  };
}

function parseRupiahNum(v: string | undefined): number {
  const n = Number(String(v ?? "0").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function formatRp(n: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

export function CaseRegistersView() {
  const [data, setData] = useState<AllRegistersState>(createEmptyRegisters);
  const [activeKey, setActiveKey] = useState<RegisterKey>("perkara");
  const [search, setSearch] = useState("");
  const [draftRow, setDraftRow] = useState<Record<string, string>>({});
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AllRegistersState>;
        setData({ ...createEmptyRegisters(), ...parsed });
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persist = (next: AllRegistersState) => {
    setData(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  };

  const activeDef = useMemo(
    () => REGISTERS.find((r) => r.id === activeKey) ?? REGISTERS[0],
    [activeKey]
  );

  const kpis = useMemo(() => {
    const totalPerkara = data.perkara.length;
    const tagihanDiajukan = data.kreditur.reduce(
      (sum, r) => sum + parseRupiahNum(r.diajukan),
      0
    );
    const tagihanDiakui = data.kreditur.reduce(
      (sum, r) => sum + parseRupiahNum(r.diakui),
      0
    );
    const totalBoedel = data.boedel.reduce(
      (sum, r) => sum + parseRupiahNum(r.nilai),
      0
    );
    const totalLelangGagal = data.lelang.filter(
      (r) => r.hasil === "Lelang Gagal"
    ).length;
    const saldoKas = data.kas.reduce((sum, r) => {
      const nom = parseRupiahNum(r.nominal);
      return r.tipe === "Keluar" ? sum - nom : sum + nom;
    }, 0);
    return {
      totalPerkara,
      tagihanDiajukan,
      tagihanDiakui,
      totalBoedel,
      totalLelangGagal,
      saldoKas,
    };
  }, [data]);

  const filteredRows = useMemo(() => {
    const rows = data[activeKey] ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      Object.values(row).some((val) => String(val).toLowerCase().includes(q))
    );
  }, [data, activeKey, search]);

  const handleAddRow = (e: React.FormEvent) => {
    e.preventDefault();
    const newRow: RegisterRow = {
      id: `REG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    activeDef.columns.forEach((col) => {
      newRow[col.key] =
        draftRow[col.key] ??
        (col.type === "select" && col.options ? col.options[0] : "");
    });
    const hasContent = activeDef.columns.some(
      (c) => (newRow[c.key] || "").trim().length > 0
    );
    if (!hasContent) return;

    const next: AllRegistersState = {
      ...data,
      [activeKey]: [newRow, ...(data[activeKey] ?? [])],
    };
    persist(next);
    setDraftRow({});
  };

  const handleDeleteRow = (id: string) => {
    const next: AllRegistersState = {
      ...data,
      [activeKey]: (data[activeKey] ?? []).filter((r) => r.id !== id),
    };
    persist(next);
  };

  const handleExportCsv = () => {
    try {
      const lines: string[] = [];
      const escapeCsv = (val: string) =>
        `"${String(val ?? "").replace(/"/g, '""')}"`;

      REGISTERS.forEach((reg) => {
        lines.push(escapeCsv(reg.label.toUpperCase()));
        lines.push(reg.columns.map((c) => escapeCsv(c.label)).join(","));
        const rows = data[reg.id] ?? [];
        if (rows.length === 0) {
          lines.push(escapeCsv("Belum ada data tercatat"));
        } else {
          rows.forEach((row) => {
            lines.push(
              reg.columns.map((c) => escapeCsv(row[c.key] ?? "")).join(",")
            );
          });
        }
        lines.push("");
      });

      const bomCsv = "\uFEFF" + lines.join("\r\n");
      const blob = new Blob([bomCsv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Rekap_10_Register_LexaNusa.csv";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 15000);
      setExportNotice(
        "Rekap Excel (.csv UTF-8) siap diunduh dan dapat dibuka langsung di Microsoft Excel."
      );
    } catch (err) {
      console.error("[LexaNusa Register CSV Export]", err);
      setExportNotice("Berkas rekap belum dapat diunduh. Silakan coba kembali.");
    }
  };

  const handleExportHtmlDashboard = () => {
    try {
      const esc = (s: string) =>
        String(s ?? "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");

      const tablesHtml = REGISTERS.map((reg) => {
        const rows = data[reg.id] ?? [];
        const ths = reg.columns.map((c) => `<th>${esc(c.label)}</th>`).join("");
        const trs =
          rows.length === 0
            ? `<tr><td colspan="${reg.columns.length}" style="color:#64748b;text-align:center;">Belum ada catatan</td></tr>`
            : rows
                .map(
                  (r) =>
                    `<tr>${reg.columns
                      .map((c) => `<td>${esc(r[c.key] ?? "-")}</td>`)
                      .join("")}</tr>`
                )
                .join("");
        return `<section style="margin-top:24px;">
          <h2 style="font-size:15px;color:#0B2545;margin-bottom:8px;">${esc(reg.label)} (${rows.length})</h2>
          <table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>
        </section>`;
      }).join("");

      const html = `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8" />
        <title>Ringkasan Dasbor Register — LexaNusa</title>
        <style>
          body{font-family:system-ui,-apple-system,sans-serif;background:#F4F7FB;color:#0B2545;padding:32px;margin:0}
          .wrap{max-width:1040px;margin:0 auto;background:#fff;border:1px solid #DCE4EF;border-radius:12px;padding:28px}
          .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:18px 0}
          .kpi{border:1px solid #DCE4EF;border-radius:8px;padding:12px;background:#F8FAFC}
          .kpi .lbl{font-size:11px;color:#475569;text-transform:uppercase;font-weight:600}
          .kpi .val{font-size:18px;font-weight:700;color:#0B2545;margin-top:4px}
          table{width:100%;border-collapse:collapse;font-size:12px}
          th,td{border:1px solid #DCE4EF;padding:8px;text-align:left}
          th{background:#EFF6FF;color:#0B2545}
          @media print{body{background:#fff;padding:0}.wrap{border:none}}
        </style></head><body><div class="wrap">
        <h1 style="margin:0;font-size:20px;color:#0B2545;">Dasbor Rekap 10 Register Perkara — LexaNusa</h1>
        <p style="font-size:12px;color:#475569;margin-top:4px;">Dicetak pada ${esc(new Date().toLocaleString("id-ID"))}</p>
        <div class="kpis">
          <div class="kpi"><div class="lbl">Total Perkara</div><div class="val">${kpis.totalPerkara}</div></div>
          <div class="kpi"><div class="lbl">Tagihan Diajukan</div><div class="val">${esc(formatRp(kpis.tagihanDiajukan))}</div></div>
          <div class="kpi"><div class="lbl">Tagihan Diakui</div><div class="val">${esc(formatRp(kpis.tagihanDiakui))}</div></div>
          <div class="kpi"><div class="lbl">Estimasi Boedel</div><div class="val">${esc(formatRp(kpis.totalBoedel))}</div></div>
          <div class="kpi"><div class="lbl">Lelang Gagal</div><div class="val">${kpis.totalLelangGagal}</div></div>
          <div class="kpi"><div class="lbl">Saldo Kas</div><div class="val">${esc(formatRp(kpis.saldoKas))}</div></div>
        </div>
        ${tablesHtml}
      </div></body></html>`;

      const blob = new Blob([html], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Ringkasan_Dasbor_Register_LexaNusa.html";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 15000);
      setExportNotice("Ringkasan dasbor (.html) siap diunduh dan dicetak.");
    } catch (err) {
      console.error("[LexaNusa Register HTML Export]", err);
      setExportNotice("Dasbor HTML belum dapat diunduh. Silakan coba kembali.");
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3.5">
          <p className="text-[11px] font-semibold text-[#1D4ED8]">Total Perkara</p>
          <p className="mt-1 text-xl font-bold text-[#0B2545]">
            <AnimatedCounter value={kpis.totalPerkara} />
          </p>
        </div>
        <div className="rounded-xl border border-[#DCE4EF] bg-white p-3.5">
          <p className="text-[11px] font-semibold text-[#475569]">Tagihan Diajukan</p>
          <p className="mt-1 text-sm font-bold text-[#0B2545]">
            {formatRp(kpis.tagihanDiajukan)}
          </p>
        </div>
        <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-3.5">
          <p className="text-[11px] font-semibold text-[#047857]">Tagihan Diakui</p>
          <p className="mt-1 text-sm font-bold text-[#065F46]">
            {formatRp(kpis.tagihanDiakui)}
          </p>
        </div>
        <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] p-3.5">
          <p className="text-[11px] font-semibold text-[#4338CA]">Estimasi Boedel</p>
          <p className="mt-1 text-sm font-bold text-[#0B2545]">
            {formatRp(kpis.totalBoedel)}
          </p>
        </div>
        <div className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2] p-3.5">
          <p className="text-[11px] font-semibold text-[#BE123C]">Lelang Gagal</p>
          <p className="mt-1 text-xl font-bold text-[#BE123C]">
            <AnimatedCounter value={kpis.totalLelangGagal} />
          </p>
        </div>
        <div className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] p-3.5">
          <p className="text-[11px] font-semibold text-[#0F766E]">Saldo Kas Boedel</p>
          <p className="mt-1 text-sm font-bold text-[#0F766E]">
            {formatRp(kpis.saldoKas)}
          </p>
        </div>
      </div>

      {/* Export Bar + 10 Register Tabs */}
      <div className="rounded-xl border border-[#DCE4EF] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#0B2545]">
              10 Register Perkara &amp; Dasbor Rekap
            </h2>
            <p className="text-xs text-[#475569]">
              Pencatatan terstruktur untuk seluruh tahapan PKPU, kepailitan, dan
              pemberesan boedel (tersimpan otomatis di perangkat Anda).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-white px-3 py-1.5 text-xs font-medium text-[#0B2545] hover:border-[#1D4ED8]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#047857]" strokeWidth={1.75} />
              Unduh Rekap Excel (.csv)
            </button>
            <button
              type="button"
              onClick={handleExportHtmlDashboard}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              Unduh Ringkasan Dasbor (.html)
            </button>
          </div>
        </div>

        {exportNotice && (
          <p className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-xs font-medium text-[#047857]">
            {exportNotice}
          </p>
        )}

        {/* 10 Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-[#DCE4EF] pb-3">
          {REGISTERS.map((reg) => {
            const count = (data[reg.id] ?? []).length;
            const active = activeKey === reg.id;
            return (
              <button
                key={reg.id}
                type="button"
                onClick={() => {
                  setActiveKey(reg.id);
                  setDraftRow({});
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                    : "border-[#DCE4EF] bg-[#F4F7FB] text-[#475569] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                }`}
              >
                {reg.shortLabel}{" "}
                <span className="opacity-80">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Add Row Form */}
        <form
          onSubmit={handleAddRow}
          className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] p-3.5 space-y-3"
        >
          <p className="text-xs font-semibold text-[#0B2545]">
            Tambah Catatan — {activeDef.label}
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {activeDef.columns.map((col) => (
              <div key={col.key}>
                <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                  {col.label}
                </label>
                {col.type === "select" && col.options ? (
                  <select
                    value={draftRow[col.key] ?? col.options[0]}
                    onChange={(e) =>
                      setDraftRow((p) => ({ ...p, [col.key]: e.target.value }))
                    }
                    className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs text-[#0B2545]"
                  >
                    {col.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={col.type === "date" ? "date" : col.type === "number" ? "number" : "text"}
                    value={draftRow[col.key] ?? ""}
                    onChange={(e) =>
                      setDraftRow((p) => ({ ...p, [col.key]: e.target.value }))
                    }
                    placeholder={col.placeholder}
                    className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                  />
                )}
              </div>
            ))}
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2545] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            Simpan ke {activeDef.shortLabel}
          </button>
        </form>

        {/* Search + Table */}
        <div className="relative max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
            strokeWidth={1.75}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Cari di ${activeDef.label}...`}
            className="w-full rounded-lg border border-[#DCE4EF] bg-white py-1.5 pl-8 pr-3 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#DCE4EF]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#DCE4EF] bg-[#EFF6FF] text-[#0B2545]">
                {activeDef.columns.map((c) => (
                  <th key={c.key} className="px-3 py-2.5 font-semibold">
                    {c.label}
                  </th>
                ))}
                <th className="px-3 py-2.5 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE4EF]">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={activeDef.columns.length + 1}
                    className="px-3 py-6 text-center text-xs text-[#64748B]"
                  >
                    Belum ada catatan pada {activeDef.label}. Tambahkan data di
                    formulir di atas.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F8FAFC]">
                    {activeDef.columns.map((c) => {
                      const val = row[c.key] || "-";
                      const isLelangGagal = val === "Lelang Gagal";
                      return (
                        <td key={c.key} className="px-3 py-2.5 text-[#334155]">
                          {c.type === "number" && val !== "-" ? (
                            <span className="font-medium text-[#0B2545]">
                              {formatRp(parseRupiahNum(val))}
                            </span>
                          ) : isLelangGagal ? (
                            <span className="rounded bg-[#FFF1F2] px-2 py-0.5 text-[11px] font-semibold text-[#BE123C]">
                              Lelang Gagal
                            </span>
                          ) : (
                            val
                          )}
                        </td>
                      );
                    })}
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteRow(row.id)}
                        className="rounded p-1 text-[#64748B] hover:bg-[#FFF1F2] hover:text-[#BE123C]"
                        aria-label="Hapus baris"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
