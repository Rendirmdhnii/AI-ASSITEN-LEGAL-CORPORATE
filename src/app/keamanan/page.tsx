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
    "Arsitektur keamanan, kepatuhan UU Advokat No. 18/2003, UU PDP No. 27/2022 (Pasal 56), Zero-Data-Retention AI, Pre-Inference PII Vault, dan Isolated VPC Indonesia.",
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
                    <strong>UU No. 27 Tahun 2022 (UU PDP)</strong>: Pemrosesan
                    data pribadi berbasis persetujuan eksplisit, minimasi data,
                    serta perlindungan transfer data lintas batas sesuai{" "}
                    <strong>Pasal 56 UU PDP</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                  <span>
                    <strong>UU No. 24 Tahun 2009 &amp; Perpres No. 63/2019</strong>{" "}
                    serta <strong>Kesiapan PSE Privat Komdigi</strong>: Dukungan
                    kontrak bilingual 2 kolom (EN | ID) dan tata kelola
                    penyelenggara sistem elektronik privat.
                  </span>
                </li>
              </ul>
            </article>

            {/* 2. Zero-Data-Retention AI & Pre-Inference PII Vault */}
            <article className="rounded-2xl border border-[#DCE4EF] bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                  <Lock className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#0B2545]">
                    2. Zero-Data-Retention (ZDR) &amp; Brankas PII Pra-Inferensi
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    AI tidak pernah melihat data sensitif asli &amp; Zero-Training
                  </p>
                </div>
              </div>
              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#334155]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                  <span>
                    <strong>Brankas Privasi PII Reversibel (Pre-Inference)</strong>
                    : NIK, NPWP, nomor rekening, nomor telepon, surel, dan pihak
                    rahasia disamarkan secara lokal di perangkat klien sebelum
                    dikirim ke mesin AI, lalu dipulihkan otomatis saat pratinjau
                    &amp; ekspor lokal.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                  <span>
                    <strong>Zero-Data-Retention &amp; Zero-Training Policy</strong>
                    : Kontrak, pleidoi, konsep akta, dan dokumen pemeriksaan
                    tidak pernah digunakan untuk melatih model AI publik.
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

            {/* 3. Arsitektur Private Infrastructure & Locked RLS */}
            <article className="rounded-2xl border border-[#DCE4EF] bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#3730A3]">
                  <Server className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#0B2545]">
                    3. Private Storage, Locked RLS &amp; Jenjang Infrastruktur
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Tanpa bucket publik · Token Sesi Terenkripsi · VPC Indonesia
                  </p>
                </div>
              </div>
              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#334155]">
                <li className="flex items-start gap-2">
                  <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#3730A3]" />
                  <span>
                    <strong>
                      Private Storage Signed URLs + Token-Gated Sessions + Locked
                      RLS
                    </strong>
                    : Tabel sesi &amp; pesan konsultasi dikunci penuh bagi akses
                    anonim; seluruh media (Pesan Suara, foto, PDF) disimpan pada
                    bucket privat dengan tautan bertanda tangan 5 menit.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#3730A3]" />
                  <span>
                    <strong>Tahap 1 — Private Dedicated VPS</strong>: Ideal
                    untuk UMKM, Kantor Hukum menengah, dan Notaris/PPAT dengan
                    enkripsi TLS 1.3 serta backup harian terenkripsi.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#3730A3]" />
                  <span>
                    <strong>
                      Tahap 2 — Enterprise Isolated VPC Indonesia (AWS Jakarta
                      ap-southeast-3 / GCP Jakarta + KMS + Roadmap ISO 27001)
                    </strong>
                    : Residensi data penuh di Indonesia untuk Kantor Hukum
                    Tier-1, Perbankan, BUMN, dan Kementerian.
                  </span>
                </li>
              </ul>
            </article>

            {/* 4. Standar Tata Kelola Firma & PJP Bank Indonesia */}
            <article className="rounded-2xl border border-[#DCE4EF] bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFFBEB] text-[#B45309]">
                  <FileCheck2 className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#0B2545]">
                    4. Tata Kelola Firma, PJP Berizin BI &amp; Jejak Audit
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Conflict Check 2-Tahap, PJP Split-Settlement &amp; Audit Trail
                  </p>
                </div>
              </div>
              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#334155]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                  <span>
                    <strong>Cek Benturan Kepentingan 2-Tahap (KEAI)</strong>:
                    Skrining awal nama pihak lawan dilanjutkan dengan konfirmasi
                    akhir Advokat Mitra di dalam ruang sesi yang tercatat pada
                    Jejak Audit.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                  <span>
                    <strong>
                      Penampungan Dana &amp; Split-Settlement PJP Berizin Bank
                      Indonesia
                    </strong>
                    : LexaNusa tidak menyimpan dana pihak ketiga di rekening
                    operasional; pemrosesan &amp; pencairan honorarium dilakukan
                    melalui mitra PJP berizin BI.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                  <span>
                    <strong>Jejak Audit Dokumen (Audit Trail)</strong>: Setiap
                    penyusunan draf, kelengkapan Pre-Flight, ekspor PDF/Word,
                    dan konfirmasi Conflict Check tercatat dengan nomor
                    referensi unik <code>LXN-DOC-YYYYMMDD-XXX</code>.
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
                Jadwalkan Uji Tuntas Keamanan atau Demo Isolated VPC Indonesia
              </h3>
              <p className="max-w-xl text-xs leading-relaxed text-[#CBD5E1]">
                Untuk permintaan dokumen arsitektur teknis, NDA evaluasi
                korporasi, atau penerapan server khusus Kementerian dan Law Firm
                Tier-1, silakan jelajahi Ruang Kerja atau hubungi tim kami.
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
