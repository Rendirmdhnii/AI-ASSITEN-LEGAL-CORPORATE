import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Database,
  FileCheck2,
  Lock,
  Scale,
  Server,
  ShieldCheck,
} from "lucide-react";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";

export const metadata = {
  title: "Pusat Keamanan, Privasi & Kepatuhan Hukum — LexaNusa",
  description:
    "Arsitektur keamanan, kepatuhan UU Advokat No. 18/2003, UU PDP No. 27/2022, PP No. 33/2026, Zero-Training AI, dan kesiapan Private Dedicated Server Indonesia.",
};

export default function KeamananPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FB]">
      <PortalHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="bg-gradient-to-br from-[#0B2545] via-[#103563] to-[#164982] px-4 py-12 text-white sm:px-8 sm:py-16">
          <div className="mx-auto max-w-6xl space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#93C5FD]">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
              Tata Kelola Keamanan &amp; Kepatuhan Hukum Indonesia
            </span>
            <h1 className="max-w-3xl font-serif text-3xl font-bold tracking-tight sm:text-4xl">
              Pusat Keamanan, Privasi &amp; Kepatuhan Enterprise
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#CBD5E1]">
              Dirancang untuk memenuhi uji tuntas (due diligence) tim pengadaan
              perusahaan, IT pemerintahan, Managing Partner Kantor Hukum, serta
              kewajiban kerahasiaan profesi hukum di Indonesia.
            </p>
          </div>
        </section>

        {/* 4 Enterprise Governance Pillars */}
        <section className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-8">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* 1. Kepatuhan Regulasi RI */}
            <article className="rounded-2xl border border-[#DCE4EF] bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                  <Scale className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#0B2545]">
                    1. Kepatuhan Regulasi Hukum Indonesia
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Selaras UU Advokat, KEAI, UU PDP &amp; PSE Privat Komdigi
                  </p>
                </div>
              </div>
              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#334155]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                  <span>
                    <strong>Pasal 19 UU No. 18 Tahun 2003 tentang Advokat</strong>{" "}
                    &amp; <strong>Kode Etik Advokat Indonesia (KEAI)</strong>:
                    Menjaga kerahasiaan seluruh informasi, berkas, dan
                    percakapan dalam ruang konsultasi Klien–Advokat.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                  <span>
                    <strong>UU No. 27 Tahun 2022 (UU PDP)</strong> &amp;{" "}
                    <strong>PP No. 33 Tahun 2026</strong>: Pemrosesan data
                    pribadi berbasis persetujuan eksplisit, minimasi data, dan
                    kesiapan kepatuhan penuh pengendali data.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                  <span>
                    <strong>Kesiapan PSE Privat Komdigi</strong>: Struktur
                    kebijakan privasi, sangkalan hukum, dan tata kelola insiden
                    terdokumentasi untuk pendaftaran Penyelenggara Sistem
                    Elektronik Privat.
                  </span>
                </li>
              </ul>
            </article>

            {/* 2. Kebijakan Data & Zero-Training AI */}
            <article className="rounded-2xl border border-[#DCE4EF] bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                  <Lock className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#0B2545]">
                    2. Kebijakan Data &amp; Zero-Training AI
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Dokumen klien tidak pernah dipakai melatih model publik
                  </p>
                </div>
              </div>
              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#334155]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                  <span>
                    <strong>Zero-Training Policy</strong>: Kontrak, pleidoi,
                    konsep akta, dan dokumen pemeriksaan klien hanya diproses
                    secara transien untuk menghasilkan keluaran yang diminta,
                    tidak pernah digunakan untuk pelatihan model AI publik.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                  <span>
                    <strong>Penyamaran Data Pribadi Otomatis (PII Anonymizer)</strong>
                    : Mendeteksi dan menyamarkan NIK, NPWP, nomor rekening,
                    nomor telepon, dan surel sebelum naskah dikirim ke mesin
                    analisis.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                  <span>
                    <strong>Gerbang Verifikasi Dasar Hukum</strong>: Setiap
                    rujukan pasal ditandai status berlakunya (Aktif, Perlu
                    Penyesuaian, atau Wajib Verifikasi Manual) guna mencegah
                    halusinasi regulasi.
                  </span>
                </li>
              </ul>
            </article>

            {/* 3. Arsitektur Private Infrastructure */}
            <article className="rounded-2xl border border-[#DCE4EF] bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#3730A3]">
                  <Server className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#0B2545]">
                    3. Arsitektur Private Infrastructure
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Pemisahan komputasi, PostgreSQL &amp; Dedicated VPS Indonesia
                  </p>
                </div>
              </div>
              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#334155]">
                <li className="flex items-start gap-2">
                  <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#3730A3]" />
                  <span>
                    <strong>Pemisahan Lapisan Data &amp; Komputasi</strong>:
                    Database <code>PostgreSQL</code> dengan kebijakan Row Level
                    Security (RLS) terpisah dari komputasi aplikasi dan bucket
                    penyimpanan media terisolasi.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#3730A3]" />
                  <span>
                    <strong>Enkripsi TLS/SSL &amp; Cadangan Harian</strong>:
                    Seluruh lalu lintas data terenkripsi saat transit (TLS 1.3)
                    dan saat disimpan, dengan backup harian terenkripsi.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#3730A3]" />
                  <span>
                    <strong>Dedicated Private VPS Data Center Indonesia</strong>:
                    Tersedia untuk paket Enterprise Korporasi &amp; Kementerian
                    yang mensyaratkan residensi data penuh di wilayah RI.
                  </span>
                </li>
              </ul>
            </article>

            {/* 4. Standar Tata Kelola Firma */}
            <article className="rounded-2xl border border-[#DCE4EF] bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFFBEB] text-[#B45309]">
                  <FileCheck2 className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#0B2545]">
                    4. Standar Tata Kelola Firma &amp; Audit
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Conflict Check, Escrow SLA 5 Menit &amp; Jejak Audit Penuh
                  </p>
                </div>
              </div>
              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#334155]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                  <span>
                    <strong>Cek Benturan Kepentingan (Conflict Check)</strong>:
                    Wajib dijalankan sebelum setiap sesi Konsultasi Advokat
                    Mitra dimulai guna melindungi integritas perkara klien.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                  <span>
                    <strong>Mekanisme Escrow &amp; SLA Respons Cepat</strong>:
                    Dana klien ditahan aman di rekening Escrow dan baru
                    dicairkan setelah sesi selesai sesuai standar SLA layanan.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                  <span>
                    <strong>Jejak Audit Dokumen (Audit Trail)</strong>: Setiap
                    penyusunan draf, kelengkapan Pre-Flight, ekspor PDF/Word,
                    dan verifikasi sitasi tercatat dengan nomor referensi unik
                    <code>LXN-DOC-YYYYMMDD-XXX</code>.
                  </span>
                </li>
              </ul>
            </article>
          </div>

          {/* Enterprise Contact / Due Diligence CTA */}
          <div
            id="kontak-enterprise"
            className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#BFDBFE] bg-[#0B2545] p-6 text-white sm:flex-row sm:items-center sm:p-8"
          >
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#93C5FD]">
                PT Digital Nusantara · Tim Enterprise &amp; Kepatuhan
              </p>
              <h3 className="font-serif text-xl font-bold">
                Jadwalkan Uji Tuntas Keamanan atau Demo Private Server
              </h3>
              <p className="max-w-xl text-xs leading-relaxed text-[#CBD5E1]">
                Untuk permintaan dokumen arsitektur teknis, NDA evaluasi
                korporasi, atau penerapan server khusus Kementerian dan Law Firm
                besar, silakan jelajahi Ruang Kerja atau hubungi tim kami.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/paket"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                Lihat Paket Enterprise
              </Link>
              <Link
                href="/workspace"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#0B2545] hover:bg-[#EFF6FF]"
              >
                Coba Ruang Kerja Sekarang
                <ArrowRight className="h-3.5 w-3.5 text-[#1D4ED8]" />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <PortalFooter />
    </div>
  );
}
