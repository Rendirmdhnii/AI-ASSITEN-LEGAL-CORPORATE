import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Building2,
  Check,
  Landmark,
  Lock,
  Scale,
  ShieldCheck,
  User,
} from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";

export const metadata = {
  title: "Program Akses & Kemitraan — LexaNusa",
  description:
    "Program Akses Awal, Program Pilot Kantor Hukum, Penawaran Kustom Instansi, serta Program Kemitraan Advokat & Kantor Hukum LexaNusa.",
};

const TIERS = [
  {
    id: "early-access",
    name: "Praktisi & Advokat Mandiri",
    badge: "Untuk Advokat Mandiri & Associate",
    tagline: "Program Akses Awal",
    highlight: false,
    icon: User,
    description:
      "Dirancang bagi advokat perseorangan, junior associate, notaris/PPAT mandiri, dan pelaku usaha yang membutuhkan penyusunan berkas presisi setiap hari.",
    features: [
      "Penyusunan draf presisi tinggi standar Kementerian, Law Firm, Pengadilan & UUJN",
      "Penyusunan Naskah Akademik Multi-Bab sesuai Lampiran I UU No. 12/2011",
      "Mode Mudah (3 Langkah + Dikte Suara) & Mode Lengkap (Pro)",
      "Lengkapi Data Surat + Auto-Isi otomatis dari PDF, Word, atau Foto",
      "Simpan ke Word (.docx) siap edit & Cetak PDF Vektor siap print",
      "Cek Keabsahan Pasal & UU untuk mencegah kekeliruan rujukan",
    ],
    ctaLabel: "Ajukan Akses Awal",
    ctaHref: "/workspace",
  },
  {
    id: "lawfirm-pilot",
    name: "Kantor Hukum (Law Firm Team)",
    badge: "Paling Diminati · Multi-Advokat",
    tagline: "Program Pilot Kantor Hukum",
    highlight: true,
    icon: Scale,
    description:
      "Ruang kerja kolaboratif untuk Kantor Hukum, Partner & Associate yang menangani litigasi, korporasi, transaksi lintas negara, PKPU, hingga konsultasi klien daring.",
    features: [
      "Multi-Workspace Tim lintas 7 ruang kerja hukum Indonesia",
      "Kontrak Bilingual 2 Kolom (EN | ID) sesuai UU No. 24/2009 & Perpres No. 63/2019",
      "Profil Terkurasi di Ekosistem Konsultasi Advokat Mitra",
      "Daftar Pasal Berbahaya & Solusinya (Memo Redline Risiko .docx)",
      "Brankas Privasi PII Pra-Inferensi (UU No. 27 Tahun 2022)",
      "Jejak Audit Tim & Riwayat Ekspor Terpusat",
    ],
    ctaLabel: "Jadwalkan Demo Firma",
    ctaHref: "/workspace?inst=lawfirm&mode=pro",
  },
  {
    id: "enterprise-custom",
    name: "Korporasi & Instansi (Enterprise Dedicated)",
    badge: "Dedicated Infrastructure & SLA",
    tagline: "Penawaran Kustom Instansi",
    highlight: false,
    icon: Building2,
    description:
      "Solusi penuh tata kelola untuk Divisi Legal Perusahaan, BUMN, Kementerian/Pemda, dan Lembaga Audit dengan kebutuhan kedaulatan data tingkat tinggi.",
    features: [
      "Opsi Private Dedicated Server & Isolated VPC Data Center Indonesia",
      "Single Sign-On (SSO) & Kontrol Akses Berbasis Divisi",
      "Akses Terintegrasi Ekosistem Konsultasi Advokat Mitra untuk Tim Internal",
      "Custom Kop Surat, Gaya Template & Standar Playbook Internal PT/Kementerian",
      "SLA Prioritas, Pelatihan Tim Legal & Onboarding Khusus",
      "Dukungan Kepatuhan UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)",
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
              Program Akses Awal, Pilot Firma &amp; Kemitraan Institusional
            </span>
            <h1 className="max-w-3xl font-serif text-3xl font-bold tracking-tight sm:text-4xl">
              Program Akses &amp; Kemitraan LexaNusa
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
              Dirancang khusus untuk praktisi hukum, Kantor Hukum Tier-1,
              korporasi, dan instansi pemerintahan di Indonesia dengan standar
              keamanan dan tata kelola yang disesuaikan dengan skala organisasi.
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
                Kontrak Bilingual 2 Kolom (EN | ID sesuai UU No. 24/2009 &amp;
                Perpres No. 63/2019), kelengkapan data surat otomatis, Brankas
                Privasi PII sebelum AI, Memo Redline Risiko Word, serta opsi
                Private Dedicated Infrastructure.
              </p>
            </div>
            <div className="rounded-2xl border border-[#99F6E4] bg-white p-5 shadow-xs">
              <span className="inline-flex rounded-full bg-[#F0FDFA] px-2.5 py-0.5 text-[10px] font-bold text-[#0F766E]">
                ENGINE 2 · EKOSISTEM KONSULTASI MITRA
              </span>
              <h2 className="mt-2 text-base font-bold text-[#0B2545]">
                LexaNusa Konsultasi Mitra — Untuk UMKM, Perorangan &amp;
                Perusahaan
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                Ruang konsultasi terenkripsi bersama Advokat Perseorangan &amp;
                Kantor Hukum lintas 3 Kelompok / 20 Bidang yang terhubung 1-klik
                ke Studio Berkas untuk tindak lanjut dokumen resmi.
              </p>
            </div>
          </div>
        </section>

        {/* 3-Tier Access Programs Grid (ZERO Public Prices) */}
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
                    <div className="mt-2">
                      <span className="inline-flex items-center rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1 text-sm font-bold text-[#1D4ED8]">
                        {tier.tagline}
                      </span>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-[#475569]">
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

          {/* Institutional Partner Program Card (ZERO Split Percentages) */}
          <div className="mt-10 rounded-2xl border border-[#BFDBFE] bg-white p-6 shadow-xs">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8]">
                  <Scale className="h-4 w-4" strokeWidth={1.75} />
                  Program Kemitraan Founding Partner
                </div>
                <h3 className="font-serif text-xl font-bold text-[#0B2545]">
                  Program Kemitraan Advokat &amp; Kantor Hukum
                </h3>
                <p className="max-w-2xl text-xs leading-relaxed text-[#475569]">
                  LexaNusa mengundang Kantor Hukum dan Advokat berizin resmi
                  (UU No. 18 Tahun 2003) untuk bergabung dalam Program Kemitraan
                  Awal. Ketentuan kerja sama, tata kelola ruang konsultasi
                  digital, dan mekanisme honorarium dibahas secara transparan
                  pada tahap verifikasi dan onboarding mitra.
                </p>
              </div>
              <Link
                href="/konsultasi"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0B2545] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
              >
                Daftar Jadi Mitra Advokat
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex items-center gap-2.5 rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-3.5">
                <Award className="h-5 w-5 shrink-0 text-[#1D4ED8]" />
                <span className="text-xs font-bold text-[#0B2545]">
                  Verifikasi KTPA &amp; BAS Resmi
                </span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-3.5">
                <Lock className="h-5 w-5 shrink-0 text-[#047857]" />
                <span className="text-xs font-bold text-[#0B2545]">
                  Ruang Konsultasi Terenkripsi &amp; Terhubung ke Studio Berkas
                </span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-3.5">
                <ShieldCheck className="h-5 w-5 shrink-0 text-[#1D4ED8]" />
                <span className="text-xs font-bold text-[#0B2545]">
                  Penawaran Kemitraan Khusus Founding Partner
                </span>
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
