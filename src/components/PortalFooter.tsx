import React from "react";
import Link from "next/link";
import { LexaNusaLogo } from "@/components/LexaNusaLogo";
import { LEGAL_DISCLAIMER_ID } from "@/lib/legal-prompts";

export function PortalFooter() {
  return (
    <footer className="border-t border-[#163B6B] bg-[#0B2545] text-[#CBD5E1]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-3 lg:col-span-2">
            <LexaNusaLogo variant="dark" />
            <p className="max-w-sm text-xs leading-relaxed text-[#BFDBFE]/90">
              Platform kerja hukum terpadu untuk masyarakat, UMKM, perusahaan,
              kantor hukum, notaris &amp; PPAT, kurator PKPU, LBH, auditor, dan
              instansi pemerintahan di Indonesia.
            </p>
            <p className="text-[11px] font-medium text-[#93C5FD]">
              Dikelola oleh PT Digital Nusantara
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <p className="font-semibold text-white">Produk Utama</p>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/workspace?inst=perusahaan&mod=corp-kontrak&tool=draft"
                  className="transition hover:text-white"
                >
                  Buat Kontrak &amp; Dokumen
                </Link>
              </li>
              <li>
                <Link
                  href="/workspace?inst=perusahaan&mod=corp-kontrak&tool=review"
                  className="transition hover:text-white"
                >
                  Periksa Risiko Dokumen
                </Link>
              </li>
              <li>
                <Link
                  href="/workspace?inst=perusahaan&mod=corp-kontrak&tool=compare"
                  className="transition hover:text-white"
                >
                  Bandingkan 2 Dokumen
                </Link>
              </li>
              <li>
                <Link
                  href="/workspace?inst=perusahaan&mod=corp-kontrak&tool=meeting"
                  className="transition hover:text-white"
                >
                  Ubah Rekaman Jadi Laporan
                </Link>
              </li>
              <li>
                <Link href="/konsultasi" className="font-semibold text-[#93C5FD] transition hover:text-white">
                  Konsultasi Advokat Mitra
                </Link>
              </li>
              <li>
                <Link href="/paket" className="transition hover:text-white">
                  Paket &amp; Monetisasi Enterprise
                </Link>
              </li>
              <li>
                <Link href="/keamanan" className="transition hover:text-white">
                  Pusat Keamanan &amp; Kepatuhan
                </Link>
              </li>
              <li>
                <Link href="/produk" className="transition hover:text-white">
                  Semua Produk &amp; Roadmap
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-xs">
            <p className="font-semibold text-white">Solusi &amp; Pusat Hukum</p>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/workspace?inst=perusahaan&mode=pro"
                  className="transition hover:text-white"
                >
                  Perusahaan (Divisi Legal)
                </Link>
              </li>
              <li>
                <Link
                  href="/workspace?inst=lawfirm&mode=pro"
                  className="transition hover:text-white"
                >
                  Kantor Hukum (Law Firm)
                </Link>
              </li>
              <li>
                <Link
                  href="/workspace?inst=lbh&mode=simpel"
                  className="transition hover:text-white"
                >
                  Lembaga Bantuan Hukum (LBH)
                </Link>
              </li>
              <li>
                <Link
                  href="/workspace?inst=kurator_pkpu&mode=pro"
                  className="transition hover:text-white"
                >
                  Kurator &amp; Pengurus PKPU
                </Link>
              </li>
              <li>
                <Link
                  href="/workspace?inst=notaris_ppat&mode=pro"
                  className="transition hover:text-white"
                >
                  Notaris &amp; PPAT
                </Link>
              </li>
              <li>
                <Link href="/pusat-data" className="transition hover:text-white">
                  Pusat Data Peraturan RI
                </Link>
              </li>
              <li>
                <Link href="/klinik" className="transition hover:text-white">
                  Klinik Tanya Jawab Hukum
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-xs">
            <p className="font-semibold text-white">Dokumen Legal</p>
            <ul className="space-y-2">
              <li>
                <Link href="/legal" className="transition hover:text-white">
                  Pusat Dokumen Legal
                </Link>
              </li>
              <li>
                <Link
                  href="/syarat-ketentuan"
                  className="transition hover:text-white"
                >
                  Syarat &amp; Ketentuan
                </Link>
              </li>
              <li>
                <Link href="/privasi" className="transition hover:text-white">
                  Kebijakan Privasi (UU PDP)
                </Link>
              </li>
              <li>
                <Link href="/disclaimer" className="transition hover:text-white">
                  Sangkalan Hukum (Disclaimer)
                </Link>
              </li>
              <li>
                <Link
                  href="/kebijakan-cookie"
                  className="transition hover:text-white"
                >
                  Kebijakan Penyimpanan Lokal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 space-y-2 border-t border-white/10 pt-5 text-[11px] leading-relaxed text-[#94A3B8]">
          <p>{LEGAL_DISCLAIMER_ID}</p>
          <p className="text-[#CBD5E1]/80">
            &copy; {new Date().getFullYear()} LexaNusa — PT Digital Nusantara.
            Seluruh hak dilindungi.
          </p>
        </div>
      </div>
    </footer>
  );
}
