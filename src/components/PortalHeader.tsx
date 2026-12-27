"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Building2,
  Calendar,
  ChevronDown,
  ClipboardCheck,
  FileSearch,
  GitCompareArrows,
  GraduationCap,
  HeartHandshake,
  Landmark,
  Menu,
  MessageSquare,
  Mic,
  PenLine,
  Scale,
  ShieldCheck,
  User,
  Users,
  X,
} from "lucide-react";
import { ScrollProgressHairline } from "@/components/motion/ScrollProgressHairline";
import { useUxMode } from "@/lib/ux-mode";

type OpenMenu = "produk" | "instansi" | "pusat" | null;

export function PortalHeader() {
  const [uxMode, setUxMode] = useUxMode();
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (ev: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(ev.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const toggleMenu = (key: OpenMenu) => {
    setOpenMenu((prev) => (prev === key ? null : key));
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E5E3]/80 bg-[#F7F6F3]/85 backdrop-blur-md">
      <ScrollProgressHairline />
      <div
        ref={navRef}
        className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-8"
      >
        {/* Left: Brand */}
        <Link
          href="/"
          onClick={() => setOpenMenu(null)}
          className="flex items-center gap-2.5"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#111827] text-white">
            <Scale className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-[#0F172A]">
              LexaNusa
            </p>
            <p className="hidden text-[10px] text-[#475569] sm:block">
              Platform Kerja Hukum Indonesia
            </p>
          </div>
        </Link>

        {/* Center: Desktop Mega-Menu Nav (max 4 items) */}
        <nav className="hidden items-center gap-1 lg:flex">
          {/* 1. Produk */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("produk")}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-medium transition ${
                openMenu === "produk"
                  ? "bg-[#F8F8F7] text-[#0F172A]"
                  : "text-[#475569] hover:bg-[#F8F8F7] hover:text-[#0F172A]"
              }`}
            >
              Produk
              <ChevronDown
                className={`h-3.5 w-3.5 transition ${openMenu === "produk" ? "rotate-180" : ""}`}
                strokeWidth={1.75}
              />
            </button>

            <AnimatePresence>
            {openMenu === "produk" && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.985 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="surface-elevated absolute left-0 top-full mt-2 w-[760px] rounded-xl border border-[#E5E5E3] bg-white p-5"
              >
                <div className="grid grid-cols-3 gap-5">
                  {/* Col 1: LexaNusa Riset */}
                  <div className="space-y-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                      LexaNusa Riset
                    </p>
                    <Link
                      href="/klinik"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F8F8F7]"
                    >
                      <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#0F172A]" strokeWidth={1.75} />
                      <div>
                        <p className="text-xs font-semibold text-[#0F172A]">Tanya Hukum + Sitasi</p>
                        <p className="text-[11px] text-[#475569]">Jawaban jelas merujuk pasal asli RI.</p>
                      </div>
                    </Link>
                    <Link
                      href="/pusat-data"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F8F8F7]"
                    >
                      <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#0F172A]" strokeWidth={1.75} />
                      <div>
                        <p className="text-xs font-semibold text-[#0F172A]">Pusat Data Peraturan</p>
                        <p className="text-[11px] text-[#475569]">Cari UU RI lengkap status berlaku &amp; JDIH.</p>
                      </div>
                    </Link>
                    <Link
                      href="/workspace?nav=library"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F8F8F7]"
                    >
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F172A]" strokeWidth={1.75} />
                      <div>
                        <p className="text-xs font-semibold text-[#0F172A]">Pustaka Internal &amp; SOP</p>
                        <p className="text-[11px] text-[#475569]">Unggah PDF buku, jurnal, &amp; standar perusahaan.</p>
                      </div>
                    </Link>
                  </div>

                  {/* Col 2: LexaNusa Kerja */}
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                      LexaNusa Kerja
                    </p>
                    <Link
                      href="/workspace?inst=perusahaan&mod=corp-kontrak&tool=draft"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F8F8F7]"
                    >
                      <PenLine className="mt-0.5 h-4 w-4 shrink-0 text-[#0F172A]" strokeWidth={1.75} />
                      <div>
                        <p className="text-xs font-semibold text-[#0F172A]">Studio Draf (Word/PDF)</p>
                        <p className="text-[11px] text-[#475569]">3 gaya template siap cetak &amp; materai.</p>
                      </div>
                    </Link>
                    <Link
                      href="/workspace?inst=perusahaan&mod=corp-kontrak&tool=review"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F8F8F7]"
                    >
                      <FileSearch className="mt-0.5 h-4 w-4 shrink-0 text-[#0F172A]" strokeWidth={1.75} />
                      <div>
                        <p className="text-xs font-semibold text-[#0F172A]">Periksa &amp; Perlindungan Data</p>
                        <p className="text-[11px] text-[#475569]">Periksa risiko dengan penyamaran data pribadi otomatis.</p>
                      </div>
                    </Link>
                    <Link
                      href="/workspace?inst=perusahaan&mod=corp-kontrak&tool=compare"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F8F8F7]"
                    >
                      <GitCompareArrows className="mt-0.5 h-4 w-4 shrink-0 text-[#0F172A]" strokeWidth={1.75} />
                      <div>
                        <p className="text-xs font-semibold text-[#0F172A]">Bandingkan 2 Dokumen</p>
                        <p className="text-[11px] text-[#475569]">Deteksi beda versi, konflik, &amp; celah.</p>
                      </div>
                    </Link>
                    <Link
                      href="/workspace?inst=perusahaan&mod=corp-kontrak&tool=meeting"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F8F8F7]"
                    >
                      <Mic className="mt-0.5 h-4 w-4 shrink-0 text-[#0F172A]" strokeWidth={1.75} />
                      <div>
                        <p className="text-xs font-semibold text-[#0F172A]">Rekam Rapat &amp; Pesan Suara</p>
                        <p className="text-[11px] text-[#475569]">Rekaman hingga 50 MB menjadi risalah atau memo.</p>
                      </div>
                    </Link>
                    <Link
                      href="/workspace?inst=audit&mod=aud-hasil&tool=audit_lha"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F8F8F7]"
                    >
                      <ClipboardCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F172A]" strokeWidth={1.75} />
                      <div>
                        <p className="text-xs font-semibold text-[#0F172A]">Mode Audit &amp; Kalender</p>
                        <p className="text-[11px] text-[#475569]">LHA, Rencana Tindak Lanjut, dan pengingat tenggat.</p>
                      </div>
                    </Link>
                  </div>

                  {/* Col 3: Ekosistem & Mendatang */}
                  <div className="space-y-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                      Ekosistem &amp; Mendatang
                    </p>
                    <Link
                      href="/klinik"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F8F8F7]"
                    >
                      <HeartHandshake className="mt-0.5 h-4 w-4 shrink-0 text-[#065F46]" strokeWidth={1.75} />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-semibold text-[#0F172A]">Klinik Bahasa Awam</p>
                          <span className="rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[10px] font-medium text-[#065F46]">Aktif</span>
                        </div>
                        <p className="text-[11px] text-[#475569]">Tanya masalah harian tanpa jargon.</p>
                      </div>
                    </Link>
                    <Link
                      href="/pusat-data#pdp-hub"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F8F8F7]"
                    >
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#065F46]" strokeWidth={1.75} />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-semibold text-[#0F172A]">Pusat Data Pribadi</p>
                          <span className="rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[10px] font-medium text-[#065F46]">Aktif</span>
                        </div>
                        <p className="text-[11px] text-[#475569]">Kepatuhan UU 27/2022 &amp; PP 33/2026.</p>
                      </div>
                    </Link>
                    <Link
                      href="/produk#roadmap"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F8F8F7]"
                    >
                      <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-[#71717A]" strokeWidth={1.75} />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-semibold text-[#475569]">Akademi &amp; Event</p>
                          <span className="rounded bg-[#FFFBEB] px-1.5 py-0.5 text-[10px] font-medium text-[#92400E]">Segera Hadir</span>
                        </div>
                        <p className="text-[11px] text-[#71717A]">Pelatihan kepatuhan &amp; sertifikasi.</p>
                      </div>
                    </Link>
                    <Link
                      href="/produk#roadmap"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F8F8F7]"
                    >
                      <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#71717A]" strokeWidth={1.75} />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-semibold text-[#475569]">Direktori Advokat</p>
                          <span className="rounded bg-[#FFFBEB] px-1.5 py-0.5 text-[10px] font-medium text-[#92400E]">Segera Hadir</span>
                        </div>
                        <p className="text-[11px] text-[#71717A]">Konsultasi advokat berlisensi.</p>
                      </div>
                    </Link>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#E5E5E3] pt-3">
                  <span className="text-[11px] text-[#475569]">
                    Semua fitur inti siap digunakan langsung tanpa konfigurasi rumit.
                  </span>
                  <Link
                    href="/produk"
                    onClick={() => setOpenMenu(null)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F172A] hover:underline"
                  >
                    Lihat Semua Produk
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </Link>
                </div>
              </motion.div>
            )}
            </AnimatePresence>
          </div>

          {/* 2. Solusi Instansi */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("instansi")}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-medium transition ${
                openMenu === "instansi"
                  ? "bg-[#F8F8F7] text-[#0F172A]"
                  : "text-[#475569] hover:bg-[#F8F8F7] hover:text-[#0F172A]"
              }`}
            >
              Solusi Instansi
              <ChevronDown
                className={`h-3.5 w-3.5 transition ${openMenu === "instansi" ? "rotate-180" : ""}`}
                strokeWidth={1.75}
              />
            </button>

            <AnimatePresence>
            {openMenu === "instansi" && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.985 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="surface-elevated absolute left-0 top-full mt-2 w-[520px] rounded-xl border border-[#E5E5E3] bg-white p-4"
              >
                <div className="grid grid-cols-2 gap-2">
                  {[
                    {
                      label: "Orang Awam / UMKM / Pribadi",
                      desc: "Mode Simpel tanpa istilah hukum rumit.",
                      href: "/workspace?inst=perusahaan&mod=corp-kontrak&mode=simpel",
                      icon: User,
                    },
                    {
                      label: "Perusahaan (Divisi Legal)",
                      desc: "6 modul legalitas, kontrak, & supervisi CLC.",
                      href: "/workspace?inst=perusahaan&mode=pro",
                      icon: Building2,
                    },
                    {
                      label: "Kantor Hukum (Law Firm)",
                      desc: "Administrasi klien, perdata, pidana, & banding.",
                      href: "/workspace?inst=lawfirm&mode=pro",
                      icon: Scale,
                    },
                    {
                      label: "Lembaga Bantuan Hukum (LBH)",
                      desc: "Formulir bahasa sederhana, pesan suara, dan pendampingan pro bono.",
                      href: "/workspace?inst=lbh&mode=simpel",
                      icon: HeartHandshake,
                    },
                    {
                      label: "Audit & Audit Hukum",
                      desc: "Perencanaan, kertas kerja, objek, & LHA.",
                      href: "/workspace?inst=audit&mode=pro",
                      icon: ClipboardCheck,
                    },
                    {
                      label: "Lembaga Pemerintahan",
                      desc: "Peraturan UU 12/2011, SK/SE, PBJ, PTUN, JDIH.",
                      href: "/workspace?inst=pemerintahan&mode=pro",
                      icon: Landmark,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={() => setOpenMenu(null)}
                        className="flex items-start gap-2.5 rounded-lg p-2.5 hover:bg-[#F8F8F7]"
                      >
                        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#0F172A]" strokeWidth={1.75} />
                        <div>
                          <p className="text-xs font-semibold text-[#0F172A]">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-[#475569]">
                            {item.desc}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </motion.div>
            )}
            </AnimatePresence>
          </div>

          {/* 3. Pusat Hukum */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("pusat")}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-medium transition ${
                openMenu === "pusat"
                  ? "bg-[#F8F8F7] text-[#0F172A]"
                  : "text-[#475569] hover:bg-[#F8F8F7] hover:text-[#0F172A]"
              }`}
            >
              Pusat Hukum
              <ChevronDown
                className={`h-3.5 w-3.5 transition ${openMenu === "pusat" ? "rotate-180" : ""}`}
                strokeWidth={1.75}
              />
            </button>

            <AnimatePresence>
            {openMenu === "pusat" && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.985 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="surface-elevated absolute left-0 top-full mt-2 w-[340px] rounded-xl border border-[#E5E5E3] bg-white p-3 space-y-1"
              >
                <Link
                  href="/pusat-data"
                  onClick={() => setOpenMenu(null)}
                  className="flex items-start gap-2.5 rounded-lg p-2.5 hover:bg-[#F8F8F7]"
                >
                  <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#0F172A]" strokeWidth={1.75} />
                  <div>
                    <p className="text-xs font-semibold text-[#0F172A]">
                      Pusat Data Peraturan RI
                    </p>
                    <p className="text-[11px] text-[#475569]">
                      Telusuri pasal terverifikasi beserta status berlakunya.
                    </p>
                  </div>
                </Link>
                <Link
                  href="/klinik"
                  onClick={() => setOpenMenu(null)}
                  className="flex items-start gap-2.5 rounded-lg p-2.5 hover:bg-[#F8F8F7]"
                >
                  <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#0F172A]" strokeWidth={1.75} />
                  <div>
                    <p className="text-xs font-semibold text-[#0F172A]">
                      Klinik Tanya Jawab Awam
                    </p>
                    <p className="text-[11px] text-[#475569]">
                      Tanya masalah hukum harian dengan bahasa sederhana.
                    </p>
                  </div>
                </Link>
                <Link
                  href="/pusat-data#pdp-hub"
                  onClick={() => setOpenMenu(null)}
                  className="flex items-start gap-2.5 rounded-lg p-2.5 hover:bg-[#F8F8F7]"
                >
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#065F46]" strokeWidth={1.75} />
                  <div>
                    <p className="text-xs font-semibold text-[#0F172A]">
                      Pusat Kepatuhan UU PDP &amp; PP 33/2026
                    </p>
                    <p className="text-[11px] text-[#475569]">
                      Penyamaran data pribadi otomatis &amp; kesiapan berlaku penuh 16 Jan 2027.
                    </p>
                  </div>
                </Link>
                <Link
                  href="/workspace?nav=calendar"
                  onClick={() => setOpenMenu(null)}
                  className="flex items-start gap-2.5 rounded-lg p-2.5 hover:bg-[#F8F8F7]"
                >
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#0F172A]" strokeWidth={1.75} />
                  <div>
                    <p className="text-xs font-semibold text-[#0F172A]">
                      Kalender Tenggat &amp; Izin
                    </p>
                    <p className="text-[11px] text-[#475569]">
                      Pantau batas kontrak, izin OSS, dan upaya hukum.
                    </p>
                  </div>
                </Link>
              </motion.div>
            )}
            </AnimatePresence>
          </div>

          {/* 4. Paket */}
          <Link
            href="/#paket"
            onClick={() => setOpenMenu(null)}
            className="rounded-lg px-3 py-2 text-xs font-medium text-[#475569] transition hover:bg-[#F8F8F7] hover:text-[#0F172A]"
          >
            Paket
          </Link>
        </nav>

        {/* Right: Simpel / Pro toggle + Primary CTA */}
        <div className="flex items-center gap-2">
          <div
            className="hidden items-center rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] p-0.5 sm:inline-flex"
            role="group"
            aria-label="Mode tampilan bahasa"
          >
            <button
              type="button"
              onClick={() => setUxMode("simpel")}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                uxMode === "simpel"
                  ? "bg-[#111827] text-white"
                  : "text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              Simpel
            </button>
            <button
              type="button"
              onClick={() => setUxMode("pro")}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                uxMode === "pro"
                  ? "bg-[#111827] text-white"
                  : "text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              Pro
            </button>
          </div>

          <Link
            href="/workspace"
            className="btn-tactile inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1F2937]"
          >
            Buka Ruang Kerja
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg border border-[#E5E5E3] p-1.5 text-[#0F172A] lg:hidden"
            aria-label="Buka menu navigasi"
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0F172A]/30"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex h-full w-[300px] max-w-[85vw] flex-col bg-white p-5 shadow-xl overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E5E5E3] pb-3.5">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#111827] text-white">
                  <Scale className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <span className="text-sm font-semibold text-[#0F172A]">
                  LexaNusa
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-md p-1 text-[#475569]"
                aria-label="Tutup menu"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>

            {/* Simpel / Pro switcher on mobile */}
            <div className="mt-4 flex items-center justify-between rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] px-3 py-2">
              <span className="text-xs font-medium text-[#0F172A]">
                Mode Bahasa
              </span>
              <div className="inline-flex rounded-md border border-[#E5E5E3] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setUxMode("simpel")}
                  className={`rounded px-2.5 py-1 text-xs font-medium ${
                    uxMode === "simpel"
                      ? "bg-[#111827] text-white"
                      : "text-[#475569]"
                  }`}
                >
                  Simpel
                </button>
                <button
                  type="button"
                  onClick={() => setUxMode("pro")}
                  className={`rounded px-2.5 py-1 text-xs font-medium ${
                    uxMode === "pro"
                      ? "bg-[#111827] text-white"
                      : "text-[#475569]"
                  }`}
                >
                  Pro
                </button>
              </div>
            </div>

            <div className="mt-5 space-y-5 text-sm">
              <div className="space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                  Menu Utama
                </p>
                {[
                  { label: "Beranda", href: "/" },
                  { label: "Buka Ruang Kerja", href: "/workspace" },
                  { label: "Klinik Tanya Hukum Awam", href: "/klinik" },
                  { label: "Pusat Data Peraturan RI", href: "/pusat-data" },
                  { label: "Katalog Produk & Roadmap", href: "/produk" },
                  { label: "Pilihan Paket & Akses", href: "/#paket" },
                ].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-lg px-3 py-2.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8F8F7]"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>

              <div className="space-y-1 border-t border-[#E5E5E3] pt-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                  Solusi Instansi
                </p>
                {[
                  { label: "Pribadi / UMKM (Simpel)", href: "/workspace?inst=perusahaan&mod=corp-kontrak&mode=simpel" },
                  { label: "Perusahaan (Divisi Legal)", href: "/workspace?inst=perusahaan&mode=pro" },
                  { label: "Kantor Hukum (Law Firm)", href: "/workspace?inst=lawfirm&mode=pro" },
                  { label: "Lembaga Bantuan Hukum (LBH)", href: "/workspace?inst=lbh&mode=simpel" },
                  { label: "Audit & Audit Hukum", href: "/workspace?inst=audit&mode=pro" },
                  { label: "Lembaga Pemerintahan", href: "/workspace?inst=pemerintahan&mode=pro" },
                ].map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-lg px-3 py-2 text-xs text-[#475569] hover:bg-[#F8F8F7] hover:text-[#0F172A]"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
