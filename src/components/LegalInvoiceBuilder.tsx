"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Download, Loader2, Plus, Receipt, Trash2 } from "lucide-react";
import { exportLegalDocx } from "@/lib/export-docx";
import { exportLegalPdf } from "@/lib/export-pdf";
import type { LegalDocumentAST } from "@/types/document-ast";

export interface InvoiceLineItem {
  id: string;
  description: string;
  category: string;
  qty: number;
  unitPrice: number;
}

export interface LegalInvoiceRecord {
  id: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  firmName: string;
  firmAddress: string;
  picName: string;
  picRole: string;
  clientName: string;
  clientAddress: string;
  matterTitle: string;
  ppnRate: 0 | 11 | 12;
  showPph23Note: boolean;
  bankInfo: string;
  status: "Draf" | "Terkirim" | "Lunas";
  items: InvoiceLineItem[];
  total: number;
  createdAt: string;
}

const STORAGE_KEY = "lexanusa_legal_invoices_v1";

const FEE_CATEGORIES = [
  "Retainer Bulanan",
  "Tahapan Litigasi",
  "Jasa Konsultasi",
  "Penggantian Biaya (Reimbursement)",
  "Fee Kurator / Pengurus",
];

function formatRp(n: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Math.round(n));
}

function terbilangSatuan(n: number): string {
  const words = [
    "",
    "Satu",
    "Dua",
    "Tiga",
    "Empat",
    "Lima",
    "Enam",
    "Tujuh",
    "Delapan",
    "Sembilan",
    "Sepuluh",
    "Sebelas",
  ];
  const v = Math.floor(Math.abs(n));
  if (v < 12) return words[v];
  if (v < 20) return `${terbilangSatuan(v - 10)} Belas`;
  if (v < 100)
    return `${terbilangSatuan(Math.floor(v / 10))} Puluh ${terbilangSatuan(v % 10)}`.trim();
  if (v < 200) return `Seratus ${terbilangSatuan(v - 100)}`.trim();
  if (v < 1000)
    return `${terbilangSatuan(Math.floor(v / 100))} Ratus ${terbilangSatuan(v % 100)}`.trim();
  if (v < 2000) return `Seribu ${terbilangSatuan(v - 1000)}`.trim();
  if (v < 1_000_000)
    return `${terbilangSatuan(Math.floor(v / 1000))} Ribu ${terbilangSatuan(v % 1000)}`.trim();
  if (v < 1_000_000_000)
    return `${terbilangSatuan(Math.floor(v / 1_000_000))} Juta ${terbilangSatuan(v % 1_000_000)}`.trim();
  if (v < 1_000_000_000_000)
    return `${terbilangSatuan(Math.floor(v / 1_000_000_000))} Miliar ${terbilangSatuan(v % 1_000_000_000)}`.trim();
  return `${terbilangSatuan(Math.floor(v / 1_000_000_000_000))} Triliun ${terbilangSatuan(v % 1_000_000_000_000)}`.trim();
}

function toTerbilangRupiah(amount: number): string {
  const rounded = Math.round(amount);
  if (rounded <= 0) return "Nol Rupiah";
  return `${terbilangSatuan(rounded)} Rupiah`;
}

function romanMonth(m: number): string {
  const romans = [
    "I",
    "II",
    "III",
    "IV",
    "V",
    "VI",
    "VII",
    "VIII",
    "IX",
    "X",
    "XI",
    "XII",
  ];
  return romans[m] ?? "XII";
}

function invoiceToAST(inv: LegalInvoiceRecord): LegalDocumentAST {
  const subtotal = inv.items.reduce((s, it) => s + it.qty * it.unitPrice, 0);
  const ppn = Math.round((subtotal * inv.ppnRate) / 100);
  const total = subtotal + ppn;
  const pph23 = Math.round(subtotal * 0.02);

  return {
    stylePreset: "korporat_modern",
    category: "letter",
    institutionHeader: {
      orgName: inv.firmName || "KANTOR HUKUM & KURATOR",
      subLine: "Tagihan Resmi Jasa Hukum / Fee Note",
      addressLine: inv.firmAddress || "[Alamat Kantor]",
    },
    title: "INVOICE / TAGIHAN JASA HUKUM",
    documentNumber: `Nomor: ${inv.invoiceNumber}`,
    metadataTable: [
      { label: "Kepada (Klien)", value: inv.clientName || "-" },
      { label: "Alamat Klien", value: inv.clientAddress || "-" },
      { label: "Perkara / Pekerjaan", value: inv.matterTitle || "-" },
      { label: "Tanggal Terbit", value: inv.issueDate },
      { label: "Jatuh Tempo Pembayaran", value: inv.dueDate },
      { label: "Status", value: inv.status },
    ],
    blocks: [
      {
        type: "table",
        caption: "Rincian Jasa Hukum & Biaya",
        headers: ["No", "Uraian Jasa / Biaya", "Kategori", "Qty", "Tarif (Rp)", "Jumlah (Rp)"],
        rows: [
          ...inv.items.map((it, idx) => [
            String(idx + 1),
            it.description || "-",
            it.category,
            String(it.qty),
            formatRp(it.unitPrice),
            formatRp(it.qty * it.unitPrice),
          ]),
          ["", "Subtotal", "", "", "", formatRp(subtotal)],
          ["", `PPN (${inv.ppnRate}%)`, "", "", "", formatRp(ppn)],
          ["", "TOTAL TAGIHAN", "", "", "", formatRp(total)],
        ],
        columnWidthsPercent: [7, 35, 18, 8, 16, 16],
      },
      {
        type: "callout",
        title: "Terbilang",
        text: toTerbilangRupiah(total),
        tone: "info",
      },
      ...(inv.showPph23Note
        ? [
            {
              type: "paragraph" as const,
              boldLead: "Catatan Pajak Penghasilan (PPh Pasal 23): ",
              text: `Apabila Klien merupakan pemotong pajak badan, estimasi PPh Pasal 23 sebesar 2% dari Dasar Pengenaan Pajak (${formatRp(pph23)}) dapat dipotong sesuai ketentuan perpajakan yang berlaku dengan melampirkan Bukti Potong resmi.`,
              align: "left" as const,
            },
          ]
        : []),
      {
        type: "heading_section",
        text: "Instruksi Pembayaran",
        level: 2,
      },
      {
        type: "paragraph",
        text: inv.bankInfo || "[Nama Bank, Nomor Rekening, Atas Nama]",
        align: "left",
      },
    ],
    closingText:
      "Mohon mencantumkan nomor invoice pada berita transfer dan mengirimkan bukti pembayaran kepada tim administrasi kami.",
    signaturePlaceDate: `Jakarta, ${inv.issueDate}`,
    signatures: [
      {
        roleLabel: "HORMAT KAMI",
        organization: inv.firmName || "Kantor Hukum",
        showMaterai: total >= 5_000_000,
        name: inv.picName || "[Nama Penanggung Jawab]",
        title: inv.picRole || "Managing Partner / Kurator",
      },
    ],
    missingPlaceholders: [],
  };
}

interface LegalInvoiceBuilderProps {
  activePicName?: string;
  activePicRole?: string;
}

export function LegalInvoiceBuilder({
  activePicName,
  activePicRole,
}: LegalInvoiceBuilderProps) {
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const dueDefault = new Date(now.getTime() + 14 * 86400000)
    .toISOString()
    .slice(0, 10);

  const [ledger, setLedger] = useState<LegalInvoiceRecord[]>([]);
  const [firmName, setFirmName] = useState("Kantor Hukum & Kurator Nusantara");
  const [firmAddress, setFirmAddress] = useState("Jakarta Selatan, Indonesia");
  const [picName, setPicName] = useState(activePicName || "Advokat Penanggung Jawab");
  const [picRole, setPicRole] = useState(activePicRole || "Managing Partner");
  const [clientName, setClientName] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [matterTitle, setMatterTitle] = useState("");
  const [issueDate, setIssueDate] = useState(todayIso);
  const [dueDate, setDueDate] = useState(dueDefault);
  const [ppnRate, setPpnRate] = useState<0 | 11 | 12>(11);
  const [showPph23Note, setShowPph23Note] = useState(true);
  const [status, setStatus] = useState<"Draf" | "Terkirim" | "Lunas">("Draf");
  const [bankInfo, setBankInfo] = useState(
    "Bank Mandiri Cabang Jakarta — No. Rekening [Nomor Rekening] a.n. [Nama Kantor Hukum]"
  );
  const [items, setItems] = useState<InvoiceLineItem[]>([
    {
      id: "item-1",
      description: "Jasa Pendampingan & Penyusunan Dokumen Hukum Tahap I",
      category: "Tahapan Litigasi",
      qty: 1,
      unitPrice: 15000000,
    },
  ]);
  const [exporting, setExporting] = useState<"docx" | "pdf" | null>(null);
  const [notice, setNotice] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (activePicName) setPicName(activePicName);
    if (activePicRole) setPicRole(activePicRole);
  }, [activePicName, activePicRole]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setLedger(JSON.parse(raw) as LegalInvoiceRecord[]);
    } catch {
      // ignore
    }
  }, []);

  const persistLedger = (next: LegalInvoiceRecord[]) => {
    setLedger(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const nextInvoiceNumber = useMemo(() => {
    const seq = String(ledger.length + 1).padStart(3, "0");
    return `INV/LN/${romanMonth(now.getMonth())}/${now.getFullYear()}/${seq}`;
  }, [ledger.length, now]);

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0),
    [items]
  );
  const ppnAmount = Math.round((subtotal * ppnRate) / 100);
  const grandTotal = subtotal + ppnAmount;

  const buildCurrentRecord = (): LegalInvoiceRecord => ({
    id: `INV-${Date.now()}`,
    invoiceNumber: nextInvoiceNumber,
    issueDate,
    dueDate,
    firmName,
    firmAddress,
    picName,
    picRole,
    clientName: clientName.trim() || "[Nama Klien]",
    clientAddress: clientAddress.trim() || "[Alamat Klien]",
    matterTitle: matterTitle.trim() || "Jasa Hukum & Konsultasi",
    ppnRate,
    showPph23Note,
    bankInfo,
    status,
    items,
    total: grandTotal,
    createdAt: new Date().toISOString(),
  });

  const handleSaveLedger = () => {
    const rec = buildCurrentRecord();
    persistLedger([rec, ...ledger]);
    setNotice({
      type: "success",
      text: `Invoice ${rec.invoiceNumber} tersimpan ke daftar tagihan.`,
    });
  };

  const handleExport = async (
    fmt: "docx" | "pdf",
    recordOverride?: LegalInvoiceRecord
  ) => {
    if (exporting) return;
    setExporting(fmt);
    setNotice(null);
    try {
      const rec = recordOverride ?? buildCurrentRecord();
      const ast = invoiceToAST(rec);
      if (fmt === "docx") {
        await exportLegalDocx(ast, rec.invoiceNumber);
        setNotice({ type: "success", text: "Invoice Word (.docx) siap diunduh." });
      } else {
        await exportLegalPdf(ast, rec.invoiceNumber);
        setNotice({ type: "success", text: "Invoice PDF (.pdf) siap diunduh." });
      }
    } catch (err) {
      console.error("[LexaNusa Invoice Export]", err);
      setNotice({
        type: "error",
        text: "Berkas invoice belum dapat diunduh. Silakan coba kembali.",
      });
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-[#DCE4EF] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-[#1D4ED8]" strokeWidth={1.8} />
              <h3 className="text-sm font-semibold text-[#0B2545]">
                Pembuat Invoice &amp; Tagihan Jasa Hukum ({nextInvoiceNumber})
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-[#475569]">
              Hitung otomatis subtotal, PPN (0% / 11% / 12%), catatan PPh 23,
              terbilang Bahasa Indonesia, dan ekspor langsung ke Word / PDF.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSaveLedger}
              className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-1.5 text-xs font-semibold text-[#0B2545] hover:border-[#1D4ED8]"
            >
              Simpan ke Daftar
            </button>
            <button
              type="button"
              disabled={exporting !== null}
              onClick={() => handleExport("docx")}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EF] bg-white px-3 py-1.5 text-xs font-medium text-[#0B2545] hover:border-[#1D4ED8] disabled:opacity-50"
            >
              {exporting === "docx" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
              ) : (
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              Unduh Word (.docx)
            </button>
            <button
              type="button"
              disabled={exporting !== null}
              onClick={() => handleExport("pdf")}
              className="btn-tactile inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {exporting === "pdf" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
              ) : (
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              Unduh PDF (.pdf)
            </button>
          </div>
        </div>

        {notice && (
          <div
            role={notice.type === "error" ? "alert" : "status"}
            className={`rounded-lg border px-3.5 py-2 text-xs ${
              notice.type === "error"
                ? "border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]"
                : "border-[#A7F3D0] bg-[#ECFDF5] font-medium text-[#047857]"
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Header Fields */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#475569]">
              Nama Kantor / Firma
            </label>
            <input
              type="text"
              value={firmName}
              onChange={(e) => setFirmName(e.target.value)}
              className="w-full rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-1.5 text-xs text-[#0B2545]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#475569]">
              Penanggung Jawab (PIC)
            </label>
            <input
              type="text"
              value={picName}
              onChange={(e) => setPicName(e.target.value)}
              className="w-full rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-1.5 text-xs text-[#0B2545]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#475569]">
              Status Tagihan
            </label>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "Draf" | "Terkirim" | "Lunas")
              }
              className="w-full rounded-lg border border-[#DCE4EF] bg-white px-3 py-1.5 text-xs text-[#0B2545]"
            >
              <option value="Draf">Draf</option>
              <option value="Terkirim">Terkirim</option>
              <option value="Lunas">Lunas</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#475569]">
              Nama Klien / Debitor
            </label>
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="PT Klien Nusantara"
              className="w-full rounded-lg border border-[#DCE4EF] bg-white px-3 py-1.5 text-xs text-[#0B2545]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#475569]">
              Perkara / Ruang Lingkup Jasa
            </label>
            <input
              type="text"
              value={matterTitle}
              onChange={(e) => setMatterTitle(e.target.value)}
              placeholder="Pendampingan PKPU / Retainer Legal"
              className="w-full rounded-lg border border-[#DCE4EF] bg-white px-3 py-1.5 text-xs text-[#0B2545]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                Tgl Terbit
              </label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2 py-1.5 text-xs text-[#0B2545]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                Jatuh Tempo
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2 py-1.5 text-xs text-[#0B2545]"
              />
            </div>
          </div>
        </div>

        {/* Line Items */}
        <div className="space-y-2 border-t border-[#DCE4EF] pt-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#0B2545]">
              Rincian Pos Tagihan
            </p>
            <button
              type="button"
              onClick={() =>
                setItems((prev) => [
                  ...prev,
                  {
                    id: `item-${Date.now()}`,
                    description: "",
                    category: "Jasa Konsultasi",
                    qty: 1,
                    unitPrice: 0,
                  },
                ])
              }
              className="inline-flex items-center gap-1 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8]"
            >
              <Plus className="h-3 w-3" strokeWidth={2} />
              Tambah Pos
            </button>
          </div>

          {items.map((it) => (
            <div
              key={it.id}
              className="grid grid-cols-1 gap-2 rounded-lg border border-[#DCE4EF] bg-[#F8FAFC] p-2.5 sm:grid-cols-12"
            >
              <input
                type="text"
                value={it.description}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((x) =>
                      x.id === it.id ? { ...x, description: e.target.value } : x
                    )
                  )
                }
                placeholder="Uraian jasa / biaya..."
                className="rounded border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs sm:col-span-5"
              />
              <select
                value={it.category}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((x) =>
                      x.id === it.id ? { ...x, category: e.target.value } : x
                    )
                  )
                }
                className="rounded border border-[#DCE4EF] bg-white px-2 py-1.5 text-xs sm:col-span-3"
              >
                {FEE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={it.qty}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((x) =>
                      x.id === it.id
                        ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) }
                        : x
                    )
                  )
                }
                className="rounded border border-[#DCE4EF] bg-white px-2 py-1.5 text-xs sm:col-span-1"
              />
              <input
                type="number"
                min={0}
                value={it.unitPrice}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((x) =>
                      x.id === it.id
                        ? { ...x, unitPrice: Math.max(0, Number(e.target.value) || 0) }
                        : x
                    )
                  )
                }
                placeholder="Nominal Rp"
                className="rounded border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs sm:col-span-2"
              />
              <div className="flex items-center justify-end sm:col-span-1">
                <button
                  type="button"
                  disabled={items.length <= 1}
                  onClick={() =>
                    setItems((prev) => prev.filter((x) => x.id !== it.id))
                  }
                  className="rounded p-1 text-[#64748B] hover:text-[#BE123C] disabled:opacity-30"
                  aria-label="Hapus pos"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Tax & Totals */}
        <div className="grid grid-cols-1 gap-4 border-t border-[#DCE4EF] pt-4 sm:grid-cols-2">
          <div className="space-y-2.5">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                Tarif PPN Berlaku
              </label>
              <div className="inline-flex rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] p-0.5">
                {([0, 11, 12] as const).map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setPpnRate(rate)}
                    className={`rounded-md px-3 py-1 text-xs font-semibold ${
                      ppnRate === rate
                        ? "bg-[#1D4ED8] text-white"
                        : "text-[#475569]"
                    }`}
                  >
                    {rate}%
                  </button>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#475569]">
              <input
                type="checkbox"
                checked={showPph23Note}
                onChange={(e) => setShowPph23Note(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#1D4ED8]"
              />
              <span>Sertakan catatan informasi pemotongan PPh 23 (2%)</span>
            </label>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#475569]">
                Informasi Rekening Pembayaran
              </label>
              <input
                type="text"
                value={bankInfo}
                onChange={(e) => setBankInfo(e.target.value)}
                className="w-full rounded-lg border border-[#DCE4EF] bg-white px-3 py-1.5 text-xs text-[#0B2545]"
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 space-y-2 text-xs">
            <div className="flex justify-between text-[#475569]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#0B2545]">
                {formatRp(subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-[#475569]">
              <span>PPN ({ppnRate}%)</span>
              <span className="font-semibold text-[#0B2545]">
                {formatRp(ppnAmount)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#BFDBFE] pt-2 text-sm font-bold text-[#0B2545]">
              <span>Total Tagihan</span>
              <span className="text-[#1D4ED8]">{formatRp(grandTotal)}</span>
            </div>
            <p className="pt-1 text-[11px] italic text-[#475569]">
              Terbilang: {toTerbilangRupiah(grandTotal)}
            </p>
          </div>
        </div>
      </div>

      {/* Saved Invoice Ledger */}
      {ledger.length > 0 && (
        <div className="rounded-xl border border-[#DCE4EF] bg-white p-5 space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0B2545]">
            Daftar Tagihan Tersimpan ({ledger.length})
          </h4>
          <div className="divide-y divide-[#DCE4EF] rounded-lg border border-[#DCE4EF]">
            {ledger.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#0B2545]">
                    {inv.invoiceNumber} — {inv.clientName}
                  </p>
                  <p className="text-[11px] text-[#475569]">
                    {inv.matterTitle} · Jatuh tempo {inv.dueDate} ·{" "}
                    <strong>{formatRp(inv.total)}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                      inv.status === "Lunas"
                        ? "bg-[#ECFDF5] text-[#047857]"
                        : inv.status === "Terkirim"
                          ? "bg-[#EFF6FF] text-[#1D4ED8]"
                          : "bg-[#F1F5F9] text-[#475569]"
                    }`}
                  >
                    {inv.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleExport("pdf", inv)}
                    className="rounded border border-[#DCE4EF] px-2 py-1 text-[11px] font-medium text-[#0B2545] hover:border-[#1D4ED8]"
                  >
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      persistLedger(ledger.filter((x) => x.id !== inv.id))
                    }
                    className="rounded p-1 text-[#64748B] hover:text-[#BE123C]"
                    aria-label="Hapus invoice"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
