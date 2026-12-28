"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  ClipboardCheck,
  Compass,
  ExternalLink,
  FileSearch,
  GitCompareArrows,
  HeartHandshake,
  Landmark,
  MessageSquare,
  Mic,
  PenLine,
  Scale,
  Search,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { CitationInspectorDrawer } from "@/components/CitationInspectorDrawer";
import { PortalFooter } from "@/components/PortalFooter";
import { PortalHeader } from "@/components/PortalHeader";
import { VoiceNoteTrigger } from "@/components/VoiceNoteTrigger";
import { HeroDossier3D } from "@/components/motion/HeroDossier3D";
import {
  RevealSection,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/RevealSection";
import { TiltCard3D } from "@/components/motion/TiltCard3D";
import { anonymizeIndonesianPii } from "@/lib/anonymizer";
import { VERIFIED_STATUTE_CORPUS } from "@/lib/legal-corpus";
import { writeUxMode } from "@/lib/ux-mode";
import type {
  InstitutionType,
  StatuteCorpusEntry,
  VerifiedCitation,
  VoiceCommandResult,
} from "@/types/legal";

const CORPUS_TOPICS = [
  "Semua",
  "Korporasi & Kontrak",
  "Data Pribadi & Siber",
  "Ketenagakerjaan",
  "Litigasi & Advokat",
  "Pemerintahan & Perizinan",
  "Bantuan Hukum",
] as const;

function matchesTopic(entry: StatuteCorpusEntry, topic: string): boolean {
  if (topic === "Semua") return true;
  const hay = `${entry.kategori} ${entry.regulasi} ${entry.judul}`.toLowerCase();
  if (topic === "Korporasi & Kontrak") {
    return (
      hay.includes("perjanjian") ||
      hay.includes("perseroan") ||
      hay.includes("korporasi")
    );
  }
  if (topic === "Data Pribadi & Siber") {
    return hay.includes("data pribadi") || hay.includes("ite") || hay.includes("ai");
  }
  if (topic === "Ketenagakerjaan") {
    return hay.includes("ketenagakerjaan") || hay.includes("cipta kerja");
  }
  if (topic === "Litigasi & Advokat") {
    return (
      hay.includes("acara") ||
      hay.includes("arbitrase") ||
      hay.includes("advokat") ||
      hay.includes("pidana") ||
      hay.includes("ptun")
    );
  }
  if (topic === "Pemerintahan & Perizinan") {
    return (
      hay.includes("peraturan") ||
      hay.includes("administrasi") ||
      hay.includes("perizinan") ||
      hay.includes("oss")
    );
  }
  if (topic === "Bantuan Hukum") {
    return hay.includes("bantuan hukum");
  }
  return true;
}

function detectSmartRouteFromText(text: string): string {
  const q = text.trim();
  const lower = q.toLowerCase();
  const encoded = encodeURIComponent(q);

  if (
    lower.includes("bandingkan") ||
    lower.includes("perbedaan") ||
    lower.includes("vs")
  ) {
    return `/workspace?inst=perusahaan&mod=corp-kontrak&tool=compare`;
  }
  if (
    lower.includes("periksa") ||
    lower.includes("review") ||
    lower.includes("cek kontrak") ||
    lower.includes("cek surat") ||
    lower.includes("risiko")
  ) {
    return `/workspace?inst=perusahaan&mod=corp-kontrak&tool=review`;
  }
  if (
    lower.includes("buat") ||
    lower.includes("susun") ||
    lower.includes("draf") ||
    lower.includes("draft") ||
    lower.includes("perjanjian") ||
    lower.includes("kontrak") ||
    lower.includes("somasi") ||
    lower.includes("surat kuasa") ||
    lower.includes("mou") ||
    lower.includes("nda")
  ) {
    return `/workspace?inst=perusahaan&mod=corp-kontrak&tool=draft&q=${encoded}`;
  }
  return `/klinik?q=${encoded}`;
}

export function PortalHomePage() {
  const router = useRouter();
  const [commandInput, setCommandInput] = useState("");
  const [showVnBar, setShowVnBar] = useState(false);

  // Guided 2-step modal ("Panduan Cepat")
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideStep, setGuideStep] = useState<1 | 2>(1);
  const [guideRole, setGuideRole] = useState<{
    inst: InstitutionType;
    ux: "simpel" | "pro";
    label: string;
  } | null>(null);

  // Live Regulation Corpus Search
  const [corpusQuery, setCorpusQuery] = useState("");
  const [corpusTopic, setCorpusTopic] = useState<string>("Semua");
  const [inspectedCitation, setInspectedCitation] =
    useState<VerifiedCitation | null>(null);

  const filteredCorpus = useMemo(() => {
    const q = corpusQuery.trim().toLowerCase();
    return VERIFIED_STATUTE_CORPUS.filter((entry) => {
      if (!matchesTopic(entry, corpusTopic)) return false;
      if (!q) return true;
      return (
        entry.regulasi.toLowerCase().includes(q) ||
        entry.pasal.toLowerCase().includes(q) ||
        entry.judul.toLowerCase().includes(q) ||
        entry.teks_substansi.toLowerCase().includes(q) ||
        entry.kata_kunci.some((k) => k.toLowerCase().includes(q))
      );
    }).slice(0, 6);
  }, [corpusQuery, corpusTopic]);

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commandInput.trim()) {
      router.push("/workspace");
      return;
    }
    const safe = anonymizeIndonesianPii(commandInput).maskedText;
    router.push(detectSmartRouteFromText(safe));
  };

  const handleVoiceCommand = (voiceRes: VoiceCommandResult) => {
    const safe = anonymizeIndonesianPii(voiceRes.instruksi_rapi).maskedText;
    const encoded = encodeURIComponent(safe);
    if (voiceRes.intent === "lbh") {
      router.push(
        `/workspace?inst=lbh&mod=lbh-penerimaan&tool=lbh_intake&q=${encoded}&mode=simpel`
      );
      return;
    }
    if (voiceRes.intent === "memo") {
      router.push(
        `/workspace?inst=perusahaan&mod=corp-kepatuhan&tool=legal_memo&q=${encoded}`
      );
      return;
    }
    if (voiceRes.intent === "chat") {
      router.push(`/klinik?q=${encoded}`);
      return;
    }
    const inst = voiceRes.rekomendasi_instansi ?? "perusahaan";
    router.push(
      `/workspace?inst=${inst}&mod=corp-kontrak&tool=draft&q=${encoded}`
    );
  };

  const openInspectorFromCorpus = (entry: StatuteCorpusEntry) => {
    setInspectedCitation({
      source_id: entry.source_id,
      regulasi: `${entry.regulasi} — ${entry.pasal}`,
      status_verifikasi: "Terverifikasi Pustaka",
      status_berlaku: entry.status_berlaku,
      keterangan_status: entry.keterangan_status,
      kutipan_relevan: entry.teks_substansi,
      url_resmi: entry.url_resmi,
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FB] text-[#0B2545]">
      <PortalHeader />

      <main className="flex-1">
        {/* ================================================================ */}
        {/* HERO SECTION — AUTHORITATIVE CORPORATE NAVY SPLIT HERO           */}
        {/* ================================================================ */}
        <section className="hero-navy-surface overflow-hidden px-4 pb-20 pt-12 sm:px-8 sm:pb-24 sm:pt-16">
          <div
            aria-hidden="true"
            className="hero-navy-grid pointer-events-none absolute inset-0"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-1/4 h-[380px] w-[380px] rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(59,130,246,0.22) 0%, rgba(59,130,246,0) 70%)",
              filter: "blur(60px)",
            }}
          />

          <div className="relative z-10 mx-auto max-w-6xl">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <div className="space-y-4">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-[11px] font-medium text-[#EFF6FF] backdrop-blur-xs">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                    Platform Kerja Hukum Terpadu Indonesia
                  </span>

                  <h1 className="font-legal-serif text-3xl font-bold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
                    Semua Urusan Hukum, Selesai di Satu Tempat.
                  </h1>

                  <p className="max-w-2xl text-sm leading-relaxed text-[#DBEAFE] sm:text-base">
                    Susun kontrak, periksa risiko dokumen, ubah rekaman rapat
                    menjadi laporan, hingga pantau izin dan batas waktu. Pilih
                    layanan di bawah, ketik kebutuhan Anda, atau sampaikan
                    melalui rekaman suara.
                  </p>
                </div>

                {/* Elevated Full-Width White Command Box (Zero Truncation!) */}
                <div className="space-y-3">
                  <form
                    onSubmit={handleCommandSubmit}
                    className="rounded-xl border border-white/25 bg-white p-3 shadow-[0_18px_40px_-14px_rgba(7,22,43,0.45)] transition focus-within:ring-4 focus-within:ring-[#60A5FA]/35"
                  >
                    <textarea
                      rows={2}
                      value={commandInput}
                      onChange={(e) => setCommandInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleCommandSubmit(e);
                        }
                      }}
                      placeholder="Contoh: Buatkan perjanjian kerja sama bagi hasil 70% dan 30%, atau ajukan pertanyaan hukum..."
                      className="w-full resize-none bg-transparent px-2 py-1.5 text-sm leading-relaxed text-[#0B2545] placeholder:text-[#64748B] focus:outline-none"
                    />
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2.5">
                      <button
                        type="button"
                        onClick={() => setShowVnBar((v) => !v)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#99F6E4] bg-[#F0FDFA] px-3 py-2 text-xs font-semibold text-[#0F766E] transition hover:bg-[#CCFBF1]"
                      >
                        <Mic className="h-3.5 w-3.5" strokeWidth={1.85} />
                        Rekam Suara
                      </button>
                      <button
                        type="submit"
                        className="btn-tactile inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                      >
                        Kerjakan Sekarang
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.85} />
                      </button>
                    </div>
                  </form>

                  <AnimatePresence>
                    {showVnBar && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2 }}
                        className="rounded-xl border border-[#DCE4EF] bg-white p-4 text-[#0B2545] shadow-lg"
                      >
                        <p className="mb-2 text-xs text-[#475569]">
                          Rekam instruksi secara langsung atau unggah berkas
                          rekaman suara (data pribadi disamarkan secara
                          otomatis):
                        </p>
                        <VoiceNoteTrigger
                          institution="perusahaan"
                          mode="auto"
                          label="Mulai Rekam Suara"
                          onResult={handleVoiceCommand}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setGuideStep(1);
                        setGuideRole(null);
                        setGuideOpen(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-medium text-[#EFF6FF] transition hover:bg-white/20"
                    >
                      <Compass className="h-4 w-4 text-[#93C5FD]" strokeWidth={1.75} />
                      Belum yakin mulai dari mana? Gunakan Panduan Cepat
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Interactive 3D Floating Legal Dossier */}
              <div className="lg:col-span-5">
                <HeroDossier3D />
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 6 COLOR-CODED EVERYDAY SERVICE CARDS (OVERLAPPING HERO)          */}
        {/* ================================================================ */}
        <section className="relative z-20 -mt-10 px-4 sm:px-8">
          <div className="mx-auto max-w-6xl">
            <StaggerGroup className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Buat Kontrak & Dokumen",
                  desc: "Tulis instruksi atau rekam suara untuk menyusun draf Word dan PDF yang rapi.",
                  href: "/workspace?inst=perusahaan&mod=corp-kontrak&tool=draft",
                  icon: PenLine,
                  tile: "bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#BFDBFE]",
                  topAccent: "border-t-[3px] border-t-[#1D4ED8]",
                },
                {
                  title: "Periksa Risiko Dokumen",
                  desc: "Unggah PDF, Word, atau foto untuk melihat potensi risiko dan saran perbaikan.",
                  href: "/workspace?inst=perusahaan&mod=corp-kontrak&tool=review",
                  icon: FileSearch,
                  tile: "bg-[#FFFBEB] text-[#B45309] ring-1 ring-[#FDE68A]",
                  topAccent: "border-t-[3px] border-t-[#D97706]",
                },
                {
                  title: "Bandingkan 2 Dokumen",
                  desc: "Temukan perbedaan pasal, perubahan isi, dan celah risiko antarversi.",
                  href: "/workspace?inst=perusahaan&mod=corp-kontrak&tool=compare",
                  icon: GitCompareArrows,
                  tile: "bg-[#EEF2FF] text-[#4338CA] ring-1 ring-[#C7D2FE]",
                  topAccent: "border-t-[3px] border-t-[#4338CA]",
                },
                {
                  title: "Ubah Rekaman Jadi Laporan",
                  desc: "Rekam rapat atau unggah audio hingga 50 MB menjadi memo atau notulen.",
                  href: "/workspace?inst=perusahaan&mod=corp-kontrak&tool=meeting",
                  icon: Mic,
                  tile: "bg-[#F0FDFA] text-[#0F766E] ring-1 ring-[#99F6E4]",
                  topAccent: "border-t-[3px] border-t-[#0F766E]",
                },
                {
                  title: "Tanya Jawab Hukum",
                  desc: "Dapatkan penjelasan sederhana lengkap dengan pasal asli yang berlaku.",
                  href: "/klinik",
                  icon: MessageSquare,
                  tile: "bg-[#F0F9FF] text-[#0369A1] ring-1 ring-[#BAE6FD]",
                  topAccent: "border-t-[3px] border-t-[#0369A1]",
                },
                {
                  title: "Kelengkapan & Tenggat Waktu",
                  desc: "Pantau berkas yang kurang, masa izin, kontrak, dan jadwal penting.",
                  href: "/workspace?nav=calendar",
                  icon: Calendar,
                  tile: "bg-[#FFF1F2] text-[#BE123C] ring-1 ring-[#FECDD3]",
                  topAccent: "border-t-[3px] border-t-[#BE123C]",
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <StaggerItem key={card.title}>
                    <TiltCard3D maxTilt={4} className={card.topAccent}>
                      <Link
                        href={card.href}
                        className="group flex h-full items-start gap-3.5 p-5"
                      >
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-105 ${card.tile}`}
                        >
                          <Icon className="h-4.5 w-4.5" strokeWidth={1.85} />
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-[#0B2545] group-hover:text-[#1D4ED8]">
                            {card.title}
                          </p>
                          <p className="text-xs leading-relaxed text-[#475569]">
                            {card.desc}
                          </p>
                        </div>
                      </Link>
                    </TiltCard3D>
                  </StaggerItem>
                );
              })}
            </StaggerGroup>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION: KONSULTASI ADVOKAT MITRA SHOWCASE                       */}
        {/* ================================================================ */}
        <section className="px-4 pt-14 sm:px-8">
          <div className="mx-auto max-w-6xl overflow-hidden rounded-2xl border border-[#BFDBFE] bg-gradient-to-br from-[#0B2545] via-[#103563] to-[#164982] p-6 text-white shadow-md sm:p-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl space-y-2.5">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#93C5FD]">
                  <span className="h-2 w-2 rounded-full bg-[#34D399]" />
                  Layanan Baru · Advokat Mitra Terkurasi Seluruh Indonesia
                </div>
                <h2 className="font-legal-serif text-2xl font-bold text-white sm:text-3xl">
                  Konsultasi Advokat Mitra — Satu-Satunya yang Terhubung
                  Langsung ke Studio Berkas
                </h2>
                <p className="text-sm leading-relaxed text-[#CBD5E1]">
                  Pilih advokat berlisensi sesuai bidang dan domisili, lihat
                  tarif transparan sejak awal, kirim chat, Pesan Suara, atau
                  foto bukti secara rahasia, lalu ubah hasil nasihat menjadi
                  draf surat atau perjanjian siap cetak di Studio Berkas.
                </p>
                <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-[#BFDBFE]">
                  <span className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1">
                    Mulai Rp 75.000 / 30 Menit
                  </span>
                  <span className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1">
                    Cek Benturan Kepentingan
                  </span>
                  <span className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1">
                    Ringkasan Resmi PDF &amp; Word
                  </span>
                  <span className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1">
                    Kuota Korporasi &amp; Tim Legal
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:flex-col">
                <Link
                  href="/konsultasi"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-xs font-bold text-[#0B2545] shadow-sm transition hover:bg-[#EFF6FF]"
                >
                  Pilih Advokat Mitra Sekarang
                  <ArrowRight className="h-4 w-4 text-[#1D4ED8]" strokeWidth={2} />
                </Link>
                <p className="text-center text-[11px] text-[#93C5FD]">
                  Rahasia Klien–Advokat · Pasal 19 UU Advokat
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION: PILIH SESUAI PERAN ANDA (6 COLORED ROLE CARDS)          */}
        {/* ================================================================ */}
        <section className="px-4 py-14 sm:px-8">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="max-w-2xl space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                Ruang Kerja Terpersonalisasi
              </p>
              <h2 className="font-legal-serif text-2xl font-bold text-[#0B2545] sm:text-3xl">
                Pilih Sesuai Peran Anda
              </h2>
              <p className="text-sm text-[#475569]">
                Menu, daftar berkas, dan bahasa panduan otomatis menyesuaikan
                instansi atau kebutuhan kerja Anda.
              </p>
            </div>

            <StaggerGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Pribadi, Mahasiswa & UMKM",
                  badge: "Mode Simpel",
                  badgeClass: "bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD]",
                  tile: "bg-[#F0F9FF] text-[#0369A1] ring-1 ring-[#BAE6FD]",
                  desc: "Bahasa sehari-hari tanpa jargon rumit untuk sewa, kerja sama usaha, utang piutang, atau hak pekerja.",
                  href: "/workspace?inst=perusahaan&mod=corp-kontrak&mode=simpel",
                  icon: User,
                },
                {
                  title: "Perusahaan (Divisi Legal)",
                  badge: "6 Modul",
                  badgeClass: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]",
                  tile: "bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#BFDBFE]",
                  desc: "Legalitas PT, tata kelola RUPS, kontrak komersial, ketenagakerjaan, aset/HKI, serta kepatuhan dan sengketa.",
                  href: "/workspace?inst=perusahaan&mode=pro",
                  icon: Building2,
                },
                {
                  title: "Kantor Hukum (Law Firm)",
                  badge: "5 Modul",
                  badgeClass: "bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE]",
                  tile: "bg-[#EEF2FF] text-[#4338CA] ring-1 ring-[#C7D2FE]",
                  desc: "Administrasi klien & KYC, non-litigasi (LO/LDD), gugatan perdata, pembelaan pidana, hingga banding/kasasi/PK.",
                  href: "/workspace?inst=lawfirm&mode=pro",
                  icon: Scale,
                },
                {
                  title: "Lembaga Bantuan Hukum (LBH)",
                  badge: "4 Modul + Suara",
                  badgeClass: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
                  tile: "bg-[#ECFDF5] text-[#047857] ring-1 ring-[#A7F3D0]",
                  desc: "Penerimaan perkara bahasa sederhana & rekam suara, verifikasi KTP/SKTM, pendampingan pro bono, dan advokasi.",
                  href: "/workspace?inst=lbh&mode=simpel",
                  icon: HeartHandshake,
                },
                {
                  title: "Audit (termasuk Audit Hukum)",
                  badge: "4 Modul + LHA",
                  badgeClass: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
                  tile: "bg-[#FFFBEB] text-[#B45309] ring-1 ring-[#FDE68A]",
                  desc: "Perencanaan & DRL, kertas kerja pelaksanaan, objek pemeriksaan, hingga LHA, Management Letter, dan Rencana Tindak Lanjut.",
                  href: "/workspace?inst=audit&mode=pro",
                  icon: ClipboardCheck,
                },
                {
                  title: "Lembaga Pemerintahan",
                  badge: "5 Modul",
                  badgeClass: "bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]",
                  tile: "bg-[#F0FDFA] text-[#0F766E] ring-1 ring-[#99F6E4]",
                  desc: "Pembentukan peraturan UU 12/2011, SK/SE/Nota Dinas, kerja sama/PBJ, jawaban PTUN, dan dokumentasi JDIH.",
                  href: "/workspace?inst=pemerintahan&mode=pro",
                  icon: Landmark,
                },
                {
                  title: "Kurator & Pengurus PKPU",
                  badge: "UU 37/2004 + 10 Register",
                  badgeClass: "bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]",
                  tile: "bg-[#FFF1F2] text-[#BE123C] ring-1 ring-[#FECDD3]",
                  desc: "Pengurusan PKPU, pencocokan piutang, proposal perdamaian, pemberesan boedel, lelang gagal, kalkulator 45/270 hari, & 10 register.",
                  href: "/workspace?inst=kurator_pkpu&mode=pro",
                  icon: ClipboardCheck,
                },
                {
                  title: "Notaris & PPAT",
                  badge: "6 Modul + 7 Register",
                  badgeClass: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]",
                  tile: "bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#BFDBFE]",
                  desc: "Konsep akta badan usaha (AHU), PPJB/AJB/APHT, jaminan fidusia, PMPJ, generator komparisi, kalkulator pajak properti, & 7 register wajib.",
                  href: "/workspace?inst=notaris_ppat&mode=pro",
                  icon: PenLine,
                },
              ].map((role) => {
                const Icon = role.icon;
                return (
                  <StaggerItem key={role.title}>
                    <TiltCard3D maxTilt={4}>
                      <Link
                        href={role.href}
                        className="group flex h-full flex-col justify-between p-5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <div
                              className={`flex h-9 w-9 items-center justify-center rounded-lg ${role.tile}`}
                            >
                              <Icon className="h-4 w-4" strokeWidth={1.85} />
                            </div>
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${role.badgeClass}`}
                            >
                              {role.badge}
                            </span>
                          </div>
                          <h3 className="mt-4 text-base font-semibold text-[#0B2545] group-hover:text-[#1D4ED8]">
                            {role.title}
                          </h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                            {role.desc}
                          </p>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-[#DCE4EF] pt-3 text-xs font-semibold text-[#1D4ED8]">
                          <span>Masuk Ruang Kerja</span>
                          <ArrowRight
                            className="h-4 w-4 transition group-hover:translate-x-1"
                            strokeWidth={1.85}
                          />
                        </div>
                      </Link>
                    </TiltCard3D>
                  </StaggerItem>
                );
              })}
            </StaggerGroup>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION: EKOSISTEM PRODUK LEXANUSA (3 TINTED PILLARS)            */}
        {/* ================================================================ */}
        <section className="border-y border-[#DCE4EF] bg-white px-4 py-14 sm:px-8">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="max-w-2xl space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                  Ekosistem Produk
                </p>
                <h2 className="font-legal-serif text-2xl font-bold text-[#0B2545] sm:text-3xl">
                  Ekosistem Produk LexaNusa
                </h2>
              </div>
              <Link
                href="/produk"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                Lihat Katalog Lengkap
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              {/* Pillar 1: Blue */}
              <div className="overflow-hidden rounded-xl border border-[#BFDBFE] bg-white shadow-xs">
                <div className="border-b border-[#BFDBFE] bg-[#EFF6FF] px-5 py-3.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                    LexaNusa Riset
                  </p>
                </div>
                <ul className="space-y-3 p-5 text-xs text-[#475569]">
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" strokeWidth={2.2} />
                    <span>
                      <strong className="text-[#0B2545]">Tanya Jawab Bersitasi:</strong>{" "}
                      Jawaban merujuk pasal terverifikasi beserta pemeriksaan JDIH resmi.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" strokeWidth={2.2} />
                    <span>
                      <strong className="text-[#0B2545]">Pusat Data Peraturan RI:</strong>{" "}
                      Status keberlakuan pasal ditampilkan secara eksplisit.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" strokeWidth={2.2} />
                    <span>
                      <strong className="text-[#0B2545]">Pustaka Internal &amp; SOP:</strong>{" "}
                      Unggah PDF buku, jurnal, dan standar perusahaan Anda sendiri.
                    </span>
                  </li>
                </ul>
              </div>

              {/* Pillar 2: Navy */}
              <div className="overflow-hidden rounded-xl border border-[#CBD5E1] bg-white shadow-xs">
                <div className="border-b border-[#163B6B] bg-[#0B2545] px-5 py-3.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-white">
                    LexaNusa Kerja
                  </p>
                </div>
                <ul className="space-y-3 p-5 text-xs text-[#475569]">
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B2545]" strokeWidth={2.2} />
                    <span>
                      <strong className="text-[#0B2545]">Studio Draf 3 Template:</strong>{" "}
                      Klasik Hukum, Korporat Modern, &amp; Naskah Dinas siap Word/PDF.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B2545]" strokeWidth={2.2} />
                    <span>
                      <strong className="text-[#0B2545]">Periksa, Bandingkan &amp; Rekam Rapat:</strong>{" "}
                      Pemeriksaan risiko, perbandingan 2 dokumen, &amp; rekaman hingga 50 MB.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B2545]" strokeWidth={2.2} />
                    <span>
                      <strong className="text-[#0B2545]">Mode Audit &amp; Kalender Tenggat:</strong>{" "}
                      LHA, Management Letter, Rencana Tindak Lanjut, &amp; ekspor kalender .ics.
                    </span>
                  </li>
                </ul>
              </div>

              {/* Pillar 3: Emerald */}
              <div className="overflow-hidden rounded-xl border border-[#A7F3D0] bg-white shadow-xs">
                <div className="border-b border-[#A7F3D0] bg-[#ECFDF5] px-5 py-3.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                    Kepatuhan &amp; Publik
                  </p>
                </div>
                <ul className="space-y-3 p-5 text-xs text-[#475569]">
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#047857]" strokeWidth={2.2} />
                    <span>
                      <strong className="text-[#0B2545]">Klinik Bahasa Awam &amp; LBH:</strong>{" "}
                      Akses bantuan hukum bahasa sederhana dan dukungan pro bono.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#047857]" strokeWidth={2.2} />
                    <span>
                      <strong className="text-[#0B2545]">Kepatuhan UU PDP &amp; PP 33/2026:</strong>{" "}
                      Penyamaran data pribadi otomatis sebelum dokumen diproses.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 shrink-0 rounded bg-[#FFFBEB] px-1.5 py-0.5 text-[10px] font-semibold text-[#B45309]">
                      Segera Hadir
                    </span>
                    <span>
                      Akademi &amp; Sertifikasi, Direktori Advokat Berlisensi, &amp;
                      Ringkasan Regulasi Harian.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION: PUSAT DATA PERATURAN RI & PERLINDUNGAN DATA PRIBADI     */}
        {/* ================================================================ */}
        <section className="bg-[#EFF6FF] px-4 py-14 sm:px-8">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="max-w-2xl space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                  Pustaka Terverifikasi ({VERIFIED_STATUTE_CORPUS.length} Pasal Inti)
                </p>
                <h2 className="font-legal-serif text-2xl font-bold text-[#0B2545] sm:text-3xl">
                  Pusat Data Peraturan RI &amp; Perlindungan Data Pribadi
                </h2>
              </div>
              <Link
                href="/pusat-data"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                Buka Seluruh Pusat Data
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            </div>

            {/* Highlight Box: UU PDP & PP 33/2026 */}
            <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-5 shadow-xs">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#047857] text-white">
                    <ShieldCheck className="h-4.5 w-4.5" strokeWidth={1.85} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#047857]">
                      Kepatuhan Data Pribadi — UU No. 27/2022 &amp; PP No. 33/2026
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#065F46]">
                      Menuju pemberlakuan penuh <strong>16 Januari 2027</strong>,
                      LexaNusa menyamarkan NIK, NPWP, nomor telepon, email,
                      rekening, alamat, dan nama pihak tertentu secara otomatis
                      sebelum dokumen diproses.
                    </p>
                  </div>
                </div>
                <Link
                  href="/pusat-data#pdp-hub"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#047857] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#065F46]"
                >
                  Pelajari Kepatuhan PDP
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            </div>

            {/* Live Search & Topic Filter */}
            <div className="space-y-3">
              <div className="relative max-w-xl">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                  strokeWidth={1.75}
                />
                <input
                  type="text"
                  value={corpusQuery}
                  onChange={(e) => setCorpusQuery(e.target.value)}
                  placeholder="Cari UU, pasal, atau topik... (mis: PDP, PT, Cipta Kerja, PTUN, Bantuan Hukum)"
                  className="w-full rounded-lg border border-[#BFDBFE] bg-white py-2.5 pl-9 pr-3 text-xs text-[#0B2545] focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {CORPUS_TOPICS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setCorpusTopic(t)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      corpusTopic === t
                        ? "border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-xs"
                        : "border-[#BFDBFE] bg-white text-[#475569] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Statute Cards */}
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
              {filteredCorpus.map((entry) => (
                <div
                  key={entry.source_id}
                  className="flex flex-col justify-between rounded-xl border border-[#DCE4EF] bg-white p-4 shadow-xs transition hover:border-[#1D4ED8]/40"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
                        {entry.pasal}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                          entry.status_berlaku === "Berlaku"
                            ? "bg-[#ECFDF5] text-[#047857]"
                            : entry.status_berlaku === "Dicabut / Digantikan"
                              ? "bg-[#FFF1F2] text-[#BE123C]"
                              : entry.status_berlaku === "Perlu Verifikasi Transisi"
                                ? "bg-[#F1F5F9] text-[#475569]"
                                : "bg-[#FFFBEB] text-[#B45309]"
                        }`}
                      >
                        {entry.status_berlaku}
                      </span>
                    </div>
                    <h3 className="text-xs font-semibold leading-snug text-[#0B2545]">
                      {entry.judul}
                    </h3>
                    <p className="text-[11px] font-medium text-[#475569]">
                      {entry.regulasi}
                    </p>
                    <p className="line-clamp-3 text-xs leading-relaxed text-[#475569]">
                      {entry.teks_substansi}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#DCE4EF] pt-3">
                    <button
                      type="button"
                      onClick={() => openInspectorFromCorpus(entry)}
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                    >
                      Lihat Bunyi Asli &amp; Cek JDIH
                    </button>
                    <a
                      href={entry.url_resmi}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#475569] hover:text-[#0B2545]"
                    >
                      Portal
                      <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION: PILIHAN PAKET & AKSES (ZERO PRICING FIGURES)            */}
        {/* ================================================================ */}
        <section
          id="paket"
          className="scroll-mt-16 border-t border-[#DCE4EF] bg-white px-4 py-14 sm:px-8"
        >
          <RevealSection className="mx-auto max-w-6xl space-y-6">
            <div className="max-w-2xl space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                Skema Layanan
              </p>
              <h2 className="font-legal-serif text-2xl font-bold text-[#0B2545] sm:text-3xl">
                Pilihan Paket &amp; Akses
              </h2>
              <p className="text-xs leading-relaxed text-[#475569]">
                Saat ini masih dalam tahap uji coba. Seluruh fitur inti dapat
                langsung dicoba di Ruang Kerja — skema layanan resmi akan
                diumumkan kemudian.
              </p>
            </div>

            <StaggerGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  name: "Dasar",
                  audience: "Mahasiswa, UMKM, Advokat Mandiri",
                  tierLabel: "Tahap Uji Coba",
                  unit: "Informasi biaya menyusul",
                  features: [
                    "Klinik Tanya Jawab Hukum + Sitasi",
                    "Studio Draf Word & PDF (3 Template)",
                    "Penyamaran data pribadi otomatis",
                  ],
                  href: "/workspace?inst=perusahaan&mod=corp-kontrak&mode=simpel",
                  highlight: false,
                },
                {
                  name: "Tim & Profesional",
                  audience: "Kantor Hukum, Legal Perusahaan, Auditor",
                  tierLabel: "Skema Tim",
                  unit: "Menyesuaikan kebutuhan tim",
                  features: [
                    "Seluruh 35 modul di 7 ruang kerja instansi",
                    "Rekam Rapat hingga 50 MB & Bandingkan Dokumen",
                    "Memo Internal, Legal Opinion, Audit LHA, Kurator PKPU & Notaris/PPAT",
                  ],
                  href: "/workspace?inst=perusahaan&mode=pro",
                  highlight: true,
                },
                {
                  name: "Enterprise & Instansi",
                  audience: "Korporasi Besar, Lembaga Pemerintahan",
                  tierLabel: "Penawaran Khusus",
                  unit: "Lisensi & pengaturan khusus",
                  features: [
                    "Standar Playbook & Pustaka SOP internal khusus",
                    "Standar tim terpusat & riwayat audit lengkap",
                    "Integrasi JDIH & penyesuaian keamanan instansi",
                  ],
                  href: "/workspace?inst=pemerintahan&mode=pro",
                  highlight: false,
                },
                {
                  name: "LBH & Advokasi",
                  audience: "Lembaga Bantuan Hukum",
                  tierLabel: "Skema Khusus",
                  unit: "Dukungan CSR atau hibah",
                  features: [
                    "Formulir bahasa sederhana & rekam suara warga",
                    "Daftar periksa KTP/KK & SKTM (UU No. 16/2011)",
                    "Draf Pro Bono, Policy Brief, & Amicus Curiae",
                  ],
                  href: "/workspace?inst=lbh&mode=simpel",
                  highlight: false,
                },
              ].map((tier) => (
                <StaggerItem key={tier.name}>
                  <TiltCard3D
                    maxTilt={3.5}
                    className={
                      tier.highlight
                        ? "border-[#1D4ED8] border-t-4 border-t-[#1D4ED8] bg-[#EFF6FF]/45 shadow-[0_12px_30px_-14px_rgba(29,78,216,0.2)]"
                        : ""
                    }
                  >
                    <div className="flex h-full flex-col justify-between p-5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[#0B2545]">
                            {tier.name}
                          </p>
                          {tier.highlight && (
                            <span className="rounded-full bg-[#1D4ED8] px-2 py-0.5 text-[10px] font-semibold text-white">
                              Populer
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#475569]">
                          {tier.audience}
                        </p>
                        <p className="mt-4 text-lg font-bold text-[#0B2545]">
                          {tier.tierLabel}
                        </p>
                        <p className="text-[11px] text-[#64748B]">{tier.unit}</p>
                        <ul className="mt-4 space-y-2 border-t border-[#DCE4EF] pt-4 text-xs text-[#475569]">
                          {tier.features.map((f) => (
                            <li key={f} className="flex items-start gap-2">
                              <Check
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#047857]"
                                strokeWidth={2.2}
                              />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <Link
                        href={tier.href}
                        className={`mt-5 block rounded-lg px-3.5 py-2 text-center text-xs font-semibold transition ${
                          tier.highlight
                            ? "btn-tactile bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
                            : "border border-[#DCE4EF] bg-white text-[#0B2545] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                        }`}
                      >
                        Coba Ruang Kerja
                      </Link>
                    </div>
                  </TiltCard3D>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </RevealSection>
        </section>
      </main>

      <PortalFooter />

      {/* ================================================================ */}
      {/* 2-STEP GUIDED HELPER MODAL ("PANDUAN CEPAT")                     */}
      {/* ================================================================ */}
      {guideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#0B2545]/45"
            onClick={() => setGuideOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-xl border border-[#DCE4EF] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                  Panduan Cepat — Langkah {guideStep} dari 2
                </p>
                <h2 className="mt-1 text-base font-semibold text-[#0B2545]">
                  {guideStep === 1
                    ? "1. Anda menggunakan LexaNusa sebagai siapa?"
                    : `2. Apa yang ingin Anda kerjakan saat ini? (${guideRole?.label})`}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="rounded p-1 text-[#64748B] hover:bg-[#F4F7FB]"
                aria-label="Tutup panduan"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            {guideStep === 1 ? (
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[
                  { label: "Orang Awam / Pribadi", inst: "perusahaan" as const, ux: "simpel" as const },
                  { label: "Pemilik UMKM / Usaha", inst: "perusahaan" as const, ux: "simpel" as const },
                  { label: "Perusahaan (Divisi Legal)", inst: "perusahaan" as const, ux: "pro" as const },
                  { label: "Kantor Hukum (Law Firm)", inst: "lawfirm" as const, ux: "pro" as const },
                  { label: "Lembaga Bantuan Hukum (LBH)", inst: "lbh" as const, ux: "simpel" as const },
                  { label: "Auditor / Audit Hukum", inst: "audit" as const, ux: "pro" as const },
                  { label: "Lembaga Pemerintahan", inst: "pemerintahan" as const, ux: "pro" as const },
                  { label: "Kurator & Pengurus PKPU", inst: "kurator_pkpu" as const, ux: "pro" as const },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      setGuideRole(opt);
                      writeUxMode(opt.ux);
                      setGuideStep(2);
                    }}
                    className="rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3.5 py-2.5 text-left text-xs font-medium text-[#0B2545] transition hover:border-[#1D4ED8] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                {[
                  {
                    label: "Buat kontrak, surat, atau perjanjian baru",
                    go: () =>
                      router.push(
                        `/workspace?inst=${guideRole?.inst ?? "perusahaan"}&tool=draft&mode=${guideRole?.ux ?? "simpel"}`
                      ),
                  },
                  {
                    label: "Periksa risiko dokumen atau kontrak",
                    go: () =>
                      router.push(
                        `/workspace?inst=${guideRole?.inst ?? "perusahaan"}&tool=review&mode=${guideRole?.ux ?? "simpel"}`
                      ),
                  },
                  {
                    label: "Bandingkan 2 versi dokumen",
                    go: () =>
                      router.push(
                        `/workspace?inst=${guideRole?.inst ?? "perusahaan"}&tool=compare&mode=${guideRole?.ux ?? "simpel"}`
                      ),
                  },
                  {
                    label: "Ubah rekaman rapat atau suara menjadi notulen atau memo",
                    go: () =>
                      router.push(
                        `/workspace?inst=${guideRole?.inst ?? "perusahaan"}&tool=meeting&mode=${guideRole?.ux ?? "simpel"}`
                      ),
                  },
                  {
                    label: "Ajukan pertanyaan hukum dengan bahasa sederhana",
                    go: () => router.push("/klinik"),
                  },
                  {
                    label: "Pantau kelengkapan berkas izin & kalender tenggat",
                    go: () =>
                      router.push(
                        `/workspace?inst=${guideRole?.inst ?? "perusahaan"}&mode=${guideRole?.ux ?? "simpel"}`
                      ),
                  },
                ].map((action) => (
                  <button
                    key={action.label}
                    type="button"
                    onClick={() => {
                      setGuideOpen(false);
                      action.go();
                    }}
                    className="flex w-full items-center justify-between rounded-lg border border-[#DCE4EF] bg-[#F4F7FB] px-3.5 py-2.5 text-left text-xs font-medium text-[#0B2545] transition hover:border-[#1D4ED8] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                  >
                    <span>{action.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#1D4ED8]" strokeWidth={1.75} />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setGuideStep(1)}
                  className="pt-2 text-xs font-medium text-[#475569] hover:text-[#1D4ED8]"
                >
                  Kembali ke Langkah 1
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Citation Inspector Drawer for Live Corpus Cards */}
      <CitationInspectorDrawer
        citation={inspectedCitation}
        customCorpus={[]}
        onClose={() => setInspectedCitation(null)}
      />
    </div>
  );
}
