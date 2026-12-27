import React from "react";
import Link from "next/link";
import { Scale } from "lucide-react";
import { LEGAL_DISCLAIMER_ID } from "@/lib/legal-prompts";

export function PortalFooter() {
  return (
    <footer className="border-t border-[#E5E5E3] bg-white text-[#475569]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#111827] text-white">
                <Scale className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <span className="text-sm font-semibold text-[#0F172A]">
                LexaNusa
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[#475569]">
              Platform kerja hukum all-in-one untuk masyarakat, UMKM, perusahaan,
              kantor hukum, LBH, auditor, dan instansi pemerintahan Indonesia.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold text-[#0F172A]">Produk Utama</p>
            <ul className="space-y-1.5">
              <li>
                <Link href="/workspace?inst=perusahaan&mod=corp-kontrak&tool=draft" className="hover:text-[#0F172A]">
                  Studio Draf (Word &amp; PDF)
                </Link>
              </li>
              <li>
                <Link href="/workspace?inst=perusahaan&mod=corp-kontrak&tool=review" className="hover:text-[#0F172A]">
                  Periksa Berkas &amp; Perlindungan Data
                </Link>
              </li>
              <li>
                <Link href="/workspace?inst=perusahaan&mod=corp-kontrak&tool=compare" className="hover:text-[#0F172A]">
                  Bandingkan 2 Dokumen
                </Link>
              </li>
              <li>
                <Link href="/workspace?inst=perusahaan&mod=corp-kontrak&tool=meeting" className="hover:text-[#0F172A]">
                  Rekam Rapat &amp; Pesan Suara ke Memo
                </Link>
              </li>
              <li>
                <Link href="/produk" className="hover:text-[#0F172A]">
                  Semua Produk &amp; Roadmap
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold text-[#0F172A]">Solusi Instansi</p>
            <ul className="space-y-1.5">
              <li>
                <Link href="/workspace?inst=perusahaan&mod=corp-kontrak&mode=simpel" className="hover:text-[#0F172A]">
                  Pribadi &amp; UMKM (Mode Simpel)
                </Link>
              </li>
              <li>
                <Link href="/workspace?inst=perusahaan&mode=pro" className="hover:text-[#0F172A]">
                  Perusahaan (Divisi Legal)
                </Link>
              </li>
              <li>
                <Link href="/workspace?inst=lawfirm&mode=pro" className="hover:text-[#0F172A]">
                  Kantor Hukum (Law Firm)
                </Link>
              </li>
              <li>
                <Link href="/workspace?inst=lbh&mode=simpel" className="hover:text-[#0F172A]">
                  Lembaga Bantuan Hukum (LBH)
                </Link>
              </li>
              <li>
                <Link href="/workspace?inst=audit&mode=pro" className="hover:text-[#0F172A]">
                  Audit &amp; Audit Hukum
                </Link>
              </li>
              <li>
                <Link href="/workspace?inst=pemerintahan&mode=pro" className="hover:text-[#0F172A]">
                  Lembaga Pemerintahan
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold text-[#0F172A]">Pusat Hukum &amp; Kepatuhan</p>
            <ul className="space-y-1.5">
              <li>
                <Link href="/pusat-data" className="hover:text-[#0F172A]">
                  Pusat Data Peraturan RI
                </Link>
              </li>
              <li>
                <Link href="/klinik" className="hover:text-[#0F172A]">
                  Klinik Tanya Jawab Awam
                </Link>
              </li>
              <li>
                <Link href="/pusat-data#pdp-hub" className="hover:text-[#0F172A]">
                  Kepatuhan UU 27/2022 &amp; PP 33/2026
                </Link>
              </li>
              <li>
                <Link href="/#paket" className="hover:text-[#0F172A]">
                  Pilihan Paket &amp; Akses
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-[#E5E5E3] pt-5 text-[11px] leading-relaxed text-[#71717A]">
          <p>{LEGAL_DISCLAIMER_ID}</p>
        </div>
      </div>
    </footer>
  );
}
