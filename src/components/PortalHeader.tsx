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
  HelpCircle,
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
import { useAccessibility } from "@/components/AccessibilityProvider";
import { LexaNusaLogo } from "@/components/LexaNusaLogo";
import { ScrollProgressHairline } from "@/components/motion/ScrollProgressHairline";
import { useUxMode } from "@/lib/ux-mode";

type OpenMenu = "produk" | "instansi" | "pusat" | "akses" | null;

export function PortalHeader() {
  const [uxMode, setUxMode] = useUxMode();
  const { fontScale, setFontScale, setHelpOpen } = useAccessibility();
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
    <header className="sticky top-0 z-40 border-b border-[#DCE4EF] bg-white/90 backdrop-blur-md">
      <ScrollProgressHairline />
      <div
        ref={navRef}
        className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:h-16"
      >
        {/* Left: Brand (Single-line compact — never wraps!) */}
        <Link
          href="/"
          onClick={() => setOpenMenu(null)}
          className="shrink-0 whitespace-nowrap"
        >
          <LexaNusaLogo variant="light" compact />
        </Link>

        {/* Center: Single-Line Executive Desktop Nav */}
        <nav className="hidden items-center gap-1 whitespace-nowrap lg:flex xl:gap-2">
          {/* 1. Produk */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("produk")}
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium transition xl:px-3 xl:text-[13px] ${
                openMenu === "produk"
                  ? "bg-[#EFF6FF] text-[#1D4ED8]"
                  : "text-[#334155] hover:bg-[#F4F7FB] hover:text-[#0B2545]"
              }`}
            >
              Produk
              <ChevronDown
                className={`h-3.5 w-3.5 transition ${openMenu === "produk" ? "rotate-180 text-[#1D4ED8]" : ""}`}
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
                  className="surface-elevated absolute left-0 top-full mt-2 w-[760px] rounded-xl border border-[#DCE4EF] bg-white p-5"
                >
                  <div className="grid grid-cols-3 gap-5">
                    {/* Col 1: LexaNusa Riset */}
                    <div className="space-y-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                        LexaNusa Riset
                      </p>
                      <Link
                        href="/klinik"
                        onClick={() => setOpenMenu(null)}
                        className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F4F7FB]"
                      >
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#F0F9FF] text-[#0369A1]">
                          <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-[#0B2545]">
                            Tanya Jawab Hukum
                          </p>
                          <p className="text-[11px] text-[#475569]">
                            Jawaban jelas merujuk pasal asli RI.
                          </p>
                        </div>
                      </Link>
                      <Link
                        href="/pusat-data"
                        onClick={() => setOpenMenu(null)}
                        className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F4F7FB]"
                      >
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#EFF6FF] text-[#1D4ED8]">
                          <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-[#0B2545]">
                            Pusat Data Peraturan
                          </p>
                          <p className="text-[11px] text-[#475569]">
                            Cari UU RI lengkap status berlaku &amp; JDIH.
                          </p>
                        </div>
                      </Link>
                      <Link
                        href="/workspace?nav=library"
                        onClick={() => setOpenMenu(null)}
                        className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F4F7FB]"
                      >
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#ECFDF5] text-[#047857]">
                          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-[#0B2545]">
                            Pustaka Internal &amp; SOP
                          </p>
                          <p className="text-[11px] text-[#475569]">
                            Unggah PDF buku, jurnal, &amp; standar perusahaan.
                          </p>
                        </div>
                      </Link>
                    </div>

                    {/* Col 2: LexaNusa Kerja */}
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#0B2545]">
                        LexaNusa Kerja
                      </p>
                      <Link
                        href="/workspace?inst=perusahaan&mod=corp-kontrak&tool=draft"
                        onClick={() => setOpenMenu(null)}
                        className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F4F7FB]"
                      >
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#EFF6FF] text-[#1D4ED8]">
                          <PenLine className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-[#0B2545]">
                            Studio Draf (Word/PDF)
                          </p>
                          <p className="text-[11px] text-[#475569]">
                            3 gaya template siap cetak &amp; meterai.
                          </p>
                        </div>
                      </Link>
                      <Link
                        href="/workspace?inst=perusahaan&mod=corp-kontrak&tool=review"
                        onClick={() => setOpenMenu(null)}
                        className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F4F7FB]"
                      >
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#FFFBEB] text-[#B45309]">
                          <FileSearch className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-[#0B2545]">
                            Periksa Risiko Dokumen
                          </p>
                          <p className="text-[11px] text-[#475569]">
                            Analisis risiko dengan penyamaran data pribadi otomatis.
                          </p>
                        </div>
                      </Link>
                      <Link
                        href="/workspace?inst=perusahaan&mod=corp-kontrak&tool=compare"
                        onClick={() => setOpenMenu(null)}
                        className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F4F7FB]"
                      >
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#EEF2FF] text-[#4338CA]">
                          <GitCompareArrows className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-[#0B2545]">
                            Bandingkan 2 Dokumen
                          </p>
                          <p className="text-[11px] text-[#475569]">
                            Temukan perbedaan pasal, perubahan isi, &amp; celah risiko.
                          </p>
                        </div>
                      </Link>
                      <Link
                        href="/workspace?inst=perusahaan&mod=corp-kontrak&tool=meeting"
                        onClick={() => setOpenMenu(null)}
                        className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F4F7FB]"
                      >
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#F0FDFA] text-[#0F766E]">
                          <Mic className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-[#0B2545]">
                            Ubah Rekaman Jadi Laporan
                          </p>
                          <p className="text-[11px] text-[#475569]">
                            Rekaman hingga 50 MB menjadi memo atau notulen.
                          </p>
                        </div>
                      </Link>
                      <Link
                        href="/workspace?inst=audit&mod=aud-hasil&tool=audit_lha"
                        onClick={() => setOpenMenu(null)}
                        className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F4F7FB]"
                      >
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#FFF1F2] text-[#BE123C]">
                          <ClipboardCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-[#0B2545]">
                            Mode Audit &amp; Kalender
                          </p>
                          <p className="text-[11px] text-[#475569]">
                            LHA, Rencana Tindak Lanjut, dan pengingat tenggat.
                          </p>
                        </div>
                      </Link>
                    </div>

                    {/* Col 3: Ekosistem & Mendatang */}
                    <div className="space-y-2">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#047857]">
                        Ekosistem &amp; Mendatang
                      </p>
                      <Link
                        href="/klinik"
                        onClick={() => setOpenMenu(null)}
                        className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F4F7FB]"
                      >
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#ECFDF5] text-[#047857]">
                          <HeartHandshake className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-semibold text-[#0B2545]">
                              Klinik Bahasa Awam
                            </p>
                            <span className="rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[10px] font-medium text-[#047857]">
                              Aktif
                            </span>
                          </div>
                          <p className="text-[11px] text-[#475569]">
                            Tanya masalah harian tanpa jargon.
                          </p>
                        </div>
                      </Link>
                      <Link
                        href="/pusat-data#pdp-hub"
                        onClick={() => setOpenMenu(null)}
                        className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F4F7FB]"
                      >
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#ECFDF5] text-[#047857]">
                          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-semibold text-[#0B2545]">
                              Pusat Data Pribadi
                            </p>
                            <span className="rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[10px] font-medium text-[#047857]">
                              Aktif
                            </span>
                          </div>
                          <p className="text-[11px] text-[#475569]">
                            Kepatuhan UU 27/2022.
                          </p>
                        </div>
                      </Link>
                      <Link
                        href="/produk#roadmap"
                        onClick={() => setOpenMenu(null)}
                        className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F4F7FB]"
                      >
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#FFFBEB] text-[#B45309]">
                          <GraduationCap className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-semibold text-[#475569]">
                              Akademi &amp; Event
                            </p>
                            <span className="rounded bg-[#FFFBEB] px-1.5 py-0.5 text-[10px] font-medium text-[#B45309]">
                              Segera Hadir
                            </span>
                          </div>
                          <p className="text-[11px] text-[#64748B]">
                            Pelatihan kepatuhan &amp; sertifikasi.
                          </p>
                        </div>
                      </Link>
                      <Link
                        href="/konsultasi"
                        onClick={() => setOpenMenu(null)}
                        className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-[#F4F7FB]"
                      >
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#ECFDF5] text-[#047857]">
                          <Users className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-semibold text-[#0B2545]">
                              Konsultasi Advokat Mitra
                            </p>
                            <span className="rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[10px] font-medium text-[#047857]">
                              Aktif
                            </span>
                          </div>
                          <p className="text-[11px] text-[#475569]">
                            Chat, Pesan Suara &amp; telaah bersama advokat berlisensi.
                          </p>
                        </div>
                      </Link>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[#DCE4EF] pt-3">
                    <span className="text-[11px] text-[#475569]">
                      Semua fitur inti siap digunakan langsung tanpa konfigurasi rumit.
                    </span>
                    <Link
                      href="/produk"
                      onClick={() => setOpenMenu(null)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
                    >
                      Lihat Semua Produk
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 2. Solusi */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("instansi")}
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium transition xl:px-3 xl:text-[13px] ${
                openMenu === "instansi"
                  ? "bg-[#EFF6FF] text-[#1D4ED8]"
                  : "text-[#334155] hover:bg-[#F4F7FB] hover:text-[#0B2545]"
              }`}
            >
              Solusi
              <ChevronDown
                className={`h-3.5 w-3.5 transition ${openMenu === "instansi" ? "rotate-180 text-[#1D4ED8]" : ""}`}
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
                  className="surface-elevated absolute left-0 top-full mt-2 w-[540px] rounded-xl border border-[#DCE4EF] bg-white p-4"
                >
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      {
                        label: "Orang Awam / UMKM / Pribadi",
                        desc: "Mode Simpel tanpa istilah hukum rumit.",
                        href: "/workspace?inst=perusahaan&mod=corp-kontrak&mode=simpel",
                        icon: User,
                        tile: "bg-[#F0F9FF] text-[#0369A1]",
                      },
                      {
                        label: "Perusahaan (Divisi Legal)",
                        desc: "6 modul legalitas, tata kelola PT, kontrak & kepatuhan.",
                        href: "/workspace?inst=perusahaan&mode=pro",
                        icon: Building2,
                        tile: "bg-[#EFF6FF] text-[#1D4ED8]",
                      },
                      {
                        label: "Kantor Hukum (Law Firm)",
                        desc: "Administrasi klien, perdata, pidana, & banding.",
                        href: "/workspace?inst=lawfirm&mode=pro",
                        icon: Scale,
                        tile: "bg-[#EEF2FF] text-[#4338CA]",
                      },
                      {
                        label: "Lembaga Bantuan Hukum (LBH)",
                        desc: "Formulir bahasa sederhana, pesan suara, dan pro bono.",
                        href: "/workspace?inst=lbh&mode=simpel",
                        icon: HeartHandshake,
                        tile: "bg-[#ECFDF5] text-[#047857]",
                      },
                      {
                        label: "Audit & Audit Hukum",
                        desc: "Perencanaan, kertas kerja, objek, & LHA.",
                        href: "/workspace?inst=audit&mode=pro",
                        icon: ClipboardCheck,
                        tile: "bg-[#FFFBEB] text-[#B45309]",
                      },
                      {
                        label: "Lembaga Pemerintahan",
                        desc: "Peraturan UU 12/2011, SK/SE, PBJ, PTUN, JDIH.",
                        href: "/workspace?inst=pemerintahan&mode=pro",
                        icon: Landmark,
                        tile: "bg-[#F0FDFA] text-[#0F766E]",
                      },
                      {
                        label: "Kurator & Pengurus PKPU",
                        desc: "UU 37/2004, 10 register, kalkulator 270 hari, & lelang.",
                        href: "/workspace?inst=kurator_pkpu&mode=pro",
                        icon: ClipboardCheck,
                        tile: "bg-[#FFF1F2] text-[#BE123C]",
                      },
                      {
                        label: "Notaris & PPAT",
                        desc: "Konsep akta AHU/PPAT, komparisi, pajak properti & 7 register.",
                        href: "/workspace?inst=notaris_ppat&mode=pro",
                        icon: PenLine,
                        tile: "bg-[#EFF6FF] text-[#1D4ED8]",
                      },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.label}
                          href={item.href}
                          onClick={() => setOpenMenu(null)}
                          className="flex items-start gap-2.5 rounded-lg p-2.5 hover:bg-[#F4F7FB]"
                        >
                          <span
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${item.tile}`}
                          >
                            <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-[#0B2545]">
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
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium transition xl:px-3 xl:text-[13px] ${
                openMenu === "pusat"
                  ? "bg-[#EFF6FF] text-[#1D4ED8]"
                  : "text-[#334155] hover:bg-[#F4F7FB] hover:text-[#0B2545]"
              }`}
            >
              Pusat Hukum
              <ChevronDown
                className={`h-3.5 w-3.5 transition ${openMenu === "pusat" ? "rotate-180 text-[#1D4ED8]" : ""}`}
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
                  className="surface-elevated absolute left-0 top-full mt-2 w-[350px] space-y-1 rounded-xl border border-[#DCE4EF] bg-white p-3"
                >
                  <Link
                    href="/pusat-data"
                    onClick={() => setOpenMenu(null)}
                    className="flex items-start gap-2.5 rounded-lg p-2.5 hover:bg-[#F4F7FB]"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#EFF6FF] text-[#1D4ED8]">
                      <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#0B2545]">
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
                    className="flex items-start gap-2.5 rounded-lg p-2.5 hover:bg-[#F4F7FB]"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#F0F9FF] text-[#0369A1]">
                      <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#0B2545]">
                        Klinik Tanya Jawab Hukum
                      </p>
                      <p className="text-[11px] text-[#475569]">
                        Tanya masalah hukum harian dengan bahasa sederhana.
                      </p>
                    </div>
                  </Link>
                  <Link
                    href="/pusat-data#pdp-hub"
                    onClick={() => setOpenMenu(null)}
                    className="flex items-start gap-2.5 rounded-lg p-2.5 hover:bg-[#F4F7FB]"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#ECFDF5] text-[#047857]">
                      <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#0B2545]">
                        Pusat Kepatuhan UU PDP
                      </p>
                      <p className="text-[11px] text-[#475569]">
                        Penyamaran data pribadi otomatis &amp; kesiapan 16 Jan 2027.
                      </p>
                    </div>
                  </Link>
                  <Link
                    href="/workspace?nav=calendar"
                    onClick={() => setOpenMenu(null)}
                    className="flex items-start gap-2.5 rounded-lg p-2.5 hover:bg-[#F4F7FB]"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#FFF1F2] text-[#BE123C]">
                      <Calendar className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#0B2545]">
                        Kelengkapan &amp; Tenggat Waktu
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

          {/* 4. Konsultasi */}
          <Link
            href="/konsultasi"
            onClick={() => setOpenMenu(null)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-semibold text-[#047857] transition hover:bg-[#ECFDF5] xl:px-3 xl:text-[13px]"
          >
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#047857]" />
            Konsultasi
          </Link>

          {/* 5. Program Akses */}
          <Link
            href="/paket"
            onClick={() => setOpenMenu(null)}
            className="whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium text-[#334155] transition hover:bg-[#F4F7FB] hover:text-[#0B2545] xl:px-3 xl:text-[13px]"
          >
            Program Akses
          </Link>

          {/* 6. Keamanan */}
          <Link
            href="/keamanan"
            onClick={() => setOpenMenu(null)}
            className="whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium text-[#334155] transition hover:bg-[#F4F7FB] hover:text-[#0B2545] xl:px-3 xl:text-[13px]"
          >
            Keamanan
          </Link>
        </nav>

        {/* Right: Compact Single-Line Controls (Zero Wrapping!) */}
        <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
          <div
            className="inline-flex items-center rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] p-0.5"
            role="group"
            aria-label="Mode tampilan"
          >
            <button
              type="button"
              onClick={() => setUxMode("simpel")}
              className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold transition sm:px-2.5 ${
                uxMode === "simpel"
                  ? "bg-[#1D4ED8] text-white shadow-2xs"
                  : "text-[#475569] hover:text-[#0B2545]"
              }`}
            >
              Simpel
            </button>
            <button
              type="button"
              onClick={() => setUxMode("pro")}
              className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold transition sm:px-2.5 ${
                uxMode === "pro"
                  ? "bg-[#0B2545] text-white shadow-2xs"
                  : "text-[#475569] hover:text-[#0B2545]"
              }`}
            >
              Pro
            </button>
          </div>

          {/* Compact Aa & Bantuan Popover */}
          <div className="relative hidden md:block">
            <button
              type="button"
              onClick={() => toggleMenu("akses")}
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                openMenu === "akses"
                  ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                  : "border-[#DCE4EF] bg-white text-[#334155] hover:border-[#94A3B8] hover:text-[#0B2545]"
              }`}
              aria-label="Ukuran huruf dan bantuan"
            >
              <span>Aa</span>
              <ChevronDown
                className={`h-3 w-3 transition ${openMenu === "akses" ? "rotate-180" : ""}`}
                strokeWidth={2}
              />
            </button>

            <AnimatePresence>
              {openMenu === "akses" && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.15 }}
                  className="surface-elevated absolute right-0 top-full mt-2 w-56 space-y-3 rounded-xl border border-[#DCE4EF] bg-white p-3.5"
                >
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                      Ukuran Huruf
                    </p>
                    <div className="grid grid-cols-3 gap-1 rounded-lg border border-[#DCE4EF] bg-[#F8FAFC] p-1 text-xs font-bold">
                      {[
                        { scale: 100 as const, label: "A-" },
                        { scale: 112 as const, label: "Normal" },
                        { scale: 125 as const, label: "A+" },
                      ].map((opt) => (
                        <button
                          key={opt.scale}
                          type="button"
                          onClick={() => setFontScale(opt.scale)}
                          className={`rounded-md py-1.5 transition ${
                            fontScale === opt.scale
                              ? "bg-[#1D4ED8] text-white"
                              : "text-[#334155] hover:bg-white"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      setHelpOpen(true);
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE]"
                  >
                    <HelpCircle className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Panduan &amp; Bantuan</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Link
            href="/workspace"
            className="btn-tactile hidden items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] lg:inline-flex"
          >
            Buka Studio
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] hover:bg-[#F4F7FB] lg:hidden"
            aria-label="Buka menu navigasi"
          >
            <Menu className="h-4 w-4" strokeWidth={1.8} />
            <span>Menu</span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0B2545]/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex h-full w-[310px] max-w-[88vw] flex-col overflow-y-auto overscroll-contain bg-white p-5 pb-[max(2rem,env(safe-area-inset-bottom))] shadow-xl">
            <div className="flex items-center justify-between border-b border-[#DCE4EF] pb-3.5">
              <LexaNusaLogo variant="light" compact />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EF] px-2.5 py-1.5 text-xs font-semibold text-[#0B2545]"
                aria-label="Tutup menu"
              >
                <X className="h-4 w-4" strokeWidth={1.8} />
                <span>Tutup</span>
              </button>
            </div>

            {/* Primary Studio CTA inside Mobile Drawer */}
            <Link
              href="/workspace"
              onClick={() => setMobileOpen(false)}
              className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF]"
            >
              <span>Buka Studio Kerja</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </Link>

            {/* Font Size & Help Controls inside Mobile Drawer */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="flex items-center justify-between rounded-lg border border-[#DCE4EF] bg-[#F8FAFC] p-1 text-[11px] font-bold">
                {[
                  { scale: 100 as const, label: "A-" },
                  { scale: 112 as const, label: "Normal" },
                  { scale: 125 as const, label: "A+" },
                ].map((opt) => (
                  <button
                    key={opt.scale}
                    type="button"
                    onClick={() => setFontScale(opt.scale)}
                    className={`flex-1 rounded py-1.5 ${
                      fontScale === opt.scale
                        ? "bg-[#1D4ED8] text-white"
                        : "text-[#334155]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setHelpOpen(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1.5 text-xs font-semibold text-[#1D4ED8]"
              >
                <HelpCircle className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Bantuan</span>
              </button>
            </div>

            {/* Simpel / Pro switcher on mobile */}
            <div className="mt-4 flex items-center justify-between rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3 py-2">
              <span className="text-xs font-medium text-[#0B2545]">
                Mode Bahasa
              </span>
              <div className="inline-flex rounded-md border border-[#DCE4EF] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setUxMode("simpel")}
                  className={`rounded px-2.5 py-1 text-xs font-medium ${
                    uxMode === "simpel"
                      ? "bg-[#1D4ED8] text-white"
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
                      ? "bg-[#1D4ED8] text-white"
                      : "text-[#475569]"
                  }`}
                >
                  Pro
                </button>
              </div>
            </div>

            <div className="mt-5 space-y-5 text-sm">
              <div className="space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                  Menu Utama
                </p>
                {[
                  { label: "Beranda", href: "/" },
                  { label: "Buka Ruang Kerja", href: "/workspace" },
                  { label: "Konsultasi Advokat Mitra", href: "/konsultasi" },
                  { label: "Klinik Tanya Jawab Hukum", href: "/klinik" },
                  { label: "Pusat Data Peraturan RI", href: "/pusat-data" },
                  { label: "Katalog Produk & Roadmap", href: "/produk" },
                  { label: "Program Akses & Kemitraan", href: "/paket" },
                  { label: "Keamanan & Kepatuhan (UU PDP)", href: "/keamanan" },
                ].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-lg px-3 py-2.5 text-xs font-medium text-[#0B2545] hover:bg-[#EFF6FF]"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>

              <div className="space-y-1 border-t border-[#DCE4EF] pt-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                  Solusi Instansi
                </p>
                {[
                  { label: "Pribadi / UMKM (Simpel)", href: "/workspace?inst=perusahaan&mod=corp-kontrak&mode=simpel" },
                  { label: "Perusahaan (Divisi Legal)", href: "/workspace?inst=perusahaan&mode=pro" },
                  { label: "Kantor Hukum (Law Firm)", href: "/workspace?inst=lawfirm&mode=pro" },
                  { label: "Lembaga Bantuan Hukum (LBH)", href: "/workspace?inst=lbh&mode=simpel" },
                  { label: "Audit & Audit Hukum", href: "/workspace?inst=audit&mode=pro" },
                  { label: "Lembaga Pemerintahan", href: "/workspace?inst=pemerintahan&mode=pro" },
                  { label: "Kurator & Pengurus PKPU", href: "/workspace?inst=kurator_pkpu&mode=pro" },
                  { label: "Notaris & PPAT", href: "/workspace?inst=notaris_ppat&mode=pro" },
                ].map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-lg px-3 py-2 text-xs text-[#475569] hover:bg-[#EFF6FF] hover:text-[#0B2545]"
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
