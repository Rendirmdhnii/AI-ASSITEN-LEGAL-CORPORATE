"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Calculator,
  Check,
  Download,
  FileText,
  Loader2,
  Receipt,
} from "lucide-react";
import { exportLegalDocx } from "@/lib/export-docx";
import { exportLegalPdf } from "@/lib/export-pdf";
import type { LegalDocumentAST } from "@/types/document-ast";

type PropertyTxType =
  | "jual_beli"
  | "hibah_non_sedarah"
  | "waris_hibah_sedarah"
  | "tukar_inbreng"
  | "apht";

type FeeSplitMode = "50_50" | "pembeli" | "penjual";

const NPOPTKP_PRESETS = [
  { id: "umum_80", label: "Umum / Nasional (Rp 80.000.000)", value: 80_000_000 },
  {
    id: "dki_rumah_pertama",
    label: "DKI Jakarta Rumah Pertama / Khusus (Rp 250.000.000)",
    value: 250_000_000,
  },
  {
    id: "waris_300",
    label: "Waris / Hibah Wasiat Sedarah (Rp 300.000.000)",
    value: 300_000_000,
  },
  { id: "custom", label: "Ubah Manual Sesuai Perda Setempat", value: 80_000_000 },
];

function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(safe);
}

function calcUujnCeilingRate(nilai: number): { rate: number; label: string } {
  if (nilai <= 100_000_000) {
    return { rate: 0.025, label: "Maks. 2,5% (nilai s.d. Rp 100 juta — Pasal 36 UUJN)" };
  }
  if (nilai <= 1_000_000_000) {
    return {
      rate: 0.015,
      label: "Maks. 1,5% (nilai > Rp 100 juta s.d. Rp 1 miliar — Pasal 36 UUJN)",
    };
  }
  return { rate: 0.01, label: "Maks. 1% (nilai di atas Rp 1 miliar — Pasal 36 UUJN)" };
}

interface NotarisTaxCalculatorProps {
  onSendToInvoice?: (summary: {
    clientName: string;
    matterTitle: string;
    items: { desc: string; amount: number }[];
  }) => void;
}

export function NotarisTaxCalculator({
  onSendToInvoice,
}: NotarisTaxCalculatorProps) {
  const [txType, setTxType] = useState<PropertyTxType>("jual_beli");
  const [clientName, setClientName] = useState("");
  const [objectDesc, setObjectDesc] = useState("SHM Tanah & Bangunan");
  const [nilaiTransaksi, setNilaiTransaksi] = useState<number>(1_500_000_000);
  const [njop, setNjop] = useState<number>(1_200_000_000);
  const [npoptkpPreset, setNpoptkpPreset] = useState<string>("umum_80");
  const [npoptkpValue, setNpoptkpValue] = useState<number>(80_000_000);
  const [pphRatePercent, setPphRatePercent] = useState<number>(2.5);
  const [biayaPengecekanBpn, setBiayaPengecekanBpn] = useState<number>(50_000);
  const [feeSplit, setFeeSplit] = useState<FeeSplitMode>("50_50");
  const [honorPercent, setHonorPercent] = useState<number>(0.75);

  const [exporting, setExporting] = useState<"pdf" | "docx" | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [sentToInvoice, setSentToInvoice] = useState(false);

  const handleTxTypeChange = (next: PropertyTxType) => {
    setTxType(next);
    if (next === "waris_hibah_sedarah") {
      setPphRatePercent(0);
      setNpoptkpPreset("waris_300");
      setNpoptkpValue(300_000_000);
    } else if (next === "apht") {
      setPphRatePercent(0);
    } else {
      setPphRatePercent(2.5);
      if (npoptkpPreset === "waris_300") {
        setNpoptkpPreset("umum_80");
        setNpoptkpValue(80_000_000);
      }
    }
  };

  const calc = useMemo(() => {
    const safeNilai = Math.max(0, Number(nilaiTransaksi) || 0);
    const safeNjop = Math.max(0, Number(njop) || 0);
    const dpp = Math.max(safeNilai, safeNjop);
    const safeNpoptkp = Math.max(0, Number(npoptkpValue) || 0);

    const isApht = txType === "apht";
    const pphFinal = isApht ? 0 : Math.round((safeNilai * pphRatePercent) / 100);
    const bphtbBase = Math.max(0, dpp - safeNpoptkp);
    const bphtb = isApht ? 0 : Math.round(bphtbBase * 0.05);

    // Estimasi PNBP BPN: Balik Nama = (1/1000 * Nilai/NJOP) + Rp50.000; APHT HT-el tiered estimasi
    const pnbpPendaftaran = isApht
      ? safeNilai <= 250_000_000
        ? 50_000
        : safeNilai <= 1_000_000_000
          ? 200_000
          : safeNilai <= 10_000_000_000
            ? 2_500_000
            : 25_000_000
      : Math.round(dpp / 1000) + 50_000;

    const pnbpTotal = pnbpPendaftaran + Math.max(0, biayaPengecekanBpn);

    const uujnCeiling = calcUujnCeilingRate(dpp);
    const ppatCeilingAmount = Math.round(dpp * 0.01);
    const uujnCeilingAmount = Math.round(dpp * uujnCeiling.rate);
    const estimasiHonor = Math.round((dpp * Math.max(0, honorPercent)) / 100);

    const honorPenjual =
      feeSplit === "penjual"
        ? estimasiHonor
        : feeSplit === "50_50"
          ? Math.round(estimasiHonor / 2)
          : 0;
    const honorPembeli = estimasiHonor - honorPenjual;

    const totalPenjual = pphFinal + honorPenjual;
    const totalPembeli = bphtb + pnbpTotal + honorPembeli;
    const grandTotal = totalPenjual + totalPembeli;

    return {
      dpp,
      pphFinal,
      bphtbBase,
      bphtb,
      pnbpPendaftaran,
      pnbpTotal,
      uujnCeiling,
      uujnCeilingAmount,
      ppatCeilingAmount,
      estimasiHonor,
      honorPenjual,
      honorPembeli,
      totalPenjual,
      totalPembeli,
      grandTotal,
    };
  }, [
    txType,
    nilaiTransaksi,
    njop,
    npoptkpValue,
    pphRatePercent,
    biayaPengecekanBpn,
    feeSplit,
    honorPercent,
  ]);

  const buildProformaAST = (): LegalDocumentAST => {
    const today = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    const txLabelMap: Record<PropertyTxType, string> = {
      jual_beli: "Jual Beli Tanah & Bangunan (AJB)",
      hibah_non_sedarah: "Hibah (Non-Sedarah Lurus)",
      waris_hibah_sedarah: "Waris / Hibah Sedarah Lurus",
      tukar_inbreng: "Tukar Menukar / Inbreng",
      apht: "Pemberian Hak Tanggungan (APHT / HT-el)",
    };

    return {
      stylePreset: "korporat_modern",
      category: "letter",
      title: "RINCIAN ESTIMASI PAJAK PROPERTI & BIAYA AKTA (PROFORMA)",
      subtitle: txLabelMap[txType],
      metadataTable: [
        { label: "Tanggal Estimasi", value: today },
        { label: "Nama Klien / Pihak", value: clientName.trim() || "[Nama Klien]" },
        { label: "Objek Transaksi", value: objectDesc.trim() || "[Objek Properti]" },
        { label: "Nilai Transaksi", value: formatRupiah(nilaiTransaksi) },
        { label: "NJOP", value: formatRupiah(njop) },
        {
          label: "Dasar Pengenaan Pajak (Tertinggi)",
          value: formatRupiah(calc.dpp),
        },
        { label: "NPOPTKP Acuan", value: formatRupiah(npoptkpValue) },
      ],
      blocks: [
        {
          type: "heading_section",
          text: "A. Rincian Estimasi Beban Penjual / Pemberi Hak",
          level: 2,
        },
        {
          type: "table",
          headers: ["Komponen Biaya", "Dasar Perhitungan", "Estimasi (IDR)"],
          rows: [
            [
              `PPh Final (${pphRatePercent}%)`,
              `${pphRatePercent}% x ${formatRupiah(nilaiTransaksi)}`,
              formatRupiah(calc.pphFinal),
            ],
            [
              "Bagian Honorarium Akta",
              feeSplit === "50_50"
                ? "50% dari estimasi honorarium"
                : feeSplit === "penjual"
                  ? "100% ditanggung Penjual"
                  : "0% (ditanggung Pembeli)",
              formatRupiah(calc.honorPenjual),
            ],
            [
              "Total Estimasi Pihak Penjual",
              "Sebelum biaya tambahan/tunggakan PBB bila ada",
              formatRupiah(calc.totalPenjual),
            ],
          ],
          columnWidthsPercent: [38, 37, 25],
        },
        {
          type: "heading_section",
          text: "B. Rincian Estimasi Beban Pembeli / Penerima Hak",
          level: 2,
        },
        {
          type: "table",
          headers: ["Komponen Biaya", "Dasar Perhitungan", "Estimasi (IDR)"],
          rows: [
            [
              "BPHTB (5%)",
              txType === "apht"
                ? "Tidak dikenakan pada APHT"
                : `5% x (${formatRupiah(calc.dpp)} - ${formatRupiah(npoptkpValue)})`,
              formatRupiah(calc.bphtb),
            ],
            [
              "Estimasi PNBP Pendaftaran BPN",
              txType === "apht"
                ? "Estimasi PNBP HT-el BPN"
                : "(1/1000 x DPP) + Rp 50.000",
              formatRupiah(calc.pnbpPendaftaran),
            ],
            [
              "PNBP Pengecekan Sertifikat",
              "Tarif layanan informasi/pengecekan BPN",
              formatRupiah(biayaPengecekanBpn),
            ],
            [
              "Bagian Honorarium Akta",
              `${honorPercent}% x ${formatRupiah(calc.dpp)} (Batas atas PPAT 1% = ${formatRupiah(calc.ppatCeilingAmount)})`,
              formatRupiah(calc.honorPembeli),
            ],
            [
              "Total Estimasi Pihak Pembeli",
              "Total beban pajak, PNBP & bagian honorarium",
              formatRupiah(calc.totalPembeli),
            ],
          ],
          columnWidthsPercent: [38, 37, 25],
        },
        {
          type: "callout",
          title: "Catatan Penting & Plafon Regulasi",
          tone: "info",
          text: `Plafon honorarium Notaris sesuai ${calc.uujnCeiling.label} adalah ${formatRupiah(calc.uujnCeilingAmount)}, sedangkan plafon honorarium PPAT sesuai Peraturan Jabatan PPAT (maks. 1%) adalah ${formatRupiah(calc.ppatCeilingAmount)}. Seluruh angka di atas merupakan estimasi indikatif; nilai pajak dan PNBP final mengikuti validasi resmi DJP, Bapenda setempat, dan Kantor Pertanahan (BPN).`,
        },
      ],
      signatures: [
        {
          roleLabel: "Disiapkan oleh",
          organization: "Kantor Notaris & PPAT",
          name: "[Nama Notaris / PPAT]",
          title: "Notaris & Pejabat Pembuat Akta Tanah",
        },
        {
          roleLabel: "Diketahui oleh",
          name: clientName.trim() || "[Nama Klien]",
          title: "Pihak Pemohon / Klien",
        },
      ],
      missingPlaceholders: [],
    };
  };

  const handleExport = async (fmt: "pdf" | "docx") => {
    setExporting(fmt);
    setExportError(null);
    try {
      const ast = buildProformaAST();
      const base = `estimasi-pajak-akta-${(clientName || "properti").toLowerCase().replace(/\s+/g, "-")}`;
      if (fmt === "pdf") {
        await exportLegalPdf(ast, `${base}.pdf`);
      } else {
        await exportLegalDocx(ast, `${base}.docx`);
      }
    } catch (err) {
      console.error("[NotarisTaxCalculator] export failed:", err);
      setExportError(
        "Berkas estimasi belum berhasil diunduh. Silakan coba kembali."
      );
    } finally {
      setExporting(null);
    }
  };

  const handleSendInvoice = () => {
    const items = [
      {
        desc: `Honorarium Jasa Akta (${objectDesc || "Properti"})`,
        amount: calc.estimasiHonor,
      },
      {
        desc: "Estimasi PNBP Pendaftaran & Pengecekan BPN",
        amount: calc.pnbpTotal,
      },
    ];
    if (calc.pphFinal > 0) {
      items.push({ desc: `Titipan/Estimasi PPh Final (${pphRatePercent}%)`, amount: calc.pphFinal });
    }
    if (calc.bphtb > 0) {
      items.push({ desc: "Titipan/Estimasi BPHTB (5%)", amount: calc.bphtb });
    }

    try {
      window.localStorage.setItem(
        "lexanusa_pending_invoice_draft_v1",
        JSON.stringify({
          clientName: clientName.trim() || "Klien Transaksi Properti",
          matterTitle: `Estimasi Pajak & Biaya Akta — ${objectDesc}`,
          items,
          createdAt: new Date().toISOString(),
        })
      );
    } catch {
      // ignore storage errors
    }

    onSendToInvoice?.({
      clientName: clientName.trim() || "Klien Transaksi Properti",
      matterTitle: `Estimasi Pajak & Biaya Akta — ${objectDesc}`,
      items,
    });
    setSentToInvoice(true);
    setTimeout(() => setSentToInvoice(false), 3000);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#DCE4EF] bg-white p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFFBEB] text-[#B45309] ring-1 ring-[#FDE68A]">
            <Calculator className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#0B2545]">
              Kalkulator Estimasi Pajak Properti &amp; Biaya Akta
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#475569]">
              Hitung cepat estimasi PPh Final, BPHTB (menggunakan nilai tertinggi antara
              Nilai Transaksi vs NJOP), PNBP BPN, serta batas atas honorarium Pasal 36
              UUJN &amp; PPAT (maks. 1%).
            </p>
          </div>
        </div>
      </div>

      {exportError && (
        <div className="flex items-center gap-2 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-4 py-2.5 text-xs text-[#BE123C]">
          <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span>{exportError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Input Form */}
        <div className="space-y-4 rounded-xl border border-[#DCE4EF] bg-white p-5 lg:col-span-6">
          <h3 className="text-sm font-semibold text-[#0B2545]">
            Parameter Transaksi
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#0B2545]">
                Jenis Transaksi / Akta
              </label>
              <select
                value={txType}
                onChange={(e) =>
                  handleTxTypeChange(e.target.value as PropertyTxType)
                }
                className="w-full rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
              >
                <option value="jual_beli">Jual Beli Tanah &amp; Bangunan (AJB)</option>
                <option value="hibah_non_sedarah">Hibah (Non-Sedarah Lurus)</option>
                <option value="waris_hibah_sedarah">
                  Waris / Hibah Sedarah Lurus (PPh 0%)
                </option>
                <option value="tukar_inbreng">Tukar Menukar / Inbreng</option>
                <option value="apht">APHT / Pembebanan Hak Tanggungan</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#0B2545]">
                Nama Klien (Opsional)
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Contoh: Bpk. Budi Santoso"
                className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#0B2545]">
              Keterangan Objek Properti
            </label>
            <input
              type="text"
              value={objectDesc}
              onChange={(e) => setObjectDesc(e.target.value)}
              placeholder="Contoh: SHM No. 1420/Kebayoran Baru Luas 180 m2"
              className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#0B2545]">
                Nilai Transaksi / Plafon HT (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={10_000_000}
                value={nilaiTransaksi}
                onChange={(e) => setNilaiTransaksi(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-xs font-medium text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
              />
              <p className="mt-0.5 text-[11px] text-[#64748B]">
                {formatRupiah(nilaiTransaksi)}
              </p>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#0B2545]">
                NJOP PBB (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={10_000_000}
                value={njop}
                onChange={(e) => setNjop(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-xs font-medium text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
              />
              <p className="mt-0.5 text-[11px] text-[#64748B]">
                {formatRupiah(njop)}
              </p>
            </div>
          </div>

          {txType !== "apht" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#0B2545]">
                  Preset NPOPTKP Daerah
                </label>
                <select
                  value={npoptkpPreset}
                  onChange={(e) => {
                    const id = e.target.value;
                    setNpoptkpPreset(id);
                    const found = NPOPTKP_PRESETS.find((p) => p.id === id);
                    if (found && id !== "custom") {
                      setNpoptkpValue(found.value);
                    }
                  }}
                  className="w-full rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                >
                  {NPOPTKP_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#0B2545]">
                  Nilai NPOPTKP (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5_000_000}
                  value={npoptkpValue}
                  onChange={(e) => {
                    setNpoptkpPreset("custom");
                    setNpoptkpValue(Number(e.target.value) || 0);
                  }}
                  className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#0B2545]">
                Tarif PPh Final (%)
              </label>
              <input
                type="number"
                min={0}
                max={10}
                step={0.5}
                disabled={txType === "apht"}
                value={pphRatePercent}
                onChange={(e) => setPphRatePercent(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-xs text-[#0B2545] disabled:bg-[#F4F7FB]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#0B2545]">
                Honorarium Akta (%)
              </label>
              <input
                type="number"
                min={0}
                max={2.5}
                step={0.05}
                value={honorPercent}
                onChange={(e) => setHonorPercent(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-xs text-[#0B2545]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#0B2545]">
                Pembagian Biaya Akta
              </label>
              <select
                value={feeSplit}
                onChange={(e) => setFeeSplit(e.target.value as FeeSplitMode)}
                className="w-full rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-2.5 py-2 text-xs text-[#0B2545]"
              >
                <option value="50_50">Bagi 50% : 50%</option>
                <option value="pembeli">Pembeli 100%</option>
                <option value="penjual">Penjual 100%</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#0B2545]">
              Biaya Pengecekan Sertifikat BPN (Rp)
            </label>
            <input
              type="number"
              min={0}
              step={25_000}
              value={biayaPengecekanBpn}
              onChange={(e) => setBiayaPengecekanBpn(Number(e.target.value) || 0)}
              className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-xs text-[#0B2545]"
            />
          </div>
        </div>

        {/* Right: Results Breakdown */}
        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-xl border border-[#DCE4EF] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE4EF] pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                  Dasar Pengenaan Pajak (Tertinggi: Transaksi vs NJOP)
                </p>
                <p className="mt-0.5 text-lg font-bold text-[#0B2545]">
                  {formatRupiah(calc.dpp)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-[#64748B]">Total Gabungan</p>
                <p className="text-lg font-bold text-[#1D4ED8]">
                  {formatRupiah(calc.grandTotal)}
                </p>
              </div>
            </div>

            {/* Penjual vs Pembeli Split Cards */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB]/70 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B45309]">
                  Estimasi Pihak Penjual
                </p>
                <p className="mt-1 text-lg font-bold text-[#0B2545]">
                  {formatRupiah(calc.totalPenjual)}
                </p>
                <dl className="mt-2.5 space-y-1 border-t border-[#FDE68A] pt-2 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-[#475569]">PPh Final ({pphRatePercent}%)</dt>
                    <dd className="font-medium text-[#0B2545]">
                      {formatRupiah(calc.pphFinal)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#475569]">Bagian Biaya Akta</dt>
                    <dd className="font-medium text-[#0B2545]">
                      {formatRupiah(calc.honorPenjual)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF]/70 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                  Estimasi Pihak Pembeli
                </p>
                <p className="mt-1 text-lg font-bold text-[#0B2545]">
                  {formatRupiah(calc.totalPembeli)}
                </p>
                <dl className="mt-2.5 space-y-1 border-t border-[#BFDBFE] pt-2 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-[#475569]">BPHTB (5%)</dt>
                    <dd className="font-medium text-[#0B2545]">
                      {formatRupiah(calc.bphtb)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#475569]">PNBP BPN + Cek</dt>
                    <dd className="font-medium text-[#0B2545]">
                      {formatRupiah(calc.pnbpTotal)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#475569]">Bagian Biaya Akta</dt>
                    <dd className="font-medium text-[#0B2545]">
                      {formatRupiah(calc.honorPembeli)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Statutory Honorarium Ceilings */}
            <div className="mt-4 rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] p-3 text-xs text-[#475569]">
              <p className="font-semibold text-[#0B2545]">
                Acuan Batas Atas Honorarium Regulasi:
              </p>
              <ul className="mt-1.5 space-y-1">
                <li>
                  • Plafon Notaris ({calc.uujnCeiling.label}):{" "}
                  <strong className="text-[#0B2545]">
                    {formatRupiah(calc.uujnCeilingAmount)}
                  </strong>
                </li>
                <li>
                  • Plafon PPAT (maks. 1% nilai transaksi):{" "}
                  <strong className="text-[#0B2545]">
                    {formatRupiah(calc.ppatCeilingAmount)}
                  </strong>
                </li>
                <li>
                  • Estimasi honorarium terpilih ({honorPercent}%):{" "}
                  <strong className="text-[#1D4ED8]">
                    {formatRupiah(calc.estimasiHonor)}
                  </strong>
                </li>
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#DCE4EF] pt-4">
              <button
                type="button"
                disabled={exporting !== null}
                onClick={() => handleExport("pdf")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B2545] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                {exporting === "pdf" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" strokeWidth={1.8} />
                )}
                Unduh Proforma PDF
              </button>
              <button
                type="button"
                disabled={exporting !== null}
                onClick={() => handleExport("docx")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B2545] hover:border-[#1D4ED8] hover:text-[#1D4ED8] disabled:opacity-60"
              >
                {exporting === "docx" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileText className="h-3.5 w-3.5" strokeWidth={1.8} />
                )}
                Unduh Word (.docx)
              </button>
              <button
                type="button"
                onClick={handleSendInvoice}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-2 text-xs font-semibold text-[#047857] hover:bg-[#D1FAE5]"
              >
                {sentToInvoice ? (
                  <>
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                    Tersimpan untuk Invoice
                  </>
                ) : (
                  <>
                    <Receipt className="h-3.5 w-3.5" strokeWidth={1.8} />
                    Kirim ke Pembuat Invoice
                  </>
                )}
              </button>
            </div>

            <p className="mt-3 text-[11px] leading-relaxed text-[#64748B]">
              Perhitungan bersifat estimasi indikatif untuk membantu transparansi biaya
              awal kepada klien. Nilai pajak final mengikuti validasi DJP/Bapenda dan
              peraturan daerah setempat.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
