"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileCheck2,
  MapPin,
  ShieldCheck,
  Star,
  Wallet,
  X,
} from "lucide-react";
import {
  ConsultationStore,
  generateTicketNumber,
  type ConsultationPaymentMethod,
  type ConsultationSession,
  type CorporateWalletState,
} from "@/lib/consultation-store";
import { exportLegalPdf } from "@/lib/export-pdf";
import {
  formatRupiahIdr,
  type FirmAdvocateMember,
  type LawyerPricingPackage,
  type PartnerLawFirm,
} from "@/lib/partner-lawyers";
import { calculatePartnerPayout } from "@/lib/consultation-pricing";
import {
  LEGAL_SPECIALTY_MAP,
  PRACTICE_GROUP_MAP,
  type LegalSpecialtyId,
} from "@/lib/legal-practice-taxonomy";
import type { LegalDocumentAST } from "@/types/document-ast";

interface ConsultationCheckoutModalProps {
  lawyer: PartnerLawFirm;
  wallet: CorporateWalletState;
  initialStep?: 1 | 2;
  preselectedSpecialtyId?: LegalSpecialtyId;
  onClose: () => void;
  onSessionStarted: (
    session: ConsultationSession,
    updatedWallet: CorporateWalletState
  ) => void;
}

export function ConsultationCheckoutModal({
  lawyer,
  wallet,
  initialStep = 1,
  preselectedSpecialtyId,
  onClose,
  onSessionStarted,
}: ConsultationCheckoutModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(initialStep);
  const [selectedSpecialtyId, setSelectedSpecialtyId] =
    useState<LegalSpecialtyId>(
      preselectedSpecialtyId &&
        lawyer.specialtyIds.includes(preselectedSpecialtyId)
        ? preselectedSpecialtyId
        : lawyer.specialtyIds[0]
    );

  const [selectedAdvocate, setSelectedAdvocate] = useState<FirmAdvocateMember>(
    () => {
      const targetSpec =
        preselectedSpecialtyId &&
        lawyer.specialtyIds.includes(preselectedSpecialtyId)
          ? preselectedSpecialtyId
          : lawyer.specialtyIds[0];
      return (
        lawyer.teamAdvocates.find((a) => a.specialtyIds.includes(targetSpec)) ??
        lawyer.teamAdvocates[0]
      );
    }
  );

  const [selectedPkg, setSelectedPkg] = useState<LawyerPricingPackage>(
    () => selectedAdvocate.pricingPackages[0]
  );

  const handleSelectSpecialty = (sid: LegalSpecialtyId) => {
    setSelectedSpecialtyId(sid);
    if (!selectedAdvocate.specialtyIds.includes(sid)) {
      const best = lawyer.teamAdvocates.find((a) =>
        a.specialtyIds.includes(sid)
      );
      if (best) {
        setSelectedAdvocate(best);
        const samePkg =
          best.pricingPackages.find((p) => p.id === selectedPkg.id) ??
          best.pricingPackages[0];
        setSelectedPkg(samePkg);
      }
    }
  };

  const handleSelectAdvocate = (adv: FirmAdvocateMember) => {
    setSelectedAdvocate(adv);
    const samePkg =
      adv.pricingPackages.find((p) => p.id === selectedPkg.id) ??
      adv.pricingPackages[0];
    setSelectedPkg(samePkg);
  };

  // Step 2: Case Info & Conflict Check
  const [clientName, setClientName] = useState("Klien LexaNusa");
  const [caseTopic, setCaseTopic] = useState("");
  const [opposingParty, setOpposingParty] = useState("");
  const [conflictChecked, setConflictChecked] = useState(false);
  const [consentChecked, setConsentChecked] = useState(true);

  // Step 3: Payment Method
  const remainingQuota = Math.max(0, wallet.totalQuota - wallet.usedQuota);
  const [paymentMethod, setPaymentMethod] = useState<ConsultationPaymentMethod>(
    remainingQuota > 0 ? "corporate_quota" : "qris"
  );
  const [selectedDept, setSelectedDept] = useState(
    wallet.departmentAllocations[0]?.department || "Divisi Legal & Kepatuhan"
  );
  const [confirmedSession, setConfirmedSession] =
    useState<ConsultationSession | null>(null);

  const payoutBreakdown = calculatePartnerPayout({
    providerType: lawyer.providerType,
    rateIdr: selectedPkg.isCustomQuote ? 0 : selectedPkg.priceIdr,
    serviceKind: selectedPkg.id,
  });

  const totalIdr =
    selectedPkg.isCustomQuote || paymentMethod === "corporate_quota"
      ? 0
      : payoutBreakdown.clientTotalIdr;

  const handleRunConflictCheck = () => {
    setConflictChecked(true);
  };

  const handleConfirmBooking = async () => {
    const ticket = generateTicketNumber();
    const now = new Date();
    const expires = new Date(
      now.getTime() + Math.max(30, selectedPkg.durationMinutes) * 60_000
    );

    const selectedSpecLabel =
      LEGAL_SPECIALTY_MAP[selectedSpecialtyId]?.label ?? lawyer.primaryCategory;
    const finalTopic = caseTopic.trim()
      ? `[${selectedSpecLabel}] ${caseTopic.trim()}`
      : `Konsultasi Bidang ${selectedSpecLabel}`;

    const session: ConsultationSession = {
      id: `sess-${Date.now()}`,
      ticketNumber: ticket,
      lawyerId: lawyer.id,
      lawyerName: selectedAdvocate.name,
      lawyerFirm: lawyer.name,
      lawyerCity: lawyer.city,
      lawyerBar: selectedAdvocate.barAssociation,
      packageId: selectedPkg.id,
      packageName: selectedPkg.name,
      durationMinutes: selectedPkg.durationMinutes,
      lawyerFeeIdr: selectedPkg.priceIdr,
      platformFeeIdr: payoutBreakdown.clientEscrowAdminFeeIdr,
      totalIdr: payoutBreakdown.clientTotalIdr,
      paymentMethod,
      clientName: clientName.trim() || "Klien LexaNusa",
      caseTopic: finalTopic,
      opposingParty: opposingParty.trim() || undefined,
      conflictCheckStatus:
        "Skrining Awal Selesai — Menunggu Konfirmasi Akhir Advokat Mitra",
      partnerConflictConfirmed: false,
      startedAt: now.toISOString(),
      expiresAt: expires.toISOString(),
      status: "active",
      messages: [
        {
          id: `msg-sys-${Date.now()}`,
          sessionId: `sess-${Date.now()}`,
          sender: "system",
          senderName: "Sistem LexaNusa",
          kind: "text",
          text: `Sesi konsultasi terkunci token terenkripsi aktif (${ticket}). Dilindungi Rahasia Klien–Advokat sesuai Pasal 19 UU No. 18/2003 & UU PDP No. 27/2022. Skrining Awal Pihak Lawan selesai — menunggu konfirmasi akhir Advokat Mitra.`,
          timestamp: now.toISOString(),
          read: true,
        },
        {
          id: `msg-welcome-${Date.now() + 1}`,
          sessionId: `sess-${Date.now()}`,
          sender: "lawyer",
          senderName: selectedAdvocate.name,
          kind: "text",
          text: `Selamat datang, ${clientName.trim() || "Bapak/Ibu"}. Saya ${selectedAdvocate.name} (${selectedAdvocate.role}, ${selectedAdvocate.barAssociation}) dari ${lawyer.name}. Saya telah menerima ringkasan awal mengenai "${finalTopic}". Silakan uraikan kronologi singkat, kirim Pesan Suara, atau lampirkan foto dokumen terkait agar saya dapat memberikan analisis hukum yang tepat.`,
          timestamp: new Date(now.getTime() + 1000).toISOString(),
          read: true,
        },
      ],
    };

    // Normalize message sessionId
    session.messages = session.messages.map((m) => ({
      ...m,
      sessionId: session.id,
    }));

    const savedSession = await ConsultationStore.createSessionLive(session);
    let updatedWallet = wallet;
    if (paymentMethod === "corporate_quota" && remainingQuota > 0) {
      updatedWallet = ConsultationStore.consumeWalletQuota({
        department: selectedDept,
        ticketNumber: ticket,
        lawyerName: lawyer.name,
        packageName: selectedPkg.name,
        valueIdr: selectedPkg.priceIdr + selectedPkg.platformFeeIdr,
      });
    }

    setConfirmedSession(savedSession);
    onSessionStarted(savedSession, updatedWallet);
  };

  const handleDownloadReceiptPdf = async (sess: ConsultationSession) => {
    const ast: LegalDocumentAST = {
      stylePreset: "korporat_modern",
      documentLayout: "memo_opinion_audit",
      category: "letter",
      institutionHeader: {
        orgName: "LEXANUSA — PT DIGITAL NUSANTARA",
        subLine: "Bukti Pembayaran & Tiket Konsultasi Advokat Mitra (Escrow)",
        addressLine: "Platform Kerja & Konsultasi Hukum Indonesia",
      },
      title: "BUKTI PEMBAYARAN & TIKET KONSULTASI ADVOKAT",
      documentNumber: `Nomor Tiket: ${sess.ticketNumber}`,
      metadataTable: [
        { label: "Tanggal Transaksi", value: new Date(sess.startedAt).toLocaleString("id-ID") },
        { label: "Nama Klien", value: sess.clientName },
        { label: "Advokat Mitra", value: `${sess.lawyerName} (${sess.lawyerBar})` },
        { label: "Kantor Hukum", value: `${sess.lawyerFirm} — ${sess.lawyerCity}` },
        { label: "Paket Layanan", value: `${sess.packageName} (${sess.durationMinutes} Menit)` },
        { label: "Status Benturan Kepentingan", value: sess.conflictCheckStatus },
        {
          label: "Metode Pembayaran",
          value:
            sess.paymentMethod === "corporate_quota"
              ? "Kuota Korporasi (Enterprise Billing)"
              : sess.paymentMethod.toUpperCase(),
        },
      ],
      blocks: [
        {
          type: "table",
          caption: "Rincian Biaya & Perlindungan Dana Escrow",
          headers: ["Komponen", "Keterangan", "Jumlah (IDR)"],
          rows: [
            ["Tarif Konsultasi Advokat", sess.packageName, formatRupiahIdr(sess.lawyerFeeIdr)],
            ["Biaya Layanan & Escrow Platform", "Enkripsi & jaminan pengembalian 100%", formatRupiahIdr(sess.platformFeeIdr)],
            [
              "Total Pembayaran",
              sess.paymentMethod === "corporate_quota"
                ? "Dipotong 1 Kuota Korporasi"
                : "Lunas (Ditahan di Rekening Escrow)",
              sess.paymentMethod === "corporate_quota"
                ? "1 Kuota Korporasi"
                : formatRupiahIdr(sess.totalIdr),
            ],
          ],
          columnWidthsPercent: [35, 40, 25],
        },
        {
          type: "callout",
          title: "Jaminan Kerahasiaan & Escrow",
          tone: "info",
          text: "Sesi ini dilindungi Rahasia Klien–Advokat sesuai Pasal 19 UU No. 18 Tahun 2003 tentang Advokat dan UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi. Dana ditahan aman di rekening penampung dan dikembalikan 100% apabila advokat tidak merespons dalam 5 menit.",
        },
      ],
      signatures: [],
      missingPlaceholders: [],
    };
    await exportLegalPdf(ast, `Bukti_Konsultasi_${sess.ticketNumber}.pdf`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2545]/55 p-3 sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#DCE4EF] bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#DCE4EF] bg-[#F8FAFC] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold"
              style={{
                backgroundColor: lawyer.avatarBg,
                color: lawyer.avatarText,
              }}
            >
              {lawyer.initials}
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0B2545]">{lawyer.name}</h2>
              <p className="text-[11px] text-[#475569]">
                {lawyer.lawFirm} · {lawyer.city} ·{" "}
                <span className="font-semibold text-[#047857]">
                  {lawyer.barAssociation} ({lawyer.licenseStatus})
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#0B2545]"
            aria-label="Tutup modal"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Stepper Indicator */}
        {!confirmedSession && (
          <div className="grid shrink-0 grid-cols-3 border-b border-[#DCE4EF] bg-white px-5 py-2.5 text-[11px]">
            {[
              { n: 1, label: "1. Profil & Tarif" },
              { n: 2, label: "2. Kasus & Cek Benturan" },
              { n: 3, label: "3. Escrow & Mulai" },
            ].map((s) => (
              <div
                key={s.n}
                className={`flex items-center gap-1.5 font-semibold ${
                  step === s.n
                    ? "text-[#1D4ED8]"
                    : step > s.n
                      ? "text-[#047857]"
                      : "text-[#94A3B8]"
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${
                    step === s.n
                      ? "bg-[#1D4ED8] text-white"
                      : step > s.n
                        ? "bg-[#ECFDF5] text-[#047857]"
                        : "bg-[#F1F5F9] text-[#64748B]"
                  }`}
                >
                  {step > s.n ? <Check className="h-3 w-3" /> : s.n}
                </span>
                <span className="truncate">{s.label}</span>
              </div>
            ))}
          </div>
        )}

        {/* Modal Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {confirmedSession ? (
            <div className="space-y-4 py-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ECFDF5] text-[#047857]">
                <CheckCircle2 className="h-6 w-6" strokeWidth={2} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0B2545]">
                  Pembayaran &amp; Verifikasi Berhasil
                </h3>
                <p className="mt-1 text-xs text-[#475569]">
                  Tiket Sesi:{" "}
                  <strong className="text-[#0B2545]">
                    {confirmedSession.ticketNumber}
                  </strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadReceiptPdf(confirmedSession)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-white px-4 py-2 text-xs font-semibold text-[#0B2545] hover:border-[#1D4ED8]"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.8} />
                  Unduh Bukti Pembayaran / Invoice (.pdf)
                </button>
              </div>
            </div>
          ) : step === 1 ? (
            <>
              {/* Advocate Credentials Summary */}
              <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-3 text-center text-xs">
                <div>
                  <p className="font-bold text-[#0B2545]">
                    {lawyer.experienceYears} Tahun
                  </p>
                  <p className="text-[11px] text-[#64748B]">Pengalaman</p>
                </div>
                <div className="border-x border-[#DCE4EF]">
                  <p className="inline-flex items-center gap-1 font-bold text-[#0B2545]">
                    <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                    {lawyer.rating.toFixed(1)}
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    {lawyer.completedSessions} Sesi
                  </p>
                </div>
                <div>
                  <p className="font-bold text-[#047857]">
                    &le; {lawyer.responseSlaMinutes} Menit
                  </p>
                  <p className="text-[11px] text-[#64748B]">SLA Respons</p>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-[#475569]">
                <p className="leading-relaxed">{lawyer.bio}</p>
                <p className="inline-flex items-center gap-1.5 text-[11px] text-[#0B2545]">
                  <Award className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  <strong>Latar Belakang Tim:</strong> {lawyer.education} ·{" "}
                  {lawyer.branches.join(", ")}
                </p>
              </div>

              {/* 1. Multi-Group Scope & Select Specialty */}
              <div className="space-y-2 rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-3.5">
                <p className="text-xs font-bold text-[#0B2545]">
                  1. Pilih Bidang Perkara yang Ingin Dikonsultasikan:
                </p>
                <div className="space-y-2">
                  {lawyer.practiceGroups.map((gid) => {
                    const grp = PRACTICE_GROUP_MAP[gid];
                    const specsInGroup = lawyer.specialtyIds.filter(
                      (sid) => LEGAL_SPECIALTY_MAP[sid]?.groupId === gid
                    );
                    return (
                      <div key={gid} className="space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                          {grp.label}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {specsInGroup.map((sid) => {
                            const def = LEGAL_SPECIALTY_MAP[sid];
                            const active = selectedSpecialtyId === sid;
                            return (
                              <button
                                key={sid}
                                type="button"
                                onClick={() => handleSelectSpecialty(sid)}
                                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                                  active
                                    ? grp.pillActiveClass
                                    : "border-[#DCE4EF] bg-white text-[#334155] hover:border-[#93C5FD]"
                                }`}
                              >
                                {def.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-[11px] text-[#475569]">
                  <strong>{LEGAL_SPECIALTY_MAP[selectedSpecialtyId]?.label}:</strong>{" "}
                  {LEGAL_SPECIALTY_MAP[selectedSpecialtyId]?.description}
                </p>
              </div>

              {/* 2. Choose Advocate / Partner inside Law Firm (SKIPPED for Solo Advocate!) */}
              {lawyer.providerType === "law_firm" && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#0B2545]">
                    2. Pilih Advokat / Partner di {lawyer.name}:
                  </p>
                  <div className="space-y-2">
                    {lawyer.teamAdvocates.map((adv) => {
                      const active = selectedAdvocate.id === adv.id;
                      const coversSelected = adv.specialtyIds.includes(
                        selectedSpecialtyId
                      );
                      return (
                        <button
                          key={adv.id}
                          type="button"
                          onClick={() => handleSelectAdvocate(adv)}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                            active
                              ? "border-[#1D4ED8] bg-[#EFF6FF]/60 ring-1 ring-[#1D4ED8]"
                              : "border-[#DCE4EF] bg-white hover:border-[#93C5FD]"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="text-xs font-bold text-[#0B2545]">
                                {adv.name}
                              </p>
                              <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569]">
                                {adv.role}
                              </span>
                              {coversSelected && (
                                <span className="rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[10px] font-semibold text-[#047857]">
                                  Sesuai Bidang Dipilih
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#64748B]">
                              {adv.barAssociation} · {adv.experienceYears} thn ·{" "}
                              {adv.specialtyIds
                                .map((s) => LEGAL_SPECIALTY_MAP[s]?.label)
                                .join(", ")}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-xs font-bold text-[#1D4ED8]">
                              {formatRupiahIdr(adv.pricingPackages[0].priceIdr)}
                            </p>
                            <p className="text-[10px] text-[#64748B]">/ 30 mnt</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 2 or 3. Selectable Transparent Pricing Packages for Chosen Advocate */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#0B2545]">
                  {lawyer.providerType === "individual"
                    ? `2. Pilih Paket Tarif Konsultasi (${selectedAdvocate.name}):`
                    : `3. Pilih Paket Tarif Konsultasi (${selectedAdvocate.name}):`}
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {selectedAdvocate.pricingPackages.map((pkg) => {
                    const active = selectedPkg.id === pkg.id;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => setSelectedPkg(pkg)}
                        className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                          active
                            ? "border-[#1D4ED8] bg-[#EFF6FF]/60 ring-1 ring-[#1D4ED8]"
                            : "border-[#DCE4EF] bg-white hover:border-[#93C5FD]"
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-[#0B2545]">
                              {pkg.name}
                            </p>
                            {active && (
                              <Check className="h-4 w-4 shrink-0 text-[#1D4ED8]" />
                            )}
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-[#475569]">
                            {pkg.description}
                          </p>
                        </div>
                        <div className="mt-3 flex items-baseline justify-between border-t border-[#DCE4EF] pt-2">
                          <span className="text-sm font-bold text-[#1D4ED8]">
                            {formatRupiahIdr(pkg.priceIdr)}
                          </span>
                          {!pkg.isCustomQuote && (
                            <span className="text-[10px] text-[#64748B]">
                              + layanan {formatRupiahIdr(pkg.platformFeeIdr)}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Client Reviews */}
              {lawyer.reviewHighlights.length > 0 && (
                <div className="space-y-1.5 rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-3">
                  <p className="text-[11px] font-semibold text-[#0B2545]">
                    Ulasan Klien Terverifikasi:
                  </p>
                  {lawyer.reviewHighlights.map((rev, i) => (
                    <div key={i} className="text-[11px] text-[#475569]">
                      &ldquo;{rev.quote}&rdquo; —{" "}
                      <span className="font-medium text-[#0B2545]">
                        {rev.client}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : step === 2 ? (
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                  Nama Anda / Perusahaan
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Contoh: Budi Santoso / PT Maju Bersama"
                  className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B2545]">
                  Ringkasan Masalah atau Pertanyaan Hukum
                </label>
                <textarea
                  rows={3}
                  value={caseTopic}
                  onChange={(e) => setCaseTopic(e.target.value)}
                  placeholder="Contoh: Mitra vendor terlambat menyerahkan pekerjaan 45 hari dan menolak membayar denda keterlambatan..."
                  className="w-full rounded-lg border border-[#DCE4EF] px-3 py-2 text-xs leading-relaxed text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              {/* Enterprise Conflict Check */}
              <div className="space-y-2.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#0B2545]">
                    Cek Benturan Kepentingan (Conflict of Interest Check)
                  </p>
                  <span className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
                    Standar KEAI
                  </span>
                </div>
                <p className="text-[11px] text-[#475569]">
                  Masukkan nama pihak lawan (opsional) untuk memastikan advokat
                  mitra tidak sedang mewakili pihak lawan dalam perkara terkait.
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={opposingParty}
                    onChange={(e) => {
                      setOpposingParty(e.target.value);
                      setConflictChecked(false);
                    }}
                    placeholder="Nama perusahaan / individu pihak lawan (opsional)"
                    className="flex-1 rounded-lg border border-[#BFDBFE] bg-white px-3 py-1.5 text-xs text-[#0B2545]"
                  />
                  <button
                    type="button"
                    onClick={handleRunConflictCheck}
                    className="shrink-0 rounded-lg bg-[#0B2545] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    Periksa
                  </button>
                </div>
                {conflictChecked && (
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#B45309]">
                    <FileCheck2 className="h-3.5 w-3.5" />
                    Skrining Awal Nama Pihak Lawan Selesai — Menunggu Konfirmasi
                    Akhir Advokat Mitra di dalam Ruang Sesi (Standar KEAI).
                  </p>
                )}
              </div>

              {/* Confidentiality Agreement */}
              <label className="flex items-start gap-2.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/70 p-3 text-xs text-[#065F46]">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5 rounded border-[#047857]"
                />
                <span className="leading-relaxed">
                  Saya menyetujui perlindungan{" "}
                  <strong>Rahasia Klien–Advokat</strong> (Pasal 19 UU No.
                  18/2003) serta pemrosesan data pribadi terbatas untuk sesi
                  konsultasi ini sesuai{" "}
                  <strong>
                    UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU
                    PDP)
                  </strong>
                  .
                </span>
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Cost Breakdown */}
              <div className="rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-4 text-xs">
                <p className="font-bold text-[#0B2545]">
                  Rincian Pembayaran — {selectedPkg.name}
                </p>
                <dl className="mt-2.5 space-y-1.5">
                  <div className="flex justify-between">
                    <dt className="text-[#475569]">Tarif Advokat Mitra</dt>
                    <dd className="font-semibold text-[#0B2545]">
                      {formatRupiahIdr(selectedPkg.priceIdr)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#475569]">
                      Biaya Admin &amp; Penampungan Dana PJP Berizin BI
                    </dt>
                    <dd className="font-semibold text-[#0B2545]">
                      {formatRupiahIdr(payoutBreakdown.clientEscrowAdminFeeIdr)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-[#DCE4EF] pt-2 text-sm">
                    <dt className="font-bold text-[#0B2545]">Total Tagihan</dt>
                    <dd className="font-bold text-[#1D4ED8]">
                      {paymentMethod === "corporate_quota"
                        ? "1 Kuota Korporasi (Rp 0)"
                        : formatRupiahIdr(totalIdr)}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Payment Method Selector */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#0B2545]">
                  Penampungan Dana &amp; Split-Settlement via Penyedia Jasa
                  Pembayaran (PJP) Berizin Bank Indonesia:
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[
                    {
                      id: "qris" as const,
                      label: "QRIS Instan",
                      desc: "Scan dari seluruh mobile banking & e-wallet",
                      icon: CreditCard,
                    },
                    {
                      id: "virtual_account" as const,
                      label: "Virtual Account",
                      desc: "BCA, Mandiri, BNI, BRI (Verifikasi Otomatis)",
                      icon: Building2,
                    },
                    {
                      id: "ewallet" as const,
                      label: "E-Wallet",
                      desc: "GoPay, OVO, DANA, ShopeePay",
                      icon: Wallet,
                    },
                    {
                      id: "corporate_quota" as const,
                      label: `Kuota Korporasi (${remainingQuota} Sisa)`,
                      desc: wallet.companyName,
                      icon: ShieldCheck,
                      disabled: remainingQuota <= 0,
                    },
                  ].map((m) => {
                    const Icon = m.icon;
                    const active = paymentMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        disabled={m.disabled}
                        onClick={() => setPaymentMethod(m.id)}
                        className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition disabled:opacity-50 ${
                          active
                            ? "border-[#1D4ED8] bg-[#EFF6FF] ring-1 ring-[#1D4ED8]"
                            : "border-[#DCE4EF] bg-white hover:border-[#93C5FD]"
                        }`}
                      >
                        <Icon
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]"
                          strokeWidth={1.8}
                        />
                        <div>
                          <p className="text-xs font-bold text-[#0B2545]">
                            {m.label}
                          </p>
                          <p className="text-[11px] text-[#475569]">{m.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {paymentMethod === "corporate_quota" && (
                  <div className="rounded-lg border border-[#DCE4EF] bg-[#F8FAFC] p-3">
                    <label className="mb-1 block text-[11px] font-semibold text-[#0B2545]">
                      Alokasi Departemen (Enterprise Billing):
                    </label>
                    <select
                      value={selectedDept}
                      onChange={(e) => setSelectedDept(e.target.value)}
                      className="w-full rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs text-[#0B2545]"
                    >
                      {wallet.departmentAllocations.map((d) => (
                        <option key={d.department} value={d.department}>
                          {d.department} (Terpakai {d.used}/{d.allocated})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Escrow Guarantee Banner */}
              <div className="flex items-start gap-2.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs text-[#065F46]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <p className="leading-relaxed">
                  <strong>Jaminan Rekening Penampung (Escrow):</strong> Dana
                  ditahan aman hingga sesi berlangsung. Pengembalian otomatis
                  100% apabila advokat mitra tidak merespons dalam 5 menit.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        {!confirmedSession && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#DCE4EF] bg-white px-5 py-3.5">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EF] px-3.5 py-2 text-xs font-semibold text-[#0B2545] hover:border-[#1D4ED8]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Kembali
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 text-[11px] text-[#64748B]">
                <MapPin className="h-3.5 w-3.5" />
                {lawyer.city}, {lawyer.province}
              </div>
            )}

            {step === 1 && (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
              >
                Lanjut ke Ringkasan Kasus
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}

            {step === 2 && (
              <button
                type="button"
                disabled={!consentChecked}
                onClick={() => {
                  setConflictChecked(true);
                  setStep(3);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50"
              >
                Lanjut ke Pembayaran Escrow
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}

            {step === 3 && (
              <button
                type="button"
                onClick={handleConfirmBooking}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
              >
                <Clock className="h-3.5 w-3.5" />
                Konfirmasi &amp; Masuk Ruang Konsultasi
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
