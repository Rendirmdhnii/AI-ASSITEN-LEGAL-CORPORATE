"use client";

import React, { useState } from "react";
import {
  Building2,
  CheckCircle2,
  Download,
  Scale,
  Upload,
  User,
  Wallet,
  X,
} from "lucide-react";
import {
  ConsultationStore,
  type AdvocateApplicationRecord,
  type CorporateWalletState,
} from "@/lib/consultation-store";
import { formatRupiahIdr } from "@/lib/partner-lawyers";
import {
  PRACTICE_GROUPS,
  derivePracticeGroups,
  getSpecialtiesByGroup,
  LEGAL_SPECIALTY_MAP,
  type LegalSpecialtyId,
} from "@/lib/legal-practice-taxonomy";
import {
  CONSULTATION_FEE_SCHEDULE,
  calculatePartnerPayout,
} from "@/lib/consultation-pricing";
import { triggerBlobDownload } from "@/lib/safe-download";

export function CorporateWalletModal({
  wallet,
  onClose,
}: {
  wallet: CorporateWalletState;
  onClose: () => void;
}) {
  const remaining = Math.max(0, wallet.totalQuota - wallet.usedQuota);

  const handleExportCsv = () => {
    const headers = [
      "Tanggal",
      "Departemen",
      "Nomor Tiket",
      "Advokat Mitra",
      "Paket",
      "Nilai (IDR)",
    ];
    const rows = wallet.usageLog.map((u) =>
      [u.date, u.department, u.ticketNumber, u.lawyerName, u.packageName, u.valueIdr]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv = `\uFEFF${headers.join(",")}\n${rows.join("\n")}`;
    triggerBlobDownload(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
      "rekap-kuota-konsultasi-korporasi.csv"
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2545]/55 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#DCE4EF] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#DCE4EF] bg-[#F8FAFC] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8]">
              <Wallet className="h-4 w-4" strokeWidth={1.8} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0B2545]">
                Dompet Kuota Korporasi (Enterprise Billing)
              </h2>
              <p className="text-[11px] text-[#475569]">{wallet.companyName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#E2E8F0]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3.5">
              <p className="text-[11px] font-medium text-[#1D4ED8]">
                Sisa Kuota Aktif
              </p>
              <p className="mt-1 text-xl font-bold text-[#0B2545]">
                {remaining} Sesi
              </p>
            </div>
            <div className="rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-3.5">
              <p className="text-[11px] font-medium text-[#475569]">
                Terpakai Bulan Ini
              </p>
              <p className="mt-1 text-xl font-bold text-[#0B2545]">
                {wallet.usedQuota} / {wallet.totalQuota}
              </p>
            </div>
            <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-3.5">
              <p className="text-[11px] font-medium text-[#047857]">
                Pagu Anggaran Bulanan
              </p>
              <p className="mt-1 text-base font-bold text-[#0B2545]">
                {formatRupiahIdr(wallet.monthlyBudgetIdr)}
              </p>
            </div>
          </div>

          {/* Department Allocations */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#0B2545]">
              Alokasi Kuota per Departemen
            </p>
            <div className="space-y-2">
              {wallet.departmentAllocations.map((d) => {
                const pct = Math.round((d.used / Math.max(1, d.allocated)) * 100);
                return (
                  <div
                    key={d.department}
                    className="rounded-lg border border-[#DCE4EF] bg-white p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B2545]">
                        <Building2 className="h-3.5 w-3.5 text-[#1D4ED8]" />
                        {d.department}
                      </span>
                      <span className="text-[11px] text-[#475569]">
                        Terpakai {d.used} dari {d.allocated} sesi
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                      <div
                        className="h-full rounded-full bg-[#1D4ED8]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Usage Log */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[#0B2545]">
                Riwayat Pemakaian Kuota Korporasi
              </p>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EF] px-2.5 py-1 text-[11px] font-semibold text-[#0B2545] hover:border-[#1D4ED8]"
              >
                <Download className="h-3 w-3" />
                Unduh Rekap Excel (.csv)
              </button>
            </div>
            <div className="overflow-x-auto rounded-lg border border-[#DCE4EF]">
              <table className="w-full text-left text-[11px]">
                <thead className="border-b border-[#DCE4EF] bg-[#F4F7FB] text-[#475569]">
                  <tr>
                    <th className="px-3 py-2">Tanggal</th>
                    <th className="px-3 py-2">Departemen</th>
                    <th className="px-3 py-2">Advokat Mitra</th>
                    <th className="px-3 py-2 text-right">Nilai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4EF]">
                  {wallet.usageLog.map((u) => (
                    <tr key={u.id}>
                      <td className="px-3 py-2 text-[#475569]">{u.date}</td>
                      <td className="px-3 py-2 font-medium text-[#0B2545]">
                        {u.department}
                      </td>
                      <td className="px-3 py-2 text-[#475569]">
                        {u.lawyerName}
                        <div className="text-[10px] text-[#94A3B8]">
                          {u.ticketNumber}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-[#0B2545]">
                        {formatRupiahIdr(u.valueIdr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PartnerOnboardingModal({ onClose }: { onClose: () => void }) {
  const [providerType, setProviderType] = useState<"law_firm" | "individual">(
    "individual"
  );
  const [lawFirmName, setLawFirmName] = useState("");
  const [teamSize, setTeamSize] = useState("3");
  const [fullName, setFullName] = useState("");
  const [barAssociation, setBarAssociation] = useState("PERADI");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [city, setCity] = useState("");
  const [selectedSpecialtyIds, setSelectedSpecialtyIds] = useState<
    LegalSpecialtyId[]
  >(["korporasi", "perdata"]);
  const [rate30, setRate30] = useState(120_000);
  const [rate60, setRate60] = useState(220_000);
  const [bankAccountInfo, setBankAccountInfo] = useState("");
  const [ktpaFileName, setKtpaFileName] = useState("");
  const [basFileName, setBasFileName] = useState("");
  const [ktpaFile, setKtpaFile] = useState<File | null>(null);
  const [basFile, setBasFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<AdvocateApplicationRecord | null>(
    null
  );

  const toggleSpec = (sid: LegalSpecialtyId) => {
    setSelectedSpecialtyIds((prev) =>
      prev.includes(sid) ? prev.filter((x) => x !== sid) : [...prev, sid]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !licenseNumber.trim() || !city.trim() || submitting)
      return;
    setSubmitting(true);
    try {
      let ktpaUrl: string | undefined;
      let basUrl: string | undefined;

      if (ktpaFile) {
        const up = await ConsultationStore.uploadConsultationMedia({
          file: ktpaFile,
          sessionId: "onboarding-ktpa",
          kind: "onboarding",
        });
        ktpaUrl = up?.url;
      }
      if (basFile) {
        const up = await ConsultationStore.uploadConsultationMedia({
          file: basFile,
          sessionId: "onboarding-bas",
          kind: "onboarding",
        });
        basUrl = up?.url;
      }

      const finalSpecs: LegalSpecialtyId[] =
        selectedSpecialtyIds.length > 0 ? selectedSpecialtyIds : ["perdata"];
      const practiceGroups = derivePracticeGroups(finalSpecs);
      const specLabels = finalSpecs
        .map((id) => LEGAL_SPECIALTY_MAP[id]?.label || id)
        .join(", ");

      const rec = await ConsultationStore.submitApplicationLive({
        providerType,
        fullName: fullName.trim(),
        barAssociation,
        licenseNumber: licenseNumber.trim(),
        city: city.trim(),
        specialties: specLabels,
        proposedRate30: rate30,
        proposedRate60: rate60,
        bankAccountInfo: bankAccountInfo.trim(),
        ktpaFileName: ktpaFileName || undefined,
        basFileName: basFileName || undefined,
        ktpaUrl,
        basUrl,
        lawFirmName:
          providerType === "law_firm"
            ? lawFirmName.trim() || "Kantor Hukum Mitra"
            : "Praktik Mandiri",
        practiceGroups,
        specialtyIds: finalSpecs,
      });
      setSubmitted(rec);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2545]/55 p-4">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#DCE4EF] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#DCE4EF] bg-[#F8FAFC] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8]">
              <Scale className="h-4 w-4" strokeWidth={1.8} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0B2545]">
                Gabung Menjadi Advokat Mitra LexaNusa
              </h2>
              <p className="text-[11px] text-[#475569]">
                Khusus Advokat berizin resmi (UU No. 18 Tahun 2003)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#E2E8F0]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {submitted ? (
            <div className="space-y-3 py-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ECFDF5] text-[#047857]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-[#0B2545]">
                Pendaftaran Mitra Diterima
              </h3>
              <p className="mx-auto max-w-md text-xs leading-relaxed text-[#475569]">
                Terima kasih, <strong>{submitted.fullName}</strong>. Status
                pendaftaran Anda:{" "}
                <span className="rounded bg-[#FFFBEB] px-2 py-0.5 font-semibold text-[#B45309]">
                  {submitted.status}
                </span>
                . Tim verifikasi KTPA &amp; Berita Acara Sumpah (BAS) LexaNusa
                akan menghubungi Anda dalam 2 hari kerja.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Tutup
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-[#0B2545]">
                    Nama Lengkap &amp; Gelar
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Adi Nugroho, S.H., M.H."
                    className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-[#0B2545]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#0B2545]">
                    Organisasi Advokat
                  </label>
                  <select
                    value={barAssociation}
                    onChange={(e) => setBarAssociation(e.target.value)}
                    className="w-full rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2 text-[#0B2545]"
                  >
                    <option value="PERADI">PERADI</option>
                    <option value="KAI">KAI</option>
                    <option value="AAI">AAI</option>
                    <option value="IKAPI">IKAPI (Kurator / Pengurus)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#0B2545]">
                    Nomor KTPA / NIA
                  </label>
                  <input
                    type="text"
                    required
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    placeholder="Nomor kartu advokat aktif"
                    className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-[#0B2545]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#0B2545]">
                    Kota Domisili Praktik
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Contoh: Surabaya, Jawa Timur"
                    className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-[#0B2545]"
                  />
                </div>
              </div>

              {/* 2-Card Provider Type Selector */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setProviderType("individual")}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                    providerType === "individual"
                      ? "border-[#0F766E] bg-[#F0FDFA] ring-1 ring-[#0F766E]"
                      : "border-[#DCE4EF] bg-white hover:border-[#99F6E4]"
                  }`}
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0F766E] text-white">
                    <User className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#0B2545]">
                      Advokat Perseorangan
                    </p>
                    <p className="text-[11px] text-[#475569]">
                      Praktik Mandiri · tarif konsultasi langsung.
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setProviderType("law_firm")}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                    providerType === "law_firm"
                      ? "border-[#1D4ED8] bg-[#EFF6FF] ring-1 ring-[#1D4ED8]"
                      : "border-[#DCE4EF] bg-white hover:border-[#93C5FD]"
                  }`}
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1D4ED8] text-white">
                    <Building2 className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#0B2545]">
                      Kantor Hukum (Law Firm)
                    </p>
                    <p className="text-[11px] text-[#475569]">
                      Tim multi-advokat &amp; multi-spesialisasi.
                    </p>
                  </div>
                </button>
              </div>

              {providerType === "law_firm" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-semibold text-[#0B2545]">
                      Nama Kantor Hukum / Law Firm
                    </label>
                    <input
                      type="text"
                      required
                      value={lawFirmName}
                      onChange={(e) => setLawFirmName(e.target.value)}
                      placeholder="Contoh: Nusantara Corporate & Dispute Partners"
                      className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-[#0B2545]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#0B2545]">
                      Jumlah Advokat
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={teamSize}
                      onChange={(e) => setTeamSize(e.target.value)}
                      className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-[#0B2545]"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2 rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-3">
                <label className="block font-semibold text-[#0B2545]">
                  Cakupan Kelompok Bidang &amp; Spesialisasi (Pilih 1 atau lebih)
                </label>
                <div className="space-y-2.5">
                  {PRACTICE_GROUPS.map((grp) => (
                    <div key={grp.id} className="space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                        {grp.label}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {getSpecialtiesByGroup(grp.id).map((sp) => {
                          const checked = selectedSpecialtyIds.includes(sp.id);
                          return (
                            <button
                              key={sp.id}
                              type="button"
                              onClick={() => toggleSpec(sp.id)}
                              className={`rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                                checked
                                  ? grp.pillActiveClass
                                  : "border-[#DCE4EF] bg-white text-[#334155] hover:border-[#93C5FD]"
                              }`}
                            >
                              {sp.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-[#0B2545]">
                    Usulan Tarif 30 Menit (Rp)
                  </label>
                  <input
                    type="number"
                    min={50_000}
                    step={10_000}
                    value={rate30}
                    onChange={(e) => setRate30(Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-[#0B2545]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#0B2545]">
                    Usulan Tarif 60 Menit (Rp)
                  </label>
                  <input
                    type="number"
                    min={100_000}
                    step={10_000}
                    value={rate60}
                    onChange={(e) => setRate60(Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-[#0B2545]"
                  />
                </div>
              </div>

              {/* Live Earnings Simulator & Platform Technology Fee Schedule */}
              {(() => {
                const sim30 = calculatePartnerPayout({
                  providerType,
                  rateIdr: rate30,
                  serviceKind: "chat_30",
                });
                const sim60 = calculatePartnerPayout({
                  providerType,
                  rateIdr: rate60,
                  serviceKind: "chat_60",
                });
                return (
                  <div className="space-y-3 rounded-xl border border-[#BFDBFE] bg-[#F8FAFC] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#0B2545]">
                        Simulasi Honorarium Bersih &amp; Biaya Teknologi Platform
                      </p>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          providerType === "law_firm"
                            ? "bg-[#EFF6FF] text-[#1D4ED8]"
                            : "bg-[#F0FDFA] text-[#0F766E]"
                        }`}
                      >
                        {providerType === "law_firm"
                          ? "Kantor Hukum (Law Firm): 78% Mitra · 22% Biaya Platform"
                          : "Advokat Perseorangan: 75% Mitra · 25% Biaya Platform"}
                      </span>
                    </div>

                    {/* Live 30 & 60 min calculations */}
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className="rounded-lg border border-[#DCE4EF] bg-white p-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                          Estimasi Sesi 30 Menit ({formatRupiahIdr(rate30)})
                        </p>
                        <p className="mt-1 text-sm font-bold text-[#047857]">
                          {formatRupiahIdr(sim30.partnerNetIdr)}{" "}
                          <span className="text-[10px] font-semibold text-[#475569]">
                            bersih ({sim30.partnerSharePct}%)
                          </span>
                        </p>
                        <p className="text-[10px] text-[#64748B]">
                          Biaya Platform ({sim30.platformFeePct}%):{" "}
                          {formatRupiahIdr(sim30.platformFeeIdr)}
                        </p>
                      </div>
                      <div className="rounded-lg border border-[#DCE4EF] bg-white p-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                          Estimasi Sesi 60 Menit ({formatRupiahIdr(rate60)})
                        </p>
                        <p className="mt-1 text-sm font-bold text-[#047857]">
                          {formatRupiahIdr(sim60.partnerNetIdr)}{" "}
                          <span className="text-[10px] font-semibold text-[#475569]">
                            bersih ({sim60.partnerSharePct}%)
                          </span>
                        </p>
                        <p className="text-[10px] text-[#64748B]">
                          Biaya Platform ({sim60.platformFeePct}%):{" "}
                          {formatRupiahIdr(sim60.platformFeeIdr)}
                        </p>
                      </div>
                    </div>

                    {/* 3-Row Skema Pembayaran & Biaya Teknologi Platform Table */}
                    <div className="overflow-hidden rounded-lg border border-[#DCE4EF] bg-white">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-[#F1F5F9] text-[#475569]">
                          <tr>
                            <th className="px-2.5 py-1.5 font-semibold">
                              Skema Layanan
                            </th>
                            <th className="px-2.5 py-1.5 text-right font-semibold">
                              Bagian Mitra
                            </th>
                            <th className="px-2.5 py-1.5 text-right font-semibold">
                              Biaya Platform
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                          <tr>
                            <td className="px-2.5 py-1.5 text-[#0B2545]">
                              {CONSULTATION_FEE_SCHEDULE.individual.label}
                            </td>
                            <td className="px-2.5 py-1.5 text-right font-bold text-[#047857]">
                              {CONSULTATION_FEE_SCHEDULE.individual.partnerSharePct}% Mitra
                            </td>
                            <td className="px-2.5 py-1.5 text-right font-semibold text-[#475569]">
                              {CONSULTATION_FEE_SCHEDULE.individual.platformFeePct}% Biaya Teknologi Platform
                            </td>
                          </tr>
                          <tr>
                            <td className="px-2.5 py-1.5 text-[#0B2545]">
                              {CONSULTATION_FEE_SCHEDULE.law_firm.label}
                            </td>
                            <td className="px-2.5 py-1.5 text-right font-bold text-[#047857]">
                              {CONSULTATION_FEE_SCHEDULE.law_firm.partnerSharePct}% Mitra
                            </td>
                            <td className="px-2.5 py-1.5 text-right font-semibold text-[#475569]">
                              {CONSULTATION_FEE_SCHEDULE.law_firm.platformFeePct}% Biaya Teknologi Platform
                            </td>
                          </tr>
                          <tr>
                            <td className="px-2.5 py-1.5 text-[#0B2545]">
                              {CONSULTATION_FEE_SCHEDULE.doc_review_corporate.label}
                            </td>
                            <td className="px-2.5 py-1.5 text-right font-bold text-[#047857]">
                              {CONSULTATION_FEE_SCHEDULE.doc_review_corporate.partnerSharePct}% Mitra
                            </td>
                            <td className="px-2.5 py-1.5 text-right font-semibold text-[#475569]">
                              {CONSULTATION_FEE_SCHEDULE.doc_review_corporate.platformFeePct}% Biaya Teknologi Platform
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    <p className="text-[11px] leading-relaxed text-[#475569]">
                      Mitra bebas menentukan tarif konsultasi sendiri. Biaya
                      Layanan Teknologi Platform mencakup akuisisi &amp;
                      distribusi klien, infrastruktur ruang konsultasi
                      multimedia, sistem Escrow, serta otomasi pencatatan dan
                      pencairan honorarium.
                    </p>
                  </div>
                );
              })()}

              {/* KTPA & BAS Upload */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#93C5FD] bg-[#EFF6FF]/60 p-3 text-[#1D4ED8] hover:bg-[#EFF6FF]">
                  <Upload className="h-4 w-4 shrink-0" />
                  <span className="truncate font-medium">
                    {ktpaFileName || "Unggah Pindai KTPA Aktif"}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setKtpaFile(f);
                      setKtpaFileName(f?.name || "");
                    }}
                  />
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#93C5FD] bg-[#EFF6FF]/60 p-3 text-[#1D4ED8] hover:bg-[#EFF6FF]">
                  <Upload className="h-4 w-4 shrink-0" />
                  <span className="truncate font-medium">
                    {basFileName || "Unggah Berita Acara Sumpah (BAS)"}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setBasFile(f);
                      setBasFileName(f?.name || "");
                    }}
                  />
                </label>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-[#0B2545]">
                  Rekening Pencairan Honorarium
                </label>
                <input
                  type="text"
                  required
                  value={bankAccountInfo}
                  onChange={(e) => setBankAccountInfo(e.target.value)}
                  placeholder="Contoh: Bank Mandiri a.n. Adi Nugroho"
                  className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-[#0B2545]"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-[#1D4ED8] py-2.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
              >
                Kirim Pendaftaran Mitra Advokat
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
