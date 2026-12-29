import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Check,
  Landmark,
  Scale,
  ShieldCheck,
  User,
  Wallet,
} from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import {
  CLIENT_ESCROW_ADMIN_FEE_IDR,
  CONSULTATION_FEE_SCHEDULE,
} from "@/lib/consultation-pricing";
import { formatRupiahIdr } from "@/lib/partner-lawyers";

export const metadata = {
  title: "Paket & Monetisasi Enterprise — LexaNusa",
  description:
    "Skema langganan berkelanjutan untuk Praktisi, Kantor Hukum, Korporasi, dan Instansi Pemerintahan, serta transparansi bagi hasil Konsultasi Advokat Mitra.",
};

const TIERS = [
  {
    id: "pro",
    name: "Praktisi & Junior (Pro)",
    badge: "Untuk Advokat Mandiri & Associate",
    price: "Rp 149.000",
    period: "/ bulan",
    highlight: false,
    icon: User,
    description:
      "Dirancang bagi advokat perseorangan, junior associate, notaris/PPAT mandiri, dan pelaku usaha yang membutuhkan penyusunan berkas presisi setiap hari.",
    features: [
      "35 Draf Presisi Tinggi per bulan (Standar Kementerian / Law Firm / UUJN)",
      "2 Naskah Akademik Multi-Bab (Standar BPHN UU 12/2011) per bulan",
      "Mode Cepat tak terbatas untuk riset & revisi harian",
      "Smart Pre-Flight Data Intake + Auto-Isi dari PDF / Word / Foto",
      "Export PDF Vektor Resmi & Microsoft Word (.docx) siap cetak",
      "Verifikasi Dasar Hukum & Gerbang Anti-Halusinasi Regulasi RI",
    ],
    ctaLabel: "Mulai Paket Pro",
    ctaHref: "/workspace",
  },
  {
    id: "lawfirm",
    name: "Kantor Hukum (Law Firm Team)",
    badge: "Paling Populer · Hingga 5 Advokat",
    price: "Rp 749.000",
    period: "/ bulan",
    highlight: true,
    icon: Scale,
    description:
      "Ruang kerja kolaboratif untuk Kantor Hukum, Partner & Associate yang menangani litigasi, korporasi, PKPU, hingga konsultasi klien daring.",
    features: [
      "200 Draf Presisi Tinggi per bulan lintas 7 ruang kerja hukum",
      "10 Naskah Akademik & Legal Opinion Multi-Bab per bulan",
      "Multi-Workspace Tim (hingga 5 akun Advokat/Partner)",
      "Profil Terverifikasi di Direktori Konsultasi (Skema 78% Mitra / 22% Platform)",
      "Telaah Redline Risiko Kontrak & Alternatif Klausul Negosiasi",
      "Jejak Audit Tim & Riwayat Ekspor Terpusat",
    ],
    ctaLabel: "Aktifkan Paket Kantor Hukum",
    ctaHref: "/workspace?inst=lawfirm&mode=pro",
  },
  {
    id: "enterprise",
    name: "Korporasi & Instansi (Enterprise Dedicated)",
    badge: "Dedicated Infrastructure & SLA",
    price: "Mulai Rp 3.500.000",
    period: "/ bulan",
    highlight: false,
    icon: Building2,
    description:
      "Solusi penuh tata kelola untuk Divisi Legal Perusahaan, BUMN, Kementerian/Pemda, dan Lembaga Audit dengan kebutuhan kedaulatan data tinggi.",
    features: [
      "Opsi Private Dedicated Server (Data Center Indonesia)",
      "Single Sign-On (SSO) & Kontrol Akses Berbasis Divisi",
      "Dompet Kuota Konsultasi Korporasi (1 tagihan bulanan terpusat)",
      "Custom Kop Surat, Gaya Template & Standar Playbook Internal PT/Kementerian",
      "SLA Prioritas, Pelatihan Tim Legal & Onboarding Khusus",
      "Dukungan Kepatuhan UU PDP No. 27 Tahun 2022 & Kontrak Bilingual EN|ID (UU 24/2009)",
    ],
    ctaLabel: "Hubungi Tim Enterprise",
    ctaHref: "/keamanan#kontak-enterprise",
  },
];

export default function PaketPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FB]">
      <PortalHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="bg-gradient-to-br from-[#0B2545] via-[#103563] to-[#164982] px-4 py-12 text-white sm:px-8 sm:py-16">
          <div className="mx-auto max-w-6xl space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#BFDBFE]">
              <Landmark className="h-3.5 w-3.5" strokeWidth={1.75} />
              Model Bisnis Berkelanjutan · Transparan Tanpa Biaya Tersembunyi
            </span>
            <h1 className="max-w-3xl font-serif text-3xl font-bold tracking-tight sm:text-4xl">
              Paket Langganan &amp; Monetisasi Ekosistem LexaNusa
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
              Dirancang dengan struktur kuota presisi yang sehat untuk menjamin
              kualitas dokumen setara Tier-1 Law Firm dan Kementerian, sekaligus
              membuka kanal pendapatan tambahan bagi Advokat Mitra di seluruh
              Indonesia.
            </p>
          </div>
        </section>

        {/* 2-Engine Architecture Positioning */}
        <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-8">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#BFDBFE] bg-white p-5 shadow-xs">
              <span className="inline-flex rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[10px] font-bold text-[#1D4ED8]">
                ENGINE 1 · B2B SAAS LEGAL OS
              </span>
              <h2 className="mt-2 text-base font-bold text-[#0B2545]">
                LexaNusa Legal OS — Untuk Kantor Hukum, Korporasi, Notaris &amp;
                Kementerian
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                Kontrak Bilingual 2 Kolom (EN | ID sesuai UU 24/2009 &amp;
                Perpres 63/2019), Smart Pre-Flight Intake, Brankas Privasi PII
                sebelum AI, Memo Redline Risiko `.docx`, serta opsi Private
                Dedicated Infrastructure.
              </p>
            </div>
            <div className="rounded-2xl border border-[#99F6E4] bg-white p-5 shadow-xs">
              <span className="inline-flex rounded-full bg-[#F0FDFA] px-2.5 py-0.5 text-[10px] font-bold text-[#0F766E]">
                ENGINE 2 · MARKETPLACE KONSULTASI MITRA
              </span>
              <h2 className="mt-2 text-base font-bold text-[#0B2545]">
                LexaNusa Konsultasi Mitra — Untuk UMKM, Perorangan &amp;
                Perusahaan
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                Konsultasi transparan bersama Advokat Perseorangan &amp; Kantor
                Hukum lintas 3 Kelompok / 20 Bidang dengan Penampungan Dana
                &amp; Split-Settlement PJP Berizin Bank Indonesia serta
                jembatan 1-klik ke Studio Berkas.
              </p>
            </div>
          </div>
        </section>

        {/* 3-Tier Pricing Grid */}
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {TIERS.map((tier) => {
              const Icon = tier.icon;
              return (
                <div
                  key={tier.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-xs transition ${
                    tier.highlight
                      ? "border-[#1D4ED8] ring-2 ring-[#1D4ED8]/20"
                      : "border-[#DCE4EF]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                          tier.highlight
                            ? "bg-[#1D4ED8] text-white"
                            : "bg-[#EFF6FF] text-[#1D4ED8]"
                        }`}
                      >
                        <Icon className="h-5 w-5" strokeWidth={1.75} />
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          tier.highlight
                            ? "bg-[#EFF6FF] text-[#1D4ED8]"
                            : "bg-[#F1F5F9] text-[#475569]"
                        }`}
                      >
                        {tier.badge}
                      </span>
                    </div>

                    <h2 className="mt-4 text-lg font-bold text-[#0B2545]">
                      {tier.name}
                    </h2>
                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="text-2xl font-bold text-[#0B2545]">
                        {tier.price}
                      </span>
                      <span className="text-xs font-medium text-[#64748B]">
                        {tier.period}
                      </span>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-[#475569]">
                      {tier.description}
                    </p>

                    <ul className="mt-5 space-y-2.5 border-t border-[#F1F5F9] pt-5 text-xs text-[#334155]">
                      {tier.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#047857]"
                            strokeWidth={2.2}
                          />
                          <span className="leading-snug">{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 pt-4">
                    <Link
                      href={tier.ctaHref}
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                        tier.highlight
                          ? "bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
                          : "border border-[#DCE4EF] bg-[#F8FAFC] text-[#0B2545] hover:border-[#1D4ED8] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                      }`}
                    >
                      {tier.ctaLabel}
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Partner Consultation Revenue Split Strip */}
          <div className="mt-10 rounded-2xl border border-[#BFDBFE] bg-white p-6 shadow-xs">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8]">
                  <Wallet className="h-4 w-4" strokeWidth={1.75} />
                  Transparansi Ekosistem Konsultasi Advokat Mitra
                </div>
                <h3 className="font-serif text-xl font-bold text-[#0B2545]">
                  Biaya Lisensi &amp; Infrastruktur Teknologi Platform (Sesuai KEAI)
                </h3>
                <p className="max-w-2xl text-xs leading-relaxed text-[#475569]">
                  Mitra bebas menetapkan tarif konsultasi sendiri. Pembayaran
                  klien diproses melalui{" "}
                  <strong>
                    Penampungan Dana &amp; Split-Settlement Penyedia Jasa
                    Pembayaran (PJP) Berizin Bank Indonesia
                  </strong>{" "}
                  (arsitektur Midtrans/Xendit Split-Payment) dengan pencairan
                  honorarium tercatat dalam{" "}
                  <strong>H+1 s.d. H+2 Hari Kerja</strong>.
                </p>
              </div>
              <Link
                href="/konsultasi"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0B2545] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
              >
                Daftar Jadi Mitra Advokat
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-3.5">
                <p className="text-[11px] font-semibold text-[#64748B]">
                  Advokat Perseorangan
                </p>
                <p className="mt-1 text-base font-bold text-[#047857]">
                  {CONSULTATION_FEE_SCHEDULE.individual.partnerSharePct}% Mitra
                  <span className="ml-1.5 text-xs font-semibold text-[#475569]">
                    / {CONSULTATION_FEE_SCHEDULE.individual.platformFeePct}% Platform
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  Sesi Konsultasi 30 &amp; 60 Menit
                </p>
              </div>

              <div className="rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-3.5">
                <p className="text-[11px] font-semibold text-[#64748B]">
                  Kantor Hukum (Law Firm)
                </p>
                <p className="mt-1 text-base font-bold text-[#047857]">
                  {CONSULTATION_FEE_SCHEDULE.law_firm.partnerSharePct}% Mitra
                  <span className="ml-1.5 text-xs font-semibold text-[#475569]">
                    / {CONSULTATION_FEE_SCHEDULE.law_firm.platformFeePct}% Platform
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  Sesi Konsultasi 30 &amp; 60 Menit
                </p>
              </div>

              <div className="rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-3.5">
                <p className="text-[11px] font-semibold text-[#64748B]">
                  Telaah &amp; Korporasi
                </p>
                <p className="mt-1 text-base font-bold text-[#047857]">
                  {CONSULTATION_FEE_SCHEDULE.doc_review_corporate.partnerSharePct}% Mitra
                  <span className="ml-1.5 text-xs font-semibold text-[#475569]">
                    / {CONSULTATION_FEE_SCHEDULE.doc_review_corporate.platformFeePct}% Platform
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  Telaah Dokumen &amp; Pendampingan
                </p>
              </div>

              <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-3.5">
                <p className="text-[11px] font-semibold text-[#1D4ED8]">
                  Biaya Admin &amp; Escrow Klien
                </p>
                <p className="mt-1 text-base font-bold text-[#0B2545]">
                  {formatRupiahIdr(CLIENT_ESCROW_ADMIN_FEE_IDR)}
                  <span className="ml-1 text-xs font-normal text-[#475569]">
                    / transaksi
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#475569]">
                  Pencairan H+1 s.d. H+2 Hari Kerja
                </p>
              </div>
            </div>
          </div>

          {/* Security Link Banner */}
          <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-[#DCE4EF] bg-white px-5 py-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5 text-xs text-[#334155]">
              <ShieldCheck
                className="h-4 w-4 shrink-0 text-[#047857]"
                strokeWidth={1.75}
              />
              <span>
                Membutuhkan dokumen arsitektur keamanan, kepatuhan UU PDP, atau
                penawaran Dedicated Server Indonesia?
              </span>
            </div>
            <Link
              href="/keamanan"
              className="shrink-0 text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              Buka Pusat Keamanan &amp; Kepatuhan →
            </Link>
          </div>
        </section>
      </main>
      <PortalFooter />
    </div>
  );
}
